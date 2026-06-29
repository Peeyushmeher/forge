// W5 Vision Critic (fan-out) — screenshots ONE rendered block, scores it, and emits a
// patch (variant swap and/or better image keywords). reasoning_effort 'low'.
import { gemmaVision } from '@/lib/gemma/client';
import { obj, num, bool, str, strArr, intRange, type JSONSchema } from '@/lib/blocks/schemas/_util';
import { VARIANTS_PER_TYPE } from '@/lib/blocks/schema';
import type { Block, ImageRef } from '@/lib/blocks/schema';
import type { AgentCtx, Critique, VisionCriticArgs } from '@/lib/swarm/types';

// Strict, flat critique schema. The patch is expressed as explicit toggles so the
// model can say "no change" while still satisfying all-keys-required strict mode.
const critiqueSchema: JSONSchema = obj({
  score: num, // 0-100
  issues: strArr,
  patch: obj({
    changeVariant: bool,
    variant: intRange(0, VARIANTS_PER_TYPE - 1),
    changeImage: bool,
    imageQuery: str,
  }),
});

interface RawCritique {
  score: number;
  issues: string[];
  patch: { changeVariant: boolean; variant: number; changeImage: boolean; imageQuery: string };
}

export async function visionCritic(args: VisionCriticArgs, ctx: AgentCtx): Promise<Critique> {
  const { block, png, design } = args;
  const hasImage = block.image !== undefined || 'image' in (block.content as object);

  const prompt = `You are a meticulous senior design critic reviewing ONE rendered website section (type "${block.type}", currently layout variant ${block.variant} of 0..${VARIANTS_PER_TYPE - 1}).
Brand design mood: "${design.mood}" — palette bg ${design.palette.bg}, text ${design.palette.text}, primary ${design.palette.primary}.

Score 0-100 on: contrast & legibility, visual hierarchy, spacing/alignment, and (if there's a photo) image relevance & quality. 100 = ship it.
List concrete issues (empty array if flawless).

Then propose a patch:
- If a DIFFERENT layout variant (0..${VARIANTS_PER_TYPE - 1}) would clearly fix a hierarchy/spacing problem, set changeVariant:true and variant to the better one. Otherwise changeVariant:false and variant:${block.variant}.
- If the photo is irrelevant/weak${hasImage ? '' : ' (there is no photo here, so keep changeImage:false)'}, set changeImage:true and imageQuery to 2-4 better Pexels keywords. Otherwise changeImage:false and imageQuery:"".
Be honest but only patch when it genuinely improves the result.`;

  const { data } = await gemmaVision<RawCritique>(prompt, png, {
    schema: critiqueSchema,
    schemaName: 'critique',
    reasoning_effort: 'none',
    maxTokens: 1000,
    runId: ctx.runId,
    agent: 'visionCritic',
    phase: 'W5',
  });

  const patch: Partial<Block> = {};
  const p = data.patch;
  if (p?.changeVariant && p.variant >= 0 && p.variant < VARIANTS_PER_TYPE && p.variant !== block.variant) {
    patch.variant = p.variant;
  }
  if (p?.changeImage && p.imageQuery && hasImage) {
    const existing = block.image as ImageRef | undefined;
    patch.image = { query: p.imageQuery, alt: existing?.alt };
  }

  return {
    score: typeof data.score === 'number' ? data.score : 0,
    issues: Array.isArray(data.issues) ? data.issues : [],
    patch: Object.keys(patch).length ? patch : undefined,
  };
}
