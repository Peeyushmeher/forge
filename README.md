# Forge ⚒️

**Type one line → a ~120-agent Gemma 4 swarm on Cerebras builds a real, live, multi-page website + brand kit + 48-post social wall in seconds — and a Gemma vision critic screenshots and fixes its own designs.**

> 🔴 **Live:** https://forge-production-db65.up.railway.app
> Built for the **Cerebras × Gemma 4** hackathon. Targets all three tracks.

Lovable / v0 / Bolt give you a webpage in a few minutes. Forge throws a whole **swarm** of Gemma 4 31B agents at the problem on Cerebras — so it's **seconds, not minutes**, and it ships a whole brand, not just a page. In a real run: **88 agents → a deployed company in ~7 seconds @ 7,600 tokens/sec.**

## How it works

A wave-based agent swarm (`lib/swarm/`), every agent a strict-JSON `gemma-4-31b` call on Cerebras:

- **W0 Strategist** → name, tagline, positioning, audience, voice, page plan
- **W1 Design Directors ×6** (parallel) → six distinct `DesignSpec` candidates
- **W2 Tournament Judge** (vision) → screenshots each candidate's hero + features, scores them, picks a winner
- **W3 Block Writers** (~24, parallel) → fill content + pick a layout variant for every block of every page
- **W4 Render** (headless Chromium / Playwright) + **W5 Vision Critic** (≤2 passes) → screenshots each section, scores contrast/hierarchy/legibility, emits JSON patches, re-renders
- **Side-quests** (parallel) → brand kit + 48 social posts

Sites are **structured JSON, not raw code** — agents emit typed block data (10 block types × 3 layout variants) and a React component kit renders it with a design-token system. Fast, reliable, parallelizable, themeable. Agents never write CSS.

## Stack

- **Next.js 16** (App Router, TypeScript) — swarm orchestrator + Playwright run **in-process** (long-lived Node), SSE for the live build feed
- **Cerebras** Gemma 4 31B via an OpenAI-compatible client with a **multi-key round-robin pool + per-key rate limiter** (`lib/gemma/client.ts`)
- **Supabase** (Postgres + auth) for persistence, **Pexels** for real stock imagery
- **Railway** for the production deploy (Dockerfile on the Microsoft Playwright base image so headless Chromium works server-side)

## Surfaces

`/` landing · `/dashboard` · `/build/[id]` live swarm theater · `/s/[id]` the generated live site (multi-page) · `/compare/[id]` Cerebras-vs-GPU speed panel · `/login`

## Run it locally

```bash
npm install
# create .env.local and fill in the values below
npm run dev   # http://localhost:3000
```

### Environment variables (`.env.local`)

| Var | What |
|---|---|
| `CEREBRAS_API_KEYS` | One or more Cerebras keys, comma-separated (more keys = more throughput) |
| `CEREBRAS_MODEL` | `gemma-4-31b` |
| `CEREBRAS_RPM` / `CEREBRAS_TPM` | Per-key rate-limit headroom (e.g. `95` / `95000`) |
| `VISION_PROVIDER` | `cerebras` (Gemma vision) or `gemini` |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | Used **only** for the side-by-side speed-baseline panel — never product logic |
| `PEXELS_API_KEY` | Stock imagery |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase client |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side persistence (keep secret) |

The app falls back to an in-memory store when Supabase isn't configured, so the full build loop works locally with no external setup.

## Deploy

A `Dockerfile` is included (Microsoft Playwright base → chromium + system deps preinstalled). On Railway: connect the repo or `railway up`, set the env vars above, generate a domain. The build binds `0.0.0.0:$PORT`.

---

Cerebras × Gemma 4. Gemma 4 31B is the only model powering product logic; Gemini is used solely for the speed-comparison baseline.
