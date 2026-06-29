// Nav — 3 layout variants (v0 spread · v1 centered stack · v2 three-zone grid).
// Themed exclusively via CSS custom props injected by SiteRenderer.
import type { CSSProperties } from 'react';
import type { NavContent } from '@/lib/blocks/schema';
import type { BlockProps } from './types';

const wordmark: CSSProperties = {
  fontFamily: 'var(--font-heading)',
  fontWeight: 800,
  fontSize: 'clamp(18px, 2vw, 22px)',
  letterSpacing: '-0.02em',
  color: 'var(--text)',
  textDecoration: 'none',
  whiteSpace: 'nowrap',
};

const linkStyle: CSSProperties = {
  color: 'var(--muted)',
  textDecoration: 'none',
  fontSize: 15,
  fontWeight: 500,
  whiteSpace: 'nowrap',
};

function CtaButton({ label, href, ghost = false }: { label: string; href: string; ghost?: boolean }) {
  return (
    <a
      href={href}
      style={{
        display: 'inline-block',
        padding: '10px 18px',
        borderRadius: 'var(--radius)',
        fontSize: 14,
        fontWeight: 700,
        textDecoration: 'none',
        whiteSpace: 'nowrap',
        background: ghost ? 'transparent' : 'var(--primary)',
        color: ghost ? 'var(--text)' : 'var(--bg)',
        border: ghost ? '1px solid var(--muted)' : '1px solid var(--primary)',
      }}
    >
      {label}
    </a>
  );
}

export default function NavBlock({ block }: BlockProps) {
  const c = block.content as NavContent;
  // brandHref is injected by the /s route's link-wiring so the wordmark returns to the
  // generated site's own home, not Forge's landing. Falls back to "/" if unset.
  const brandHref = (c as { brandHref?: string }).brandHref ?? '/';
  const v = block.variant;

  const shell: CSSProperties = {
    position: 'sticky',
    top: 0,
    zIndex: 50,
    background: 'var(--surface)',
    borderBottom: '1px solid var(--bg)',
    backdropFilter: 'saturate(160%) blur(6px)',
  };
  const inner: CSSProperties = {
    maxWidth: 1200,
    margin: '0 auto',
    padding: 'calc(16px * var(--density)) 24px',
  };

  // v1 — centered stack: brand on top, links + cta in a centered row below.
  if (v === 1) {
    return (
      <nav data-block="nav" data-variant={v} style={shell}>
        <div style={{ ...inner, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'calc(12px * var(--density))' }}>
          <a href={brandHref} style={{ ...wordmark, fontSize: 'clamp(20px, 2.4vw, 26px)' }}>{c.brand}</a>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 22 }}>
            {c.links.map((l) => (
              <a key={l.href + l.label} href={l.href} style={linkStyle}>{l.label}</a>
            ))}
            {c.cta && <CtaButton label={c.cta.label} href={c.cta.href} />}
          </div>
        </div>
      </nav>
    );
  }

  // v2 — three-zone grid: brand left | links centered | cta right.
  if (v === 2) {
    return (
      <nav data-block="nav" data-variant={v} style={shell}>
        <div style={{ ...inner, display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 16 }}>
          <a href={brandHref} style={wordmark}>{c.brand}</a>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 24 }}>
            {c.links.map((l) => (
              <a key={l.href + l.label} href={l.href} style={linkStyle}>{l.label}</a>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            {c.cta ? <CtaButton label={c.cta.label} href={c.cta.href} /> : <span />}
          </div>
        </div>
      </nav>
    );
  }

  // v0 — classic spread: brand left, links + cta pushed right.
  return (
    <nav data-block="nav" data-variant={v} style={shell}>
      <div style={{ ...inner, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        <a href={brandHref} style={wordmark}>{c.brand}</a>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 26 }}>
          {c.links.map((l) => (
            <a key={l.href + l.label} href={l.href} style={linkStyle}>{l.label}</a>
          ))}
          {c.cta && <CtaButton label={c.cta.label} href={c.cta.href} />}
        </div>
      </div>
    </nav>
  );
}
