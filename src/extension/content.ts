import {
  DEFAULT_OFFICIAL_CHANNELS,
  extractChannelFromWatchPage,
  matchAllowedChannel,
  type PlayerResponseLike,
} from '../core/allowlist';
import {
  DEFAULT_SETTINGS,
  STORAGE_KEYS,
  storage,
  withSettingsDefaults,
} from '../core/storage';
import type {
  ExtensionMessage,
  ExtensionResponse,
  OfficialChannel,
  ScrobblerSettings,
} from '../core/types';

// Live configuration, shared with the dashboard through chrome.storage.
let channels: OfficialChannel[] = DEFAULT_OFFICIAL_CHANNELS;
let settings: ScrobblerSettings = DEFAULT_SETTINGS;

void storage.get<OfficialChannel[]>(STORAGE_KEYS.CHANNELS).then((stored) => {
  if (stored) channels = stored;
});
void storage.get<Partial<ScrobblerSettings>>(STORAGE_KEYS.SETTINGS).then((stored) => {
  settings = withSettingsDefaults(stored);
});
storage.subscribe<OfficialChannel[]>(STORAGE_KEYS.CHANNELS, (next) => {
  channels = next ?? DEFAULT_OFFICIAL_CHANNELS;
});
storage.subscribe<Partial<ScrobblerSettings>>(STORAGE_KEYS.SETTINGS, (next) => {
  settings = withSettingsDefaults(next);
});

const scrobbledVideoIds = new Set<string>();
const erroredVideoIds = new Set<string>();
let inFlightVideoId: string | null = null;
let boundVideoEl: HTMLVideoElement | null = null;

// Signing in (or any auth change) is the usual fix for a failed scrobble: allow a retry.
storage.subscribe(STORAGE_KEYS.AUTH, () => erroredVideoIds.clear());

function extractBalancedJson(source: string, startIndex: number): string | null {
  const openIdx = source.indexOf('{', startIndex);
  if (openIdx === -1) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = openIdx; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return source.slice(openIdx, i + 1);
    }
  }
  return null;
}

/**
 * ytInitialPlayerResponse is only written on a full page load; after YouTube's in-page
 * navigation it describes the *first* video. Only trust it when the video ID matches.
 */
function readPlayerResponseForVideo(expectedVideoId: string): PlayerResponseLike | null {
  const marker = 'var ytInitialPlayerResponse = ';
  for (const script of Array.from(document.querySelectorAll('script'))) {
    const text = script.textContent ?? '';
    const idx = text.indexOf(marker);
    if (idx === -1) continue;
    const raw = extractBalancedJson(text, idx + marker.length);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw) as PlayerResponseLike;
      if (parsed?.videoDetails?.videoId === expectedVideoId) return parsed;
    } catch {
      return null;
    }
  }
  return null;
}

function getWatchTitle(playerResponse: PlayerResponseLike | null): string {
  const domTitle =
    document
      .querySelector<HTMLElement>(
        'ytd-watch-metadata h1 yt-formatted-string, h1.ytd-watch-metadata yt-formatted-string, h1.ytd-watch-metadata'
      )
      ?.textContent?.trim() || '';
  if (domTitle) return domTitle;
  if (playerResponse?.videoDetails?.title) return playerResponse.videoDetails.title.trim();
  return document.title.replace(/^\(\d+\)\s*/, '').replace(/\s*-\s*YouTube$/, '').trim();
}

function isAdPlaying(): boolean {
  const player = document.querySelector('#movie_player');
  return Boolean(
    player?.classList.contains('ad-showing') || player?.classList.contains('ad-interrupting')
  );
}

function showPlayerToast(options: {
  title: string;
  subtitle: string;
  isError?: boolean;
  recordId?: string;
  previousProgress?: number;
}) {
  if (!settings.showToast) return;

  const player = document.querySelector('#movie_player') ?? document.body;
  document.getElementById('anitube-scrobbler-toast-host')?.remove();

  const host = document.createElement('div');
  host.id = 'anitube-scrobbler-toast-host';
  host.style.position = player === document.body ? 'fixed' : 'absolute';
  host.style.bottom = '76px';
  host.style.left = '20px';
  host.style.zIndex = '2147483647';

  const borderColor = options.isError ? 'rgba(239, 68, 68, 0.5)' : 'rgba(56, 189, 248, 0.45)';

  // Static markup only: every dynamic string below is assigned through textContent.
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      .toast {
        font-family: system-ui, -apple-system, sans-serif;
        display: flex; align-items: center; gap: 12px;
        background: rgba(8, 10, 15, 0.95); color: #f8fafc;
        border: 1px solid ${borderColor}; border-radius: 10px;
        padding: 12px 14px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55);
        backdrop-filter: blur(8px); max-width: 400px;
      }
      .title { font-size: 13px; font-weight: 600; margin: 0 0 2px; }
      .meta { font-size: 12px; color: #94a3b8; margin: 0; }
      .actions { display: flex; align-items: center; gap: 6px; margin-left: auto; }
      button {
        border: 1px solid rgba(148, 163, 184, 0.35); background: rgba(30, 41, 59, 0.92);
        color: #f8fafc; font-size: 12px; font-weight: 600; padding: 6px 10px;
        border-radius: 6px; cursor: pointer;
      }
      button:hover { background: rgba(51, 65, 85, 0.95); }
    </style>
    <div class="toast" role="status">
      <div><p class="title"></p><p class="meta"></p></div>
      <div class="actions">
        ${options.recordId ? '<button id="undo-btn" type="button">Undo</button>' : ''}
        <button id="dashboard-btn" type="button">Dashboard</button>
        <button id="close-btn" type="button" aria-label="Close">×</button>
      </div>
    </div>
  `;

  const titleEl = shadow.querySelector('.title');
  const metaEl = shadow.querySelector('.meta');
  if (titleEl) titleEl.textContent = options.title;
  if (metaEl) metaEl.textContent = options.subtitle;

  const dismissTimer = window.setTimeout(() => host.remove(), settings.toastDurationMs);

  shadow.getElementById('close-btn')?.addEventListener('click', () => {
    window.clearTimeout(dismissTimer);
    host.remove();
  });

  shadow.getElementById('dashboard-btn')?.addEventListener('click', () => {
    const message: ExtensionMessage = { type: 'OPEN_DASHBOARD' };
    chrome.runtime.sendMessage(message);
  });

  const undoBtn = shadow.getElementById('undo-btn');
  undoBtn?.addEventListener('click', () => {
    if (!options.recordId) return;
    window.clearTimeout(dismissTimer);
    undoBtn.textContent = 'Reverting…';
    undoBtn.setAttribute('disabled', 'true');
    const message: ExtensionMessage = {
      type: 'UNDO_SCROBBLE',
      payload: { recordId: options.recordId },
    };
    chrome.runtime.sendMessage(message, (resp?: ExtensionResponse) => {
      if (resp?.ok) {
        if (metaEl) metaEl.textContent = `Reverted to Ep ${options.previousProgress ?? 0}`;
        undoBtn.remove();
        window.setTimeout(() => host.remove(), 2200);
      } else {
        undoBtn.textContent = 'Retry Undo';
        undoBtn.removeAttribute('disabled');
      }
    });
  });

  player.appendChild(host);
}

function inspectCurrentWatchPage() {
  const url = new URL(window.location.href);
  if (url.pathname !== '/watch') return null;

  const videoId = url.searchParams.get('v');
  if (!videoId) return null;

  const playerResponse = readPlayerResponseForVideo(videoId);
  const extracted = extractChannelFromWatchPage(document, playerResponse);
  const allowedChannel = matchAllowedChannel(
    extracted.channelId,
    extracted.channelHandle,
    channels,
    extracted.channelName
  );

  const video = document.querySelector<HTMLVideoElement>('video.html5-main-video');
  const duration = video && Number.isFinite(video.duration) ? video.duration : 0;
  const currentTime = video && Number.isFinite(video.currentTime) ? video.currentTime : 0;

  return {
    videoId,
    playlistId: url.searchParams.get('list'),
    videoTitle: getWatchTitle(playerResponse),
    channelId: extracted.channelId,
    allowedChannel,
    duration,
    progressRatio: duration > 0 ? Math.min(1, currentTime / duration) : 0,
    isAd: isAdPlaying(),
  };
}

function checkPlaybackAndScrobble() {
  const snapshot = inspectCurrentWatchPage();
  if (!snapshot || !snapshot.allowedChannel) return;
  if (snapshot.isAd || snapshot.duration < 60) return;
  if (snapshot.progressRatio < settings.scrobbleThreshold) return;

  const { videoId } = snapshot;
  if (scrobbledVideoIds.has(videoId) || erroredVideoIds.has(videoId)) return;
  if (inFlightVideoId === videoId) return;
  inFlightVideoId = videoId;

  const message: ExtensionMessage = {
    type: 'SCROBBLE_EPISODE',
    payload: {
      videoId,
      videoTitle: snapshot.videoTitle,
      playlistId: snapshot.playlistId,
      channelId: snapshot.allowedChannel.id || snapshot.channelId || '',
      channelName: snapshot.allowedChannel.name,
      progressRatio: snapshot.progressRatio,
    },
  };

  chrome.runtime.sendMessage(message, (response?: ExtensionResponse) => {
    inFlightVideoId = null;

    if (chrome.runtime.lastError || !response) {
      erroredVideoIds.add(videoId);
      showPlayerToast({
        title: 'AniTube Scrobbler Error',
        subtitle: chrome.runtime.lastError?.message || 'No response from the extension.',
        isError: true,
      });
      return;
    }

    if (response.ok && response.record) {
      scrobbledVideoIds.add(videoId);
      showPlayerToast({
        title: response.record.mediaTitle,
        subtitle: `Scrobbled to AniList · Ep ${response.record.previousProgress} → Ep ${response.record.episodeNumber}`,
        recordId: response.record.id,
        previousProgress: response.record.previousProgress,
      });
    } else if (!response.ok) {
      erroredVideoIds.add(videoId);
      showPlayerToast({ title: 'AniTube Scrobbler', subtitle: response.error, isError: true });
    }
  });
}

function ensureVideoListener() {
  const video = document.querySelector<HTMLVideoElement>('video.html5-main-video');
  if (!video || video === boundVideoEl) return;
  boundVideoEl?.removeEventListener('timeupdate', checkPlaybackAndScrobble);
  boundVideoEl = video;
  video.addEventListener('timeupdate', checkPlaybackAndScrobble);
}

window.addEventListener('yt-navigate-finish', () => {
  ensureVideoListener();
  checkPlaybackAndScrobble();
});

// YouTube hydrates its DOM asynchronously and the player can be scrubbed while paused,
// so a slow poll backs up the timeupdate listener.
window.setInterval(() => {
  ensureVideoListener();
  checkPlaybackAndScrobble();
}, 1000);
