export function openStorage() {
  return new Promise((resolve, reject) => {
    // GitHub Pages repositories on the same origin each get their own log.
    const scope = new URL('./', import.meta.url).pathname;
    const request = indexedDB.open(`repbook2:${scope}`, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('log');
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Close other copies of Repbook and reload.'));
  });
}

export function readStorage(db) {
  return new Promise((resolve, reject) => {
    const request = db.transaction('log').objectStore('log').get('snapshot');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function writeStorage(db, data, expectedRevision) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('log', 'readwrite');
    const store = transaction.objectStore('log');
    const current = store.get('snapshot');
    const next = expectedRevision + 1;
    let error;
    current.onsuccess = () => {
      if ((current.result?.revision ?? 0) !== expectedRevision) {
        error = new Error('RepBook2 was changed in another window. Reload to open the latest saved log.');
        error.name = 'RevisionConflict';
        transaction.abort();
        return;
      }
      store.put({ revision: next, data }, 'snapshot');
    };
    transaction.oncomplete = () => resolve(next);
    transaction.onabort = () => reject(error ?? transaction.error ?? new Error('The save was interrupted.'));
  });
}
