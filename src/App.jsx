import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Monitor,
  Moon,
  Sun,
  Network,
  MessageSquareText,
  X,
} from 'lucide-react';
import Stage from './features/stage/Stage.jsx';
import MindMapViewer from './MindMapViewer';
import Chatbot from './Chatbot';
import { useExplorable } from './hooks/useExplorable';
import { useMindMap } from './hooks/useMindMap';
import { useMastery } from './hooks/useMastery';
import { useTheme } from './hooks/useTheme';
import { DEPTH_LABELS } from './lib/schemas/blueprint.js';

const EXAMPLES = [
  'Why is the sky blue?',
  'How does a transformer model work?',
  'Eigenvectors',
  'Why do we have seasons?',
];

export default function App() {
  const [query, setQuery] = useState('');
  const [concept, setConcept] = useState('');
  const [depth, setDepth] = useState(5);
  const [tutorOpen, setTutorOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [chatSeed, setChatSeed] = useState(null);

  const explorable = useExplorable();
  const mindMap = useMindMap();
  const theme = useTheme();
  const depthLabel = DEPTH_LABELS[depth] || `Depth ${depth}`;
  const mastery = useMastery(concept, depthLabel);
  const inputRef = useRef(null);

  const hasStage = explorable.status !== 'idle';

  const explore = useCallback(
    async (rawConcept) => {
      const next = (rawConcept || '').trim();
      if (!next) return;
      setConcept(next);
      setMapOpen(false);
      setChatSeed(null);
      await explorable.generate(next);
    },
    [explorable],
  );

  // Cmd/Ctrl-K focuses the ask bar from anywhere.
  useEffect(() => {
    function onKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /*
    Learning signal from inside the sandbox. This is the payoff of the runtime contract:
    mastery stops being a click counter and starts recording what the learner actually
    predicted and discovered, at what depth.
  */
  const handleSimEvent = useCallback(
    (evt) => {
      if (!evt || !concept) return;
      const nodeId = `${concept}@${depth}`;
      if (evt.type === 'predicted') mastery.recordCheck(nodeId, Boolean(evt.payload?.correct));
      else if (evt.type === 'discovered') mastery.recordExplored(nodeId, 'explorable');
    },
    [concept, depth, mastery],
  );

  // The simulation can ask the tutor a question about itself.
  const handleSimAsk = useCallback(
    (question) => {
      const rung = explorable.blueprint?.rungs?.find((r) => r.depth === depth);
      setChatSeed({
        widgetType: 'interactive simulation',
        title: explorable.blueprint?.concept || concept,
        summary: rung?.gist || '',
        nodeLabel: question || rung?.headline || concept,
        key: Date.now(),
      });
      setTutorOpen(true);
    },
    [explorable.blueprint, depth, concept],
  );

  const openMap = useCallback(async () => {
    setMapOpen(true);
    if (!mindMap.nodes?.length && concept) {
      await mindMap.generate({ topic: concept, level: depthLabel, isPlayful: false });
    }
  }, [mindMap, concept, depthLabel]);

  return (
    <div className="min-h-screen bg-[var(--color-canvas)]">
      <header className="sticky top-0 z-20 border-b border-line bg-[var(--color-canvas)]/85 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => {
              explorable.reset();
              setConcept('');
              setQuery('');
            }}
            className="flex items-center gap-2 text-left"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent)] text-accent-fg">
              <Bot size={16} />
            </span>
            <span className="text-sm font-semibold tracking-tight text-ink-950">Visual Tutor</span>
          </button>

          <div className="ml-auto flex items-center gap-1">
            {hasStage && (
              <>
                <IconButton onClick={openMap} label="Concept map">
                  <Network size={16} />
                </IconButton>
                <IconButton onClick={() => setTutorOpen(true)} label="Ask Tanya">
                  <MessageSquareText size={16} />
                </IconButton>
              </>
            )}
            <IconButton onClick={theme.cycle} label={`Theme: ${theme.mode}`}>
              {theme.mode === 'dark' ? <Moon size={16} /> : theme.mode === 'light' ? <Sun size={16} /> : <Monitor size={16} />}
            </IconButton>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-24 sm:px-6">
        {!hasStage ? (
          <section className="flex min-h-[70vh] flex-col justify-center">
            <h1 className="text-balance text-4xl font-semibold tracking-tight text-ink-950 sm:text-5xl">
              Understanding has a dial.
            </h1>
            <p className="mt-4 max-w-[52ch] text-pretty text-lg leading-relaxed text-ink-500">
              Ask about anything. You get a simulation you can take apart — and a dial that
              runs it from “like I’m 5” to the real thing, telling you exactly what each
              simpler version was leaving out.
            </p>
            <AskBar
              inputRef={inputRef}
              value={query}
              onChange={setQuery}
              onSubmit={() => explore(query)}
              className="mt-10"
            />
            <div className="mt-5 flex flex-wrap gap-2">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => {
                    setQuery(ex);
                    explore(ex);
                  }}
                  className="rounded-full border border-line px-3 py-1.5 text-sm text-ink-500 transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  {ex}
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section className="pt-6">
            <AskBar
              inputRef={inputRef}
              value={query}
              onChange={setQuery}
              onSubmit={() => explore(query)}
              className="mb-6"
              compact
            />
            <Stage
              status={explorable.status}
              blueprint={explorable.blueprint}
              doc={explorable.doc}
              error={explorable.error}
              onEvent={handleSimEvent}
              onAsk={handleSimAsk}
              onRepair={explorable.repair}
              onDepthChange={setDepth}
              onExplore={explore}
            />
          </section>
        )}
      </main>

      {/* Concept map — a navigation surface into other explorables, not a required first step. */}
      <Drawer open={mapOpen} onClose={() => setMapOpen(false)} title="Concept map" wide>
        <p className="mb-3 text-sm text-ink-500">
          Related ideas around <span className="text-ink-800">{concept}</span>. Pick one to
          open it on the stage.
        </p>
        <div className="h-[420px]">
          <MindMapViewer
            key={concept}
            nodes={mindMap.nodes}
            edges={mindMap.edges}
            isLoading={mindMap.isLoading}
            onNodeClick={(_id, label) => {
              setMapOpen(false);
              setQuery(label);
              explore(label);
            }}
            masteryByNodeId={mastery.masteryByNodeId}
          />
        </div>
      </Drawer>

      <Drawer open={tutorOpen} onClose={() => setTutorOpen(false)} title="Tanya">
        <div className="h-[70vh]">
          <Chatbot
            key={concept}
            isChatActive={Boolean(concept)}
            topic={concept}
            level={depthLabel}
            isPlayful={false}
            displayTopic={concept || 'this topic'}
            isDisabled={false}
            seedContext={chatSeed}
          />
        </div>
      </Drawer>
    </div>
  );
}

function AskBar({ value, onChange, onSubmit, className = '', compact = false, inputRef }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className={`flex items-center gap-2 rounded-xl border border-line bg-surface px-3 shadow-[var(--shadow-panel)] focus-within:border-[var(--accent)] ${
        compact ? 'py-1.5' : 'py-2'
      } ${className}`}
    >
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Explain anything…"
        aria-label="What do you want to understand?"
        className={`min-w-0 flex-1 bg-transparent px-1 text-ink-950 placeholder:text-ink-400 focus:outline-none ${
          compact ? 'py-1.5 text-sm' : 'py-2.5 text-base'
        }`}
      />
      <kbd className="hidden rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-ink-400 sm:block">
        ⌘K
      </kbd>
      <button
        type="submit"
        disabled={!value.trim()}
        aria-label="Explore"
        className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-accent-fg transition-opacity hover:opacity-90 disabled:opacity-30"
      >
        <ArrowRight size={16} />
      </button>
    </form>
  );
}

function IconButton({ onClick, label, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-950"
    >
      {children}
    </button>
  );
}

function Drawer({ open, onClose, title, children, wide = false }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-30 flex justify-end">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative flex h-full w-full flex-col border-l border-line bg-surface shadow-2xl ${
          wide ? 'sm:w-[36rem]' : 'sm:w-[28rem]'
        }`}
      >
        <header className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-medium text-ink-950">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-950"
          >
            <X size={15} />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-auto p-5">{children}</div>
      </aside>
    </div>
  );
}
