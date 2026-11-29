import type { ParsedEpisode } from './types';

const NON_EPISODE_PATTERNS: Array<{ regex: RegExp; reason: string }> = [
  { regex: /\b(official\s+)?(trailer|teaser|pv\s*\d*|promotional\s+video)\b/i, reason: 'Trailer or promotional video' },
  { regex: /\b(opening|ending|op\s*\d*|ed\s*\d*)\s*(theme|song|creditless|ver\.?|version)?\b/i, reason: 'Opening or ending theme clip' },
  { regex: /\b(episode\s*\d+\s*preview|next\s+episode\s+preview|\bpreview\b)\b/i, reason: 'Episode preview clip' },
  { regex: /\b(best\s+moments|highlight|compilation|recap\s+special|shorts)\b/i, reason: 'Clip or compilation' },
];

const CHANNEL_SUFFIX_REGEX =
  /\s*[|｜\-–—]\s*(Muse\s+(Asia|India|Malaysia|Indonesia|Philippines|Vietnam|Thailand|SG)|Ani-?One(\s+(Asia|India|Thailand|Vietnam|Philippines))?|Crunchyroll(\s+Collection)?)\s*$/gi;

const LEADING_BRACKET_REGEX =
  /^\s*(?:【(?![^】]*(?:episode|ep\.?\s*\d|第\s*\d+\s*話))[^】]*】|\[(?![^\]]*(?:episode|ep\.?\s*\d))[^\]]*\]|\([^)]*(?:sub|dub|ani-?one|muse|official|multi)[^)]*\))\s*/gi;

const TRAILING_TAG_REGEX =
  /\s*(?:【(?!(?:\s*\d{1,4}\s*】|[^】]*(?:episode|ep\.?\s*\d|第\s*\d+\s*話)))[^】]*】|\[[^\]]*(?:sub|dub|eng|english|hindi|tamil|telugu|multi|full|hd|1080p|4k|official|uncensored|muse|ani-?one|crunchyroll|cc)[^\]]*\]|\([^)]*(?:sub|dub|eng|english|hindi|multi|full|official|cc)[^)]*\))\s*/gi;

const LANGUAGE_EXTRACT_REGEX =
  /(?:\[|【|\()([^\]】)]*(?:english\s*sub|eng\s*sub|multi-?sub|hindi\s*dub|english\s*dub|subtitled|dual\s*audio)[^\]】)]*)(?:\]|】|\))/i;

interface EpisodePattern {
  name: string;
  regex: RegExp;
  titleGroup: number;
  episodeGroup: number;
}

const EPISODE_PATTERNS: EpisodePattern[] = [
  {
    name: 'Leading Bracket Episode ([Ep 04] Title)',
    regex: /^(?:【|\[)\s*(?:Episode|Ep\.?)\s*0*(\d{1,4})\s*(?:】|\])\s*(.+)$/i,
    titleGroup: 2,
    episodeGroup: 1,
  },
  {
    name: 'Dash / Pipe + Episode N',
    regex: /^(.+?)\s*(?:[-–—|｜:：]+)\s*(?:Episode|Ep\.?)\s*0*(\d{1,4})(?:\b|$)/i,
    titleGroup: 1,
    episodeGroup: 2,
  },
  {
    name: 'Title + Episode N (space-delimited)',
    regex: /^(.+?)\s+(?:Episode|Ep\.?)\s*0*(\d{1,4})(?:\b|$)/i,
    titleGroup: 1,
    episodeGroup: 2,
  },
  {
    name: 'Season/Episode shorthand (S2E04 / E04)',
    regex: /^(.+?)\s+(?:S\d+\s*)?E0*(\d{1,4})(?:\b|$)/i,
    titleGroup: 1,
    episodeGroup: 2,
  },
  {
    name: 'Hash Episode (#04)',
    regex: /^(.+?)\s*(?:[-–—|｜])?\s*#0*(\d{1,4})(?:\b|$)/i,
    titleGroup: 1,
    episodeGroup: 2,
  },
  {
    name: 'Japanese Episode Marker (第04話)',
    regex: /^(.+?)\s*第\s*0*(\d{1,4})\s*話/i,
    titleGroup: 1,
    episodeGroup: 2,
  },
  {
    name: 'Bracketed Episode ([04] / 【04】)',
    regex: /^(.+?)\s*(?:\[|【)\s*(?:Ep\.?\s*)?0*(\d{1,4})\s*(?:\]|】)/i,
    titleGroup: 1,
    episodeGroup: 2,
  },
  {
    name: 'Bare Dash / Pipe Episode (Title - 04)',
    regex: /^(.+?)\s*(?:[-–—|｜]+)\s*0*(\d{1,4})(?:\s*[-–—|｜:].*|\s*$)/i,
    titleGroup: 1,
    episodeGroup: 2,
  },
];

function extractSeasonAndPart(rawSeriesTitle: string): {
  baseTitle: string;
  seasonHint: number | null;
  partHint: number | null;
} {
  let working = rawSeriesTitle.trim();
  let seasonHint: number | null = null;
  let partHint: number | null = null;

  // Extract Part / Cour hint (e.g. "Part 2", "Cour 2")
  const partMatch = working.match(/\b(?:Part|Cour)\s*0*(\d{1,2})\b/i);
  if (partMatch) {
    partHint = parseInt(partMatch[1], 10);
  }

  // Extract Season hint ("Season 2", "2nd Season", "S2")
  const seasonWordMatch = working.match(/\bSeason\s*0*(\d{1,2})\b/i);
  const ordinalSeasonMatch = working.match(/\b(\d{1,2})(?:st|nd|rd|th)\s+Season\b/i);
  const shortSeasonMatch = working.match(/\bS0*(\d{1,2})\b(?!\s*E\d)/i);
  const romanMatch = working.match(/\s+(II|III|IV|V)$/);

  if (seasonWordMatch) {
    seasonHint = parseInt(seasonWordMatch[1], 10);
    working = working.replace(seasonWordMatch[0], ' ');
  } else if (ordinalSeasonMatch) {
    seasonHint = parseInt(ordinalSeasonMatch[1], 10);
    working = working.replace(ordinalSeasonMatch[0], ' ');
  } else if (shortSeasonMatch) {
    seasonHint = parseInt(shortSeasonMatch[1], 10);
    working = working.replace(shortSeasonMatch[0], ' ');
  } else if (romanMatch) {
    const romanMap: Record<string, number> = { II: 2, III: 3, IV: 4, V: 5 };
    seasonHint = romanMap[romanMatch[1]] ?? null;
    working = working.replace(romanMatch[0], ' ');
  }

  // Strip trailing separators & redundant whitespace
  working = working
    .replace(/\b(?:Part|Cour)\s*0*\d{1,2}\b/i, ' ')
    .replace(/\s*[-–—|｜:：]+\s*$/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return {
    baseTitle: working || rawSeriesTitle.trim(),
    seasonHint,
    partHint,
  };
}

/**
 * Parses an official YouTube anime channel video title into structured series metadata
 * ready for AniList Page.media(search: ...) lookup.
 */
export function parseYouTubeAnimeTitle(rawTitle: string): ParsedEpisode {
  const input = rawTitle.trim();
  const languageMatch = input.match(LANGUAGE_EXTRACT_REGEX);
  const languageTag = languageMatch ? languageMatch[1].trim() : undefined;

  // Check for non-episode uploads (trailers, OPs/EDs, previews)
  for (const rule of NON_EPISODE_PATTERNS) {
    if (rule.regex.test(input)) {
      return {
        rawTitle: input,
        cleanedTitle: input,
        episodeNumber: null,
        seasonHint: null,
        partHint: null,
        searchQuery: '',
        matchedPattern: 'Skipped (Non-episode)',
        isNonEpisode: true,
        nonEpisodeReason: rule.reason,
        languageTag,
      };
    }
  }

  // Strip channel suffixes, leading publisher tags, and subtitle tags
  let normalized = input;
  let prev = '';
  while (prev !== normalized) {
    prev = normalized;
    normalized = normalized
      .replace(LEADING_BRACKET_REGEX, '')
      .replace(CHANNEL_SUFFIX_REGEX, '')
      .replace(TRAILING_TAG_REGEX, ' ')
      .trim();
  }

  // Remove any remaining empty brackets or trailing dividers
  normalized = normalized.replace(/\s*[|｜]\s*$/, '').replace(/\s{2,}/g, ' ').trim();

  // Also check if S#E# shorthand gives us an explicit season before stripping
  const combinedSeMatch = normalized.match(/\bS0*(\d{1,2})\s*E0*(\d{1,4})\b/i);

  for (const pattern of EPISODE_PATTERNS) {
    const match = normalized.match(pattern.regex);
    if (match) {
      const candidateSeries = match[pattern.titleGroup].trim();
      const episodeNumber = parseInt(match[pattern.episodeGroup], 10);

      if (!Number.isNaN(episodeNumber) && episodeNumber > 0) {
        const { baseTitle, seasonHint: extractedSeason, partHint } =
          extractSeasonAndPart(candidateSeries);

        const seasonHint =
          extractedSeason ?? (combinedSeMatch ? parseInt(combinedSeMatch[1], 10) : null);

        // Build clean search query for AniList
        const queryParts = [baseTitle];
        if (seasonHint && seasonHint > 1) {
          queryParts.push(`Season ${seasonHint}`);
        }
        if (partHint && partHint > 1) {
          queryParts.push(`Part ${partHint}`);
        }

        return {
          rawTitle: input,
          cleanedTitle: baseTitle,
          episodeNumber,
          seasonHint,
          partHint,
          searchQuery: queryParts.join(' ').trim(),
          matchedPattern: pattern.name,
          isNonEpisode: false,
          languageTag,
        };
      }
    }
  }

  // Fallback: no episode number detected
  const { baseTitle, seasonHint, partHint } = extractSeasonAndPart(normalized);
  return {
    rawTitle: input,
    cleanedTitle: baseTitle,
    episodeNumber: null,
    seasonHint,
    partHint,
    searchQuery: baseTitle,
    matchedPattern: 'No episode marker found',
    isNonEpisode: true,
    nonEpisodeReason: 'No episode number pattern detected in video title',
    languageTag,
  };
}
