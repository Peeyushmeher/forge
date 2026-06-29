// PricingContent strict schema — mirrors PricingContent in lib/blocks/schema.ts.
import { obj, str, bool, strArr, arr, type JSONSchema } from './_util';

export const pricingSchema: JSONSchema = obj({
  heading: str,
  subheading: str,
  tiers: arr(
    obj({
      name: str,
      price: str,
      period: str,
      features: strArr,
      cta: str,
      featured: bool,
    }),
  ),
});
