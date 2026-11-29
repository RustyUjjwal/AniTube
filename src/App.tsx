import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Database,
  Menu,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react';
import { undoAniListProgress } from './core/anilist';
import { DEFAULT_OFFICIAL_CHANNELS } from './core/allowlist';
import {
  DEFAULT_SETTINGS,
  STORAGE_KEYS,
  withSettingsDefaults,
} from './core/storage';
import { connectWithToken, signInWithAniList, signOut } from './core/auth';
import type {
  AniListViewer,
  OfficialChannel,
  PlaylistMapping,
  ScrobbleRecord,
  ScrobblerSettings,
  StoredAuth,
} from './core/types';
import { usePersistentState } from './hooks/usePersistentState';
import { ParserAndChannelsView } from './components/ParserAndChannelsView';
import { CacheAndLogView } from './components/CacheAndLogView';
import { AccountView } from './components/AccountView';
import { InstructionsView } from './components/InstructionsView';

type ActiveView = 'instructions' | 'account' | 'parser' | 'cache';

const NAV_ITEMS: Array<{
  id: ActiveView;
  label: string;
  breadcrumb: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'instructions', label: 'Instructions', breadcrumb: 'Instructions', icon: BookOpen },
  { id: 'account', label: 'Account & Settings', breadcrumb: 'Account & Settings', icon: User },
  {
    id: 'parser',
    label: 'Parser & Channels',
    breadcrumb: 'Parser & Channels',
    icon: SlidersHorizontal,
  },
  { id: 'cache', label: 'Cache & Scrobble Log', breadcrumb: 'Cache & Scrobble Log', icon: Database },
];

const VIEW_IDS = NAV_ITEMS.map((item) => item.id);
const isViewId = (value: unknown): value is ActiveView =>
  typeof value === 'string' && (VIEW_IDS as string[]).includes(value);

export default function App() {
  // The dashboard reopens on the tab you last used; a first visit lands on Instructions.
  const [storedView, setActiveView, viewLoaded] = usePersistentState<ActiveView>(
    STORAGE_KEYS.LAST_VIEW,
    'instructions'
  );
  const activeView: ActiveView = isViewId(storedView) ? storedView : 'instructions';
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // All state lives in the shared extension storage, so the background worker and the
  // YouTube content script see exactly what is edited here (and vice versa).
  const [channels, setChannels, channelsLoaded] = usePersistentState<OfficialChannel[]>(
    STORAGE_KEYS.CHANNELS,
    DEFAULT_OFFICIAL_CHANNELS
  );
  const [playlistCache, setPlaylistCache, cacheLoaded] = usePersistentState<
    Record<string, PlaylistMapping>
  >(STORAGE_KEYS.PLAYLIST_CACHE, {});
  const [scrobbleLog, setScrobbleLog, logLoaded] = usePersistentState<ScrobbleRecord[]>(
    STORAGE_KEYS.SCROBBLE_LOG,
    []
  );
  const [storedSettings, setStoredSettings, settingsLoaded] = usePersistentState<
    Partial<ScrobblerSettings>
  >(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  const [auth, , authLoaded] = usePersistentState<StoredAuth | null>(STORAGE_KEYS.AUTH, null);

  const settings = withSettingsDefaults(storedSettings);
  const viewer: AniListViewer | null = auth
    ? {
        id: auth.userId,
        name: auth.username,
        avatarUrl: auth.avatarUrl,
        siteUrl: `https://anilist.co/user/${encodeURIComponent(auth.username)}`,
      }
    : null;

  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!viewLoaded) return;
    const requested = window.location.hash.slice(1);
    if (isViewId(requested)) {
      setActiveView(requested);
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [viewLoaded, setActiveView]);

  const allLoaded = viewLoaded && channelsLoaded && cacheLoaded && logLoaded && settingsLoaded && authLoaded;

  const runAuth = async (action: () => Promise<unknown>) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await action();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'AniList sign-in failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignIn = () => runAuth(() => signInWithAniList(settings.aniListClientId));
  const handleConnectToken = (token: string) => runAuth(() => connectWithToken(token));
  const handleDisconnectAniList = () => {
    setAuthError(null);
    void signOut();
  };

  const handleCachePlaylist = (mapping: PlaylistMapping) => {
    setPlaylistCache((prev) => ({
      ...prev,
      [mapping.playlistId]: mapping,
    }));
  };

  const handleDeletePlaylistMapping = (playlistId: string) => {
    setPlaylistCache((prev) => {
      const next = { ...prev };
      delete next[playlistId];
      return next;
    });
  };

  const handleUndoScrobble = async (recordId: string): Promise<void> => {
    const target = scrobbleLog.find((r) => r.id === recordId);
    if (!target || target.status === 'undone') return;

    if (target.status === 'synced' && target.entryId && auth?.accessToken) {
      await undoAniListProgress({
        entryId: target.entryId,
        mediaId: target.mediaId,
        previousProgress: target.previousProgress,
        previousStatus: target.previousStatus,
        wasCreated: target.wasCreated,
        accessToken: auth.accessToken,
      });
    }

    setScrobbleLog((prev) =>
      prev.map((item) => (item.id === recordId ? { ...item, status: 'undone' } : item))
    );
  };

  const currentNav = NAV_ITEMS.find((item) => item.id === activeView) ?? NAV_ITEMS[0];
  const activeChannelCount = channels.filter((c) => c.enabled).length;
  const cachedSeriesCount = Object.keys(playlistCache).length;

  if (!allLoaded) {
    return <div className="min-h-screen bg-[#080A0F]" aria-busy="true" />;
  }

  return (
    <div className="min-h-screen bg-[#080A0F] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-white/[0.08] bg-[#0C1018]">
        <div className="h-16 px-6 flex items-center border-b border-white/[0.08]">
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
            AniTube Scrobbler
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1.5" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveView(item.id)}
                className={`relative w-full min-h-[42px] flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'text-sky-300' : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-bg"
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0 rounded-lg bg-sky-500/12 border border-sky-400/25 pointer-events-none"
                  />
                )}
                <Icon className="w-4 h-4 shrink-0 relative z-10" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Quiet Workspace Summary Footer */}
        <div className="p-5 border-t border-white/[0.08] space-y-2.5 text-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span>AniList Sync</span>
            <span className={viewer ? 'text-emerald-400 font-medium' : 'text-slate-200'}>
              {viewer ? viewer.name : 'Not connected'}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-400 tabular-nums">
            <span>Official Channels</span>
            <span className="font-mono text-slate-200">{activeChannelCount}</span>
          </div>
          <div className="flex items-center justify-between text-slate-400 tabular-nums">
            <span>Cached Playlists</span>
            <span className="font-mono text-slate-200">{cachedSeriesCount}</span>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-black/75 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-64 max-w-[82vw] bg-[#0C1018] border-r border-white/[0.08] flex flex-col z-10"
            >
              <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.08]">
                <span className="font-display text-base font-bold text-white">
                  AniTube Scrobbler
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex items-center justify-center w-10 h-10 text-slate-400 hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => {
                        setActiveView(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-sky-500/14 text-sky-300 border border-sky-400/25'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Contextual Breadcrumb on left + 1 Primary Action on right */}
        <header className="h-16 px-5 lg:px-8 border-b border-white/[0.08] bg-[#080A0F]/92 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 -ml-2 text-slate-300 hover:text-white rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-slate-500 whitespace-nowrap shrink-0 hidden sm:inline">
                Manifest V3 Extension
              </span>
              <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display text-base font-semibold text-slate-100 truncate">
                {currentNav.breadcrumb}
              </h1>
            </div>
          </div>

          {viewer ? (
            <a
              href={viewer.siteUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-100 bg-white/[0.08] hover:bg-white/[0.14] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {viewer.avatarUrl && (
                <img
                  src={viewer.avatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover"
                />
              )}
              {viewer.name}
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setActiveView('account')}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-sky-500 hover:bg-sky-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Connect AniList
            </button>
          )}
        </header>

        {/* Active View Viewport with Smooth Motion Transition */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-5 lg:px-8 py-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeView === 'parser' && (
                <ParserAndChannelsView
                  channels={channels}
                  onToggleChannel={(idx) =>
                    setChannels((prev) =>
                      prev.map((ch, i) => (i === idx ? { ...ch, enabled: !ch.enabled } : ch))
                    )
                  }
                  onAddChannel={(ch) => setChannels((prev) => [...prev, ch])}
                  onDeleteChannel={(idx) =>
                    setChannels((prev) => prev.filter((_, i) => i !== idx))
                  }
                  onCachePlaylist={handleCachePlaylist}
                />
              )}

              {activeView === 'cache' && (
                <CacheAndLogView
                  playlistCache={playlistCache}
                  scrobbleLog={scrobbleLog}
                  onUpdatePlaylistMapping={handleCachePlaylist}
                  onDeletePlaylistMapping={handleDeletePlaylistMapping}
                  onClearPlaylistCache={() => setPlaylistCache({})}
                  onUndoScrobble={handleUndoScrobble}
                  onClearScrobbleLog={() => setScrobbleLog([])}
                />
              )}

              {activeView === 'instructions' && (
                <InstructionsView onNavigate={(view) => setActiveView(view)} />
              )}

              {activeView === 'account' && (
                <AccountView
                  channels={channels}
                  settings={settings}
                  viewer={viewer}
                  authLoading={authLoading}
                  authError={authError}
                  playlistCache={playlistCache}
                  scrobbleLog={scrobbleLog}
                  onUpdateSettings={(partial) =>
                    setStoredSettings((prev) => ({ ...withSettingsDefaults(prev), ...partial }))
                  }
                  onSignIn={handleSignIn}
                  onConnectToken={handleConnectToken}
                  onDisconnectAniList={handleDisconnectAniList}
                  onUndoScrobble={handleUndoScrobble}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
