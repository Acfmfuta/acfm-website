// ACFM FUTA service worker — offline shell + fresh content
const V = 'acfm-__VERSION__';
const SHELL = ['/', '/offline.html', '/assets/css/main.css', '/assets/js/app.js', '/assets/img/logo-white.png', '/assets/img/icon-192.png', '/manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/admin') || url.pathname.startsWith('/assets/audio/')) return;
  // pages and data: network first, fall back to cache
  if (req.mode === 'navigate' || url.pathname.startsWith('/data/')) {
    e.respondWith(fetch(req).then((r) => { const copy = r.clone(); caches.open(V).then((c) => c.put(req, copy)); return r; })
      .catch(() => caches.match(req).then((r) => r || (req.mode === 'navigate' ? caches.match('/offline.html') : undefined))));
    return;
  }
  // static assets: cache first
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(V).then((c) => c.put(req, copy)); } return r; })));
});
