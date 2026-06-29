'use client';
// Live race UI: fires both sides in parallel, each panel's elapsed timer ticks
// independently so Cerebras visibly finishes while the GPU baseline keeps spinning.
import { useCallback, useEffect, useRef, useState } from 'react';

type Side = 'gemma' | 'gemini';

interface RaceResult {
  side: Side; model: string; provider: string;
  text: string; ms: number; tokens: number; tps: number; error?: string;
}

interface PanelState {
  status: 'idle' | 'running' | 'done' | 'error';
  elapsed: number;      // live ms while running, frozen server-ms when done
  result?: RaceResult;
}

const DEMO_PROMPT =
  'Write the hero headline, subhead, and three feature blurbs for an artisanal hot-sauce brand for Gen-Z. Keep it punchy.';

const META: Record<Side, { label: string; accent: string; sub: string }> = {
  gemma: { label: 'Gemma 4 31B', accent: '#ff5c38', sub: 'Cerebras wafer-scale' },
  gemini: { label: 'Gemini', accent: '#5b8def', sub: 'Google GPU baseline' },
};

export default function CompareClient({ projectId }: { projectId: string }) {
  const [prompt, setPrompt] = useState(DEMO_PROMPT);
  const [racing, setRacing] = useState(false);
  const [gemma, setGemma] = useState<PanelState>({ status: 'idle', elapsed: 0 });
  const [gemini, setGemini] = useState<PanelState>({ status: 'idle', elapsed: 0 });
  const rafRef = useRef<number | null>(null);

  const runSide = useCallback(
    async (side: Side, body: string, set: (s: PanelState) => void) => {
      const start = performance.now();
      try {
        const res = await fetch('/api/race', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ side, prompt: body }),
        });
        const result = (await res.json()) as RaceResult;
        set({
          status: result.error ? 'error' : 'done',
          elapsed: result.ms || performance.now() - start,
          result,
        });
      } catch (e) {
        set({
          status: 'error',
          elapsed: performance.now() - start,
          result: { side, model: '', provider: '', text: '', ms: 0, tokens: 0, tps: 0, error: String(e) },
        });
      }
    },
    [],
  );

  const race = useCallback(() => {
    if (racing) return;
    setRacing(true);
    const startedAt = performance.now();
    setGemma({ status: 'running', elapsed: 0 });
    setGemini({ status: 'running', elapsed: 0 });

    // Live elapsed ticker — updates only panels still running.
    const tick = () => {
      const now = performance.now() - startedAt;
      setGemma((p) => (p.status === 'running' ? { ...p, elapsed: now } : p));
      setGemini((p) => (p.status === 'running' ? { ...p, elapsed: now } : p));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    const body = prompt.trim() || DEMO_PROMPT;
    void Promise.all([
      runSide('gemma', body, setGemma),
      runSide('gemini', body, setGemini),
    ]).finally(() => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      setRacing(false);
    });
  }, [racing, prompt, runSide]);

  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);

  const speedup =
    gemma.result && gemini.result && gemma.result.ms > 0
      ? gemini.result.ms / gemma.result.ms
      : null;

  return (
    <div style={S.page}>
      <header style={S.header}>
        <h1 style={S.h1}>Speed Compare</h1>
        <p style={S.meta}>
          Same prompt, two engines. Cerebras runs the product; Gemini is the GPU baseline.
          <span style={S.pid}> project {projectId}</span>
        </p>
      </header>

      <div style={S.controls}>
        <textarea
          style={S.textarea}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
          spellCheck={false}
          disabled={racing}
        />
        <button style={{ ...S.button, opacity: racing ? 0.6 : 1 }} onClick={race} disabled={racing}>
          {racing ? 'Racing…' : 'Race ▶'}
        </button>
      </div>

      {speedup && (
        <div style={S.verdict}>
          Cerebras finished <strong style={{ color: META.gemma.accent }}>{speedup.toFixed(1)}×</strong> faster
        </div>
      )}

      <div style={S.grid}>
        <Panel side="gemma" state={gemma} />
        <Panel side="gemini" state={gemini} />
      </div>
    </div>
  );
}

function Panel({ side, state }: { side: Side; state: PanelState }) {
  const m = META[side];
  const sec = (state.elapsed / 1000).toFixed(state.status === 'running' ? 2 : 3);
  const r = state.result;
  return (
    <div style={{ ...S.panel, borderColor: m.accent }}>
      <div style={S.panelHead}>
        <div>
          <div style={{ ...S.panelTitle, color: m.accent }}>{m.label}</div>
          <div style={S.panelSub}>{r?.model || m.sub}</div>
        </div>
        <div style={S.badge(state.status, m.accent)}>{state.status}</div>
      </div>

      <div style={S.timerRow}>
        <div>
          <div style={S.statLabel}>elapsed</div>
          <div style={{ ...S.timer, color: m.accent }}>{sec}s</div>
        </div>
        <div>
          <div style={S.statLabel}>tokens/sec</div>
          <div style={S.stat}>{r && state.status === 'done' ? Math.round(r.tps).toLocaleString() : '—'}</div>
        </div>
        <div>
          <div style={S.statLabel}>tokens</div>
          <div style={S.stat}>{r && state.status === 'done' ? r.tokens.toLocaleString() : '—'}</div>
        </div>
      </div>

      <pre style={S.output}>
        {state.status === 'error'
          ? `error: ${r?.error ?? 'unknown'}`
          : r?.text || (state.status === 'running' ? '…' : 'press Race to start')}
      </pre>
    </div>
  );
}

const S = {
  page: { maxWidth: 1100, margin: '0 auto', padding: '40px 24px', fontFamily: 'ui-sans-serif, system-ui, sans-serif', color: '#e7e7ea' } as const,
  header: { marginBottom: 24 } as const,
  h1: { fontSize: 34, fontWeight: 800, margin: 0, letterSpacing: -0.5 } as const,
  meta: { color: '#9a9aa3', marginTop: 6, fontSize: 14 } as const,
  pid: { color: '#6a6a72', marginLeft: 8, fontFamily: 'ui-monospace, monospace', fontSize: 12 } as const,
  controls: { display: 'flex', gap: 12, alignItems: 'stretch', marginBottom: 20 } as const,
  textarea: { flex: 1, background: '#16161a', color: '#e7e7ea', border: '1px solid #2a2a31', borderRadius: 10, padding: 12, fontSize: 14, resize: 'vertical' as const, fontFamily: 'inherit' } as const,
  button: { background: '#ff5c38', color: '#0b0b0d', border: 'none', borderRadius: 10, padding: '0 28px', fontSize: 16, fontWeight: 700, cursor: 'pointer' } as const,
  verdict: { textAlign: 'center' as const, fontSize: 18, margin: '4px 0 20px', color: '#cfcfd6' } as const,
  grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 } as const,
  panel: { background: '#111114', border: '2px solid', borderRadius: 14, padding: 18, minHeight: 360, display: 'flex', flexDirection: 'column' as const } as const,
  panelHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 } as const,
  panelTitle: { fontSize: 20, fontWeight: 800 } as const,
  panelSub: { fontSize: 12, color: '#82828b', marginTop: 2 } as const,
  badge: (status: string, accent: string) => ({
    fontSize: 11, fontWeight: 700, textTransform: 'uppercase' as const, letterSpacing: 0.5,
    padding: '4px 10px', borderRadius: 999,
    background: status === 'done' ? accent : status === 'error' ? '#5b1d1d' : '#23232a',
    color: status === 'done' ? '#0b0b0d' : '#bdbdc4',
  }),
  timerRow: { display: 'flex', gap: 24, marginBottom: 14, paddingBottom: 14, borderBottom: '1px solid #23232a' } as const,
  statLabel: { fontSize: 11, color: '#82828b', textTransform: 'uppercase' as const, letterSpacing: 0.5 } as const,
  timer: { fontSize: 30, fontWeight: 800, fontVariantNumeric: 'tabular-nums', fontFamily: 'ui-monospace, monospace' } as const,
  stat: { fontSize: 22, fontWeight: 700, fontVariantNumeric: 'tabular-nums', fontFamily: 'ui-monospace, monospace', color: '#e7e7ea' } as const,
  output: { flex: 1, margin: 0, whiteSpace: 'pre-wrap' as const, wordBreak: 'break-word' as const, fontSize: 13, lineHeight: 1.5, color: '#c8c8d0', overflow: 'auto', fontFamily: 'ui-monospace, monospace' } as const,
};
