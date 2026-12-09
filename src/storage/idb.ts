/**
 * Tiny promise wrapper around IndexedDB (web only). One database, three stores:
 *   keys     – the non-extractable CryptoKey (structured-cloned, never exported as bytes)
 *   kv       – encrypted settings
 *   records  – encrypted check-ins and calm sessions
 */
export const IDB_NAME = 'mannsaathi';
const VERSION = 1;
export type StoreName = 'keys' | 'kv' | 'records';

let dbPromise: Promise<IDBDatabase> | null = null;

const req = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

export function openIdb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const r = indexedDB.open(IDB_NAME, VERSION);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('keys')) db.createObjectStore('keys');
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      if (!db.objectStoreNames.contains('records')) db.createObjectStore('records', { keyPath: 'id' });
    };
    r.onsuccess = () => {
      const db = r.result;
      // Another tab deleting the database (e.g. "Delete all my data") closes this connection.
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    r.onerror = () => {
      dbPromise = null;
      reject(r.error);
    };
  });
  return dbPromise;
}

export async function idbGet<T>(store: StoreName, key: IDBValidKey): Promise<T | undefined> {
  const db = await openIdb();
  return req(db.transaction(store).objectStore(store).get(key)) as Promise<T | undefined>;
}

export async function idbPut(store: StoreName, value: unknown, key?: IDBValidKey): Promise<void> {
  const db = await openIdb();
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).put(value, key);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function idbDelete(store: StoreName, key: IDBValidKey): Promise<void> {
  const db = await openIdb();
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).delete(key);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbAll<T>(store: StoreName): Promise<T[]> {
  const db = await openIdb();
  return req(db.transaction(store).objectStore(store).getAll()) as Promise<T[]>;
}

export async function idbCount(store: StoreName): Promise<number> {
  const db = await openIdb();
  return req(db.transaction(store).objectStore(store).count());
}

/** Deletes the whole database from the browser. */
export async function idbDestroy(): Promise<void> {
  if (dbPromise) {
    try {
      (await dbPromise).close();
    } catch {
      // ignore
    }
    dbPromise = null;
  }
  await new Promise<void>((resolve, reject) => {
    const r = indexedDB.deleteDatabase(IDB_NAME);
    r.onsuccess = () => resolve();
    r.onerror = () => reject(r.error);
    r.onblocked = () => resolve(); // other tabs were told to close (onversionchange); deletion completes then
  });
}

/** True if the database still exists (browsers without indexedDB.databases() are assumed to be clean). */
export async function idbExists(): Promise<boolean> {
  const list = (await indexedDB.databases?.()) ?? null;
  return list ? list.some((d) => d.name === IDB_NAME) : false;
}
