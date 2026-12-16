// Service worker: keeps the resource working offline. Bump VERSION when you change any file.
// It only ever removes its own old caches (the endo- ones), so it does not touch the other tools on this site.
const VERSION = 'endo-1.1.0';
const CORE = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'js/endocrine.js', 'game.html', 'css/game.css', 'js/game.js', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/marjon-logo-white.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('endo-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then((r) => { const c = r.clone(); if (r.ok) caches.open(VERSION).then((x) => x.put(req, c)); return r; }).catch(() => caches.open(VERSION).then((x) => x.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === 'navigate' ? x.match('index.html') : Response.error())))));
});
