export interface OfficialChannel {
  id: string; // YouTube UC... channel ID (empty string if matched primarily by handle)
  name: string;
  handle: string;
  region: string;
  enabled: boolean;
  verifiedDefault: boolean;
}

export interface ParsedEpisode {
  rawTitle: string;
  cleanedTitle: string;
  episodeNumber: number | null;
  seasonHint: number | null;
  partHint: number | null;
  searchQuery: string;
  matchedPattern: string;
  isNonEpisode: boolean;
  nonEpisodeReason?: string;
  languageTag?: string;
}

export interface AniListMedia {
  id: number;
  title: {
    romaji: string;
    english: string | null;
    native: string | null;
  };
  episodes: number | null;
  seasonYear: number | null;
  format: string | null;
  status: string | null;
  siteUrl: string;
  coverImage: {
    medium: string | null;
    large: string | null;
    color: string | null;
  };
  synonyms?: string[];
  matchScore?: number;
}

export interface PlaylistMapping {
  playlistId: string;
  mediaId: number;
  mediaTitle: string;
  coverImage: string | null;
  totalEpisodes: number | null;
  siteUrl: string;
  channelName: string;
  cachedAt: number;
  source: 'auto' | 'manual';
}

export interface ScrobbleRecord {
  id: string;
  videoId: string;
  videoTitle: string;
  playlistId: string | null;
  channelName: string;
  channelId: string;
  mediaId: number;
  mediaTitle: string;
  coverImage: string | null;
  siteUrl: string;
  episodeNumber: number;
  previousProgress: number;
  previousStatus: string | null;
  entryId: number | null;
  wasCreated: boolean;
  status: 'synced' | 'undone';
  timestamp: number;
  progressRatioAtTrigger: number;
}

export interface AniListViewer {
  id: number;
  name: string;
  avatarUrl: string | null;
  siteUrl: string;
}

export interface ScrobblerSettings {
  scrobbleThreshold: number; // Default 0.80
  aniListClientId: string;
  showToast: boolean;
  toastDurationMs: number;
}

export interface StoredAuth {
  accessToken: string;
  userId: number;
  username: string;
  avatarUrl: string | null;
}

/** Message the content script sends to the background worker once playback crosses the threshold. */
export interface ScrobbleRequest {
  videoId: string;
  videoTitle: string;
  playlistId: string | null;
  channelId: string;
  channelName: string;
  progressRatio: number;
}

export type ExtensionMessage =
  | { type: 'SCROBBLE_EPISODE'; payload: ScrobbleRequest }
  | { type: 'UNDO_SCROBBLE'; payload: { recordId: string } }
  | { type: 'OPEN_DASHBOARD' };

export type ExtensionResponse =
  | { ok: true; record?: ScrobbleRecord }
  | { ok: false; error: string };
