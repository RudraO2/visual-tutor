import { useMemo, useState } from 'react';
import { widgetColorHex } from './colors';

const WIDTH = 560;
const HEIGHT = 300;
const PAD_LEFT = 48;
const PAD_BOTTOM = 40;
const PAD_TOP = 16;
const PAD_RIGHT = 16;

const DEFAULT_COLORS = ['indigo', 'teal', 'amber', 'rose'];

export default function DataChart({ params, onEngage }) {
  const { chartType, xLabel, yLabel, series } = params;
  const [hovered, setHovered] = useState(null);

  const categories = useMemo(() => {
    const set = new Set();
    series.forEach((s) => s.data.forEach((d) => set.add(String(d.x))));
    return Array.from(set);
  }, [series]);

  const maxY = useMemo(() => {
    const values = series.flatMap((s) => s.data.map((d) => d.y));
    return Math.max(1, ...values) * 1.1;
  }, [series]);

  const plotWidth = WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = HEIGHT - PAD_TOP - PAD_BOTTOM;

  const xScale = (categoryIndex) =>
    PAD_LEFT + (categories.length <= 1 ? plotWidth / 2 : (categoryIndex / (categories.length - 1 || 1)) * plotWidth);
  const barXScale = (categoryIndex) => PAD_LEFT + (categoryIndex / categories.length) * plotWidth;
  const yScale = (value) => PAD_TOP + plotHeight - (value / maxY) * plotHeight;

  const barGroupWidth = plotWidth / Math.max(categories.length, 1);
  const barWidth = barGroupWidth / (series.length + 1);

  const handleTouch = (label) => {
    setHovered(label);
    onEngage?.();
  };

  return (
    <div className="flex flex-col gap-3">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full" role="img" aria-label={`${chartType} chart`}>
        <line x1={PAD_LEFT} y1={PAD_TOP} x2={PAD_LEFT} y2={HEIGHT - PAD_BOTTOM} stroke="#c3c7d1" />
        <line x1={PAD_LEFT} y1={HEIGHT - PAD_BOTTOM} x2={WIDTH - PAD_RIGHT} y2={HEIGHT - PAD_BOTTOM} stroke="#c3c7d1" />

        {[0, 0.5, 1].map((t) => (
          <text key={t} x={PAD_LEFT - 8} y={yScale(maxY * t) + 4} fontSize="10" textAnchor="end" fill="#8a8f9c">
            {Math.round(maxY * t)}
          </text>
        ))}

        {categories.map((c, i) => (
          <text
            key={c}
            x={chartType === 'bar' ? barXScale(i) + barGroupWidth / 2 : xScale(i)}
            y={HEIGHT - PAD_BOTTOM + 16}
            fontSize="10"
            textAnchor="middle"
            fill="#5c606c"
          >
            {c}
          </text>
        ))}

        {chartType === 'line' &&
          series.map((s, si) => (
            <g key={si}>
              <polyline
                fill="none"
                stroke={widgetColorHex(s.color || DEFAULT_COLORS[si % 4])}
                strokeWidth={2}
                points={s.data.map((d) => `${xScale(categories.indexOf(String(d.x)))},${yScale(d.y)}`).join(' ')}
              />
              {s.data.map((d, di) => (
                <circle
                  key={di}
                  cx={xScale(categories.indexOf(String(d.x)))}
                  cy={yScale(d.y)}
                  r={4}
                  fill={widgetColorHex(s.color || DEFAULT_COLORS[si % 4])}
                  onMouseEnter={() => handleTouch(`${s.name}: ${d.x} = ${d.y}`)}
                  className="cursor-pointer"
                />
              ))}
            </g>
          ))}

        {chartType === 'bar' &&
          series.map((s, si) =>
            s.data.map((d) => {
              const ci = categories.indexOf(String(d.x));
              const x = barXScale(ci) + barWidth * (si + 0.5);
              const y = yScale(d.y);
              return (
                <rect
                  key={`${si}-${ci}`}
                  x={x}
                  y={y}
                  width={barWidth}
                  height={HEIGHT - PAD_BOTTOM - y}
                  fill={widgetColorHex(s.color || DEFAULT_COLORS[si % 4])}
                  onMouseEnter={() => handleTouch(`${s.name}: ${d.x} = ${d.y}`)}
                  className="cursor-pointer"
                />
              );
            }),
          )}

        {yLabel && (
          <text x={12} y={PAD_TOP} fontSize="10" fill="#8a8f9c" transform={`rotate(-90 12 ${HEIGHT / 2})`}>
            {yLabel}
          </text>
        )}
        {xLabel && (
          <text x={WIDTH / 2} y={HEIGHT - 4} fontSize="10" textAnchor="middle" fill="#8a8f9c">
            {xLabel}
          </text>
        )}
      </svg>

      <div className="flex flex-wrap items-center gap-4 text-xs text-ink-600">
        {series.map((s, i) => (
          <span key={i} className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: widgetColorHex(s.color || DEFAULT_COLORS[i % 4]) }} />
            {s.name}
          </span>
        ))}
        {hovered && <span className="ml-auto font-medium text-ink-800">{hovered}</span>}
      </div>
    </div>
  );
}
