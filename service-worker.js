const CACHE_NAME = 'moto-rider-v12';
const ASSETS = [
  './', './index.html', './manifest.json', './icon-192.png', './icon-512.png',
  './sebova-logo.jpg', './moto-rider-theme.mp3',
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .catch(() => {}) // e.g. the CDN entry can't be precached without internet on first install - not fatal
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache-first, refresh in the background ("stale-while-revalidate").
// A cached copy (once it exists) is served INSTANTLY with no network wait at all,
// which is what makes fully-offline launches reliable - the previous network-first
// strategy always tried the network first, which is slower and, on some Android/TWA
// combinations, doesn't always fall back to the cache cleanly for the very first
// (top-level) navigation request. This still refreshes the cache in the background
// whenever there IS a connection, so the game stays up to date.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request).then((networkResponse) => {
        if (networkResponse && (networkResponse.ok || networkResponse.type === 'opaque')) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return networkResponse;
      }).catch(() => cached);
      return cached || networkFetch;
    })
  );
});
