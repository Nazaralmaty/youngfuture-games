/*!
 * 1Chinese · кабинет куратора (curator.html). Отдельный вход, отдельная
 * страница: ученику этот экран не виден и не открывается из его приложения.
 * Экраны списка и проверки — те же, что в app/control.js (CONTROL_UI в режиме
 * cabinet), данные — zh_works через RLS: админ видит всех, учитель — учеников
 * со своими карточками. Нужен backend/patch_2026-12-02_control.sql.
 */
(function () {
'use strict';
var view = document.getElementById('view');
var LK = '1zh.curator.lang';
var ST = { lang: localStorage.getItem(LK) || 'ru', name: '', p: {} };
var IC = {
  left:  '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  right: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
  check: '<path d="M4.5 12.5 9.5 17.5 19.5 6.5"/>',
  bell:  '<path d="M6.2 16.6V11a5.8 5.8 0 0 1 11.6 0v5.6l1.6 1.8H4.6z"/><path d="M10 20.6a2.2 2.2 0 0 0 4 0"/>',
  sound: '<path d="M4 9.5h3.4L12 5.6v12.8L7.4 14.5H4z"/><path d="M15.6 9.4a3.6 3.6 0 0 1 0 5.2"/><path d="M18.1 6.9a7 7 0 0 1 0 10.2"/>',
  close:   '<path d="M6 6l12 12M18 6 6 18"/>',
  pen:     '<path d="M13.4 3.8H6.6a2.2 2.2 0 0 0-2.2 2.2v12a2.2 2.2 0 0 0 2.2 2.2h10.8a2.2 2.2 0 0 0 2.2-2.2v-7"/><path d="M9 15.2l.5-3 7.6-7.6 2.5 2.5-7.6 7.6z"/>',
  back:    '<path d="M8.5 5.5 4 10l4.5 4.5"/><path d="M4 10h10a6 6 0 0 1 0 12h-3" transform="translate(0 -2)"/>',
  clock:   '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.2V12l3.2 2"/>',
  flag:    '<path d="M5.6 20.8V3.8"/><path d="M5.6 4.6h11.6l-2.6 4.2 2.6 4.2H5.6"/>',
};
function icon(name, size) {
  return '<svg width="' + (size || 24) + '" height="' + (size || 24) + '" viewBox="0 0 24 24" fill="none" ' +
         'stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + (IC[name] || '') + '</svg>';
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function $(s) { return document.querySelector(s); }
function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
function toast(text) {
  var el = document.createElement('div'), old = document.querySelector('.toast');
  if (old) old.remove();
  el.className = 'toast'; el.textContent = text; document.body.appendChild(el);
  setTimeout(function () { el.remove(); }, 1700);
}
function go(h) { location.hash = h; }
function back(h) { location.replace(h); }
function paint(html) {
  view.className = 'view enter plain';
  view.innerHTML = bar() + html;
  $$('[data-nav]').forEach(function (b) { b.onclick = function () { go(b.getAttribute('data-nav')); }; });
  $$('[data-back]').forEach(function (b) { b.onclick = function () { back(b.getAttribute('data-back')); }; });
  wireBar();
}
function tx(o, key) { return !o ? '' : (ST.lang === 'kk' && o[key + 'Kk']) ? o[key + 'Kk'] : (o[key] || o[key + 'Kk'] || ''); }
function trn(o) { return !o ? '' : (ST.lang === 'kk' && o.kk) ? o.kk : (o.ru || o.kk || ''); }

/* верхняя строка кабинета: язык, обновить, выйти */
function bar() {
  return '<div class="cubar"><b>1Chinese · ' + (ST.lang === 'kk' ? 'куратор кабинеті' : 'кабинет куратора') + '</b>' +
    '<button id="cuLang">' + (ST.lang === 'kk' ? 'RU' : 'KZ') + '</button>' +
    '<button id="cuRe">' + (ST.lang === 'kk' ? 'Жаңарту' : 'Обновить') + '</button>' +
    '<button id="cuOut">' + (ST.lang === 'kk' ? 'Шығу' : 'Выйти') + '</button></div>';
}
function wireBar() {
  if ($('#cuLang')) $('#cuLang').onclick = function () { ST.lang = ST.lang === 'kk' ? 'ru' : 'kk'; localStorage.setItem(LK, ST.lang); route(); };
  if ($('#cuRe')) $('#cuRe').onclick = function () { start(); };
  if ($('#cuOut')) $('#cuOut').onclick = function () { DB.signOut(); auth(''); };
}

var A = {
  cabinet: true, demo: false, state: function () { return ST; }, esc: esc, icon: icon, trn: trn, tx: tx,
  head: function (t, b) { return '<div class="head">' + (b ? '<button class="iconbtn" data-back="' + b + '">' + icon('left', 22) + '</button>' : '') + '<h1>' + esc(t) + '</h1></div>'; },
  go: go, back: back, paint: paint, toast: toast,
  flipCard: function (w) { toast(w.en + ' — ' + trn(w)); }, $: $, $$: $$,
  level: function () { return COURSE.levels[0]; },
  lesson: function (id) { var l = null; COURSE.levels.forEach(function (v) { v.lessons.forEach(function (s) { if (s.id === id) l = s; }); }); return l; }
};
var CTRL = null;

function auth(message) {
  view.className = 'view enter plain';
  view.innerHTML =
    '<div class="auth">' +
      '<h1 style="margin-bottom:8px">Кабинет куратора</h1>' +
      '<p class="sub" style="margin-bottom:22px">Вход тем же номером и кодом, что в кабинет учителя. ' +
        'Открывается админу и учителям: учитель видит работы своих учеников.</p>' +
      '<input class="field" id="ph" type="tel" inputmode="numeric" value="+7" aria-label="Номер">' +
      '<div class="gap-sm"></div>' +
      '<input class="field" id="cd" type="tel" inputmode="numeric" maxlength="6" placeholder="000000" aria-label="Код">' +
      '<p class="err" id="err">' + esc(message || '') + '</p>' +
      '<button class="btn" id="go">Войти</button>' +
    '</div>';
  $('#go').onclick = function () {
    var btn = this, err = $('#err');
    btn.disabled = true; btn.textContent = 'Секунду…'; err.textContent = '';
    DB.enter($('#ph').value, $('#cd').value).then(start).catch(function (e) {
      btn.disabled = false; btn.textContent = 'Войти';
      err.textContent = e.noAccess ? 'Номер или код не подходят' : e.message;
    });
  };
}

function start() {
  if (!DB.ready) return auth('');
  view.innerHTML = '<p class="note" style="padding:40px 0">Загружаю работы…</p>';
  return Promise.all([
    DB.rest('en_admins?select=id&id=eq.' + DB.userId).catch(function () { return []; }),
    DB.rest('zh_curators?select=id&id=eq.' + DB.userId).catch(function () { return []; })
  ]).then(function (r) {
    if (!(r[0] || []).length && !(r[1] || []).length) {
      DB.signOut();
      return auth('Этот номер не админ и не учитель. Кабинет куратора открывается только им.');
    }
    CTRL = CTRL || window.CONTROL_UI(A);
    return CTRL.pull().then(route);
  }).catch(function (e) {
    var noSchema = /does not exist|schema cache|relation|zh_works/i.test(e.message || '');
    view.innerHTML = bar() + '<div class="t-empty" style="padding:40px 0">' +
      (noSchema ? 'В базе ещё нет таблицы работ.<br><br>Supabase → SQL Editor → вставить целиком ' +
        '<b>backend/patch_2026-12-02_control.sql</b> → Run. Запускать можно повторно.' : esc(e.message)) + '</div>';
    wireBar();
  });
}

function route() {
  if (!CTRL) return;
  var parts = (location.hash || '').replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] !== 'curator') return location.replace('#/curator');
  CTRL.curator(parts.slice(1));
}
window.addEventListener('hashchange', route);
if (DB.init()) start(); else auth('');
})();
