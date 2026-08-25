import { useEffect, useState } from 'react';
import Stage from '../features/stage/Stage.jsx';
import { BLUEPRINT_FIXTURE } from '../../dev/mockAi.js';
import { MOCK_SIMULATION_BODY } from '../../dev/mockSimulation.js';
import { buildExplorableDocument } from '../lib/explorable/document.js';

/*
  Dev-only route (see main.jsx, gated on import.meta.env.DEV) for QA-ing the full stage —
  dial, control rail, ledger, sandboxed frame — against fixture data with zero AI round
  trips. Also exercises the loading phases, which are otherwise hard to catch.
*/
const DOC = buildExplorableDocument(MOCK_SIMULATION_BODY, { title: BLUEPRINT_FIXTURE.concept });

const PHASES = ['ready', 'blueprint', 'simulating', 'fallback', 'error'];

export default function StageGallery() {
  const [status, setStatus] = useState('ready');
  const [log, setLog] = useState([]);
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function push(line) {
    setLog((l) => [`${new Date().toLocaleTimeString()}  ${line}`, ...l].slice(0, 12));
  }

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] p-8">
      <div className="mx-auto max-w-3xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-ink-950">
              Stage Gallery <span className="text-ink-400">(dev only)</span>
            </h1>
            <p className="mt-1 text-sm text-ink-500">
              Drag the depth dial. Climb a rung to trigger the ledger.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            className="rounded-md border border-line px-3 py-1.5 text-xs text-ink-600 hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            {theme === 'dark' ? 'Light' : 'Dark'} theme
          </button>
        </header>

        <div className="mb-5 flex flex-wrap gap-1.5">
          {PHASES.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setStatus(p)}
              className={`rounded-md px-2.5 py-1 font-mono text-xs transition-colors ${
                status === p
                  ? 'bg-[var(--accent)] text-accent-fg'
                  : 'border border-line text-ink-500 hover:text-ink-800'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <Stage
          status={status}
          blueprint={status === 'blueprint' ? null : BLUEPRINT_FIXTURE}
          doc={DOC}
          error={status === 'error' ? 'Mocked failure for QA.' : null}
          onEvent={(e) => push(`event: ${e.type} ${JSON.stringify(e.payload)}`)}
          onAsk={(q) => push(`ask: ${q}`)}
          onRepair={(m) => push(`repair requested: ${m}`)}
        />

        <section className="mt-6 rounded-xl border border-line bg-surface p-4">
          <h2 className="mb-2 font-mono text-[11px] uppercase tracking-wider text-ink-400">
            Runtime messages from the sandbox
          </h2>
          {log.length === 0 ? (
            <p className="text-xs text-ink-400">
              Nothing yet — answer the prediction inside the scene, or move a control.
            </p>
          ) : (
            <ul className="space-y-1">
              {log.map((l, i) => (
                <li key={i} className="font-mono text-[11px] text-ink-600">{l}</li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
