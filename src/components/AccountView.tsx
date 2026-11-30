import React, { useState } from 'react';
import { Check, Copy, ExternalLink, KeyRound, LogIn, LogOut, Undo2 } from 'lucide-react';
import { getRedirectUrl } from '../core/auth';
import type {
  AniListViewer,
  OfficialChannel,
  PlaylistMapping,
  ScrobbleRecord,
  ScrobblerSettings,
} from '../core/types';

interface AccountViewProps {
  channels: OfficialChannel[];
  settings: ScrobblerSettings;
  viewer: AniListViewer | null;
  authLoading: boolean;
  authError: string | null;
  playlistCache: Record<string, PlaylistMapping>;
  scrobbleLog: ScrobbleRecord[];
  onUpdateSettings: (partial: Partial<ScrobblerSettings>) => void;
  onSignIn: () => Promise<void>;
  onConnectToken: (token: string) => Promise<void>;
  onDisconnectAniList: () => void;
  onUndoScrobble: (recordId: string) => Promise<void>;
}

export const AccountView: React.FC<AccountViewProps> = ({
  channels,
  settings,
  viewer,
  authLoading,
  authError,
  playlistCache,
  scrobbleLog,
  onUpdateSettings,
  onSignIn,
  onConnectToken,
  onDisconnectAniList,
  onUndoScrobble,
}) => {
  const [tokenInput, setTokenInput] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const redirectUrl = getRedirectUrl();

  const handleCopyRedirect = async () => {
    if (!redirectUrl) return;
    await navigator.clipboard.writeText(redirectUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleVerifyToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    await onConnectToken(tokenInput.trim());
    setTokenInput('');
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-6 border-b border-app-border">
        <div>
          <span className="text-xs font-mono text-app-accent">01. Register an AniList app</span>
          <h3 className="text-sm font-semibold text-app-heading mt-1">Create a Client ID</h3>
          <p className="text-xs text-app-text-muted mt-1 leading-relaxed">
            In the AniList developer console, create a client and set its Redirect URL to the address
            shown below.
          </p>
        </div>
        <div className="md:border-l md:border-app-border md:pl-6">
          <span className="text-xs font-mono text-app-accent">02. Sign in</span>
          <h3 className="text-sm font-semibold text-app-heading mt-1">Paste the Client ID</h3>
          <p className="text-xs text-app-text-muted mt-1 leading-relaxed">
            Enter it below and press Sign in. The token is stored in the extension and used by the
            background worker.
          </p>
        </div>
        <div className="md:border-l md:border-app-border md:pl-6">
          <span className="text-xs font-mono text-app-accent">03. Watch on YouTube</span>
          <h3 className="text-sm font-semibold text-app-heading mt-1">Scrobbling is automatic</h3>
          <p className="text-xs text-app-text-muted mt-1 leading-relaxed">
            Episodes from allowlisted channels are scrobbled at your threshold. Everything shows up in
            Cache &amp; Scrobble Log here.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 bg-app-surface border border-app-border rounded-xl divide-y divide-app-border">
          <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-app-heading">AniList &amp; preferences</h2>
              <p className="text-xs text-app-text-muted mt-0.5">
                Saved to the extension&apos;s storage and applied on YouTube immediately.
              </p>
            </div>
            <a
              href="https://anilist.co/settings/developer"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-app-accent hover:text-app-accent whitespace-nowrap shrink-0"
            >
              AniList Developer Console
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <label className="block">
                <span className="block text-xs text-app-text-muted mb-1.5">AniList OAuth Client ID</span>
                <input
                  type="text"
                  value={settings.aniListClientId}
                  onChange={(e) => onUpdateSettings({ aniListClientId: e.target.value })}
                  placeholder="e.g. 19482"
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono bg-app-bg border border-app-border rounded-lg text-app-heading focus:border-app-accent"
                />
              </label>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="threshold-slider" className="text-xs text-app-text-muted">
                    Scrobble Progress Threshold
                  </label>
                  <span className="text-xs font-mono font-semibold text-app-accent tabular-nums">
                    {Math.round(settings.scrobbleThreshold * 100)}%
                  </span>
                </div>
                <input
                  id="threshold-slider"
                  type="range"
                  min={50}
                  max={95}
                  step={5}
                  value={Math.round(settings.scrobbleThreshold * 100)}
                  onChange={(e) =>
                    onUpdateSettings({ scrobbleThreshold: Number(e.target.value) / 100 })
                  }
                  className="w-full accent-app-accent cursor-pointer mt-2.5"
                />
                <div className="flex justify-between text-[11px] font-mono text-app-text-muted mt-1 tabular-nums">
                  <span>50%</span>
                  <span>80% default</span>
                  <span>95%</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <label className="flex items-center gap-2.5 text-sm text-app-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showToast}
                  onChange={(e) => onUpdateSettings({ showToast: e.target.checked })}
                  className="w-4 h-4 accent-app-accent cursor-pointer"
                />
                Show scrobble toast on YouTube
              </label>
              <label className="flex items-center justify-between gap-3 text-xs text-app-text-muted">
                Toast duration
                <select
                  value={settings.toastDurationMs}
                  onChange={(e) => onUpdateSettings({ toastDurationMs: Number(e.target.value) })}
                  className="min-h-[38px] px-3 py-1.5 text-sm bg-app-bg border border-app-border rounded-lg text-app-heading"
                >
                  {[4000, 8000, 12000, 20000].map((ms) => (
                    <option key={ms} value={ms}>
                      {ms / 1000}s
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="p-4 rounded-lg bg-app-bg border border-app-border space-y-2">
              <div className="text-xs text-app-text-muted">Redirect URL to register on AniList</div>
              {redirectUrl ? (
                <div className="flex items-center gap-3">
                  <div className="text-xs font-mono text-app-accent break-all flex-1">{redirectUrl}</div>
                  <button
                    type="button"
                    onClick={handleCopyRedirect}
                    className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 text-xs font-medium text-app-text bg-app-surface-hover hover:bg-app-border rounded-md cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              ) : (
                <p className="text-xs text-app-text-muted">
                  Available once this page is open inside the installed extension.
                </p>
              )}
            </div>
          </div>

          <div className="p-6 space-y-3.5">
            <div>
              <h3 className="text-sm font-semibold text-app-heading">AniList session</h3>
              <p className="text-xs text-app-text-muted mt-0.5">
                Signing in enables YouTube scrobbling and writes progress to your AniList. Signed out,
                nothing is scrobbled.
              </p>
            </div>

            {viewer ? (
              <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-app-bg border border-app-success/30">
                <div className="flex items-center gap-3">
                  {viewer.avatarUrl ? (
                    <img
                      src={viewer.avatarUrl}
                      alt={viewer.name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-app-border-strong"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-app-surface-hover" />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-app-heading">{viewer.name}</p>
                    <p className="text-xs text-app-success tabular-nums">
                      Authenticated · AniList User ID {viewer.id}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onDisconnectAniList}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 text-xs font-medium text-app-text hover:text-app-heading bg-app-surface-hover hover:bg-app-border rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Disconnect
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  disabled={authLoading || !settings.aniListClientId.trim()}
                  className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs font-semibold text-app-on-accent bg-app-accent hover:bg-app-accent-hover disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4" />
                  {authLoading ? 'Waiting for AniList…' : 'Sign in with AniList'}
                </button>

                <form onSubmit={handleVerifyToken} className="flex flex-wrap items-center gap-2.5">
                  <div className="relative flex-1 min-w-[220px]">
                    <KeyRound className="w-4 h-4 text-app-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="password"
                      value={tokenInput}
                      onChange={(e) => setTokenInput(e.target.value)}
                      placeholder="…or paste an AniList access_token"
                      aria-label="AniList OAuth access token"
                      className="w-full min-h-[42px] pl-10 pr-3.5 py-2 text-xs font-mono bg-app-bg border border-app-border rounded-lg text-app-heading focus:border-app-accent"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authLoading || !tokenInput.trim()}
                    className="min-h-[42px] px-4 py-2 text-xs font-semibold text-app-heading bg-app-surface-hover hover:bg-app-border disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Verify &amp; Connect
                  </button>
                </form>
                {authError && <p className="text-xs text-app-error">{authError}</p>}
              </div>
            )}
          </div>
        </section>

        <section className="xl:col-span-5 bg-app-surface border border-app-border rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-app-border flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-app-heading">Recent scrobbles</h2>
            <span className="text-xs font-mono text-app-text-muted tabular-nums">
              {Math.round(settings.scrobbleThreshold * 100)}% rule
            </span>
          </div>

          <div className="p-5 space-y-3">
            {scrobbleLog.length === 0 ? (
              <p className="text-xs text-app-text-muted leading-relaxed py-3">
                Watch an episode on an allowlisted channel to scrobble automatically.
              </p>
            ) : (
              <div className="divide-y divide-app-border max-h-72 overflow-y-auto">
                {scrobbleLog.slice(0, 6).map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-app-heading truncate">{item.mediaTitle}</p>
                      <p className="text-[11px] text-app-text-muted tabular-nums mt-0.5">
                        Ep {item.episodeNumber} · {item.channelName} ·{' '}
                        <span
                          className={
                            item.status === 'undone'
                              ? 'text-app-warning'
                              : item.status === 'synced'
                              ? 'text-app-success'
                              : 'text-app-accent'
                          }
                        >
                          {item.status}
                        </span>
                      </p>
                    </div>
                    {item.status !== 'undone' && (
                      <button
                        type="button"
                        onClick={() => void onUndoScrobble(item.id)}
                        className="inline-flex items-center justify-center w-8 h-8 text-app-text-muted hover:text-app-heading bg-app-surface-hover hover:bg-app-border rounded-md cursor-pointer shrink-0"
                        title="Undo scrobble"
                        aria-label={`Undo ${item.mediaTitle} episode ${item.episodeNumber}`}
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="pt-3 border-t border-app-border grid grid-cols-2 gap-2 text-[11px] text-app-text-muted">
              <span>Allowlisted channels</span>
              <span className="font-mono text-app-text tabular-nums text-right">
                {channels.filter((c) => c.enabled).length}
              </span>
              <span>Cached playlists</span>
              <span className="font-mono text-app-text tabular-nums text-right">
                {Object.keys(playlistCache).length}
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
