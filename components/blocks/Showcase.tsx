// Showcase — 3 layout variants (v0 image-right · v1 image-left mirror · v2 stacked centered band).
import type { CSSProperties } from 'react';
import type { ShowcaseContent } from '@/lib/blocks/schema';
import type { BlockProps } from './types';

const headingStyle: CSSProperties = {
  fontFamily: 'var(--font-heading)',
  fontWeight: 800,
  fontSize: 'clamp(28px, 3.8vw, 46px)',
  lineHeight: 1.1,
  letterSpacing: '-0.02em',
  margin: 0,
};
const bodyStyle: CSSProperties = {
  fontSize: 'clamp(16px, 1.5vw, 19px)',
  lineHeight: 1.6,
  color: 'var(--muted)',
  marginTop: 'calc(18px * var(--density))',
};

const placeholder: CSSProperties = { background: 'linear-gradient(135deg, var(--accent), var(--primary))', width: '100%', height: '100%' };

function Bullets({ items, inline }: { items: string[]; inline?: boolean }) {
  return (
    <ul
      style={{
        listStyle: 'none', padding: 0, margin: 'calc(24px * var(--density)) 0 0',
        display: 'flex', flexWrap: 'wrap', gap: inline ? 12 : 14,
        flexDirection: inline ? 'row' : 'column', justifyContent: inline ? 'center' : 'flex-start',
      }}
    >
      {items.map((b) =>
        inline ? (
          <li key={b} style={{ background: 'var(--surface)', border: '1px solid var(--bg)', borderRadius: 'var(--radius)', padding: '8px 16px', fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>
            {b}
          </li>
        ) : (
          <li key={b} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', fontSize: 16, color: 'var(--text)' }}>
            <span style={{ color: 'var(--accent)', fontWeight: 800, lineHeight: 1.5 }}>✓</span>
            <span style={{ color: 'var(--muted)', lineHeight: 1.5 }}>{b}</span>
          </li>
        )
      )}
    </ul>
  );
}

function ImageBox({ url, alt, ratio = '4 / 3' }: { url?: string; alt: string; ratio?: string }) {
  return (
    <div style={{ borderRadius: 'var(--radius)', overflow: 'hidden', aspectRatio: ratio, minHeight: 260, boxShadow: '0 30px 60px -24px rgba(0,0,0,0.35)' }}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={alt} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      ) : (
        <div style={placeholder} />
      )}
    </div>
  );
}

export default function ShowcaseBlock({ block }: BlockProps) {
  const c = block.content as ShowcaseContent;
  const v = block.variant;
  const alt = c.image?.alt || c.heading;
  const section: CSSProperties = { padding: 'calc(88px * var(--density)) 24px', background: 'var(--bg)' };

  const Text = (
    <div>
      <h2 style={headingStyle}>{c.heading}</h2>
      <p style={bodyStyle}>{c.body}</p>
      {c.bullets && c.bullets.length > 0 && <Bullets items={c.bullets} />}
    </div>
  );

  // v2 — stacked centered band: copy on top, inline bullet pills, full-width image below.
  if (v === 2) {
    return (
      <section data-block="showcase" data-variant={v} style={{ ...section, background: 'var(--surface)' }}>
        <div style={{ maxWidth: 980, margin: '0 auto', textAlign: 'center' }}>
          <h2 style={headingStyle}>{c.heading}</h2>
          <p style={{ ...bodyStyle, maxWidth: 720, marginLeft: 'auto', marginRight: 'auto' }}>{c.body}</p>
          {c.bullets && c.bullets.length > 0 && <Bullets items={c.bullets} inline />}
        </div>
        <div style={{ maxWidth: 1200, margin: 'calc(48px * var(--density)) auto 0' }}>
          <ImageBox url={c.image?.url} alt={alt} ratio="16 / 7" />
        </div>
      </section>
    );
  }

  // v0 / v1 — split; v1 mirrors so the image sits on the left.
  const mirror = v === 1;
  return (
    <section data-block="showcase" data-variant={v} style={section}>
      <div
        style={{
          maxWidth: 1200, margin: '0 auto', display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 'calc(56px * var(--density))', alignItems: 'center',
        }}
      >
        <div style={{ order: mirror ? 2 : 1 }}>{Text}</div>
        <div style={{ order: mirror ? 1 : 2 }}>
          <ImageBox url={c.image?.url} alt={alt} />
        </div>
      </div>
    </section>
  );
}
