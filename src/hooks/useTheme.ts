import { useCallback, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '../core/storage';
import { applyTheme, cacheTheme, isTheme, systemTheme, type Theme } from '../core/theme';
import { usePersistentState } from './usePersistentState';

/**
 * Light / dark theme shared by the dashboard and the toolbar popup. An explicit choice is
 * stored in the extension storage; until one is made the OS preference is followed.
 */
export function useTheme(): { theme: Theme; toggleTheme: () => void } {
  const [stored, setStored] = usePersistentState<Theme | null>(STORAGE_KEYS.THEME, null);
  const [system, setSystem] = useState<Theme>(systemTheme);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystem(query.matches ? 'dark' : 'light');
    query.addEventListener?.('change', onChange);
    return () => query.removeEventListener?.('change', onChange);
  }, []);

  const theme: Theme = isTheme(stored) ? stored : system;

  useEffect(() => {
    applyTheme(theme);
    if (isTheme(stored)) cacheTheme(stored);
  }, [theme, stored]);

  const toggleTheme = useCallback(() => {
    setStored(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setStored]);

  return { theme, toggleTheme };
}
