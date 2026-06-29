import type { SiteDoc } from '@/lib/blocks/schema';
import { designVars, googleFontHref } from '@/lib/blocks/tokens';
import { registry } from './blocks/registry';

// Renders one page of a SiteDoc. Used by the live /s/[id] route and by Playwright screenshots.
export function SiteRenderer({ doc, pageId }: { doc: SiteDoc; pageId?: string }) {
  const page = doc.pages.find((p) => p.id === pageId) ?? doc.pages[0];
  if (!page) return null;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel="stylesheet" href={googleFontHref(doc.design)} />
      <div style={designVars(doc.design)}>
        {page.blocks.map((b) => {
          const C = registry[b.type];
          return C ? <C key={b.id} block={b as never} design={doc.design} /> : null;
        })}
      </div>
    </>
  );
}
