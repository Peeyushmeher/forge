# Forge — Build Spec (source of truth)

> Autonomous brand & website factory. Type one line → a ~150-agent Gemma 4 31B swarm builds a
> live multi-page site + brand kit + 48-post social wall in ~90s, with a Gemma **vision critic**
> that screenshots and fixes its own work. Cerebras × Gemma 4 24h hackathon. Targets all 3 tracks.

**Status:** scaffolding. Access window: Sun Jun 28 10:30 AM PT → Mon Jun 29 10:00 AM PT.

---

## 0. Hard constraints (from official doc — do not violate)
- **Product brain MUST be `gemma-4-31b` on Cerebras** (central component rule). No other model powers product logic.
- Gemini allowed **only** for the side-by-side speed-baseline panel.
- Limits: **100 RPM / 100K TPM per participant.** Context: 65K MSL / 32K MCL.
- Image input: **base64 data URIs only** (no hosted URLs). text+image in, **text out** (cannot generate images).
- OpenAI-compatible Chat Completions. Strict structured outputs + tool calling supported.
- `reasoning_effort`: none (generators, max speed) / low (critics/judges). Off by default.
- Every response has `usage` + `time_info` → powers the live tokens/sec + agent counter.

## 1. Stack & topology
- **Single Next.js 15 app (App Router, TypeScript).** Swarm orchestrator + Playwright run **in-process** (long-lived Node), NOT serverless. SSE for the live build feed.
- **Supabase** = auth (email magic-link) + Postgres (+ RLS). 
- **Deploy: Railway** (the production URL = Track 3 proof). **Demo runs LOCAL** (zero cold-start, instant screenshots).
- **Pexels API** for real stock imagery (keyword → photo per block).
- Live project URLs = real routes `/s/[projectId]` rendered from DB JSON.

## 2. Cerebras client (shared — everyone imports this)
`lib/gemma/client.ts`:
- **Multi-key pool**: `CEREBRAS_API_KEYS` = comma-separated. Round-robin + per-key token bucket (95 RPM, 95K TPM headroom under the 100 ceiling). Scales to N keys automatically.
- `gemma(messages, {schema?, reasoning_effort?, maxTokens?})` → returns `{data, usage, timeInfo, keyId}`. Emits an event to the run bus on every call (start/end, tokens, latency) for the live feed.
- `gemmaVision(prompt, pngBuffer, {schema?})` → base64-encodes, sends image_url data URI.
- Strict JSON via `response_format: {type:'json_schema', json_schema:{name, strict:true, schema}}`.
- Retry w/ backoff on 429; failover to next key in pool.
- **Dev fallback model** swap: env `CEREBRAS_MODEL` (use `zai-glm-4.7` text + Gemini vision before 10:30, `gemma-4-31b` after). One env flip.

## 3. The block model (the contract)
`lib/blocks/schema.ts` — every site is `SiteDoc`:
```
SiteDoc { project, design: DesignSpec, pages: Page[] }
Page { id, name, path, blocks: Block[] }
Block { id, type: BlockType, variant: number, content: <type-specific>, image?: ImageRef }
DesignSpec { palette:{bg,surface,text,muted,primary,accent}, fontHeading, fontBody,
             radius:'sharp'|'soft'|'round', density:'tight'|'normal'|'airy', mood:string }
ImageRef { query, url, alt }  // url filled by Pexels fetch
```
**BlockType (10):** `nav hero logos features showcase testimonials pricing faq cta footer`.
Each type has **3 layout variants** (0,1,2). Agents pick `variant` + fill `content` — they NEVER write CSS.
Each block type has a strict JSON schema for its `content` (in `lib/blocks/schemas/<type>.ts`).

## 4. Component kit (the biggest frontend chunk — parallelizable)
`components/blocks/<Type>/<Type>.tsx` renders `Block` consuming `DesignSpec` tokens via CSS variables.
- 3 variants each, switched by `block.variant`.
- Tokens → CSS custom props on a wrapper (`--bg --primary --radius` etc). Google Fonts loaded by name.
- `<SiteRenderer doc={SiteDoc} page={id} />` maps blocks → components. Must render identically server & client (Playwright screenshots the real route).

## 5. Agent swarm (orchestrator: `lib/swarm/`)
Pipeline waves (🔥 = fan-out). Each agent = a prompt module in `lib/swarm/agents/`.
- **W0 Strategist** (1): brief → `{name, tagline, positioning, audience, voice, valueProps[], pagePlan[]}`.
- **W1 Design Director 🔥** (6): 6 distinct `DesignSpec` candidates. **+ Content Architect** (1): blocks per page.
- **W2 Tournament judge** (6 vision): render each candidate's hero+features strip → vision-score → pick winner.
- **W3 Block Writers 🔥** (~24): fill content + variant for every block of winning spec (all pages).
- **W4 Render** (local): SiteDoc → Playwright → per-section PNGs.
- **W5 Vision Critic 🔥** (~24 → ~24): score contrast/hierarchy/legibility/img-relevance, emit JSON patches; apply; re-render; **2nd pass** on changed sections. Hard cap 2 passes.
- **Side-quests (fire at W0, parallel) 🔥:** Brand kit (~10: logo/monogram SVG spec, color guide, type scale, voice, taglines, ad copy) + **Social wall 48** (caption + hashtags + image query, 1 call each).
- Total ≈ **140–160 calls/build.** Solo ≈ 2–3 min, 2 keys ≈ ~90s. Orchestrator maxes pool concurrency under the token bucket; non-blocking fan-out (social, brand) fills idle RPM.
- **Run bus**: every agent event streamed over SSE → UI live feed (agent name, status, tokens, ms).

## 6. Data model (Supabase)
- `profiles(id→auth.users)` · `projects(id, owner, brief, name, status, site_doc jsonb, created_at)`
- `runs(id, project_id, status, total_calls, total_tokens, started_at, ended_at)`
- `run_events(id, run_id, agent, phase, status, tokens, ms, ts)` (also drives replay)
- `assets(id, project_id, kind, data jsonb)` (logo/brand/social)
- RLS: owner-only. Public read for published site routes via a `published` flag + service read.

## 7. App surfaces
- `/` marketing landing (also self-built by Forge — meta flex).
- `/login` Supabase magic-link.
- `/dashboard` project list + "New build" prompt box.
- `/build/[projectId]` **the live swarm theater** — SSE feed, agent grid lighting up, tokens/sec + agent counter, tournament gallery, critic before/after, then reveal of live site.
- `/s/[projectId]` the generated live site (multi-page).
- `/compare/[projectId]` the Cerebras-vs-GPU speed panel (Gemini baseline) for the demo.

## 8. Build waves (how WE build it — parallel agents)
**Phase A (sequential, foundation — must finish before fan-out):**
1. Scaffold Next 15 + TS + Tailwind, env, Supabase client, base layout.
2. Lock shared contracts: `lib/blocks/schema.ts`, all block content schemas, `DesignSpec`, `lib/gemma/client.ts` (multi-key pool), run-bus/SSE types.
**Phase B (MASSIVE fan-out — independent, one agent each):**
- B1 component kit: 10 block types × 3 variants (split across several agents) + SiteRenderer + token system.
- B2 swarm agents + prompts (strategist, design director, content architect, block writers, tournament judge, vision critic, brand kit, social).
- B3 orchestrator + run bus + SSE endpoint + token-bucket scheduler.
- B4 Supabase schema + migrations + RLS + auth pages.
- B5 dashboard + build-theater UI (live feed, counters, galleries).
- B6 Pexels integration + image fetch/caching.
- B7 compare/speed-panel (Gemini baseline + timing overlay).
**Phase C (integration):** wire end-to-end, seed a demo brief, tune, Railway deploy, 60s demo capture.

## 9. Demo (≤60s) shot list
Split-screen type "artisanal hot-sauce brand for Gen-Z" → left Forge swarm lights up 150 agents, counter spinning, whole company materializes ~90s (cut/timelapsed to fit 60s); right GPU baseline crawls. Hard-cut: vision critic roasts its own hero + fixes it live. End on clickable live Railway URL + final tokens/sec + agent count. Tag @Cerebras @googlegemma for Track 2.

## 10. Dev model swap (pre-10:30 vs after)
Before Gemma access stabilizes: `CEREBRAS_MODEL=zai-glm-4.7` (text) + `VISION_PROVIDER=gemini`. After: `gemma-4-31b` + Cerebras vision. **Verified working 2026-06-28:** gemma-4-31b text (4.8ms), strict JSON, and base64 vision all live.
