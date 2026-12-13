/*!
 * Облик языковых платформ: главная, маршрут уроков, паспорт, маскот, каркасы.
 *
 * ИСХОДНИК — youngfuture-games/lang-look/look.js. Копии в 1*-adult/app/ пишет
 * lang-look/build.py: правьте здесь, не там.
 *
 * Маршрут устроен как карта: каждый раздел (3 урока) — город страны. Пройденная
 * часть пути сплошная, впереди точки, на текущем уроке стоит маскот. Город
 * закрывается проверкой раздела, за неё на карте и в паспорте стоит штамп.
 * Названия городов и приветствия — app/world.js (window.WORLD).
 */
window.LOOK = function (A, L) {
  'use strict';
  var W = window.WORLD, esc = A.esc, icon = A.icon, $ = A.$, $$ = A.$$, x = L.x;

  var T = {
    ru: { passport: 'Мой маршрут', passCap: 'Штамп ставится за проверку раздела', here: 'К текущему уроку',
          unit: function (n) { return 'Раздел ' + n; }, hi: function (s, n) { return s + (n ? ', ' + n : ''); } },
    kk: { passport: 'Менің маршрутым', passCap: 'Мөр бөлім тексеруінен өткенде қойылады', here: 'Ағымдағы сабаққа',
          unit: function (n) { return n + '-бөлім'; }, hi: function (s, n) { return s + (n ? ', ' + n : ''); } }
  };
  function S() { return A.state(); }
  function lng() { return S().lang === 'kk' ? 'kk' : 'ru'; }
  function tt(k) { return T[lng()][k]; }
  function cityOf(lv, unit) {
    var i = window.COURSE.levels.indexOf(lv) * 4 + unit;
    return W.cities[i] ? { n: i + 1, c: W.cities[i] } : null;
  }
  function cityImg(n, cls) { return '<img class="lz ' + (cls || '') + '" src="img/city-' + n + '.webp" alt="" loading="lazy" draggable="false">'; }
  function local(c) { return c[lng()]; }

  /* ── маскот и люди ────────────────────────────────────────────────── */
  function guide(pose, cls) {
    if ((cls || '').indexOf('z-ava') >= 0) return face(cls);
    return '<img class="z-bao z-guide ' + (cls || '') + '" src="img/guide-' + (pose || 'hero') + '.webp" alt="" draggable="false">';
  }
  function face(cls) { return '<img class="' + (cls || '') + '" src="img/guide-face.webp" alt="" draggable="false">'; }
  function person(who) { return '<img class="z-ava" src="img/p-' + who + '.webp" alt="" draggable="false">'; }

  /* Знак 1English: форма общая на все платформы, цвета свои. */
  function mark(size) {
    return '<svg class="lk-mark" viewBox="118 80 136 260" height="' + size + '" aria-hidden="true">' +
      '<circle cx="215.5" cy="116.5" r="29.5" fill="var(--mk2)"/>' +
      '<path d="M127 157h59a59 59 0 0 1 59 59v116a59 59 0 0 1-59-59v-58a59 59 0 0 1-59-58z" fill="var(--mk1)"/></svg>';
  }
  function brand() { return '<span class="lk-brand">' + mark(25) + '<b>' + esc(W.brand.slice(1)) + '</b></span>'; }

  /* ── главная ──────────────────────────────────────────────────────── */
  function hello() {
    var h = new Date().getHours(), g = W.hello[h >= 5 && h < 12 ? 0 : h >= 12 && h < 19 ? 1 : 2];
    return { t: g[0], py: g[3] || '', tr: lng() === 'kk' ? g[2] : g[1] };
  }
  function langSwitch() {
    return '<div class="lang">' +
      '<button data-l="kk"' + (S().lang === 'kk' ? ' class="on"' : '') + '>KZ</button>' +
      '<button data-l="ru"' + (S().lang === 'ru' ? ' class="on"' : '') + '>RU</button></div>';
  }
  function hero() {
    var g = hello();
    return '<div class="lk-hero"><img class="lz pic" src="img/hero.jpg" alt="">' + brand() + langSwitch() +
      '<div class="lk-hi"><h1 lang="' + W.code + '">' + esc(g.t) + '</h1>' +
        '<p>' + (g.py ? esc(g.py) + '<br>' : '') + esc(tt('hi')(g.tr, S().name)) + '</p></div></div>';
  }
  function segs(s) {
    var p = S().p[s.id] || {};
    return '<span class="lk-segs">' + L.stepsOf(s).map(function (k) { return '<i' + (p[k] ? ' class="on"' : '') + '></i>'; }).join('') + '</span>';
  }
  /* Одно главное действие на экране: следующий шаг текущего урока. */
  function now(lv) {
    var s = L.current(lv); if (!s) return '';
    var nx = L.nextStepOf(s), u = cityOf(lv, Math.floor((s.n - 1) / 3));
    return '<div class="lk-now">' +
      '<button class="lk-nowtop" data-nav="#/lessons">' + (u ? cityImg(u.n) : '') +
        '<span class="grow"><span class="eyebrow">' + esc(x('lessonN')(s.n)) + (u ? ' · ' + esc(local(u.c)) : '') + '</span>' +
        '<b>' + esc(L.title(s)) + '</b>' + segs(s) + '</span></button>' +
      '<button class="btn" data-nav="#/lesson/' + s.id + '/' + nx + '">' + esc(L.stepsDone(s) ? x('cont') : x('start')) + '</button></div>';
  }
  function passed(s) { var c = (S().p[s.id] || {}).check; return !!(c && c.right / c.total >= .8); }
  function passport(lv) {
    var cks = lv.lessons.filter(function (s) { return window.CHECKPOINTS.indexOf(s.n) >= 0; });
    if (!cks.length || !cityOf(lv, 0)) return '';
    var got = cks.filter(passed).length;
    return '<div class="lk-sect"><h2>' + esc(tt('passport')) + '</h2><span class="num">' + got + ' / ' + cks.length + '</span></div>' +
      '<div class="lk-pass">' + cks.map(function (s, i) {
        var u = cityOf(lv, i), ok = passed(s);
        return '<button class="lk-city' + (ok ? ' ok' : '') + '" data-nav="#/lessons">' + cityImg(u.n) +
          '<b lang="' + W.code + '">' + esc(u.c.n) + '</b><span>' + esc(local(u.c)) + '</span>' +
          (ok ? '<i class="tick">' + icon('check', 14) + '</i>' : '') + '</button>';
      }).join('') + '</div><p class="lk-cap">' + esc(tt('passCap')) + '</p>';
  }

  /* ── штамп ────────────────────────────────────────────────────────── */
  function stamp(u, c) {
    var id = 'st' + u.n;
    return '<svg class="lk-stamp" viewBox="0 0 100 100" aria-hidden="true"><defs><path id="' + id + '" d="M50 50m-35 0a35 35 0 1 1 70 0a35 35 0 1 1-70 0"/></defs>' +
      '<circle cx="50" cy="50" r="47"/><circle cx="50" cy="50" r="26"/>' +
      '<text class="c" lang="' + W.code + '"><textPath href="#' + id + '" startOffset="25%" text-anchor="middle">' + esc(u.c.s || u.c.n) + '</textPath></text>' +
      '<text class="r" x="50" y="57" text-anchor="middle">' + c.right + '/' + c.total + '</text></svg>';
  }

  /* ── маршрут ──────────────────────────────────────────────────────────
     Координаты считаются заранее: высоты строк известны, по ширине всё в
     долях. Поэтому дорогу и подписи не нужно измерять после отрисовки. */
  var HEAD = 214, ROW = 128, ROWON = 218, CK = 112, RIVER = 74;
  var G = null;                        /* геометрия последнего маршрута */

  function road(lv) {
    var cur = L.current(lv), y = 10, html = '', pts = [], rivers = [], bg = '', from = 0, base = window.COURSE.levels.indexOf(lv), units = Math.ceil(lv.lessons.length / 3);
    for (var u = 0; u < units; u++) {
      var ls = lv.lessons.slice(u * 3, u * 3 + 3), right = u % 2 === 0, city = cityOf(lv, u), side = right ? 'r' : 'l';
      html += '<div class="lk-head ' + side + '" style="top:' + y + 'px">' + (city ? cityImg(city.n, 'land') : '') +
        '<div class="t"><span>' + esc(tt('unit')(u + 1)) + '</span>' +
        '<h2 lang="' + W.code + '"' + (city && city.c.n.length > 9 ? ' class="long"' : '') + '>' + esc(city ? city.c.n : '') + '</h2>' +
        '<p>' + (city && city.c.py ? esc(city.c.py) + ' · ' : '') + esc(city ? local(city.c) : '') + '</p></div></div>';
      pts.push({ x: right ? .73 : .27, y: y + 168, done: !ls[0] || started(lv, ls[0]), hub: true });
      y += HEAD;
      ls.forEach(function (s, i) {
        var on = cur && cur.id === s.id, ok = L.full(s), left = (i % 2 === 0) === right, h = on ? ROWON : ROW, cy = y + h / 2;
        var d = L.stepsDone(s), n = L.stepsOf(s).length;
        pts.push({ x: left ? .15 : .85, y: cy, done: ok || on, on: on });
        html += '<div class="lk-stop ' + (left ? 'l' : 'r') + (ok ? ' done' : on ? ' cur' : '') + '" style="top:' + cy + 'px">' +
          '<button class="z-node' + (ok ? ' done' : '') + (on ? ' on' : '') + '" data-lesson="' + s.id + '" aria-label="' + esc(x('lessonN')(s.n) + ', ' + L.title(s)) + '">' +
            (on ? ringed(d, n) + face('lk-face') : ok ? icon('check', 22) : '<b class="num">' + s.n + '</b>') + '</button>' +
          (on ? '<div class="lk-card"><button class="tx" data-lesson="' + s.id + '" tabindex="-1"><span class="eyebrow">' + esc(x('lessonN')(s.n)) + '</span><b>' + esc(L.title(s)) + '</b>' +
                  '<span>' + esc(L.trn(s.sub)) + '</span></button>' + segs(s) +
                  '<button class="btn" data-go="#/lesson/' + s.id + '/' + L.nextStepOf(s) + '">' + esc(d ? x('cont') : x('start')) + '</button></div>'
              : '<button class="lk-lab" data-lesson="' + s.id + '" tabindex="-1"><b>' + esc(L.title(s)) + '</b><span>' + esc(L.trn(s.sub)) + '</span></button>') +
        '</div>';
        y += h;
      });
      var last = ls[ls.length - 1];
      if (window.CHECKPOINTS.indexOf(last.n) >= 0) {
        var c = (S().p[last.id] || {}).check, open = L.ckOpen(lv, last.n), pass = passed(last);
        y += 14;
        html += '<button class="z-ck lk-ck' + (pass ? ' done' : '') + (open ? '' : ' off') + '" data-check="' + last.id + '" style="top:' + y + 'px">' +
          '<span class="z-ckic">' + icon(pass ? 'check' : 'flag', 22) + '</span>' +
          '<span class="grow"><b>' + esc(x('ckTitle')(ls[0].n, last.n)) + '</b>' +
          '<span class="cap">' + esc(c ? x('ckBest')(c.right, c.total) : open ? x('ckCap') : x('ckLocked')(ls[0].n, last.n)) + '</span></span>' +
          (pass && city ? stamp(city, c) : '<span class="chev">' + icon('right', 18) + '</span>') + '</button>';
        pts.push({ x: .5, y: y + 38, done: pass || ls.every(L.full) });
        y += CK;
      }
      var end = u < units - 1 ? y + RIVER / 2 - 12 : y + 24;
      /* местность под разделом: четыре рисунка на страну, на втором уровне зеркально */
      bg += '<span class="lk-bg' + (base % 2 ? ' flip' : '') + '" style="top:' + from + 'px;height:' + (end - from + 1) + 'px"><img class="lz" src="img/bg-' + (u % 4 + 1) + '.jpg" alt="" loading="lazy"></span>';
      from = end;
      if (u < units - 1) { rivers.push(end); y += RIVER; }
    }
    y += 24;
    G = { pts: pts, rivers: rivers, h: y };
    return '<div class="lk-road z-path" style="height:' + y + 'px">' + bg + '<svg class="lk-map" aria-hidden="true"></svg>' + html + '</div>' +
      '<button class="lk-here" hidden aria-label="' + esc(tt('here')) + '">' + face() + '</button>';
  }
  /* До города дошли, если в нём начат хотя бы один урок или он текущий. */
  function started(lv, s) { var cur = L.current(lv); return !cur || cur.n >= s.n; }
  function ringed(d, n) {
    var c = 2 * Math.PI * 35;
    return '<svg class="lk-ring" viewBox="0 0 76 76"><circle cx="38" cy="38" r="35"/><circle class="v" cx="38" cy="38" r="35" stroke-dasharray="' + (c * d / n).toFixed(1) + ' 999"/></svg>';
  }

  function drawMap() {
    var box = $('.lk-road'), svg = $('.lk-map'); if (!box || !G) return;
    var w = box.clientWidth || 390, out = '', i;
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + G.h); svg.setAttribute('width', w); svg.setAttribute('height', G.h);
    /* река между городами, она же прячет стык двух рисунков местности */
    G.rivers.forEach(function (y, k) {
      var q = k % 2 ? -9 : 9, d = 'M-40 ' + (y + q) + 'C' + w * .2 + ' ' + (y - q) + ' ' + w * .34 + ' ' + (y - q) + ' ' + w * .5 + ' ' + y + 'S' + w * .82 + ' ' + (y + q * 1.2) + ' ' + (w + 40) + ' ' + (y - q * .6);
      out += '<path class="bank" d="' + d + '"/><path class="river" d="' + d + '"/>';
      [[.12, -7], [.3, 8], [.72, -8], [.9, 6]].forEach(function (z) { var a = w * z[0], b = y + z[1]; out += '<path class="wave" d="M' + (a - 12) + ' ' + b + 'q6 -6 12 0t12 0"/>'; });
    });
    /* дорога: белая обводка, точки впереди, сплошная линия пройденного */
    var all = '', done = '', live = '', P = G.pts;
    for (i = 1; i < P.length; i++) {
      var p = P[i - 1], n = P[i], dy = (n.y - p.y) * .74, f = function (z) { return z.toFixed(1); };
      var seg = 'M' + f(p.x * w) + ' ' + f(p.y) + 'C' + f(p.x * w) + ' ' + f(p.y + dy) + ' ' + f(n.x * w) + ' ' + f(n.y - dy) + ' ' + f(n.x * w) + ' ' + f(n.y);
      all += seg;
      if (p.done && n.on) live = seg; else if (p.done && n.done) done += seg;
    }
    out += '<path class="rd case" d="' + all + '"/><path class="rd dots" d="' + all + '"/>' +
      (done ? '<path class="rd go" d="' + done + '"/>' : '') + (live ? '<path class="rd go live" d="' + live + '"/>' : '');
    svg.innerHTML = out;
    var lv = svg.querySelector('.live');
    if (lv && lv.getTotalLength) { var len = lv.getTotalLength(); lv.style.strokeDasharray = len; lv.style.setProperty('--len', len); lv.classList.add('run'); }
  }

  function wireRoad(lv) {
    drawMap();
    $$('[data-go]').forEach(function (b) { b.onclick = function () { A.go(b.getAttribute('data-go')); }; });
    var on = $('.z-node.on'), here = $('.lk-here');
    if (!on || !on.scrollIntoView) return;
    function to() { var r = on.getBoundingClientRect(); window.scrollTo({ top: window.scrollY + r.top - window.innerHeight * .42, behavior: 'smooth' }); }
    here.onclick = to;
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { here.hidden = e[0].isIntersecting; }, { rootMargin: '-40px 0px -80px' }).observe(on);
  }
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(drawMap, 120); });

  /* ── обложка уровня: картинка, прогресс одной строкой ─────────────── */
  function cover(lv, st, tag, ofN, ttl) {
    return '<button class="lk-cover" data-nav="#/home"><img class="lz pic" src="img/cover-' + lv.id + '.jpg" alt="">' +
      '<span class="code">' + esc(lv.code) + '</span><h1' + (ttl.length > 10 ? ' class="long"' : '') + '>' + esc(ttl) + '</h1><p>' + esc(tag) + '</p>' +
      '<span class="pr"><span class="bar"><i style="width:' + st.pct + '%"></i></span><span class="num">' + esc(ofN) + '</span></span></button>';
  }

  function login() {
    var g = W.hello[0];
    return '<div class="lk-login"><img class="lz" src="img/guide-greet.webp" alt="">' + brand() +
      '<h1 lang="' + W.code + '">' + esc(W.hi) + '</h1></div>';
  }

  return { hero: hero, now: now, passport: passport, road: road, wireRoad: wireRoad, cover: cover, login: login,
           guide: guide, face: face, person: person, brand: brand };
};

/* ── каркас загрузки и картинки ─────────────────────────────────────────
   Тот же каркас, что нарисован в index.html до загрузки скриптов: после входа
   он держит экран, пока с сервера едет прогресс. */
window.SKELETON = function (kind) {
  var b = function (c, st) { return '<i class="sk ' + c + '"' + (st ? ' style="' + st + '"' : '') + '></i>'; };
  if (kind === 'lessons') return '<div class="skw">' + b('cov') + b('row3') + '<div class="skm">' +
    [['60%', 20, 130], ['10%', 220, 52], ['78%', 340, 52], ['10%', 460, 52]].map(function (q) { return b('dot', 'left:' + q[0] + ';top:' + q[1] + 'px;width:' + q[2] + 'px;height:' + q[2] + 'px'); }).join('') +
    b('tx', 'left:6%;top:60px') + b('tx', 'left:30%;top:236px') + b('tx', 'left:24%;top:356px') + b('tx', 'left:30%;top:476px') + '</div></div>';
  if (kind === 'lesson') return '<div class="skw">' + b('ln') + b('stage') + b('cov low') + '<span class="skb">' + b('pill') + b('pill') + '</span></div>';
  if (kind === 'login') return '<div class="skw">' + b('stage') + b('h') + b('p') + b('pill') + b('pill') + '</div>';
  return '<div class="skw">' + b('hero') + b('now') + b('row3') + b('h') + '<span class="skb">' + b('tile') + b('tile') + b('tile') + '</span>' + b('cov') + '</div>';
};
document.addEventListener('load', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('lz')) t.classList.add('in'); }, true);
document.addEventListener('error', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('lz')) t.classList.add('in', 'bad'); }, true);
