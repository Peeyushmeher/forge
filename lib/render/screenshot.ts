// Isolated Playwright screenshot helper for the swarm pipeline (W2 tournament,
// W4 render, W5 vision critic). Kept deliberately standalone + swappable: it
// renders a SiteDoc's blocks to a self-contained data-URL HTML page (design
// tokens applied) and screenshots it with headless chromium — so it works with
// in-progress / unsaved docs and needs no running Next server.
//
// B3/B5 may later replace this with a version that screenshots the real
// `/s/[projectId]` route; the `screenshotBlocks(doc, blockIds)` signature is the
// contract the orchestrator depends on, so a swap is drop-in.
//
// Robustness: if the chromium binary isn't downloaded (or launch fails for any
// reason) we return a 1x1 transparent PNG so the whole pipeline still runs end
// to end and the vision agents simply get a blank frame to score.
import type { Browser } from 'playwright';
import type { SiteDoc, DesignSpec, Block } from '@/lib/blocks/schema';

// 1x1 transparent PNG — the universal "screenshot unavailable" fallback.
const ONE_PX_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

// Re-use one browser across the whole run (survives HMR via globalThis).
// A single shared launch PROMISE — so the ~24 concurrent W5 critics all await
// the same launch instead of racing a boolean flag (which made later callers
// get a null browser -> 1x1 PNG -> Gemma 400).
const g = globalThis as unknown as {
  __forgeBrowserP?: Promise<Browser | null>;
};

function getBrowser(): Promise<Browser | null> {
  if (!g.__forgeBrowserP) {
    g.__forgeBrowserP = (async () => {
      try {
        const { chromium } = await import('playwright');
        return await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
      } catch (e) {
        console.warn('[screenshot] chromium unavailable, using fallback frame:', (e as Error)?.message);
        return null;
      }
    })();
  }
  return g.__forgeBrowserP;
}

/**
 * Render the given blocks (by id) from `doc` and return a PNG Buffer.
 * If `blockIds` is empty or matches nothing, every block in the doc is rendered.
 */
export interface ShotOpts {
  jpeg?: boolean;      // JPEG (much smaller) — use for multi-image judge calls to avoid 413
  quality?: number;    // JPEG quality 1-100
  width?: number;      // viewport width
  fullPage?: boolean;  // default true
}

export async function screenshotBlocks(
  doc: SiteDoc,
  blockIds: string[] = [],
  opts: ShotOpts = {},
): Promise<Buffer> {
  const browser = await getBrowser();
  if (!browser) return ONE_PX_PNG;

  const width = opts.width ?? 1280;
  const fullPage = opts.fullPage ?? true;
  let page: Awaited<ReturnType<Browser['newPage']>> | undefined;
  try {
    const blocks = collectBlocks(doc, blockIds);
    const html = renderHtml(doc.design, blocks);
    page = await browser.newPage({ viewport: { width, height: 720 } });
    await page.setContent(html, { waitUntil: 'load', timeout: 8000 });
    const buf = opts.jpeg
      ? await page.screenshot({ type: 'jpeg', quality: opts.quality ?? 60, fullPage })
      : await page.screenshot({ type: 'png', fullPage });
    return buf as Buffer;
  } catch (e) {
    console.warn('[screenshot] render failed, using 1x1 fallback:', (e as Error)?.message);
    return ONE_PX_PNG;
  } finally {
    if (page) await page.close().catch(() => {});
  }
}

// ---------------------------------------------------------------------------
// Minimal generic SiteDoc -> HTML renderer (enough fidelity for vision scoring:
// palette/contrast, type hierarchy, image presence). Not the production kit.
// ---------------------------------------------------------------------------

function collectBlocks(doc: SiteDoc, ids: string[]): Block[] {
  const all = doc.pages.flatMap((p) => p.blocks);
  if (!ids.length) return all;
  const want = new Set(ids);
  const picked = all.filter((b) => want.has(b.id));
  return picked.length ? picked : all;
}

function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"]/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
}

function radiusPx(r: DesignSpec['radius']): string {
  return r === 'sharp' ? '0px' : r === 'round' ? '999px' : '12px';
}
function padBlock(d: DesignSpec['density']): string {
  return d === 'tight' ? '32px' : d === 'airy' ? '96px' : '56px';
}

function imgHtml(ref: { url?: string; alt?: string } | undefined): string {
  if (ref?.url) {
    return `<img src="${esc(ref.url)}" alt="${esc(ref.alt)}" style="width:100%;max-height:340px;object-fit:cover;border-radius:var(--radius);"/>`;
  }
  // Placeholder swatch when Pexels hasn't filled the url (or there's no image).
  return `<div style="width:100%;height:240px;background:var(--surface);border:1px solid var(--muted);border-radius:var(--radius);display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:13px;">image</div>`;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function renderBlock(block: Block): string {
  const c = block.content as any;
  const wrap = (inner: string, surface = false) =>
    `<section style="padding:var(--pad) 48px;background:${surface ? 'var(--surface)' : 'var(--bg)'};">${inner}</section>`;

  switch (block.type) {
    case 'nav':
      return `<nav style="display:flex;justify-content:space-between;align-items:center;padding:20px 48px;background:var(--surface);">
        <strong style="font-family:var(--fh);color:var(--text);font-size:20px;">${esc(c.brand)}</strong>
        <span style="color:var(--muted);">${(c.links ?? []).map((l: any) => `<a style="color:var(--muted);margin-left:20px;text-decoration:none;">${esc(l.label)}</a>`).join('')}</span>
        ${c.cta ? `<a style="background:var(--primary);color:var(--bg);padding:10px 18px;border-radius:var(--radius);text-decoration:none;">${esc(c.cta.label)}</a>` : ''}
      </nav>`;
    case 'hero':
      return wrap(`<div style="max-width:880px;margin:0 auto;text-align:center;">
        ${c.eyebrow ? `<div style="color:var(--accent);font-weight:600;letter-spacing:.08em;text-transform:uppercase;font-size:13px;">${esc(c.eyebrow)}</div>` : ''}
        <h1 style="font-family:var(--fh);color:var(--text);font-size:52px;line-height:1.05;margin:16px 0;">${esc(c.headline)}</h1>
        <p style="color:var(--muted);font-size:20px;max-width:620px;margin:0 auto 28px;">${esc(c.subhead)}</p>
        <a style="background:var(--primary);color:var(--bg);padding:14px 28px;border-radius:var(--radius);text-decoration:none;font-weight:600;">${esc(c.primaryCta?.label)}</a>
        <div style="margin-top:40px;">${imgHtml(block.image ?? c.image)}</div>
      </div>`);
    case 'logos':
      return wrap(`<div style="text-align:center;">
        <p style="color:var(--muted);margin-bottom:20px;">${esc(c.caption)}</p>
        <div style="display:flex;gap:36px;justify-content:center;flex-wrap:wrap;color:var(--text);font-weight:600;opacity:.7;">${(c.names ?? []).map((n: any) => `<span>${esc(n)}</span>`).join('')}</div>
      </div>`, true);
    case 'features':
      return wrap(`<div style="max-width:1000px;margin:0 auto;">
        <h2 style="font-family:var(--fh);color:var(--text);font-size:36px;text-align:center;">${esc(c.heading)}</h2>
        ${c.subheading ? `<p style="color:var(--muted);text-align:center;margin-bottom:36px;">${esc(c.subheading)}</p>` : ''}
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:32px;">
          ${(c.items ?? []).map((it: any) => `<div style="background:var(--surface);padding:24px;border-radius:var(--radius);">
            <h3 style="font-family:var(--fh);color:var(--text);font-size:18px;margin-bottom:8px;">${esc(it.title)}</h3>
            <p style="color:var(--muted);font-size:15px;">${esc(it.body)}</p></div>`).join('')}
        </div></div>`);
    case 'showcase':
      return wrap(`<div style="max-width:1000px;margin:0 auto;display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center;">
        <div><h2 style="font-family:var(--fh);color:var(--text);font-size:34px;">${esc(c.heading)}</h2>
        <p style="color:var(--muted);margin:16px 0;">${esc(c.body)}</p>
        <ul style="color:var(--text);">${(c.bullets ?? []).map((b: any) => `<li>${esc(b)}</li>`).join('')}</ul></div>
        <div>${imgHtml(block.image ?? c.image)}</div></div>`);
    case 'testimonials':
      return wrap(`<div style="max-width:1000px;margin:0 auto;">
        ${c.heading ? `<h2 style="font-family:var(--fh);color:var(--text);font-size:34px;text-align:center;margin-bottom:32px;">${esc(c.heading)}</h2>` : ''}
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:24px;">
        ${(c.items ?? []).map((t: any) => `<blockquote style="background:var(--surface);padding:24px;border-radius:var(--radius);margin:0;">
          <p style="color:var(--text);font-size:17px;">"${esc(t.quote)}"</p>
          <footer style="color:var(--muted);margin-top:12px;">${esc(t.name)} — ${esc(t.role)}</footer></blockquote>`).join('')}
        </div></div>`, true);
    case 'pricing':
      return wrap(`<div style="max-width:1000px;margin:0 auto;text-align:center;">
        <h2 style="font-family:var(--fh);color:var(--text);font-size:36px;">${esc(c.heading)}</h2>
        ${c.subheading ? `<p style="color:var(--muted);margin-bottom:32px;">${esc(c.subheading)}</p>` : ''}
        <div style="display:grid;grid-template-columns:repeat(${Math.max(1, (c.tiers ?? []).length)},1fr);gap:24px;margin-top:32px;">
        ${(c.tiers ?? []).map((t: any) => `<div style="background:var(--surface);padding:28px;border-radius:var(--radius);border:${t.featured ? '2px solid var(--primary)' : '1px solid var(--muted)'};">
          <h3 style="font-family:var(--fh);color:var(--text);">${esc(t.name)}</h3>
          <div style="color:var(--text);font-size:34px;font-weight:700;margin:12px 0;">${esc(t.price)}<span style="font-size:14px;color:var(--muted);">${esc(t.period)}</span></div>
          <ul style="color:var(--muted);text-align:left;list-style:none;padding:0;">${(t.features ?? []).map((f: any) => `<li style="margin:6px 0;">${esc(f)}</li>`).join('')}</ul>
          <a style="display:block;margin-top:16px;background:var(--primary);color:var(--bg);padding:12px;border-radius:var(--radius);text-decoration:none;">${esc(t.cta)}</a></div>`).join('')}
        </div></div>`);
    case 'faq':
      return wrap(`<div style="max-width:760px;margin:0 auto;">
        <h2 style="font-family:var(--fh);color:var(--text);font-size:34px;text-align:center;margin-bottom:28px;">${esc(c.heading)}</h2>
        ${(c.items ?? []).map((q: any) => `<div style="border-bottom:1px solid var(--surface);padding:16px 0;">
          <strong style="color:var(--text);">${esc(q.q)}</strong>
          <p style="color:var(--muted);margin-top:6px;">${esc(q.a)}</p></div>`).join('')}
      </div>`);
    case 'cta':
      return wrap(`<div style="max-width:760px;margin:0 auto;text-align:center;">
        <h2 style="font-family:var(--fh);color:var(--text);font-size:40px;">${esc(c.headline)}</h2>
        ${c.subhead ? `<p style="color:var(--muted);margin:16px 0 28px;">${esc(c.subhead)}</p>` : ''}
        <a style="background:var(--primary);color:var(--bg);padding:14px 30px;border-radius:var(--radius);text-decoration:none;font-weight:600;">${esc(c.cta?.label)}</a>
      </div>`, true);
    case 'footer':
      return `<footer style="padding:48px;background:var(--surface);color:var(--muted);">
        <strong style="font-family:var(--fh);color:var(--text);">${esc(c.brand)}</strong>
        ${c.tagline ? `<p style="margin:8px 0;">${esc(c.tagline)}</p>` : ''}
        <div style="display:flex;gap:48px;margin:20px 0;">${(c.columns ?? []).map((col: any) => `<div><div style="color:var(--text);font-weight:600;">${esc(col.title)}</div>${(col.links ?? []).map((l: any) => `<div>${esc(l.label)}</div>`).join('')}</div>`).join('')}</div>
        <small>${esc(c.copyright)}</small></footer>`;
    default:
      return wrap(`<pre style="color:var(--muted);">${esc(JSON.stringify(block.content))}</pre>`);
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

function renderHtml(design: DesignSpec, blocks: Block[]): string {
  const p = design.palette;
  const body = blocks.map(renderBlock).join('\n');
  return `<!doctype html><html><head><meta charset="utf-8"/>
<style>
  :root{
    --bg:${esc(p.bg)};--surface:${esc(p.surface)};--text:${esc(p.text)};
    --muted:${esc(p.muted)};--primary:${esc(p.primary)};--accent:${esc(p.accent)};
    --radius:${radiusPx(design.radius)};--pad:${padBlock(design.density)};
    --fh:'${esc(design.fontHeading)}',system-ui,sans-serif;
    --fb:'${esc(design.fontBody)}',system-ui,sans-serif;
  }
  *{box-sizing:border-box;margin:0;}
  body{background:var(--bg);font-family:var(--fb);color:var(--text);}
</style></head><body>${body}</body></html>`;
}
