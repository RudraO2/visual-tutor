import { useMemo, useState } from 'react';
import { Parser } from 'expr-eval';
import { Mafs, Coordinates, Plot, Point, Text } from 'mafs';
import 'mafs/core.css';
import { widgetColorHex } from './colors';

function compileExpression(expression) {
  try {
    const expr = Parser.parse(expression);
    return (x) => expr.evaluate({ x });
  } catch {
    return null;
  }
}

export default function FunctionGraph({ params, onEngage }) {
  const { functions, domain, range, predictPoint } = params;
  const [revealed, setRevealed] = useState(false);

  const compiled = useMemo(
    () =>
      functions.map((f) => ({
        ...f,
        fn: compileExpression(f.expression),
      })),
    [functions],
  );

  const viewBox = useMemo(
    () => ({
      x: domain,
      y: range || [domain[0], domain[1]],
    }),
    [domain, range],
  );

  const handleReveal = () => {
    setRevealed(true);
    onEngage?.();
  };

  const handleReset = () => setRevealed(false);

  const broken = compiled.filter((f) => !f.fn);

  return (
    <div className="flex flex-col gap-3">
      <Mafs viewBox={viewBox} height={280}>
        <Coordinates.Cartesian />
        {compiled
          .filter((f) => f.fn)
          .map((f, i) => (
            <Plot.OfX key={i} y={f.fn} color={widgetColorHex(f.color)} />
          ))}
        {predictPoint && revealed && compiled[0]?.fn && (
          <Point
            x={predictPoint.atX}
            y={compiled[0].fn(predictPoint.atX)}
            color={widgetColorHex('rose')}
          />
        )}
        {predictPoint && revealed && compiled[0]?.fn && (
          <Text x={predictPoint.atX} y={compiled[0].fn(predictPoint.atX)} attach="n">
            {`(${predictPoint.atX}, ${compiled[0].fn(predictPoint.atX).toFixed(2)})`}
          </Text>
        )}
      </Mafs>

      {compiled.map((f, i) => (
        <span key={i} className="text-sm font-mono" style={{ color: widgetColorHex(f.color) }}>
          {f.label || `f${i + 1}(x)`} = {f.expression}
        </span>
      ))}

      {broken.length > 0 && (
        <p className="text-sm text-rose-600">
          Couldn't render {broken.length === 1 ? 'one function' : `${broken.length} functions`} — the expression syntax wasn't understood.
        </p>
      )}

      {predictPoint && (
        <div className="rounded-md border border-ink-200 bg-ink-50 p-3 text-sm">
          <p className="mb-2 text-ink-700">{predictPoint.question}</p>
          {!revealed ? (
            <button
              type="button"
              onClick={handleReveal}
              className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-accent-fg hover:opacity-90"
            >
              Reveal the point
            </button>
          ) : (
            <button
              type="button"
              onClick={handleReset}
              className="rounded-md border border-ink-200 px-3 py-1.5 text-sm font-medium text-ink-700 hover:bg-ink-100"
            >
              Reset
            </button>
          )}
        </div>
      )}
    </div>
  );
}
