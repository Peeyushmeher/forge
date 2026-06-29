import Link from "next/link";
import PromptBox from "@/components/theater/PromptBox";

const PHASES = [
  { name: "Strategy", c: "var(--primary)" },
  { name: "Design", c: "var(--primary-2)" },
  { name: "Tournament", c: "var(--amber)" },
  { name: "Writing", c: "var(--accent)" },
  { name: "Critic", c: "var(--pink)" },
  { name: "Brand", c: "var(--cyan)" },
  { name: "Social", c: "var(--green)" },
];

const STEPS = [
  { n: "01", t: "150-agent swarm", d: "A Gemma 4 31B swarm on Cerebras fans out across strategy, design, copy and brand — hundreds of calls in parallel." },
  { n: "02", t: "Self-critiquing", d: "A vision critic screenshots its own work, roasts the contrast & hierarchy, and patches it live. Twice." },
  { n: "03", t: "A real company", d: "Live multi-page site, brand kit, logo and a 48-post social wall — at a clickable URL in ~90 seconds." },
];

export default function Home() {
  return (
    <div className="forge-bg">
      {/* nav */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "22px 28px",
          maxWidth: 1180,
          margin: "0 auto",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 11, fontWeight: 700, fontSize: 19, letterSpacing: "-.02em" }}>
          <span
            style={{
              width: 30,
              height: 30,
              borderRadius: 9,
              display: "grid",
              placeItems: "center",
              background: "linear-gradient(135deg, var(--primary), var(--accent))",
              boxShadow: "0 6px 22px -6px var(--primary)",
            }}
          >
            ⚒
          </span>
          Forge
        </div>
        <nav style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Link href="/dashboard" className="btn btn-ghost" style={{ padding: "10px 16px", fontSize: 14 }}>
            Dashboard
          </Link>
        </nav>
      </header>

      {/* hero */}
      <main style={{ maxWidth: 1180, margin: "0 auto", padding: "40px 28px 120px" }}>
        <section style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", paddingTop: 40 }}>
          <span className="eyebrow reveal" style={{ marginBottom: 22 }}>
            <span style={{ width: 7, height: 7, borderRadius: 99, background: "var(--accent)", animation: "blink 1.4s infinite" }} />
            Gemma 4 31B × Cerebras
          </span>
          <h1
            className="reveal"
            style={{ fontSize: "clamp(40px, 7vw, 78px)", lineHeight: 1.02, fontWeight: 800, letterSpacing: "-.035em", margin: 0, maxWidth: 900 }}
          >
            Type one line.
            <br />
            <span className="gradient-text">Get a company in 90 seconds.</span>
          </h1>
          <p
            className="reveal"
            style={{ color: "var(--muted)", fontSize: "clamp(16px,2.2vw,21px)", maxWidth: 620, margin: "26px 0 40px", lineHeight: 1.55 }}
          >
            Forge is an autonomous brand & website factory. One sentence of intent becomes a live multi-page
            site, brand kit and 48-post social wall — built in front of you by a swarm of ~150 agents.
          </p>

          <div className="reveal" style={{ display: "flex", justifyContent: "center", width: "100%" }}>
            <PromptBox size="lg" autoFocus />
          </div>

          {/* phase legend */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 18, justifyContent: "center", marginTop: 54 }}>
            {PHASES.map((p) => (
              <div key={p.name} style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--muted)", fontSize: 13 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: p.c, boxShadow: `0 0 10px ${p.c}` }} />
                {p.name}
              </div>
            ))}
          </div>
        </section>

        {/* steps */}
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 18, marginTop: 110 }}>
          {STEPS.map((s) => (
            <div key={s.n} className="card" style={{ padding: 26 }}>
              <div className="mono gradient-text" style={{ fontSize: 28, fontWeight: 800 }}>
                {s.n}
              </div>
              <h3 style={{ fontSize: 20, margin: "14px 0 8px", fontWeight: 700 }}>{s.t}</h3>
              <p style={{ color: "var(--muted)", fontSize: 15, lineHeight: 1.55, margin: 0 }}>{s.d}</p>
            </div>
          ))}
        </section>

        {/* meta flex */}
        <section
          className="card"
          style={{
            marginTop: 28,
            padding: "26px 28px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            background: "linear-gradient(120deg, rgba(109,94,252,.12), rgba(25,227,204,.07))",
          }}
        >
          <div>
            <div className="eyebrow" style={{ color: "var(--primary-2)" }}>Meta flex</div>
            <p style={{ fontSize: 18, fontWeight: 600, margin: "10px 0 0", maxWidth: 640 }}>
              This landing page was <span className="gradient-text">built by Forge itself.</span> So was its brand. We
              eat our own swarm.
            </p>
          </div>
          <Link href="/dashboard" className="btn btn-primary">
            Open the factory →
          </Link>
        </section>
      </main>

      <footer style={{ borderTop: "1px solid var(--border)", padding: "24px 28px", textAlign: "center", color: "var(--faint)", fontSize: 13 }}>
        Forge · built live by a Gemma swarm on Cerebras · @Cerebras @googlegemma
      </footer>
    </div>
  );
}
