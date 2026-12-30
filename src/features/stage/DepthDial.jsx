import { motion } from 'framer-motion';
import { DEPTHS, DEPTH_LABELS } from '../../lib/schemas/blueprint.js';

// Aliased to capitalised consts to match the existing convention in LandingPage.jsx: this
// project has no eslint-plugin-react, so bare `motion.div` in JSX reads as an unused import.
const MotionSpan = motion.span;
const MotionDiv = motion.div;

/*
  The depth dial — the product's signature control.

  Moving it costs nothing: the simulation was generated already knowing every rung, so a
  change is a postMessage into the frame plus a prose swap. No network request, no
  regeneration. That is what makes "drag from 5 to 25 and watch the toy become the physics"
  feel like an instrument rather than a re-prompt.
*/
export default function DepthDial({ depth, onChange, availableDepths, disabled = false }) {
  const rungs = availableDepths?.length ? availableDepths : DEPTHS;
  const index = Math.max(0, rungs.indexOf(depth));
  const pct = rungs.length > 1 ? (index / (rungs.length - 1)) * 100 : 0;

  function step(delta) {
    const next = rungs[Math.min(rungs.length - 1, Math.max(0, index + delta))];
    if (next !== undefined && next !== depth) onChange(next);
  }

  function onKeyDown(e) {
    const map = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
    if (map[e.key]) {
      e.preventDefault();
      step(map[e.key]);
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(rungs[0]);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(rungs[rungs.length - 1]);
    }
  }

  return (
    <div className="w-full select-none" data-testid="depth-dial">
      <div className="mb-3 flex items-baseline justify-between">
        <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-400">
          Depth
        </span>
        <MotionSpan
          key={depth}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="text-sm font-medium text-[var(--accent)]"
        >
          {DEPTH_LABELS[depth] || `Depth ${depth}`}
        </MotionSpan>
      </div>

      <div
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label="Explanation depth"
        aria-valuemin={rungs[0]}
        aria-valuemax={rungs[rungs.length - 1]}
        aria-valuenow={depth}
        aria-valuetext={DEPTH_LABELS[depth] || `Depth ${depth}`}
        aria-disabled={disabled}
        onKeyDown={disabled ? undefined : onKeyDown}
        className={`relative h-9 ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
      >
        {/* Track */}
        <div className="absolute inset-x-0 top-4 h-[3px] rounded-full bg-ink-200" />
        <MotionDiv
          className="absolute left-0 top-4 h-[3px] rounded-full bg-[var(--accent)]"
          animate={{ width: `${pct}%` }}
          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        />

        {/* Notches — each is its own hit target, so the dial is clickable as well as draggable */}
        {rungs.map((d, i) => {
          const left = rungs.length > 1 ? (i / (rungs.length - 1)) * 100 : 0;
          const passed = i <= index;
          return (
            <button
              key={d}
              type="button"
              disabled={disabled}
              onClick={() => onChange(d)}
              aria-label={DEPTH_LABELS[d] || `Depth ${d}`}
              tabIndex={-1}
              className="absolute top-0 flex h-9 w-9 -translate-x-1/2 items-center justify-center"
              style={{ left: `${left}%` }}
            >
              <span
                className={`block h-2 w-2 rounded-full transition-colors ${
                  passed ? 'bg-[var(--accent)]' : 'bg-ink-300'
                }`}
              />
            </button>
          );
        })}

        {/* Thumb */}
        <MotionDiv
          className="pointer-events-none absolute top-4 h-[3px]"
          animate={{ left: `${pct}%` }}
          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        >
          <span className="dial-thumb absolute -left-2.5 -top-2 block h-5 w-5 rounded-full border-2 border-[var(--accent)] bg-surface shadow-sm transition-shadow" />
        </MotionDiv>
      </div>

      <div className="mt-1 flex justify-between">
        {rungs.map((d) => (
          <span
            key={d}
            className={`font-mono text-[10px] tabular-nums transition-colors ${
              d === depth ? 'text-[var(--accent)]' : 'text-ink-400'
            }`}
          >
            {d}
          </span>
        ))}
      </div>
    </div>
  );
}
