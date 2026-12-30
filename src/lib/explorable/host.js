import { CHANNEL, TO_SIM } from './protocol.js';

/*
  Host half of the explorable protocol.

  Maps the app's design tokens onto the smaller, stable token vocabulary a simulation is
  allowed to use, so generated scenes inherit the product's palette and typography instead
  of inventing their own. Re-read on every theme change.
*/
const TOKEN_MAP = {
  '--bg': '--color-canvas',
  '--surface': '--color-surface',
  '--fg': '--color-ink-800',
  '--fg-muted': '--color-ink-500',
  '--line': '--color-line',
  '--accent': '--accent',
  '--accent-fg': '--accent-fg',
  '--grid': '--grid',
  '--pos': '--pos',
  '--neg': '--neg',
  '--warn': '--warn',
  '--font-sans': '--font-sans',
  '--font-mono': '--font-mono',
  '--radius': '--radius-md',
};

export function readThemeTokens() {
  if (typeof window === 'undefined') return {};
  const cs = getComputedStyle(document.documentElement);
  const out = {};
  for (const [simToken, appToken] of Object.entries(TOKEN_MAP)) {
    const v = cs.getPropertyValue(appToken).trim();
    if (v) out[simToken] = v;
  }
  return out;
}

export function sendToSim(frameWindow, type, payload) {
  if (!frameWindow) return;
  try {
    // The frame is opaque-origin, so '*' is the only valid target. Nothing sensitive is
    // sent this way — only theme tokens and control values the learner just set.
    frameWindow.postMessage({ channel: CHANNEL, type, payload }, '*');
  } catch {
    // Frame torn down between render and post.
  }
}

export const send = {
  theme: (w, tokens) => sendToSim(w, TO_SIM.THEME, tokens),
  depth: (w, depth) => sendToSim(w, TO_SIM.SET_DEPTH, depth),
  control: (w, id, value) => sendToSim(w, TO_SIM.SET_CONTROL, { id, value }),
  reset: (w) => sendToSim(w, TO_SIM.RESET, {}),
};

/*
  Authenticate an inbound message by WINDOW IDENTITY, not origin.

  A sandboxed frame without allow-same-origin reports event.origin === "null", and every
  other opaque-origin frame on the page reports the same thing — so an origin check would
  be trivially spoofable. Comparing event.source to the specific iframe's contentWindow is
  the check that actually distinguishes our simulation from anyone else's.
*/
export function isFromFrame(event, iframeEl) {
  if (!iframeEl || !iframeEl.contentWindow) return false;
  if (event.source !== iframeEl.contentWindow) return false;
  const msg = event.data;
  return Boolean(msg) && msg.channel === CHANNEL && typeof msg.type === 'string';
}
