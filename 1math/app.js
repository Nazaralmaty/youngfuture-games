(function () {
'use strict';

var DEMO = /[?&]demo=1/.test(location.search);
var KEY = DEMO ? '1math.demo' : '1math.v1';

function blank() {
  return { phone: '', level: null, lang: 'kk', theme: 'system', name: '', p: {} };
}

var S = (function () {
  try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY)) || {}); }
  catch (e) { return blank(); }
})();

function phoneDigits(raw) {
  var d = String(raw || '').replace(/\D/g, '');
  if (d.length === 11 && d.charAt(0) === '8') d = '7' + d.slice(1);
  if (d.length === 10) d = '7' + d;
  return (d.length === 11 && d.charAt(0) === '7') ? d : '';
}
function phoneShow(raw) {
  var d = phoneDigits(raw);
  if (!d) return String(raw || '');
  return '+' + d[0] + ' (' + d.slice(1, 4) + ') ' + d.slice(4, 7) + ' ' + d.slice(7, 9) + ' ' + d.slice(9);
}

function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function prog(id) { return S.p[id] || (S.p[id] = {}); }
function syncProfile() { DB.saveProfile({ phone: S.phone, name: S.name, level: S.level, lang: S.lang, theme: S.theme }); }
function syncStep(lesson, step, right, total) { DB.saveStep(lesson, step, right, total); }

if (DEMO) {
  if (!S.phone) { S.phone = '77011234567'; S.name = 'Аяжан'; S.level = 'stereo'; save(); }
  document.addEventListener('DOMContentLoaded', function () {
    document.body.insertAdjacentHTML('afterbegin', '<div class="demo-strip">' + t('demo') + '</div>');
  });
}

var LANG = {
  kk: {
    enter:'Кіру', phone:'Телефон нөмірі', phoneNote:'Нөмір — сіздің кіруіңіз. Код керек емес.',
    brandLine1:'ҰБТ математикасы: 3D бейнесабақ, есеп, ойын.', brandLine2:'4 модуль · стереометрия ашық',
    myCourse:'Менің модулім', otherCourses:'Басқа модульдер', allCourses:'Модульдер',
    pickCourse:'Модуль таңдаңыз — оқу содан басталады.', choose:'Таңдау', soon:'Жақында',
    nLessons:function (n) { return n + ' сабақ'; },
    lessonsOf:function (a, b) { return a + ' / ' + b + ' сабақ'; },
    lesson:'Сабақ', theory:'Теория', practice:'Жаттығу',
    videoLesson:'Бейнесабақ', videoAndRule:'Бейне және ереже',
    formulas:'Формулалар', nFormulas:function (n) { return n + ' формула'; },
    examples:'Өмірдегі мысалдар', readCap:function (n) { return 'Мәтін, ' + n + ' формула'; },
    tasks:'Есептер', nTasks:function (n) { return n + ' есеп, ҰБТ форматы'; },
    resultOf:function (a, b) { return 'Нәтиже: ' + a + ' / ' + b; },
    got:'Түсінікті', more:'Келесі', total:'Қорытынды', right:'Дұрыс.', wrong:'Қате.',
    noMistakes:'Қатесіз. Тақырып меңгерілді.', canRetry:'Қатені бейнеден қайта қарап, қайта шешіңіз.',
    toLessons:'Сабақтарға', again:'Қайта шешу', drag:'Денені саусақпен айналдырыңыз',
    tapWord:'Белгіленген сөзді басыңыз', wordsOpen:function (a, b) { return a + ' / ' + b + ' формула'; },
    flipHint:'Аудару үшін басыңыз', readDone:'Оқыдым',
    showFormula:'Формуланы көру', know:'Білемін', oneMore:'Тағы бір рет', formulasDone:'формула өтілді',
    homeTab:'Басты бет', lessonsTab:'Сабақтар', gamesTab:'Ойындар', profileTab:'Профиль',
    gamesNote:'Сабақта өткенді ойында бекітіңіз.', gShape:'Пішін шебері', gShapeNote:'3D конструктор: денені өзіңіз құрастырыңыз',
    profile:'Профиль', name:'Аты', notSet:'Көрсетілмеген', langLabel:'Интерфейс тілі',
    theme:'Безендіру тақырыбы', themeSystem:'Жүйелік', themeLight:'Ашық', themeDark:'Қараңғы', save:'Сақтау',
    wipe:'Деректерімді өшіру', wipeCap:'Профиль және прогресс',
    wipeText:'Осы телефоннан нөмір, аты және өткен сабақтар жойылады. Қайтару мүмкін болмайды.',
    wipeGo:'Өшіру', cancel:'Болдырмау', wiped:'Деректер өшірілді',
    demo:'Демо: деректер ойдан алынған'
  },
  ru: {
    enter:'Войти', phone:'Номер телефона', phoneNote:'Номер — ваш вход. Код не нужен.',
    brandLine1:'Математика ЕНТ: 3D-видео, задачи, игра.', brandLine2:'4 модуля · стереометрия открыта',
    myCourse:'Мой модуль', otherCourses:'Другие модули', allCourses:'Модули',
    pickCourse:'Выберите модуль — с него начнётся обучение.', choose:'Выбрать', soon:'Скоро',
    nLessons:function (n) { return n + ' уроков'; },
    lessonsOf:function (a, b) { return a + ' из ' + b + ' уроков'; },
    lesson:'Урок', theory:'Теория', practice:'Практика',
    videoLesson:'Видеоурок', videoAndRule:'Видео и правило',
    formulas:'Формулы', nFormulas:function (n) { return n + ' формул'; },
    examples:'Примеры из жизни', readCap:function (n) { return 'Текст, ' + n + ' формулы'; },
    tasks:'Задачи', nTasks:function (n) { return n + ' задач в формате ЕНТ'; },
    resultOf:function (a, b) { return 'Результат ' + a + ' из ' + b; },
    got:'Понятно', more:'Дальше', total:'Итог', right:'Верно.', wrong:'Неверно.',
    noMistakes:'Без ошибок. Тема освоена.', canRetry:'Пересмотрите видео и решите ещё раз.',
    toLessons:'К урокам', again:'Решить заново', drag:'Фигуру можно вращать пальцем',
    tapWord:'Нажмите на выделенное слово', wordsOpen:function (a, b) { return a + ' из ' + b + ' формул'; },
    flipHint:'Нажмите, чтобы перевернуть', readDone:'Прочитал',
    showFormula:'Показать формулу', know:'Знаю', oneMore:'Ещё раз', formulasDone:'формул пройдено',
    homeTab:'Главная', lessonsTab:'Уроки', gamesTab:'Игры', profileTab:'Профиль',
    gamesNote:'Закрепите пройденное в игре.', gShape:'Пішін шебері', gShapeNote:'3D-конструктор: соберите фигуру сами',
    profile:'Профиль', name:'Имя', notSet:'Не указано', langLabel:'Язык интерфейса',
    theme:'Тема оформления', themeSystem:'Системная', themeLight:'Светлая', themeDark:'Тёмная', save:'Сохранить',
    wipe:'Удалить мои данные', wipeCap:'Профиль и прогресс',
    wipeText:'С этого телефона пропадут номер, имя и пройденные уроки. Вернуть это будет нельзя.',
    wipeGo:'Удалить', cancel:'Отмена', wiped:'Данные удалены',
    demo:'Демо: данные выдуманные'
  }
};
function t(k) { return (LANG[S.lang] || LANG.kk)[k]; }
function trn(o) { return o ? (o[S.lang] || o.kk || '') : ''; }

function applyTheme() {
  var el = document.documentElement;
  if (S.theme === 'light' || S.theme === 'dark') el.setAttribute('data-theme', S.theme);
  else el.removeAttribute('data-theme');
  el.lang = S.lang;
}
applyTheme();

function level(id) {
  return MODULES.filter(function (l) { return l.id === (id || S.level); })[0] || MODULES[0];
}
function lesson(id) {
  var out = null;
  MODULES.forEach(function (l) { l.lessons.forEach(function (s) { if (s.id === id) out = s; }); });
  return out;
}
function stepsOf(s) {
  var out = [];
  if (s.video || s.rule) out.push('read');
  if (s.cards) out.push('words');
  if (s.text) out.push('text');
  if (s.tasks) out.push('task');
  return out;
}
function stepsDone(s) {
  var p = S.p[s.id] || {};
  return stepsOf(s).filter(function (k) { return !!p[k]; }).length;
}
function levelStats(lv) {
  var done = 0, ready = 0, all = 0, mine = 0;
  lv.lessons.forEach(function (s) {
    var n = stepsOf(s).length;
    if (!n) return;
    ready++; all += n; mine += stepsDone(s);
    if (stepsDone(s) === n) done++;
  });
  return { done: done, total: ready, pct: all ? Math.round(mine / all * 100) : 0 };
}

var openId = null, leave = null;
var view = document.getElementById('view');
var tabsEl = document.getElementById('tabs');

function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
  });
}
function $(sel, root) { return (root || view).querySelector(sel); }
function $$(sel, root) { return Array.prototype.slice.call((root || view).querySelectorAll(sel)); }

var PREV = '', BACKING = false, PENDING = null;
window.addEventListener('hashchange', function (e) { PREV = e.oldURL.indexOf('#') >= 0 ? e.oldURL.slice(e.oldURL.indexOf('#')) : ''; });
function go(hash) {
  if (BACKING) { PENDING = function () { location.hash = hash; }; return; }
  location.hash = hash;
}
function back(hash) {
  if (BACKING) { PENDING = function () { back(hash); }; return; }
  if (PREV && PREV === hash) history.back(); else location.replace(hash);
}
window.addEventListener('popstate', function () {
  var v = document.querySelector('.veil:not(.fveil)');
  if (v && !(history.state && history.state.sheet)) v.remove();
  if (BACKING) { BACKING = false; var f = PENDING; PENDING = null; if (f) f(); }
});

function toast(text) {
  var el = document.createElement('div');
  el.className = 'toast'; el.textContent = text;
  document.body.appendChild(el);
  setTimeout(function () { el.remove(); }, 1700);
}

var IC = {
  book:  '<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="3.4"/><path d="M8.6 3.6v16.8"/><path d="M12.4 8.8h4.6M12.4 12.4h4.6"/>',
  game:  '<rect x="2.2" y="6.4" width="19.6" height="11.2" rx="5.6"/><path d="M7.3 9.8v2.9M5.85 11.25h2.9"/><circle cx="15.9" cy="10.6" r="1.15"/><circle cx="18.3" cy="13.6" r="1.15"/>',
  home:  '<path d="M3.6 10.4 12 3.6l8.4 6.8v9.2a1 1 0 0 1-1 1h-4.6v-6.2H9.2v6.2H4.6a1 1 0 0 1-1-1z"/>',
  left:  '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  right: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
  check: '<path d="M4.5 12.5 9.5 17.5 19.5 6.5"/>',
  task:  '<rect x="3.8" y="3.8" width="16.4" height="16.4" rx="4"/><path d="M8.3 12.1l2.6 2.6 4.9-5.3"/>',
  cards: '<rect x="6.4" y="3.4" width="14" height="14" rx="3.4"/><path d="M16.4 20.6H7.2a3.8 3.8 0 0 1-3.8-3.8V7.6"/>',
  play:  '<path d="M8 5.6v12.8L19 12z"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  lock:  '<rect x="5" y="10.6" width="14" height="10" rx="2.6"/><path d="M8.4 10.6V7.8a3.6 3.6 0 0 1 7.2 0v2.8"/>',
  profile: '<circle cx="12" cy="8.2" r="3.9"/><path d="M4.6 20.2a7.4 7.4 0 0 1 14.8 0"/>',
  edit:  '<path d="M4.4 19.6h3.6l9.7-9.7-3.6-3.6-9.7 9.7z"/><path d="M14.1 6.3 16.6 3.8l3.6 3.6-2.5 2.5"/>',
  globe: '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.3 2.4 3.4 5.3 3.4 8.6s-1.1 6.2-3.4 8.6c-2.3-2.4-3.4-5.3-3.4-8.6S9.7 5.8 12 3.4z"/>',
  cube:  '<path d="M12 3.2 20 7.6v8.8L12 20.8 4 16.4V7.6z"/><path d="M4 7.6l8 4.4 8-4.4M12 12v8.8"/>',
  moon:  '<circle cx="12" cy="12" r="8.6"/><path d="M12 3.4v17.2a8.6 8.6 0 0 0 0-17.2z" fill="currentColor" stroke="none"/>'
};
function icon(name, size) {
  return '<svg width="' + (size || 24) + '" height="' + (size || 24) + '" viewBox="0 0 24 24" fill="none" ' +
         'stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + IC[name] + '</svg>';
}
function logo() { return '<span class="logo"><b>1</b>math</span>'; }

function head(title, back) {
  return '<div class="head">' +
    (back ? '<button class="iconbtn" data-back="' + back + '" aria-label="‹">' + icon('left', 22) + '</button>' : '') +
    '<h1>' + esc(title) + '</h1></div>';
}

function openSheet(html, wire) {
  var veil = document.createElement('div');
  veil.className = 'veil';
  veil.innerHTML = '<div class="sheet"><div class="grip"></div>' + html + '</div>';
  var prev = document.querySelector('.veil:not(.fveil)');
  if (prev) prev.remove(); else history.pushState({ sheet: 1 }, '');
  document.body.appendChild(veil);
  function close() {
    if (!veil.parentNode) return;
    veil.remove();
    if (history.state && history.state.sheet) { BACKING = true; history.back(); }
  }
  veil.onclick = function (e) { if (e.target === veil) close(); };
  if (wire) wire(veil, close);
  return veil;
}

function pickSheet(title, items, current, onPick) {
  openSheet(
    '<h2 style="margin-bottom:16px">' + esc(title) + '</h2>' +
    '<div class="pick">' +
      items.map(function (it) {
        return '<button data-v="' + it.v + '" class="' + (it.v === current ? 'on' : '') + '">' +
          '<span>' + esc(it.name) + '</span>' +
          (it.v === current ? '<span class="tick">' + icon('check', 20) + '</span>' : '') +
        '</button>';
      }).join('') +
    '</div>',
    function (veil, close) {
      Array.prototype.forEach.call(veil.querySelectorAll('[data-v]'), function (b) {
        b.onclick = function () { close(); onPick(b.getAttribute('data-v')); };
      });
    });
}

function scrLogin() {
  paint(
    '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 0 40px">' +
      '<div class="logo big" style="margin-bottom:28px"><b>1</b>math</div>' +
      '<h1 style="margin-bottom:8px">' + t('phone') + '</h1>' +
      '<p class="sub" style="margin-bottom:22px">' + t('phoneNote') + '</p>' +
      '<input class="field" id="ph" type="tel" inputmode="numeric" autocomplete="tel" value="+7">' +
      '<div class="gap-lg"></div>' +
      '<button class="btn" id="go" disabled>' + t('enter') + '</button>' +
    '</div>', true);

  var ph = $('#ph');
  ph.oninput = function () {
    var d = ph.value.replace(/\D/g, '').replace(/^8/, '7').slice(0, 11);
    if (!d) d = '7';
    var out = '+' + d[0];
    if (d.length > 1) out += ' (' + d.slice(1, 4);
    if (d.length >= 4) out += ') ' + d.slice(4, 7);
    if (d.length >= 7) out += ' ' + d.slice(7, 9);
    if (d.length >= 9) out += ' ' + d.slice(9, 11);
    ph.value = out;
    $('#go').disabled = d.length < 11;
  };
  ph.oninput();
  $('#go').onclick = function () {
    S.phone = phoneDigits(ph.value); save();
    DB.enter(S.phone).then(function () { syncProfile(); go('#/home'); });
  };
}

function courseCard(l, mine) {
  var st = levelStats(l);
  return '<button class="ccard' + (mine ? ' mine' : '') + (l.open ? '' : ' shut') + '" data-lv="' + l.id + '">' +
    '<span class="pic"' + (l.color ? ' style="background:' + l.color + '"' : '') + '>' +
      (l.cover ? '<img src="' + l.cover + '" alt="" loading="lazy">' : '<span class="glyph">' + l.glyph + '</span>') +
      '<span class="code">' + (l.open ? t('nLessons')(l.lessons.length) : t('soon')) + '</span>' +
      '<b>' + esc(trn(l.title)) + '</b>' +
      '<i>' + esc(trn(l.tagline)) + '</i>' +
    '</span>' +
    '<span class="foot">' +
      '<span class="grow"><b>' + esc(trn(l.title)) + '</b>' +
        '<span class="cap">' + (!l.open ? t('soon') : mine && st.total ? t('lessonsOf')(st.done, st.total)
                                                   : t('nLessons')(l.lessons.length)) + '</span></span>' +
      (mine ? '<span class="pct num">' + st.pct + '%</span>'
            : '<span class="chev">' + icon(l.open ? 'right' : 'lock', 20) + '</span>') +
    '</span>' +
    (mine ? '<span class="bar"><i style="width:' + st.pct + '%"></i></span>' : '') +
  '</button>';
}

function scrHome() {
  var mine = S.level ? level(S.level) : null;
  var rest = MODULES.filter(function (l) { return !mine || l.id !== mine.id; });

  paint(
    '<div class="hero">' +
      '<div class="lang">' +
        '<button data-l="kk"' + (S.lang === 'kk' ? ' class="on"' : '') + '>KZ</button>' +
        '<button data-l="ru"' + (S.lang === 'ru' ? ' class="on"' : '') + '>RU</button>' +
      '</div>' +
    '</div>' +
    '<div class="ava logo-ava">' + logo() + '</div>' +
    '<div class="who">' +
      '<h2>1math</h2>' +
      '<p>' + t('brandLine1') + '<br>' + t('brandLine2') + '</p>' +
    '</div>' +
    (mine
      ? '<h2 class="sect">' + t('myCourse') + '</h2>' + courseCard(mine, true) +
        '<h2 class="sect">' + t('otherCourses') + '</h2>'
      : '<h2 class="sect">' + t('allCourses') + '</h2>' +
        '<p class="sub" style="margin:-6px 0 14px">' + t('pickCourse') + '</p>') +
    rest.map(function (l) { return courseCard(l, false); }).join(''));

  $$('[data-l]').forEach(function (b) {
    b.onclick = function () {
      var v = b.getAttribute('data-l');
      if (v === S.lang) return;
      S.lang = v; save(); applyTheme(); syncProfile(); route();
    };
  });

  $$('[data-lv]').forEach(function (b) {
    b.onclick = function () {
      var id = b.getAttribute('data-lv');
      if (id === S.level) return go('#/lessons');
      var l = level(id);
      openSheet(
        '<span class="chip accent">' + (l.open ? t('nLessons')(l.lessons.length) : t('soon')) + '</span>' +
        '<h1 style="margin:14px 0 10px">' + esc(trn(l.title)) + '</h1>' +
        '<p class="sub" style="margin-bottom:22px">' + esc(trn(l.about || l.tagline)) + '</p>' +
        '<button class="btn" id="pick"' + (l.open ? '' : ' disabled') + '>' + (l.open ? t('choose') : t('soon')) + '</button>',
        function (veil, close) {
          veil.querySelector('#pick').onclick = function () {
            S.level = id; save(); syncProfile(); close(); go('#/lessons');
          };
        });
    };
  });
}

function scrLessons() {
  var lv = level(), st = levelStats(lv);

  paint(
    '<button class="cover" data-nav="#/home">' +
      '<img src="' + lv.cover + '" alt="" loading="lazy">' +
      '<span class="code">' + t('nLessons')(lv.lessons.length) + '</span>' +
      '<h2>' + esc(trn(lv.title)) + '</h2>' +
      '<p>' + esc(trn(lv.tagline)) + '</p>' +
      '<span class="swap">' + icon('right', 18) + '</span>' +
    '</button>' +
    '<div class="summary">' +
      '<div class="row2">' +
        '<span class="big num">' + st.pct + '%</span>' +
        '<span class="eyebrow num">' + t('lessonsOf')(st.done, st.total) + '</span>' +
      '</div>' +
      '<div class="bar"><i style="width:' + st.pct + '%"></i></div>' +
    '</div>' +
    lv.lessons.map(function (s) {
      var av = stepsOf(s), n = stepsDone(s), full = av.length && n === av.length;
      return '<div class="item' + (s.id === openId ? ' on' : '') + (av.length ? '' : ' empty') + '" data-item="' + s.id + '">' +
        '<button class="itop" data-open="' + s.id + '"' + (av.length ? '' : ' disabled') + '>' +
          '<span class="mark' + (full ? ' done' : '') + '">' + (full ? icon('check', 22) : s.n) + '</span>' +
          '<span class="grow"><b>' + esc(trn(s.title)) + '</b>' +
            '<span class="cap">' + esc(av.length ? trn(s.sub) : t('soon')) + '</span>' +
            (av.length ? '<span class="steps">' + av.map(function (_, k) {
                return '<i class="' + (k < n ? 'on' : '') + '"></i>'; }).join('') + '</span>' : '') +
          '</span>' +
          '<span class="chev">' + icon(av.length ? 'right' : 'lock', 20) + '</span>' +
        '</button>' +
        (av.length ? '<div class="panel"><div class="pin">' + steps(s) + '</div></div>' : '') +
      '</div>';
    }).join(''));

  $$('[data-open]').forEach(function (b) {
    b.onclick = function () {
      var id = b.getAttribute('data-open');
      openId = (openId === id) ? null : id;
      $$('.item').forEach(function (it) { it.classList.toggle('on', it.getAttribute('data-item') === openId); });
    };
  });
}

function steps(s) {
  var p = S.p[s.id] || {};
  function sect(name) { return '<div class="sgrp">' + name + '</div>'; }
  function row(to, ic, name, note, done) {
    return '<button class="step" data-nav="#/lesson/' + s.id + '/' + to + '">' +
      '<span class="smark' + (done ? ' done' : '') + '">' + icon(done ? 'check' : ic, 20) + '</span>' +
      '<span class="grow"><b>' + name + '</b><span class="cap">' + note + '</span></span>' +
      '<span class="chev">' + icon('right', 18) + '</span></button>';
  }
  return sect(t('theory')) +
    row('read', 'play', t('videoLesson'), t('videoAndRule'), !!p.read) +
    sect(t('practice')) +
    row('words', 'cards', t('formulas'), t('nFormulas')(s.cards.length), !!p.words) +
    row('text', 'book', t('examples'), t('readCap')(textKeys(s).length), !!p.text) +
    row('task', 'cube', t('tasks'), p.task ? t('resultOf')(p.task.right, p.task.total) : t('nTasks')(s.tasks.length), !!p.task);
}

function scrRead(id) {
  var s = lesson(id); if (!s || !s.video) return go('#/lessons');
  paint(
    head(trn(s.title), '#/lessons') +
    '<div class="vcap">' + t('theory') + '</div>' +
    '<div class="frame tall"><video src="' + s.video + '" poster="' + s.poster + '" controls playsinline preload="metadata"></video></div>' +
    '<div class="rule">' + esc(trn(s.rule)) + '</div>' +
    '<div class="card" style="padding:4px 16px;margin-bottom:8px">' +
      s.cards.filter(function (c) { return c.mean; }).map(function (c) {
        return '<div class="ex"><b>' + esc(c.f) + '</b><span class="cap">' + esc(trn(c.mean)) + '</span></div>';
      }).join('') +
    '</div>' +
    '<div class="dock"><button class="btn" id="ok">' + t('got') + '</button></div>', true);

  $('#ok').onclick = function () { prog(id).read = true; save(); syncStep(id, 'read'); back('#/lessons'); };
}

function cardFaces(c) {
  return '<div class="face"><div class="en">' + esc(trn(c.name)) + '</div>' +
      '<div class="hint">' + t('flipHint') + '</div></div>' +
    '<div class="face b"><div class="tr">' + esc(c.f) + '</div>' +
      '<div class="en sm">' + esc(trn(c.name)) + '</div>' +
      '<div class="wex">' + esc(c.ex) + '</div></div>';
}

function textKeys(s) {
  var keys = [];
  trn(s.text).replace(/\[[^\]|]+\|([^\]]+)\]/g, function (_, k) { if (keys.indexOf(k) < 0) keys.push(k); });
  return keys;
}
function card(s, key) { return s.cards.filter(function (c) { return c.id === key; })[0]; }

function scrText(id) {
  var s = lesson(id); if (!s || !s.text) return go('#/lessons');
  var seen = {}, keys = textKeys(s);

  function markup() {
    return trn(s.text).split('\n').map(function (para) {
      var out = '', last = 0, re = /\[([^\]|]+)\|([^\]]+)\]/g, m;
      while ((m = re.exec(para))) {
        out += esc(para.slice(last, m.index)) +
          '<button class="rw' + (seen[m[2]] ? ' seen' : '') + '" data-w="' + esc(m[2]) + '">' + esc(m[1]) + '</button>';
        last = re.lastIndex;
      }
      return '<p>' + out + esc(para.slice(last)) + '</p>';
    }).join('');
  }
  function draw() {
    var y = window.scrollY, n = keys.filter(function (k) { return seen[k]; }).length;
    paint(
      head(trn(s.title), '#/lessons') +
      '<div class="vcap">' + t('examples') + ' · ' + t('tapWord') + '</div>' +
      '<div class="rtext">' + markup() +
        '<div class="rcount"><span class="track"><i style="transform:scaleX(' + n / keys.length + ')"></i></span>' +
        '<span class="num">' + t('wordsOpen')(n, keys.length) + '</span></div></div>' +
      '<div class="dock"><button class="btn" id="ok">' + t('readDone') + '</button></div>', true);
    window.scrollTo(0, y);
    $$('[data-w]').forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-w');
        flipCard(card(s, k), function () { if (!seen[k]) { seen[k] = true; draw(); } });
      };
    });
    $('#ok').onclick = function () { prog(id).text = true; save(); syncStep(id, 'text'); back('#/lessons'); };
  }
  draw();
}

function flipCard(c, onFlip) {
  var veil = document.createElement('div');
  veil.className = 'veil fveil';
  veil.innerHTML = '<div class="flip" role="button" tabindex="0"><div class="flip-in">' + cardFaces(c) + '</div></div>';
  document.body.appendChild(veil);
  var flip = veil.querySelector('.flip');
  function close() { veil.remove(); document.removeEventListener('keydown', key); }
  function key(e) { if (e.key === 'Escape') close(); }
  document.addEventListener('keydown', key);
  veil.onclick = function (e) {
    if (e.target === veil || flip.classList.contains('back')) return close();
    flip.classList.add('back');
    onFlip();
  };
}

function scrWords(id) {
  var s = lesson(id); if (!s || !s.cards) return go('#/lessons');
  var queue = s.cards.slice(), known = 0;

  function draw() {
    if (!queue.length) return end();
    paint(
      head(t('formulas'), '#/lessons') +
      '<div class="steps" style="margin:0 0 18px">' +
        s.cards.map(function (_, k) { return '<i class="' + (k < known ? 'on' : '') + '"></i>'; }).join('') +
      '</div>' +
      '<div class="flip wflip" id="card" role="button" tabindex="0"><div class="flip-in">' + cardFaces(queue[0]) + '</div></div>' +
      '<div class="dock" id="dock"></div>', true);

    var el = $('#card');
    function isOpen() { return el.classList.contains('back'); }
    function dock() {
      $('#dock').innerHTML = isOpen()
        ? '<div class="pair"><button class="btn quiet" id="no">' + t('oneMore') + '</button>' +
          '<button class="btn" id="yes">' + t('know') + '</button></div>'
        : '<button class="btn" id="flip">' + t('showFormula') + '</button>';
      if ($('#flip')) $('#flip').onclick = turn;
      if ($('#yes')) $('#yes').onclick = function () { known++; queue.shift(); draw(); };
      if ($('#no')) $('#no').onclick = function () { queue.push(queue.shift()); draw(); };
    }
    function turn() { if (!isOpen()) { el.classList.add('back'); dock(); } }
    el.onclick = turn;
    el.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(); } };
    dock();
  }

  function end() {
    prog(id).words = true; save(); syncStep(id, 'words');
    paint(
      head(t('formulas'), '#/lessons') +
      '<div class="fin"><div class="score num">' + s.cards.length + '</div><div class="cap">' + t('formulasDone') + '</div></div>' +
      '<div class="dock"><button class="btn" data-back="#/lessons">' + t('toLessons') + '</button></div>', true);
  }

  draw();
}

function scrTask(id) {
  var s = lesson(id); if (!s || !s.tasks) return go('#/lessons');
  var deck = s.tasks, i = 0, right = 0, answered = false, M = null, G = null, anim = null;

  paint(
    head(t('tasks'), '#/lessons') +
    '<div class="steps" id="bar" style="margin:0 0 14px"></div>' +
    '<div class="stage"><canvas id="gl" aria-label="' + esc(t('drag')) + '"></canvas></div>' +
    '<div id="qa"></div>' +
    '<div class="dock" id="dock"></div>', true);

  var gl = $('#gl');
  import(new URL('box3d.js', location.href).href).then(function (m) {
    if (!gl.isConnected) return;
    G = m.stage(gl); M = m.boxModel(G.root);
    leave = function () { G.renderer.setAnimationLoop(null); G.renderer.dispose(); };
    G.onFrame(function (dt) {
      if (!G.isDragging()) G.view.yaw += dt * 0.15;
      if (anim) { anim.t += dt; anim.f(anim.t); }
    });
    shape();
    if (answered) play();
  });

  function shape() {
    if (!M) return;
    var q = deck[i], d = q.dims, tg = q.tags || {};
    M.set(d[0], d[1], d[2]);
    ['a', 'b', 'c'].forEach(function (k, n) {
      var v = tg[k] != null ? tg[k] : k + ' = ' + d[n];
      M.tags[k].visible = !!v;
      if (v) M.tags[k].set(v);
    });
    M.tags.d.set(tg.d || 'd');
    G.view.target.set(0, M.size.y / 2, 0);
    anim = null;
  }

  function play() {
    if (!M) return;
    var q = deck[i], d = q.dims;
    if (q.reveal) M.tags.a.set(q.reveal);
    anim = { t: 0, f: q.kind === 'fill' ? function (x) { M.fill(Math.min(1, x / 2.2), d[0], d[1], d[2]); }
      : q.kind === 'tint' ? function (x) { M.tint(Math.min(1, x / 0.8)); }
      : function (x) { M.d1K = Math.min(1, x / 0.6); M.diagK = Math.min(1, Math.max(0, (x - 0.6) / 0.7)); M.update(); } };
  }

  function draw() {
    var q = deck[i];
    answered = false;
    $('#bar').innerHTML = deck.map(function (_, k) { return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('');
    $('#qa').innerHTML =
      '<div class="q">' + esc(trn(q.q)) + '</div>' +
      '<div class="abc" id="opts">' +
        q.o.map(function (o, k) { return '<button class="opt" data-k="' + k + '"><small>' + 'ABCDE'[k] + '</small>' + esc(o) + '</button>'; }).join('') +
      '</div><div id="fb"></div>';
    $('#dock').innerHTML = '';
    shape();
    $$('#opts .opt').forEach(function (b) {
      b.onclick = function () {
        if (answered) return;
        answered = true;
        var k = +b.getAttribute('data-k'), good = k === q.a;
        if (good) right++;
        $$('#opts .opt').forEach(function (o, n) {
          o.classList.add(n === q.a ? 'ok' : n === k ? 'no' : 'mute');
        });
        $('#fb').innerHTML = '<div class="why"><b>' + (good ? t('right') : t('wrong')) + '</b> ' + esc(trn(q.why)) + '</div>';
        $('#dock').innerHTML = '<button class="btn" id="next">' + (i === deck.length - 1 ? t('total') : t('more')) + '</button>';
        $('#next').onclick = function () {
          if (++i >= deck.length) return end();
          draw(); window.scrollTo(0, 0);
        };
        play();
      };
    });
  }

  function end() {
    var was = S.p[id] && S.p[id].task;
    if (!was || was.right < right) prog(id).task = { right: right, total: deck.length };
    save(); syncStep(id, 'task', right, deck.length);
    paint(
      head(t('tasks'), '#/lessons') +
      '<div class="fin">' +
        '<div class="score num">' + right + ' / ' + deck.length + '</div>' +
        '<div class="cap">' + (right === deck.length ? t('noMistakes') : t('canRetry')) + '</div>' +
      '</div>' +
      '<div class="dock">' +
        '<button class="btn" data-back="#/lessons">' + t('toLessons') + '</button>' +
        '<div class="gap-sm"></div>' +
        '<button class="btn ghost" id="again">' + t('again') + '</button>' +
      '</div>', true);
    $('#again').onclick = function () { scrTask(id); };
  }

  draw();
}

function scrGames() {
  paint(
    '<div class="head"><h1>' + t('gamesTab') + '</h1></div>' +
    '<p class="sub" style="margin:-8px 0 20px">' + t('gamesNote') + '</p>' +
    '<div class="rows">' +
      '<a class="row" href="games/shape/">' +
        '<span class="mark">' + icon('cube', 24) + '</span>' +
        '<span class="grow"><b>' + t('gShape') + '</b><span class="cap">' + t('gShapeNote') + '</span></span>' +
        '<span class="chev">' + icon('right', 20) + '</span></a>' +
    '</div>');
}

function scrProfile() {
  var THEMES = [
    { v:'system', name:t('themeSystem') },
    { v:'light',  name:t('themeLight') },
    { v:'dark',   name:t('themeDark') }
  ];
  var LANGS = [ { v:'kk', name:'Қазақша' }, { v:'ru', name:'Русский' } ];

  function nameOf(list, v) { return list.filter(function (x) { return x.v === v; })[0].name; }
  function row(ic, label, value, id) {
    return '<button class="gr" id="' + id + '">' +
      '<span class="ic">' + icon(ic, 22) + '</span>' +
      '<span class="grow"><span class="lbl">' + esc(label) + '</span>' +
        '<span class="val">' + esc(value) + '</span></span>' +
      '<span class="chev">' + icon('right', 18) + '</span></button>';
  }

  paint(
    '<div class="head" style="justify-content:center"><h1 style="flex:0;font-size:22px">' + t('profile') + '</h1></div>' +
    '<div class="ava">' + icon('profile', 56) + '</div>' +
    '<div class="who">' +
      '<h2>' + esc(S.name || t('notSet')) + '</h2>' +
      '<p>' + esc(phoneShow(S.phone)) + '</p>' +
    '</div>' +
    '<div class="group">' + row('edit', t('name'), S.name || t('notSet'), 'rName') + '</div>' +
    '<div class="group">' + row('globe', t('langLabel'), nameOf(LANGS, S.lang), 'rLang') + '</div>' +
    '<div class="group">' + row('moon', t('theme'), nameOf(THEMES, S.theme), 'rTheme') + '</div>' +
    '<div class="group">' +
      '<button class="gr" id="rWipe">' +
        '<span class="ic" style="color:var(--accent)">' + icon('close', 22) + '</span>' +
        '<span class="grow"><span class="lbl">' + t('wipeCap') + '</span>' +
          '<span class="val" style="color:var(--accent)">' + t('wipe') + '</span></span>' +
      '</button>' +
    '</div>');

  $('#rWipe').onclick = function () {
    openSheet(
      '<h2 style="margin-bottom:12px">' + t('wipe') + '</h2>' +
      '<p class="sub" style="margin-bottom:22px">' + esc(t('wipeText')) + '</p>' +
      '<button class="btn danger" id="yes">' + t('wipeGo') + '</button>' +
      '<div class="gap-sm"></div>' +
      '<button class="btn quiet" id="no">' + t('cancel') + '</button>',
      function (veil, close) {
        veil.querySelector('#no').onclick = close;
        veil.querySelector('#yes').onclick = function () {
          DB.deleteMe().then(function () {
            var lang = S.lang;
            close(); S = blank(); S.lang = lang; save(); applyTheme(); toast(t('wiped')); go('#/login');
          });
        };
      });
  };

  $('#rName').onclick = function () {
    openSheet(
      '<h2 style="margin-bottom:16px">' + t('name') + '</h2>' +
      '<input class="field" id="v" type="text" value="' + esc(S.name) + '" placeholder="' + esc(t('notSet')) + '">' +
      '<div class="gap-lg"></div><button class="btn" id="ok">' + t('save') + '</button>',
      function (veil, close) {
        var inp = veil.querySelector('#v');
        setTimeout(function () { inp.focus(); }, 250);
        veil.querySelector('#ok').onclick = function () {
          S.name = inp.value.trim().slice(0, 40); save(); syncProfile(); close(); route();
        };
      });
  };
  $('#rLang').onclick = function () {
    pickSheet(t('langLabel'), LANGS, S.lang, function (v) { S.lang = v; save(); applyTheme(); syncProfile(); route(); });
  };
  $('#rTheme').onclick = function () {
    pickSheet(t('theme'), THEMES, S.theme, function (v) { S.theme = v; save(); applyTheme(); syncProfile(); route(); });
  };
}

function tabs() {
  return [
    { to: '#/home',     ic: 'home',    name: t('homeTab') },
    { to: '#/lessons',  ic: 'book',    name: t('lessonsTab') },
    { to: '#/games',    ic: 'game',    name: t('gamesTab') },
    { to: '#/settings', ic: 'profile', name: t('profileTab') }
  ];
}

function paint(html, plain) {
  if (leave) { leave(); leave = null; }
  view.className = 'view enter' + (plain ? ' plain' : '');
  view.innerHTML = html;
  window.scrollTo(0, 0);
  $$('[data-nav]').forEach(function (b) { b.onclick = function () { go(b.getAttribute('data-nav')); }; });
  $$('[data-back]').forEach(function (b) { b.onclick = function () { back(b.getAttribute('data-back')); }; });
}

function drawTabs(active) {
  tabsEl.className = 'tabs' + (active ? '' : ' off');
  if (!active) return;
  tabsEl.innerHTML = tabs().map(function (x) {
    return '<button class="tab' + (x.to === active ? ' on' : '') + '" data-to="' + x.to + '">' +
      icon(x.ic, 23) + '<span>' + x.name + '</span></button>';
  }).join('');
  Array.prototype.forEach.call(tabsEl.children, function (b) {
    b.onclick = function () { go(b.getAttribute('data-to')); };
  });
}

function route() {
  var parts = (location.hash || '').replace(/^#\/?/, '').split('/').filter(Boolean);
  var r = parts[0] || '';

  Array.prototype.forEach.call(document.querySelectorAll('.veil'), function (el) { el.remove(); });
  if (!S.phone) { if (r !== 'login') return location.replace('#/login'); }
  else if (!S.level && r !== 'home') return location.replace('#/home');

  if (r === 'login')    { drawTabs(null); return scrLogin(); }
  if (r === 'home')     { drawTabs(S.level ? '#/home' : null); return scrHome(); }
  if (r === 'games')    { drawTabs('#/games'); return scrGames(); }
  if (r === 'settings') { drawTabs('#/settings'); return scrProfile(); }

  if (r === 'lesson' && parts[1]) {
    var id = parts[1], step = parts[2];
    openId = id;
    drawTabs(null);
    if (step === 'read')  return scrRead(id);
    if (step === 'words') return scrWords(id);
    if (step === 'text')  return scrText(id);
    if (step === 'task')  return scrTask(id);
    return location.replace('#/lessons');
  }

  drawTabs('#/lessons');
  scrLessons();
}

window.addEventListener('hashchange', route);
route();

})();
