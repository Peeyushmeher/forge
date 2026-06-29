// Side-quest (fires at W0) — Social wall: ONE post. Orchestrator calls 48x.
// `idx` deterministically varies platform AND content angle for a diverse wall.
// Generator: gemma-4-31b, reasoning_effort 'none'.
import { gemma } from '@/lib/gemma/client';
import { obj, str, strArr, type JSONSchema } from '@/lib/blocks/schemas/_util';
import type { AgentCtx, SocialPost, SocialPostArgs } from '@/lib/swarm/types';

const socialSchema: JSONSchema = obj({
  platform: str,
  caption: str,
  hashtags: strArr,
  imageQuery: str,
});

const PLATFORMS = ['Instagram', 'X', 'LinkedIn', 'TikTok', 'Facebook', 'Pinterest', 'Threads', 'YouTube Shorts'];
const ANGLES = [
  'product benefit spotlight',
  'founder / origin story',
  'customer testimonial or UGC',
  'behind-the-scenes / how it\'s made',
  'educational tip or myth-bust',
  'launch / announcement hype',
  'community question or poll',
  'seasonal / timely cultural moment',
];

const PLATFORM_STYLE: Record<string, string> = {
  Instagram: 'visual-first, warm, 1-2 short lines + emoji, strong hook.',
  X: 'punchy, witty, single tight line, minimal hashtags.',
  LinkedIn: 'credible and value-led, slightly longer, professional but human.',
  TikTok: 'casual, fast, trend-aware hook, very Gen-Z.',
  Facebook: 'friendly and community-oriented, conversational.',
  Pinterest: 'aspirational, descriptive, keyword-rich.',
  Threads: 'conversational and candid, lightly playful.',
  'YouTube Shorts': 'high-energy hook line that makes you keep watching.',
};

const SYSTEM = `You are a senior social media manager writing ONE scroll-stopping post for a brand. Write natively for the given platform and angle — match its tone exactly. Captions must sound human, specific, and on-brand (never generic). Use the brand's voice.

- caption: ready to publish (emoji ok where the platform suits it). No surrounding quotes.
- hashtags: 3-6 relevant tags, each WITHOUT the leading '#'.
- imageQuery: 2-4 Pexels keywords for an on-brand visual to pair with the post.
- platform: echo the platform you were assigned.
Output only the post object.`;

export async function socialPost(args: SocialPostArgs, ctx: AgentCtx): Promise<SocialPost> {
  const { strategy, design, idx } = args;
  const i = Math.max(0, Math.floor(idx));
  const platform = PLATFORMS[i % PLATFORMS.length];
  // Offset the angle by platform count so consecutive posts vary on BOTH axes.
  const angle = ANGLES[(i + Math.floor(i / PLATFORMS.length)) % ANGLES.length];

  const { data } = await gemma<SocialPost>(
    [
      { role: 'system', content: SYSTEM },
      {
        role: 'user',
        content: `BRAND: ${strategy.name} — ${strategy.tagline}
Positioning: ${strategy.positioning}
Audience: ${strategy.audience}
Voice: ${strategy.voice}
Brand mood: ${design.mood}

PLATFORM: ${platform} — ${PLATFORM_STYLE[platform]}
CONTENT ANGLE: ${angle}

Write the post.`,
      },
    ],
    {
      schema: socialSchema,
      schemaName: 'social_post',
      reasoning_effort: 'none',
      maxTokens: 350,
      temperature: 0.9,
      runId: ctx.runId,
      agent: 'socialPost',
      phase: 'W0',
    },
  );

  // Guarantee the assigned platform regardless of model echo.
  return { ...data, platform };
}
