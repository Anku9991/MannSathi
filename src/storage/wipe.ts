/**
 * "Delete all my data": removes every piece of personal data the app has written.
 *  1. the encrypted history database (rows are VACUUMed, then the file is deleted)
 *  2. voice notes, export files and temporary recordings
 *  3. scheduled reminders and delivered notifications
 *  4. the encryption key and settings from the OS keystore (crypto-shredding: any
 *     stray copy of the encrypted data becomes unreadable)
 *  5. in-memory state (history, band readings, sounds that are playing)
 *
 * Every step runs even if an earlier one fails, and the result is then checked on disk,
 * so the person is only told "deleted" when nothing is left.
 */
import { databaseFilesExist, destroyDatabase, refreshDatabaseExists } from './db';
import { pauseWrites, resumeWrites } from './writeGate';
import { appDirs, removeDir } from './files';
import { dataKeyExists, destroyDataKey } from './keyStore';
import { removeAllSecureKeys } from './secureJsonStorage';
import { cancelAllNotifications } from '@/utils/reminders';

type Reset = () => void;
const resetters = new Set<Reset>();

/** Stores register a reset function so wiping also clears what is in memory. */
export function registerReset(fn: Reset) {
  resetters.add(fn);
  return () => resetters.delete(fn);
}

export type WipeStep = 'database' | 'files' | 'notifications' | 'key' | 'settings' | 'memory';

export interface WipeResult {
  ok: boolean;
  /** Steps that threw, or data still found afterwards */
  problems: WipeStep[];
}

const dirs = () => [appDirs.voice(), appDirs.exports(), appDirs.recordingTmp()];

export async function deleteAllMyData(): Promise<WipeResult> {
  const problems = new Set<WipeStep>();
  const step = async (name: WipeStep, fn: () => unknown) => {
    try {
      await fn();
    } catch {
      problems.add(name);
    }
  };

  pauseWrites();
  try {
    // 1. Clear memory first (stops sounds, resets stores). Any write this triggers is dropped.
    for (const fn of resetters) await step('memory', fn);
    // 2. Remove everything stored.
    await step('database', destroyDatabase);
    await step('files', () => dirs().forEach(removeDir));
    await step('notifications', cancelAllNotifications);
    await step('key', destroyDataKey);
    await step('settings', removeAllSecureKeys);

    // 3. Verify.
    await refreshDatabaseExists().catch(() => undefined);
    if (databaseFilesExist()) problems.add('database');
    if (
      dirs().some((d) => {
        try {
          return d.exists;
        } catch {
          return false;
        }
      })
    )
      problems.add('files');
    if (await dataKeyExists().catch(() => true)) problems.add('key');
  } finally {
    resumeWrites();
  }
  return { ok: problems.size === 0, problems: [...problems] };
}
