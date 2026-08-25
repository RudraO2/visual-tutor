import { Shuffle, MessageCircle } from 'lucide-react';

export default function VisualizationActions({ onExplainDifferently, onAskTanya, disabled }) {
  return (
    <div className="flex flex-wrap gap-2 border-t border-ink-100 pt-3">
      <button
        type="button"
        onClick={onExplainDifferently}
        disabled={disabled}
        className="flex items-center gap-1.5 rounded-md border border-ink-200 px-3 py-1.5 text-sm font-medium text-ink-700 transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
      >
        <Shuffle size={15} /> Explain differently
      </button>
      <button
        type="button"
        onClick={onAskTanya}
        disabled={disabled}
        className="flex items-center gap-1.5 rounded-md border border-ink-200 px-3 py-1.5 text-sm font-medium text-ink-700 transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
      >
        <MessageCircle size={15} /> Ask Tanya about this
      </button>
    </div>
  );
}
