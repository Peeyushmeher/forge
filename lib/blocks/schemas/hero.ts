// HeroContent strict schema — mirrors HeroContent in lib/blocks/schema.ts.
import { obj, str, link, imageRef, type JSONSchema } from './_util';

export const heroSchema: JSONSchema = obj({
  eyebrow: str,
  headline: str,
  subhead: str,
  primaryCta: link,
  secondaryCta: link,
  image: imageRef,
});
