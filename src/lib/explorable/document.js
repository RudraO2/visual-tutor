import { buildRuntimeScript } from './runtime.js';

/*
  Content-Security-Policy for a generated simulation frame.

  Tightened relative to the policy this project previously used for custom_html, which
  allowed `img-src data: https:`. Remote image loads are a data-exfiltration channel — a
  generated scene could smuggle learner input out inside an image URL's query string — and
  a simulation has no legitimate need for them, so https: is gone.

  form-action and base-uri are pinned to 'none' to close the remaining navigation-based
  exfiltration paths.

  This is defence in depth, not the primary boundary: the frame is rendered with
  sandbox="allow-scripts" and WITHOUT allow-same-origin, so it already runs in an opaque
  origin with no access to app storage, cookies or DOM.
*/
export const SANDBOX_CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline'",
  "style-src 'unsafe-inline'",
  'img-src data:',
  "connect-src 'none'",
  "frame-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join('; ');

/*
  Assemble a complete, self-contained simulation document.

  Order matters: the CSP meta must precede any executable content, and the tutor runtime
  must be defined before the generated code that calls it.
*/
export function buildExplorableDocument(generatedBody, { title = 'Simulation' } = {}) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${SANDBOX_CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  html, body { height: 100%; margin: 0; padding: 0; box-sizing: border-box;
               background: var(--bg, transparent); color: var(--fg, inherit); }
  *, *::before, *::after { box-sizing: inherit; }
</style>
<script>${buildRuntimeScript()}</script>
</head>
<body>
${generatedBody}
</body>
</html>`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

/*
  Models are told not to emit fences or document scaffolding, but occasionally do anyway.
  Strip both rather than shipping a nested <html> into the frame.
*/
export function cleanGeneratedBody(raw) {
  let body = String(raw || '').trim();
  body = body.replace(/^```(?:html|HTML)?\s*/, '').replace(/\s*```$/, '');
  const bodyMatch = body.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  if (bodyMatch) return bodyMatch[1].trim();
  return body
    .replace(/<!DOCTYPE[^>]*>/gi, '')
    .replace(/<\/?html[^>]*>/gi, '')
    .replace(/<head[\s\S]*?<\/head>/gi, '')
    .trim();
}
