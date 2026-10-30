import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const Ctx = createContext(null);
const KEY = 'daybook:theme'; // 'light' | 'dark' | 'system'

function readThemeMode() {
  if (typeof window === 'undefined') return 'system';
  try {
    // Migrate choices saved by the previous sidebar and mobile controls.
    const legacy = localStorage.getItem('theme');
    const saved = localStorage.getItem(KEY);
    if (['light', 'dark', 'system'].includes(saved)) return saved;
    if (legacy === 'light' || legacy === 'dark') return legacy;
    return ['light', 'dark', 'system'].includes(saved) ? saved : 'system';
  } catch { return 'system'; }
}

function applyTheme(mode) {
  const root = document.documentElement;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const shouldBeDark = mode === 'dark' || (mode === 'system' && prefersDark);

  if (shouldBeDark) root.classList.add('dark');
  else root.classList.remove('dark');

  root.dataset.theme = shouldBeDark ? 'dark' : 'light';
  root.style.colorScheme = shouldBeDark ? 'dark' : 'light';
  return shouldBeDark;
}

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState(readThemeMode);
  const [dark, setDark] = useState(() => mode === 'dark' || (
    mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches
  ));

  // Apply on mount + on mode change
  useEffect(() => {
    setDark(applyTheme(mode));
    try {
      localStorage.setItem(KEY, mode);
      localStorage.removeItem('theme');
    } catch { /* Keep the selected mode when storage is unavailable. */ }
  }, [mode]);

  // Follow OS changes when in system mode
  useEffect(() => {
    if (mode !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => setDark(applyTheme('system'));
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [mode]);

  useEffect(()=>{const sync=e=>{if(e.key===KEY&&['light','dark','system'].includes(e.newValue))setModeState(e.newValue)};window.addEventListener('storage',sync);return()=>window.removeEventListener('storage',sync)},[]);
  const setMode = useCallback((m) => { if(['light','dark','system'].includes(m))setModeState(m); }, []);
  const toggle = useCallback(() => {
    setModeState(prev => {
      if (prev === 'light') return 'dark';
      if (prev === 'dark') return 'system';
      return 'light';
    });
  }, []);

  return (
    <Ctx.Provider value={{ mode, setMode, toggle, dark }}>
      {children}
    </Ctx.Provider>
  );
}

export const useTheme = () => useContext(Ctx);
