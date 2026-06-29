import type { CSSProperties } from 'react';
import type { DesignSpec } from './schema';

const RADIUS: Record<DesignSpec['radius'], string> = { sharp: '0px', soft: '12px', round: '24px' };
const DENSITY: Record<DesignSpec['density'], string> = { tight: '0.8', normal: '1', airy: '1.4' };

// DesignSpec -> CSS custom properties consumed by every block component.
export function designVars(d: DesignSpec): CSSProperties {
  return {
    ['--bg' as string]: d.palette.bg,
    ['--surface' as string]: d.palette.surface,
    ['--text' as string]: d.palette.text,
    ['--muted' as string]: d.palette.muted,
    ['--primary' as string]: d.palette.primary,
    ['--accent' as string]: d.palette.accent,
    ['--radius' as string]: RADIUS[d.radius],
    ['--density' as string]: DENSITY[d.density],
    ['--font-heading' as string]: `'${d.fontHeading}', system-ui, sans-serif`,
    ['--font-body' as string]: `'${d.fontBody}', system-ui, sans-serif`,
    background: 'var(--bg)',
    color: 'var(--text)',
    fontFamily: 'var(--font-body)',
  } as CSSProperties;
}

// Google Fonts stylesheet href for the design's two families.
export function googleFontHref(d: DesignSpec): string {
  const fam = (n: string) => 'family=' + encodeURIComponent(n).replace(/%20/g, '+') + ':wght@400;500;600;700;800';
  const set = Array.from(new Set([d.fontHeading, d.fontBody]));
  return 'https://fonts.googleapis.com/css2?' + set.map(fam).join('&') + '&display=swap';
}
