import { useMemo, useState } from 'react';
import { widgetColorHex } from './colors';

const WIDTH = 560;
const HEIGHT = 120;
const PAD = 32;

function toX(value, min, max) {
  const t = (value - min) / (max - min);
  return PAD + t * (WIDTH - PAD * 2);
}

export default function NumberLine({ params, onMicroCheckResult }) {
  const { min, max, step = 1, markers = [], ranges = [], microCheck } = params;
  const [guess, setGuess] = useState('');
  const [result, setResult] = useState(null); // null | 'correct' | 'incorrect'

  const ticks = useMemo(() => {
    const values = [];
    for (let v = min; v <= max + 1e-9; v += step) values.push(Math.round(v * 1000) / 1000);
    return values;
  }, [min, max, step]);

  const lineY = HEIGHT / 2;

  const handleCheck = () => {
    const numeric = Number(guess);
    if (Number.isNaN(numeric)) return;
    const correct = Math.abs(numeric - microCheck.correctValue) <= (microCheck.tolerance ?? 0);
    setResult(correct ? 'correct' : 'incorrect');
    onMicroCheckResult?.(correct);
  };

  const handleReset = () => {
    setGuess('');
    setResult(null);
  };

  return (
    <div className="flex flex-col gap-4">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full" role="img" aria-label="Number line">
        {ranges.map((r, i) => (
          <rect
            key={i}
            x={toX(r.from, min, max)}
            y={lineY - 6}
            width={Math.max(0, toX(r.to, min, max) - toX(r.from, min, max))}
            height={12}
            fill="var(--accent-soft)"
          />
        ))}
        <line x1={PAD} y1={lineY} x2={WIDTH - PAD} y2={lineY} stroke="#8a8f9c" strokeWidth={2} />
        {ticks.map((v) => (
          <g key={v}>
            <line x1={toX(v, min, max)} y1={lineY - 6} x2={toX(v, min, max)} y2={lineY + 6} stroke="#8a8f9c" />
            <text x={toX(v, min, max)} y={lineY + 22} fontSize="11" textAnchor="middle" fill="#5c606c">
              {v}
            </text>
          </g>
        ))}
        {markers.map((m, i) => (
          <g key={i}>
            <circle cx={toX(m.value, min, max)} cy={lineY} r={6} fill={widgetColorHex(m.color)} />
            {m.label && (
              <text x={toX(m.value, min, max)} y={lineY - 14} fontSize="12" textAnchor="middle" fill={widgetColorHex(m.color)}>
                {m.label}
              </text>
            )}
          </g>
        ))}
        {ranges.map(
          (r, i) =>
            r.label && (
              <text key={`rl-${i}`} x={(toX(r.from, min, max) + toX(r.to, min, max)) / 2} y={lineY - 14} fontSize="12" textAnchor="middle" fill="var(--accent)">
                {r.label}
              </text>
            ),
        )}
      </svg>

      {microCheck && (
        <div className="rounded-md border border-ink-200 bg-ink-50 p-3 text-sm">
          <p className="mb-2 text-ink-700">{microCheck.prompt}</p>
          {result === null ? (
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={guess}
                onChange={(e) => setGuess(e.target.value)}
                className="w-24 rounded-md border border-ink-200 px-2 py-1 text-sm"
                aria-label="Your answer"
              />
              <button
                type="button"
                onClick={handleCheck}
                disabled={guess === ''}
                className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-accent-fg hover:opacity-90 disabled:opacity-50"
              >
                Check
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <span className={result === 'correct' ? 'font-medium text-teal-600' : 'font-medium text-rose-600'}>
                {result === 'correct' ? 'Correct!' : `Not quite — the answer is ${microCheck.correctValue}.`}
              </span>
              <button type="button" onClick={handleReset} className="text-sm text-ink-500 underline hover:text-ink-700">
                Try again
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
