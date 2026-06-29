// Features — 3 layout variants (v0 card grid · v1 numbered list · v2 sticky-heading split).
import type { CSSProperties } from 'react';
import type { FeaturesContent } from '@/lib/blocks/schema';
import type { BlockProps } from './types';

type Item = FeaturesContent['items'][number];

const headingStyle: CSSProperties = {
  fontFamily: 'var(--font-heading)',
  fontWeight: 800,
  fontSize: 'clamp(28px, 3.6vw, 44px)',
  lineHeight: 1.1,
  letterSpacing: '-0.02em',
  margin: 0,
};
const subStyle: CSSProperties = {
  fontSize: 'clamp(15px, 1.4vw, 18px)',
  color: 'var(--muted)',
  lineHeight: 1.55,
  marginTop: 14,
};
const itemTitle: CSSProperties = {
  fontFamily: 'var(--font-heading)',
  fontWeight: 700,
  fontSize: 19,
  margin: '0 0 8px',
  color: 'var(--text)',
};
const itemBody: CSSProperties = { fontSize: 15, lineHeight: 1.6, color: 'var(--muted)', margin: 0 };

// Gemma emits Lucide/Feather-style icon NAMES (e.g. "zap", "wind"). We have no icon font wired,
// so map the common names to emoji glyphs; unknown names fall back to a numbered badge.
const ICON_MAP: Record<string, string> = {
  zap: '⚡', bolt: '⚡', lightning: '⚡', flash: '⚡', wind: '🌬️', tornado: '🌪️',
  shield: '🛡️', 'shield-check': '🛡️', 'shield-alert': '🛡️', lock: '🔒', unlock: '🔓', key: '🔑',
  star: '⭐', sparkles: '✨', sparkle: '✨', heart: '❤️', 'heart-pulse': '💓', smile: '😊',
  check: '✔️', 'check-circle': '✅', 'badge-check': '✅', verified: '✅', thumbsup: '👍', 'thumbs-up': '👍',
  rocket: '🚀', flame: '🔥', fire: '🔥', sun: '☀️', moon: '🌙', cloud: '☁️', 'cloud-lightning': '⛈️',
  droplet: '💧', droplets: '💧', water: '💧', wave: '🌊', snowflake: '❄️', leaf: '🍃', sprout: '🌱',
  plant: '🌱', flower: '🌸', tree: '🌳', recycle: '♻️', feather: '🪶', globe: '🌐', map: '🗺️',
  'map-pin': '📍', pin: '📍', compass: '🧭', navigation: '🧭', target: '🎯', crosshair: '🎯',
  award: '🏆', trophy: '🏆', medal: '🥇', crown: '👑', gem: '💎', diamond: '💎', gift: '🎁',
  tag: '🏷️', tags: '🏷️', cart: '🛒', 'shopping-cart': '🛒', 'shopping-bag': '🛍️', bag: '🛍️',
  store: '🏬', truck: '🚚', package: '📦', box: '📦', boxes: '📦', clock: '⏰', timer: '⏱️',
  hourglass: '⏳', calendar: '📅', bell: '🔔', mail: '✉️', send: '📨', 'message-circle': '💬',
  message: '💬', 'message-square': '💬', chat: '💬', phone: '📞', 'phone-call': '📞', users: '👥',
  user: '👤', 'user-check': '👤', smartphone: '📱', monitor: '🖥️', laptop: '💻', code: '💻',
  code2: '💻', terminal: '⌨️', keyboard: '⌨️', cpu: '🧠', brain: '🧠', database: '🗄️', server: '🖥️',
  cloud2: '☁️', wifi: '📶', signal: '📶', settings: '⚙️', gear: '⚙️', cog: '⚙️', tool: '🔧',
  wrench: '🔧', hammer: '🔨', 'trending-up': '📈', 'trending-down': '📉', 'bar-chart': '📊',
  'bar-chart-2': '📊', 'pie-chart': '📊', 'line-chart': '📈', activity: '💓', pulse: '💓',
  dollar: '💲', 'dollar-sign': '💲', 'circle-dollar-sign': '💲', 'credit-card': '💳', wallet: '👛',
  coins: '🪙', banknote: '💵', 'piggy-bank': '🐖', percent: '％', eye: '👁️', search: '🔍',
  zoom: '🔍', filter: '🔎', layers: '🗂️', grid: '🔲', layout: '🧩', 'layout-grid': '🧩',
  palette: '🎨', brush: '🖌️', pen: '🖊️', 'pen-tool': '🖊️', pencil: '✏️', edit: '✏️', 'edit-3': '✏️',
  type: '🔠', book: '📖', 'book-open': '📖', bookmark: '🔖', library: '📚', file: '📄',
  'file-text': '📄', files: '📑', folder: '📁', clipboard: '📋', 'list-checks': '✅', list: '📋',
  link: '🔗', 'link-2': '🔗', share: '📤', 'share-2': '📤', upload: '⬆️', download: '⬇️',
  'refresh-cw': '🔄', refresh: '🔄', repeat: '🔁', 'rotate-cw': '🔄', play: '▶️', pause: '⏸️',
  'fast-forward': '⏩', hand: '✋', 'hand-heart': '🤲', handshake: '🤝', coffee: '☕', cup: '☕',
  utensils: '🍴', 'chef-hat': '👨‍🍳', cooking: '🍳', wine: '🍷', beer: '🍺', martini: '🍸',
  pizza: '🍕', cake: '🍰', cookie: '🍪', apple: '🍎', music: '🎵', 'music-2': '🎶', headphones: '🎧',
  mic: '🎤', camera: '📷', image: '🖼️', images: '🖼️', video: '🎬', film: '🎬', tv: '📺',
  anchor: '⚓', ship: '🚢', sailboat: '⛵', plane: '✈️', car: '🚗', bike: '🚲', dumbbell: '🏋️',
  footprints: '👣', stethoscope: '🩺', pill: '💊', dna: '🧬', flask: '⚗️',
  'flask-conical': '⚗️', atom: '⚛️', microscope: '🔬', telescope: '🔭', 'graduation-cap': '🎓',
  graduation: '🎓', school: '🏫', lightbulb: '💡', idea: '💡', bulb: '💡', puzzle: '🧩',
  'puzzle-piece': '🧩', wand: '🪄', 'wand-2': '🪄', magic: '🪄', infinity: '♾️', plus: '➕',
  'plus-circle': '➕', minus: '➖', x: '✖️', 'arrow-right': '➡️', 'arrow-up-right': '↗️',
  'chevron-right': '›', 'mouse-pointer': '🖱️', 'thumbs-down': '👎', flag: '🚩',
  building: '🏢', 'building-2': '🏢', home: '🏠', factory: '🏭', briefcase: '💼', scale: '⚖️',
  gavel: '⚖️', 'shield-half': '🛡️', fingerprint: '🔏', 'eye-off': '🙈', umbrella: '☂️',
};

function resolveIcon(raw?: string): string | null {
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  if (ICON_MAP[key]) return ICON_MAP[key];
  // Already an emoji / symbol (no word characters, short) — render as-is.
  if (raw.trim() && !/[A-Za-z0-9]/.test(raw) && [...raw.trim()].length <= 3) return raw.trim();
  return null; // unknown name → numbered badge
}

function Glyph({ item, idx, ring }: { item: Item; idx: number; ring?: boolean }) {
  const icon = resolveIcon(item.icon);
  return (
    <div
      style={{
        width: 46, height: 46, flex: '0 0 auto',
        borderRadius: 'var(--radius)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: icon ? '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif' : 'var(--font-heading)',
        fontWeight: 800, fontSize: icon ? 22 : 18,
        lineHeight: 1,
        background: ring ? 'transparent' : 'var(--primary)',
        color: ring ? 'var(--primary)' : 'var(--bg)',
        border: ring ? '2px solid var(--primary)' : 'none',
      }}
    >
      {icon || String(idx + 1).padStart(2, '0')}
    </div>
  );
}

export default function FeaturesBlock({ block }: BlockProps) {
  const c = block.content as FeaturesContent;
  const v = block.variant;
  const section: CSSProperties = { padding: 'calc(88px * var(--density)) 24px', background: 'var(--bg)' };

  // v1 — numbered vertical list, generous rows.
  if (v === 1) {
    return (
      <section data-block="features" data-variant={v} style={section}>
        <div style={{ maxWidth: 860, margin: '0 auto' }}>
          <h2 style={headingStyle}>{c.heading}</h2>
          {c.subheading && <p style={subStyle}>{c.subheading}</p>}
          <div style={{ marginTop: 'calc(40px * var(--density))', display: 'flex', flexDirection: 'column' }}>
            {c.items.map((it, i) => (
              <div key={it.title} style={{ display: 'flex', gap: 22, padding: 'calc(24px * var(--density)) 0', borderTop: '1px solid var(--surface)' }}>
                <Glyph item={it} idx={i} ring />
                <div>
                  <h3 style={itemTitle}>{it.title}</h3>
                  <p style={itemBody}>{it.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // v2 — sticky heading column left, item grid right.
  if (v === 2) {
    return (
      <section data-block="features" data-variant={v} style={section}>
        <div
          style={{
            maxWidth: 1200, margin: '0 auto', display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'calc(48px * var(--density))', alignItems: 'start',
          }}
        >
          <div style={{ position: 'sticky', top: 90 }}>
            <h2 style={headingStyle}>{c.heading}</h2>
            {c.subheading && <p style={subStyle}>{c.subheading}</p>}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'calc(28px * var(--density))' }}>
            {c.items.map((it, i) => (
              <div key={it.title}>
                <Glyph item={it} idx={i} />
                <h3 style={{ ...itemTitle, marginTop: 16 }}>{it.title}</h3>
                <p style={itemBody}>{it.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // v0 — centered heading + card grid.
  return (
    <section data-block="features" data-variant={v} style={section}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', maxWidth: 720, margin: '0 auto' }}>
          <h2 style={headingStyle}>{c.heading}</h2>
          {c.subheading && <p style={{ ...subStyle, marginLeft: 'auto', marginRight: 'auto' }}>{c.subheading}</p>}
        </div>
        <div
          style={{
            marginTop: 'calc(48px * var(--density))', display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 'calc(24px * var(--density))',
          }}
        >
          {c.items.map((it, i) => (
            <div
              key={it.title}
              style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', padding: 'calc(32px * var(--density))', border: '1px solid var(--bg)' }}
            >
              <Glyph item={it} idx={i} />
              <h3 style={{ ...itemTitle, marginTop: 18 }}>{it.title}</h3>
              <p style={itemBody}>{it.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
