// Pexels stock-imagery integration (B6). docs/spec.md §1, interfaces.md §B6.
// searchPhoto(query) -> {url, alt} | null (null => caller keeps placeholder).
// fillImages(doc) -> walks every block, fills ImageRef.url/.alt for any ImageRef
// that has a `query` and no `url`. Bounded-concurrency, mutates a clone.
import type { SiteDoc, ImageRef } from '@/lib/blocks/schema';

const PEXELS_API_KEY = process.env.PEXELS_API_KEY || '';
const ENDPOINT = 'https://api.pexels.com/v1/search';

// In-memory cache keyed by query. Survives across requests in the long-lived
// Node process; promise-valued so concurrent callers coalesce on one fetch.
const g = globalThis as unknown as { __forgePexels?: Map<string, Promise<PexelsResult>> };
const cache: Map<string, Promise<PexelsResult>> = g.__forgePexels ?? (g.__forgePexels = new Map());

export type PexelsResult = { url: string; alt: string } | null;

interface PexelsPhoto {
  src?: { landscape?: string; large?: string; original?: string };
  alt?: string;
  photographer?: string;
}
interface PexelsResponse { photos?: PexelsPhoto[]; }

/** Fetch a single landscape photo for `query`. Returns null if no key / failure. */
export function searchPhoto(query: string): Promise<PexelsResult> {
  const key = query.trim().toLowerCase();
  if (!key) return Promise.resolve(null);
  const hit = cache.get(key);
  if (hit) return hit;
  const p = doSearch(query);
  cache.set(key, p);
  // Don't cache a transient failure forever — drop nulls so a retry can succeed.
  p.then((r) => { if (r === null) cache.delete(key); }).catch(() => cache.delete(key));
  return p;
}

async function doSearch(query: string): Promise<PexelsResult> {
  if (!PEXELS_API_KEY) return null;
  try {
    const url = `${ENDPOINT}?query=${encodeURIComponent(query)}&per_page=1&orientation=landscape`;
    const res = await fetch(url, { headers: { Authorization: PEXELS_API_KEY } });
    if (!res.ok) return null;
    const data = (await res.json()) as PexelsResponse;
    const photo = data.photos?.[0];
    const src = photo?.src?.landscape || photo?.src?.large || photo?.src?.original;
    if (!src) return null;
    const alt = photo?.alt?.trim() || query;
    return { url: src, alt };
  } catch {
    return null;
  }
}

// --- fillImages -------------------------------------------------------------

/** True for an ImageRef-shaped node that still needs a url. */
function needsFill(v: unknown): v is ImageRef {
  return (
    !!v && typeof v === 'object' &&
    typeof (v as ImageRef).query === 'string' &&
    (v as ImageRef).query.trim().length > 0 &&
    !(v as ImageRef).url
  );
}

/** Recursively collect every unfilled ImageRef anywhere in the doc tree
 * (block.image, block.content.image, testimonials items[].image/avatars, etc.). */
function collectRefs(node: unknown, out: ImageRef[]): void {
  if (!node || typeof node !== 'object') return;
  if (needsFill(node)) { out.push(node as ImageRef); return; }
  if (Array.isArray(node)) { for (const item of node) collectRefs(item, out); return; }
  for (const val of Object.values(node as Record<string, unknown>)) collectRefs(val, out);
}

/** Run async `worker` over `items` with at most `limit` in flight. */
async function mapBounded<T>(items: T[], limit: number, worker: (t: T) => Promise<void>): Promise<void> {
  let i = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      await worker(items[idx]);
    }
  });
  await Promise.all(runners);
}

/** Fill ImageRef.url/.alt for every image.query in the doc. Mutates a clone. */
export async function fillImages(doc: SiteDoc): Promise<SiteDoc> {
  const clone: SiteDoc = structuredClone(doc);
  const refs: ImageRef[] = [];
  collectRefs(clone, refs);
  await mapBounded(refs, 8, async (ref) => {
    const found = await searchPhoto(ref.query);
    if (found) {
      ref.url = found.url;
      if (!ref.alt) ref.alt = found.alt;
    }
  });
  return clone;
}
