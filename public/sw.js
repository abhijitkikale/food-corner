/* Food Corner service worker: makes the web app installable and usable offline.
   Network first, so people always get the newest version when online; falls back to the last copy when offline. */
const CACHE = 'foodcorner-v5';
// A new version waits until the person taps "Update" in the app (it then sends SKIP_WAITING).
self.addEventListener('message', (e) => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never touch other sites (YouTube thumbnails, transcript service)
  e.respondWith(
    // Pages are always re-checked with the server (GitHub Pages lets browsers keep them for 10 minutes); hashed files can use the normal cache.
    fetch(req, req.mode === 'navigate' ? { cache: 'no-cache' } : undefined)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('/food-corner/index.html')))
  );
});
