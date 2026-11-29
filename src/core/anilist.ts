import type { AniListMedia, AniListViewer, ParsedEpisode } from './types';

export const ANILIST_GRAPHQL_URL = 'https://graphql.anilist.co';

const SEARCH_ANIME_QUERY = `
query SearchAnime($search: String, $perPage: Int) {
  Page(page: 1, perPage: $perPage) {
    media(search: $search, type: ANIME, sort: SEARCH_MATCH) {
      id
      title {
        romaji
        english
        native
      }
      episodes
      seasonYear
      format
      status
      siteUrl
      synonyms
      coverImage {
        medium
        large
        color
      }
    }
  }
}
`;

const VIEWER_QUERY = `
query CurrentViewer {
  Viewer {
    id
    name
    siteUrl
    avatar {
      medium
    }
  }
}
`;

const MEDIA_LIST_ENTRY_QUERY = `
query GetMediaListEntry($mediaId: Int, $userId: Int) {
  MediaList(mediaId: $mediaId, userId: $userId) {
    id
    progress
    status
  }
}
`;

const SAVE_MEDIA_LIST_ENTRY_MUTATION = `
mutation SaveMediaListEntry($mediaId: Int, $progress: Int, $status: MediaListStatus) {
  SaveMediaListEntry(mediaId: $mediaId, progress: $progress, status: $status) {
    id
    mediaId
    progress
    status
  }
}
`;

const DELETE_MEDIA_LIST_ENTRY_MUTATION = `
mutation DeleteMediaListEntry($id: Int) {
  DeleteMediaListEntry(id: $id) {
    deleted
  }
}
`;

async function postAniListGraphQL<T>(
  query: string,
  variables: Record<string, unknown>,
  accessToken?: string,
  options?: { allowNotFound?: boolean }
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (accessToken?.trim()) {
    headers.Authorization = `Bearer ${accessToken.trim()}`;
  }

  const response = await fetch(ANILIST_GRAPHQL_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
  });

  // MediaList returns HTTP 404 when the anime is not yet on the user's list
  if (options?.allowNotFound && response.status === 404) {
    return {} as T;
  }

  const rawText = await response.text().catch(() => '');
  type GraphQLPayload = {
    data?: T;
    errors?: Array<{ message: string; status?: number }>;
  };

  let json: GraphQLPayload | null = null;

  try {
    json = rawText ? (JSON.parse(rawText) as GraphQLPayload) : null;
  } catch {
    json = null;
  }

  if (json?.errors?.length) {
    if (options?.allowNotFound && json.errors[0].status === 404) {
      return {} as T;
    }
    throw new Error(json.errors[0].message || `AniList API error (HTTP ${response.status})`);
  }

  if (!response.ok) {
    throw new Error(`AniList API HTTP ${response.status}: ${rawText.slice(0, 160)}`);
  }

  if (!json?.data) {
    throw new Error('Empty response from AniList GraphQL API');
  }

  return json.data;
}

function scoreCandidate(media: AniListMedia, parsed: ParsedEpisode): number {
  let score = 50;
  const titles = [
    media.title.english,
    media.title.romaji,
    ...(media.synonyms ?? []),
  ]
    .filter((t): t is string => Boolean(t))
    .map((t) => t.toLowerCase());

  const queryLower = parsed.searchQuery.toLowerCase();
  const baseLower = parsed.cleanedTitle.toLowerCase();

  if (titles.some((t) => t === queryLower || t === baseLower)) {
    score += 35;
  } else if (titles.some((t) => t.includes(baseLower))) {
    score += 20;
  }

  if (media.format === 'TV' || media.format === 'ONA') {
    score += 10;
  } else if (media.format === 'MUSIC' || media.format === 'SPECIAL') {
    score -= 20;
  }

  if (parsed.seasonHint && parsed.seasonHint > 1) {
    const s = parsed.seasonHint;
    const seasonRegex = new RegExp(`(season\\s*${s}|${s}(nd|rd|th)\\s*season|\\bs${s}\\b)`, 'i');
    if (titles.some((t) => seasonRegex.test(t))) {
      score += 25;
    }
  } else if (parsed.seasonHint === null) {
    // Prefer first season when no season hint was provided
    if (titles.some((t) => /(season\s*[2-9]|[2-9](nd|rd|th)\s*season)/i.test(t))) {
      score -= 10;
    }
  }

  if (parsed.partHint && parsed.partHint > 1) {
    const partRegex = new RegExp(`(part|cour)\\s*${parsed.partHint}`, 'i');
    if (titles.some((t) => partRegex.test(t))) {
      score += 18;
    }
  }

  if (parsed.episodeNumber && media.episodes && parsed.episodeNumber <= media.episodes) {
    score += 6;
  }

  return Math.max(0, Math.min(100, score));
}

export async function searchAniListAnime(
  parsed: ParsedEpisode,
  perPage = 6
): Promise<AniListMedia[]> {
  const queryText = parsed.searchQuery || parsed.cleanedTitle;
  if (!queryText.trim()) return [];

  const data = await postAniListGraphQL<{
    Page: { media: AniListMedia[] };
  }>(SEARCH_ANIME_QUERY, { search: queryText, perPage });

  const mediaList = data.Page?.media ?? [];
  return mediaList
    .map((item) => ({
      ...item,
      matchScore: scoreCandidate(item, parsed),
    }))
    .sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
}

export async function searchAniListByQuery(query: string, perPage = 6): Promise<AniListMedia[]> {
  if (!query.trim()) return [];
  const data = await postAniListGraphQL<{
    Page: { media: AniListMedia[] };
  }>(SEARCH_ANIME_QUERY, { search: query.trim(), perPage });
  return data.Page?.media ?? [];
}

export async function fetchAniListViewer(accessToken: string): Promise<AniListViewer> {
  const data = await postAniListGraphQL<{
    Viewer: {
      id: number;
      name: string;
      siteUrl: string;
      avatar: { medium: string | null } | null;
    };
  }>(VIEWER_QUERY, {}, accessToken);

  return {
    id: data.Viewer.id,
    name: data.Viewer.name,
    siteUrl: data.Viewer.siteUrl,
    avatarUrl: data.Viewer.avatar?.medium ?? null,
  };
}

export async function saveAniListProgress(params: {
  mediaId: number;
  episodeNumber: number;
  totalEpisodes: number | null;
  userId: number;
  accessToken: string;
}): Promise<{
  entryId: number;
  previousProgress: number;
  previousStatus: string | null;
  wasCreated: boolean;
}> {
  let existing: { MediaList?: { id: number; progress: number; status: string } | null } = {};
  try {
    existing = await postAniListGraphQL<{
      MediaList?: { id: number; progress: number; status: string } | null;
    }>(
      MEDIA_LIST_ENTRY_QUERY,
      { mediaId: params.mediaId, userId: params.userId },
      params.accessToken,
      { allowNotFound: true }
    );
  } catch {
    existing = {};
  }

  const previousProgress = existing.MediaList?.progress ?? 0;
  const previousStatus = existing.MediaList?.status ?? null;
  const wasCreated = !existing.MediaList;

  const nextStatus =
    params.totalEpisodes && params.episodeNumber >= params.totalEpisodes
      ? 'COMPLETED'
      : 'CURRENT';

  const saved = await postAniListGraphQL<{
    SaveMediaListEntry: { id: number; mediaId: number; progress: number; status: string };
  }>(
    SAVE_MEDIA_LIST_ENTRY_MUTATION,
    {
      mediaId: params.mediaId,
      progress: params.episodeNumber,
      status: nextStatus,
    },
    params.accessToken
  );

  return {
    entryId: saved.SaveMediaListEntry.id,
    previousProgress,
    previousStatus,
    wasCreated,
  };
}

export async function undoAniListProgress(params: {
  entryId: number;
  mediaId: number;
  previousProgress: number;
  previousStatus: string | null;
  wasCreated: boolean;
  accessToken: string;
}): Promise<void> {
  if (params.wasCreated) {
    await postAniListGraphQL(
      DELETE_MEDIA_LIST_ENTRY_MUTATION,
      { id: params.entryId },
      params.accessToken
    );
    return;
  }

  await postAniListGraphQL(
    SAVE_MEDIA_LIST_ENTRY_MUTATION,
    {
      mediaId: params.mediaId,
      progress: params.previousProgress,
      status: params.previousStatus ?? 'CURRENT',
    },
    params.accessToken
  );
}

export function buildAniListOAuthUrl(clientId: string): string {
  const cleanClientId = clientId.trim() || 'YOUR_ANILIST_CLIENT_ID';
  return `https://anilist.co/api/v2/oauth/authorize?client_id=${encodeURIComponent(
    cleanClientId
  )}&response_type=token`;
}

export function getDisplayTitle(media: Pick<AniListMedia, 'title'>): string {
  return media.title.english || media.title.romaji || media.title.native || 'Unknown Title';
}
