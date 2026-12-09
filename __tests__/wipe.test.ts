/**
 * "Delete all my data" must remove everything, keep going if one step fails, and only
 * report success when nothing is left on disk.
 */
const disk = { db: true, voice: true, exports: true, tmp: true, key: true, settings: true, notifications: 3 };

jest.mock('@/storage/db', () => ({
  destroyDatabase: jest.fn(async () => {
    disk.db = false;
  }),
  databaseFilesExist: jest.fn(() => disk.db),
  refreshDatabaseExists: jest.fn(async () => disk.db),
}));
jest.mock('@/storage/files', () => {
  const dir = (k: 'voice' | 'exports' | 'tmp') => ({
    key: k,
    get exists() {
      return disk[k];
    },
  });
  return {
    appDirs: { voice: () => dir('voice'), exports: () => dir('exports'), recordingTmp: () => dir('tmp') },
    removeDir: jest.fn((d: { key: 'voice' | 'exports' | 'tmp' }) => {
      disk[d.key] = false;
    }),
  };
});
jest.mock('@/storage/keyStore', () => ({
  destroyDataKey: jest.fn(async () => {
    disk.key = false;
  }),
  dataKeyExists: jest.fn(async () => disk.key),
}));
jest.mock('@/storage/secureJsonStorage', () => ({
  removeAllSecureKeys: jest.fn(async () => {
    disk.settings = false;
  }),
}));
jest.mock('@/utils/reminders', () => ({
  cancelAllNotifications: jest.fn(async () => {
    disk.notifications = 0;
  }),
}));

import { destroyDatabase } from '@/storage/db';
import { deleteAllMyData, registerReset } from '@/storage/wipe';
import { writesAllowed } from '@/storage/writeGate';

const fresh = () =>
  Object.assign(disk, { db: true, voice: true, exports: true, tmp: true, key: true, settings: true, notifications: 3 });

describe('deleteAllMyData', () => {
  beforeEach(fresh);

  it('removes the database, files, reminders, key, settings and in-memory state', async () => {
    const reset = jest.fn();
    const off = registerReset(reset);
    const result = await deleteAllMyData();
    off();
    expect(result).toEqual({ ok: true, problems: [] });
    expect(disk).toEqual({
      db: false,
      voice: false,
      exports: false,
      tmp: false,
      key: false,
      settings: false,
      notifications: 0,
    });
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it('keeps going when a step fails, and reports what is left', async () => {
    (destroyDatabase as jest.Mock).mockImplementationOnce(async () => {
      throw new Error('locked');
    });
    const result = await deleteAllMyData();
    expect(result.ok).toBe(false);
    expect(result.problems).toEqual(['database']);
    // everything after the failing step still ran
    expect(disk.key).toBe(false);
    expect(disk.voice).toBe(false);
    expect(disk.notifications).toBe(0);
  });

  it('a throwing in-memory reset does not stop the others', async () => {
    const bad = registerReset(() => {
      throw new Error('x');
    });
    const good = jest.fn();
    const off = registerReset(good);
    const result = await deleteAllMyData();
    bad();
    off();
    expect(result.problems).toContain('memory');
    expect(good).toHaveBeenCalled();
    expect(disk.key).toBe(false);
  });

  it('blocks storage writes while wiping (e.g. stopping sounds logs calm minutes), then allows them again', async () => {
    let seen: boolean | null = null;
    const off = registerReset(() => {
      seen = writesAllowed();
    });
    await deleteAllMyData();
    off();
    expect(seen).toBe(false);
    expect(writesAllowed()).toBe(true);
  });
});
