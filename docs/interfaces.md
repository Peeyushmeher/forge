# Forge — cross-agent interface contract (read before building any slice)

All slices import from these fixed contracts. Do NOT change shared files outside your slice.
Path alias: `@/*` -> repo root. Deps already installed: openai, @supabase/supabase-js,
@supabase/ssr, zod, playwright. Do NOT `npm install` new deps (parallel writers conflict) —
use stdlib + installed deps; if you truly need one, note it in your final report instead.

## Already built (Phase A — import, don't modify)
- `@/lib/blocks/schema.ts` — SiteDoc, Page, Block<T>, BlockType, BlockContentMap, DesignSpec, ImageRef.
- `@/lib/blocks/tokens.ts` — designVars(d), googleFontHref(d).
- `@/components/blocks/types.ts` — BlockProps<T> = { block: Block<T>; design: DesignSpec }.
- `@/components/blocks/registry.tsx` — maps BlockType -> component (already wired to all 10 files).
- `@/components/SiteRenderer.tsx` — <SiteRenderer doc pageId? />.
- `@/lib/gemma/client.ts` — gemma(messages, opts), gemmaVision(prompt, pngBuffer, opts), poolSize().
    opts: { schema?, schemaName?, reasoning_effort?, maxTokens?, temperature?, runId?, agent?, phase? }
    returns { data, content, usage, timeInfo, keyId, ms }. Pass `schema` (JSON Schema) for strict JSON.
- `@/lib/swarm/bus.ts` — emitRun(e), onRun(runId, fn). RunEvent { runId, agent, phase, status, tokens?, ms?, keyId?, ts, data? }.

## Atomic agent signatures (B2 implements in lib/swarm/agents/, B3 orchestrates)
ctx = { runId: string }. Each agent uses gemma()/gemmaVision() with a strict `schema`, reasoning_effort 'none' (generators) or 'low' (judge/critic), and passes runId/agent/phase for the live feed.
- `strategist(brief: string, ctx): Promise<Strategy>`
  Strategy { name; tagline; positioning; audience; voice; valueProps: string[];
             pagePlan: { name: string; path: string; blockTypes: BlockType[] }[] }
- `designDirector(strategy: Strategy, seed: number, ctx): Promise<DesignSpec>`  // ONE candidate; orchestrator calls 6x
- `blockWriter(args: { blockType: BlockType; page: {name;path}; strategy: Strategy; design: DesignSpec }, ctx): Promise<Block>`  // fills content + picks variant 0..2 + sets image.query where relevant
- `tournamentJudge(args: { candidates: { seed: number; png: Buffer }[]; strategy: Strategy }, ctx): Promise<{ winner: number; reasons: string }>`  // vision
- `visionCritic(args: { block: Block; png: Buffer; design: DesignSpec }, ctx): Promise<Critique>`  // vision
  Critique { score: number; issues: string[]; patch?: Partial<Block> }   // patch may change variant/content/image.query
- `brandKit(args: { strategy: Strategy; design: DesignSpec }, ctx): Promise<BrandKit>`
  BrandKit { logoSvg: string; monogramSvg: string; colorGuide; typeScale; voice: string; taglines: string[]; adCopy: string[] }
- `socialPost(args: { strategy: Strategy; design: DesignSpec; idx: number }, ctx): Promise<SocialPost>`  // ONE post; orchestrator calls 48x
  SocialPost { platform: string; caption: string; hashtags: string[]; imageQuery: string }
Export all from `@/lib/swarm/agents/index.ts`. Put shared agent IO types in `@/lib/swarm/types.ts`.

## Orchestrator (B3)
- `lib/swarm/orchestrator.ts` -> `runBuild(args: { runId; projectId?; brief: string }): Promise<SiteDoc>`
  Executes waves W0..W5 (docs/spec.md §5), fan-out via Promise.all (client self-rate-limits),
  emits progress through the gemma client's events + extra emitRun for phase transitions,
  fires brandKit + 48 socialPost in parallel early, persists via @/lib/db saveSiteDoc/finishRun.
- `lib/pexels.ts` (B6) -> `fillImages(doc: SiteDoc): Promise<SiteDoc>` — fetch ImageRef.url for every image.query. Orchestrator calls after block writing.
- API (B3): `app/api/build/route.ts` POST { projectId?, brief } -> { runId }, starts runBuild (no await, streams via bus).
         `app/api/build/[runId]/stream/route.ts` GET -> SSE of RunEvent (use onRun()).

## DB helpers (B4 implements `@/lib/db.ts`; B3/B5 consume)
- `createProject(ownerId: string, brief: string): Promise<{ id: string }>`
- `getProject(id: string): Promise<{ id; owner; brief; name; status; site_doc: SiteDoc | null }>`
- `saveSiteDoc(projectId: string, doc: SiteDoc): Promise<void>`
- `createRun(projectId: string): Promise<{ id: string }>`
- `finishRun(runId: string, stats: { total_calls: number; total_tokens: number; status: string }): Promise<void>`
- Supabase helpers: `@/lib/supabase/server.ts` (server client w/ cookies), `@/lib/supabase/client.ts` (browser).

## UI ownership (B5 ONLY touches these app/ + theater files)
app/layout.tsx, app/page.tsx, app/globals.css, app/dashboard/page.tsx,
app/build/[projectId]/page.tsx (+ client), app/s/[projectId]/page.tsx, components/theater/*.
B5 consumes SiteRenderer + db helpers + the SSE endpoint + RunEvent.

## Compare panel (B7)
app/compare/[projectId]/page.tsx + lib/gemini.ts (baseline, OpenAI-compatible Google endpoint) — Gemini ONLY for the side-by-side speed demo, never product logic.
