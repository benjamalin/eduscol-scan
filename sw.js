// Service worker : garde l'application en cache pour fonctionner sans réseau.
const CACHE = 'eduscol-scan-v7';
const FILES = ['./', './index.html', './data.json', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './match.js', './scripts/themes.js', './sheet-script.gs', './zxing.min.js'];

self.addEventListener('install', e => {
  // l'index ISBN est facultatif : son absence ne doit pas empêcher l'installation
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES).then(() => Promise.all(['./isbn-index.json', './themes.json'].map(f => c.add(f).catch(() => {}))))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // API en ligne : pas de cache
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => {
      const net = fetch(e.request).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      }).catch(() => hit || (e.request.mode === 'navigate' ? caches.match('./index.html') : undefined));
      return hit || net;
    })
  );
});
