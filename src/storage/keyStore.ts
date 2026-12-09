/**
 * The data-encryption key lives only in the OS keystore (iOS Keychain / Android Keystore)
 * via expo-secure-store. It never leaves the device and is not included in backups.
 */
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { bytesToHex, hexToBytes } from '@noble/ciphers/utils.js';
import { openBytes, openString, sealBytes, sealString } from './cipher';

const KEY_NAME = 'ms.dataKey.v1';
const secureOpts: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

let cachedKey: Uint8Array | null = null;

export const randomBytes = (n: number) => Crypto.getRandomBytes(n);

export async function getDataKey(): Promise<Uint8Array> {
  if (cachedKey) return cachedKey;
  const existing = await SecureStore.getItemAsync(KEY_NAME, secureOpts);
  if (existing) {
    cachedKey = hexToBytes(existing);
    return cachedKey;
  }
  const fresh = randomBytes(32);
  await SecureStore.setItemAsync(KEY_NAME, bytesToHex(fresh), secureOpts);
  cachedKey = fresh;
  return fresh;
}

export async function encryptString(plain: string): Promise<string> {
  return sealString(await getDataKey(), plain, randomBytes);
}

export async function decryptString(sealed: string): Promise<string> {
  return openString(await getDataKey(), sealed);
}

export async function encryptBytes(plain: Uint8Array): Promise<Uint8Array> {
  return sealBytes(await getDataKey(), plain, randomBytes);
}

export async function decryptBytes(sealed: Uint8Array): Promise<Uint8Array> {
  return openBytes(await getDataKey(), sealed);
}

/** Destroys the key. Anything encrypted with it becomes unreadable, even if a copy survived somewhere. */
export async function destroyDataKey(): Promise<void> {
  cachedKey = null;
  await SecureStore.deleteItemAsync(KEY_NAME, secureOpts);
}

export async function dataKeyExists(): Promise<boolean> {
  return (await SecureStore.getItemAsync(KEY_NAME, secureOpts)) !== null;
}
