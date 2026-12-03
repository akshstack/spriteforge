const CACHE_NAME = 'spriteforge-pwa-v2';
const ASSETS = [
  './',
  './index.html',
  './downloads.html',
  './studio.html',
  './slicer.html',
  './vault.html',
  './flipbook.html',
  './stacker.html',
  './tilemap.html',
  './css/styles.css',
  './js/common.js',
  './js/home.js',
  './js/studio.js',
  './js/slicer.js',
  './js/vault.js',
  './js/flipbook.js',
  './js/stacker.js',
  './js/tilemap.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(c =>
      Promise.allSettled(
        ASSETS.map(url =>
          fetch(url, { redirect: 'follow' })
            .then(r => (r && r.ok && !r.redirected ? c.put(url, r) : null))
            .catch(() => null)
        )
      )
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).catch(async () => {
        const cached = await caches.match(e.request) || await caches.match('./index.html');
        return cached || Response.error();
      })
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(resp => {
        if (resp && resp.status === 200 && !resp.redirected && e.request.url.startsWith(self.location.origin)) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        }
        return resp;
      }).catch(() => Response.error());
    })
  );
});
