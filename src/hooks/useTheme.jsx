import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loadString, saveString } from '../lib/storage';

const KEY = 'ford-theme';
const MODES = ['light', 'dark', 'system'];
const Ctx = createContext(null);
const mq = () => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null);

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState(() => { const m = loadString(KEY, 'system'); return MODES.includes(m) ? m : 'system'; });
  const [systemDark, setSystemDark] = useState(() => Boolean(mq()?.matches));

  useEffect(() => {
    const q = mq();
    if (!q) return undefined;
    const onChange = e => setSystemDark(e.matches);
    q.addEventListener?.('change', onChange);
    return () => q.removeEventListener?.('change', onChange);
  }, []);

  const resolved = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', resolved === 'dark');
    root.style.colorScheme = resolved;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved === 'dark' ? '#0f172a' : '#4f46e5');
  }, [resolved]);

  const setMode = useCallback(m => {
    if (!MODES.includes(m)) return;
    const root = document.documentElement;
    root.classList.add('theme-transition');
    window.setTimeout(() => root.classList.remove('theme-transition'), 400);
    saveString(KEY, m);
    setModeState(m);
  }, []);

  const value = useMemo(() => ({ mode, resolved, setMode }), [mode, resolved, setMode]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useTheme = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTheme doit être utilisé dans <ThemeProvider>');
  return v;
};
