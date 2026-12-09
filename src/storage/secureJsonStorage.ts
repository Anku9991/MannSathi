/** Zustand `persist` storage backed by the OS keystore (small JSON blobs only, < 2 KB). */
import * as SecureStore from 'expo-secure-store';
import type { StateStorage } from 'zustand/middleware';
import { writesAllowed } from './writeGate';

const opts: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

// SecureStore keys may only contain [A-Za-z0-9._-]
const safe = (name: string) => name.replace(/[^A-Za-z0-9._-]/g, '_');

export const secureJsonStorage: StateStorage = {
  getItem: (name) => SecureStore.getItemAsync(safe(name), opts),
  setItem: (name, value) => (writesAllowed() ? SecureStore.setItemAsync(safe(name), value, opts) : undefined),
  removeItem: (name) => SecureStore.deleteItemAsync(safe(name), opts),
};

export const SECURE_KEYS = ['ms.settings', 'ms.dataKey.v1'] as const;

export async function removeAllSecureKeys() {
  await Promise.all(SECURE_KEYS.map((k) => SecureStore.deleteItemAsync(safe(k), opts).catch(() => undefined)));
}
