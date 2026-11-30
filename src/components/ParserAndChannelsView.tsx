import React, { useEffect, useMemo, useState } from 'react';
import { Check, ExternalLink, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { getDisplayTitle, searchAniListAnime } from '../core/anilist';
import { parseYouTubeAnimeTitle } from '../core/titleParser';
import type { AniListMedia, OfficialChannel, PlaylistMapping } from '../core/types';

interface ParserAndChannelsViewProps {
  channels: OfficialChannel[];
  onToggleChannel: (index: number) => void;
  onAddChannel: (channel: OfficialChannel) => void;
  onDeleteChannel: (index: number) => void;
  onCachePlaylist: (mapping: PlaylistMapping) => void;
}

export const ParserAndChannelsView: React.FC<ParserAndChannelsViewProps> = ({
  channels,
  onToggleChannel,
  onAddChannel,
  onDeleteChannel,
  onCachePlaylist,
}) => {
  const [titleInput, setTitleInput] = useState<string>('');
  const [candidates, setCandidates] = useState<AniListMedia[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNoticeId, setSavedNoticeId] = useState<number | null>(null);

  const [channelFilter, setChannelFilter] = useState<string>('');
  const [newName, setNewName] = useState<string>('');
  const [newChannelId, setNewChannelId] = useState<string>('');
  const [newHandle, setNewHandle] = useState<string>('');
  const [newRegion, setNewRegion] = useState<string>('Global');
  const [formError, setFormError] = useState<string | null>(null);

  const parsed = useMemo(() => parseYouTubeAnimeTitle(titleInput), [titleInput]);

  useEffect(() => {
    let cancelled = false;
    if (parsed.isNonEpisode || !parsed.searchQuery) {
      setCandidates([]);
      setError(null);
      return;
    }

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const results = await searchAniListAnime(parsed, 6);
        if (!cancelled) setCandidates(results);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'AniList GraphQL query failed');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [parsed]);

  const filteredChannels = useMemo(() => {
    const q = channelFilter.trim().toLowerCase();
    return channels
      .map((channel, originalIndex) => ({ channel, originalIndex }))
      .filter(({ channel }) => {
        if (!q) return true;
        return (
          channel.name.toLowerCase().includes(q) ||
          channel.id.toLowerCase().includes(q) ||
          channel.handle.toLowerCase().includes(q) ||
          channel.region.toLowerCase().includes(q)
        );
      });
  }, [channels, channelFilter]);

  const handleSaveDemoCache = (media: AniListMedia) => {
    const slug = parsed.cleanedTitle.replace(/[^a-z0-9]/gi, '').slice(0, 12) || 'Series';
    onCachePlaylist({
      playlistId: `PL_${slug}_${media.id}`,
      mediaId: media.id,
      mediaTitle: getDisplayTitle(media),
      coverImage: media.coverImage.medium,
      totalEpisodes: media.episodes,
      siteUrl: media.siteUrl,
      channelName: 'Parser Lab',
      cachedAt: Date.now(),
      source: 'manual',
    });
    setSavedNoticeId(media.id);
    window.setTimeout(() => setSavedNoticeId(null), 2000);
  };

  const handleCreateChannel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setFormError('Channel name is required.');
      return;
    }
    if (!newChannelId.trim() && !newHandle.trim()) {
      setFormError('Provide a YouTube Channel ID (UC…) or @handle.');
      return;
    }
    setFormError(null);
    onAddChannel({
      id: newChannelId.trim(),
      name: newName.trim(),
      handle: newHandle.trim()
        ? newHandle.trim().startsWith('@')
          ? newHandle.trim()
          : `@${newHandle.trim()}`
        : '',
      region: newRegion.trim() || 'Global',
      enabled: true,
      verifiedDefault: false,
    });
    setNewName('');
    setNewChannelId('');
    setNewHandle('');
    setNewRegion('Global');
  };

  return (
    <div className="space-y-8">
      {/* Section 1: Regex Title Parser & Live AniList Page.media Tester */}
      <section className="bg-app-surface border border-app-border rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-app-border flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-app-heading">
              Title Parser & Live AniList Matcher
            </h2>
            <p className="text-xs text-app-text-muted mt-0.5">
              Inspect regex extraction for official channel titles and verify live AniList Page.media ranking.
            </p>
          </div>
          <span className="text-xs font-mono text-app-text-muted">graphql.anilist.co</span>
        </div>

        <div className="p-6 space-y-6">
          {/* Title input */}
          <div className="space-y-3">
            <label className="block">
              <span className="sr-only">YouTube video title to parse</span>
              <div className="relative">
                <Search className="w-4 h-4 text-app-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="Paste any YouTube anime episode title…"
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 text-sm bg-app-bg border border-app-border rounded-lg text-app-heading focus:border-app-accent"
                />
              </div>
            </label>
          </div>

          {/* Extracted Fields Strip (no nested boxes, clean hairline separators) */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 py-4 border-y border-app-border">
            <div className="col-span-2 md:col-span-2">
              <span className="text-xs text-app-text-muted block">Cleaned Series Title</span>
              <span className="text-sm font-semibold text-app-heading mt-1 block">
                {parsed.cleanedTitle || '—'}
              </span>
            </div>
            <div>
              <span className="text-xs text-app-text-muted block">Episode Number</span>
              <span className="text-sm font-mono font-semibold text-app-accent tabular-nums mt-1 block">
                {parsed.episodeNumber !== null ? `Ep ${parsed.episodeNumber}` : 'Ignored'}
              </span>
            </div>
            <div>
              <span className="text-xs text-app-text-muted block">Season / Part Hint</span>
              <span className="text-sm font-mono text-app-text tabular-nums mt-1 block">
                {parsed.seasonHint ? `Season ${parsed.seasonHint}` : 'Default (S1)'}
                {parsed.partHint ? ` · Pt ${parsed.partHint}` : ''}
              </span>
            </div>
            <div>
              <span className="text-xs text-app-text-muted block">Regex Rule · Track</span>
              <span className="text-xs font-mono text-app-text mt-1 block">
                {parsed.matchedPattern}
                {parsed.languageTag ? ` · ${parsed.languageTag}` : ''}
              </span>
            </div>
          </div>

          {/* Live AniList GraphQL Results */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-xs font-semibold text-app-text">
                AniList Page.media Candidates
                {parsed.searchQuery ? (
                  <span className="font-normal font-mono text-app-text-muted ml-2">
                    search: "{parsed.searchQuery}"
                  </span>
                ) : null}
              </h3>
              {loading && (
                <span className="inline-flex items-center gap-1.5 text-xs text-app-accent">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Querying AniList…
                </span>
              )}
            </div>

            {!titleInput.trim() ? (
              <div className="py-8 text-center border border-app-border rounded-xl bg-app-bg text-xs text-app-text-muted">
                Paste a YouTube episode title above to see how it is parsed and matched on AniList.
              </div>
            ) : parsed.isNonEpisode ? (
              <div className="py-8 text-center border border-app-border rounded-xl bg-app-bg">
                <p className="text-sm font-medium text-app-warning">Non-episode upload ignored</p>
                <p className="text-xs text-app-text-muted mt-1 max-w-md mx-auto">
                  {parsed.nonEpisodeReason}. Trailers, PVs, and creditless theme videos are filtered out before hitting AniList.
                </p>
              </div>
            ) : error ? (
              <div className="py-5 px-4 border border-app-error/30 rounded-xl bg-app-error/10 text-xs text-app-error">
                {error}
              </div>
            ) : loading && candidates.length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5" aria-busy="true">
                {[0, 1, 2].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="p-3.5 rounded-xl bg-app-bg border border-app-border flex gap-3"
                  >
                    <div className="w-12 h-16 rounded-md bg-app-border animate-pulse shrink-0" />
                    <div className="flex-1 space-y-2 py-1">
                      <div className="h-3.5 w-4/5 rounded bg-app-border animate-pulse" />
                      <div className="h-3 w-1/2 rounded bg-app-border animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            ) : candidates.length === 0 ? (
              <div className="py-8 text-center border border-app-border rounded-xl bg-app-bg text-xs text-app-text-muted">
                No AniList entries matched this search query.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {candidates.map((media, idx) => (
                  <div
                    key={media.id}
                    className={`p-3.5 rounded-xl bg-app-bg border transition-colors flex gap-3.5 ${
                      idx === 0 ? 'border-app-accent/45' : 'border-app-border hover:border-app-border-strong'
                    }`}
                  >
                    {media.coverImage.medium ? (
                      <img
                        src={media.coverImage.medium}
                        alt={getDisplayTitle(media)}
                        referrerPolicy="no-referrer"
                        className="w-12 h-16 rounded-md object-cover shrink-0 border border-app-border"
                      />
                    ) : (
                      <div className="w-12 h-16 rounded-md bg-app-surface-hover shrink-0" />
                    )}
                    <div className="min-w-0 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-1.5">
                          <a
                            href={media.siteUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-semibold text-app-heading hover:text-app-accent line-clamp-2 leading-snug"
                          >
                            {getDisplayTitle(media)}
                          </a>
                          <ExternalLink className="w-3.5 h-3.5 text-app-text-muted shrink-0 mt-0.5" />
                        </div>
                        <p className="text-[11px] text-app-text-muted mt-1 tabular-nums">
                          {media.format ?? 'ANIME'} · {media.seasonYear ?? 'TBA'} ·{' '}
                          {media.episodes ? `${media.episodes} eps` : '? eps'}
                        </p>
                      </div>
                      <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-app-border">
                        <span className="text-[11px] font-mono text-app-text-muted tabular-nums">
                          ID {media.id}
                          {idx === 0 ? ' · Top match' : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSaveDemoCache(media)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-app-accent hover:text-app-accent cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {savedNoticeId === media.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-app-success" />
                              <span className="text-app-success">Cached</span>
                            </>
                          ) : (
                            'Cache mapping'
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 2: Official YouTube Channel Allowlist */}
      <section className="bg-app-surface border border-app-border rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-app-border flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-app-heading">
              Official YouTube Channel Allowlist
            </h2>
            <p className="text-xs text-app-text-muted mt-0.5">
              Content script stays inactive unless ytInitialPlayerResponse or the DOM matches an enabled channel.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-app-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value)}
                placeholder="Filter channels…"
                aria-label="Filter allowlisted channels"
                className="min-h-[38px] pl-8 pr-3 py-1.5 text-xs bg-app-bg border border-app-border rounded-lg text-app-heading w-44 focus:border-app-accent"
              />
            </div>
            <span className="text-xs text-app-text-muted tabular-nums whitespace-nowrap shrink-0">
              {channels.filter((c) => c.enabled).length} / {channels.length} active
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-app-border text-xs text-app-text-muted bg-app-surface-hover">
                <th className="py-3 px-6 font-medium">Channel</th>
                <th className="py-3 px-4 font-medium">Region</th>
                <th className="py-3 px-4 font-medium">YouTube Channel ID</th>
                <th className="py-3 px-4 font-medium">Handle</th>
                <th className="py-3 px-4 font-medium text-right">Status</th>
                <th className="py-3 px-6 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-app-border text-sm">
              {filteredChannels.map(({ channel, originalIndex }) => (
                <tr
                  key={`${channel.name}-${channel.id}-${originalIndex}`}
                  className="hover:bg-app-surface-hover transition-colors"
                >
                  <td className="py-3.5 px-6 font-medium text-app-heading whitespace-nowrap">
                    {channel.name}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-app-text-muted whitespace-nowrap">
                    {channel.region}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono text-app-text whitespace-nowrap">
                    {channel.id || 'Matched via handle'}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono text-app-text-muted whitespace-nowrap">
                    {channel.handle || '—'}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={channel.enabled}
                      onClick={() => onToggleChannel(originalIndex)}
                      className="inline-flex items-center gap-2.5 min-h-[36px] px-2 rounded-lg cursor-pointer group"
                    >
                      <span
                        className={`text-xs font-medium ${
                          channel.enabled ? 'text-app-success' : 'text-app-text-muted'
                        }`}
                      >
                        {channel.enabled ? 'Enabled' : 'Disabled'}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                          channel.enabled ? 'bg-app-success' : 'bg-app-border'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-full bg-white shadow transition-transform duration-150 ${
                            channel.enabled ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </span>
                    </button>
                  </td>
                  <td className="py-3.5 px-6 text-right whitespace-nowrap">
                    {!channel.verifiedDefault ? (
                      <button
                        type="button"
                        onClick={() => onDeleteChannel(originalIndex)}
                        aria-label={`Remove ${channel.name}`}
                        className="inline-flex items-center justify-center w-9 h-9 text-app-text-muted hover:text-app-error hover:bg-app-error/10 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ) : (
                      <span className="text-xs text-app-text-muted">Built-in</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Add Custom Channel Form */}
        <form
          onSubmit={handleCreateChannel}
          className="px-6 py-4 border-t border-app-border bg-app-surface-hover/70 flex flex-wrap items-end gap-3"
        >
          <label className="flex-1 min-w-[160px]">
            <span className="block text-xs text-app-text-muted mb-1.5">Channel Name</span>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. GundamInfo"
              className="w-full min-h-[40px] px-3 py-2 text-xs bg-app-bg border border-app-border rounded-lg text-app-heading focus:border-app-accent"
            />
          </label>
          <label className="flex-1 min-w-[200px]">
            <span className="block text-xs text-app-text-muted mb-1.5">YouTube Channel ID (UC…)</span>
            <input
              type="text"
              value={newChannelId}
              onChange={(e) => setNewChannelId(e.target.value)}
              placeholder="UCejtXTv6..."
              className="w-full min-h-[40px] px-3 py-2 text-xs font-mono bg-app-bg border border-app-border rounded-lg text-app-heading focus:border-app-accent"
            />
          </label>
          <label className="w-40">
            <span className="block text-xs text-app-text-muted mb-1.5">Handle</span>
            <input
              type="text"
              value={newHandle}
              onChange={(e) => setNewHandle(e.target.value)}
              placeholder="@GundamInfo"
              className="w-full min-h-[40px] px-3 py-2 text-xs font-mono bg-app-bg border border-app-border rounded-lg text-app-heading focus:border-app-accent"
            />
          </label>
          <label className="w-36">
            <span className="block text-xs text-app-text-muted mb-1.5">Region</span>
            <input
              type="text"
              value={newRegion}
              onChange={(e) => setNewRegion(e.target.value)}
              placeholder="Global"
              className="w-full min-h-[40px] px-3 py-2 text-xs bg-app-bg border border-app-border rounded-lg text-app-heading focus:border-app-accent"
            />
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-semibold text-app-on-accent bg-app-accent hover:bg-app-accent-hover rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Channel
          </button>
          {formError && <p className="w-full text-xs text-app-error">{formError}</p>}
        </form>
      </section>
    </div>
  );
};
