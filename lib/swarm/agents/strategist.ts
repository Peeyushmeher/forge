// W0 Strategist — brief -> brand strategy + multi-page plan.
// Generator: gemma-4-31b, reasoning_effort 'none', strict strategySchema.
import { gemma } from '@/lib/gemma/client';
import { strategySchema } from '@/lib/blocks/schemas';
import { BLOCK_TYPES } from '@/lib/blocks/schema';
import type { AgentCtx, Strategy } from '@/lib/swarm/types';

const SYSTEM = `You are the Chief Brand Strategist of Forge, an elite studio that turns a one-line idea into a complete company. You are decisive, specific, and allergic to generic marketing filler. You invent real, memorable brand names (never "Brand X" or the literal category), sharp positioning, and a concrete information architecture for a marketing site.

You output ONLY structured data matching the schema. Rules:
- name: an inventive, ownable brand name (1-3 words). Not the category, not a description.
- tagline: <= 7 words, punchy, no period.
- positioning: one vivid sentence — who it's for, what it does, why it's different.
- audience: the specific person who buys this (be concrete: age, mindset, context).
- voice: 3-5 adjectives describing tone (e.g. "bold, witty, warm, irreverent").
- valueProps: 3-5 crisp benefit statements (outcomes, not features).
- pagePlan: 2-4 pages. Every page MUST start with "nav" and end with "footer".
  The home page (path "/") must be rich (hero + at least 4 more sections).
  Choose block types ONLY from: ${BLOCK_TYPES.join(', ')}.
  Order blocks into a believable, conversion-minded narrative.`;

export async function strategist(brief: string, ctx: AgentCtx): Promise<Strategy> {
  const { data } = await gemma<Strategy>(
    [
      { role: 'system', content: SYSTEM },
      {
        role: 'user',
        content: `Brief: """${brief}"""

Design the brand and the site architecture. Make bold, specific choices a senior creative director would be proud of. Return the strategy object.`,
      },
    ],
    {
      schema: strategySchema,
      schemaName: 'strategy',
      reasoning_effort: 'none',
      maxTokens: 1100,
      temperature: 0.8,
      runId: ctx.runId,
      agent: 'strategist',
      phase: 'W0',
    },
  );
  return data;
}
