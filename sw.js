// Offline support. Network first, so players get updates when online; the saved copy covers the rest.
const CACHE = 'race-bike-pro-v1.17';
const FILES = ['./', 'index.html', 'sim.js', 'art.js', 'game.js', 'manifest.webmanifest', 'sprites/sprites.json', 'fonts/passion-one-700.woff2', 'fonts/barlow-condensed-600.woff2', 'fonts/barlow-condensed-700.woff2', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));

// Only this game's old copies are removed: other games on the same address keep theirs.
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('race-bike-pro-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.pathname.endsWith('/version.json')) return; // always checked online
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request, { cache: 'no-cache' });
      if (res.ok) e.waitUntil(cache.put(e.request, res.clone()));
      return res;
    } catch (err) {
      return await cache.match(e.request, { ignoreSearch: true }) || Response.error();
    }
  })());
});
