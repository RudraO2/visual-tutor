import { useEffect, useRef } from 'react';

// Fallback renderer for the 'custom_html' widget type — used only when the LLM couldn't
// fit a concept into the curated widget library. Hardened relative to the old
// VisualizationViewer: sandbox is "allow-scripts" ONLY (no allow-same-origin, which
// combined with allow-scripts is a known sandbox-escape-adjacent misconfiguration), and
// the server has already injected a restrictive CSP <meta> tag into the html string.
const FILL_HEIGHT_CSS = `
  html, body {
    height: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    box-sizing: border-box !important;
    display: flex !important;
    flex-direction: column !important;
  }
  body > *:first-child {
    flex-grow: 1 !important;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
`;

export default function CustomHtmlFrame({ params }) {
  const iframeRef = useRef(null);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return undefined;
    const handleLoad = () => {
      try {
        const doc = iframe.contentDocument;
        if (doc) {
          const style = doc.createElement('style');
          style.textContent = FILL_HEIGHT_CSS;
          doc.head.appendChild(style);
        }
      } catch {
        // Cross-origin-like access failure is expected/acceptable with a hardened sandbox.
      }
    };
    iframe.addEventListener('load', handleLoad);
    return () => iframe.removeEventListener('load', handleLoad);
  }, [params.html]);

  return (
    <div className="h-[420px] w-full overflow-hidden rounded-lg border border-ink-200 bg-surface">
      <iframe
        ref={iframeRef}
        srcDoc={params.html}
        title="Custom visualization"
        sandbox="allow-scripts"
        className="h-full w-full border-0"
      />
      {params.reason && <p className="sr-only">Fallback reason: {params.reason}</p>}
    </div>
  );
}
