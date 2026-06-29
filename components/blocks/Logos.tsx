// Logos — 3 layout variants (v0 centered strip · v1 inline caption+row · v2 bordered card grid).
import type { CSSProperties } from 'react';
import type { LogosContent } from '@/lib/blocks/schema';
import type { BlockProps } from './types';

const captionStyle: CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: 'var(--muted)',
};

const nameStyle: CSSProperties = {
  fontFamily: 'var(--font-heading)',
  fontWeight: 700,
  fontSize: 'clamp(16px, 1.8vw, 22px)',
  color: 'var(--text)',
  opacity: 0.7,
  whiteSpace: 'nowrap',
};

export default function LogosBlock({ block }: BlockProps) {
  const c = block.content as LogosContent;
  const v = block.variant;

  const section: CSSProperties = {
    padding: 'calc(56px * var(--density)) 24px',
    background: 'var(--surface)',
  };

  // v1 — caption on the left, names flowing in a row to the right.
  if (v === 1) {
    return (
      <section data-block="logos" data-variant={v} style={section}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'calc(40px * var(--density))' }}>
          <p style={{ ...captionStyle, flex: '0 0 auto', maxWidth: 200 }}>{c.caption}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'clamp(20px, 4vw, 48px)', flex: 1 }}>
            {c.names.map((n) => (
              <span key={n} style={nameStyle}>{n}</span>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // v2 — bordered card grid.
  if (v === 2) {
    return (
      <section data-block="logos" data-variant={v} style={section}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <p style={{ ...captionStyle, textAlign: 'center', marginBottom: 'calc(28px * var(--density))' }}>{c.caption}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 1, background: 'var(--bg)', border: '1px solid var(--bg)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
            {c.names.map((n) => (
              <div key={n} style={{ background: 'var(--surface)', padding: '28px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ ...nameStyle, opacity: 0.85 }}>{n}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // v0 — centered caption above a single wrapping strip.
  return (
    <section data-block="logos" data-variant={v} style={section}>
      <div style={{ maxWidth: 1100, margin: '0 auto', textAlign: 'center' }}>
        <p style={{ ...captionStyle, marginBottom: 'calc(28px * var(--density))' }}>{c.caption}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 'clamp(24px, 5vw, 56px)' }}>
          {c.names.map((n) => (
            <span key={n} style={nameStyle}>{n}</span>
          ))}
        </div>
      </div>
    </section>
  );
}
