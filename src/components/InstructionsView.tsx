import React from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';

type TargetView = 'account' | 'parser' | 'cache';

interface InstructionsViewProps {
  onNavigate: (view: TargetView) => void;
}

const QUICK_START: Array<{
  step: string;
  title: string;
  body: string;
  cta: string;
  target: TargetView;
}> = [
  {
    step: '01',
    title: 'Log in to AniList',
    body: 'Create an AniList client, paste its Client ID and sign in. Nothing is scrobbled until you do.',
    cta: 'Open Account & Settings',
    target: 'account',
  },
  {
    step: '02',
    title: 'Check your channels',
    body: 'Muse, Ani-One and Crunchyroll are on the allowlist by default. Enable, disable or add channels.',
    cta: 'Open Parser & Channels',
    target: 'parser',
  },
  {
    step: '03',
    title: 'Watch on YouTube',
    body: 'Play an episode from an allowlisted channel. At your threshold (80% by default) it scrobbles and a toast appears.',
    cta: 'See how it works below',
    target: 'parser',
  },
  {
    step: '04',
    title: 'Review and fix',
    body: 'Every scrobble is logged. Undo a mistake or point a playlist at the correct AniList series.',
    cta: 'Open Cache & Scrobble Log',
    target: 'cache',
  },
];

const TROUBLESHOOTING: Array<{ problem: string; fix: string }> = [
  {
    problem: 'Nothing scrobbles',
    fix: 'Check that you are signed in, the channel is on the allowlist and enabled, the title contains an episode number, the video is at least 60 seconds long, and no ad is playing when you pass the threshold.',
  },
  {
    problem: '"Not signed in" toast',
    fix: 'Sign in from Account & Settings. A video that failed for this reason is retried automatically once you are signed in.',
  },
  {
    problem: 'Wrong anime was matched',
    fix: 'Undo it from the Cache & Scrobble Log tab, then remap the playlist to the correct AniList series so later episodes use it.',
  },
  {
    problem: 'Sign-in window fails or closes',
    fix: 'The Redirect URL on AniList must match the one shown in Account & Settings exactly, including the trailing slash. If your browser still blocks the window, paste an access token instead.',
  },
  {
    problem: 'Extension disappeared or stopped working',
    fix: 'The folder you loaded was moved or deleted. Put it back, or load it again from its new location with Load unpacked.',
  },
  {
    problem: 'Changes after an update do not show',
    fix: 'Click the reload icon on the AniTube card in the browser extensions page, then refresh any open YouTube tabs.',
  },
];

const SectionTitle: React.FC<{ eyebrow: string; title: string }> = ({ eyebrow, title }) => (
  <div>
    <span className="text-xs font-mono text-app-accent">{eyebrow}</span>
    <h2 className="text-base font-semibold text-app-heading mt-0.5">{title}</h2>
  </div>
);

export const InstructionsView: React.FC<InstructionsViewProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h2 className="text-xl font-display font-bold text-app-heading">Welcome to AniTube Scrobbler</h2>
        <p className="text-sm text-app-text-muted mt-1.5 max-w-2xl leading-relaxed">
          AniTube watches the anime episodes you play on official YouTube channels and updates your
          AniList automatically. This page covers everything: logging in, how YouTube videos are
          analysed, editing the scrobbler, and fixing mistakes.
        </p>
      </div>

      {/* Release-zip install and update notes */}
      <section className="bg-app-surface border border-app-border rounded-xl p-6 space-y-3">
        <SectionTitle eyebrow="Installed from the release zip" title="Keep the folder, update by replacing it" />
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-app-text leading-relaxed">
          <li>
            The release contains a zip with the <span className="font-mono">AniTube</span> folder. You
            unzip it, then upload that folder with <strong>Load unpacked</strong> on the extensions
            page (<span className="font-mono">chrome://extensions</span>,{' '}
            <span className="font-mono">brave://extensions</span> or{' '}
            <span className="font-mono">edge://extensions</span>, with Developer mode on). Browsers cannot
            load the zip itself, and you must pick the folder that directly contains{' '}
            <span className="font-mono">manifest.json</span>.
          </li>
          <li>
            AniTube runs from that folder, so keep it in a permanent place. Moving or deleting it
            disables the extension.
          </li>
          <li>
            To update: download the newer zip, unzip it, copy its files over the same folder
            (replace all), then press the reload icon on the AniTube card and refresh any YouTube
            tabs. Your login, channels, cache and log are kept. Removing the extension erases them.
          </li>
          <li>Pin the extension from the browser puzzle-piece menu so its icon is always visible.</li>
        </ul>
      </section>

      {/* Highlighted recommendation */}
      <aside
        className="flex gap-4 p-5 rounded-xl border border-app-warning/40 bg-app-warning/10"
        role="note"
        aria-label="Recommendation: use an ad blocker"
      >
        <ShieldCheck className="w-6 h-6 text-app-warning shrink-0 mt-0.5" />
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-app-warning">
            Recommended: use an ad blocker, or an ad-blocking browser such as Brave
          </h3>
          <p className="text-xs text-app-text leading-relaxed">
            AniTube pauses its checks while a YouTube ad is on screen, so a mid-roll ad around the
            scrobble point delays the scrobble until the ad ends. Blocking ads keeps playback
            uninterrupted and scrobbles prompt. Brave blocks ads out of the box and runs this
            extension like any Chromium browser: open <span className="font-mono">brave://extensions</span>,
            turn on Developer mode and use Load unpacked. A browser extension that blocks YouTube ads
            works too.
          </p>
        </div>
      </aside>

      {/* Quick start */}
      <section className="space-y-4">
        <SectionTitle eyebrow="Quick start" title="Four steps to your first scrobble" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {QUICK_START.map((item) => (
            <div
              key={item.step}
              className="bg-app-surface border border-app-border rounded-xl p-5 flex flex-col gap-3"
            >
              <div>
                <span className="text-xs font-mono text-app-accent">{item.step}</span>
                <h3 className="text-sm font-semibold text-app-heading mt-0.5">{item.title}</h3>
                <p className="text-xs text-app-text-muted mt-1.5 leading-relaxed">{item.body}</p>
              </div>
              {item.step !== '03' && (
                <button
                  type="button"
                  onClick={() => onNavigate(item.target)}
                  className="mt-auto self-start inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-semibold text-app-accent hover:text-app-accent bg-app-accent/10 hover:bg-app-accent/20 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  {item.cta}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Logging in */}
      <section className="bg-app-surface border border-app-border rounded-xl p-6 space-y-3">
        <SectionTitle eyebrow="Account & Settings" title="Logging in to AniList" />
        <ol className="list-decimal pl-5 space-y-1.5 text-xs text-app-text leading-relaxed">
          <li>
            Open the AniList developer page and create a new client. Set its Redirect URL to the
            address shown on the Account &amp; Settings tab (use the Copy button).
          </li>
          <li>Paste the Client ID into the Client ID field and press Sign in with AniList.</li>
          <li>
            Approve the AniList prompt. Your username appears in the top bar and the toolbar popup.
          </li>
          <li>
            Optional: change the scrobble threshold (50–95%), switch the YouTube toast on or off and
            set how long it stays.
          </li>
        </ol>
        <p className="text-xs text-app-text-muted leading-relaxed">
          If the sign-in window will not open in your browser, you can paste an AniList access token
          into the box below the Sign in button instead.
        </p>
      </section>

      {/* YouTube analysis */}
      <section className="bg-app-surface border border-app-border rounded-xl p-6 space-y-3">
        <SectionTitle eyebrow="Behind the scenes" title="How AniTube analyses YouTube videos" />
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-app-text leading-relaxed">
          <li>
            It runs only on YouTube watch pages. It reads the channel ID, handle and name from the page
            and checks them against your allowlist. The display name is used only when no ID or handle
            can be read, because anyone can name a channel &quot;Crunchyroll&quot;.
          </li>
          <li>
            The video title is cleaned (tags such as [English Sub] and channel prefixes are removed) and
            the episode number plus any season or part hint are extracted.
          </li>
          <li>
            Trailers, PVs, openings, endings, previews and similar uploads are ignored, as are videos
            under 60 seconds and anything played during an ad.
          </li>
          <li>
            When playback reaches your threshold it looks up the playlist in the cache. A new playlist
            is searched on AniList, the best match is chosen and remembered for the rest of that
            playlist.
          </li>
          <li>
            Your AniList progress is updated, the event is written to the log and a toast appears on the
            player with Undo and Dashboard buttons. Each video is scrobbled once per page visit.
          </li>
        </ul>
      </section>

      {/* Editing */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-app-surface border border-app-border rounded-xl p-6 space-y-3">
          <SectionTitle eyebrow="Parser & Channels" title="Editing the scrobbler" />
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-app-text leading-relaxed">
            <li>
              Paste any YouTube title into the parser to see the cleaned title, episode, season hint,
              the rule that matched and the live AniList candidates. Use it to check how a channel names
              its episodes.
            </li>
            <li>
              Use the status control on a channel to enable or disable it. Built-in channels can be
              switched off but not removed.
            </li>
            <li>
              Add a channel with its name, YouTube channel ID (starts with UC), @handle and region. The
              ID is in the channel&apos;s About section under Share, Copy channel ID.
            </li>
            <li>Changes apply on YouTube immediately, with no reload.</li>
          </ul>
        </div>

        <div className="bg-app-surface border border-app-border rounded-xl p-6 space-y-3">
          <SectionTitle eyebrow="Cache & Scrobble Log" title="Reviewing and fixing" />
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-app-text leading-relaxed">
            <li>
              The playlist map links each YouTube playlist to an AniList series. If a playlist matched
              the wrong series, open Remap on its row, search AniList and pick the correct one.
            </li>
            <li>Delete a mapping to let AniTube detect that playlist again from scratch.</li>
            <li>
              The activity log lists every scrobble with its progress change. Filter by status and press
              Undo to restore the previous progress, or to remove the entry if the scrobble created it.
            </li>
            <li>Clear Cache and Clear Log empty the playlist map and the history.</li>
          </ul>
        </div>
      </section>

      {/* Popup & toast */}
      <section className="bg-app-surface border border-app-border rounded-xl p-6 space-y-3">
        <SectionTitle eyebrow="Everyday use" title="Toolbar popup and YouTube toast" />
        <p className="text-xs text-app-text leading-relaxed">
          Click the AniTube icon in the toolbar for a quick view: who you are signed in as, your last
          four scrobbles with Undo, and a Dashboard button that opens this page. After each scrobble the
          player also shows a toast with Undo and Dashboard buttons. Pin the extension from the browser
          puzzle-piece menu so the icon is always visible.
        </p>
      </section>

      {/* Troubleshooting */}
      <section className="bg-app-surface border border-app-border rounded-xl p-6 space-y-4">
        <SectionTitle eyebrow="Troubleshooting" title="When something does not work" />
        <dl className="divide-y divide-app-border">
          {TROUBLESHOOTING.map((item) => (
            <div key={item.problem} className="py-3 first:pt-0 last:pb-0">
              <dt className="text-xs font-semibold text-app-heading">{item.problem}</dt>
              <dd className="text-xs text-app-text-muted mt-1 leading-relaxed">{item.fix}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
};
