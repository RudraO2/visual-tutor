import React, { useEffect, useState, useCallback } from 'react';
import QuizPanel from './QuizPanel';
import { getDueCards, reviewCard } from './srs';

// Surfaces spaced-repetition cards that are due today across every topic
// ever studied in this browser — not just the current session — which is
// what turns the per-node quiz feature into actual spaced repetition rather
// than a one-off quiz. Reads localStorage on mount so review history from
// a previous visit shows up immediately.
export default function ReviewQueue() {
  const [isOpen, setIsOpen] = useState(false);
  const [dueCards, setDueCards] = useState([]);

  const refresh = useCallback(() => {
    setDueCards(getDueCards());
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleReview = useCallback((id, quality) => {
    reviewCard(id, quality);
    setDueCards((prev) => prev.filter((c) => c.id !== id));
  }, []);

  if (dueCards.length === 0 && !isOpen) return null;

  return (
    <div className="review-queue">
      <button type="button" className="review-queue-toggle" onClick={() => setIsOpen((v) => !v)}>
        📚 {dueCards.length > 0 ? `${dueCards.length} due for review` : 'Review queue clear'}
      </button>
      {isOpen && (
        <div className="review-queue-panel">
          <QuizPanel
            cards={dueCards}
            onReview={handleReview}
            emptyMessage="Nothing due right now — come back later."
          />
        </div>
      )}
    </div>
  );
}
