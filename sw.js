// Service worker de Véga : l'appli fonctionne hors ligne. Réseau d'abord (les mises à jour arrivent vite),
// cache en secours. Changer CACHE à chaque version pour nettoyer l'ancien.
const CACHE = 'vega-v6';
const CORE = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/cycle.js', 'js/store.js', 'js/icons.js', 'js/cloud.js', 'js/config.js', 'js/weather.js', 'js/version.js', 'vendor/supabase.js',
  'fonts/outfit-latin-wght-normal.woff2', 'fonts/outfit-latin-ext-wght-normal.woff2',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match('index.html')))
  );
});
