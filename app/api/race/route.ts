// Speed-compare race endpoint (B7). One side per request so the client can fire
// both in parallel and let each elapsed timer tick live — Cerebras finishes first.
// Cerebras/Gemma side uses the product gemma() client; Gemini is baseline-only.
import { gemma, MODEL } from '@/lib/gemma/client';
import { geminiGenerate, geminiModel } from '@/lib/gemini';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface RaceBody { prompt?: string; side?: 'gemma' | 'gemini' }

interface RaceResult {
  side: 'gemma' | 'gemini';
  model: string;
  provider: string;
  text: string;
  ms: number;
  tokens: number;
  tps: number; // completion tokens / second
  error?: string;
}

const DEMO_PROMPT =
  'Write the hero headline, subhead, and three feature blurbs for an artisanal hot-sauce brand for Gen-Z. Keep it punchy.';

export async function POST(request: Request) {
  let body: RaceBody = {};
  try { body = (await request.json()) as RaceBody; } catch { /* defaults */ }
  const prompt = (body.prompt && body.prompt.trim()) || DEMO_PROMPT;
  const side = body.side === 'gemini' ? 'gemini' : 'gemma';

  try {
    const result = side === 'gemini'
      ? await runGemini(prompt)
      : await runGemma(prompt);
    return Response.json(result);
  } catch (e) {
    const msg = String((e as Error)?.message ?? e);
    return Response.json(
      {
        side, model: side === 'gemini' ? geminiModel() : MODEL,
        provider: side === 'gemini' ? 'Google GPU' : 'Cerebras',
        text: '', ms: 0, tokens: 0, tps: 0, error: msg,
      } satisfies RaceResult,
      { status: 200 },
    );
  }
}

async function runGemma(prompt: string): Promise<RaceResult> {
  const r = await gemma<string>(
    [{ role: 'user', content: prompt }],
    { reasoning_effort: 'none', maxTokens: 1024, agent: 'compare', phase: 'race' },
  );
  const tokens = r.usage?.completion_tokens ?? r.usage?.total_tokens ?? 0;
  const ms = r.ms || 1;
  return {
    side: 'gemma', model: MODEL, provider: 'Cerebras',
    text: r.content, ms, tokens, tps: tokens / (ms / 1000),
  };
}

async function runGemini(prompt: string): Promise<RaceResult> {
  const r = await geminiGenerate(prompt);
  const tokens = r.tokens ?? 0;
  const ms = r.ms || 1;
  return {
    side: 'gemini', model: geminiModel(), provider: 'Google GPU',
    text: r.text, ms, tokens, tps: tokens / (ms / 1000),
  };
}
