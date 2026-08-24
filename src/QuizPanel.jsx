import React, { useState } from 'react';

// Presentational retrieval-practice list: shows a question, lets the learner
// self-check their recall before revealing the answer (the act of retrieving
// before seeing the answer is the point — revealing first would just be
// re-reading), then self-rates so the SM-2 scheduler in srs.js can space out
// the next review.
const RATING_OPTIONS = [
  { quality: 1, label: 'Missed it', hint: 'review again soon' },
  { quality: 3, label: 'Got it', hint: 'with some effort' },
  { quality: 5, label: 'Knew it cold', hint: 'review much later' },
];

function QuizCard({ card, onReview }) {
  const [revealed, setRevealed] = useState(false);
  const [rated, setRated] = useState(false);

  if (rated) {
    return (
      <div className="quiz-card quiz-card-done">
        <p className="quiz-question">{card.question}</p>
        <p className="quiz-done-note">Scheduled for review.</p>
      </div>
    );
  }

  return (
    <div className="quiz-card">
      {card.nodeLabel && <span className="quiz-card-tag">{card.nodeLabel}</span>}
      <p className="quiz-question">{card.question}</p>
      {!revealed ? (
        <button type="button" className="quiz-reveal-button" onClick={() => setRevealed(true)}>
          Think it through, then reveal answer
        </button>
      ) : (
        <>
          <p className="quiz-answer">{card.answer}</p>
          <div className="quiz-rating-row" role="group" aria-label="Rate your recall">
            {RATING_OPTIONS.map((opt) => (
              <button
                key={opt.quality}
                type="button"
                className="quiz-rating-button"
                title={opt.hint}
                onClick={() => { onReview(card.id, opt.quality); setRated(true); }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function QuizPanel({ cards, onReview, emptyMessage, isLoading }) {
  if (isLoading) {
    return <div className="quiz-panel-status">Preparing practice questions…</div>;
  }
  if (!cards || cards.length === 0) {
    return <div className="quiz-panel-status">{emptyMessage || 'No practice questions yet.'}</div>;
  }
  return (
    <div className="quiz-panel">
      {cards.map((card) => (
        <QuizCard key={card.id} card={card} onReview={onReview} />
      ))}
    </div>
  );
}
