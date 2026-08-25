# Visual Tutor

**Understanding has a dial.**

Ask about anything. You get an interactive simulation you can take apart — and a dial that
runs the same scene from *“like I’m 5”* to the real thing, telling you exactly what each
simpler version was leaving out.

## Why this exists

Every LLM will already explain something to you like you’re five. Several products
(ExplainIt, “Explain Like I’m 10”, and others) even put a complexity slider on it. All of
them output **text**, and all of them do the same thing: hand you a lossy analogy and walk
away. You nod, you close the tab, and the analogy quietly stays in your head as if it were
true.

Visual Tutor does two things none of them do:

**1. The dial drives a simulation, not a paragraph.**
One concept, one scene. At depth 5 a wave is a wiggling rope. At 14 the grid and `v = fλ`
appear. At 25 you get the dispersion relation and the regime where that equation stops being
useful. The scene *morphs* — it never blanks out and rebuilds. Watching the toy become the
physics is where the learning happens, because you see which parts were scaffolding and
which parts survive. Change the level in a chat window and you get a new wall of text with
no visual continuity at all.

**2. The Simplification Ledger — we come back for the lie.**
Every rung below the deepest one leans on a scaffold. We track which one, and when you climb
we name it: *“At depth 5 we said the wave is the rope moving along. Nothing travels down the
rope except the shape — each bit only bobs in place.”* This is grounded pedagogy
([lie-to-children](https://en.wikipedia.org/wiki/Lie-to-children), Stewart & Cohen with
Pratchett, 1999; and *learning progressions*), and it is structurally impossible for a
stateless chatbot, which has no memory of which crutch it gave you.

Both mechanics only work because depth is durable app state rather than a chat message.

## How generation works

Two phases, so the learner never watches a spinner.

**Phase A — the Depth Ladder** (`api/blueprint.js`, Groq, structured JSON, ~1s)
Produces the whole ladder at once: five rungs (5/10/14/18/25), each with its headline, its
prose, and the scaffolding it leans on. Also declares the controls and the prediction. The
host paints a **real stage** — actual title, actual prose, actual controls — from this alone.

**Phase B — the simulation** (`api/simulate.js`, Gemini, streamed)
Writes one depth-aware scene against that blueprint. Because Phase A already pinned the
pedagogy and the controls, this model only writes *mechanism* — the thing code models are
good at.

**The dial is free.** The simulation is generated already knowing every rung, so changing
depth is a `postMessage` into the frame, not a re-prompt. No network request, no tokens.

If Phase B fails, the existing hand-built widget library (`src/features/visualization/`)
still renders from the same blueprint, so it degrades rather than breaking.

## The host↔sim contract

The thing that stops generated output looking like AI slop is **taking chrome away from the
model by construction**, not asking it nicely.

A ~2.6KB runtime (`src/lib/explorable/runtime.js`) is injected inline into every generated
frame, exposing a `tutor` global:

| Direction | Message | Purpose |
|---|---|---|
| sim → host | `ready` / `declare` | booted; refine declared controls |
| sim → host | `event` | learner predicted / discovered something |
| sim → host | `ask` | the scene asks the tutor a question about itself |
| host → sim | `theme` | design tokens — the sim never picks a colour |
| host → sim | `setDepth` | **the dial** |
| host → sim | `setControl` / `reset` | values from host-rendered native controls |

So the **host** draws every slider and toggle, and the model supplies only the mechanism.
Simulations inherit the product's palette and typography and re-theme live on light/dark
switch. `event` is what turns mastery from a click counter into real signal.

## Security

Generated code is untrusted and treated that way.

- Frames run `sandbox="allow-scripts"` **without** `allow-same-origin` — an opaque origin
  with no access to app storage, cookies or DOM. (Pairing those two tokens is precisely what
  would let framed content escape.)
- CSP `default-src 'none'; connect-src 'none'` — the frame has no network at all.
  `img-src` is `data:` only (an earlier `https:` allowance was a data-exfiltration channel),
  and `form-action`/`base-uri` are `'none'`.
- Inbound messages are authenticated by **window identity**, not `event.origin` — which is
  the string `"null"` for every opaque-origin frame and therefore spoofable.

## Architecture

- **Frontend:** React 19 + Vite, Tailwind v4 (dark-first tokens in `src/styles/theme.css` —
  the `ink-*` ramp inverts between themes, so utility classes are theme-aware), React
  Router, ReactFlow, Framer Motion.
- **Backend:** Vercel serverless functions under `api/` proxy Groq and Gemini — **API keys
  never reach the browser.**
- **Validation:** all AI JSON is validated with `zod` (`src/lib/schemas/`). The blueprint is
  re-validated server-side in `api/simulate.js`; its length caps are the prompt-injection
  boundary, since the blueprint arrives from the client.
- **Models** are env-overridable aliases, not pins — this project has already been bitten by
  Groq deprecating `llama-4-scout` and by `@google/generative-ai` reaching EOL.

## Local development

Requires Node 20+.

```bash
npm install
npm run dev
```

`vite.config.js` mounts the `api/*.js` handlers as middleware (`dev/vite-api-shim.js`), so
`npm run dev` exercises the real request/response paths with no Vercel CLI.

### Without API keys

```bash
npm run dev:mock
```

`MOCK_AI=1` swaps in fixtures for every AI call, including a **real, working depth-aware
simulation** (`dev/mockSimulation.js`) that exercises the full runtime contract. The entire
flow works with zero keys.

Force the failure paths:

```bash
MOCK_FAIL_BLUEPRINT=1 npm run dev   # phase A schema-validation retry
MOCK_FAIL_SIM=1 npm run dev         # phase B failure -> widget fallback tier
```

Dev-only routes: **`/dev/stage`** (the full stage against fixtures — drag the dial, watch the
ledger, see runtime messages arrive from the sandbox) and **`/dev/widgets`** (the eight
fallback widgets).

## Configuration

Server-side only — no `VITE_` prefix, so these never reach the client:

```env
GROQ_API_KEY=your_groq_api_key
GEMINI_API_KEY=your_gemini_api_key

# Optional pins; all default to current aliases.
GROQ_BLUEPRINT_MODEL=openai/gpt-oss-120b
GROQ_CHAT_MODEL=openai/gpt-oss-120b
GEMINI_SIM_MODEL=gemini-flash-latest
```

Keys from [Groq Cloud](https://console.groq.com/keys) and
[Google AI Studio](https://aistudio.google.com/app/apikey).

## Project structure

```
api/
├── blueprint.js            # Phase A — the Depth Ladder
├── simulate.js             # Phase B — the simulation (streamed)
├── visualize.js            # Widget fallback tier
├── tutor.js                # Streamed chat
└── mindmap.js
src/
├── App.jsx                 # Stage-centric shell: ask bar, stage, tutor + map drawers
├── features/stage/         # Stage, DepthDial, ControlRail, LedgerDrawer, ExplorableFrame
├── features/visualization/ # The 8 hand-built widgets (fallback tier)
├── lib/explorable/         # protocol, runtime, host, document assembly, cache
├── lib/prompts/            # blueprint / simulation / chat system prompts
├── lib/schemas/            # zod contracts shared by client + api
└── styles/theme.css        # Dark-first design tokens
```

## Building

```bash
npm run build
```
