// Echo Pup service worker: always the newest page when online, the last seen page when offline.
// It never touches /api (scores, tickets, stats) and never answers from the cache while the network works.
const CACHE = 'echopup-1';
const FILES = ['/', '/icon-192.png', '/icon-512.png'];
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('echopup-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then((r) => {
          if (r.ok && u.pathname === '/' && !u.search) {
            const copy = r.clone();
            e.waitUntil(caches.open(CACHE).then((c) => c.put('/', copy)));
          }
          return r;
        })
        .catch(() => caches.match('/').then((r) => r || Response.error())),
    );
  } else if (FILES.includes(u.pathname)) {
    e.respondWith(fetch(e.request).catch(() => caches.match(u.pathname).then((r) => r || Response.error())));
  }
});
