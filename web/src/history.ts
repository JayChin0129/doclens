let database: Promise<IDBDatabase> | undefined;

function openHistory() {
  return database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('doclens', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('history');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function readHistory<T>(): Promise<T[] | undefined> {
  const db = await openHistory();
  return new Promise((resolve, reject) => {
    const request = db.transaction('history').objectStore('history').get('recent');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveHistory(items: unknown[]) {
  const db = await openHistory();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction('history', 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    tx.objectStore('history').put(items.slice(0, 12), 'recent');
  });
}
