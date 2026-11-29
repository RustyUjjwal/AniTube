import { fetchAniListViewer } from './anilist';
import { STORAGE_KEYS, storage } from './storage';
import type { StoredAuth } from './types';

function hasIdentity(): boolean {
  return typeof chrome !== 'undefined' && Boolean(chrome.identity?.launchWebAuthFlow);
}

/** The redirect URL to register in the AniList developer console (extension only). */
export function getRedirectUrl(): string | null {
  return hasIdentity() ? chrome.identity.getRedirectURL() : null;
}

async function saveToken(accessToken: string): Promise<StoredAuth> {
  const token = accessToken.trim();
  const viewer = await fetchAniListViewer(token);
  const auth: StoredAuth = {
    accessToken: token,
    userId: viewer.id,
    username: viewer.name,
    avatarUrl: viewer.avatarUrl,
  };
  await storage.set(STORAGE_KEYS.AUTH, auth);
  return auth;
}

/** Implicit-grant sign-in through chrome.identity. Runs from the dashboard page. */
export async function signInWithAniList(clientId: string): Promise<StoredAuth> {
  const id = clientId.trim();
  if (!id) throw new Error('Enter your AniList Client ID first.');
  if (!hasIdentity()) {
    throw new Error('Sign-in only works inside the installed extension. Paste an access token instead.');
  }

  const authUrl = `https://anilist.co/api/v2/oauth/authorize?client_id=${encodeURIComponent(
    id
  )}&response_type=token`;
  const redirect = await chrome.identity.launchWebAuthFlow({ url: authUrl, interactive: true });
  if (!redirect) throw new Error('AniList sign-in was cancelled.');

  const hash = new URL(redirect).hash.slice(1);
  const accessToken = new URLSearchParams(hash).get('access_token');
  if (!accessToken) throw new Error('AniList did not return an access token.');
  return saveToken(accessToken);
}

/** Fallback for `vite dev` (no chrome.identity): verify and store a pasted token. */
export function connectWithToken(token: string): Promise<StoredAuth> {
  return saveToken(token);
}

export async function signOut(): Promise<void> {
  await storage.remove(STORAGE_KEYS.AUTH);
}
