// DesignSpec strict schema — mirrors DesignSpec / Palette in lib/blocks/schema.ts.
import { obj, str, enumStr, type JSONSchema } from './_util';

export const paletteSchema: JSONSchema = obj({
  bg: str,
  surface: str,
  text: str,
  muted: str,
  primary: str,
  accent: str,
});

export const designSpecSchema: JSONSchema = obj({
  palette: paletteSchema,
  fontHeading: str,
  fontBody: str,
  radius: enumStr(['sharp', 'soft', 'round']),
  density: enumStr(['tight', 'normal', 'airy']),
  mood: str,
});
