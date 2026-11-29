# AniTube Scrobbler

A Manifest V3 extension that scrobbles anime from official YouTube channels (Muse, Ani-One,
Crunchyroll) to AniList. The extension **carries its own dashboard**: clicking the toolbar icon
shows a popup with your status and recent scrobbles, and its **Dashboard** button opens the full
dashboard in a tab. Everything you change there (channel allowlist, playlist→series cache,
scrobble log, settings, AniList login) is stored in `chrome.storage.local`, which the background
worker and the YouTube content script read too.

## Build and load

```bash
bun install        # or: npm install
bun run build      # or: npm run build   → AniTube/
```

1. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and pick the generated `AniTube/` folder (inside the project folder).
2. The dashboard opens on the **Instructions** tab on first install. Then go to **Account & Settings**.
3. Create an AniList client at https://anilist.co/settings/developer and set its **Redirect URL**
   to the address shown on that page (`https://kgpenkahpkafcpddcnnfgkmggdlglhko.chromiumapp.org/`;
   the manifest pins the extension ID so this does not change with the folder path).
4. Paste the Client ID, press **Sign in with AniList**, then watch an episode on an allowlisted channel.

## Layout

| Path | Role |
| --- | --- |
| `src/App.tsx`, `src/components/` | Dashboard (options page) |
| `src/popup/` | Toolbar popup: status, recent scrobbles, undo, Dashboard button |
| `src/extension/background.ts` | Service worker: AniList search/save/undo, writes cache + log |
| `src/extension/content.ts` | YouTube content script: detects channel/episode, triggers scrobble |
| `src/core/` | Shared AniList client, title parser, allowlist, storage layer, auth |
| `public/manifest.json` | Extension manifest (copied to `AniTube/`) |

`bun run dev` still serves the dashboard as a plain web page (storage falls back to `localStorage`),
which is handy for working on the parser without reloading the extension.

Build is two Vite passes (`vite.config.ts` for dashboard + popup + service worker, `vite.content.config.ts`
for the content script, which must be one classic script).
