// Gemini baseline client (B7) — used ONLY by the side-by-side speed-compare panel.
// NEVER product logic (docs/spec.md §0: Gemma-on-Cerebras is the only product brain).
// Thin OpenAI-compatible wrapper on Google's Gemini OpenAI endpoint.
import OpenAI from 'openai';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const BASE_URL =
  process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai/';

const g = globalThis as unknown as { __forgeGemini?: OpenAI };
// Lazy: construct on first use, NEVER at module import. At build time GEMINI_API_KEY is
// empty (Railway does not inject server-side vars into the Docker build), and
// `new OpenAI({ apiKey: '' })` throws "Missing credentials" — which broke `next build`'s
// page-data collection for /api/race. The geminiGenerate guard ensures we only call
// client() when a key is actually present.
function client(): OpenAI {
  return g.__forgeGemini ?? (g.__forgeGemini = new OpenAI({ apiKey: GEMINI_API_KEY, baseURL: BASE_URL }));
}

export const geminiModel = () => GEMINI_MODEL;
export const geminiConfigured = () => GEMINI_API_KEY.length > 0;

export interface GeminiResult {
  text: string;
  ms: number;
  tokens?: number;
}

/** One-shot non-streaming Gemini completion. Returns text + wall-clock ms. */
export async function geminiGenerate(prompt: string): Promise<GeminiResult> {
  const t0 = Date.now();
  if (!GEMINI_API_KEY) {
    return { text: '[gemini not configured: set GEMINI_API_KEY]', ms: Date.now() - t0 };
  }
  const r = await client().chat.completions.create({
    model: GEMINI_MODEL,
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 1024,
  });
  const text = r.choices[0]?.message?.content ?? '';
  return { text, ms: Date.now() - t0, tokens: r.usage?.completion_tokens };
}
