import Link from "next/link";
import { SiteRenderer } from "@/components/SiteRenderer";
import type { SiteDoc } from "@/lib/blocks/schema";

export const dynamic = "force-dynamic";

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

// Read the persisted site_doc. Wrapped so the route falls back to a demo
// SiteDoc (env not configured / project absent) and always renders.
async function loadDoc(id: string): Promise<SiteDoc | null> {
  try {
    const { getProject } = await import("@/lib/db");
    const project = await getProject(id);
    if (project?.site_doc) return project.site_doc;
  } catch {
    // Supabase not configured — fall through to the in-memory store.
  }
  try {
    const { getBuild } = await import("@/lib/swarm/store");
    return getBuild(id)?.doc ?? null;
  } catch {
    return null;
  }
}

// Wire the generated site's own nav/footer links to the REAL built pages. Gemma writes
// placeholder hrefs ("#") and often invents nav labels for pages it never built; this resolves
// each link to its matching page (?page=id) and points the wordmark + any unmatched link at the
// site home — so every visible link navigates instead of dead-ending on "#".
type Lnk = { label: string; href: string };
function wireLinks(doc: SiteDoc, projectId: string): SiteDoc {
  const home = `/s/${projectId}`;
  const pages = doc.pages;
  const firstId = pages[0]?.id;
  const hrefFor = (id: string) => (id === firstId ? home : `${home}?page=${encodeURIComponent(id)}`);
  const subs = pages.slice(1);
  const byLabel = (label: string) => {
    const norm = (label || '').trim().toLowerCase();
    if (!norm) return null;
    return (
      pages.find((p) => {
        const n = (p.name || '').trim().toLowerCase();
        return n === norm || n.includes(norm) || norm.includes(n);
      }) ?? null
    );
  };

  // Build ONE canonical nav, used IDENTICALLY on every page, with STABLE destinations — so the
  // menu never changes as you navigate and a given label ALWAYS goes to the same page. (Gemma
  // writes a separate, differently-ordered nav per page; rendering each independently made the
  // menu look like it was scrambling/toggling when you clicked through.)
  const navBlocks = pages.flatMap((p) => p.blocks).filter((b) => b.type === 'nav');
  const srcNav = (navBlocks[0]?.content ?? {}) as { links?: Lnk[]; cta?: Lnk };
  const srcLinks = srcNav.links ?? [];
  const used = new Set<string>();
  const assigned = srcLinks.map((l) => {
    const m = byLabel(l.label);
    if (m) used.add(m.id);
    return { label: l.label, pid: m ? m.id : (null as string | null) };
  });
  // Give each still-unassigned label a distinct, unused subpage (stable order); cycle if exhausted.
  const poolPages = subs.filter((p) => !used.has(p.id));
  let pi = 0;
  for (const a of assigned) {
    if (!a.pid) {
      const target = poolPages.length ? poolPages[pi++ % poolPages.length] : subs[0] ?? pages[0];
      a.pid = target ? target.id : firstId;
    }
  }
  // Exactly ONE nav item per real subpage — no two items pointing at the same page. Each page
  // takes the first creative label assigned to it; pages with no label fall back to their own name.
  // The brand wordmark already links home, so home is not repeated as a nav item, and any extra
  // labels with no distinct page to own are dropped (a 3-page site shows 3 nav items, not 6).
  const labelForPage = new Map<string, string>();
  for (const a of assigned) {
    if (a.pid && !labelForPage.has(a.pid)) labelForPage.set(a.pid, a.label);
  }
  const titleCase = (s: string) => (s || '').replace(/\b\w/g, (ch) => ch.toUpperCase());
  // The CTA is a primary action and "owns" the conversion page (shop/join/request); excluding that
  // page from the regular nav links keeps every destination unique — the buy button and a nav item
  // never point at the same page.
  const ctaPage = srcNav.cta
    ? pages.find((p) =>
        /shop|store|buy|order|member|join|invite|pricing|product|request|contact|reserve|apply/i.test(
          `${p.name} ${p.path}`,
        ),
      ) ?? null
    : null;
  const canonicalCta: Lnk | undefined = srcNav.cta
    ? { ...srcNav.cta, href: ctaPage ? hrefFor(ctaPage.id) : home }
    : undefined;
  const canonicalLinks: Lnk[] = subs
    .filter((p) => !ctaPage || p.id !== ctaPage.id)
    .map((p) => ({
      label: labelForPage.get(p.id) ?? (titleCase(p.name) || 'Page'),
      href: hrefFor(p.id),
    }));
  const labelHref = new Map(canonicalLinks.map((l) => [l.label.trim().toLowerCase(), l.href]));
  const footerHref = (label: string) => {
    const m = byLabel(label);
    if (m) return hrefFor(m.id);
    return labelHref.get((label || '').trim().toLowerCase()) ?? home;
  };

  const pagesOut = pages.map((p) => ({
    ...p,
    blocks: p.blocks.map((b) => {
      if (b.type === 'nav') {
        const c = b.content as { brand?: string; links?: Lnk[]; cta?: Lnk };
        const content = {
          ...c,
          brandHref: home,
          links: canonicalLinks,
          cta: canonicalCta ?? c.cta,
        } as unknown as typeof b.content;
        return { ...b, content };
      }
      if (b.type === 'footer') {
        const c = b.content as { columns?: { title: string; links?: Lnk[] }[] };
        const content = {
          ...c,
          columns: (c.columns ?? []).map((col) => ({
            ...col,
            links: (col.links ?? []).map((l) => ({ ...l, href: footerHref(l.label) })),
          })),
        } as unknown as typeof b.content;
        return { ...b, content };
      }
      return b;
    }),
  }));
  return { ...doc, pages: pagesOut };
}

export default async function SitePage(props: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { projectId } = await props.params;
  const sp = await props.searchParams;
  const doc = wireLinks((await loadDoc(projectId)) ?? DEMO_DOC, projectId);
  const pageId = first(sp.page) ?? doc.pages[0]?.id;
  const active = doc.pages.find((p) => p.id === pageId) ?? doc.pages[0];

  return (
    <div style={{ minHeight: "100vh" }}>
      {/* Forge chrome bar above the generated site (multi-page nav lives here) */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          padding: "8px 16px",
          background: "#06060c",
          color: "#ecedf6",
          borderBottom: "1px solid rgba(255,255,255,.1)",
          fontFamily: "var(--font-geist-sans), system-ui, sans-serif",
          flexWrap: "wrap",
        }}
      >
        <Link href="/dashboard" style={{ color: "#8b8ca6", textDecoration: "none", fontSize: 13, display: "flex", alignItems: "center", gap: 7 }}>
          <span style={{ width: 20, height: 20, borderRadius: 6, display: "grid", placeItems: "center", background: "linear-gradient(135deg,#6d5efc,#19e3cc)" }}>⚒</span>
          built by Forge
        </Link>
        {doc.pages.length > 1 && (
          <nav style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {doc.pages.map((p) => {
              const on = p.id === active?.id;
              return (
                <Link
                  key={p.id}
                  href={`/s/${projectId}?page=${encodeURIComponent(p.id)}`}
                  style={{
                    fontSize: 13,
                    padding: "5px 12px",
                    borderRadius: 8,
                    textDecoration: "none",
                    color: on ? "#fff" : "#8b8ca6",
                    background: on ? "rgba(109,94,252,.35)" : "transparent",
                    border: `1px solid ${on ? "rgba(109,94,252,.6)" : "rgba(255,255,255,.1)"}`,
                  }}
                >
                  {p.name}
                </Link>
              );
            })}
          </nav>
        )}
      </div>

      <SiteRenderer doc={doc} pageId={active?.id} />
    </div>
  );
}

/* ------- demo fallback site (valid SiteDoc) so /s always renders ---------- */
const DEMO_DOC: SiteDoc = {
  project: { name: "Ember & Ash", tagline: "Small-batch hot sauce with a Gen-Z soul.", brief: "artisanal hot-sauce brand for Gen-Z" },
  design: {
    palette: { bg: "#0f0a09", surface: "#1a1110", text: "#fdeee6", muted: "#c8a99a", primary: "#ff5a36", accent: "#ffcc4d" },
    fontHeading: "Sora",
    fontBody: "Inter",
    radius: "round",
    density: "airy",
    mood: "bold, playful, fiery",
  },
  pages: [
    {
      id: "home",
      name: "Home",
      path: "/",
      blocks: [
        { id: "nav", type: "nav", variant: 0, content: { brand: "Ember & Ash", links: [ { label: "Shop", href: "#" }, { label: "Heat scale", href: "#" }, { label: "About", href: "#about" } ], cta: { label: "Buy a bottle", href: "#" } } },
        { id: "hero", type: "hero", variant: 0, content: { eyebrow: "Small-batch · big heat", headline: "Hot sauce that hits different.", subhead: "Slow-fermented chilis, zero gum, all flavor. Bottled in tiny batches and built to go viral.", primaryCta: { label: "Shop the heat", href: "#" }, secondaryCta: { label: "Take the heat quiz", href: "#" }, image: { query: "hot sauce bottle vibrant" } } },
        { id: "features", type: "features", variant: 0, content: { heading: "Why it slaps", items: [ { title: "Fermented, not faked", body: "30-day ferment for deep, funky flavor — never vinegar bombs." }, { title: "Clean label", body: "Six ingredients you can pronounce. That's it." }, { title: "Made to share", body: "Drop-style releases, limited runs, collab flavors." } ] } },
        { id: "cta", type: "cta", variant: 0, content: { headline: "Ready to feel the burn?", subhead: "First drop ships this week. Don't sleep on it.", cta: { label: "Grab a bottle", href: "#" } } },
        { id: "footer", type: "footer", variant: 0, content: { brand: "Ember & Ash", tagline: "Bottled chaos, in a good way.", columns: [ { title: "Shop", links: [ { label: "All sauces", href: "#" }, { label: "Merch", href: "#" } ] }, { title: "Company", links: [ { label: "Our story", href: "#" }, { label: "Contact", href: "#" } ] } ], copyright: "© 2026 Ember & Ash" } },
      ],
    },
    {
      id: "about",
      name: "About",
      path: "/about",
      blocks: [
        { id: "nav2", type: "nav", variant: 0, content: { brand: "Ember & Ash", links: [ { label: "Shop", href: "#" }, { label: "Heat scale", href: "#" }, { label: "About", href: "#about" } ], cta: { label: "Buy a bottle", href: "#" } } },
        { id: "showcase", type: "showcase", variant: 0, content: { heading: "Born in a tiny kitchen", body: "Two friends, a stack of peppers, and a refusal to make boring sauce. Ember & Ash started as a market stall and turned into a movement.", bullets: ["Family chili recipe, remixed", "Carbon-neutral shipping", "1% of sales to food banks"], image: { query: "chili peppers kitchen" } } },
        { id: "footer2", type: "footer", variant: 0, content: { brand: "Ember & Ash", tagline: "Bottled chaos, in a good way.", columns: [ { title: "Shop", links: [ { label: "All sauces", href: "#" } ] } ], copyright: "© 2026 Ember & Ash" } },
      ],
    },
  ],
};
