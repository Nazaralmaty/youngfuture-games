var VERSION = '1chinese-2026-12-14';
var SHELL = ['./', './index.html', './style.css', './app.js', './course.js', '../lp/db.js', '../lp/ym.js',
             './content/hsk1a.js', './content/hsk1b.js', './content/hsk2a.js', './content/hsk2b.js',
             './assets/Rubik.ttf', './assets/Nunito.ttf', './assets/Onest.ttf', './img/cover.jpg', './img/bao-hero.png'];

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
  if (/\.(mp3|mp4)$/i.test(url.pathname)) return; // Safari plays media by Range requests, keep them off the cache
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
