export type Theme = 'light' | 'dark';

/** localStorage mirror of the stored theme so pages can paint the right colours before storage loads. */
export const THEME_CACHE_KEY = 'anitube_theme';

export function systemTheme(): Theme {
  return typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark';
}

export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

export function cacheTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_CACHE_KEY, JSON.stringify(theme));
  } catch {
    /* storage unavailable: the stored value still applies after load */
  }
}

/** Synchronous first paint: last chosen theme if cached, otherwise the OS preference. */
export function applyInitialTheme(): void {
  let theme: Theme = systemTheme();
  try {
    const cached = JSON.parse(window.localStorage.getItem(THEME_CACHE_KEY) ?? 'null');
    if (isTheme(cached)) theme = cached;
  } catch {
    /* ignore */
  }
  applyTheme(theme);
}
