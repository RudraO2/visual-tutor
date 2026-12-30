import { useCallback, useRef, useState } from 'react';
import { buildExplorableDocument, cleanGeneratedBody } from '../lib/explorable/document.js';
import { cacheGet, cacheSet } from '../lib/explorable/cache.js';

/*
  Two-phase generation.

  Phase A (blueprint) is fast and structured, so the host can paint a real stage — title,
  prose at the learner's rung, controls, prediction — in about a second. Phase B (the
  simulation) then streams in behind that already-useful UI. The learner never watches a
  spinner, which is the whole reason the pipeline is split in two.

  Statuses: idle -> blueprint -> simulating -> ready | fallback | error
*/
export function useExplorable() {
  const [status, setStatus] = useState('idle');
  const [blueprint, setBlueprint] = useState(null);
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(0);

  const abortRef = useRef(null);
  const repairedRef = useRef(false);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    repairedRef.current = false;
    setStatus('idle');
    setBlueprint(null);
    setDoc(null);
    setError(null);
    setProgress(0);
  }, []);

  const streamSimulation = useCallback(async (bp, signal, repairError = null) => {
    const res = await fetch('/api/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ blueprint: bp, repairError }),
      signal,
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new Error(body?.error?.message || `Simulation failed (${res.status})`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let acc = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      acc += decoder.decode(value, { stream: true });
      // Progress is for motion, not accuracy — the total length is unknown up front.
      setProgress(acc.length);
    }
    return acc;
  }, []);

  const generate = useCallback(
    async (concept) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      repairedRef.current = false;
      setError(null);
      setProgress(0);

      const cached = cacheGet(concept);
      if (cached?.blueprint && cached?.simBody) {
        setBlueprint(cached.blueprint);
        setDoc(buildExplorableDocument(cached.simBody, { title: cached.blueprint.concept }));
        setStatus('ready');
        return cached.blueprint;
      }

      // --- Phase A ---
      setStatus('blueprint');
      setDoc(null);
      let bp;
      try {
        const res = await fetch('/api/blueprint', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ concept }),
          signal: controller.signal,
        });
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.error?.message || `Could not build a depth ladder (${res.status})`);
        }
        bp = await res.json();
        setBlueprint(bp);
      } catch (err) {
        if (err.name === 'AbortError') return null;
        setStatus('error');
        setError(err.message);
        return null;
      }

      // --- Phase B ---
      setStatus('simulating');
      try {
        const body = await streamSimulation(bp, controller.signal);
        const cleaned = cleanGeneratedBody(body);
        setDoc(buildExplorableDocument(cleaned, { title: bp.concept }));
        setStatus('ready');
        cacheSet(concept, { blueprint: bp, simBody: cleaned });
      } catch (err) {
        if (err.name === 'AbortError') return bp;
        // The blueprint still stands on its own — the stage stays useful and the widget
        // library covers the visual, so this degrades rather than failing.
        console.warn('simulation generation failed, falling back to widget tier:', err.message);
        setStatus('fallback');
        setError(err.message);
      }
      return bp;
    },
    [streamSimulation],
  );

  /*
    One repair attempt when generated code throws inside the sandbox. Capped at one: a model
    that cannot fix its own runtime error on the second look is not going to on the third,
    and the learner is waiting.
  */
  const repair = useCallback(
    async (errMessage) => {
      if (repairedRef.current || !blueprint) return;
      repairedRef.current = true;
      const controller = new AbortController();
      abortRef.current = controller;
      setStatus('simulating');
      try {
        const body = await streamSimulation(blueprint, controller.signal, errMessage);
        const cleaned = cleanGeneratedBody(body);
        setDoc(buildExplorableDocument(cleaned, { title: blueprint.concept }));
        setStatus('ready');
      } catch {
        setStatus('fallback');
      }
    },
    [blueprint, streamSimulation],
  );

  return { status, blueprint, doc, error, progress, generate, repair, reset };
}
