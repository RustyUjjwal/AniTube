# AniTube Scrobbler

A browser extension that scrobbles anime you watch on official YouTube channels (Muse, Ani-One,
Crunchyroll) to your AniList. It carries its own dashboard: the toolbar icon opens a quick popup,
and the full dashboard has the instructions, your login, the channel allowlist, the playlist cache
and the scrobble log.

## Install from the release (start here)

> **The release contains a zip file. Inside it is the `AniTube` folder.**
> You have to **unzip it first** and then **upload (load) that folder** into your browser as an
> unpacked extension. Browsers cannot load the `.zip` itself.

### 1. Download and unzip

1. Open the **Releases** page of this repository and download `AniTube.zip` from the latest release
   (under *Assets*).
2. Unzip it:
   - **Windows:** right-click the zip, choose **Extract All…**
   - **macOS:** double-click the zip
   - **Linux:** `unzip AniTube.zip`
3. You now have a folder named **`AniTube`**. Open it and check that `manifest.json` is directly
   inside. If your unzip tool created an extra outer folder (`AniTube/AniTube`), use the inner one,
   the folder that contains `manifest.json`.
4. Move the folder somewhere permanent, for example `Documents/Extensions/AniTube`. The browser
   reads the extension from that folder every time it starts, so **do not delete or move it**
   afterwards.

### 2. Upload it to your browser (Load unpacked)

1. Open the extensions page:
   - Chrome: `chrome://extensions`
   - Brave: `brave://extensions`
   - Edge: `edge://extensions`
2. Turn on **Developer mode** (switch in the top-right corner).
3. Click **Load unpacked**.
4. In the file picker, select the **`AniTube` folder itself** (the one containing `manifest.json`)
   and confirm. Do not pick the zip, and do not open the folder and pick a file inside it.
5. The **AniTube Scrobbler** card appears and the dashboard opens automatically on the
   **Instructions** tab.
6. Pin it: click the puzzle-piece icon in the toolbar and pin **AniTube Scrobbler**.

If you see *"Manifest file is missing or unreadable"*, you selected the wrong level: choose the
folder that directly contains `manifest.json`. Your browser may also show a "disable developer
mode extensions" notice when it starts; that is normal for unpacked extensions, so dismiss it
rather than clicking Disable.

AniTube is built for Chromium-based browsers (Chrome, Brave, Edge and similar). It has not been
tested in Firefox.

### 3. Update to a newer release

1. Download the new `AniTube.zip` and unzip it.
2. Copy everything from the new `AniTube` folder over your existing one, replacing all files.
3. Open the extensions page and click the **reload** icon on the AniTube card, then refresh any open
   YouTube tabs.

Replacing the files in the same folder keeps your login, channels, cache and log. Removing the
extension erases them, and you would need to sign in again.

> **Recommended: use an ad blocker, or an ad-blocking browser such as Brave.**
> AniTube pauses its checks while a YouTube ad is on screen, so a mid-roll ad near the scrobble point
> delays the scrobble until the ad ends. Blocking ads keeps playback uninterrupted and scrobbles
> prompt. Brave blocks ads out of the box and runs this extension like any Chromium browser. A
> browser extension that blocks YouTube ads works too.

## Quick start

1. **Log in to AniList.** Create an AniList client, paste its Client ID and sign in. Nothing is
   scrobbled until you do.
2. **Check your channels.** Muse, Ani-One and Crunchyroll are on the allowlist by default. Enable,
   disable or add channels in Parser & Channels.
3. **Watch on YouTube.** Play an episode from an allowlisted channel. At your threshold (80% by
   default) it scrobbles and a toast appears on the player.
4. **Review and fix.** Every scrobble is logged. Undo a mistake or point a playlist at the correct
   AniList series.

## The dashboard tabs

The tabs are, in order: **Instructions**, **Account & Settings** (login), **Parser & Channels**
and **Cache & Scrobble Log**. The dashboard reopens on the tab you used last.

### Logging in to AniList (Account & Settings)

1. Open https://anilist.co/settings/developer and create a new client. Set its **Redirect URL** to
   the address shown on the Account & Settings tab (use the Copy button). For this release it is
   `https://kgpenkahpkafcpddcnnfgkmggdlglhko.chromiumapp.org/`. The extension ID is pinned in the
   manifest, so the address does not change with the folder location.
2. Paste the **Client ID** into the Client ID field and press **Sign in with AniList**.
3. Approve the AniList prompt. Your username appears in the top bar and the toolbar popup.
4. Optional: change the scrobble threshold (50 to 95%), switch the YouTube toast on or off and set
   how long it stays.

If the sign-in window will not open in your browser, paste an AniList access token into the box
below the Sign in button instead.

### How AniTube analyses YouTube videos

- It runs only on YouTube watch pages. It reads the channel ID, handle and name from the page and
  checks them against your allowlist. The display name is used only when no ID or handle can be
  read, because anyone can name a channel "Crunchyroll".
- The video title is cleaned (tags such as [English Sub] and channel prefixes are removed) and the
  episode number plus any season or part hint are extracted.
- Trailers, PVs, openings, endings, previews and similar uploads are ignored, as are videos under
  60 seconds and anything played during an ad.
- When playback reaches your threshold it looks up the playlist in the cache. A new playlist is
  searched on AniList, the best match is chosen and remembered for the rest of that playlist.
- Your AniList progress is updated, the event is written to the log and a toast appears on the
  player with Undo and Dashboard buttons. Each video is scrobbled once per page visit.

### Editing the scrobbler (Parser & Channels)

- Paste any YouTube title into the parser to see the cleaned title, episode, season hint, the rule
  that matched and the live AniList candidates. Use it to check how a channel names its episodes.
- Use the status control on a channel to enable or disable it. Built-in channels can be switched
  off but not removed.
- Add a channel with its name, YouTube channel ID (starts with `UC`), `@handle` and region. The ID is
  in the channel's About section under Share, Copy channel ID.
- Changes apply on YouTube immediately, with no reload.

### Reviewing and fixing (Cache & Scrobble Log)

- The playlist map links each YouTube playlist to an AniList series. If a playlist matched the
  wrong series, open **Remap** on its row, search AniList and pick the correct one.
- Delete a mapping to let AniTube detect that playlist again from scratch.
- The activity log lists every scrobble with its progress change. Filter by status and press
  **Undo** to restore the previous progress, or to remove the entry if the scrobble created it.
- **Clear Cache** and **Clear Log** empty the playlist map and the history.

### Toolbar popup and YouTube toast

Click the AniTube icon in the toolbar for a quick view: who you are signed in as, your last four
scrobbles with Undo, and a **Dashboard** button that opens the full dashboard. After each scrobble
the player also shows a toast with **Undo** and **Dashboard** buttons.

### Theme

The top bar has a light/dark toggle. Until you choose, AniTube follows your system setting. The
choice is shared by the dashboard and the popup.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Nothing scrobbles | Check that you are signed in, the channel is on the allowlist and enabled, the title contains an episode number, the video is at least 60 seconds long, and no ad is playing when you pass the threshold. |
| "Not signed in" toast | Sign in from Account & Settings. A video that failed for this reason is retried automatically once you are signed in. |
| Wrong anime was matched | Undo it from the Cache & Scrobble Log tab, then remap the playlist to the correct AniList series so later episodes use it. |
| Sign-in window fails or closes | The Redirect URL on AniList must match the one shown in Account & Settings exactly, including the trailing slash. If your browser still blocks the window, paste an access token instead. |
| "Manifest file is missing or unreadable" when loading | You selected the zip or the wrong folder. Unzip first and select the folder that directly contains `manifest.json`. |
| Extension disappeared or stopped working | The folder you loaded was moved or deleted. Put it back, or load it again from its new location. |
| Changes after an update do not show | Click the reload icon on the AniTube card in the extensions page, then refresh any open YouTube tabs. |

## Privacy and permissions

- Your AniList token, settings, channel list, cache and log are stored locally in the browser
  profile (`chrome.storage.local`). The extension talks only to YouTube pages and the AniList API.
- **identity** is used for the AniList sign-in window, **storage** for the data above, and the
  host permissions cover `youtube.com` (to read what you are watching) and `graphql.anilist.co`.

## For developers

### Build from source

Put your extension icon at `public/anitube.png` (a square PNG, 128×128 or larger); `manifest.json`
and both HTML pages reference it, and the build stops with a clear error if it is missing.

```bash
bun install        # or: npm install
bun run build      # or: npm run build   → writes the extension to AniTube/
```

`AniTube/` is the loadable extension (and is git-ignored). Load it with **Load unpacked** as
described above.

### Publish a release

1. Run `bun run build`.
2. Zip the generated **`AniTube`** folder so the zip contains that folder at its top level, and name
   the zip `AniTube.zip`.
3. On GitHub, create a new release and attach `AniTube.zip` as an asset.

### Layout

| Path | Role |
| --- | --- |
| `src/App.tsx`, `src/components/` | Dashboard (options page), including the Instructions tab |
| `src/popup/` | Toolbar popup: status, recent scrobbles, undo, Dashboard button |
| `src/extension/background.ts` | Service worker: AniList search/save/undo, writes cache and log |
| `src/extension/content.ts` | YouTube content script: detects channel and episode, triggers the scrobble |
| `src/components/Footer.tsx`, `src/hooks/useTheme.ts` | Global footer and light/dark theme |
| `src/core/` | Shared AniList client, title parser, allowlist, storage layer, auth |
| `public/manifest.json` | Extension manifest (copied to `AniTube/`) |

Colours are CSS-variable tokens in `src/index.css`, so use the `app-*` utilities rather than
hardcoded colours. `bun run dev` serves the dashboard as a plain web page (storage falls back to
`localStorage`), which is handy for working on the parser without reloading the extension. The
build is two Vite passes: `vite.config.ts` for the dashboard, popup and service worker, and
`vite.content.config.ts` for the content script, which must be a single classic script.
