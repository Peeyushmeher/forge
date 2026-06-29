// In-memory SiteDoc store — lets the full build → reveal loop work locally with NO
// external setup (Supabase optional). Survives HMR via globalThis. Supabase, when
// configured, is the durable/production layer on top; this is the always-on fallback.
import type { SiteDoc } from '@/lib/blocks/schema';

export interface StoredBuild {
  doc: SiteDoc;
  brandKit?: unknown;
  social?: unknown;
  runId: string;
  at: number;
}

const g = globalThis as unknown as { __forgeStore?: Map<string, StoredBuild> };
const store = g.__forgeStore ?? (g.__forgeStore = new Map<string, StoredBuild>());

export function putBuild(projectId: string, b: StoredBuild): void {
  if (!projectId) return;
  store.set(projectId, b);
  // Keep memory bounded (last 50 builds).
  if (store.size > 50) {
    const oldest = [...store.entries()].sort((a, b) => a[1].at - b[1].at)[0];
    if (oldest) store.delete(oldest[0]);
  }
}

export function getBuild(projectId: string): StoredBuild | undefined {
  return store.get(projectId);
}
