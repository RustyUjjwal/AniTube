import React, { useState } from 'react';
import { LayoutDashboard, Undo2 } from 'lucide-react';
import { DEFAULT_OFFICIAL_CHANNELS } from '../core/allowlist';
import { DEFAULT_SETTINGS, STORAGE_KEYS, withSettingsDefaults } from '../core/storage';
import type {
  ExtensionMessage,
  OfficialChannel,
  PlaylistMapping,
  ScrobbleRecord,
  ScrobblerSettings,
  StoredAuth,
} from '../core/types';
import { usePersistentState } from '../hooks/usePersistentState';
import { useTheme } from '../hooks/useTheme';

/** Toolbar popup: quick status + recent scrobbles, with a button into the full dashboard. */
export default function Popup() {
  useTheme();
  const [log, , logLoaded] = usePersistentState<ScrobbleRecord[]>(STORAGE_KEYS.SCROBBLE_LOG, []);
  const [auth, , authLoaded] = usePersistentState<StoredAuth | null>(STORAGE_KEYS.AUTH, null);
  const [channels] = usePersistentState<OfficialChannel[]>(
    STORAGE_KEYS.CHANNELS,
    DEFAULT_OFFICIAL_CHANNELS
  );
  const [cache] = usePersistentState<Record<string, PlaylistMapping>>(
    STORAGE_KEYS.PLAYLIST_CACHE,
    {}
  );
  const [storedSettings] = usePersistentState<Partial<ScrobblerSettings>>(
    STORAGE_KEYS.SETTINGS,
    DEFAULT_SETTINGS
  );
  const [undoingId, setUndoingId] = useState<string | null>(null);
  const [undoError, setUndoError] = useState<string | null>(null);

  const settings = withSettingsDefaults(storedSettings);

  const openDashboard = () => {
    void chrome.runtime.openOptionsPage();
    window.close();
  };

  const undo = (recordId: string) => {
    setUndoingId(recordId);
    setUndoError(null);
    const message: ExtensionMessage = { type: 'UNDO_SCROBBLE', payload: { recordId } };
    chrome.runtime.sendMessage(message, (resp?: { ok: boolean; error?: string }) => {
      setUndoingId(null);
      if (!resp?.ok) setUndoError(resp?.error ?? 'Undo failed.');
    });
  };

  if (!logLoaded || !authLoaded) return <div className="w-[360px] h-24" aria-busy="true" />;

  return (
    <div className="w-[360px] bg-app-bg">
      <div className="px-4 py-3.5 border-b border-app-border flex items-center justify-between gap-2">
        <span className="text-sm font-display font-bold text-app-heading tracking-tight">
          AniTube Scrobbler
        </span>
        <button
          type="button"
          onClick={openDashboard}
          className="inline-flex items-center gap-1.5 min-h-[32px] px-3 py-1 text-xs font-semibold text-app-on-accent bg-app-accent hover:bg-app-accent-hover rounded-md cursor-pointer whitespace-nowrap shrink-0"
        >
          <LayoutDashboard className="w-3.5 h-3.5" />
          Dashboard
        </button>
      </div>

      <div className="px-4 py-2.5 border-b border-app-border text-xs text-app-text-muted tabular-nums">
        {auth ? (
          <>
            Signed in as <span className="text-app-success font-medium">{auth.username}</span>
          </>
        ) : (
          'Not signed in — connect AniList in the dashboard'
        )}
        <span className="mx-1.5 text-app-text-faint">·</span>
        {Object.keys(cache).length} playlists cached
      </div>

      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between text-xs text-app-text-muted">
          <span className="font-medium text-app-text">Recent Scrobbles</span>
          <span className="font-mono tabular-nums">
            {Math.round(settings.scrobbleThreshold * 100)}% rule
          </span>
        </div>

        {log.length === 0 ? (
          <p className="text-xs text-app-text-muted leading-relaxed py-3">
            Watch an episode on an allowlisted channel to scrobble automatically.
          </p>
        ) : (
          <div className="divide-y divide-app-border max-h-56 overflow-y-auto">
            {log.slice(0, 4).map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-app-heading truncate">{item.mediaTitle}</p>
                  <p className="text-[11px] text-app-text-muted tabular-nums mt-0.5">
                    Ep {item.episodeNumber} · {item.channelName} ·{' '}
                    <span
                      className={
                        item.status === 'undone'
                          ? 'text-app-warning'
                          : item.status === 'synced'
                          ? 'text-app-success'
                          : 'text-app-accent'
                      }
                    >
                      {item.status}
                    </span>
                  </p>
                </div>
                {item.status !== 'undone' && (
                  <button
                    type="button"
                    onClick={() => undo(item.id)}
                    disabled={undoingId === item.id}
                    className="inline-flex items-center justify-center w-8 h-8 text-app-text-muted hover:text-app-heading bg-app-surface-hover hover:bg-app-border disabled:opacity-50 rounded-md cursor-pointer shrink-0"
                    title="Undo scrobble"
                    aria-label={`Undo ${item.mediaTitle} episode ${item.episodeNumber}`}
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        {undoError && <p className="text-xs text-app-error">{undoError}</p>}

        <div className="pt-3 border-t border-app-border flex items-center justify-between text-[11px] text-app-text-muted">
          <span>Allowlist guard</span>
          <span className="font-mono text-app-text tabular-nums">
            {channels.filter((c) => c.enabled).length} official channels
          </span>
        </div>
      </div>
    </div>
  );
}
