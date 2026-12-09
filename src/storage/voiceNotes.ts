/**
 * Voice notes: the recorder writes to a temporary file, which we immediately read,
 * encrypt (AES-GCM) into the private voice-notes folder, and delete. To play one back we
 * decrypt to a short-lived cache file that is removed after playback.
 */
import { File } from 'expo-file-system';
import * as Crypto from 'expo-crypto';
import { appDirs, ensureDir } from './files';
import { decryptBytes, encryptBytes } from './keyStore';

const ext = (uri: string) => (uri.match(/\.(\w+)$/)?.[1] ?? 'm4a').toLowerCase();

export async function saveVoiceNote(tmpUri: string): Promise<string> {
  const src = new File(tmpUri);
  const bytes = await src.bytes();
  const sealed = await encryptBytes(bytes);
  const id = `${Crypto.randomUUID()}.${ext(tmpUri)}`;
  const out = new File(ensureDir(appDirs.voice()), `${id}.enc`);
  out.create({ overwrite: true });
  await out.write(sealed);
  try {
    src.delete();
  } catch {
    // temp file may already be gone
  }
  return id;
}

/** Decrypts to a temporary playable file; call the returned cleanup when done. */
export async function openVoiceNote(id: string): Promise<{ uri: string; cleanup: () => void }> {
  const sealed = await new File(appDirs.voice(), `${id}.enc`).bytes();
  const plain = await decryptBytes(sealed);
  const tmp = new File(ensureDir(appDirs.recordingTmp()), `play-${Date.now()}-${id}`);
  tmp.create({ overwrite: true });
  await tmp.write(plain);
  return {
    uri: tmp.uri,
    cleanup: () => {
      try {
        tmp.delete();
      } catch {
        // ignore
      }
    },
  };
}

export function deleteVoiceNote(id: string) {
  try {
    new File(appDirs.voice(), `${id}.enc`).delete();
  } catch {
    // ignore
  }
}

export function discardTemp(uri: string | null | undefined) {
  if (!uri) return;
  try {
    new File(uri).delete();
  } catch {
    // ignore
  }
}
