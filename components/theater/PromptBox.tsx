"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

const SUGGESTIONS = [
  "artisanal hot-sauce brand for Gen-Z",
  "premium dog-walking marketplace",
  "AI tax assistant for freelancers",
  "boutique climbing gym in Lisbon",
];

export default function PromptBox({
  size = "lg",
  autoFocus = false,
}: {
  size?: "lg" | "md";
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const [brief, setBrief] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  async function launch() {
    const value = brief.trim();
    if (!value || busy) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/build", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief: value }),
      });
      if (!res.ok) throw new Error(`build endpoint ${res.status}`);
      const data: { runId?: string; projectId?: string } = await res.json();
      const pid = data.projectId ?? data.runId ?? "demo";
      const run = data.runId ?? "";
      router.push(`/build/${encodeURIComponent(pid)}${run ? `?run=${encodeURIComponent(run)}` : ""}`);
    } catch {
      // Graceful fallback: the orchestrator/API may not be wired yet.
      // Route into the theater in demo mode so the swarm still lights up on camera.
      setErr("Build API not reachable — launching demo swarm.");
      const id = `demo-${Date.now().toString(36)}`;
      router.push(`/build/${id}?run=demo&brief=${encodeURIComponent(value)}`);
    }
  }

  const big = size === "lg";

  return (
    <div style={{ width: "100%", maxWidth: big ? 720 : 560 }}>
      <div
        className="card"
        style={{
          padding: 10,
          display: "flex",
          flexDirection: "column",
          gap: 10,
          borderColor: "var(--border-strong)",
          boxShadow: "0 30px 80px -30px rgba(109,94,252,.45)",
        }}
      >
        <textarea
          ref={taRef}
          autoFocus={autoFocus}
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey || !e.shiftKey)) {
              e.preventDefault();
              launch();
            }
          }}
          placeholder="Describe a company in one line…  e.g. artisanal hot-sauce brand for Gen-Z"
          rows={big ? 2 : 2}
          style={{
            resize: "none",
            background: "transparent",
            border: "none",
            outline: "none",
            color: "var(--text)",
            fontSize: big ? 19 : 16,
            lineHeight: 1.4,
            padding: "12px 14px",
            width: "100%",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <span className="mono" style={{ color: "var(--faint)", fontSize: 12, paddingLeft: 6 }}>
            ⌘↵ to forge
          </span>
          <button className="btn btn-primary" onClick={launch} disabled={busy} style={{ opacity: busy ? 0.7 : 1 }}>
            {busy ? <span className="spinner" /> : "⚡"} {busy ? "Igniting…" : "Forge it"}
          </button>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => {
              setBrief(s);
              taRef.current?.focus();
            }}
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              color: "var(--muted)",
              borderRadius: 999,
              padding: "7px 13px",
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            {s}
          </button>
        ))}
      </div>

      {err && (
        <p className="mono" style={{ color: "var(--amber)", fontSize: 12.5, marginTop: 12 }}>
          {err}
        </p>
      )}
    </div>
  );
}
