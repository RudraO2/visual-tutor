import { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCw } from 'lucide-react';

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function FlashConceptStack({ params, onEngage }) {
  const { cards, shuffleOnReset } = params;
  const [order, setOrder] = useState(() => (shuffleOnReset ? shuffle(cards) : cards));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const card = order[index];

  const handleFlip = () => {
    setFlipped((f) => !f);
    onEngage?.();
  };

  const go = (delta) => {
    setIndex((i) => (i + delta + order.length) % order.length);
    setFlipped(false);
  };

  const handleReset = () => {
    setOrder(shuffleOnReset ? shuffle(cards) : cards);
    setIndex(0);
    setFlipped(false);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        type="button"
        onClick={handleFlip}
        className="flex h-40 w-full max-w-sm cursor-pointer items-center justify-center rounded-xl border border-ink-200 bg-surface p-6 text-center shadow-sm transition hover:shadow-md"
      >
        <span className={flipped ? 'text-sm text-ink-600' : 'text-lg font-medium text-ink-800'}>
          {flipped ? card.back : card.front}
        </span>
      </button>

      <div className="flex items-center gap-3">
        <button type="button" onClick={() => go(-1)} className="rounded-full border border-ink-200 p-1.5 hover:bg-ink-50" aria-label="Previous card">
          <ChevronLeft size={18} />
        </button>
        <span className="text-xs text-ink-500">
          {index + 1} / {order.length}
        </span>
        <button type="button" onClick={() => go(1)} className="rounded-full border border-ink-200 p-1.5 hover:bg-ink-50" aria-label="Next card">
          <ChevronRight size={18} />
        </button>
        <button type="button" onClick={handleReset} className="ml-2 flex items-center gap-1 text-xs text-ink-500 hover:text-ink-700">
          <RotateCw size={14} /> Reset
        </button>
      </div>
      <p className="text-xs text-ink-400">Click the card to flip it.</p>
    </div>
  );
}
