# Visual Tutor

An AI-powered study tool: describe any topic, get a hierarchical knowledge map, click into any concept for an interactive worked-example visualization, chat with a tutor that checks your reasoning (including photos of your own work), and review what you've learned with spaced-repetition practice questions that persist across sessions.

## Features

- **Knowledge map** — Groq generates a hierarchical breakdown of a topic (root concept → branches → sub-concepts); the client lays it out with `dagre` and validates the structure before rendering, so a malformed response fails loudly instead of rendering a broken graph.
- **Interactive visualizations** — clicking a node asks Gemini for a self-contained interactive widget structured around a worked example followed by guided practice with feedback, scaffolded to the learner's stated level. Runs in a sandboxed iframe with no access to the parent page.
- **AI tutor ("Tanya")** — a Groq-backed, vision-capable chat tutor that periodically asks the learner to explain concepts back (self-explanation checkpoints) and can diagnose a photographed attempt at a problem rather than just captioning it.
- **Retrieval practice** — on-demand quiz generation per concept, scheduled with a client-side SM-2 spaced-repetition algorithm (localStorage-backed) and a cross-session "due for review" queue.

No backend: everything runs client-side against the Groq and Gemini APIs directly from the browser, and study progress lives in the browser's `localStorage`.

## Configuration

Requires API keys for Groq and Google Gemini.

1. Get keys from [Groq Cloud](https://console.groq.com/keys) and [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Create a `.env` file in the project root:
   ```env
   VITE_GROQ_API_KEY=your_groq_api_key
   VITE_GEMINI_API_KEY=your_gemini_api_key
   ```
   Features tied to a missing key are disabled with a visible notice rather than failing silently.

**Note on client-side keys:** because this is a static app with no backend, both API keys ship to the browser. Restrict the Gemini key by HTTP referrer in Google Cloud Console; Groq currently has no equivalent restriction, so set a spend cap/usage alert on the Groq dashboard instead.

## Running locally

```bash
npm install
npm run dev
```

Build for production with `npm run build`; preview the build with `npm run preview`.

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
