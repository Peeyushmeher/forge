// Testimonials block — 3 layout variants. Themed purely via DesignSpec CSS vars.
// v0 grid · v1 carousel-row (CSS scroll) · v2 single-large feature.
import type { CSSProperties } from 'react';
import type { BlockProps } from './types';
import type { TestimonialsContent } from '@/lib/blocks/schema';

const section: CSSProperties = {
  padding: 'calc(72px * var(--density)) 24px',
  background: 'var(--bg)',
  color: 'var(--text)',
};
const shell: CSSProperties = { maxWidth: 1120, margin: '0 auto' };
const h2: CSSProperties = {
  fontFamily: 'var(--font-heading)',
  fontWeight: 800,
  fontSize: 'clamp(28px, 4vw, 42px)',
  lineHeight: 1.1,
  margin: 0,
};

type Item = TestimonialsContent['items'][number];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

function Avatar({ item, size = 48 }: { item: Item; size?: number }) {
  const url = item.image?.url;
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={item.image?.alt ?? item.name}
        width={size}
        height={size}
        style={{ width: size, height: size, borderRadius: 999, objectFit: 'cover', flex: '0 0 auto' }}
      />
    );
  }
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        flex: '0 0 auto',
        borderRadius: 999,
        background: 'var(--primary)',
        color: 'var(--bg)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 800,
        fontSize: size * 0.36,
        fontFamily: 'var(--font-heading)',
      }}
    >
      {initials(item.name)}
    </span>
  );
}

function Person({ item, light = false }: { item: Item; light?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 18 }}>
      <Avatar item={item} />
      <div>
        <div style={{ fontWeight: 700, fontSize: 15, color: light ? 'var(--bg)' : 'var(--text)' }}>{item.name}</div>
        <div style={{ fontSize: 13, color: light ? 'var(--bg)' : 'var(--muted)', opacity: light ? 0.75 : 1 }}>{item.role}</div>
      </div>
    </div>
  );
}

const quoteMark: CSSProperties = {
  fontFamily: 'var(--font-heading)',
  fontSize: 44,
  lineHeight: 0.6,
  fontWeight: 800,
  color: 'var(--accent)',
  display: 'block',
  marginBottom: 8,
};

export default function TestimonialsBlock({ block }: BlockProps) {
  const c = block.content as TestimonialsContent;
  const v = block.variant % 3;
  const items = c.items ?? [];

  // ---- v1: carousel-row (horizontal scroll snap) ----
  if (v === 1) {
    return (
      <section data-block="testimonials" data-variant={1} style={section}>
        <div style={shell}>
          {c.heading && <h2 style={h2}>{c.heading}</h2>}
        </div>
        <div
          style={{
            display: 'flex',
            gap: 20,
            overflowX: 'auto',
            scrollSnapType: 'x mandatory',
            padding: '32px max(24px, calc((100vw - 1120px) / 2))',
            margin: '0 -24px',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {items.map((it, i) => (
            <figure
              key={i}
              style={{
                scrollSnapAlign: 'start',
                flex: '0 0 360px',
                maxWidth: 360,
                margin: 0,
                padding: 'calc(28px * var(--density)) 28px',
                borderRadius: 'var(--radius)',
                background: 'var(--surface)',
                border: '1px solid color-mix(in srgb, var(--text) 12%, transparent)',
              }}
            >
              <span style={quoteMark}>&ldquo;</span>
              <blockquote style={{ margin: 0, fontSize: 17, lineHeight: 1.5 }}>{it.quote}</blockquote>
              <figcaption>
                <Person item={it} />
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    );
  }

  // ---- v2: single large featured quote + supporting avatars ----
  if (v === 2) {
    const lead = items[0];
    const rest = items.slice(1);
    return (
      <section data-block="testimonials" data-variant={2} style={section}>
        <div style={{ ...shell, maxWidth: 880, textAlign: 'center' }}>
          {c.heading && <h2 style={{ ...h2, marginBottom: 36 }}>{c.heading}</h2>}
          {lead && (
            <figure
              style={{
                margin: 0,
                padding: 'calc(44px * var(--density)) clamp(24px, 5vw, 56px)',
                borderRadius: 'var(--radius)',
                background: 'var(--surface)',
                border: '1px solid color-mix(in srgb, var(--text) 12%, transparent)',
              }}
            >
              <span style={{ ...quoteMark, textAlign: 'center', fontSize: 60 }}>&ldquo;</span>
              <blockquote
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-heading)',
                  fontWeight: 700,
                  fontSize: 'clamp(22px, 3.2vw, 32px)',
                  lineHeight: 1.35,
                }}
              >
                {lead.quote}
              </blockquote>
              <figcaption style={{ display: 'inline-flex', justifyContent: 'center', marginTop: 8 }}>
                <Person item={lead} />
              </figcaption>
            </figure>
          )}
          {rest.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14, marginTop: 28 }}>
              {rest.map((it, i) => (
                <div
                  key={i}
                  title={it.quote}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 14px 8px 8px',
                    borderRadius: 999,
                    background: 'var(--surface)',
                    border: '1px solid color-mix(in srgb, var(--text) 12%, transparent)',
                  }}
                >
                  <Avatar item={it} size={32} />
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{it.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  // ---- v0: responsive grid of quote cards ----
  return (
    <section data-block="testimonials" data-variant={0} style={section}>
      <div style={shell}>
        {c.heading && <h2 style={{ ...h2, textAlign: 'center', marginBottom: 44 }}>{c.heading}</h2>}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 22,
          }}
        >
          {items.map((it, i) => (
            <figure
              key={i}
              style={{
                margin: 0,
                padding: 'calc(28px * var(--density)) 28px',
                borderRadius: 'var(--radius)',
                background: 'var(--surface)',
                border: '1px solid color-mix(in srgb, var(--text) 12%, transparent)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <span style={quoteMark}>&ldquo;</span>
              <blockquote style={{ margin: 0, fontSize: 16.5, lineHeight: 1.55, flex: 1 }}>{it.quote}</blockquote>
              <figcaption>
                <Person item={it} />
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
