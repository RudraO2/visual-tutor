# Visual Tutor

An AI-powered study tool: describe any topic, get a hierarchical knowledge map, click into any concept for an interactive worked-example visualization, chat with a tutor that checks your reasoning (including photos of your own work), and review what you've learned with spaced-repetition practice questions that persist across sessions.

## Features

- **Knowledge map** — Groq generates a hierarchical breakdown of a topic (root concept → branches → sub-concepts); the client lays it out with `dagre` and validates the structure before rendering, so a malformed response fails loudly instead of rendering a broken graph.
- **Interactive visualizations** — clicking a node asks Gemini for a self-contained interactive widget structured around a worked example followed by guided practice with feedback, scaffolded to the learner's stated level. Runs in a sandboxed iframe with no access to the parent page.
- **AI tutor ("Tanya")** — a Groq-backed, vision-capable chat tutor that periodically asks the learner to explain concepts back (self-explanation checkpoints) and can diagnose a photographed attempt at a problem rather than just captioning it.
- **Retrieval practice** — on-demand quiz generation per concept, scheduled with a client-side SM-2 spaced-repetition algorithm (localStorage-backed) and a cross-session "due for review" queue.

The React app is a static SPA; Groq and Gemini calls go through two small Vercel serverless functions (`/api/groq`, `/api/gemini`) that hold the API keys server-side, so no key ever reaches the browser. Study progress lives in the browser's `localStorage`.

## Configuration

Requires API keys for Groq and Google Gemini.

1. Get keys from [Groq Cloud](https://console.groq.com/keys) and [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Copy `.env.example` to `.env` and fill in:
   ```env
   GROQ_API_KEY=your_groq_api_key
   GEMINI_API_KEY=your_gemini_api_key
   ```
   No `VITE_` prefix — these must stay server-only, or Vite will bundle them into client JS. In production (Vercel), set these as project environment variables instead of a committed `.env` file.

   Features tied to a missing key are disabled with a visible notice (checked via `/api/status`, which reports presence only, never the key values).

## Running locally

This app needs the `/api` functions running alongside Vite, so use the Vercel CLI rather than `vite` directly:

```bash
npm install -g vercel   # once
npm install
vercel dev
```

`npm run dev` alone will start the SPA but the Groq/Gemini proxy routes won't be served, so mind maps, visualizations, chat, and quizzes will fail.

Build for production with `npm run build`; deploy with `vercel --prod` (or push to a Vercel-connected GitHub repo).

## Project structure

```
src/
  App.jsx              Main app shell and state
  LandingPage.jsx       Landing route
  MindMapViewer.jsx     reactflow rendering of the knowledge map
  VisualizationViewer.jsx  Sandboxed iframe for generated visualizations
  Chatbot.jsx           Tutor chat UI (markdown + KaTeX rendering)
  NodeQuiz.jsx           Per-concept quiz generation + review UI
  QuizPanel.jsx          Shared question/reveal/rate component
  ReviewQueue.jsx        Cross-topic spaced-repetition due queue
  prompts.js             All LLM prompts, centralized
  graphLayout.js          dagre layout + mind-map JSON validation
  srs.js                  SM-2 scheduler + localStorage persistence
  ErrorBoundary.jsx       Top-level and per-panel error recovery
```

## Technologies

React 19, Vite, React Router, `reactflow`, `dagre`, `groq-sdk`, `@google/generative-ai`, `marked` + `katex` (bundled) + `DOMPurify` for the chat markdown pipeline, Framer Motion for the landing page.
