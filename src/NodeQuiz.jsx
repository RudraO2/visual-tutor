import React, { useEffect, useState, useCallback } from 'react';
import QuizPanel from './QuizPanel';
import { buildQuizPrompt, GROQ_MODEL } from './prompts';
import { addQuizItems, getCardsForNode, hasQuizItems, reviewCard } from './srs';

// Generation is on-demand (a button, not automatic) rather than firing on
// every node click: it's a second LLM call the learner might not want, and
// once generated for a node the questions are cached in localStorage
// permanently (see srs.js), so there's no real cost to waiting for the ask.
export default function NodeQuiz({ groq, topic, nodeId, nodeLabel, nodeSummary, isDisabled }) {
  const [cards, setCards] = useState(() => (topic && nodeId ? getCardsForNode(topic, nodeId) : []));
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setCards(topic && nodeId ? getCardsForNode(topic, nodeId) : []);
    setError(null);
  }, [topic, nodeId]);

  const handleReview = useCallback((id, quality) => {
    reviewCard(id, quality);
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!groq || !topic || !nodeId || isGenerating) return;
    setIsGenerating(true);
    setError(null);
    try {
      const completion = await groq.chat.completions.create({
        messages: [{ role: 'user', content: buildQuizPrompt(topic, nodeLabel, nodeSummary) }],
        model: GROQ_MODEL,
        temperature: 0.4,
        response_format: { type: 'json_object' },
      });
      const raw = completion.choices[0]?.message?.content;
      if (!raw) throw new Error('No response received.');
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.items) || parsed.items.length === 0) {
        throw new Error('No practice questions came back — try again.');
      }
      addQuizItems(topic, nodeId, nodeLabel, parsed.items);
      setCards(getCardsForNode(topic, nodeId));
    } catch (err) {
      console.error('Error generating practice questions:', err);
      setError(err.message || 'Could not generate practice questions.');
    } finally {
      setIsGenerating(false);
    }
  }, [groq, topic, nodeId, nodeLabel, nodeSummary, isGenerating]);

  if (isDisabled || !nodeId) return null;

  const alreadyGenerated = hasQuizItems(topic, nodeId);

  return (
    <div className="node-quiz">
      <div className="node-quiz-header">
        <h4>Practice: {nodeLabel}</h4>
        {!alreadyGenerated && (
          <button type="button" className="quiz-generate-button" onClick={handleGenerate} disabled={isGenerating}>
            {isGenerating ? 'Writing questions…' : 'Quiz me on this'}
          </button>
        )}
      </div>
      {error && <p className="error-message small">{error}</p>}
      {alreadyGenerated && <QuizPanel cards={cards} onReview={handleReview} />}
    </div>
  );
}
