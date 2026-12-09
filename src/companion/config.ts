/**
 * Where the companion server lives. Set at build time, e.g. in `.env`:
 *   EXPO_PUBLIC_COMPANION_URL=https://companion.example.org
 * This is only an address, not a secret: the AI key stays on the server.
 * When it is not set, the companion is hidden everywhere in the app.
 */
const raw = (process.env.EXPO_PUBLIC_COMPANION_URL ?? '').trim().replace(/\/+$/, '');

/** Plain http is allowed only for local development (your own computer or Wi-Fi network). */
function acceptable(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('https://')) return true;
  return __DEV__ && url.startsWith('http://');
}

export const COMPANION_URL = acceptable(raw) ? raw : '';
export const companionAvailable = COMPANION_URL.length > 0;
