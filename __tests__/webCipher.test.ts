/** The browser (WebCrypto) and phone (@noble) AES-GCM code must read each other's data. */
import { openString, sealString } from '@/storage/cipher';
import { webOpenString, webSealString } from '@/storage/webCipher';
import { webcrypto } from 'node:crypto';

const subtle = webcrypto.subtle;
const raw = webcrypto.getRandomValues(new Uint8Array(32));
const random = (n: number) => webcrypto.getRandomValues(new Uint8Array(n));

beforeAll(() => {
  if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto });
});

const importKey = () =>
  subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']) as Promise<CryptoKey>;

describe('web cipher', () => {
  it('round-trips text, including Hindi', async () => {
    const key = await importKey();
    const msg = 'आज मन थोड़ा भारी है — but okay';
    const sealed = await webSealString(key, msg);
    expect(sealed.startsWith('v1:')).toBe(true);
    expect(sealed).not.toContain('भारी');
    expect(await webOpenString(key, sealed)).toBe(msg);
  });

  it('is compatible with the native cipher format in both directions', async () => {
    const key = await importKey();
    expect(openString(raw, await webSealString(key, 'from web'))).toBe('from web');
    expect(await webOpenString(key, sealString(raw, 'from phone', random))).toBe('from phone');
  });

  it('rejects tampered data', async () => {
    const key = await importKey();
    const sealed = await webSealString(key, 'secret');
    const flipped = sealed.slice(0, -4) + (sealed.slice(-4) === 'AAAA' ? 'BBBB' : 'AAAA');
    await expect(webOpenString(key, flipped)).rejects.toBeTruthy();
  });
});
