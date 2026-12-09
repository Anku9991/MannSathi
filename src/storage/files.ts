import { Directory, Paths } from 'expo-file-system';

/** Private folders the app writes to. All are removed by "Delete all my data". */
export const appDirs = {
  voice: () => new Directory(Paths.document, 'voice-notes'),
  exports: () => new Directory(Paths.cache, 'exports'),
  recordingTmp: () => new Directory(Paths.cache, 'recording-tmp'),
};

export function ensureDir(dir: Directory): Directory {
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

export function removeDir(dir: Directory) {
  try {
    if (dir.exists) dir.delete();
  } catch {
    // already gone
  }
}
