import { useCallback, useRef, useState } from 'react';

export function useVisualization() {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [nodeLabel, setNodeLabel] = useState('');
  // widgetType(s) already shown for the CURRENT node, so "explain differently" can exclude them.
  const seenWidgetTypesRef = useRef({});

  const generate = useCallback(async ({ topic, nodeLabel: label, level, isPlayful, explainDifferently }) => {
    setIsLoading(true);
    setError(null);
    setNodeLabel(label);
    if (!explainDifferently) seenWidgetTypesRef.current[label] = [];

    const excludeWidgetTypes = explainDifferently ? seenWidgetTypesRef.current[label] || [] : [];

    try {
      const res = await fetch('/api/visualize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, nodeLabel: label, level, isPlayful, excludeWidgetTypes }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error?.message || 'Failed to generate a visualization.');
      seenWidgetTypesRef.current[label] = [...(seenWidgetTypesRef.current[label] || []), body.widgetType];
      setData(body);
      return body;
    } catch (err) {
      setError(err.message || 'Failed to generate a visualization.');
      setData(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setNodeLabel('');
  }, []);

  return { data, isLoading, error, nodeLabel, generate, reset };
}
