import type {
  OfficialChannel,
  PlaylistMapping,
  ScrobbleRecord,
  ScrobblerSettings,
  StoredAuth,
} from './types';
import { DEFAULT_OFFICIAL_CHANNELS } from './allowlist';

/**
 * Single source of truth for every piece of state. The dashboard, the background
 * service worker and the YouTube content script all read and write these keys, so a
 * change made in one place (e.g. disabling a channel) is picked up by the others.
 *
 * Inside the installed extension this is `chrome.storage.local`; in plain `vite dev`
 * it falls back to `localStorage` so the dashboard still works as a workbench.
 */
export const STORAGE_KEYS = {
  CHANNELS: 'anitube_channels',
  PLAYLIST_CACHE: 'anitube_playlist_cache',
  SCROBBLE_LOG: 'anitube_scrobble_log',
  SETTINGS: 'anitube_settings',
  AUTH: 'anitube_auth',
  LAST_VIEW: 'anitube_last_view',
  THEME: 'anitube_theme',
} as const;

export const DEFAULT_SETTINGS: ScrobblerSettings = {
  scrobbleThreshold: 0.8,
  aniListClientId: '',
  showToast: true,
  toastDurationMs: 8000,
};

export const MAX_LOG_ENTRIES = 60;

export interface StorageDefaults {
  [STORAGE_KEYS.CHANNELS]: OfficialChannel[];
  [STORAGE_KEYS.PLAYLIST_CACHE]: Record<string, PlaylistMapping>;
  [STORAGE_KEYS.SCROBBLE_LOG]: ScrobbleRecord[];
  [STORAGE_KEYS.SETTINGS]: ScrobblerSettings;
  [STORAGE_KEYS.AUTH]: StoredAuth | null;
}

export const STORAGE_DEFAULTS: StorageDefaults = {
  [STORAGE_KEYS.CHANNELS]: DEFAULT_OFFICIAL_CHANNELS,
  [STORAGE_KEYS.PLAYLIST_CACHE]: {},
  [STORAGE_KEYS.SCROBBLE_LOG]: [],
  [STORAGE_KEYS.SETTINGS]: DEFAULT_SETTINGS,
  [STORAGE_KEYS.AUTH]: null,
};

function hasExtensionStorage(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.storage?.local);
}

export const storage = {
  async get<T>(key: string): Promise<T | undefined> {
    if (hasExtensionStorage()) {
      const result = await chrome.storage.local.get(key);
      return result[key] as T | undefined;
    }
    try {
      const raw = window.localStorage.getItem(key);
      return raw === null ? undefined : (JSON.parse(raw) as T);
    } catch {
      return undefined;
    }
  },

  async set<T>(key: string, value: T): Promise<void> {
    if (hasExtensionStorage()) {
      await chrome.storage.local.set({ [key]: value });
      return;
    }
    window.localStorage.setItem(key, JSON.stringify(value));
  },

  async remove(key: string): Promise<void> {
    if (hasExtensionStorage()) {
      await chrome.storage.local.remove(key);
      return;
    }
    window.localStorage.removeItem(key);
  },

  /** Calls `cb` whenever `key` changes from any context. Returns an unsubscribe function. */
  subscribe<T>(key: string, cb: (value: T | undefined) => void): () => void {
    if (hasExtensionStorage()) {
      const listener = (
        changes: Record<string, chrome.storage.StorageChange>,
        area: string
      ) => {
        if (area === 'local' && key in changes) cb(changes[key].newValue as T | undefined);
      };
      chrome.storage.onChanged.addListener(listener);
      return () => chrome.storage.onChanged.removeListener(listener);
    }
    const listener = (event: StorageEvent) => {
      if (event.key !== key) return;
      try {
        cb(event.newValue === null ? undefined : (JSON.parse(event.newValue) as T));
      } catch {
        cb(undefined);
      }
    };
    window.addEventListener('storage', listener);
    return () => window.removeEventListener('storage', listener);
  },
};

/** Merge stored settings over defaults so newly added settings always have a value. */
export function withSettingsDefaults(stored: Partial<ScrobblerSettings> | undefined): ScrobblerSettings {
  return { ...DEFAULT_SETTINGS, ...(stored ?? {}) };
}

const queues = new Map<string, Promise<unknown>>();

/**
 * Atomic-ish read-modify-write. Updates to the same key are serialised within one
 * context and always start from the freshest stored value, so a background append to
 * the scrobble log is never clobbered by a stale copy held by the dashboard.
 */
export function updateStored<T>(key: string, fallback: T, fn: (current: T) => T): Promise<T> {
  const previous = queues.get(key) ?? Promise.resolve();
  const next = previous
    .catch(() => undefined)
    .then(async () => {
      const current = (await storage.get<T>(key)) ?? fallback;
      const updated = fn(current);
      await storage.set(key, updated);
      return updated;
    });
  queues.set(key, next);
  return next;
}
