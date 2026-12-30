import { RotateCcw } from 'lucide-react';

/*
  Native chrome for the controls a simulation declares.

  These live in the HOST, outside the sandbox, which is the single decision that keeps every
  generated explorable looking like one product: the model supplies mechanism, never a
  slider it styled itself. Controls gated by minDepth appear as the learner goes deeper, so
  a depth-5 scene stays uncluttered.
*/
export default function ControlRail({ controls, values, depth, onChange, onReset, disabled }) {
  const visible = (controls || []).filter((c) => !c.minDepth || depth >= c.minDepth);
  if (!visible.length && !onReset) return null;

  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-4 border-t border-line px-5 py-4">
      {visible.map((c) => (
        <Control
          key={c.id}
          control={c}
          value={values?.[c.id] ?? c.default}
          disabled={disabled}
          onChange={(v) => onChange(c.id, v)}
        />
      ))}

      {onReset && (
        <button
          type="button"
          onClick={onReset}
          disabled={disabled}
          className="ml-auto flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-xs text-ink-500 transition-colors hover:border-ink-400 hover:text-ink-800 disabled:opacity-40"
        >
          <RotateCcw size={13} />
          Reset
        </button>
      )}
    </div>
  );
}

function Control({ control, value, onChange, disabled }) {
  const { id, label, kind, min = 0, max = 1, step = 0.01, unit, options } = control;

  if (kind === 'slider') {
    return (
      <label className="flex min-w-[9rem] flex-col gap-1.5" htmlFor={`ctl-${id}`}>
        <span className="flex items-baseline justify-between gap-3 text-xs text-ink-500">
          {label}
          <span className="font-mono tabular-nums text-ink-800">
            {Number(value ?? min).toFixed(stepDecimals(step))}
            {unit ? <span className="ml-0.5 text-ink-400">{unit}</span> : null}
          </span>
        </span>
        <input
          id={`ctl-${id}`}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value ?? min}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-1 w-full cursor-pointer appearance-none rounded-full bg-ink-200 accent-[var(--accent)] disabled:opacity-40"
        />
      </label>
    );
  }

  if (kind === 'toggle') {
    const on = Boolean(value);
    return (
      <button
        type="button"
        role="switch"
        aria-checked={on}
        disabled={disabled}
        onClick={() => onChange(!on)}
        className="flex items-center gap-2 text-xs text-ink-500 disabled:opacity-40"
      >
        <span
          className={`relative inline-block h-[18px] w-8 rounded-full transition-colors ${
            on ? 'bg-[var(--accent)]' : 'bg-ink-300'
          }`}
        >
          <span
            className={`absolute top-[2px] h-[14px] w-[14px] rounded-full bg-surface transition-all ${
              on ? 'left-[16px]' : 'left-[2px]'
            }`}
          />
        </span>
        {label}
      </button>
    );
  }

  if (kind === 'choice') {
    return (
      <div className="flex flex-col gap-1.5">
        <span className="text-xs text-ink-500">{label}</span>
        <div className="flex rounded-md border border-line p-0.5">
          {(options || []).map((o) => (
            <button
              key={o.value}
              type="button"
              disabled={disabled}
              onClick={() => onChange(o.value)}
              className={`rounded px-2.5 py-1 text-xs transition-colors disabled:opacity-40 ${
                value === o.value
                  ? 'bg-[var(--accent)] text-accent-fg'
                  : 'text-ink-500 hover:text-ink-800'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // kind === 'button' — a momentary pulse; send a fresh value so repeats still register.
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(Date.now())}
      className="rounded-md border border-line px-3 py-1.5 text-xs text-ink-700 transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-40"
    >
      {label}
    </button>
  );
}

function stepDecimals(step) {
  const s = String(step);
  const dot = s.indexOf('.');
  return dot === -1 ? 0 : Math.min(3, s.length - dot - 1);
}
