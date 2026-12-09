/**
 * Pure AES-256-GCM helpers (no native modules), so they run in Expo Go and in unit tests.
 * Format of a sealed value: "v1:" + base64(nonce[12] || ciphertext+tag).
 */
import { gcm } from '@noble/ciphers/aes.js';
import { bytesToUtf8, utf8ToBytes } from '@noble/ciphers/utils.js';
import { base64ToBytes, bytesToBase64 } from './base64';

const PREFIX = 'v1:';
const NONCE_BYTES = 12;

export type RandomBytes = (n: number) => Uint8Array;

export function sealBytes(key: Uint8Array, plain: Uint8Array, random: RandomBytes): Uint8Array {
  const nonce = random(NONCE_BYTES);
  const sealed = gcm(key, nonce).encrypt(plain);
  const out = new Uint8Array(nonce.length + sealed.length);
  out.set(nonce, 0);
  out.set(sealed, nonce.length);
  return out;
}

export function openBytes(key: Uint8Array, data: Uint8Array): Uint8Array {
  const nonce = data.subarray(0, NONCE_BYTES);
  const body = data.subarray(NONCE_BYTES);
  return gcm(key, nonce).decrypt(body);
}

export function sealString(key: Uint8Array, plain: string, random: RandomBytes): string {
  return PREFIX + bytesToBase64(sealBytes(key, utf8ToBytes(plain), random));
}

export function openString(key: Uint8Array, sealed: string): string {
  if (!sealed.startsWith(PREFIX)) throw new Error('Unknown cipher format');
  return bytesToUtf8(openBytes(key, base64ToBytes(sealed.slice(PREFIX.length))));
}
