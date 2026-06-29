// W2 Tournament Judge (vision) — scores EACH design candidate's rendered hero+features
// strip with its OWN single-image vision call (Gemma-on-Cerebras caps images per request
// at ~4, so we never batch), all candidates in parallel, then returns the highest-scoring
// candidate's design seed. Fanning out also lights up one swarm tile per candidate.
import { gemma } from '@/lib/gemma/client';
import { obj, num, str, type JSONSchema } from '@/lib/blocks/schemas/_util';
import type { AgentCtx, JudgeVerdict, TournamentJudgeArgs } from '@/lib/swarm/types';

const scoreSchema: JSONSchema = obj({ score: num, reasons: str });

const PROMPT = (strategy: TournamentJudgeArgs['strategy']) =>
  `You are a ruthless design-competition judge for the brand "${strategy.name}" (${strategy.tagline}).
Audience: ${strategy.audience}. Positioning: ${strategy.positioning}.

Score this ONE candidate website header from 0-100 on:
1. Visual hierarchy & impact
2. Color harmony, contrast & legibility
3. Typographic taste & brand fit for THIS audience
4. Overall polish ("would a top studio ship this?").
Give an integer score (0-100) and a concise, specific reason.`;

export async function tournamentJudge(args: TournamentJudgeArgs, ctx: AgentCtx): Promise<JudgeVerdict> {
  const { candidates, strategy } = args;
  const scored = await Promise.all(
    candidates.map(async (c) => {
      const mime = c.png?.[0] === 0xff && c.png?.[1] === 0xd8 ? 'image/jpeg' : 'image/png';
      try {
        const { data } = await gemma<{ score: number; reasons: string }>(
          [{
            role: 'user',
            content: [
              { type: 'text', text: PROMPT(strategy) },
              { type: 'image_url', image_url: { url: `data:${mime};base64,` + c.png.toString('base64') } },
            ],
          }],
          {
            schema: scoreSchema,
            schemaName: 'candidate_score',
            reasoning_effort: 'none',
            maxTokens: 300,
            runId: ctx.runId,
            agent: 'tournamentJudge',
            phase: 'W2',
          },
        );
        return { seed: c.seed, score: typeof data.score === 'number' ? data.score : 0, reasons: data.reasons };
      } catch {
        return { seed: c.seed, score: -1, reasons: '' };
      }
    }),
  );
  scored.sort((a, b) => b.score - a.score);
  const win = scored[0] ?? { seed: candidates[0]?.seed ?? 0, reasons: '' };
  // Return the winning candidate's design SEED (stable identity of the DesignSpec).
  return { winner: win.seed, reasons: win.reasons };
}
