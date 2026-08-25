import { CHANNEL, FROM_SIM, TO_SIM } from './protocol.js';

/*
  The `tutor` runtime, injected inline into every generated simulation.

  Inlined (not loaded from a URL) so the frame's CSP can stay at default-src 'none' with no
  network access at all — postMessage is not a fetch, so a fully network-isolated frame can
  still talk to the host.

  Kept deliberately small and defensive: it is the only code in the frame we wrote, and
  everything around it is model-generated.
*/
export function buildRuntimeScript() {
  return `(function () {
  var CHANNEL = ${JSON.stringify(CHANNEL)};
  var depth = 5;
  var controls = {};
  var handlers = { depth: [], control: [], reset: [] };

  function post(type, payload) {
    try {
      // '*' is required: an opaque-origin frame has no origin to name. The host
      // authenticates us by window identity instead.
      parent.postMessage({ channel: CHANNEL, type: type, payload: payload }, '*');
    } catch (e) { /* host went away */ }
  }

  function fire(list, arg) {
    for (var i = 0; i < list.length; i++) {
      try { list[i](arg); } catch (e) { post(${JSON.stringify(FROM_SIM.ERROR)}, { message: String(e && e.message || e) }); }
    }
  }

  function applyTheme(tokens) {
    if (!tokens) return;
    var root = document.documentElement;
    for (var k in tokens) {
      if (Object.prototype.hasOwnProperty.call(tokens, k)) root.style.setProperty(k, tokens[k]);
    }
  }

  window.addEventListener('message', function (e) {
    // Only the host embeds us, so any message must come from parent.
    if (e.source !== parent) return;
    var msg = e.data;
    if (!msg || msg.channel !== CHANNEL) return;
    switch (msg.type) {
      case ${JSON.stringify(TO_SIM.THEME)}:
        applyTheme(msg.payload); break;
      case ${JSON.stringify(TO_SIM.SET_DEPTH)}:
        depth = msg.payload; fire(handlers.depth, depth); break;
      case ${JSON.stringify(TO_SIM.SET_CONTROL)}:
        controls[msg.payload.id] = msg.payload.value;
        fire(handlers.control, msg.payload); break;
      case ${JSON.stringify(TO_SIM.RESET)}:
        fire(handlers.reset); break;
    }
  });

  window.tutor = {
    // Call once the scene can accept depth/control messages.
    ready: function () { post(${JSON.stringify(FROM_SIM.READY)}, {}); },
    // Optionally refine what the blueprint declared (e.g. a narrower depth range).
    declare: function (spec) { post(${JSON.stringify(FROM_SIM.DECLARE)}, spec || {}); },
    onDepth: function (fn) { handlers.depth.push(fn); },
    onControl: function (fn) { handlers.control.push(fn); },
    onReset: function (fn) { handlers.reset.push(fn); },
    // Learning signal: 'predicted' | 'observed' | 'discovered' | 'struggled'.
    event: function (type, payload) { post(${JSON.stringify(FROM_SIM.EVENT)}, { type: type, payload: payload || {} }); },
    // Ask the tutor a question from inside the scene, with the scene as context.
    ask: function (question) { post(${JSON.stringify(FROM_SIM.ASK)}, { question: String(question || '') }); },
    depth: function () { return depth; },
    control: function (id) { return controls[id]; }
  };

  // Surface generated-code errors to the host instead of dying silently in a sandbox.
  window.addEventListener('error', function (e) {
    post(${JSON.stringify(FROM_SIM.ERROR)}, { message: String(e.message || 'script error'), line: e.lineno });
  });
})();`;
}
