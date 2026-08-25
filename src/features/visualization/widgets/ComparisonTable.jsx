import { useState } from 'react';

export default function ComparisonTable({ params, onMicroCheckResult, onEngage }) {
  const { items, criteria, microCheck } = params;
  const [answeredId, setAnsweredId] = useState(null);

  const handleHeaderClick = (item) => {
    onEngage?.();
    if (microCheck && !answeredId) {
      setAnsweredId(item.id);
      onMicroCheckResult?.(item.id === microCheck.correctItemId);
    }
  };

  const handleReset = () => setAnsweredId(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto rounded-lg border border-ink-200">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="w-40 border-b border-ink-200 bg-ink-50 p-3 text-left font-medium text-ink-500" />
              {items.map((item) => {
                const isAnswered = answeredId === item.id;
                const isCorrect = answeredId && item.id === microCheck?.correctItemId;
                return (
                  <th
                    key={item.id}
                    onClick={() => handleHeaderClick(item)}
                    className={`border-b border-ink-200 bg-ink-50 p-3 text-left font-medium text-ink-800 ${
                      microCheck ? 'cursor-pointer hover:bg-[var(--accent-soft)]' : ''
                    } ${isAnswered && !isCorrect ? 'outline outline-2 outline-rose-400' : ''} ${
                      isCorrect ? 'outline outline-2 outline-teal-500' : ''
                    }`}
                  >
                    {item.name}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {criteria.map((row, i) => (
              <tr key={i} className={i % 2 === 0 ? 'bg-surface' : 'bg-ink-50/50'}>
                <th className="border-b border-ink-100 p-3 text-left font-medium text-ink-500">{row.label}</th>
                {items.map((item) => (
                  <td key={item.id} className="border-b border-ink-100 p-3 text-ink-700">
                    {row.values[item.id] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {microCheck && (
        <div className="rounded-md border border-ink-200 bg-ink-50 p-3 text-sm">
          <p className="mb-1 text-ink-700">{microCheck.prompt}</p>
          {answeredId ? (
            <div className="flex items-center gap-3">
              <span className={answeredId === microCheck.correctItemId ? 'font-medium text-teal-600' : 'font-medium text-rose-600'}>
                {answeredId === microCheck.correctItemId ? 'Correct!' : 'Not quite — click a column header to try again.'}
              </span>
              <button type="button" onClick={handleReset} className="text-sm text-ink-500 underline hover:text-ink-700">
                Try again
              </button>
            </div>
          ) : (
            <p className="text-xs text-ink-400">Click the column header you think answers this.</p>
          )}
        </div>
      )}
    </div>
  );
}
