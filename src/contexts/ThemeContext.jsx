import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const Ctx = createContext(null);
const KEY = 'daybook:theme'; // 'light' | 'dark' | 'system'

function applyTheme(mode) {
  const root = document.documentElement;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const shouldBeDark = mode === 'dark' || (mode === 'system' && prefersDark);

  if (shouldBeDark) root.classList.add('dark');
  else root.classList.remove('dark');

  root.style.colorScheme = shouldBeDark ? 'dark' : 'light';
}

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState(() => {
    if (typeof window === 'undefined') return 'system';
    return localStorage.getItem(KEY) || 'system';
  });

  // Apply on mount + on mode change
  useEffect(() => {
    applyTheme(mode);
    localStorage.setItem(KEY, mode);
  }, [mode]);

  // Follow OS changes when in system mode
  useEffect(() => {
    if (mode !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => applyTheme('system');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [mode]);

  const setMode = useCallback((m) => setModeState(m), []);
  const toggle = useCallback(() => {
    setModeState(prev => {
      if (prev === 'light') return 'dark';
      if (prev === 'dark') return 'system';
      return 'light';
    });
  }, []);

  return (
    <Ctx.Provider value={{ mode, setMode, toggle }}>
      {children}
    </Ctx.Provider>
  );
}

export const useTheme = () => useContext(Ctx);
