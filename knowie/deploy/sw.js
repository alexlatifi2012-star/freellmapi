/* Knowie — service worker del deploy web (asset serviti dalla CDN) */
const CACHE = 'knowie-v3';
const BASE = 'https://cdn.jsdelivr.net/gh/alexlatifi2012-star/freellmapi@1650f82/knowie';
const ASSETS = [
  './index.html',
  BASE + '/app.css',
  BASE + '/js/app.js',
  BASE + '/js/core.js',
  BASE + '/js/store.js',
  BASE + '/js/ai.js',
  BASE + '/js/srs.js',
  BASE + '/js/md.js',
  BASE + '/js/icons.js',
  BASE + '/js/mascot.js',
  BASE + '/js/ui.js',
  BASE + '/js/chat.js',
  BASE + '/js/features.js',
  BASE + '/js/settings.js',
  './manifest.webmanifest',
  BASE + '/icons/icon-180.png',
  BASE + '/icons/mascot.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.allSettled(ASSETS.map((url) => cache.add(new Request(url, { mode: 'cors' })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin && req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put('./index.html', copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('./index.html').then((r) => r || caches.match(req)))
    );
    return;
  }

  if (url.origin !== self.location.origin && !url.href.startsWith(BASE)) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
