/**
 * Local history database. Every row's payload is AES-GCM encrypted before it is written;
 * only the id, record kind and timestamp (needed for ordering) are stored in clear.
 */
import { File } from 'expo-file-system';
import * as SQLite from 'expo-sqlite';
import { decryptString, encryptString } from './keyStore';
import { writesAllowed } from './writeGate';

export const DB_NAME = 'mannsaathi.db';

export type RecordKind = 'checkin' | 'calm';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

const MIGRATIONS: string[] = [
  `CREATE TABLE IF NOT EXISTS records (
     id TEXT PRIMARY KEY NOT NULL,
     kind TEXT NOT NULL,
     created_at INTEGER NOT NULL,
     payload TEXT NOT NULL
   );
   CREATE INDEX IF NOT EXISTS idx_records_kind_time ON records(kind, created_at);`,
];

async function migrate(db: SQLite.SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA secure_delete = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    await db.execAsync(MIGRATIONS[version]!);
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
}

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME).then(async (db) => {
      await migrate(db);
      return db;
    });
  }
  return dbPromise;
}

export async function putRecord<T>(kind: RecordKind, id: string, createdAt: number, value: T): Promise<void> {
  if (!writesAllowed()) return;
  const db = await getDb();
  const payload = await encryptString(JSON.stringify(value));
  await db.runAsync(
    'INSERT OR REPLACE INTO records (id, kind, created_at, payload) VALUES (?, ?, ?, ?)',
    id,
    kind,
    createdAt,
    payload,
  );
}

export async function listRecords<T>(kind: RecordKind, sinceMs = 0): Promise<T[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ payload: string }>(
    'SELECT payload FROM records WHERE kind = ? AND created_at >= ? ORDER BY created_at ASC',
    kind,
    sinceMs,
  );
  const out: T[] = [];
  for (const r of rows) {
    try {
      out.push(JSON.parse(await decryptString(r.payload)) as T);
    } catch {
      // A row that cannot be decrypted (e.g. key was reset) is skipped rather than crashing the app.
    }
  }
  return out;
}

export async function deleteRecord(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM records WHERE id = ?', id);
}

/** Closes and deletes the database file (plus WAL/SHM side files). */
export async function destroyDatabase(): Promise<void> {
  if (dbPromise) {
    try {
      const db = await dbPromise;
      await db.execAsync('DELETE FROM records; VACUUM;');
      await db.closeAsync();
    } catch {
      // ignore — we delete the file next
    }
    dbPromise = null;
  }
  try {
    await SQLite.deleteDatabaseAsync(DB_NAME);
  } catch {
    // Database may not exist yet.
  }
}

/** True if the database file or its WAL/SHM side files are still on disk (used to verify a wipe). */
export function databaseFilesExist(): boolean {
  try {
    const dir: string = SQLite.defaultDatabaseDirectory;
    return ['', '-wal', '-shm', '-journal'].some((suffix) => new File(dir, `${DB_NAME}${suffix}`).exists);
  } catch {
    return false;
  }
}

/** Native check is synchronous; kept async-compatible with the web version. */
export async function refreshDatabaseExists() {
  return databaseFilesExist();
}
