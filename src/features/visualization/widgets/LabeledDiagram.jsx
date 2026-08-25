import { useState } from 'react';

export default function LabeledDiagram({ params, onMicroCheckResult, onEngage }) {
  const { hotspots, connections = [], microCheck } = params;
  const [activeId, setActiveId] = useState(hotspots[0]?.id ?? null);
  const [answeredId, setAnsweredId] = useState(null);

  const byId = Object.fromEntries(hotspots.map((h) => [h.id, h]));
  const active = byId[activeId];

  const handleClick = (hotspot) => {
    setActiveId(hotspot.id);
    onEngage?.();
    if (microCheck && !answeredId) {
      setAnsweredId(hotspot.id);
      onMicroCheckResult?.(hotspot.id === microCheck.correctHotspotId);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="relative aspect-[16/10] w-full rounded-lg border border-ink-200 bg-ink-50">
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          {connections.map(([a, b], i) => {
            const from = byId[a];
            const to = byId[b];
            if (!from || !to) return null;
            return (
              <line
                key={i}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke="#c3c7d1"
                strokeWidth={0.4}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>
        {hotspots.map((h) => {
          const isActive = activeId === h.id;
          const isAnswered = answeredId === h.id;
          const isCorrect = answeredId && h.id === microCheck?.correctHotspotId;
          return (
            <button
              key={h.id}
              type="button"
              onClick={() => handleClick(h)}
              style={{ left: `${h.x}%`, top: `${h.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-surface px-2 py-1 text-xs font-medium shadow-sm transition ${
                isActive ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-ink-300 text-ink-600 hover:border-ink-500'
              } ${isAnswered && !isCorrect ? 'border-rose-400' : ''} ${isCorrect ? 'border-teal-500' : ''}`}
            >
              {h.label}
            </button>
          );
        })}
      </div>

      {active && (
        <div className="rounded-md border border-ink-200 bg-surface p-3 text-sm">
          <span className="font-medium text-ink-800">{active.label}: </span>
          <span className="text-ink-600">{active.description}</span>
        </div>
      )}

      {microCheck && (
        <div className="rounded-md border border-ink-200 bg-ink-50 p-3 text-sm">
          <p className="mb-1 text-ink-700">{microCheck.prompt}</p>
          {answeredId ? (
            <div className="flex items-center gap-3">
              <span className={answeredId === microCheck.correctHotspotId ? 'font-medium text-teal-600' : 'font-medium text-rose-600'}>
                {answeredId === microCheck.correctHotspotId ? 'Correct!' : 'Not quite — click a hotspot to try again.'}
              </span>
              <button type="button" onClick={() => setAnsweredId(null)} className="text-sm text-ink-500 underline hover:text-ink-700">
                Try again
              </button>
            </div>
          ) : (
            <p className="text-xs text-ink-400">Click the hotspot you think answers this.</p>
          )}
        </div>
      )}
    </div>
  );
}
