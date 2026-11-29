import React, { useMemo, useState } from 'react';
import { ExternalLink, RefreshCw, Search, Trash2, Undo2, X } from 'lucide-react';
import { getDisplayTitle, searchAniListByQuery } from '../core/anilist';
import type { AniListMedia, PlaylistMapping, ScrobbleRecord } from '../core/types';

interface CacheAndLogViewProps {
  playlistCache: Record<string, PlaylistMapping>;
  scrobbleLog: ScrobbleRecord[];
  onUpdatePlaylistMapping: (mapping: PlaylistMapping) => void;
  onDeletePlaylistMapping: (playlistId: string) => void;
  onClearPlaylistCache: () => void;
  onUndoScrobble: (recordId: string) => Promise<void>;
  onClearScrobbleLog: () => void;
}

function formatTimestamp(ts: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}

export const CacheAndLogView: React.FC<CacheAndLogViewProps> = ({
  playlistCache,
  scrobbleLog,
  onUpdatePlaylistMapping,
  onDeletePlaylistMapping,
  onClearPlaylistCache,
  onUndoScrobble,
  onClearScrobbleLog,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [logFilter, setLogFilter] = useState<'all' | 'active' | 'undone'>('all');
  const [undoingId, setUndoingId] = useState<string | null>(null);
  const [remappingPlaylistId, setRemappingPlaylistId] = useState<string | null>(null);
  const [remapQuery, setRemapQuery] = useState<string>('');
  const [remapResults, setRemapResults] = useState<AniListMedia[]>([]);
  const [remapLoading, setRemapLoading] = useState<boolean>(false);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const allCacheEntries = useMemo(
    () => Object.values(playlistCache).sort((a, b) => b.cachedAt - a.cachedAt),
    [playlistCache]
  );

  const filteredCacheEntries = useMemo(() => {
    if (!normalizedSearch) return allCacheEntries;
    return allCacheEntries.filter(
      (entry) =>
        entry.mediaTitle.toLowerCase().includes(normalizedSearch) ||
        entry.playlistId.toLowerCase().includes(normalizedSearch) ||
        entry.channelName.toLowerCase().includes(normalizedSearch) ||
        String(entry.mediaId).includes(normalizedSearch)
    );
  }, [allCacheEntries, normalizedSearch]);

  const filteredLog = useMemo(() => {
    return scrobbleLog.filter((rec) => {
      if (logFilter === 'active' && rec.status === 'undone') return false;
      if (logFilter === 'undone' && rec.status !== 'undone') return false;
      if (!normalizedSearch) return true;
      return (
        rec.mediaTitle.toLowerCase().includes(normalizedSearch) ||
        rec.videoTitle.toLowerCase().includes(normalizedSearch) ||
        rec.channelName.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [scrobbleLog, logFilter, normalizedSearch]);

  const activeCount = scrobbleLog.filter((r) => r.status !== 'undone').length;
  const undoneCount = scrobbleLog.filter((r) => r.status === 'undone').length;

  const handleOpenRemap = async (entry: PlaylistMapping) => {
    setRemappingPlaylistId(entry.playlistId);
    setRemapQuery(entry.mediaTitle);
    setRemapLoading(true);
    try {
      const results = await searchAniListByQuery(entry.mediaTitle, 6);
      setRemapResults(results);
    } catch {
      setRemapResults([]);
    } finally {
      setRemapLoading(false);
    }
  };

  const handleRunRemapSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remapQuery.trim()) return;
    setRemapLoading(true);
    try {
      const results = await searchAniListByQuery(remapQuery, 6);
      setRemapResults(results);
    } catch {
      setRemapResults([]);
    } finally {
      setRemapLoading(false);
    }
  };

  const handleApplyRemap = (media: AniListMedia) => {
    if (!remappingPlaylistId) return;
    const existing = playlistCache[remappingPlaylistId];
    if (!existing) return;
    onUpdatePlaylistMapping({
      ...existing,
      mediaId: media.id,
      mediaTitle: getDisplayTitle(media),
      coverImage: media.coverImage.medium,
      totalEpisodes: media.episodes,
      siteUrl: media.siteUrl,
      cachedAt: Date.now(),
      source: 'manual',
    });
    setRemappingPlaylistId(null);
  };

  const handleUndo = async (id: string) => {
    setUndoingId(id);
    try {
      await onUndoScrobble(id);
    } finally {
      setUndoingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Unboxed Summary Strip + Global Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div className="grid grid-cols-3 gap-6 sm:gap-10">
          <div>
            <span className="text-xs text-slate-400 block">Cached Playlists</span>
            <span className="text-2xl font-display font-bold text-slate-100 tabular-nums mt-0.5 block">
              {allCacheEntries.length}
            </span>
          </div>
          <div className="border-l border-white/[0.08] pl-6">
            <span className="text-xs text-slate-400 block">Scrobbled Episodes</span>
            <span className="text-2xl font-display font-bold text-emerald-400 tabular-nums mt-0.5 block">
              {activeCount}
            </span>
          </div>
          <div className="border-l border-white/[0.08] pl-6">
            <span className="text-xs text-slate-400 block">Undone Rollbacks</span>
            <span className="text-2xl font-display font-bold text-amber-400 tabular-nums mt-0.5 block">
              {undoneCount}
            </span>
          </div>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search playlists, series, or channels…"
            aria-label="Search playlist cache and scrobble history"
            className="w-full min-h-[42px] pl-10 pr-4 py-2 text-xs bg-[#10141E] border border-white/[0.1] rounded-lg text-slate-100 focus:border-sky-400"
          />
        </div>
      </div>

      {/* Section 1: Playlist ID -> AniList Media ID Cache */}
      <section className="bg-[#10141E] border border-white/[0.08] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Playlist-to-AniList Cache (chrome.storage.local)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Maps each YouTube playlist ID to an AniList Media ID so Page.media search runs once per series.
            </p>
          </div>
          {allCacheEntries.length > 0 && (
            <button
              type="button"
              onClick={onClearPlaylistCache}
              className="min-h-[38px] px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-[#0B0E16] border border-white/[0.1] hover:border-white/[0.2] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Clear Cache
            </button>
          )}
        </div>

        {filteredCacheEntries.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-200">
              {allCacheEntries.length === 0
                ? 'No cached playlist mappings yet'
                : 'No cached playlists match your search'}
            </p>
            <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
              {allCacheEntries.length === 0
                ? 'Scrobble an episode on YouTube or cache a series from the Parser tab to populate the playlist map.'
                : 'Try clearing the search query to inspect all cached series.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.07] text-xs text-slate-400 bg-[#0C1018]">
                  <th className="py-3 px-6 font-medium">YouTube Playlist ID</th>
                  <th className="py-3 px-4 font-medium">AniList Series</th>
                  <th className="py-3 px-4 font-medium text-right">Media ID</th>
                  <th className="py-3 px-4 font-medium">Channel · Source</th>
                  <th className="py-3 px-4 font-medium text-right">Cached</th>
                  <th className="py-3 px-6 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {filteredCacheEntries.map((entry) => (
                  <tr key={entry.playlistId} className="hover:bg-white/[0.025] transition-colors">
                    <td className="py-3.5 px-6 font-mono text-xs text-slate-300 whitespace-nowrap">
                      {entry.playlistId}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        {entry.coverImage ? (
                          <img
                            src={entry.coverImage}
                            alt={entry.mediaTitle}
                            referrerPolicy="no-referrer"
                            className="w-7 h-10 rounded object-cover shrink-0 border border-white/10"
                          />
                        ) : (
                          <div className="w-7 h-10 rounded bg-slate-800 shrink-0" />
                        )}
                        <a
                          href={entry.siteUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-medium text-slate-100 hover:text-sky-300 inline-flex items-center gap-1.5"
                        >
                          <span>{entry.mediaTitle}</span>
                          <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                        </a>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-sky-300 tabular-nums whitespace-nowrap">
                      {entry.mediaId}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-400 whitespace-nowrap">
                      {entry.channelName} ·{' '}
                      {entry.source === 'manual' ? 'Manual override' : 'Auto matched'}
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs text-slate-400 tabular-nums whitespace-nowrap">
                      {formatTimestamp(entry.cachedAt)}
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenRemap(entry)}
                          className="min-h-[34px] px-2.5 text-xs font-medium text-sky-400 hover:text-sky-300 cursor-pointer"
                        >
                          Remap
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePlaylistMapping(entry.playlistId)}
                          aria-label={`Delete mapping for ${entry.mediaTitle}`}
                          className="inline-flex items-center justify-center w-8 h-8 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Inline Remap Drawer */}
        {remappingPlaylistId && (
          <div className="p-5 border-t border-white/[0.08] bg-[#0C1018] space-y-3.5">
            <div className="flex items-center justify-between gap-4">
              <div className="text-xs text-slate-300">
                Remap playlist <span className="font-mono text-sky-300">{remappingPlaylistId}</span>
              </div>
              <button
                type="button"
                onClick={() => setRemappingPlaylistId(null)}
                className="w-8 h-8 inline-flex items-center justify-center text-slate-400 hover:text-white rounded-lg cursor-pointer"
                aria-label="Close remap panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRunRemapSearch} className="flex gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={remapQuery}
                  onChange={(e) => setRemapQuery(e.target.value)}
                  placeholder="Search AniList for the correct series…"
                  className="w-full min-h-[40px] pl-10 pr-3 py-2 text-xs bg-[#0B0E16] border border-white/[0.1] rounded-lg text-slate-100 focus:border-sky-400"
                />
              </div>
              <button
                type="submit"
                className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-sky-500 hover:bg-sky-400 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                Search AniList
              </button>
            </form>
            {remapLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5" aria-busy="true">
                {[0, 1, 2].map((s) => (
                  <div
                    key={s}
                    className="h-16 rounded-lg bg-white/[0.05] animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {remapResults.map((cand) => (
                  <button
                    key={cand.id}
                    type="button"
                    onClick={() => handleApplyRemap(cand)}
                    className="p-2.5 rounded-lg bg-[#0B0E16] hover:bg-white/[0.06] border border-white/[0.08] text-left flex items-center gap-3 transition-colors cursor-pointer"
                  >
                    {cand.coverImage.medium ? (
                      <img
                        src={cand.coverImage.medium}
                        alt={getDisplayTitle(cand)}
                        referrerPolicy="no-referrer"
                        className="w-8 h-11 rounded object-cover shrink-0 border border-white/10"
                      />
                    ) : (
                      <div className="w-8 h-11 rounded bg-slate-800 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-100 truncate">
                        {getDisplayTitle(cand)}
                      </p>
                      <p className="text-[11px] font-mono text-slate-400 tabular-nums mt-0.5">
                        ID {cand.id} · {cand.seasonYear ?? 'TBA'} · {cand.episodes ?? '?'} eps
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Section 2: Scrobble History Ledger */}
      <section className="bg-[#10141E] border border-white/[0.08] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100">Scrobble Activity Log</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Complete history of SaveMediaListEntry progress updates with one-click Undo rollback.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div
              className="flex items-center gap-1 p-1 bg-[#0B0E16] border border-white/[0.08] rounded-lg"
              role="group"
              aria-label="Filter scrobble records by status"
            >
              {(['all', 'active', 'undone'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  aria-pressed={logFilter === tab}
                  onClick={() => setLogFilter(tab)}
                  className={`min-h-[32px] px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    logFilter === tab
                      ? 'bg-white/[0.12] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab === 'all' ? 'All' : tab === 'active' ? 'Scrobbled' : 'Undone'}
                </button>
              ))}
            </div>
            {scrobbleLog.length > 0 && (
              <button
                type="button"
                onClick={onClearScrobbleLog}
                className="min-h-[38px] px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-[#0B0E16] border border-white/[0.1] hover:border-white/[0.2] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Clear Log
              </button>
            )}
          </div>
        </div>

        {filteredLog.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-200">No scrobble records found</p>
            <p className="text-xs text-slate-400 mt-1">
              Watch an episode past your scrobble threshold on an allowlisted channel to record an entry here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.07] text-xs text-slate-400 bg-[#0C1018]">
                  <th className="py-3 px-6 font-medium">Series</th>
                  <th className="py-3 px-4 font-medium">Channel</th>
                  <th className="py-3 px-4 font-medium text-right">Progress Delta</th>
                  <th className="py-3 px-4 font-medium text-right">Triggered At</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-6 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {filteredLog.map((rec) => (
                  <tr key={rec.id} className="hover:bg-white/[0.025] transition-colors">
                    <td className="py-3.5 px-6">
                      <div className="font-medium text-slate-100">{rec.mediaTitle}</div>
                      <div className="text-xs text-slate-500 truncate max-w-xs mt-0.5">
                        {rec.videoTitle}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-300 whitespace-nowrap">
                      {rec.channelName}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-200 tabular-nums whitespace-nowrap">
                      Ep {rec.previousProgress} → Ep {rec.episodeNumber}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap">
                      {(rec.progressRatioAtTrigger * 100).toFixed(0)}% ·{' '}
                      {formatTimestamp(rec.timestamp)}
                    </td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      {rec.status === 'synced' ? (
                        <span className="text-emerald-400 font-medium">Synced to AniList</span>
                      ) : (
                        <span className="text-amber-400 font-medium">Undone</span>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      {rec.status !== 'undone' ? (
                        <button
                          type="button"
                          onClick={() => handleUndo(rec.id)}
                          disabled={undoingId === rec.id}
                          className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#0B0E16] hover:bg-white/[0.08] border border-white/[0.12] rounded-lg transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                        >
                          {undoingId === rec.id ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Undo2 className="w-3.5 h-3.5" />
                          )}
                          {undoingId === rec.id ? 'Undoing…' : 'Undo'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-500">Reverted</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
