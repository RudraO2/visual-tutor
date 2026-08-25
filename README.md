# Visual Tutor

An AI study workspace: enter a topic and it generates a mind map, purpose-built interactive
visualizations for each concept, and an AI tutor ("Tanya") that knows what you're currently
looking at.

## How visualizations work

Rather than asking an LLM to freely write a whole HTML/CSS/JS page for every concept (slow,
visually inconsistent, and a real sandbox-escape risk to serve), the model instead picks from a
curated library of hand-built, polished interactive widgets and fills in structured, validated
parameters:

- `function_graph`, `number_line` — continuous math (built on [Mafs](https://mafs.dev))
- `process_flow`, `comparison_table`, `labeled_diagram`, `flash_concept_stack` — hand-rolled
- `data_chart` — a small hand-rolled SVG bar/line renderer
- `custom_html` — a hardened, sandboxed fallback used only when nothing else fits

See `src/lib/schemas/visualization.js` for the exact contract and
`src/features/visualization/` for the renderer/widget library. Many widgets embed a
"micro-check" (a genuine, checkable question) — answering one updates a per-node **mastery**
state (not-started / explored / checked), tracked locally per topic in `localStorage`
(`src/lib/mastery.js`) so a return visit can pick up where you left off.

## Architecture

- **Frontend:** React 19 + Vite, Tailwind CSS v4 (design tokens in `src/styles/theme.css`),
  React Router, ReactFlow (mind map), Framer Motion.
- **Backend:** Vercel serverless functions under `api/` proxy the Groq and Gemini calls —
  **API keys are never sent to the browser.** See `api/mindmap.js`, `api/visualize.js`,
  `api/tutor.js` (streamed chat).
- **Validation:** All AI JSON output is validated with `zod` (`src/lib/schemas/`); an invalid
  visualization gets one retry, then falls back to `custom_html`.

## Local development

Requires Node 20+.

```bash
npm install
npm run dev
```

`vite.config.js` includes a small dev-only plugin (`dev/vite-api-shim.js`) that mounts the
`api/*.js` handlers as middleware, so `npm run dev` alone exercises the real request/response
code paths — no Vercel CLI or login required for day-to-day iteration.

### Developing without API keys

```bash
npm run dev:mock
```

Runs the dev server with `MOCK_AI=1`, which swaps in canned fixtures for every AI call
(`dev/mockAi.js`) — the full flow (mind map → node click → all 8 widgets → micro-checks →
mastery → "explain differently" → chat) works end-to-end with zero real API keys.

There's also a dev-only widget gallery at **`/dev/widgets`** that renders all 8 widgets against
fixture data directly, for fast visual QA without any AI round trip.

## Configuration

Server-side environment variables (no `VITE_` prefix — these must never be exposed to the
client):

```env
GROQ_API_KEY=your_groq_api_key
GEMINI_API_KEY=your_gemini_api_key
```

Get keys from [Groq Cloud](https://console.groq.com/keys) and
[Google AI Studio](https://aistudio.google.com/app/apikey). Set them in Vercel's project
settings for deployment, or in `.env.local` for `npx vercel dev`.

## Project structure

```
.
├── api/                        # Vercel serverless functions (Groq/Gemini proxy)
│   └── _lib/                   # Lazily-constructed API clients + error helpers
├── dev/                        # Dev-only tooling: API shim + mock AI fixtures
├── src/
│   ├── App.jsx                 # Main workspace: mind map + chat + visualization
│   ├── LandingPage.jsx
│   ├── MindMapViewer.jsx       # ReactFlow wrapper with mastery badges
│   ├── Chatbot.jsx             # Streamed chat, markdown + KaTeX rendering
│   ├── dev/WidgetGallery.jsx   # Dev-only route: /dev/widgets
│   ├── features/visualization/ # Widget registry, renderer, actions, widgets/
│   ├── hooks/                  # useMindMap, useVisualization, useMastery
│   ├── lib/
│   │   ├── schemas/            # zod schemas (shared by client + api/)
│   │   ├── prompts/            # System prompt builders (shared by client + api/)
│   │   └── mastery.js          # localStorage-backed mastery tracking
│   └── styles/theme.css        # Tailwind v4 design tokens
├── index.html
├── vite.config.js
└── vercel.json
```

## Building for production

```bash
npm run build
```
