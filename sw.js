// Naikkan angka versi jika mengubah daftar file APP_SHELL
const CACHE_NAME = 'keuangan-toko-v3';

const APP_SHELL = [
  './index.html',
  './style.css',
  './app.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        APP_SHELL.map((url) =>
          fetch(url, { cache: 'reload' }).then((res) => {
            if (res && res.ok && res.type === 'basic') {
              return cache.put(url, res);
            }
          })
        )
      )
    )
  );
  });

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Guard bug Chrome DevTools & abaikan non-GET (POST ke GAS)
  if (req.cache === 'only-if-cached' && req.mode !== 'same-origin') return;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Jangan cache request lintas domain (Google Apps Script, Google Sheets, dll.)
  if (url.origin !== self.location.origin) return;

  // Satu key kanonis tanpa query (?v=...) supaya cache offline tidak dobel/usang
  const cacheKey = req.mode === 'navigate'
    ? './index.html'
    : url.origin + url.pathname;

  // Network-First: selalu cek versi terbaru dari GitHub Pages dulu (revalidasi ETag)
  // Jika offline/putus sinyal, baru pakai cache
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(cacheKey).then((cached) => {
          if (cached) return cached;
          if (req.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return Response.error();
        })
      )
  );
});
