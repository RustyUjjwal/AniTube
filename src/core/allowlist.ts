import type { OfficialChannel } from './types';

export const DEFAULT_OFFICIAL_CHANNELS: OfficialChannel[] = [
  {
    id: 'UCGbshtvS9t-8CW11W7TooQg',
    name: 'Muse Asia',
    handle: '@MuseAsia',
    region: 'Southeast Asia',
    enabled: true,
    verifiedDefault: true,
  },
  {
    id: 'UCYYhAzgWuxPauRXdPpLAX3Q',
    name: 'Muse India',
    handle: '@MuseIndiaChannel',
    region: 'India',
    enabled: true,
    verifiedDefault: true,
  },
  {
    id: 'UC0wNSTMWIL3qaorLx0jie6A',
    name: 'Ani-One Asia',
    handle: '@AniOneAsia',
    region: 'Asia-Pacific',
    enabled: true,
    verifiedDefault: true,
  },
  {
    id: '',
    name: 'Ani-One India',
    handle: '@AniOneIN',
    region: 'India',
    enabled: true,
    verifiedDefault: true,
  },
  {
    id: 'UCBXn1nJgmCeM3gt0CI99b6g',
    name: 'Crunchyroll Collection',
    handle: '@crunchyroll',
    region: 'Global',
    enabled: true,
    verifiedDefault: true,
  },
];

function normalizeHandle(value?: string | null): string {
  if (!value) return '';
  const trimmed = value.trim().toLowerCase();
  const urlMatch = trimmed.match(/youtube\.com\/(@[a-z0-9._-]+)/i);
  if (urlMatch) return urlMatch[1].toLowerCase();
  const pathMatch = trimmed.match(/^\/(@[a-z0-9._-]+)/i);
  if (pathMatch) return pathMatch[1].toLowerCase();
  return trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
}

const CHANNEL_ID_ALIASES: Record<string, string[]> = {
  'Crunchyroll Collection': ['UCBXn1nJgmCeM3gt0CI99b6g', 'UC6pGDc4bFGD1_36IKv3FnYg'],
};

const CHANNEL_HANDLE_ALIASES: Record<string, string[]> = {
  'Muse India': ['@museindiachannel', '@museindia'],
  'Crunchyroll Collection': ['@crunchyroll', '@crunchyrollcollection'],
};

const CHANNEL_NAME_ALIASES: Record<string, string[]> = {
  'Crunchyroll Collection': ['crunchyroll', 'crunchyroll collection'],
};

export function matchAllowedChannel(
  channelId: string | null | undefined,
  channelHandle: string | null | undefined,
  allowlist: OfficialChannel[] = DEFAULT_OFFICIAL_CHANNELS,
  channelName?: string | null
): OfficialChannel | null {
  const cleanId = (channelId ?? '').trim();
  const cleanHandle = normalizeHandle(channelHandle);
  const cleanName = (channelName ?? '').trim().toLowerCase();
  // Anyone can call their channel "Crunchyroll", so the display name is only trusted
  // as a last resort when neither a channel ID nor a handle could be read from the page.
  const allowNameMatch = !cleanId && !cleanHandle;

  for (const channel of allowlist) {
    if (!channel.enabled) continue;

    const ids = [channel.id, ...(CHANNEL_ID_ALIASES[channel.name] ?? [])].filter(Boolean);
    if (cleanId && ids.includes(cleanId)) return channel;

    const handles = [
      normalizeHandle(channel.handle),
      ...(CHANNEL_HANDLE_ALIASES[channel.name] ?? []),
    ].filter(Boolean);
    if (cleanHandle && handles.includes(cleanHandle)) return channel;

    const names = [channel.name.toLowerCase(), ...(CHANNEL_NAME_ALIASES[channel.name] ?? [])];
    if (allowNameMatch && cleanName && names.includes(cleanName)) return channel;
  }
  return null;
}

export interface PlayerResponseLike {
  videoDetails?: { channelId?: string; author?: string; title?: string; videoId?: string };
  microformat?: {
    playerMicroformatRenderer?: {
      externalChannelId?: string;
      ownerProfileUrl?: string;
      ownerChannelName?: string;
    };
  };
}

/**
 * Extracts the YouTube channel ID, handle and display name from the player response
 * or the watch page DOM. Runs inside the content script on https://www.youtube.com/watch.
 */
export function extractChannelFromWatchPage(
  doc: Document,
  playerResponse?: PlayerResponseLike | null
): {
  channelId: string | null;
  channelHandle: string | null;
  channelName: string | null;
  source: string;
} {
  let channelId =
    playerResponse?.videoDetails?.channelId ??
    playerResponse?.microformat?.playerMicroformatRenderer?.externalChannelId ??
    doc.querySelector<HTMLMetaElement>('meta[itemprop="identifier"]')?.content ??
    doc.querySelector<HTMLMetaElement>('meta[itemprop="channelId"]')?.content ??
    null;

  const ownerAnchor = doc.querySelector<HTMLAnchorElement>(
    'ytd-watch-metadata ytd-channel-name a[href], #owner ytd-channel-name a[href], #upload-info ytd-channel-name a[href]'
  );
  const ownerUrl =
    playerResponse?.microformat?.playerMicroformatRenderer?.ownerProfileUrl ??
    ownerAnchor?.getAttribute('href') ??
    ownerAnchor?.href ??
    doc.querySelector<HTMLLinkElement>('span[itemprop="author"] link[itemprop="url"]')?.href ??
    null;

  if (!channelId && ownerUrl) {
    const ucMatch = ownerUrl.match(/\/channel\/(UC[a-zA-Z0-9_-]{22})/);
    if (ucMatch) channelId = ucMatch[1];
  }

  const domChannelName =
    doc
      .querySelector<HTMLElement>(
        'ytd-watch-metadata ytd-channel-name yt-formatted-string, #owner ytd-channel-name yt-formatted-string, ytd-watch-metadata ytd-channel-name a'
      )
      ?.textContent?.trim() ?? null;

  const channelName =
    domChannelName ||
    playerResponse?.videoDetails?.author ||
    playerResponse?.microformat?.playerMicroformatRenderer?.ownerChannelName ||
    null;

  return {
    channelId,
    channelHandle: ownerUrl && ownerUrl.includes('@') ? normalizeHandle(ownerUrl) : null,
    channelName,
    source: playerResponse?.videoDetails?.channelId ? 'ytInitialPlayerResponse' : 'DOM',
  };
}
