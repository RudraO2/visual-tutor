import { useState } from 'react';
import { ChevronRight, RotateCcw } from 'lucide-react';

export default function ProcessFlow({ params, onMicroCheckResult, onEngage }) {
  const { layout, steps, microCheck } = params;
  const [expandedId, setExpandedId] = useState(steps[0]?.id ?? null);
  const [answeredId, setAnsweredId] = useState(null);

  const handleStepClick = (step) => {
    setExpandedId(step.id);
    onEngage?.();
    if (microCheck && !answeredId) {
      setAnsweredId(step.id);
      onMicroCheckResult?.(step.id === microCheck.correctStepId);
    }
  };

  const handleReset = () => setAnsweredId(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-stretch gap-2">
        {steps.map((step, i) => {
          const isExpanded = expandedId === step.id;
          const isAnswered = answeredId === step.id;
          const isCorrectAnswer = answeredId && step.id === microCheck?.correctStepId;
          return (
            <div key={step.id} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleStepClick(step)}
                className={`min-w-[140px] rounded-lg border p-3 text-left text-sm transition ${
                  isExpanded ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-ink-200 bg-surface hover:border-ink-400'
                } ${answeredId && isAnswered && !isCorrectAnswer ? 'border-rose-400' : ''} ${
                  isCorrectAnswer ? 'border-teal-500' : ''
                }`}
              >
                <div className="font-medium text-ink-800">
                  {i + 1}. {step.label}
                </div>
                {isExpanded && <p className="mt-1 text-xs text-ink-500">{step.detail}</p>}
              </button>
              {i < steps.length - 1 && <ChevronRight size={18} className="shrink-0 text-ink-400" />}
              {layout === 'cyclic' && i === steps.length - 1 && (
                <span className="flex items-center gap-1 text-xs text-ink-400">
                  <RotateCcw size={14} /> back to step 1
                </span>
              )}
            </div>
          );
        })}
      </div>

      {microCheck && (
        <div className="rounded-md border border-ink-200 bg-ink-50 p-3 text-sm">
          <p className="mb-1 text-ink-700">{microCheck.prompt}</p>
          {answeredId ? (
            <div className="flex items-center gap-3">
              <span className={answeredId === microCheck.correctStepId ? 'font-medium text-teal-600' : 'font-medium text-rose-600'}>
                {answeredId === microCheck.correctStepId ? 'Correct!' : 'Not quite — click a step above to try again.'}
              </span>
              <button type="button" onClick={handleReset} className="text-sm text-ink-500 underline hover:text-ink-700">
                Try again
              </button>
            </div>
          ) : (
            <p className="text-xs text-ink-400">Click the step you think answers this.</p>
          )}
        </div>
      )}
    </div>
  );
}
