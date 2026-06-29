// FooterContent strict schema — mirrors FooterContent in lib/blocks/schema.ts.
import { obj, str, arr, link, type JSONSchema } from './_util';

export const footerSchema: JSONSchema = obj({
  brand: str,
  tagline: str,
  columns: arr(obj({ title: str, links: arr(link) })),
  copyright: str,
});
