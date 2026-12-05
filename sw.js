// the great: service worker (lets the site install and open offline).
// When you change the site, change VERSION (v1 -> v2) so phones pick up the new files.
const VERSION = 'the-great-v1';
const CORE = ['./', 'index.html', 'css/styles.css', 'js/config.js', 'js/script.js', 'manifest.webmanifest', 'assets/favicon.png', 'assets/icons/icon-192.png', 'assets/images/logo-light.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;               // fonts and form posts go straight to the network
  if (req.mode === 'navigate') {                            // pages: network first, saved copy when offline
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put('index.html', copy)); return r; }).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; }).catch(() => hit);
    e.waitUntil(net.then(() => {}, () => {}));              // saved copy first, refreshed in the background for next time
    return hit || net;
  }));
});
