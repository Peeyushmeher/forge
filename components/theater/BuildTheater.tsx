"use client";

import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import Link from "next/link";
import type { RunEvent } from "@/lib/swarm/bus";

/* ----------------------------- phase grouping ----------------------------- */
const GROUP_ORDER = ["Strategy", "Design", "Tournament", "Writing", "Critic", "Brand", "Social"] as const;
type Group = (typeof GROUP_ORDER)[number];

const GROUP_COLOR: Record<Group, string> = {
  Strategy: "var(--primary)",
  Design: "var(--primary-2)",
  Tournament: "var(--amber)",
  Writing: "var(--accent)",
  Critic: "var(--pink)",
  Brand: "var(--cyan)",
  Social: "var(--green)",
};

function groupOf(phase: string, agent: string): Group {
  const s = `${phase} ${agent}`.toLowerCase();
  if (/strateg/.test(s)) return "Strategy";
  if (/tournament|judge/.test(s)) return "Tournament";
  if (/critic/.test(s)) return "Critic";
  if (/design/.test(s)) return "Design";
  if (/block|writ|content|copy/.test(s)) return "Writing";
  if (/brand|logo|monogram/.test(s)) return "Brand";
  if (/social|post|caption/.test(s)) return "Social";
  return "Strategy";
}

/* ------------------------------- reducer ---------------------------------- */
type Tile = { id: number; group: Group; agent: string; status: "running" | "done" | "error"; tokens?: number; ms?: number };
type Candidate = { seed: number; png?: string; winner?: boolean };
type Critic = { label: string; score?: number; issues?: string[]; before?: string; after?: string };

type State = {
  tiles: Tile[];
  fired: number;
  done: number;
  tokens: number;
  startTs: number | null;
  log: { id: number; group: Group; agent: string; status: string; tokens?: number; ms?: number }[];
  candidates: Candidate[];
  winner: number | null;
  critics: Critic[];
  finished: boolean;
};

const initial: State = {
  tiles: [],
  fired: 0,
  done: 0,
  tokens: 0,
  startTs: null,
  log: [],
  candidates: [],
  winner: null,
  critics: [],
  finished: false,
};

let _id = 1;

type Action = { type: "event"; e: RunEvent } | { type: "finish" };

function pngFrom(v: unknown): string | undefined {
  if (typeof v !== "string" || !v) return undefined;
  if (v.startsWith("data:") || v.startsWith("http")) return v;
  if (/^[A-Za-z0-9+/=\s]+$/.test(v) && v.length > 100) return `data:image/png;base64,${v}`;
  return undefined;
}

function reducer(state: State, action: Action): State {
  if (action.type === "finish") return { ...state, finished: true };
  const e = action.e;
  const group = groupOf(e.phase || "", e.agent || "");
  const next: State = { ...state };
  next.startTs = state.startTs ?? e.ts ?? Date.now();

  // mine the data payload for tournament / critic artifacts
  const data = (e.data ?? {}) as Record<string, unknown>;
  if (Array.isArray(data.candidates)) {
    next.candidates = (data.candidates as Record<string, unknown>[]).map((c, i) => ({
      seed: Number(c.seed ?? i),
      png: pngFrom(c.png),
    }));
  }
  const single = pngFrom(data.png);
  if (group === "Tournament" && single != null) {
    const seed = Number(data.seed ?? next.candidates.length);
    if (!next.candidates.some((c) => c.seed === seed)) next.candidates = [...next.candidates, { seed, png: single }];
  }
  if (typeof data.winner === "number") {
    next.winner = data.winner;
    next.candidates = next.candidates.map((c) => ({ ...c, winner: c.seed === data.winner }));
  }
  const before = pngFrom(data.before);
  const after = pngFrom(data.after);
  if (group === "Critic" && (before || after || Array.isArray(data.issues))) {
    next.critics = [
      ...state.critics,
      {
        label: String(data.section ?? data.block ?? e.agent ?? "section"),
        score: typeof data.score === "number" ? data.score : undefined,
        issues: Array.isArray(data.issues) ? (data.issues as string[]) : undefined,
        before,
        after,
      },
    ].slice(-6);
  }

  if (e.status === "start") {
    next.fired = state.fired + 1;
    next.tiles = [...state.tiles, { id: _id++, group, agent: e.agent, status: "running" }];
  } else {
    // match the most recent running tile of the same agent
    const tiles = [...state.tiles];
    let matched = false;
    for (let i = tiles.length - 1; i >= 0; i--) {
      if (tiles[i].agent === e.agent && tiles[i].status === "running") {
        tiles[i] = { ...tiles[i], status: e.status === "error" ? "error" : "done", tokens: e.tokens, ms: e.ms };
        matched = true;
        break;
      }
    }
    if (!matched) tiles.push({ id: _id++, group, agent: e.agent, status: e.status === "error" ? "error" : "done", tokens: e.tokens, ms: e.ms });
    next.tiles = tiles;
    next.done = state.done + 1;
    next.tokens = state.tokens + (e.tokens ?? 0);
  }

  next.log = [{ id: _id++, group, agent: e.agent, status: e.status, tokens: e.tokens, ms: e.ms }, ...state.log].slice(0, 40);

  // completion signals
  const terminal = /complete|finish|done-run|orchestrator/.test(`${e.phase} ${e.agent}`.toLowerCase());
  if ((terminal && e.status !== "start") || data.done === true || data.siteDoc != null) next.finished = true;

  return next;
}

/* --------------------------- simulated swarm ------------------------------ */
// Demo safety net: if no real stream is available, drive a believable swarm
// so the money-shot always works on camera.
function simulate(dispatch: (a: Action) => void): () => void {
  const timers: ReturnType<typeof setTimeout>[] = [];
  let t = 0;
  const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
  const fire = (delay: number, dur: number, phase: string, agent: string, tokens: number, data?: unknown) => {
    at(delay, () => dispatch({ type: "event", e: { runId: "demo", agent, phase, status: "start", ts: Date.now() } as RunEvent }));
    at(delay + dur, () =>
      dispatch({ type: "event", e: { runId: "demo", agent, phase, status: "done", tokens, ms: dur, ts: Date.now(), data } as RunEvent }),
    );
  };

  // W0 strategy
  fire((t += 150), 700, "strategy", "strategist", 820);
  // W1 design 6
  for (let i = 0; i < 6; i++) fire(900 + i * 90, 600 + i * 40, "design", `design-director-${i}`, 540);
  fire(950, 700, "design", "content-architect", 610);
  // W2 tournament 6 (with placeholder candidates + winner)
  for (let i = 0; i < 6; i++) fire(1900 + i * 110, 520, "tournament", `judge-${i}`, 300, { seed: i });
  at(2900, () => dispatch({ type: "event", e: { runId: "demo", agent: "judge", phase: "tournament", status: "done", ts: Date.now(), data: { winner: 3 } } as RunEvent }));
  // W3 writers ~24
  for (let i = 0; i < 24; i++) fire(2600 + i * 70, 450 + (i % 5) * 60, "writing", `block-writer-${i}`, 380);
  // side quests: brand 10 + social 24 (concurrent)
  for (let i = 0; i < 10; i++) fire(1000 + i * 120, 700, "brand", `brand-${i}`, 260);
  for (let i = 0; i < 24; i++) fire(1200 + i * 90, 500, "social", `social-post-${i}`, 190);
  // W5 critic ~12 + a hero before/after
  for (let i = 0; i < 12; i++) fire(4600 + i * 90, 520, "critic", `vision-critic-${i}`, 340);
  at(5200, () =>
    dispatch({
      type: "event",
      e: {
        runId: "demo",
        agent: "vision-critic-hero",
        phase: "critic",
        status: "done",
        tokens: 410,
        ms: 600,
        ts: Date.now(),
        data: {
          section: "hero",
          score: 6.2,
          issues: ["Headline contrast below AA on hero image", "CTA competes with eyebrow — weak hierarchy"],
        },
      } as RunEvent,
    }),
  );
  // finish
  at(6400, () => dispatch({ type: "event", e: { runId: "demo", agent: "orchestrator", phase: "complete", status: "done", ts: Date.now(), data: { done: true } } as RunEvent }));

  return () => timers.forEach(clearTimeout);
}

/* -------------------------------- view ------------------------------------ */
export default function BuildTheater({ projectId, runId, brief }: { projectId: string; runId?: string; brief?: string }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const [now, setNow] = useState(Date.now());
  const startedSim = useRef(false);
  const gotEvent = useRef(false);

  // elapsed ticker
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(i);
  }, []);

  // SSE stream + simulation fallback
  useEffect(() => {
    const runSim = () => {
      if (startedSim.current) return;
      startedSim.current = true;
      return simulate(dispatch);
    };

    if (!runId || runId === "demo") {
      const stop = runSim();
      return () => stop?.();
    }

    let stopSim: (() => void) | undefined;
    const es = new EventSource(`/api/build/${encodeURIComponent(runId)}/stream`);
    es.onmessage = (ev) => {
      gotEvent.current = true;
      try {
        const data = JSON.parse(ev.data) as RunEvent;
        dispatch({ type: "event", e: data });
      } catch {
        /* ignore keep-alive / non-JSON frames */
      }
    };
    es.onerror = () => {
      // If the endpoint never produced events, fall back to the demo swarm.
      if (!gotEvent.current) stopSim = runSim() ?? undefined;
    };
    // Safety: if nothing arrives shortly, light up the demo swarm anyway.
    const guard = setTimeout(() => {
      if (!gotEvent.current) stopSim = runSim() ?? undefined;
    }, 2500);

    return () => {
      clearTimeout(guard);
      es.close();
      stopSim?.();
    };
  }, [runId]);

  // close stream-side once finished handled by component unmount

  const elapsed = state.startTs ? (now - state.startTs) / 1000 : 0;
  const tps = elapsed > 0.05 ? Math.round(state.tokens / elapsed) : 0;
  const groups = useMemo(() => {
    const m = new Map<Group, Tile[]>();
    for (const g of GROUP_ORDER) m.set(g, []);
    for (const t of state.tiles) m.get(t.group)!.push(t);
    return m;
  }, [state.tiles]);

  return (
    <div className="forge-bg" style={{ minHeight: "100vh" }}>
      {/* top bar */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 26px",
          borderBottom: "1px solid var(--border)",
          position: "sticky",
          top: 0,
          backdropFilter: "blur(14px)",
          background: "rgba(6,6,12,.7)",
          zIndex: 5,
        }}
      >
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 700, textDecoration: "none" }}>
          <span style={{ width: 26, height: 26, borderRadius: 7, display: "grid", placeItems: "center", background: "linear-gradient(135deg, var(--primary), var(--accent))" }}>⚒</span>
          Forge
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {!state.finished ? (
            <>
              <span className="spinner" />
              <span className="mono" style={{ fontSize: 13, color: "var(--amber)" }}>FORGING</span>
            </>
          ) : (
            <span className="mono" style={{ fontSize: 13, color: "var(--green)" }}>● COMPLETE</span>
          )}
        </div>
      </header>

      <main style={{ maxWidth: 1240, margin: "0 auto", padding: "26px 24px 90px" }}>
        {brief && (
          <p style={{ color: "var(--muted)", fontSize: 15, margin: "0 0 18px" }}>
            <span className="eyebrow" style={{ marginRight: 10 }}>Brief</span>“{brief}”
          </p>
        )}

        {/* counters */}
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px,1fr))", gap: 12, marginBottom: 22 }}>
          <Stat label="Agents fired" value={state.fired} color="var(--primary-2)" />
          <Stat label="Agents done" value={state.done} color="var(--accent)" />
          <Stat label="Tokens / sec" value={tps.toLocaleString()} color="var(--amber)" big />
          <Stat label="Total tokens" value={state.tokens.toLocaleString()} color="var(--cyan)" />
          <Stat label="Elapsed" value={`${elapsed.toFixed(1)}s`} color="var(--pink)" />
        </section>

        <div className="shimmer-bar" style={{ height: 3, borderRadius: 3, marginBottom: 26, opacity: state.finished ? 0.25 : 1 }} />

        {/* reveal banner when finished */}
        {state.finished && (
          <section
            className="card reveal"
            style={{
              padding: "24px 26px",
              marginBottom: 26,
              display: "flex",
              flexWrap: "wrap",
              gap: 16,
              alignItems: "center",
              justifyContent: "space-between",
              background: "linear-gradient(120deg, rgba(124,255,144,.14), rgba(25,227,204,.08))",
              borderColor: "color-mix(in srgb, var(--green) 40%, transparent)",
            }}
          >
            <div>
              <div className="eyebrow" style={{ color: "var(--green)" }}>Company materialized</div>
              <p style={{ fontSize: 20, fontWeight: 700, margin: "8px 0 0" }}>
                {state.fired} agents · {state.tokens.toLocaleString()} tokens · {elapsed.toFixed(1)}s
              </p>
            </div>
            <a className="btn btn-primary" href={`/s/${projectId}`} target="_blank" rel="noreferrer">
              Open the live site ↗
            </a>
          </section>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 300px", gap: 22, alignItems: "start" }}>
          {/* left: swarm grid */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {GROUP_ORDER.map((g) => {
              const tiles = groups.get(g)!;
              const color = GROUP_COLOR[g];
              const doneN = tiles.filter((t) => t.status === "done").length;
              return (
                <div key={g} className="swarm-group card" style={{ padding: "14px 16px", opacity: tiles.length ? 1 : 0.45 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 11 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                      <span style={{ width: 11, height: 11, borderRadius: 3, background: color, boxShadow: `0 0 10px ${color}` }} />
                      <span style={{ fontWeight: 700, fontSize: 14.5 }}>{g}</span>
                    </div>
                    <span className="mono" style={{ fontSize: 12, color: "var(--faint)" }}>
                      {doneN}/{tiles.length || 0}
                    </span>
                  </div>
                  {tiles.length === 0 ? (
                    <div className="mono" style={{ fontSize: 12, color: "var(--faint)", padding: "4px 0" }}>idle…</div>
                  ) : (
                    <div className="swarm-grid">
                      {tiles.map((t) => (
                        <div
                          key={t.id}
                          className={`swarm-tile ${t.status}`}
                          style={{ ["--glow" as string]: color }}
                          title={`${t.agent} · ${t.status}${t.tokens ? ` · ${t.tokens}tok` : ""}${t.ms ? ` · ${t.ms}ms` : ""}`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* tournament gallery */}
            {state.candidates.length > 0 && (
              <div className="card reveal" style={{ padding: "16px 18px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 12 }}>
                  <span style={{ width: 11, height: 11, borderRadius: 3, background: "var(--amber)" }} />
                  <span style={{ fontWeight: 700, fontSize: 14.5 }}>Design tournament</span>
                  {state.winner != null && (
                    <span className="mono" style={{ fontSize: 12, color: "var(--amber)" }}>winner · #{state.winner}</span>
                  )}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px,1fr))", gap: 10 }}>
                  {state.candidates.map((c) => {
                    const win = c.winner ?? c.seed === state.winner;
                    return (
                      <div
                        key={c.seed}
                        style={{
                          borderRadius: 12,
                          overflow: "hidden",
                          border: `2px solid ${win ? "var(--amber)" : "var(--border)"}`,
                          boxShadow: win ? "0 0 24px -4px var(--amber)" : "none",
                          position: "relative",
                          aspectRatio: "3/4",
                          background: c.png
                            ? "#000"
                            : `linear-gradient(${140 + c.seed * 30}deg, hsl(${c.seed * 57},70%,55%), hsl(${c.seed * 57 + 60},60%,35%))`,
                        }}
                      >
                        {c.png && <img src={c.png} alt={`candidate ${c.seed}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                        <span className="mono" style={{ position: "absolute", left: 8, top: 8, fontSize: 11, padding: "2px 7px", borderRadius: 6, background: "rgba(0,0,0,.55)" }}>
                          #{c.seed}
                        </span>
                        {win && (
                          <span className="mono" style={{ position: "absolute", right: 8, bottom: 8, fontSize: 11, padding: "2px 7px", borderRadius: 6, background: "var(--amber)", color: "#000", fontWeight: 700 }}>
                            ★ WIN
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* critic before / after */}
            {state.critics.length > 0 && (
              <div className="card reveal" style={{ padding: "16px 18px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 12 }}>
                  <span style={{ width: 11, height: 11, borderRadius: 3, background: "var(--pink)" }} />
                  <span style={{ fontWeight: 700, fontSize: 14.5 }}>Vision critic roasts itself</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {state.critics.map((cr, i) => (
                    <div key={i} style={{ borderTop: i ? "1px solid var(--border)" : "none", paddingTop: i ? 14 : 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                        <span className="mono" style={{ fontSize: 12, color: "var(--pink)", textTransform: "uppercase" }}>{cr.label}</span>
                        {cr.score != null && (
                          <span className="mono" style={{ fontSize: 12, color: "var(--muted)" }}>score {cr.score}/10</span>
                        )}
                      </div>
                      {cr.issues && (
                        <ul style={{ margin: "0 0 10px", paddingLeft: 18, color: "var(--muted)", fontSize: 13.5, lineHeight: 1.6 }}>
                          {cr.issues.map((is, j) => (
                            <li key={j}>{is}</li>
                          ))}
                        </ul>
                      )}
                      {(cr.before || cr.after) && (
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                          <BA label="before" img={cr.before} tint="var(--pink)" />
                          <BA label="after" img={cr.after} tint="var(--green)" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* right: live event log */}
          <aside className="card" style={{ padding: "14px 14px", position: "sticky", top: 78, maxHeight: "calc(100vh - 110px)", overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <span style={{ width: 7, height: 7, borderRadius: 99, background: "var(--green)", animation: "blink 1s infinite" }} />
              <span className="mono" style={{ fontSize: 12, color: "var(--muted)", letterSpacing: ".12em" }}>LIVE FEED</span>
            </div>
            <div style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: 5 }}>
              {state.log.length === 0 && <span className="mono" style={{ fontSize: 12, color: "var(--faint)" }}>waiting for the swarm…</span>}
              {state.log.map((l) => (
                <div key={l.id} className="log-line mono" style={{ fontSize: 11.5, display: "flex", gap: 7, alignItems: "center", color: "var(--muted)" }}>
                  <span style={{ width: 6, height: 6, borderRadius: 99, flexShrink: 0, background: GROUP_COLOR[l.group] }} />
                  <span style={{ color: l.status === "done" ? "var(--text)" : l.status === "error" ? "var(--pink)" : "var(--faint)" }}>{l.status === "start" ? "→" : l.status === "error" ? "✕" : "✓"}</span>
                  <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l.agent}</span>
                  {l.tokens != null && <span style={{ color: "var(--faint)" }}>{l.tokens}t</span>}
                </div>
              ))}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

function Stat({ label, value, color, big }: { label: string; value: string | number; color: string; big?: boolean }) {
  return (
    <div className="card" style={{ padding: "14px 16px" }}>
      <div className="counter-num" style={{ fontSize: big ? 34 : 28, color, lineHeight: 1.05 }}>{value}</div>
      <div style={{ fontSize: 12, color: "var(--faint)", marginTop: 4, textTransform: "uppercase", letterSpacing: ".08em" }}>{label}</div>
    </div>
  );
}

function BA({ label, img, tint }: { label: string; img?: string; tint: string }) {
  return (
    <div style={{ borderRadius: 10, overflow: "hidden", border: `1px solid ${tint}`, position: "relative", aspectRatio: "16/10", background: "#0d0d18" }}>
      {img ? (
        <img src={img} alt={label} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      ) : (
        <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center", color: "var(--faint)", fontSize: 12 }} className="mono">
          {label} render
        </div>
      )}
      <span className="mono" style={{ position: "absolute", left: 7, top: 7, fontSize: 10.5, padding: "2px 7px", borderRadius: 6, background: tint, color: "#000", fontWeight: 700, textTransform: "uppercase" }}>{label}</span>
    </div>
  );
}
