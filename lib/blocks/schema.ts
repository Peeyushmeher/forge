// Forge block model — THE shared contract. Components render these; agents emit these.
// docs/spec.md section 3. Agents pick `variant` + fill `content`; they never write CSS.

export const BLOCK_TYPES = [
  'nav', 'hero', 'logos', 'features', 'showcase',
  'testimonials', 'pricing', 'faq', 'cta', 'footer',
] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];
export const VARIANTS_PER_TYPE = 3;

export type Radius = 'sharp' | 'soft' | 'round';
export type Density = 'tight' | 'normal' | 'airy';

export interface Palette { bg: string; surface: string; text: string; muted: string; primary: string; accent: string; }
export interface DesignSpec {
  palette: Palette;
  fontHeading: string; fontBody: string;
  radius: Radius; density: Density; mood: string;
}
export interface ImageRef { query: string; url?: string; alt?: string; }

export interface NavContent { brand: string; links: { label: string; href: string }[]; cta?: { label: string; href: string }; }
export interface HeroContent { eyebrow?: string; headline: string; subhead: string; primaryCta: { label: string; href: string }; secondaryCta?: { label: string; href: string }; image?: ImageRef; }
export interface LogosContent { caption: string; names: string[]; }
export interface FeaturesContent { heading: string; subheading?: string; items: { title: string; body: string; icon?: string }[]; }
export interface ShowcaseContent { heading: string; body: string; bullets?: string[]; image?: ImageRef; }
export interface TestimonialsContent { heading?: string; items: { quote: string; name: string; role: string; image?: ImageRef }[]; }
export interface PricingContent { heading: string; subheading?: string; tiers: { name: string; price: string; period?: string; features: string[]; cta: string; featured?: boolean }[]; }
export interface FaqContent { heading: string; items: { q: string; a: string }[]; }
export interface CtaContent { headline: string; subhead?: string; cta: { label: string; href: string }; }
export interface FooterContent { brand: string; tagline?: string; columns: { title: string; links: { label: string; href: string }[] }[]; copyright: string; }

export interface BlockContentMap {
  nav: NavContent; hero: HeroContent; logos: LogosContent; features: FeaturesContent;
  showcase: ShowcaseContent; testimonials: TestimonialsContent; pricing: PricingContent;
  faq: FaqContent; cta: CtaContent; footer: FooterContent;
}
export interface Block<T extends BlockType = BlockType> {
  id: string; type: T; variant: number; content: BlockContentMap[T]; image?: ImageRef;
}
export interface Page { id: string; name: string; path: string; blocks: Block[]; }
export interface ProjectMeta { name: string; tagline: string; brief: string; }
export interface SiteDoc { project: ProjectMeta; design: DesignSpec; pages: Page[]; }

export const isBlockType = (s: string): s is BlockType =>
  (BLOCK_TYPES as readonly string[]).includes(s);
