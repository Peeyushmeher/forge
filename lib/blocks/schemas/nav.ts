// NavContent strict schema — mirrors NavContent in lib/blocks/schema.ts.
import { obj, str, arr, link, type JSONSchema } from './_util';

export const navSchema: JSONSchema = obj({
  brand: str,
  links: arr(link),
  cta: link,
});
