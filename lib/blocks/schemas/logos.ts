// LogosContent strict schema — mirrors LogosContent in lib/blocks/schema.ts.
import { obj, str, strArr, type JSONSchema } from './_util';

export const logosSchema: JSONSchema = obj({
  caption: str,
  names: strArr,
});
