// Service worker: keeps the explainer working offline. Bump VERSION when you change any file.
const VERSION = 'jx-1.1.0';
const CORE = ['./', 'index.html', 'power.html', 'css/style.css', 'js/app.js', 'data/walk.json', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-180.png', 'icons/marjon-logo-white.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then((r) => { const copy = r.clone(); if (r.ok) caches.open(VERSION).then((c) => c.put(req, copy)); return r; }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
