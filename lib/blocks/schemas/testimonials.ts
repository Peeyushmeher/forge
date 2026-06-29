// TestimonialsContent strict schema — mirrors TestimonialsContent in lib/blocks/schema.ts.
// Each item carries an avatar image query (testimonial-avatars per spec section 5).
import { obj, str, arr, imageRef, type JSONSchema } from './_util';

export const testimonialsSchema: JSONSchema = obj({
  heading: str,
  items: arr(obj({ quote: str, name: str, role: str, image: imageRef })),
});
