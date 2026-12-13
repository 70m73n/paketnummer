/* Service Worker von Paketnummer.
 *
 * Zwei Aufgaben:
 * 1. Teilen-Ziel: Android schickt ein geteiltes Bild per POST an /teilen.
 *    Der Service Worker fängt die Anfrage ab, bevor sie das Netz erreicht,
 *    legt das Bild im lokalen Speicher (IndexedDB, Speicher "inbox") ab und
 *    leitet auf die App um. Das Bild wird an keinen Server geschickt.
 * 2. Offline: Die App-Dateien werden beim Installieren zwischengespeichert.
 *
 * Dateiliste und Version setzt der Build ein (vite.config.ts).
 */
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const CACHE = 'paketnummer-' + VERSION;
const DB_NAME = 'paketnummer';
const DB_VERSION = 1;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('paketnummer-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function openDb() {
  return new Promise((resolve, reject) => {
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
}

async function storeShared(files) {
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction('inbox', 'readwrite');
    const store = tx.objectStore('inbox');
    const now = Date.now();
    for (const file of files) store.add({ blob: file, name: file.name || 'code', receivedAt: now });
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

async function handleShare(request) {
  try {
    const data = await request.formData();
    const files = data.getAll('code').filter((f) => f && typeof f === 'object' && f.size > 0);
    const images = files.filter((f) => (f.type || '').startsWith('image/'));
    if (!images.length) {
      return Response.redirect('/?teilen=' + (files.length ? 'kein-bild' : 'leer'), 303);
    }
    await storeShared(images);
    return Response.redirect('/?teilen=ok', 303);
  } catch {
    return Response.redirect('/?teilen=fehler', 303);
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return; // Ablauffristen nie mit einem alten Cache-Eintrag umgehen.

  if (request.method === 'POST' && url.pathname === '/teilen') {
    event.respondWith(handleShare(request));
    return;
  }
  if (request.method !== 'GET') return;

  // Seitenaufrufe: zuerst Netz, offline die gespeicherte App.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/index.html').then((r) => r || caches.match('/'))),
    );
    return;
  }

  // Dateien: zuerst Zwischenspeicher.
  event.respondWith(
    caches.match(request).then(
      (hit) =>
        hit ||
        fetch(request).then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy));
          }
          return res;
        }),
    ),
  );
});
