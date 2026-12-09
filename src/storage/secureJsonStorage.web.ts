/**
 * Web settings storage: the settings JSON is encrypted with the same non-extractable key
 * and kept in IndexedDB (never in plain localStorage).
 */
import type { StateStorage } from 'zustand/middleware';
import { idbDelete, idbDestroy, idbExists, idbGet, idbPut } from './idb';
import { decryptString, encryptString } from './keyStore';
import { writesAllowed } from './writeGate';

export const secureJsonStorage: StateStorage = {
  getItem: async (name) => {
    try {
      if (!(await idbExists())) return null; // don't create an empty database just by reading
      const sealed = await idbGet<string>('kv', name);
      return sealed ? await decryptString(sealed) : null;
    } catch {
      return null;
    }
  },
  setItem: async (name, value) => {
    if (!writesAllowed()) return;
    await idbPut('kv', await encryptString(value), name);
  },
  removeItem: async (name) => {
    await idbDelete('kv', name).catch(() => undefined);
  },
};

export const SECURE_KEYS = ['ms.settings', 'ms.dataKey.v1'] as const;

/** Settings live in the browser database, which "Delete all my data" removes as a whole. */
export async function removeAllSecureKeys() {
  await idbDestroy();
  // Clean up anything the earlier preview build left in plain localStorage.
  SECURE_KEYS.forEach((k) => globalThis.localStorage?.removeItem(k));
}
