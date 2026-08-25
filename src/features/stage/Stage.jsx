import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Sparkles } from 'lucide-react';
import ExplorableFrame from './ExplorableFrame.jsx';
import ControlRail from './ControlRail.jsx';
import DepthDial from './DepthDial.jsx';
import LedgerDrawer from './LedgerDrawer.jsx';
import { rungAt, ledgerBetween, DEPTH_LABELS } from '../../lib/schemas/blueprint.js';

/*
  The stage: one concept, one scene, one dial.

  Deliberately renders real chrome — actual title, actual prose, actual controls — the
  moment the blueprint lands, while the simulation is still generating. The learner reads
  something true within about a second instead of watching a spinner, which is the entire
  justification for splitting generation into two phases.
*/
export default function Stage({
  status,
  blueprint,
  doc,
  error,
  onAsk,
  onRepair,
  onEvent,
  onDepthChange,
  onExplore,
  fallback = null,
}) {
  const [depth, setDepth] = useState(5);
  const [controlValues, setControlValues] = useState({});
  const [ledger, setLedger] = useState(null);
  const [frameError, setFrameError] = useState(null);
  const prevDepthRef = useRef(5);
  // Depth the ledger was opened at, so a fast climb accumulates rather than replaces.
  const ledgerAnchorRef = useRef(null);

  const availableDepths = useMemo(
    () => (blueprint?.rungs || []).map((r) => r.depth).sort((a, b) => a - b),
    [blueprint],
  );

  // Seed controls from the blueprint's declared defaults whenever a new concept loads.
  useEffect(() => {
    if (!blueprint) return;
    const seeded = {};
    for (const c of blueprint.stage.controls || []) {
      if (c.default !== undefined) seeded[c.id] = c.default;
      else if (c.kind === 'slider') seeded[c.id] = c.min ?? 0;
      else if (c.kind === 'toggle') seeded[c.id] = false;
      else if (c.kind === 'choice') seeded[c.id] = c.options?.[0]?.value;
    }
    setControlValues(seeded);
    const start = blueprint.rungs?.[0]?.depth ?? 5;
    setDepth(start);
    prevDepthRef.current = start;
    onDepthChange?.(start);
    setLedger(null);
    ledgerAnchorRef.current = null;
    setFrameError(null);
    // onDepthChange is intentionally omitted: it is a notification sink, and including it
    // would re-seed controls whenever the parent re-creates the callback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blueprint]);

  const handleDepth = useCallback(
    (next) => {
      const from = prevDepthRef.current;
      setDepth(next);
      prevDepthRef.current = next;
      onDepthChange?.(next);
      // Climbing reveals what the shallower rung was leaving out. Descending does not
      // nag — going back to the simpler story is a legitimate thing to want.
      if (next > from && blueprint) {
        // Measure from where the drawer opened, not from the previous rung: dragging
        // 5 -> 25 in one motion should show everything being left behind, rather than
        // flashing each entry and leaving only the last one on screen.
        const anchor = ledgerAnchorRef.current ?? from;
        const entries = ledgerBetween(blueprint, anchor, next);
        if (entries.length) {
          ledgerAnchorRef.current = anchor;
          setLedger({ entries, from: anchor, to: next });
        }
      }
    },
    [blueprint, onDepthChange],
  );

  const handleControl = useCallback((id, value) => {
    setControlValues((prev) => ({ ...prev, [id]: value }));
  }, []);

  const handleReset = useCallback(() => {
    if (!blueprint) return;
    const seeded = {};
    for (const c of blueprint.stage.controls || []) {
      if (c.default !== undefined) seeded[c.id] = c.default;
    }
    setControlValues(seeded);
  }, [blueprint]);

  const handleFrameError = useCallback(
    (payload) => {
      setFrameError(payload?.message || 'The simulation hit an error.');
      onRepair?.(payload?.message || 'unknown error');
    },
    [onRepair],
  );

  if (status === 'idle') return null;
  if (status === 'error') {
    return (
      <Panel>
        <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
          <AlertTriangle size={22} className="text-[var(--neg)]" />
          <p className="text-sm font-medium text-ink-800">Couldn’t build this explorable.</p>
          {error && <p className="max-w-md text-xs text-ink-500">{error}</p>}
        </div>
      </Panel>
    );
  }
  if (!blueprint) return <Panel><StageSkeleton /></Panel>;

  const rung = rungAt(blueprint, depth);
  const isBuilding = status === 'simulating';
  const showFrame = status === 'ready' && doc;
  const showFallback = status === 'fallback';

  return (
    <div className="flex flex-col gap-4">
      <Panel>
        <header className="border-b border-line px-5 py-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="text-lg font-semibold tracking-tight text-ink-950">
              {blueprint.concept}
            </h2>
            <span className="font-mono text-[11px] uppercase tracking-wider text-ink-400">
              {blueprint.subject}
            </span>
          </div>
          <p key={rung?.depth} className="mt-1 text-sm text-[var(--accent)]">
            {rung?.headline}
          </p>
        </header>

        {/* The scene */}
        <div className="relative h-[420px] w-full bg-[var(--color-surface-2)]">
          {showFrame && (
            <ExplorableFrame
              doc={doc}
              depth={depth}
              controlValues={controlValues}
              onEvent={onEvent}
              onAsk={onAsk}
              onError={handleFrameError}
              title={`${blueprint.concept} — interactive simulation`}
            />
          )}
          {isBuilding && <BuildingScene />}
          {showFallback && (
            <div className="h-full w-full overflow-auto p-5">
              {fallback || <FallbackNotice />}
            </div>
          )}
          {frameError && status === 'ready' && (
            <p className="absolute inset-x-0 bottom-0 bg-[var(--neg)]/10 px-4 py-1.5 text-center text-[11px] text-[var(--neg)]">
              {frameError}
            </p>
          )}
        </div>

        <ControlRail
          controls={blueprint.stage.controls}
          values={controlValues}
          depth={depth}
          onChange={handleControl}
          onReset={handleReset}
          disabled={!showFrame}
        />

        {/* Prose at this rung */}
        <div className="px-5 py-5">
          <p key={rung?.depth} className="max-w-[68ch] text-[15px] leading-relaxed text-ink-700">
            {rung?.gist}
          </p>
          {blueprint.stage.predictPrompt && (
            <p className="mt-4 border-l-2 border-[var(--accent)] pl-3 text-sm text-ink-500">
              <span className="font-medium text-ink-800">Predict first: </span>
              {blueprint.stage.predictPrompt}
            </p>
          )}
        </div>

        <div className="border-t border-line px-5 py-4">
          <DepthDial
            depth={depth}
            onChange={handleDepth}
            availableDepths={availableDepths}
            disabled={availableDepths.length < 2}
          />
        </div>
      </Panel>

      <LedgerDrawer
        entries={ledger?.entries}
        fromDepth={ledger?.from}
        toDepth={ledger?.to}
        onClose={() => {
          ledgerAnchorRef.current = null;
          setLedger(null);
        }}
      />

      {blueprint.relatedConcepts?.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 px-1">
          <span className="text-xs text-ink-400">Next:</span>
          {blueprint.relatedConcepts.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onExplore?.(c)}
              disabled={!onExplore}
              className="rounded-full border border-line px-2.5 py-1 text-xs text-ink-600 transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-default disabled:hover:border-line disabled:hover:text-ink-600"
            >
              {c}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Panel({ children }) {
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface shadow-[var(--shadow-panel)]">
      {children}
    </section>
  );
}

function BuildingScene() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
      <div className="flex gap-1.5" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)]"
            style={{ animationDelay: `${i * 160}ms` }}
          />
        ))}
      </div>
      <p className="text-xs text-ink-500">Building the simulation…</p>
    </div>
  );
}

function FallbackNotice() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-ink-400">
      <Sparkles size={20} />
      <p className="text-sm">The written explanation below still works — the dial moves it.</p>
    </div>
  );
}

function StageSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="border-b border-line px-5 py-4">
        <div className="h-5 w-2/5 rounded bg-ink-200" />
        <div className="mt-2 h-3.5 w-3/5 rounded bg-ink-100" />
      </div>
      <div className="h-[420px] bg-[var(--color-surface-2)]" />
      <div className="space-y-2 px-5 py-5">
        <div className="h-3.5 w-full rounded bg-ink-100" />
        <div className="h-3.5 w-11/12 rounded bg-ink-100" />
        <div className="h-3.5 w-4/6 rounded bg-ink-100" />
      </div>
    </div>
  );
}
