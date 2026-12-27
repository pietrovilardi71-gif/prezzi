const CACHE_NAME = 'archivio-prezzi-v16';
const MODEL_CACHE = 'modello-v1'; // file grandi: restano tra un aggiornamento e l'altro
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './zxing.min.js', './jsbarcode.min.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== MODEL_CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

// Subito dalla cache (veloce e offline), aggiornando in background
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.pathname.includes('/mp/') || url.pathname.includes('/mediapipe-models/')) {
    e.respondWith(caches.open(MODEL_CACHE).then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok) await c.put(e.request, res.clone());
      return res;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  const fresh = fetch(e.request).then(async (res) => {
    if (res.ok) await (await caches.open(CACHE_NAME)).put(e.request, res.clone());
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.match(e.request).then((c) => c || fresh));
});
