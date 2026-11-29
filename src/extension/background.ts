import {
  getDisplayTitle,
  saveAniListProgress,
  searchAniListAnime,
  undoAniListProgress,
} from '../core/anilist';
import { parseYouTubeAnimeTitle } from '../core/titleParser';
import { MAX_LOG_ENTRIES, STORAGE_KEYS, storage, updateStored } from '../core/storage';
import type {
  ExtensionMessage,
  ExtensionResponse,
  PlaylistMapping,
  ScrobbleRecord,
  ScrobbleRequest,
  StoredAuth,
} from '../core/types';

async function resolveSeriesMedia(request: ScrobbleRequest) {
  const parsed = parseYouTubeAnimeTitle(request.videoTitle);
  if (parsed.isNonEpisode || !parsed.episodeNumber) {
    throw new Error(parsed.nonEpisodeReason || 'Unable to parse episode number.');
  }

  // Playlist → series mappings are shared with the dashboard, so a manual fix made
  // there (source: 'manual') is what gets scrobbled here.
  const cache =
    (await storage.get<Record<string, PlaylistMapping>>(STORAGE_KEYS.PLAYLIST_CACHE)) ?? {};
  if (request.playlistId && cache[request.playlistId]) {
    return { media: cache[request.playlistId], episodeNumber: parsed.episodeNumber };
  }

  const candidates = await searchAniListAnime(parsed, 5);
  if (!candidates.length) {
    throw new Error(`No AniList match found for "${parsed.searchQuery}".`);
  }

  const top = candidates[0];
  const mapping: PlaylistMapping = {
    playlistId: request.playlistId ?? '',
    mediaId: top.id,
    mediaTitle: getDisplayTitle(top),
    coverImage: top.coverImage.medium,
    totalEpisodes: top.episodes,
    siteUrl: top.siteUrl,
    channelName: request.channelName,
    cachedAt: Date.now(),
    source: 'auto',
  };

  if (request.playlistId) {
    const playlistId = request.playlistId;
    await updateStored<Record<string, PlaylistMapping>>(
      STORAGE_KEYS.PLAYLIST_CACHE,
      {},
      (current) => ({ ...current, [playlistId]: mapping })
    );
  }

  return { media: mapping, episodeNumber: parsed.episodeNumber };
}

async function handleScrobble(request: ScrobbleRequest): Promise<ExtensionResponse> {
  const auth = await storage.get<StoredAuth | null>(STORAGE_KEYS.AUTH);
  if (!auth?.accessToken) {
    return { ok: false, error: 'Not signed in to AniList. Open the AniTube dashboard to connect.' };
  }

  const resolved = await resolveSeriesMedia(request);
  const saved = await saveAniListProgress({
    mediaId: resolved.media.mediaId,
    episodeNumber: resolved.episodeNumber,
    totalEpisodes: resolved.media.totalEpisodes,
    userId: auth.userId,
    accessToken: auth.accessToken,
  });

  const record: ScrobbleRecord = {
    id: `${request.videoId}-${Date.now()}`,
    videoId: request.videoId,
    videoTitle: request.videoTitle,
    playlistId: request.playlistId,
    channelName: request.channelName,
    channelId: request.channelId,
    mediaId: resolved.media.mediaId,
    mediaTitle: resolved.media.mediaTitle,
    coverImage: resolved.media.coverImage,
    siteUrl: resolved.media.siteUrl,
    episodeNumber: resolved.episodeNumber,
    previousProgress: saved.previousProgress,
    previousStatus: saved.previousStatus,
    entryId: saved.entryId,
    wasCreated: saved.wasCreated,
    status: 'synced',
    timestamp: Date.now(),
    progressRatioAtTrigger: request.progressRatio,
  };

  await updateStored<ScrobbleRecord[]>(STORAGE_KEYS.SCROBBLE_LOG, [], (log) =>
    [record, ...log].slice(0, MAX_LOG_ENTRIES)
  );
  return { ok: true, record };
}

async function handleUndo(recordId: string): Promise<ExtensionResponse> {
  const auth = await storage.get<StoredAuth | null>(STORAGE_KEYS.AUTH);
  const log = (await storage.get<ScrobbleRecord[]>(STORAGE_KEYS.SCROBBLE_LOG)) ?? [];
  const target = log.find((item) => item.id === recordId);
  if (!auth?.accessToken || !target) {
    return { ok: false, error: 'Missing sign-in or scrobble record.' };
  }
  if (target.status === 'undone') return { ok: true };

  if (target.status === 'synced' && target.entryId) {
    await undoAniListProgress({
      entryId: target.entryId,
      mediaId: target.mediaId,
      previousProgress: target.previousProgress,
      previousStatus: target.previousStatus,
      wasCreated: target.wasCreated,
      accessToken: auth.accessToken,
    });
  }

  await updateStored<ScrobbleRecord[]>(STORAGE_KEYS.SCROBBLE_LOG, [], (current) =>
    current.map((item) => (item.id === recordId ? { ...item, status: 'undone' } : item))
  );
  return { ok: true };
}

chrome.runtime.onMessage.addListener((message: ExtensionMessage, _sender, sendResponse) => {
  const run = async (): Promise<ExtensionResponse> => {
    switch (message?.type) {
      case 'SCROBBLE_EPISODE':
        return handleScrobble(message.payload);
      case 'UNDO_SCROBBLE':
        return handleUndo(message.payload.recordId);
      case 'OPEN_DASHBOARD':
        await chrome.runtime.openOptionsPage();
        return { ok: true };
      default:
        return { ok: false, error: 'Unknown message type.' };
    }
  };

  run()
    .then(sendResponse)
    .catch((err: unknown) =>
      sendResponse({ ok: false, error: err instanceof Error ? err.message : 'Extension error.' })
    );
  return true; // keep the channel open for the async response
});

// First install: open the dashboard straight on the Instructions tab.
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    void chrome.tabs.create({ url: chrome.runtime.getURL('index.html#instructions') });
  }
});
