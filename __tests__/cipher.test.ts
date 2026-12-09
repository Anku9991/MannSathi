import { randomBytes as nodeRandom } from 'crypto';
import { base64ToBytes, bytesToBase64 } from '@/storage/base64';
import { openString, sealString } from '@/storage/cipher';

const random = (n: number) => new Uint8Array(nodeRandom(n));

describe('base64', () => {
  it('round-trips all lengths', () => {
    for (let len = 0; len < 40; len++) {
      const bytes = random(len);
      expect(Array.from(base64ToBytes(bytesToBase64(bytes)))).toEqual(Array.from(bytes));
    }
  });
  it('matches Node encoding', () => {
    const bytes = random(33);
    expect(bytesToBase64(bytes)).toBe(Buffer.from(bytes).toString('base64'));
  });
});

describe('AES-GCM seal/open', () => {
  const key = random(32);

  it('round-trips unicode (Hindi) text', () => {
    const text = 'आज मन थोड़ा भारी है — but okay';
    expect(openString(key, sealString(key, text, random))).toBe(text);
  });

  it('does not store plaintext and uses a fresh nonce each time', () => {
    const a = sealString(key, 'secret note', random);
    const b = sealString(key, 'secret note', random);
    expect(a).not.toContain('secret');
    expect(a).not.toBe(b);
  });

  it('fails with the wrong key (crypto-shredding)', () => {
    const sealed = sealString(key, 'hello', random);
    expect(() => openString(random(32), sealed)).toThrow();
  });

  it('detects tampering', () => {
    const sealed = sealString(key, 'hello', random);
    const bytes = base64ToBytes(sealed.slice(3));
    bytes[bytes.length - 1]! ^= 1;
    expect(() => openString(key, 'v1:' + bytesToBase64(bytes))).toThrow();
  });
});
