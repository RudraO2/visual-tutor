import { useCallback, useState } from 'react';

export function useMindMap() {
  const [data, setData] = useState({ nodes: [], edges: [] });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const generate = useCallback(async ({ topic, level, isPlayful }) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/mindmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, level, isPlayful }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error?.message || 'Failed to generate mind map.');
      setData(body);
      return body;
    } catch (err) {
      setError(err.message || 'Failed to generate mind map.');
      setData({ nodes: [], edges: [] });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setData({ nodes: [], edges: [] });
    setError(null);
  }, []);

  return { ...data, isLoading, error, generate, reset };
}
