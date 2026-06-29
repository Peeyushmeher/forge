// FAQ block — 3 layout variants. Native <details>/<summary> accordion (NO JS, server component).
// v0 single column · v1 two column · v2 split with heading aside.
import type { CSSProperties } from 'react';
import type { BlockProps } from './types';
import type { FaqContent } from '@/lib/blocks/schema';

const section: CSSProperties = {
  padding: 'calc(72px * var(--density)) 24px',
  background: 'var(--bg)',
  color: 'var(--text)',
};
const h2: CSSProperties = {
  fontFamily: 'var(--font-heading)',
  fontWeight: 800,
  fontSize: 'clamp(28px, 4vw, 42px)',
  lineHeight: 1.1,
  margin: 0,
};

type QA = FaqContent['items'][number];

function Item({ qa, open = false }: { qa: QA; open?: boolean }) {
  return (
    <details
      open={open}
      style={{
        background: 'var(--surface)',
        borderRadius: 'var(--radius)',
        border: '1px solid color-mix(in srgb, var(--text) 12%, transparent)',
        padding: '4px 20px',
      }}
    >
      <summary
        style={{
          listStyle: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          padding: '16px 0',
          fontFamily: 'var(--font-heading)',
          fontWeight: 600,
          fontSize: 17,
        }}
      >
        <span>{qa.q}</span>
        <span
          aria-hidden
          style={{
            flex: '0 0 auto',
            width: 22,
            height: 22,
            borderRadius: 999,
            background: 'var(--primary)',
            color: 'var(--bg)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 16,
            fontWeight: 800,
            lineHeight: 1,
          }}
        >
          +
        </span>
      </summary>
      <div style={{ padding: '0 0 18px', color: 'var(--muted)', fontSize: 15.5, lineHeight: 1.6 }}>{qa.a}</div>
    </details>
  );
}

export default function FaqBlock({ block }: BlockProps) {
  const c = block.content as FaqContent;
  const v = block.variant % 3;
  const items = c.items ?? [];

  // ---- v1: two-column grid ----
  if (v === 1) {
    return (
      <section data-block="faq" data-variant={1} style={section}>
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          <h2 style={{ ...h2, textAlign: 'center', marginBottom: 44 }}>{c.heading}</h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: 16,
              alignItems: 'start',
            }}
          >
            {items.map((qa, i) => (
              <Item key={i} qa={qa} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  // ---- v2: split — heading aside on the left, list on the right ----
  if (v === 2) {
    return (
      <section data-block="faq" data-variant={2} style={section}>
        <div
          style={{
            maxWidth: 1080,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 'clamp(28px, 5vw, 64px)',
            alignItems: 'start',
          }}
        >
          <aside style={{ position: 'sticky', top: 24 }}>
            <h2 style={h2}>{c.heading}</h2>
            <p style={{ color: 'var(--muted)', fontSize: 16, marginTop: 14, lineHeight: 1.5 }}>
              Everything you need to know. Tap a question to expand.
            </p>
          </aside>
          <div style={{ display: 'grid', gap: 14 }}>
            {items.map((qa, i) => (
              <Item key={i} qa={qa} open={i === 0} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  // ---- v0: single centered column ----
  return (
    <section data-block="faq" data-variant={0} style={section}>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <h2 style={{ ...h2, textAlign: 'center', marginBottom: 44 }}>{c.heading}</h2>
        <div style={{ display: 'grid', gap: 14 }}>
          {items.map((qa, i) => (
            <Item key={i} qa={qa} />
          ))}
        </div>
      </div>
    </section>
  );
}
