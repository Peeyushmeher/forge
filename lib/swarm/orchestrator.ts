// Swarm orchestrator (B3). Drives waves W0..W5 from docs/spec.md §5 over the
// in-process Gemma swarm. Fan-out uses mapPool (the gemma client self-rate-limits
// per key, so this only caps in-flight promises). Phase transitions are emitted
// on the run bus as 'orchestrator' events for the live SSE feed.
//
// runBuild({ runId, projectId?, brief }) -> Promise<SiteDoc>
//
// Parallel-built deps (agents / db) are imported by their documented interface
// (docs/interfaces.md); db calls are wrapped in try/catch so a missing/failed DB
// never prevents returning the finished SiteDoc.
import type {
  SiteDoc, DesignSpec, Block, BlockType, Page, ProjectMeta,
  HeroContent, FeaturesContent,
} from '@/lib/blocks/schema';
import type { Strategy, BrandKit, SocialPost, Critique } from '@/lib/swarm/types';
import {
  strategist, designDirector, blockWriter, tournamentJudge,
  visionCritic, brandKit, socialPost,
} from '@/lib/swarm/agents';
import { fillImages } from '@/lib/pexels';
import { putBuild } from '@/lib/swarm/store';
import { screenshotBlocks } from '@/lib/render/screenshot';
import { emitRun, onRun } from '@/lib/swarm/bus';
import { mapPool } from '@/lib/swarm/concurrency';

const DESIGN_CANDIDATES = 6;
const SOCIAL_POSTS = 48;
const CRITIC_PASSES = 2; // hard cap (docs/spec.md §5 W5)

export interface RunBuildArgs { runId: string; projectId?: string; brief: string; }

// SiteDoc + the side-quest assets the swarm produces in parallel. The base
// SiteDoc shape is the shared contract; brand/social ride along as extras.
export interface ForgeResult extends SiteDoc {
  brandKit?: BrandKit;
  social?: SocialPost[];
}

export async function runBuild(args: RunBuildArgs): Promise<SiteDoc> {
  const { runId, projectId, brief } = args;
  const ctx = { runId };

  // Roughly tally calls/tokens off the bus for finishRun() stats.
  let totalCalls = 0;
  let totalTokens = 0;
  const offCount = onRun(runId, (e) => {
    if (e.status === 'done') { totalCalls++; totalTokens += e.tokens ?? 0; }
  });

  const phase = (p: string, status: 'start' | 'done' | 'error' = 'start', data?: unknown) =>
    emitRun({ runId, agent: 'orchestrator', phase: p, status, data });

  try {
    // ---------------- W0: strategist --------------------------------------
    phase('W0', 'start', { brief });
    const strategy = await strategist(brief, ctx);
    phase('W0', 'done', { name: strategy.name, pages: strategy.pagePlan?.length });

    // ---------------- W1: 6x design director (parallel) -------------------
    phase('W1', 'start');
    const seeds = Array.from({ length: DESIGN_CANDIDATES }, (_, i) => i);
    const candidates = await mapPool(seeds, (seed) => designDirector(strategy, seed, ctx), DESIGN_CANDIDATES);
    phase('W1', 'done', { candidates: candidates.length });

    // ---------------- W2: tournament (render signature strip -> judge) ----
    phase('W2', 'start');
    const candidatePngs = await mapPool(
      candidates,
      (design) => screenshotBlocks(signatureDoc(brief, strategy, design as DesignSpec), ['hero', 'features'],
        { jpeg: true, quality: 50, width: 720, fullPage: false }),
      DESIGN_CANDIDATES,
    );
    let winnerSeed = 0;
    try {
      const judged = await tournamentJudge(
        { candidates: seeds.map((seed) => ({ seed, png: candidatePngs[seed] })), strategy },
        ctx,
      );
      if (typeof judged?.winner === 'number' && candidates[judged.winner]) winnerSeed = judged.winner;
      phase('W2', 'done', { winner: winnerSeed, reasons: judged?.reasons });
    } catch (e) {
      phase('W2', 'error', { message: String((e as Error)?.message), fallbackWinner: 0 });
    }
    const winnerDesign = (candidates[winnerSeed] ?? candidates[0]) as DesignSpec;

    // -------- Side-quests: brandKit + 48 social, fired now, awaited at end -
    // (Signatures require the final `design`, so the earliest correct moment is
    //  right after the winner is picked; they run concurrently with W3..W5,
    //  filling idle RPM while block-writing/criticism is the critical path.)
    phase('sidequest', 'start', { brand: true, social: SOCIAL_POSTS });
    const brandKitP = brandKit({ strategy, design: winnerDesign }, ctx)
      .catch((e: unknown) => { phase('brandKit', 'error', { message: String((e as Error)?.message) }); return undefined; });
    const socialP = mapPool(
      Array.from({ length: SOCIAL_POSTS }, (_, i) => i),
      (idx) => socialPost({ strategy, design: winnerDesign, idx }, ctx)
        .catch(() => undefined as unknown as SocialPost),
      32,
    ).then((posts) => posts.filter(Boolean));

    // ---------------- W3: block writers (every block, all pages) ----------
    phase('W3', 'start');
    type PagePlanItem = { name: string; path: string; blockTypes: BlockType[] };
    const pagePlan: PagePlanItem[] = (strategy.pagePlan?.length
      ? strategy.pagePlan
      : [{ name: 'Home', path: '/', blockTypes: defaultBlockTypes() }]) as PagePlanItem[];
    type Task = { pageIdx: number; blockType: BlockType; page: { name: string; path: string } };
    const tasks: Task[] = pagePlan.flatMap((pg, pageIdx) =>
      (pg.blockTypes ?? []).map((blockType) => ({ pageIdx, blockType, page: { name: pg.name, path: pg.path } })));

    const writtenBlocks = await mapPool(
      tasks,
      async (t, i) => {
        const block = await blockWriter({ blockType: t.blockType, page: t.page, strategy, design: winnerDesign }, ctx);
        // Deterministic, unique ids so screenshots + patches can address sections.
        block.id = `${t.pageIdx}-${t.blockType}-${i}`;
        block.type = block.type ?? t.blockType;
        return { task: t, block };
      },
      32,
    );

    const pages: Page[] = pagePlan.map((pg, pageIdx) => ({
      id: slug(pg.path, pageIdx),
      name: pg.name,
      path: pg.path,
      blocks: writtenBlocks.filter((w) => w.task.pageIdx === pageIdx).map((w) => w.block),
    }));

    const project: ProjectMeta = { name: strategy.name, tagline: strategy.tagline, brief };
    let doc: SiteDoc = { project, design: winnerDesign, pages };
    phase('W3', 'done', { blocks: writtenBlocks.length, pages: pages.length });

    // Pexels: fill ImageRef.url for every image.query (returns a clone).
    phase('images', 'start');
    try { doc = await fillImages(doc); } catch (e) { phase('images', 'error', { message: String((e as Error)?.message) }); }
    phase('images', 'done');

    // ---------------- W4: render ------------------------------------------
    phase('W4', 'start');
    await screenshotBlocks(doc, doc.pages.flatMap((p) => p.blocks.map((b) => b.id))).catch(() => undefined);
    phase('W4', 'done');

    // ---------------- W5: vision critic (per section, <=2 passes) ---------
    phase('W5', 'start');
    const allRefs = () => doc.pages.flatMap((p) => p.blocks.map((b) => b));
    let toReview: Block[] = allRefs();
    for (let pass = 0; pass < CRITIC_PASSES && toReview.length; pass++) {
      const changed: Block[] = [];
      const results = await mapPool(
        toReview,
        async (block) => {
          const png = await screenshotBlocks(doc, [block.id]);
          const critique = await visionCritic({ block, png, design: winnerDesign }, ctx)
            .catch(() => undefined as unknown as Critique);
          return { block, critique };
        },
        24,
      );
      for (const { block, critique } of results) {
        if (critique?.patch && applyPatch(block, critique.patch)) changed.push(block);
      }
      phase('W5', 'done', { pass: pass + 1, reviewed: results.length, changed: changed.length });
      if (!changed.length) break;
      // Re-render + re-fill images for changed sections before the next pass.
      try { doc = await fillImages(doc); } catch { /* keep going */ }
      await screenshotBlocks(doc, changed.map((b) => b.id)).catch(() => undefined);
      // Map changed blocks back into the (possibly cloned) doc by id for pass 2.
      const changedIds = new Set(changed.map((b) => b.id));
      toReview = allRefs().filter((b) => changedIds.has(b.id));
    }

    // ---------------- Collect side-quests + persist -----------------------
    const [bk, social] = await Promise.all([brandKitP, socialP]);
    phase('sidequest', 'done', { brand: !!bk, social: social?.length ?? 0 });
    const result = doc as ForgeResult;
    if (bk) result.brandKit = bk;
    if (social) result.social = social;

    // Always stash in-memory so /s/[projectId] works locally without Supabase.
    if (projectId) putBuild(projectId, { doc, brandKit: bk, social, runId, at: Date.now() });
    await persist(projectId, runId, doc, { total_calls: totalCalls, total_tokens: totalTokens, status: 'done' });
    phase('complete', 'done', { calls: totalCalls, tokens: totalTokens });
    return result;
  } catch (e) {
    phase('build', 'error', { message: String((e as Error)?.message) });
    await persist(projectId, runId, undefined, { total_calls: totalCalls, total_tokens: totalTokens, status: 'error' });
    throw e;
  } finally {
    offCount();
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Provisional 2-block doc (hero+features) for the W2 tournament screenshot. */
function signatureDoc(brief: string, strategy: Strategy, design: DesignSpec): SiteDoc {
  const heroContent: HeroContent = {
    eyebrow: strategy.tagline,
    headline: strategy.name,
    subhead: strategy.positioning ?? strategy.tagline ?? '',
    primaryCta: { label: 'Get started', href: '#' },
  };
  const featuresContent: FeaturesContent = {
    heading: strategy.tagline ?? `Why ${strategy.name}`,
    items: (strategy.valueProps ?? []).slice(0, 3).map((v) => ({ title: v, body: v })),
  };
  const hero: Block<'hero'> = { id: 'hero', type: 'hero', variant: 0, content: heroContent };
  const features: Block<'features'> = { id: 'features', type: 'features', variant: 0, content: featuresContent };
  return {
    project: { name: strategy.name, tagline: strategy.tagline, brief },
    design,
    pages: [{ id: 'home', name: 'Home', path: '/', blocks: [hero, features] }],
  };
}

/** Merge a Critique patch into a block in place. Returns true if anything changed. */
function applyPatch(block: Block, patch: Partial<Block>): boolean {
  let changed = false;
  if (typeof patch.variant === 'number' && patch.variant !== block.variant) { block.variant = patch.variant; changed = true; }
  if (patch.content !== undefined) { block.content = patch.content; changed = true; }
  if (patch.image !== undefined) { block.image = { ...block.image, ...patch.image }; changed = true; }
  return changed;
}

async function persist(
  projectId: string | undefined,
  runId: string,
  doc: SiteDoc | undefined,
  stats: { total_calls: number; total_tokens: number; status: string },
): Promise<void> {
  try {
    const db = await import('@/lib/db');
    if (projectId && doc && typeof db.saveSiteDoc === 'function') await db.saveSiteDoc(projectId, doc);
    if (typeof db.finishRun === 'function') await db.finishRun(runId, stats);
  } catch {
    // DB not present / not configured — tolerate; the SiteDoc is still returned.
  }
}

function slug(path: string, idx: number): string {
  const s = (path || '').replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase();
  return s || (idx === 0 ? 'home' : `page-${idx}`);
}

function defaultBlockTypes(): BlockType[] {
  return ['nav', 'hero', 'logos', 'features', 'showcase', 'testimonials', 'pricing', 'faq', 'cta', 'footer'];
}
