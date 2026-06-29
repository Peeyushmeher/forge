// Pricing block — 3 layout variants. Themed purely via DesignSpec CSS vars.
// v0 grid cards (featured scaled+primary) · v1 full-width rows · v2 spotlight split.
import type { CSSProperties } from 'react';
import type { BlockProps } from './types';
import type { PricingContent } from '@/lib/blocks/schema';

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
const sub: CSSProperties = { color: 'var(--muted)', fontSize: 17, marginTop: 12, maxWidth: 620 };

type Tier = PricingContent['tiers'][number];

function Check({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      style={{
        display: 'inline-flex',
        width: 18,
        height: 18,
        flex: '0 0 auto',
        borderRadius: 999,
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 11,
        fontWeight: 800,
        marginTop: 2,
        background: on ? 'var(--bg)' : 'var(--primary)',
        color: on ? 'var(--primary)' : 'var(--bg)',
      }}
    >
      ✓
    </span>
  );
}

function priceRow(t: Tier, onPrimary: boolean): CSSProperties {
  return {
    display: 'flex',
    alignItems: 'baseline',
    gap: 6,
    color: onPrimary ? 'var(--bg)' : 'var(--text)',
  };
}

function Cta({ label, featured }: { label: string; featured: boolean }) {
  return (
    <a
      href="#"
      style={{
        display: 'block',
        textAlign: 'center',
        textDecoration: 'none',
        padding: '13px 18px',
        borderRadius: 'var(--radius)',
        fontWeight: 700,
        fontSize: 15,
        marginTop: 'auto',
        background: featured ? 'var(--bg)' : 'var(--primary)',
        color: featured ? 'var(--primary)' : 'var(--bg)',
        border: featured ? '1px solid var(--bg)' : '1px solid var(--primary)',
      }}
    >
      {label}
    </a>
  );
}

function FeatureList({ features, featured }: { features: string[]; featured: boolean }) {
  return (
    <ul style={{ listStyle: 'none', padding: 0, margin: '20px 0', display: 'grid', gap: 11, flex: 1 }}>
      {features.map((f, i) => (
        <li key={i} style={{ display: 'flex', gap: 10, fontSize: 14.5, lineHeight: 1.45, color: featured ? 'var(--bg)' : 'var(--text)' }}>
          <Check on={featured} />
          <span style={{ opacity: featured ? 0.95 : 0.85 }}>{f}</span>
        </li>
      ))}
    </ul>
  );
}

export default function PricingBlock({ block }: BlockProps) {
  const c = block.content as PricingContent;
  const v = block.variant % 3;
  const tiers = c.tiers ?? [];

  // ---- v1: full-width stacked rows ----
  if (v === 1) {
    return (
      <section data-block="pricing" data-variant={1} style={section}>
        <div style={shell}>
          <h2 style={h2}>{c.heading}</h2>
          {c.subheading && <p style={sub}>{c.subheading}</p>}
          <div style={{ display: 'grid', gap: 16, marginTop: 36 }}>
            {tiers.map((t, i) => {
              const f = !!t.featured;
              return (
                <div
                  key={i}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(180px, 1fr) 2fr auto',
                    gap: 28,
                    alignItems: 'center',
                    padding: 'calc(26px * var(--density)) 28px',
                    borderRadius: 'var(--radius)',
                    background: f ? 'var(--primary)' : 'var(--surface)',
                    color: f ? 'var(--bg)' : 'var(--text)',
                    border: '1px solid color-mix(in srgb, var(--text) 12%, transparent)',
                  }}
                >
                  <div>
                    {f && (
                      <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1, opacity: 0.85 }}>
                        Most popular
                      </span>
                    )}
                    <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 22 }}>{t.name}</div>
                    <div style={priceRow(t, f)}>
                      <span style={{ fontSize: 30, fontWeight: 800 }}>{t.price}</span>
                      {t.period && <span style={{ fontSize: 14, opacity: 0.7 }}>/{t.period}</span>}
                    </div>
                  </div>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexWrap: 'wrap', gap: '8px 18px' }}>
                    {t.features.map((feat, j) => (
                      <li key={j} style={{ display: 'flex', gap: 8, fontSize: 14, color: f ? 'var(--bg)' : 'var(--text)' }}>
                        <Check on={f} />
                        <span style={{ opacity: f ? 0.95 : 0.82 }}>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <div style={{ minWidth: 150 }}>
                    <Cta label={t.cta} featured={f} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  // ---- v2: spotlight — featured big on left, others stacked right ----
  if (v === 2) {
    const featured = tiers.find((t) => t.featured) ?? tiers[0];
    const rest = tiers.filter((t) => t !== featured);
    return (
      <section data-block="pricing" data-variant={2} style={section}>
        <div style={shell}>
          <h2 style={h2}>{c.heading}</h2>
          {c.subheading && <p style={sub}>{c.subheading}</p>}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 22,
              marginTop: 36,
              alignItems: 'stretch',
            }}
          >
            {featured && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  padding: 'calc(36px * var(--density)) 32px',
                  borderRadius: 'var(--radius)',
                  background: 'var(--primary)',
                  color: 'var(--bg)',
                  boxShadow: '0 24px 60px -24px color-mix(in srgb, var(--primary) 70%, transparent)',
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1.5, opacity: 0.85 }}>
                  Recommended
                </span>
                <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 28, marginTop: 8 }}>{featured.name}</div>
                <div style={{ ...priceRow(featured, true), marginTop: 8 }}>
                  <span style={{ fontSize: 52, fontWeight: 800 }}>{featured.price}</span>
                  {featured.period && <span style={{ fontSize: 16, opacity: 0.75 }}>/{featured.period}</span>}
                </div>
                <FeatureList features={featured.features} featured />
                <Cta label={featured.cta} featured />
              </div>
            )}
            <div style={{ display: 'grid', gap: 22, gridAutoRows: 'min-content' }}>
              {rest.map((t, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    padding: 'calc(24px * var(--density)) 26px',
                    borderRadius: 'var(--radius)',
                    background: 'var(--surface)',
                    border: '1px solid color-mix(in srgb, var(--text) 12%, transparent)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
                    <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 20 }}>{t.name}</span>
                    <span style={priceRow(t, false)}>
                      <span style={{ fontSize: 26, fontWeight: 800 }}>{t.price}</span>
                      {t.period && <span style={{ fontSize: 13, color: 'var(--muted)' }}>/{t.period}</span>}
                    </span>
                  </div>
                  <FeatureList features={t.features} featured={false} />
                  <Cta label={t.cta} featured={false} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ---- v0: equal grid cards, featured scaled + primary ----
  return (
    <section data-block="pricing" data-variant={0} style={section}>
      <div style={{ ...shell, textAlign: 'center' }}>
        <h2 style={h2}>{c.heading}</h2>
        {c.subheading && <p style={{ ...sub, marginLeft: 'auto', marginRight: 'auto' }}>{c.subheading}</p>}
      </div>
      <div
        style={{
          ...shell,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 22,
          marginTop: 44,
          alignItems: 'stretch',
        }}
      >
        {tiers.map((t, i) => {
          const f = !!t.featured;
          return (
            <div
              key={i}
              style={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                padding: 'calc(30px * var(--density)) 28px',
                borderRadius: 'var(--radius)',
                background: f ? 'var(--primary)' : 'var(--surface)',
                color: f ? 'var(--bg)' : 'var(--text)',
                border: f ? '1px solid var(--primary)' : '1px solid color-mix(in srgb, var(--text) 12%, transparent)',
                transform: f ? 'scale(1.04)' : 'none',
                boxShadow: f ? '0 24px 60px -24px color-mix(in srgb, var(--primary) 70%, transparent)' : 'none',
                zIndex: f ? 1 : 0,
              }}
            >
              {f && (
                <span
                  style={{
                    position: 'absolute',
                    top: -12,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    background: 'var(--accent)',
                    color: 'var(--bg)',
                    fontSize: 11,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: 1,
                    padding: '5px 12px',
                    borderRadius: 999,
                  }}
                >
                  Most popular
                </span>
              )}
              <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 21 }}>{t.name}</div>
              <div style={{ ...priceRow(t, f), marginTop: 10 }}>
                <span style={{ fontSize: 44, fontWeight: 800 }}>{t.price}</span>
                {t.period && <span style={{ fontSize: 15, opacity: 0.7 }}>/{t.period}</span>}
              </div>
              <FeatureList features={t.features} featured={f} />
              <Cta label={t.cta} featured={f} />
            </div>
          );
        })}
      </div>
    </section>
  );
}
