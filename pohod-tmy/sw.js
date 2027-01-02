// Сначала сеть, при её отсутствии кэш. При каждом выпуске менять VERSION.
const VERSION = 'pohod-tmy-10';
const FILES = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['main', 'data', 'war', 'sim', 'sim2', 'render', 'rig', 'art', 'scene', 'icons', 'audio', 'save'].map((n) => `js/${n}.js`)];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('pohod-tmy-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
// Проверка без сети: dev/offline.html просит отвечать только из кэша
let dead = false;
self.addEventListener('message', (e) => { if (e.data === 'offline' || e.data === 'online') { dead = e.data === 'offline'; e.source.postMessage(dead ? 'dead' : 'live'); } });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION), old = await c.match(e.request, { ignoreSearch: true });
    const net = dead ? Promise.reject(new Error('offline')) : fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok && !u.search) c.put(e.request, r.clone()); return r; });
    if (!old) return net;
    // слабая сеть не должна держать игру: через 2.5 секунды отдаём сохранённое
    return Promise.race([net.catch(() => old), new Promise((ok) => setTimeout(() => ok(old), 2500))]).then((r) => (r && r.ok ? r : old));
  })());
});
