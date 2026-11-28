/**
 * Mini-Hülle um IndexedDB. Wird nur vom Editor genutzt:
 *  - "kv":    Entwurf der Beladung (JSON)
 *  - "fotos": im Editor geladene Fotos (Blob), Schlüssel = Dateiname
 */
const DB_NAME = 'beladungstrainer';
const VERSION = 1;
export type Speicher = 'kv' | 'fotos';

let dbPromise: Promise<IDBDatabase> | undefined;

function db(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
        if (!d.objectStoreNames.contains('fotos')) d.createObjectStore('fotos');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    dbPromise.catch(() => (dbPromise = undefined));
  }
  return dbPromise;
}

function anfrage<T>(store: Speicher, modus: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  return db().then(
    (d) =>
      new Promise<T>((resolve, reject) => {
        const tx = d.transaction(store, modus);
        const req = f(tx.objectStore(store));
        tx.oncomplete = () => resolve(req.result as T);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
  );
}

export const idb = {
  lies: <T>(store: Speicher, key: string) => anfrage<T | undefined>(store, 'readonly', (s) => s.get(key)),
  schreib: (store: Speicher, key: string, wert: unknown) => anfrage<IDBValidKey>(store, 'readwrite', (s) => s.put(wert, key)),
  loesch: (store: Speicher, key: string) => anfrage<undefined>(store, 'readwrite', (s) => s.delete(key)),
  schluessel: (store: Speicher) => anfrage<IDBValidKey[]>(store, 'readonly', (s) => s.getAllKeys()),
  leeren: (store: Speicher) => anfrage<undefined>(store, 'readwrite', (s) => s.clear()),
};
