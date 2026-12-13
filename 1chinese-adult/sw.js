/*!
 * 1Chinese · офлайн.
 *
 * Ученик открывает платформу с телефона в дороге и в школе, где связь
 * пропадает на середине урока. Без этого файла пропавшая сеть означает
 * белый экран, хотя все тексты уже лежат в браузере.
 *
 * КАК УСТРОЕНО. Разметка, скрипты и стили берутся из сети, а копия
 * кладётся в кэш: новая версия доезжает до ученика сразу после push, и
 * при этом без сети открывается последняя виденная. Картинки, шрифты и
 * обложки — наоборот, сначала из кэша: они не меняются, а весят.
 *
 * ЧЕГО ЗДЕСЬ НЕТ. Supabase не кэшируется никогда: ответ базы,
 * положенный в кэш, — это чужой прогресс на чужом экране и просроченный
 * токен в кармане. Такие запросы просто идут в сеть.
 *
 * ВЕРСИЯ. Меняется при каждой выкатке, иначе старый кэш живёт вечно.
 * Активация сносит все чужие версии и сразу берёт управление: сломанная
 * версия чинится обычным push, а не просьбой «почистите браузер».
 */
var VERSION = '1zh-2026-12-13-0732';

/* Что имеет смысл положить заранее: без этого набора приложение не
   нарисует ни одного экрана. Звук (au/*.mp3) сюда не входит: Safari
   просит аудио кусками (Range), и ответ из кэша он не играет. */
var SHELL = [
  './',
  './index.html',
  './manifest.json',
  './app/style.css',
  './app/theme.css',
  './app/look.css',
  './app/world.js',
  './app/look.js',
  './img/guide-bye.webp',
  './img/guide-face.webp',
  './img/guide-greet.webp',
  './img/guide-happy.webp',
  './img/guide-hero.webp',
  './img/guide-listen.webp',
  './img/guide-oops.webp',
  './img/guide-teach.webp',
  './img/p-lao.webp',
  './img/p-li.webp',
  './app/zh.css',
  './app/db.js',
  './app/course.js',
  './app/zh.js',
  './app/app.js',
  './app/vendor/hanzi-writer.min.js',
  './app/content/a1.js',
  './app/content/a2.js',
  './app/content/a3.js',
  './app/content/a4.js',
  './app/content/a5.js',
  './app/content/a6.js',
  './app/content/a7.js',
  './app/content/a8.js',
  './app/content/a9.js',
  './app/content/a10.js',
  './app/content/a11.js',
  './app/content/a12.js',
  './app/content/b1.js',
  './app/content/b2.js',
  './app/content/b3.js',
  './app/content/b4.js',
  './app/content/b5.js',
  './app/content/b6.js',
  './app/content/b7.js',
  './app/content/b8.js',
  './app/content/b9.js',
  './app/content/b10.js',
  './app/content/b11.js',
  './app/content/b12.js',
  './app/strokes/a1.js',
  './app/strokes/a2.js',
  './app/strokes/a3.js',
  './app/strokes/a4.js',
  './app/strokes/a5.js',
  './app/strokes/a6.js',
  './app/strokes/a7.js',
  './app/strokes/a8.js',
  './app/strokes/a9.js',
  './app/strokes/a10.js',
  './app/strokes/a11.js',
  './app/strokes/a12.js',
  './app/strokes/b1.js',
  './app/strokes/b2.js',
  './app/strokes/b3.js',
  './app/strokes/b4.js',
  './app/strokes/b5.js',
  './app/strokes/b6.js',
  './app/strokes/b7.js',
  './app/strokes/b8.js',
  './app/strokes/b9.js',
  './app/strokes/b10.js',
  './app/strokes/b11.js',
  './app/strokes/b12.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSION)
      /* один недоступный файл не должен ронять установку целиком */
      .then(function (c) { return Promise.all(SHELL.map(function (u) {
        return c.add(u).catch(function () {});
      })); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        /* чистим только свои кэши: на том же домене может жить 1English */
        return k === VERSION || k.indexOf('1zh-') !== 0 ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function fromCacheFirst(req) {
  return caches.match(req).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
      return res;
    });
  });
}

function fromNetworkFirst(req) {
  return fetch(req).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req).then(function (hit) {
      if (hit) return hit;
      /* Запасной index.html отдаётся только вместо страницы. Отдать его
         вместо скрипта, которого нет в кэше, — это HTML в <script>: браузер
         спотыкается на первой же строке разметки, и экран остаётся белым. */
      if (req.mode === 'navigate') return caches.match('./index.html');
      return Response.error();
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (err) { return; }

  /* чужие адреса — база, видео, всё остальное — идут мимо кэша */
  if (url.origin !== self.location.origin) return;

  /* звук и видео браузер просит кусками (Range), а кэш кусков не хранит:
     iPhone с таким ответом не играет вовсе. Они идут мимо кэша. */
  if (/\.(mp3|mp4)$/i.test(url.pathname)) return;

  var heavy = /\.(png|jpg|jpeg|webp|svg|woff2)$/i.test(url.pathname);
  e.respondWith(heavy ? fromCacheFirst(req) : fromNetworkFirst(req));
});
