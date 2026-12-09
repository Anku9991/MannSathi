/**
 * AES-256-GCM with the browser's WebCrypto API, using a non-extractable key. Produces the
 * same "v1:" format as cipher.ts (nonce[12] || ciphertext+tag, base64), so data sealed on
 * either side can be opened by the other (checked in __tests__/webCipher.test.ts).
 */
import { base64ToBytes, bytesToBase64 } from './base64';

const PREFIX = 'v1:';
const NONCE_BYTES = 12;
const subtle = () => globalThis.crypto.subtle;

export const generateWebKey = () =>
  subtle().generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) as Promise<CryptoKey>;

export async function webSealBytes(key: CryptoKey, plain: Uint8Array): Promise<Uint8Array> {
  const nonce = globalThis.crypto.getRandomValues(new Uint8Array(NONCE_BYTES));
  const sealed = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv: nonce }, key, plain as BufferSource));
  const out = new Uint8Array(NONCE_BYTES + sealed.length);
  out.set(nonce, 0);
  out.set(sealed, NONCE_BYTES);
  return out;
}

export async function webOpenBytes(key: CryptoKey, data: Uint8Array): Promise<Uint8Array> {
  const nonce = data.slice(0, NONCE_BYTES);
  const body = data.slice(NONCE_BYTES);
  return new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: nonce }, key, body));
}

export async function webSealString(key: CryptoKey, plain: string): Promise<string> {
  return PREFIX + bytesToBase64(await webSealBytes(key, new TextEncoder().encode(plain)));
}

export async function webOpenString(key: CryptoKey, sealed: string): Promise<string> {
  if (!sealed.startsWith(PREFIX)) throw new Error('Unknown cipher format');
  return new TextDecoder().decode(await webOpenBytes(key, base64ToBytes(sealed.slice(PREFIX.length))));
}
