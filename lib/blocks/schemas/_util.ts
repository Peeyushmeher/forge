// Tiny JSON-Schema builders. Cerebras strict mode requires every schema to set
// "additionalProperties": false and list ALL property keys in "required".
// docs/spec.md section 3. These helpers default `required` to every key so we
// never accidentally emit a strict-invalid schema.

export type JSONSchema = Record<string, unknown>;

export const str: JSONSchema = { type: 'string' };
export const num: JSONSchema = { type: 'number' };
export const bool: JSONSchema = { type: 'boolean' };
export const strArr: JSONSchema = { type: 'array', items: { type: 'string' } };

export const arr = (items: JSONSchema): JSONSchema => ({ type: 'array', items });

export const obj = (
  properties: Record<string, JSONSchema>,
  required?: string[],
): JSONSchema => ({
  type: 'object',
  additionalProperties: false,
  properties,
  required: required ?? Object.keys(properties),
});

export const enumStr = (values: readonly string[]): JSONSchema => ({
  type: 'string',
  enum: [...values],
});

export const intRange = (min: number, max: number): JSONSchema => ({
  type: 'integer',
  minimum: min,
  maximum: max,
});

// Link = { label, href } — used by nav / hero CTAs / footer columns.
export const link: JSONSchema = obj({ label: str, href: str });

// ImageRef content the model fills: keywords + alt text. `url` is filled later
// by the Pexels pass, so it is intentionally omitted from the strict schema.
export const imageRef: JSONSchema = obj({ query: str, alt: str });
