import React from 'react';
import { ExternalLink, ShieldCheck } from 'lucide-react';

const FOOTER_LINKS: Array<{ label: string; href: string }> = [
  { label: 'AniList.co', href: 'https://anilist.co' },
  { label: 'YouTube.com', href: 'https://www.youtube.com' },
  { label: 'GitHub', href: 'https://github.com/RustyUjjwal/AniTube' },
];

export const Footer: React.FC = () => (
  <footer className="flex-1 min-w-0 bg-app-bg py-8 px-6 flex items-center justify-center">
    <div className="w-full max-w-[1360px] mx-auto flex flex-col items-center justify-between gap-6 text-xs font-mono text-app-text-muted text-center">
      <div className="flex flex-col items-center gap-4">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3">
          <ShieldCheck className="w-5 h-5 text-app-text-muted shrink-0 mb-1 sm:mb-0" />
          <span className="leading-relaxed">
            AniTube Scrobbler © 2026. Settings, cache and log are stored locally in your browser.
          </span>
        </div>
        <div className="flex flex-col sm:flex-row justify-center items-center gap-1.5 sm:gap-4 text-center">
          <span className="leading-relaxed px-4 sm:px-0">UNOFFICIAL ANILIST SCROBBLER FOR YOUTUBE ANIME</span>
          <span className="hidden sm:inline opacity-50" aria-hidden="true">
            ●
          </span>
          <span className="leading-relaxed px-4 sm:px-0">POWERED BY ANILIST GRAPHQL</span>
        </div>
      </div>

      <nav aria-label="Footer links" className="flex flex-row flex-wrap items-center justify-center gap-6 mt-2">
        {FOOTER_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            target="_blank"
            rel="noreferrer"
            className="text-app-text-muted hover:text-app-heading transition-colors flex items-center gap-1.5"
          >
            {link.label} <ExternalLink className="w-3.5 h-3.5" />
          </a>
        ))}
      </nav>
    </div>
  </footer>
);
