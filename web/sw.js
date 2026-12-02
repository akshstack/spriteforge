const CACHE_NAME = 'spriteforge-pwa-v1';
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
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request).then(resp => {
      if (resp && resp.status === 200 && e.request.url.startsWith(self.location.origin)) {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
      }
      return resp;
    }).catch(() => caches.match('./index.html')))
  );
});
