// W3 Block Writer (fan-out ~24) — fills content + picks variant 0..2 for ONE block.
// Generator: gemma-4-31b, reasoning_effort 'none'. Strict schema = { variant, content }
// where content is the type's strict content schema. Sets image.query (Pexels keywords)
// for hero / showcase / testimonial avatars.
import { gemma } from '@/lib/gemma/client';
import { blockContentSchema, type JSONSchema } from '@/lib/blocks/schemas';
import { VARIANTS_PER_TYPE } from '@/lib/blocks/schema';
import type { Block, BlockType, ImageRef } from '@/lib/blocks/schema';
import type { AgentCtx, BlockWriterArgs } from '@/lib/swarm/types';

// Short, distinct human guidance for each block type's job in the page narrative.
const ROLE: Record<BlockType, string> = {
  nav: 'Top navigation. brand = the brand name. 3-5 short links to real sections. One clear CTA.',
  hero: 'The opening punch. Magnetic headline (<=9 words), a subhead that sells the outcome, a primary CTA verb-phrase, an optional secondary CTA, and an image.query of 2-4 Pexels keywords for a stunning on-brand hero photo.',
  logos: 'Trust strip. A short caption (e.g. "Trusted by") + 4-6 plausible, on-brand company/customer names.',
  features: 'The core value. A heading, optional subheading, and 3-6 feature items — each a benefit title + 1-2 sentence body. icon = a single lucide-react icon name (e.g. "zap", "shield", "sparkles").',
  showcase: 'A deep-dive on the flagship offering. Heading, a persuasive paragraph, 2-4 supporting bullets, and an image.query of 2-4 Pexels keywords for a relevant product/lifestyle photo.',
  testimonials: 'Social proof. An optional heading + 2-4 quotes. Each: a specific, believable quote, a real-sounding name, a role/company, and an image.query of 2-3 keywords for a professional headshot/avatar.',
  pricing: 'Pricing. Heading, optional subheading, 2-4 tiers. Each tier: name, price (e.g. "$29"), period (e.g. "/mo"), 3-5 features, a CTA label, and featured:true on the recommended tier only.',
  faq: 'Objection handling. A heading + 4-6 real questions a buyer would ask, each with a clear, confident answer.',
  cta: 'Closing conversion push. A bold headline, a one-line subhead, and a single decisive CTA.',
  footer: 'Footer. brand, a short tagline, 2-4 link columns (title + links), and a copyright line.',
};

// Which block types carry imagery (used to decide whether to mirror onto Block.image).
const WANTS_IMAGE: Partial<Record<BlockType, boolean>> = { hero: true, showcase: true };

const SYSTEM = `You are a world-class conversion copywriter and content designer filling ONE section of a marketing site. Write in the brand's exact voice. Be specific and concrete — real numbers, real outcomes, zero lorem-ipsum or hedgy filler. Every word earns its place.

You also choose the layout variant (an integer 0..${VARIANTS_PER_TYPE - 1}) that best fits this section's content and the brand's density/mood. Vary your choice thoughtfully — do not always pick 0.

For any image.query field: output 2-4 vivid Pexels search keywords (NOT a sentence, NOT a URL) that would return a gorgeous, on-brand stock photo. Also write a short, descriptive alt text.

Return ONLY an object: { "variant": <int>, "content": <the section content matching the schema> }.`;

export async function blockWriter(args: BlockWriterArgs, ctx: AgentCtx): Promise<Block> {
  const { blockType, page, strategy, design } = args;
  const contentSchema = blockContentSchema(blockType);

  // Wrap: strict { variant, content } so one call yields both.
  const schema: JSONSchema = {
    type: 'object',
    additionalProperties: false,
    required: ['variant', 'content'],
    properties: {
      variant: { type: 'integer', minimum: 0, maximum: VARIANTS_PER_TYPE - 1 },
      content: contentSchema,
    },
  };

  const { data } = await gemma<{ variant: number; content: Block['content'] }>(
    [
      { role: 'system', content: SYSTEM },
      {
        role: 'user',
        content: `BRAND: ${strategy.name} — ${strategy.tagline}
Positioning: ${strategy.positioning}
Audience: ${strategy.audience}
Voice: ${strategy.voice}
Value props: ${strategy.valueProps.join(' | ')}
Design mood: ${design.mood} (density: ${design.density})

PAGE: "${page.name}" (${page.path})
SECTION TO WRITE: "${blockType}" — ${ROLE[blockType]}

Write this section's content and pick the best variant (0..${VARIANTS_PER_TYPE - 1}).`,
      },
    ],
    {
      schema,
      schemaName: `block_${blockType}`,
      reasoning_effort: 'none',
      maxTokens: 1000,
      temperature: 0.75,
      runId: ctx.runId,
      agent: 'blockWriter',
      phase: 'W3',
    },
  );

  const variant = Math.max(0, Math.min(VARIANTS_PER_TYPE - 1, Math.round(data.variant ?? 0)));
  const block: Block = {
    id: `${page.path === '/' ? 'home' : page.path.replace(/\W+/g, '')}-${blockType}-${Math.random().toString(36).slice(2, 7)}`,
    type: blockType,
    variant,
    content: data.content,
  };

  // Mirror the content's hero/showcase image onto Block.image so the Pexels pass
  // (which walks image.query) and the renderer both have it at block level.
  if (WANTS_IMAGE[blockType]) {
    const img = (data.content as { image?: ImageRef }).image;
    if (img?.query) block.image = { query: img.query, alt: img.alt };
  }

  return block;
}
