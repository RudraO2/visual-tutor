/*
  Wire protocol shared by the host (React) and the sandboxed simulation.

  The simulation runs in an opaque origin (sandbox="allow-scripts" WITHOUT
  allow-same-origin), so it cannot name a target origin and must post with '*'. That means
  the HOST must authenticate messages by comparing event.source against the specific
  iframe's contentWindow — NOT by checking event.origin, which is the string "null" for
  every opaque-origin frame and is therefore spoofable by any other sandboxed frame.
*/
export const CHANNEL = 'visual-tutor/explorable@1';

// sim -> host
export const FROM_SIM = {
  READY: 'ready',
  DECLARE: 'declare',
  EVENT: 'event',
  ASK: 'ask',
  ERROR: 'error',
};

// host -> sim
export const TO_SIM = {
  THEME: 'theme',
  SET_DEPTH: 'setDepth',
  SET_CONTROL: 'setControl',
  RESET: 'reset',
};

/*
  The complete set of CSS custom properties a simulation may use. The host pushes these on
  boot and on theme change; the simulation never picks a colour, font or radius of its own.
  This is the mechanism that keeps every generated explorable looking like one product.
*/
export const THEME_TOKENS = [
  '--bg', '--surface', '--fg', '--fg-muted', '--line',
  '--accent', '--accent-fg', '--grid',
  '--pos', '--neg', '--warn',
  '--font-sans', '--font-mono', '--radius',
];
