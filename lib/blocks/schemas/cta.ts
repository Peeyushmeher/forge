// CtaContent strict schema — mirrors CtaContent in lib/blocks/schema.ts.
import { obj, str, link, type JSONSchema } from './_util';

export const ctaSchema: JSONSchema = obj({
  headline: str,
  subhead: str,
  cta: link,
});
