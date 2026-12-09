/**
 * Web: the data key is a NON-EXTRACTABLE WebCrypto AES-256 key kept in IndexedDB. Page
 * scripts can use it to encrypt and decrypt, but its raw bytes can never be read or copied
 * out of the browser. (A browser can't offer the phone keystore's hardware protection:
 * anyone using the same browser profile could open the app.)
 */
import { idbDestroy, idbExists, idbGet, idbPut } from './idb';
import { generateWebKey, webOpenBytes, webOpenString, webSealBytes, webSealString } from './webCipher';

const KEY_ID = 'dataKey.v1';
let cached: Promise<CryptoKey> | null = null;

export const randomBytes = (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n));

export function getDataKey(): Promise<CryptoKey> {
  if (!cached) {
    cached = (async () => {
      const existing = await idbGet<CryptoKey>('keys', KEY_ID);
      if (existing) return existing;
      const fresh = await generateWebKey();
      await idbPut('keys', fresh, KEY_ID);
      return fresh;
    })();
    cached.catch(() => {
      cached = null;
    });
  }
  return cached;
}

export const encryptString = async (p: string) => webSealString(await getDataKey(), p);
export const decryptString = async (s: string) => webOpenString(await getDataKey(), s);
export const encryptBytes = async (p: Uint8Array) => webSealBytes(await getDataKey(), p);
export const decryptBytes = async (s: Uint8Array) => webOpenBytes(await getDataKey(), s);

/** The key lives in the same browser database as the data, so destroying it removes that database. */
export async function destroyDataKey() {
  cached = null;
  await idbDestroy();
}

export async function dataKeyExists(): Promise<boolean> {
  try {
    // Never open (and so re-create) the database just to look.
    if (!(await idbExists())) return false;
    return (await idbGet('keys', KEY_ID)) !== undefined;
  } catch {
    return false;
  }
}
