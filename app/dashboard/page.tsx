import Link from "next/link";
import PromptBox from "@/components/theater/PromptBox";

export const dynamic = "force-dynamic";

type ProjectRow = {
  id: string;
  name?: string | null;
  brief?: string | null;
  status?: string | null;
  created_at?: string | null;
};

// Cookie-bound (RLS-scoped) read of the signed-in user's projects. Wrapped so
// the dashboard still renders an empty state if Supabase env isn't configured.
async function loadProjects(): Promise<ProjectRow[]> {
  try {
    const { createServerSupabaseClient } = await import("@/lib/supabase/server");
    const sb = await createServerSupabaseClient();
    const { data } = await sb
      .from("projects")
      .select("id,name,brief,status,created_at")
      .order("created_at", { ascending: false });
    return (data as ProjectRow[] | null) ?? [];
  } catch {
    return [];
  }
}

function statusColor(s?: string | null) {
  if (s === "ready" || s === "done" || s === "complete") return "var(--green)";
  if (s === "building" || s === "running") return "var(--amber)";
  if (s === "error" || s === "failed") return "var(--pink)";
  return "var(--muted)";
}

export default async function Dashboard() {
  const projects = await loadProjects();

  return (
    <div className="forge-bg">
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "20px 28px",
          maxWidth: 1100,
          margin: "0 auto",
        }}
      >
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: 11, fontWeight: 700, fontSize: 18, textDecoration: "none" }}>
          <span
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              display: "grid",
              placeItems: "center",
              background: "linear-gradient(135deg, var(--primary), var(--accent))",
            }}
          >
            ⚒
          </span>
          Forge
        </Link>
        <span className="mono" style={{ color: "var(--faint)", fontSize: 13 }}>/dashboard</span>
      </header>

      <main style={{ maxWidth: 1100, margin: "0 auto", padding: "30px 28px 100px" }}>
        <section style={{ marginBottom: 44 }}>
          <h1 style={{ fontSize: "clamp(28px,4vw,40px)", fontWeight: 800, letterSpacing: "-.03em", margin: "0 0 6px" }}>
            New build
          </h1>
          <p style={{ color: "var(--muted)", margin: "0 0 26px", fontSize: 16 }}>
            One line in. A whole company out.
          </p>
          <PromptBox size="md" />
        </section>

        <section>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 16 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Your projects</h2>
            <span className="mono" style={{ color: "var(--faint)", fontSize: 13 }}>{projects.length} total</span>
          </div>

          {projects.length === 0 ? (
            <div
              className="card"
              style={{
                padding: "48px 28px",
                textAlign: "center",
                color: "var(--muted)",
                borderStyle: "dashed",
              }}
            >
              <div style={{ fontSize: 34, marginBottom: 10 }}>🜂</div>
              <p style={{ fontSize: 16, fontWeight: 600, color: "var(--text)", margin: "0 0 6px" }}>No forges yet</p>
              <p style={{ margin: 0, fontSize: 14 }}>Type a one-line brief above and watch the swarm build your first company.</p>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px,1fr))", gap: 14 }}>
              {projects.map((p) => (
                <Link
                  key={p.id}
                  href={`/s/${p.id}`}
                  className="card"
                  style={{ padding: 20, textDecoration: "none", display: "block" }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 99, background: statusColor(p.status) }} />
                    <span className="mono" style={{ fontSize: 12, color: statusColor(p.status), textTransform: "uppercase" }}>
                      {p.status ?? "draft"}
                    </span>
                  </div>
                  <h3 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 6px" }}>{p.name || "Untitled"}</h3>
                  <p style={{ color: "var(--muted)", fontSize: 14, margin: 0, lineHeight: 1.5, minHeight: 42 }}>
                    {p.brief || "—"}
                  </p>
                  <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                    <span className="btn btn-ghost" style={{ padding: "8px 13px", fontSize: 13 }}>
                      View site →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
