// Lokaler Speicher im Browser (IndexedDB). Nichts davon verlässt das Gerät.
// Der Service Worker (sw-template.js) schreibt geteilte Bilder in den Speicher "inbox";
// Name, Version und Speicher müssen dort gleich bleiben.
import type { Tour } from './tour';

export const DB_NAME = 'paketnummer';
export const DB_VERSION = 1;

export interface StoredImage {
  id: string;
  blob: Blob;
}

export interface InboxItem {
  id?: number;
  blob: Blob;
  name: string;
  receivedAt: number;
}

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('tours')) db.createObjectStore('tours', { keyPath: 'kind' });
      if (!db.objectStoreNames.contains('images')) db.createObjectStore('images', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('inbox')) db.createObjectStore('inbox', { keyPath: 'id', autoIncrement: true });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function run<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const req = fn(tx.objectStore(store));
        let result: T;
        if (req) req.onsuccess = () => (result = req.result);
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error ?? new Error('Speichern abgebrochen'));
      }),
  );
}

export const loadTour = (kind: Tour['kind']) => run<Tour | undefined>('tours', 'readonly', (s) => s.get(kind));
export const saveTour = (tour: Tour) => run<IDBValidKey>('tours', 'readwrite', (s) => s.put(tour));
export const deleteTour = (kind: Tour['kind']) => run<undefined>('tours', 'readwrite', (s) => s.delete(kind));

export const loadImage = (id: string) => run<StoredImage | undefined>('images', 'readonly', (s) => s.get(id));
export const saveImage = (img: StoredImage) => run<IDBValidKey>('images', 'readwrite', (s) => s.put(img));
export const deleteImages = (ids: string[]) =>
  run<undefined>('images', 'readwrite', (s) => {
    for (const id of ids) s.delete(id);
  });

/** Holt alle vom Service Worker abgelegten Bilder und leert den Eingang. */
export async function drainInbox(): Promise<InboxItem[]> {
  const items = await run<InboxItem[]>('inbox', 'readonly', (s) => s.getAll());
  if (items.length) await run<undefined>('inbox', 'readwrite', (s) => s.clear());
  return items.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
}

/** Bittet den Browser, die Daten nicht bei Speicherknappheit zu löschen. */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
