// CTA block — 3 layout variants. Bold band powered by var(--primary). Themed via CSS vars.
// v0 centered band · v1 split text/button · v2 contained rounded card.
import type { CSSProperties } from 'react';
import type { BlockProps } from './types';
import type { CtaContent } from '@/lib/blocks/schema';

const headline: CSSProperties = {
  fontFamily: 'var(--font-heading)',
  fontWeight: 800,
  lineHeight: 1.08,
  margin: 0,
  fontSize: 'clamp(30px, 4.4vw, 50px)',
};

function Button({ label, onPrimary }: { label: string; onPrimary: boolean }) {
  return (
    <a
      href="#"
      style={{
        display: 'inline-block',
        textDecoration: 'none',
        padding: '15px 30px',
        borderRadius: 'var(--radius)',
        fontWeight: 700,
        fontSize: 16,
        whiteSpace: 'nowrap',
        background: onPrimary ? 'var(--bg)' : 'var(--primary)',
        color: onPrimary ? 'var(--primary)' : 'var(--bg)',
        border: onPrimary ? '1px solid var(--bg)' : '1px solid var(--primary)',
      }}
    >
      {label}
    </a>
  );
}

export default function CtaBlock({ block }: BlockProps) {
  const c = block.content as CtaContent;
  const v = block.variant % 3;

  // ---- v1: split — text left, button right, full-width primary band ----
  if (v === 1) {
    return (
      <section
        data-block="cta"
        data-variant={1}
        style={{ background: 'var(--primary)', color: 'var(--bg)', padding: 'calc(64px * var(--density)) 24px' }}
      >
        <div
          style={{
            maxWidth: 1120,
            margin: '0 auto',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 28,
          }}
        >
          <div style={{ flex: '1 1 380px' }}>
            <h2 style={headline}>{c.headline}</h2>
            {c.subhead && <p style={{ margin: '14px 0 0', fontSize: 18, opacity: 0.85, maxWidth: 560 }}>{c.subhead}</p>}
          </div>
          <Button label={c.cta.label} onPrimary />
        </div>
      </section>
    );
  }

  // ---- v2: contained rounded card sitting on the page bg ----
  if (v === 2) {
    return (
      <section
        data-block="cta"
        data-variant={2}
        style={{ background: 'var(--bg)', color: 'var(--text)', padding: 'calc(56px * var(--density)) 24px' }}
      >
        <div
          style={{
            maxWidth: 1080,
            margin: '0 auto',
            background: 'var(--primary)',
            color: 'var(--bg)',
            borderRadius: 'calc(var(--radius) * 1.5)',
            padding: 'clamp(40px, 6vw, 72px) clamp(28px, 5vw, 64px)',
            textAlign: 'center',
            boxShadow: '0 30px 80px -30px color-mix(in srgb, var(--primary) 70%, transparent)',
          }}
        >
          <h2 style={{ ...headline, marginLeft: 'auto', marginRight: 'auto', maxWidth: 720 }}>{c.headline}</h2>
          {c.subhead && (
            <p style={{ margin: '16px auto 0', fontSize: 18, opacity: 0.85, maxWidth: 560 }}>{c.subhead}</p>
          )}
          <div style={{ marginTop: 30 }}>
            <Button label={c.cta.label} onPrimary />
          </div>
        </div>
      </section>
    );
  }

  // ---- v0: full-width centered primary band ----
  return (
    <section
      data-block="cta"
      data-variant={0}
      style={{ background: 'var(--primary)', color: 'var(--bg)', padding: 'calc(88px * var(--density)) 24px' }}
    >
      <div style={{ maxWidth: 760, margin: '0 auto', textAlign: 'center' }}>
        <h2 style={headline}>{c.headline}</h2>
        {c.subhead && <p style={{ margin: '18px auto 0', fontSize: 19, opacity: 0.85, maxWidth: 560 }}>{c.subhead}</p>}
        <div style={{ marginTop: 32 }}>
          <Button label={c.cta.label} onPrimary />
        </div>
      </div>
    </section>
  );
}
