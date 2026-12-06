var VERSION = '1math-2026-12-07';
var SHELL = ['./', './index.html', './style.css', './app.js', './course.js', '../lp/db.js', './box3d.js',
             './content/_mx.js', './content/alg1.js', './content/alg2.js', './content/geo1.js', './content/geo2.js',
             './vendor/three.module.js', './vendor/three.core.js', './assets/Montserrat.ttf', './lesson/poster.jpg'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION)
    .then(function (c) { return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); })); })
    .then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys()
    .then(function (keys) { return Promise.all(keys.map(function (k) { return k === VERSION ? null : caches.delete(k); })); })
    .then(function () { return self.clients.claim(); }));
});

function put(req, res) {
  if (res && res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
  return res;
}

self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (/\.mp4$/i.test(url.pathname) || /\/1math\/games\//.test(url.pathname)) return;
  if (/\.(png|jpg|jpeg|webp|svg|ttf|woff2)$/i.test(url.pathname)) {
    e.respondWith(caches.match(req).then(function (hit) { return hit || fetch(req).then(function (res) { return put(req, res); }); }));
    return;
  }
  e.respondWith(fetch(req).then(function (res) { return put(req, res); }).catch(function () {
    return caches.match(req).then(function (hit) {
      return hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error());
    });
  }));
});
