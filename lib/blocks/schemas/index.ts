// Strict JSON Schemas for every block content type + DesignSpec + Strategy.
// docs/spec.md section 3. Each mirrors its TS interface exactly and is strict-mode
// valid (additionalProperties:false, all keys required) for Cerebras structured output.
import type { BlockType } from '@/lib/blocks/schema';
import type { JSONSchema } from './_util';

import { navSchema } from './nav';
import { heroSchema } from './hero';
import { logosSchema } from './logos';
import { featuresSchema } from './features';
import { showcaseSchema } from './showcase';
import { testimonialsSchema } from './testimonials';
import { pricingSchema } from './pricing';
import { faqSchema } from './faq';
import { ctaSchema } from './cta';
import { footerSchema } from './footer';

export { designSpecSchema, paletteSchema } from './design';
export { strategySchema } from './strategy';
export type { JSONSchema } from './_util';
export {
  navSchema, heroSchema, logosSchema, featuresSchema, showcaseSchema,
  testimonialsSchema, pricingSchema, faqSchema, ctaSchema, footerSchema,
};

// type -> content schema. Used by blockWriter to constrain each block's content.
export const BLOCK_CONTENT_SCHEMAS: Record<BlockType, JSONSchema> = {
  nav: navSchema,
  hero: heroSchema,
  logos: logosSchema,
  features: featuresSchema,
  showcase: showcaseSchema,
  testimonials: testimonialsSchema,
  pricing: pricingSchema,
  faq: faqSchema,
  cta: ctaSchema,
  footer: footerSchema,
};

export function blockContentSchema(type: BlockType): JSONSchema {
  return BLOCK_CONTENT_SCHEMAS[type];
}
