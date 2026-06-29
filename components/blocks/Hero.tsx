// Hero — 3 layout variants (v0 split image-right · v1 centered no image · v2 full-bleed bg image).
import type { CSSProperties } from 'react';
import type { HeroContent } from '@/lib/blocks/schema';
import type { BlockProps } from './types';

function Eyebrow({ text }: { text: string }) {
  return (
    <span
      style={{
        display: 'inline-block',
        fontSize: 13,
        fontWeight: 700,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: 'var(--accent)',
        marginBottom: 16,
      }}
    >
      {text}
    </span>
  );
}

function Ctas({ c, center }: { c: HeroContent; center?: boolean }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 'calc(28px * var(--density))', justifyContent: center ? 'center' : 'flex-start' }}>
      <a
        href={c.primaryCta.href}
        style={{
          padding: '14px 28px', borderRadius: 'var(--radius)', fontWeight: 700, fontSize: 16,
          textDecoration: 'none', background: 'var(--primary)', color: 'var(--bg)', border: '1px solid var(--primary)',
        }}
      >
        {c.primaryCta.label}
      </a>
      {c.secondaryCta && (
        <a
          href={c.secondaryCta.href}
          style={{
            padding: '14px 28px', borderRadius: 'var(--radius)', fontWeight: 600, fontSize: 16,
            textDecoration: 'none', background: 'transparent', color: 'var(--text)', border: '1px solid var(--muted)',
          }}
        >
          {c.secondaryCta.label}
        </a>
      )}
    </div>
  );
}

const placeholder: CSSProperties = {
  background: 'linear-gradient(135deg, var(--primary), var(--accent))',
  width: '100%', height: '100%',
};

export default function HeroBlock({ block }: BlockProps) {
  const c = block.content as HeroContent;
  const v = block.variant;
  const img = c.image;
  const alt = img?.alt || c.headline;

  const headingStyle: CSSProperties = {
    fontFamily: 'var(--font-heading)',
    fontWeight: 800,
    fontSize: 'clamp(34px, 5.2vw, 60px)',
    lineHeight: 1.05,
    letterSpacing: '-0.02em',
    margin: 0,
  };
  const subStyle: CSSProperties = {
    fontSize: 'clamp(16px, 1.6vw, 20px)',
    lineHeight: 1.55,
    color: 'var(--muted)',
    marginTop: 'calc(20px * var(--density))',
    maxWidth: 560,
  };

  // v1 — centered, no image.
  if (v === 1) {
    return (
      <section data-block="hero" data-variant={v} style={{ padding: 'calc(112px * var(--density)) 24px', background: 'var(--bg)', textAlign: 'center' }}>
        <div style={{ maxWidth: 820, margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {c.eyebrow && <Eyebrow text={c.eyebrow} />}
          <h1 style={headingStyle}>{c.headline}</h1>
          <p style={{ ...subStyle, maxWidth: 640, marginLeft: 'auto', marginRight: 'auto' }}>{c.subhead}</p>
          <Ctas c={c} center />
        </div>
      </section>
    );
  }

  // v2 — full-bleed background image with overlay.
  if (v === 2) {
    return (
      <section
        data-block="hero"
        data-variant={v}
        style={{ position: 'relative', padding: 'calc(140px * var(--density)) 24px', overflow: 'hidden', background: 'var(--bg)' }}
      >
        {img?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img.url} alt={alt} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <div style={{ position: 'absolute', inset: 0, ...placeholder }} />
        )}
        <div
          style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(90deg, rgba(0,0,0,0.72), rgba(0,0,0,0.35))',
            mixBlendMode: 'multiply',
          }}
        />
        <div style={{ position: 'relative', maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ maxWidth: 640, color: '#fff' }}>
            {c.eyebrow && (
              <span style={{ display: 'inline-block', fontSize: 13, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: 16 }}>{c.eyebrow}</span>
            )}
            <h1 style={{ ...headingStyle, color: '#fff' }}>{c.headline}</h1>
            <p style={{ ...subStyle, color: 'rgba(255,255,255,0.85)' }}>{c.subhead}</p>
            <Ctas c={c} />
          </div>
        </div>
      </section>
    );
  }

  // v0 — split: text left, image right.
  return (
    <section data-block="hero" data-variant={v} style={{ padding: 'calc(96px * var(--density)) 24px', background: 'var(--bg)' }}>
      <div
        style={{
          maxWidth: 1200, margin: '0 auto', display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 'calc(48px * var(--density))', alignItems: 'center',
        }}
      >
        <div>
          {c.eyebrow && <Eyebrow text={c.eyebrow} />}
          <h1 style={headingStyle}>{c.headline}</h1>
          <p style={subStyle}>{c.subhead}</p>
          <Ctas c={c} />
        </div>
        <div
          style={{
            borderRadius: 'var(--radius)', overflow: 'hidden', aspectRatio: '4 / 3',
            boxShadow: '0 30px 60px -20px rgba(0,0,0,0.35)', minHeight: 280,
          }}
        >
          {img?.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img.url} alt={alt} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          ) : (
            <div style={placeholder} />
          )}
        </div>
      </div>
    </section>
  );
}
