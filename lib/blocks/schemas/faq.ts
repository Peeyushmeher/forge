// FaqContent strict schema — mirrors FaqContent in lib/blocks/schema.ts.
import { obj, str, arr, type JSONSchema } from './_util';

export const faqSchema: JSONSchema = obj({
  heading: str,
  items: arr(obj({ q: str, a: str })),
});
