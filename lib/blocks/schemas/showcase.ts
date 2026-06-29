// ShowcaseContent strict schema — mirrors ShowcaseContent in lib/blocks/schema.ts.
import { obj, str, strArr, imageRef, type JSONSchema } from './_util';

export const showcaseSchema: JSONSchema = obj({
  heading: str,
  body: str,
  bullets: strArr,
  image: imageRef,
});
