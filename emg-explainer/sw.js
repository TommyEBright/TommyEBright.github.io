// Service worker: keeps the explainer working offline. Bump VERSION when you change any file.
const VERSION = 'ex-1.6.6';
const CORE = ['./', 'index.html', 'origin.html', 'nervous-system.html', 'css/style.css', 'manifest.webmanifest', 'js/app.js', 'js/origin.js', 'js/nervous.js', 'escape-room.html', 'js/dsp.js', 'data/nhe.json', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then((r) => { const c = r.clone(); if (r.ok) caches.open(VERSION).then((x) => x.put(req, c)); return r; }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
