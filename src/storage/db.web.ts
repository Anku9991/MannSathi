/**
 * Web history store: IndexedDB. Like the SQLite version, every payload is AES-GCM encrypted
 * before it is written; only the id, record kind and timestamp are stored in clear.
 */
import { idbAll, idbDelete, idbDestroy, idbExists, idbPut } from './idb';
import { decryptString, encryptString } from './keyStore';
import { writesAllowed } from './writeGate';

export const DB_NAME = 'mannsaathi';
export type RecordKind = 'checkin' | 'calm';
type Row = { id: string; kind: RecordKind; created_at: number; payload: string };

export async function putRecord<T>(kind: RecordKind, id: string, createdAt: number, value: T) {
  if (!writesAllowed()) return;
  const row: Row = { id, kind, created_at: createdAt, payload: await encryptString(JSON.stringify(value)) };
  await idbPut('records', row);
}

export async function listRecords<T>(kind: RecordKind, sinceMs = 0): Promise<T[]> {
  if (!(await idbExists())) return []; // reading must not create an empty database
  const rows = (await idbAll<Row>('records'))
    .filter((r) => r.kind === kind && r.created_at >= sinceMs)
    .sort((a, b) => a.created_at - b.created_at);
  const out: T[] = [];
  for (const r of rows) {
    try {
      out.push(JSON.parse(await decryptString(r.payload)) as T);
    } catch {
      // unreadable row (key was reset) — skip
    }
  }
  return out;
}

export async function deleteRecord(id: string) {
  await idbDelete('records', id);
}

/** Deletes the whole browser database: records, encrypted settings and the key. */
export async function destroyDatabase() {
  await idbDestroy();
}

let lastExists = false;
/** Synchronous check used after a wipe; refreshed by refreshDatabaseExists(). */
export const databaseFilesExist = () => lastExists;
export async function refreshDatabaseExists() {
  lastExists = await idbExists().catch(() => false);
  return lastExists;
}
