// src/main.jsx (Updated)
import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './index.css'; // Global styles
import App from './App.jsx';
// Dev-only route for visually QA-ing all 8 widgets with fixture data (see src/dev/WidgetGallery.jsx).
// This import (and the route below) are dead code in production: Vite inlines
// import.meta.env.DEV to `false` there, so Rollup drops both the branch and the import.
import WidgetGallery from './dev/WidgetGallery.jsx';
import StageGallery from './dev/StageGallery.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        {/* The app's empty state is the landing page — no gate, so /app deep-links work. */}
        <Route path="/" element={<App />} />
        <Route path="/app" element={<App />} />
        {import.meta.env.DEV && <Route path="/dev/widgets" element={<WidgetGallery />} />}
        {import.meta.env.DEV && <Route path="/dev/stage" element={<StageGallery />} />}
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);