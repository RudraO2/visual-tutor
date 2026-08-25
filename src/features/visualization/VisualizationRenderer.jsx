import { Suspense, useEffect, useRef, useState } from 'react';
import { Loader2, AlertTriangle, Sparkles } from 'lucide-react';
import { widgetRegistry } from './widgetRegistry';
import VisualizationActions from './VisualizationActions';

const LOADING_MESSAGES = [
  'Choosing the clearest way to show this…',
  'Setting up the interactive parts…',
  'Almost ready…',
];

function LoadingState() {
  const [messageIndex, setMessageIndex] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setMessageIndex((i) => (i + 1) % LOADING_MESSAGES.length), 2200);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="flex h-64 flex-col items-center justify-center gap-3 text-ink-500">
      <Loader2 className="animate-spin" size={28} />
      <p className="text-sm">{LOADING_MESSAGES[messageIndex]}</p>
    </div>
  );
}

function ErrorState({ message }) {
  return (
    <div className="flex h-64 flex-col items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-6 text-center text-rose-700">
      <AlertTriangle size={24} />
      <p className="text-sm font-medium">Couldn't generate this visualization.</p>
      {message && <p className="text-xs text-rose-500">{message}</p>}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex h-64 flex-col items-center justify-center gap-2 text-center text-ink-400">
      <Sparkles size={24} />
      <p className="text-sm">Click a node on the mind map to generate an interactive visualization.</p>
    </div>
  );
}

export default function VisualizationRenderer({
  data,
  isLoading,
  error,
  onMicroCheckResult,
  onEngage,
  onExplainDifferently,
  onAskTanya,
}) {
  const lastResultRef = useRef(false);

  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  if (!data) return <EmptyState />;

  const entry = widgetRegistry[data.widgetType];
  if (!entry) return <ErrorState message={`Unknown widget type: ${data.widgetType}`} />;
  const Widget = entry.component;

  const handleMicroCheckResult = (correct) => {
    if (lastResultRef.current === correct) return;
    lastResultRef.current = correct;
    onMicroCheckResult?.(correct);
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-1 flex items-center gap-2">
          <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--accent)]">
            {entry.label}
          </span>
        </div>
        <h4 className="text-lg font-semibold text-ink-800">{data.title}</h4>
        <p className="text-sm text-ink-500">{data.summary}</p>
      </div>

      <Suspense fallback={<LoadingState />}>
        <Widget params={data.params} onMicroCheckResult={handleMicroCheckResult} onEngage={onEngage} />
      </Suspense>

      <VisualizationActions onExplainDifferently={onExplainDifferently} onAskTanya={onAskTanya} disabled={isLoading} />
    </div>
  );
}
