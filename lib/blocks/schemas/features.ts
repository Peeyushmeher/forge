// FeaturesContent strict schema — mirrors FeaturesContent in lib/blocks/schema.ts.
import { obj, str, arr, type JSONSchema } from './_util';

export const featuresSchema: JSONSchema = obj({
  heading: str,
  subheading: str,
  items: arr(obj({ title: str, body: str, icon: str })),
});
