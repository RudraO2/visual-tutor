import { useState, useEffect, useCallback } from 'react';
import * as mastery from '../lib/mastery';

// Local-first mastery tracking: per mind-map node, whether the student has just
// looked at it ("explored") or actually answered an embedded check ("checked").
// Persisted in localStorage, keyed by topic+level, so a revisit can resume where
// the student left off — no backend/account needed for this.
export function useMastery(topic, level) {
  const [masteryByNodeId, setMasteryByNodeId] = useState({});
  const [resumeSuggestion, setResumeSuggestion] = useState(null);

  useEffect(() => {
    setResumeSuggestion(mastery.getMostRecentTopic());
  }, []);

  useEffect(() => {
    if (!topic || !level) {
      setMasteryByNodeId({});
      return;
    }
    mastery.recordTopicVisit(topic, level);
    setMasteryByNodeId(mastery.getTopicMastery(topic, level));
  }, [topic, level]);

  const recordExplored = useCallback(
    (nodeId, widgetType) => {
      if (!topic || !level) return;
      setMasteryByNodeId(mastery.recordNodeExplored(topic, level, nodeId, widgetType));
    },
    [topic, level],
  );

  const recordCheck = useCallback(
    (nodeId, correct) => {
      if (!topic || !level) return;
      setMasteryByNodeId(mastery.recordMicroCheckResult(topic, level, nodeId, correct));
    },
    [topic, level],
  );

  return { masteryByNodeId, recordExplored, recordCheck, resumeSuggestion };
}
