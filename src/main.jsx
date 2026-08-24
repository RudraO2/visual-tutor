// src/main.jsx
import React, { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './index.css'; // Global styles
import ErrorBoundary from './ErrorBoundary.jsx';

// App pulls in reactflow, two LLM SDKs, dagre and katex — landing-page
// visitors shouldn't pay for any of that until they actually navigate in.
const App = lazy(() => import('./App.jsx'));
const LandingPage = lazy(() => import('./LandingPage.jsx'));

const RouteFallback = () => (
  <div className="route-loading-fallback" role="status" aria-live="polite">
    Loading…
  </div>
);

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary
      fallbackTitle="Visual Tutor hit a snag"
      fallbackMessage="Please try again — if the problem persists, refreshing the page usually clears it."
    >
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/app" element={<App />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
);
