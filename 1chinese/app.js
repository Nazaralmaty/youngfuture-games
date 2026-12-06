(function () {
'use strict';

var DEMO = /[?&]demo=1/.test(location.search);
var KEY = DEMO ? '1chinese.demo' : '1chinese.v1';

function blank() {
  return { phone: '', level: null, lang: 'kk', theme: 'system', kid: false, sfx: true, name: '', best: 0, p: {} };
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
function syncProfile() { DB.saveProfile({ phone: S.phone, name: S.name, level: S.level, lang: S.lang, theme: S.theme, kid: S.kid, sfx: S.sfx }); }
function syncStep(lesson, step, right, total) { DB.saveStep(lesson, step, right, total); }

if (DEMO) {
  if (!S.phone) { S.phone = '77011234567'; S.name = 'Аяжан'; S.level = 'hsk1'; save(); }
  document.addEventListener('DOMContentLoaded', function () {
    document.body.insertAdjacentHTML('afterbegin', '<div class="demo-strip">' + t('demo') + '</div>');
  });
}

var LANG = {
  kk: {
    enter:'Кіру', phone:'Телефон нөмірі', phoneNote:'Нөмір — сіздің кіруіңіз. Код керек емес.',
    hello:'Сәлем! Қытай тілін бірге үйренейік.',
    brandLine1:'Қытай тілі нөлден: Бао панда, дыбыс, ойын.', brandLine2:'3 курс · HSK 1 ашық',
    myCourse:'Менің курсым', otherCourses:'Басқа курстар', allCourses:'Курстар',
    pickCourse:'Курс таңдаңыз — оқу содан басталады.', choose:'Бастау', soon:'Жақында',
    nLessons:function (n) { return n + ' сабақ'; },
    lessonsOf:function (a, b) { return a + ' / ' + b + ' сабақ'; },
    theory:'Түсіндіру', practice:'Жаттығу',
    videoLesson:'Бейнесабақ', videoCap:'Бао сабақ береді, 2 минут',
    story:'Бао түсіндіреді', storyCap:function (n) { return n + ' слайд, дыбысымен'; },
    words:'Сөздер', nWords:function (n) { return n + ' карточка'; },
    dialog:'Диалог', dialogCap:'Бао мен Лили сөйлеседі',
    tasks:'Тапсырмалар', nTasks:function (n) { return n + ' тапсырма'; },
    resultOf:function (a, b) { return 'Нәтиже: ' + a + ' / ' + b; },
    next:'Әрі қарай', got:'Түсіндім', more:'Келесі', total:'Қорытынды', right:'Дұрыс!', wrong:'Қате.',
    noMistakes:'Қатесіз! 加油 — жарайсың!', canRetry:'Бао сенің қасыңда. Тағы бір рет байқап көр.',
    toLessons:'Сабақтарға', again:'Қайта өту', listen:'Тыңдау', tapToHear:'Басып тыңда',
    tapWord:'Сөзді бас — карточка ашылады', wordsOpen:function (a, b) { return a + ' / ' + b + ' сөз'; },
    flipHint:'Аудару үшін басыңыз', readDone:'Оқыдым', showMean:'Аудармасын көру',
    know:'Білемін', oneMore:'Тағы бір рет', wordsDone:'сөз жатталды',
    showPy:'Пиньинь', li:'Лили', bao:'Бао', both:'Екеуі',
    homeTab:'Басты бет', lessonsTab:'Сабақтар', gamesTab:'Ойындар', profileTab:'Профиль',
    gamesNote:'Сабақта өткенді ойында бекіт.', gEar:'Жылдам құлақ', gEarNote:'45 секунд: сөзді естіп, иероглифін тап',
    best:'Рекорд', play:'Ойнау', score:'ұпай', combo:'комбо', newBest:'Жаңа рекорд!', time:'Уақыт бітті',
    profile:'Профиль', name:'Аты', notSet:'Көрсетілмеген', langLabel:'Интерфейс тілі',
    sfxL:'Дыбыс эффектілері', sfxCap:'Дұрыс пен қате жауапқа дыбыс',
    kid:'Балалар режимі', kidCap:'Ашық түстер, ірі батырмалар, Бао жиі шығады',
    theme:'Безендіру тақырыбы', themeSystem:'Жүйелік', themeLight:'Ашық', themeDark:'Қараңғы', save:'Сақтау',
    wipe:'Деректерімді өшіру', wipeCap:'Профиль және прогресс',
    wipeText:'Осы телефоннан нөмір, аты және өткен сабақтар жойылады. Қайтару мүмкін болмайды.',
    wipeGo:'Өшіру', cancel:'Болдырмау', wiped:'Деректер өшірілді',
    demo:'Демо: деректер ойдан алынған'
  },
  ru: {
    enter:'Войти', phone:'Номер телефона', phoneNote:'Номер — ваш вход. Код не нужен.',
    hello:'Привет! Давай учить китайский вместе.',
    brandLine1:'Китайский с нуля: панда Бао, звук, игра.', brandLine2:'3 курса · HSK 1 открыт',
    myCourse:'Мой курс', otherCourses:'Другие курсы', allCourses:'Курсы',
    pickCourse:'Выберите курс — с него начнётся обучение.', choose:'Начать', soon:'Скоро',
    nLessons:function (n) { return n + ' уроков'; },
    lessonsOf:function (a, b) { return a + ' из ' + b + ' уроков'; },
    theory:'Объяснение', practice:'Практика',
    videoLesson:'Видеоурок', videoCap:'Бао ведёт урок, 2 минуты',
    story:'Бао объясняет', storyCap:function (n) { return n + ' слайдов со звуком'; },
    words:'Слова', nWords:function (n) { return n + ' карточек'; },
    dialog:'Диалог', dialogCap:'Бао и Лили разговаривают',
    tasks:'Задания', nTasks:function (n) { return n + ' заданий'; },
    resultOf:function (a, b) { return 'Результат ' + a + ' из ' + b; },
    next:'Дальше', got:'Понятно', more:'Дальше', total:'Итог', right:'Верно!', wrong:'Неверно.',
    noMistakes:'Без ошибок! 加油 — так держать!', canRetry:'Бао рядом. Попробуй ещё раз.',
    toLessons:'К урокам', again:'Пройти заново', listen:'Слушать', tapToHear:'Нажми и послушай',
    tapWord:'Нажми на слово — откроется карточка', wordsOpen:function (a, b) { return a + ' из ' + b + ' слов'; },
    flipHint:'Нажмите, чтобы перевернуть', readDone:'Прочитал', showMean:'Показать перевод',
    know:'Знаю', oneMore:'Ещё раз', wordsDone:'слов выучено',
    showPy:'Пиньинь', li:'Лили', bao:'Бао', both:'Вместе',
    homeTab:'Главная', lessonsTab:'Уроки', gamesTab:'Игры', profileTab:'Профиль',
    gamesNote:'Закрепи пройденное в игре.', gEar:'Быстрое ухо', gEarNote:'45 секунд: услышь слово и найди иероглиф',
    best:'Рекорд', play:'Играть', score:'очков', combo:'комбо', newBest:'Новый рекорд!', time:'Время вышло',
    profile:'Профиль', name:'Имя', notSet:'Не указано', langLabel:'Язык интерфейса',
    sfxL:'Звуковые эффекты', sfxCap:'Звук на верный и неверный ответ',
    kid:'Детский режим', kidCap:'Яркие цвета, крупные кнопки, Бао чаще рядом',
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
  if (S.kid) el.setAttribute('data-kid', ''); else el.removeAttribute('data-kid');
  el.lang = S.lang;
}
applyTheme();

var player = new Audio();
function hear(au, btn) {
  if (!au) return;
  player.pause();
  player.src = 'au/' + au + '.mp3';
  player.play().catch(function () {});
  if (btn) { btn.classList.remove('ping'); void btn.offsetWidth; btn.classList.add('ping'); }
}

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
  if (s.video) out.push('video');
  if (s.story) out.push('read');
  if (s.cards) out.push('words');
  if (s.dialog) out.push('text');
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

// Sound effects synthesised in Web Audio: no files, works offline; off with the Profile switch.
var actx = null;
function sfx(name) {
  if (!S.sfx) return;
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  if (actx.state === 'suspended') actx.resume();
  var now = actx.currentTime;
  function tone(f, at, dur, type, vol, f2) {
    var o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, now + at);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + at + dur);
    g.gain.setValueAtTime(0.0001, now + at);
    g.gain.exponentialRampToValueAtTime(vol, now + at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + at + dur);
    o.connect(g); g.connect(actx.destination);
    o.start(now + at); o.stop(now + at + dur + 0.03);
  }
  ({
    ok:   function () { tone(880, 0, 0.16, 'triangle', 0.22); tone(1318.5, 0.09, 0.3, 'triangle', 0.22); },
    no:   function () { tone(233, 0, 0.22, 'square', 0.06, 180); tone(175, 0.13, 0.32, 'square', 0.06, 120); },
    flip: function () { tone(520, 0, 0.08, 'sine', 0.14, 980); },
    win:  function () {
      [523.3, 659.3, 784, 1046.5].forEach(function (f, i) { tone(f, i * 0.09, 0.32, 'triangle', 0.17); });
      tone(1568, 0.38, 0.6, 'sine', 0.09);
    }
  })[name]();
}

function confetti() {
  sfx('win');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var box = document.createElement('div'), C = ['#E5372B', '#F2A93B', '#14A37F', '#3E8BFF', '#FF7FB0'];
  box.className = 'confetti';
  for (var i = 0; i < 46; i++) {
    var p = document.createElement('i');
    p.style.left = Math.random() * 100 + '%';
    p.style.background = C[i % C.length];
    p.style.animationDelay = (Math.random() * 0.5) + 's';
    p.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
    p.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(function () { box.remove(); }, 2600);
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
  chat:  '<path d="M4 5.6h11.4a2 2 0 0 1 2 2v6.2a2 2 0 0 1-2 2H9.2L5.4 19v-3.2H4a2 2 0 0 1-2-2V7.6a2 2 0 0 1 2-2z"/><path d="M17.4 9H20a2 2 0 0 1 2 2v5.4a2 2 0 0 1-2 2h-.8v2.4l-3-2.4h-3.4"/>',
  panda: '<circle cx="12" cy="13" r="7.6"/><circle cx="6" cy="6.4" r="2.4"/><circle cx="18" cy="6.4" r="2.4"/><ellipse cx="9.2" cy="12.4" rx="1.5" ry="2" fill="currentColor"/><ellipse cx="14.8" cy="12.4" rx="1.5" ry="2" fill="currentColor"/><path d="M10.6 16.4h2.8"/>',
  play:  '<path d="M8 5.6v12.8L19 12z"/>',
  sound: '<path d="M4 9.4h3.4L12 5.4v13.2l-4.6-4H4z"/><path d="M15.6 8.6a5 5 0 0 1 0 6.8M18.4 6a8.8 8.8 0 0 1 0 12"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  lock:  '<rect x="5" y="10.6" width="14" height="10" rx="2.6"/><path d="M8.4 10.6V7.8a3.6 3.6 0 0 1 7.2 0v2.8"/>',
  profile: '<circle cx="12" cy="8.2" r="3.9"/><path d="M4.6 20.2a7.4 7.4 0 0 1 14.8 0"/>',
  edit:  '<path d="M4.4 19.6h3.6l9.7-9.7-3.6-3.6-9.7 9.7z"/><path d="M14.1 6.3 16.6 3.8l3.6 3.6-2.5 2.5"/>',
  globe: '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.3 2.4 3.4 5.3 3.4 8.6s-1.1 6.2-3.4 8.6c-2.3-2.4-3.4-5.3-3.4-8.6S9.7 5.8 12 3.4z"/>',
  star:  '<path d="M12 3.4l2.6 5.5 6 .8-4.4 4.1 1.1 6-5.3-2.9-5.3 2.9 1.1-6-4.4-4.1 6-.8z"/>',
  moon:  '<circle cx="12" cy="12" r="8.6"/><path d="M12 3.4v17.2a8.6 8.6 0 0 0 0-17.2z" fill="currentColor" stroke="none"/>'
};
function icon(name, size) {
  return '<svg width="' + (size || 24) + '" height="' + (size || 24) + '" viewBox="0 0 24 24" fill="none" ' +
         'stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + IC[name] + '</svg>';
}
function logo(big) { return '<span class="logo' + (big ? ' big' : '') + '"><span class="seal">中</span><b>1</b>chinese</span>'; }
function bao(pose, cls) { return '<img class="bao ' + (cls || '') + '" src="img/bao-' + pose + '.png" alt="Бао" draggable="false">'; }
function sndBtn(au, label) {
  return '<button class="snd" data-au="' + au + '" aria-label="' + esc(t('listen')) + '">' + icon('sound', 22) +
         (label ? '<span>' + esc(label) + '</span>' : '') + '</button>';
}
function wireSound(root) {
  $$('[data-au]', root).forEach(function (b) {
    b.addEventListener('click', function (e) { e.stopPropagation(); hear(b.getAttribute('data-au'), b); });
  });
}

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
      '<div class="login-bao">' + bao('hero') + '<span class="bubble">你好!</span></div>' +
      '<div style="margin-bottom:22px">' + logo(true) + '</div>' +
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
    '<span class="pic" style="--c:' + l.color + '">' +
      (l.cover ? '<img src="' + l.cover + '" alt="" loading="lazy">' : '') +
      '<span class="glyph">' + l.glyph + '</span>' +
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
      '<span class="hero-hz" aria-hidden="true">你好</span>' +
      '<div class="lang">' +
        '<button data-l="kk"' + (S.lang === 'kk' ? ' class="on"' : '') + '>KZ</button>' +
        '<button data-l="ru"' + (S.lang === 'ru' ? ' class="on"' : '') + '>RU</button>' +
      '</div>' +
      '<button class="hero-bao" data-au="nihao" aria-label="你好">' + bao('hero') + '</button>' +
      '<span class="bubble hero-bubble">' + esc(t('hello')) + '</span>' +
    '</div>' +
    '<div class="who">' +
      logo(true) +
      '<p>' + t('brandLine1') + '<br>' + t('brandLine2') + '</p>' +
    '</div>' +
    (mine
      ? '<h2 class="sect">' + t('myCourse') + '</h2>' + courseCard(mine, true) +
        '<h2 class="sect">' + t('otherCourses') + '</h2>'
      : '<h2 class="sect">' + t('allCourses') + '</h2>' +
        '<p class="sub" style="margin:-6px 0 14px">' + t('pickCourse') + '</p>') +
    rest.map(function (l) { return courseCard(l, false); }).join(''));

  wireSound();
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
      bao(st.pct === 100 ? 'happy' : 'teach', 'peek') +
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
    (s.video ? row('video', 'play', t('videoLesson'), t('videoCap'), !!p.video) : '') +
    row('read', 'panda', t('story'), t('storyCap')(s.story.length), !!p.read) +
    sect(t('practice')) +
    row('words', 'cards', t('words'), t('nWords')(s.cards.length), !!p.words) +
    row('text', 'chat', t('dialog'), t('dialogCap'), !!p.text) +
    row('task', 'star', t('tasks'), p.task ? t('resultOf')(p.task.right, p.task.total) : t('nTasks')(s.tasks.length), !!p.task);
}

function scrVideo(id) {
  var s = lesson(id); if (!s || !s.video) return go('#/lessons');
  paint(
    head(t('videoLesson'), '#/lessons') +
    '<div class="frame tall"><video src="' + trn(s.video) + '" poster="' + trn(s.poster) + '" controls playsinline preload="metadata"></video></div>' +
    '<div class="dock"><button class="btn" id="ok">' + t('got') + '</button></div>', true);
  $('#ok').onclick = function () { prog(id).video = true; save(); syncStep(id, 'video'); confetti(); back('#/lessons'); };
}

function hanziBlock(hz, py, au, mean) {
  return '<button class="hz-card" data-au="' + au + '">' +
    '<span class="hz">' + esc(hz) + '</span>' +
    '<span class="py">' + esc(py) + '</span>' +
    (mean ? '<span class="mean">' + esc(mean) + '</span>' : '') +
    '<span class="snd-mini">' + icon('sound', 18) + '</span>' +
  '</button>';
}

function toneBoard(s) {
  return '<div class="tones">' + s.tones.map(function (x, k) {
    return '<button class="tone t' + (k + 1) + '" data-au="' + x.au + '">' +
      '<svg viewBox="0 0 64 52" class="contour"><path d="' + x.d + '"/></svg>' +
      '<span class="py">' + x.py + '</span>' +
      '<span class="hz-sm">' + x.hz + ' · ' + esc(trn(x.mean)) + '</span>' +
      '<span class="tname">' + esc(trn(x.name)) + '</span>' +
    '</button>';
  }).join('') + '</div>';
}

function scrStory(id) {
  var s = lesson(id); if (!s || !s.story) return go('#/lessons');
  var i = 0;

  function draw() {
    var sl = s.story[i], sh = sl.show || {}, last = i === s.story.length - 1;
    var showHtml = sh.tones ? toneBoard(s)
      : sh.pair ? '<div class="pair">' + sh.pair.map(function (w) { return hanziBlock(w[0], w[1], w[2]); }).join('') + '</div>'
      : sh.hz ? hanziBlock(sh.hz, sh.py, sh.au) : '';
    paint(
      head(t('story'), '#/lessons') +
      '<div class="steps" style="margin:0 0 16px">' + s.story.map(function (_, k) {
        return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
      '<div class="scene">' +
        '<div class="scene-bao">' + bao(sl.pose, 'pop') + '</div>' +
        '<div class="bubble say">' + esc(trn(sl.say)) + '</div>' +
      '</div>' +
      (showHtml ? '<div class="show">' + showHtml + '</div>' : '') +
      '<div class="dock"><div class="pair">' +
        '<button class="btn quiet" id="prev"' + (i ? '' : ' disabled') + '>' + icon('left', 20) + '</button>' +
        '<button class="btn" id="nx">' + (last ? t('got') : t('next')) + '</button>' +
      '</div></div>', true);
    wireSound();
    if (sh.au) setTimeout(function () { hear(sh.au); }, 350);
    $('#prev').onclick = function () { i--; draw(); };
    $('#nx').onclick = function () {
      if (!last) { i++; return draw(); }
      prog(id).read = true; save(); syncStep(id, 'read'); confetti(); back('#/lessons');
    };
  }
  draw();
}

function cardById(s, key) { return s.cards.filter(function (c) { return c.id === key; })[0]; }

function cardFaces(c) {
  return '<div class="face">' +
      '<div class="hz big">' + esc(c.hz) + '</div>' +
      '<div class="py">' + esc(c.py) + '</div>' + sndBtn(c.au) +
      '<div class="hint">' + t('flipHint') + '</div></div>' +
    '<div class="face b">' +
      '<div class="tr">' + esc(trn(c.mean)) + '</div>' +
      '<div class="hz mid">' + esc(c.hz) + ' · ' + esc(c.py) + '</div>' + sndBtn(c.au) + '</div>';
}

function flipCard(c, onFlip) {
  var veil = document.createElement('div');
  veil.className = 'veil fveil';
  veil.innerHTML = '<div class="flip" role="button" tabindex="0"><div class="flip-in">' + cardFaces(c) + '</div></div>';
  document.body.appendChild(veil);
  wireSound(veil);
  hear(c.au);
  var flip = veil.querySelector('.flip');
  function close() { veil.remove(); document.removeEventListener('keydown', key); }
  function key(e) { if (e.key === 'Escape') close(); }
  document.addEventListener('keydown', key);
  veil.onclick = function (e) {
    if (e.target === veil || flip.classList.contains('back')) return close();
    flip.classList.add('back');
    sfx('flip');
    onFlip();
  };
}

function scrWords(id) {
  var s = lesson(id); if (!s || !s.cards) return go('#/lessons');
  var queue = s.cards.slice(), known = 0;

  function draw() {
    if (!queue.length) return end();
    paint(
      head(t('words'), '#/lessons') +
      '<div class="steps" style="margin:0 0 18px">' +
        s.cards.map(function (_, k) { return '<i class="' + (k < known ? 'on' : '') + '"></i>'; }).join('') +
      '</div>' +
      '<div class="flip wflip" id="card" role="button" tabindex="0"><div class="flip-in">' + cardFaces(queue[0]) + '</div></div>' +
      '<div class="dock" id="dock"></div>', true);
    wireSound();
    hear(queue[0].au);

    var el = $('#card');
    function isOpen() { return el.classList.contains('back'); }
    function dock() {
      $('#dock').innerHTML = isOpen()
        ? '<div class="pair"><button class="btn quiet" id="no">' + t('oneMore') + '</button>' +
          '<button class="btn" id="yes">' + t('know') + '</button></div>'
        : '<button class="btn" id="flip">' + t('showMean') + '</button>';
      if ($('#flip')) $('#flip').onclick = turn;
      if ($('#yes')) $('#yes').onclick = function () { sfx('ok'); known++; queue.shift(); draw(); };
      if ($('#no')) $('#no').onclick = function () { queue.push(queue.shift()); draw(); };
    }
    function turn() { if (!isOpen()) { el.classList.add('back'); sfx('flip'); dock(); } }
    el.onclick = turn;
    el.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(); } };
    dock();
  }

  function end() {
    prog(id).words = true; save(); syncStep(id, 'words'); confetti();
    paint(
      head(t('words'), '#/lessons') +
      '<div class="fin">' + bao('happy', 'pop') +
        '<div class="score num">' + s.cards.length + '</div><div class="cap">' + t('wordsDone') + '</div></div>' +
      '<div class="dock"><button class="btn" data-back="#/lessons">' + t('toLessons') + '</button></div>', true);
  }

  draw();
}

function dialogKeys(s) {
  var keys = [];
  s.dialog.forEach(function (l) {
    if (l.hz) l.hz.replace(/\[[^\]|]+\|([^\]]+)\]/g, function (_, k) { if (keys.indexOf(k) < 0) keys.push(k); });
  });
  return keys;
}

function scrDialog(id) {
  var s = lesson(id); if (!s || !s.dialog) return go('#/lessons');
  var seen = {}, keys = dialogKeys(s);

  function hzMarkup(hz) {
    var out = '', last = 0, re = /\[([^\]|]+)\|([^\]]+)\]/g, m;
    while ((m = re.exec(hz))) {
      out += esc(hz.slice(last, m.index)) +
        '<button class="rw' + (seen[m[2]] ? ' seen' : '') + '" data-w="' + esc(m[2]) + '">' + esc(m[1]) + '</button>';
      last = re.lastIndex;
    }
    return out + esc(hz.slice(last));
  }
  function line(l) {
    if (l.note) return '<div class="note">' + esc(trn(l.note)) + '</div>';
    var who = l.who;
    var ava = who === 'li' ? '<span class="ava-li">丽</span>' : bao(who === 'both' ? 'happy' : 'greet', 'ava-bao');
    return '<div class="msg ' + who + '">' +
      '<div class="who-ava">' + ava + '<span>' + t(who) + '</span></div>' +
      '<div class="msg-b">' +
        '<div class="hz-line">' + hzMarkup(l.hz) + '</div>' +
        '<div class="py">' + esc(l.py) + '</div>' +
        '<div class="tr-line">' + esc(trn(l.tr)) + '</div>' +
        sndBtn(l.au) +
      '</div></div>';
  }
  function draw() {
    var y = window.scrollY, n = keys.filter(function (k) { return seen[k]; }).length;
    paint(
      head(t('dialog'), '#/lessons') +
      '<div class="vcap">' + t('tapWord') + '</div>' +
      '<div class="chat">' + s.dialog.map(line).join('') + '</div>' +
      '<div class="rcount"><span class="track"><i style="transform:scaleX(' + n / keys.length + ')"></i></span>' +
        '<span class="num">' + t('wordsOpen')(n, keys.length) + '</span></div>' +
      '<div class="dock"><button class="btn" id="ok">' + t('readDone') + '</button></div>', true);
    window.scrollTo(0, y);
    wireSound();
    $$('[data-w]').forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-w');
        flipCard(cardById(s, k), function () { if (!seen[k]) { seen[k] = true; draw(); } });
      };
    });
    $('#ok').onclick = function () { prog(id).text = true; save(); syncStep(id, 'text'); confetti(); back('#/lessons'); };
  }
  draw();
}

function opts(q) { return Array.isArray(q.o) ? q.o : trn(q.o); }

function scrTask(id) {
  var s = lesson(id); if (!s || !s.tasks) return go('#/lessons');
  var deck = s.tasks, i = 0, right = 0;

  paint(
    head(t('tasks'), '#/lessons') +
    '<div class="steps" id="bar" style="margin:0 0 14px"></div>' +
    '<div id="qa"></div>' +
    '<div class="dock" id="dock"></div>', true);

  function draw() {
    var q = deck[i], o = opts(q), answered = false;
    var pose = q.pose || (q.au ? 'listen' : 'teach');
    var big = q.kind === 'listen' || q.kind === 'ask';
    $('#bar').innerHTML = deck.map(function (_, k) { return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('');
    $('#qa').innerHTML =
      '<div class="scene task-scene">' +
        '<div class="scene-bao" id="tb">' + bao(pose, 'pop') + '</div>' +
        '<div class="bubble say">' + esc(trn(q.q)) +
          (q.au ? '<div style="margin-top:10px">' + sndBtn(q.au, t('listen')) + '</div>' : '') +
          (q.hz ? '<div class="q-hz">' + esc(q.hz) + (q.py ? '<small>' + esc(q.py) + '</small>' : '') + '</div>' : '') +
        '</div>' +
      '</div>' +
      '<div class="abc' + (big ? ' hzopts' : '') + '" id="opts">' +
        o.map(function (x, k) { return '<button class="opt" data-k="' + k + '">' + esc(x) + '</button>'; }).join('') +
      '</div><div id="fb"></div>';
    $('#dock').innerHTML = '';
    wireSound($('#qa'));
    if (q.au) setTimeout(function () { hear(q.au); }, 300);
    $$('#opts .opt').forEach(function (b) {
      b.onclick = function () {
        if (answered) return;
        answered = true;
        var k = +b.getAttribute('data-k'), good = k === q.a;
        if (good) right++;
        sfx(good ? 'ok' : 'no');
        $$('#opts .opt').forEach(function (el, n) {
          el.classList.add(n === q.a ? 'ok' : n === k ? 'no' : 'mute');
        });
        $('#tb').innerHTML = bao(good ? 'happy' : 'oops', good ? 'jump' : 'shake');
        $('#fb').innerHTML = '<div class="why"><b>' + (good ? t('right') : t('wrong')) + '</b> ' + esc(trn(q.why)) + '</div>';
        $('#dock').innerHTML = '<button class="btn" id="next">' + (i === deck.length - 1 ? t('total') : t('more')) + '</button>';
        $('#next').onclick = function () {
          if (++i >= deck.length) return end();
          draw(); window.scrollTo(0, 0);
        };
      };
    });
  }

  function end() {
    var was = S.p[id] && S.p[id].task;
    if (!was || was.right < right) prog(id).task = { right: right, total: deck.length };
    save(); syncStep(id, 'task', right, deck.length);
    var full = right === deck.length;
    if (right >= deck.length - 1) confetti();
    paint(
      head(t('tasks'), '#/lessons') +
      '<div class="fin">' + bao(full ? 'happy' : 'bye', 'pop') +
        '<div class="score num">' + right + ' / ' + deck.length + '</div>' +
        '<div class="cap">' + (full ? t('noMistakes') : t('canRetry')) + '</div>' +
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
    '<button class="gcard" data-nav="#/game/ear">' +
      '<span class="gpic">' + bao('listen') + '<span class="ghz">听</span></span>' +
      '<span class="gfoot"><span class="grow"><b>' + t('gEar') + '</b><span class="cap">' + t('gEarNote') + '</span></span>' +
      '<span class="chip accent">' + icon('star', 16) + ' ' + S.best + '</span></span>' +
    '</button>');
}

// «Жылдам құлақ»: 45 s, hear a word from the open lessons, tap its hanzi among four.
function scrEar() {
  var pool = [];
  MODULES.forEach(function (m) { m.lessons.forEach(function (s) { if (s.cards) pool = pool.concat(s.cards); }); });
  var LEN = 45, left = LEN, score = 0, combo = 0, cur = null, timer = null, lock = false;

  paint(
    head(t('gEar'), '#/games') +
    '<div class="game-top"><span class="chip">' + icon('star', 16) + ' <b id="sc" class="num">0</b></span>' +
      '<span class="chip accent" id="cb">×1</span></div>' +
    '<div class="bar timebar"><i id="tm" style="width:100%"></i></div>' +
    '<div class="ear-stage">' + bao('listen', 'pop') +
      '<button class="snd big-snd" id="rep" aria-label="' + esc(t('listen')) + '">' + icon('sound', 30) + '</button></div>' +
    '<div class="abc hzopts" id="opts"></div>', true);

  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function round() {
    var prev = cur;
    do { cur = pool[Math.floor(Math.random() * pool.length)]; } while (pool.length > 1 && cur === prev);
    var set = shuffle([cur].concat(shuffle(pool.filter(function (c) { return c !== cur; })).slice(0, 3)));
    $('#opts').innerHTML = set.map(function (c) { return '<button class="opt" data-id="' + c.id + '">' + esc(c.hz) + '</button>'; }).join('');
    lock = false;
    hear(cur.au);
    $$('#opts .opt').forEach(function (b) {
      b.onclick = function () {
        if (lock) return;
        lock = true;
        var good = b.getAttribute('data-id') === cur.id;
        b.classList.add(good ? 'ok' : 'no');
        sfx(good ? 'ok' : 'no');
        if (good) { combo++; score += Math.min(combo, 5); }
        else { combo = 0; left = Math.max(0, left - 3); }
        $('#sc').textContent = score;
        $('#cb').textContent = '×' + Math.max(1, Math.min(combo, 5));
        setTimeout(function () { if (left > 0) round(); }, good ? 380 : 700);
      };
    });
  }
  $('#rep').onclick = function () { hear(cur && cur.au, $('#rep')); };
  timer = setInterval(function () {
    left = Math.max(0, left - 0.1);
    $('#tm').style.width = (left / LEN * 100) + '%';
    if (left <= 0) finish();
  }, 100);
  leave = function () { clearInterval(timer); };

  function finish() {
    clearInterval(timer);
    var rec = score > S.best;
    if (rec) { S.best = score; save(); confetti(); }
    paint(
      head(t('gEar'), '#/games') +
      '<div class="fin">' + bao(rec ? 'happy' : 'bye', 'pop') +
        '<div class="score num">' + score + '</div>' +
        '<div class="cap">' + (rec ? t('newBest') : t('time') + ' · ' + t('best') + ': ' + S.best) + '</div></div>' +
      '<div class="dock"><button class="btn" id="again">' + t('play') + '</button><div class="gap-sm"></div>' +
        '<button class="btn ghost" data-back="#/games">' + t('gamesTab') + '</button></div>', true);
    $('#again').onclick = scrEar;
  }
  round();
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
    '<div class="ava">' + (S.kid ? bao('hero') : icon('profile', 56)) + '</div>' +
    '<div class="who">' +
      '<h2>' + esc(S.name || t('notSet')) + '</h2>' +
      '<p>' + esc(phoneShow(S.phone)) + '</p>' +
    '</div>' +
    '<div class="group kidrow">' +
      '<button class="gr" id="rKid" role="switch" aria-checked="' + S.kid + '">' +
        '<span class="ic">' + icon('panda', 22) + '</span>' +
        '<span class="grow"><span class="val">' + t('kid') + '</span><span class="lbl">' + t('kidCap') + '</span></span>' +
        '<span class="switch' + (S.kid ? ' on' : '') + '"><i></i></span>' +
      '</button>' +
    '</div>' +
    '<div class="group kidrow">' +
      '<button class="gr" id="rSfx" role="switch" aria-checked="' + S.sfx + '">' +
        '<span class="ic">' + icon('sound', 22) + '</span>' +
        '<span class="grow"><span class="val">' + t('sfxL') + '</span><span class="lbl">' + t('sfxCap') + '</span></span>' +
        '<span class="switch' + (S.sfx ? ' on' : '') + '"><i></i></span>' +
      '</button>' +
    '</div>' +
    '<div class="group">' + row('edit', t('name'), S.name || t('notSet'), 'rName') + '</div>' +
    '<div class="group">' + row('globe', t('langLabel'), nameOf(LANGS, S.lang), 'rLang') + '</div>' +
    (S.kid ? '' : '<div class="group">' + row('moon', t('theme'), nameOf(THEMES, S.theme), 'rTheme') + '</div>') +
    '<div class="group">' +
      '<button class="gr" id="rWipe">' +
        '<span class="ic" style="color:var(--no)">' + icon('close', 22) + '</span>' +
        '<span class="grow"><span class="lbl">' + t('wipeCap') + '</span>' +
          '<span class="val" style="color:var(--no)">' + t('wipe') + '</span></span>' +
      '</button>' +
    '</div>');

  $('#rKid').onclick = function () {
    S.kid = !S.kid; save(); applyTheme(); syncProfile(); route();
    if (S.kid) confetti();
  };
  $('#rSfx').onclick = function () {
    S.sfx = !S.sfx; save(); syncProfile(); route();
    sfx('ok');
  };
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
  if ($('#rTheme')) $('#rTheme').onclick = function () {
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
  player.pause();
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
  if (r === 'game')     { drawTabs(null); return scrEar(); }
  if (r === 'settings') { drawTabs('#/settings'); return scrProfile(); }

  if (r === 'lesson' && parts[1]) {
    var id = parts[1], step = parts[2];
    openId = id;
    drawTabs(null);
    if (step === 'video') return scrVideo(id);
    if (step === 'read')  return scrStory(id);
    if (step === 'words') return scrWords(id);
    if (step === 'text')  return scrDialog(id);
    if (step === 'task')  return scrTask(id);
    return location.replace('#/lessons');
  }

  drawTabs('#/lessons');
  scrLessons();
}

window.addEventListener('hashchange', route);
route();

})();
