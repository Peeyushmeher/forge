// Cerebras Gemma 4 31B client: multi-key pool + sliding-window rate limiter.
// docs/spec.md section 2. Every call emits run-bus events for the live feed.
import OpenAI from 'openai';
import { emitRun } from '@/lib/swarm/bus';

const RAW = process.env.CEREBRAS_API_KEYS || process.env.CEREBRAS_API_KEY || '';
const KEYS = RAW.split(',').map((s) => s.trim()).filter(Boolean);
export const MODEL = process.env.CEREBRAS_MODEL || 'gemma-4-31b';
const BASE_URL = process.env.CEREBRAS_BASE_URL || 'https://api.cerebras.ai/v1';
const RPM = Number(process.env.CEREBRAS_RPM || 95);
const TPM = Number(process.env.CEREBRAS_TPM || 95000);

interface KeyState { id: number; client: OpenAI; reqs: number[]; toks: { ts: number; n: number }[]; }
const g = globalThis as unknown as { __forgePool?: KeyState[] };
const pool: KeyState[] = g.__forgePool ?? (g.__forgePool =
  KEYS.map((key, id) => ({ id, client: new OpenAI({ apiKey: key, baseURL: BASE_URL }), reqs: [], toks: [] })));
if (pool.length === 0) console.warn('[gemma] no CEREBRAS_API_KEYS configured');
export const poolSize = () => pool.length;

const now = () => Date.now();
const prune = (k: KeyState) => { const c = now() - 60000; k.reqs = k.reqs.filter((t) => t > c); k.toks = k.toks.filter((x) => x.ts > c); };
const tokSum = (k: KeyState) => k.toks.reduce((a, b) => a + b.n, 0);
const hasCap = (k: KeyState) => { prune(k); return k.reqs.length < RPM && tokSum(k) < TPM; };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function acquire(estTokens: number): Promise<KeyState> {
  for (;;) {
    let best: KeyState | null = null;
    for (const k of pool) if (hasCap(k) && (!best || k.reqs.length < best.reqs.length)) best = k;
    if (best) { best.reqs.push(now()); best.toks.push({ ts: now(), n: estTokens }); return best; }
    await sleep(40);
  }
}

export type ReasoningEffort = 'none' | 'low' | 'medium' | 'high';
export interface GemmaOpts {
  schema?: object; schemaName?: string;
  reasoning_effort?: ReasoningEffort; maxTokens?: number; temperature?: number;
  runId?: string; agent?: string; phase?: string; retries?: number;
}
export interface GemmaResult<T = unknown> {
  data: T; content: string; usage?: OpenAI.CompletionUsage; timeInfo?: unknown; keyId: number; ms: number;
}

export async function gemma<T = unknown>(messages: OpenAI.ChatCompletionMessageParam[], opts: GemmaOpts = {}): Promise<GemmaResult<T>> {
  const est = opts.maxTokens ?? 800;
  const retries = opts.retries ?? 3;
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const k = await acquire(est);
    const t0 = now();
    emitRun({ runId: opts.runId ?? '', agent: opts.agent ?? 'gemma', phase: opts.phase ?? '', status: 'start', keyId: k.id });
    try {
      const body: Record<string, unknown> = {
        model: MODEL, messages,
        max_tokens: opts.maxTokens ?? 1024,
        temperature: opts.temperature ?? 0.7,
      };
      if (opts.reasoning_effort) body.reasoning_effort = opts.reasoning_effort;
      if (opts.schema) body.response_format = { type: 'json_schema', json_schema: { name: opts.schemaName ?? 'out', strict: true, schema: opts.schema } };
      const r = await k.client.chat.completions.create(body as never) as OpenAI.ChatCompletion;
      const usage = r.usage;
      if (usage) k.toks.push({ ts: now(), n: usage.total_tokens });
      const ms = now() - t0;
      const content = r.choices[0]?.message?.content ?? '';
      const data = (opts.schema ? JSON.parse(content) : content) as T;
      emitRun({ runId: opts.runId ?? '', agent: opts.agent ?? 'gemma', phase: opts.phase ?? '', status: 'done', tokens: usage?.total_tokens, ms, keyId: k.id });
      return { data, content, usage, timeInfo: (r as unknown as { time_info?: unknown }).time_info, keyId: k.id, ms };
    } catch (e: unknown) {
      lastErr = e;
      emitRun({ runId: opts.runId ?? '', agent: opts.agent ?? 'gemma', phase: opts.phase ?? '', status: 'error', ms: now() - t0, keyId: k.id, data: String((e as Error)?.message) });
      const status = (e as { status?: number })?.status;
      if (status === 429 || (status && status >= 500)) { await sleep(300 * (attempt + 1)); continue; }
      throw e;
    }
  }
  throw lastErr;
}

export async function gemmaVision<T = unknown>(prompt: string, png: Buffer, opts: GemmaOpts = {}): Promise<GemmaResult<T>> {
  const uri = 'data:image/png;base64,' + png.toString('base64');
  const messages: OpenAI.ChatCompletionMessageParam[] = [
    { role: 'user', content: [ { type: 'text', text: prompt }, { type: 'image_url', image_url: { url: uri } } ] },
  ];
  return gemma<T>(messages, { reasoning_effort: 'low', maxTokens: 700, ...opts });
}
