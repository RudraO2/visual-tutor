import { useCallback, useEffect, useState } from 'react';

const KEY = 'visual-tutor:theme';
const MODES = ['system', 'light', 'dark'];

/*
  Theme is dark-first with an explicit override. 'system' removes the data-theme attribute
  entirely so the prefers-color-scheme block in theme.css takes over; the explicit modes
  stamp the attribute so the toggle wins in both directions.
*/
export function useTheme() {
  const [mode, setMode] = useState(() => {
    try {
      const stored = localStorage.getItem(KEY);
      return MODES.includes(stored) ? stored : 'system';
    } catch {
      return 'system';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (mode === 'system') delete root.dataset.theme;
    else root.dataset.theme = mode;
    try {
      localStorage.setItem(KEY, mode);
    } catch {
      /* storage disabled */
    }
  }, [mode]);

  const cycle = useCallback(() => {
    setMode((m) => MODES[(MODES.indexOf(m) + 1) % MODES.length]);
  }, []);

  return { mode, setMode, cycle };
}
