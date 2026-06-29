// Side-quest (fires at W0) — Brand Kit: logo + monogram SVG, color guide, type scale,
// voice, taglines, ad copy. Generator: gemma-4-31b, reasoning_effort 'none'.
import { gemma } from '@/lib/gemma/client';
import { obj, str, num, strArr, arr, type JSONSchema } from '@/lib/blocks/schemas/_util';
import type { AgentCtx, BrandKit, BrandKitArgs } from '@/lib/swarm/types';

const brandKitSchema: JSONSchema = obj({
  logoSvg: str,
  monogramSvg: str,
  colorGuide: arr(obj({ name: str, hex: str, usage: str })),
  typeScale: obj({
    headingFont: str,
    bodyFont: str,
    entries: arr(obj({ name: str, sizeRem: num, weight: num, usage: str })),
  }),
  voice: str,
  taglines: strArr,
  adCopy: strArr,
});

const SYSTEM = `You are a brand systems designer producing a tight, usable brand kit. You write valid, self-contained inline SVG.

SVG rules (CRITICAL):
- logoSvg: a complete <svg ...>...</svg> wordmark/lockup, viewBox set, width="220" height="64", using the brand's actual colors as literal hex fills. No external fonts/images — use <text> with a generic family (e.g. font-family="Inter, sans-serif") and/or simple vector shapes. Must render standalone.
- monogramSvg: a complete square <svg> (viewBox 0 0 64 64) icon mark built from the brand initial(s) and/or simple geometric shapes. Self-contained, on-brand colors.
- Keep both SVGs clean and compact (no comments, no <style> blocks, inline attributes only).

Other fields:
- colorGuide: 4-6 entries — name, hex (matching the design palette), and a one-line usage note.
- typeScale: headingFont/bodyFont (the design's Google Fonts) + 4-6 entries (e.g. Display, H1, H2, Body, Caption) with sizeRem (number) and weight (number) and a usage note.
- voice: 2-3 sentences describing how the brand speaks.
- taglines: 4-6 alternative taglines.
- adCopy: 3-5 short ready-to-run ad lines.
Output only the brand kit object.`;

export async function brandKit(args: BrandKitArgs, ctx: AgentCtx): Promise<BrandKit> {
  const { strategy, design } = args;
  const { data } = await gemma<BrandKit>(
    [
      { role: 'system', content: SYSTEM },
      {
        role: 'user',
        content: `BRAND: ${strategy.name} — ${strategy.tagline}
Positioning: ${strategy.positioning}
Audience: ${strategy.audience}
Voice cues: ${strategy.voice}
Design: fonts ${design.fontHeading} / ${design.fontBody}; palette bg ${design.palette.bg}, surface ${design.palette.surface}, text ${design.palette.text}, primary ${design.palette.primary}, accent ${design.palette.accent}; mood ${design.mood}.

Produce the full brand kit. The SVG logo must spell "${strategy.name}" and use these exact colors.`,
      },
    ],
    {
      schema: brandKitSchema,
      schemaName: 'brand_kit',
      reasoning_effort: 'none',
      maxTokens: 3000,
      temperature: 0.7,
      runId: ctx.runId,
      agent: 'brandKit',
      phase: 'W0',
    },
  );
  return data;
}
