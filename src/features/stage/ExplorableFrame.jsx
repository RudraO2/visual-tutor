import { useEffect, useRef, useCallback } from 'react';
import { FROM_SIM } from '../../lib/explorable/protocol.js';
import { readThemeTokens, send, isFromFrame } from '../../lib/explorable/host.js';

/*
  Renders a generated simulation inside a hardened sandbox and wires the host<->sim channel.

  sandbox="allow-scripts" WITHOUT allow-same-origin is the security boundary: the pairing of
  those two tokens is what would let framed content reach back into the parent, so
  allow-same-origin is deliberately absent. The frame therefore runs in an opaque origin with
  no access to app storage, cookies or DOM, and the document's own CSP (default-src 'none';
  connect-src 'none') means it has no network either.
*/
export default function ExplorableFrame({
  doc,
  depth,
  controlValues,
  onEvent,
  onAsk,
  onError,
  onReady,
  title = 'Interactive simulation',
}) {
  const frameRef = useRef(null);
  const readyRef = useRef(false);

  // Latest-value refs so the message listener never needs re-binding (re-binding would
  // race with the sim's ready message and drop it).
  const cb = useRef({ onEvent, onAsk, onError, onReady });
  cb.current = { onEvent, onAsk, onError, onReady };
  const state = useRef({ depth, controlValues });
  state.current = { depth, controlValues };

  const pushFullState = useCallback(() => {
    const w = frameRef.current?.contentWindow;
    if (!w) return;
    send.theme(w, readThemeTokens());
    send.depth(w, state.current.depth);
    for (const [id, value] of Object.entries(state.current.controlValues || {})) {
      send.control(w, id, value);
    }
  }, []);

  useEffect(() => {
    function onMessage(event) {
      if (!isFromFrame(event, frameRef.current)) return;
      const { type, payload } = event.data;
      switch (type) {
        case FROM_SIM.READY:
          readyRef.current = true;
          pushFullState();
          cb.current.onReady?.();
          break;
        case FROM_SIM.EVENT:
          cb.current.onEvent?.(payload);
          break;
        case FROM_SIM.ASK:
          cb.current.onAsk?.(payload?.question || '');
          break;
        case FROM_SIM.ERROR:
          cb.current.onError?.(payload);
          break;
        default:
          break;
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [pushFullState]);

  // A new document means a new frame: reset readiness so state is not pushed into a
  // simulation that has not registered its handlers yet.
  useEffect(() => {
    readyRef.current = false;
  }, [doc]);

  useEffect(() => {
    if (readyRef.current) send.depth(frameRef.current?.contentWindow, depth);
  }, [depth]);

  useEffect(() => {
    if (!readyRef.current) return;
    const w = frameRef.current?.contentWindow;
    for (const [id, value] of Object.entries(controlValues || {})) send.control(w, id, value);
  }, [controlValues]);

  // Follow the app's light/dark theme live.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const push = () => {
      if (readyRef.current) send.theme(frameRef.current?.contentWindow, readThemeTokens());
    };
    mq.addEventListener('change', push);
    const observer = new MutationObserver(push);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      mq.removeEventListener('change', push);
      observer.disconnect();
    };
  }, []);

  if (!doc) return null;

  return (
    <iframe
      ref={frameRef}
      srcDoc={doc}
      title={title}
      sandbox="allow-scripts"
      className="h-full w-full border-0 bg-transparent"
    />
  );
}
