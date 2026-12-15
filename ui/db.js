// IndexedDB-Zugriff für importierte Pakete und Spielstände (mit Fehlerbehandlung).
const DB_NAME = 'elderlikes';
const DB_VERSION = 1;
let dbPromise = null;

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in globalThis)) {
      reject(new Error('IndexedDB ist in diesem Browser nicht verfügbar.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('packs')) db.createObjectStore('packs', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('saves')) db.createObjectStore('saves', { keyPath: 'slot' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Datenbank konnte nicht geöffnet werden.'));
    req.onblocked = () => reject(new Error('Datenbank ist blockiert. Bitte andere Tabs schließen.'));
  });
  dbPromise.catch(() => {
    dbPromise = null;
  });
  return dbPromise;
}

async function tx(store, mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    let result;
    const req = fn(s);
    if (req) req.onsuccess = () => (result = req.result);
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error || new Error('Datenbankfehler'));
    t.onabort = () => reject(t.error || new Error('Speichern abgebrochen (evtl. Speicher voll).'));
  });
}

export const db = {
  listPacks: () => tx('packs', 'readonly', (s) => s.getAll()),
  getPack: (id) => tx('packs', 'readonly', (s) => s.get(id)),
  putPack: (rec) => tx('packs', 'readwrite', (s) => s.put(rec)),
  deletePack: (id) => tx('packs', 'readwrite', (s) => s.delete(id)),
  listSaves: () => tx('saves', 'readonly', (s) => s.getAll()),
  getSave: (slot = 'current') => tx('saves', 'readonly', (s) => s.get(slot)),
  putSave: (rec) => tx('saves', 'readwrite', (s) => s.put({ slot: 'current', ...rec })),
  deleteSave: (slot = 'current') => tx('saves', 'readwrite', (s) => s.delete(slot)),
};
