// Bounded-concurrency map. The gemma client already enforces per-key RPM/TPM
// token buckets (lib/gemma/client.ts), so this only caps the number of in-flight
// promises to keep a sane fan-out without overwhelming the event loop / sockets.
// docs/spec.md §5: "Orchestrator maxes pool concurrency under the token bucket".

/**
 * Run `fn` over every item with at most `limit` promises in flight at once.
 * Results are returned in input order. If any `fn` rejects, mapPool rejects.
 *
 * `fn` receives the item and its index — call it with a thunk-style body, e.g.
 *   await mapPool(blocks, (b) => blockWriter({ ... }, ctx), 32)
 */
export async function mapPool<T, R>(
  items: readonly T[],
  fn: (item: T, index: number) => Promise<R>,
  limit = 32,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  if (items.length === 0) return results;
  const workers = Math.max(1, Math.min(limit, items.length));
  let cursor = 0;
  const run = async (): Promise<void> => {
    for (;;) {
      const i = cursor++;
      if (i >= items.length) return;
      results[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: workers }, run));
  return results;
}
