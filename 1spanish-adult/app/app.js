/*!
 * Языковая платформа для взрослых (1Spanish, 1German, 1Italian, 1French): экраны.
 * Язык, бренд и уровни — в app/lang.js (window.CFG).
 *
 * Каркас тот же, что у 1English: вход по номеру и коду, главная со школой
 * и курсами, вкладка «Уроки», профиль. Сами уроки (слайды, слова,
 * диктант, практика, диалог, проверки, опыт и серия) живут в app/lessons.js
 * и получают отсюда общее через объект LXA.
 *
 * Состояние лежит в localStorage под ключом <CFG.key>.v1 и зеркалится в Supabase
 * (db/<CFG.db>_adult.sql): экраны рисуются из локального состояния мгновенно,
 * в базу уходит копия.
 */
(function () {
'use strict';

/* ══════════════════════════════════════════════════════════════════════
   СОСТОЯНИЕ
   ══════════════════════════════════════════════════════════════════ */
var CFG = window.CFG;
var KEY = CFG.key + '.v1';

function blank() {
  return {
    phone: '',
    level: null,          /* id уровня из COURSE */
    sound: true,
    lang: 'ru',           /* ru | kk — взрослым по умолчанию русский, казахский в профиле и на главной */
    theme: 'system',      /* system | light | dark */
    name: '',
    gender: '',           /* m | f */
    consent: '',          /* дата согласия на обработку данных */
    p: {},                /* lessonId: {read, words, write, text: true, task:{right,total}, check:{right,total}} */
    xp: 0,                /* опыт за всё время */
    days: {},             /* 'ГГГГ-ММ-ДД': опыт за день — из него считается серия */
    srs: {}               /* 'урок:карточка': [коробка, когда повторить] — повторение слов */
  };
}

var S = (function () {
  try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY)) || {}); }
  catch (e) { return blank(); }
})();

/* Номер хранится и уезжает в базу только цифрами — 77011234567. Красивый
   вид с плюсом и скобками собирается при показе. Раньше при входе в базу
   ложились цифры, а при первой же правке профиля — строка из поля ввода
   «+7 (701) 123 45 67», и один и тот же человек лежал в en_students в двух
   видах: сверять с en_allowed и с выгрузками по такому полю нельзя. */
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
/* состояние с прошлой версии могло сохранить номер строкой с разделителями */
if (S.phone) S.phone = phoneDigits(S.phone) || S.phone;

function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function prog(id) { return S.p[id] || (S.p[id] = {}); }


/* ══════════════════════════════════════════════════════════════════════
   СИНХРОНИЗАЦИЯ
   На экране всегда локальное состояние — оно рисуется мгновенно и живёт
   без сети. База — зеркало: при входе оттуда забираем всё, что уже есть,
   дальше отправляем копию каждого изменения.
   ══════════════════════════════════════════════════════════════════ */
function mergeServer(data) {
  if (!data) return;
  var p = data.profile;
  if (p) {
    ['name', 'gender', 'level', 'lang', 'theme'].forEach(function (k) {
      if (p[k]) S[k] = p[k];
    });
    /* опыт и дни: берём больше из двух — на другом телефоне могли заниматься */
    if (p.xp > (S.xp || 0)) S.xp = p.xp;
    if (p.days && typeof p.days === 'object') {
      S.days = S.days || {};
      Object.keys(p.days).forEach(function (d) { if ((p.days[d] || 0) > (S.days[d] || 0)) S.days[d] = p.days[d]; });
    }
    /* повторение слов: по каждому слову берём запись с более поздним сроком */
    if (p.srs && typeof p.srs === 'object') {
      S.srs = S.srs || {};
      Object.keys(p.srs).forEach(function (k) { var a = S.srs[k], b = p.srs[k]; if (!a || (b && b[1] > a[1])) S.srs[k] = b; });
    }
    /* номер мог смениться в дашборде — берём серверный */
    if (p.phone) S.phone = p.phone;
    applyTheme();
  }
  (data.progress || []).forEach(function (r) {
    var mine = prog(r.lesson);
    if (r.step === 'task' || r.step === 'check') {
      /* результат не ухудшаем: на другом телефоне могло быть лучше */
      if (!mine[r.step] || mine[r.step].right < r.right_count)
        mine[r.step] = { right: r.right_count, total: r.total_count };
    } else mine[r.step] = true;
  });
  save();
}

/* Номер уходит, потому что без него строку не создать (phone not null),
   но в базе его всё равно перепишет триггер: номер там всегда тот, каким
   ученик входит. Поэтому устаревшая локальная копия ничего не портит. */
function syncProfile() {
  if (!global_DB()) return;
  DB.saveProfile({
    phone: S.phone, name: S.name, gender: S.gender,
    level: S.level, lang: S.lang, theme: S.theme,
    xp: S.xp || 0, days: S.days || {}, srs: S.srs || {},
    consent_at: S.consent || null, consent_v: S.consent ? 'v1' : null
  });
}
function syncStep(lesson, step, right, total) {
  if (!global_DB()) return;
  DB.saveStep(lesson, step, right, total);
}
function global_DB() { return window.DB && DB.ready; }

/* ══════════════════════════════════════════════════════════════════════
   ЯЗЫК ИНТЕРФЕЙСА
   Русский по умолчанию, казахский переключается на главной и в профиле.
   Переключатель меняет один словарь, экраны не трогаются. Слова самих
   уроков лежат в app/lessons.js, тексты уроков — парами {ru, kk} в content/.
   ══════════════════════════════════════════════════════════════════ */
/* Название языка: CFG.name.ru = {nom:'Испанский', gen:'испанского', dat:'испанскому'},
   CFG.name.kk = 'испан' (основа: «испан тілі»). */
var NR = CFG.name.ru, NK = CFG.name.kk;
var LANG = {
  ru: {
    next:'Далее', enter:'Войти', phone:'Номер телефона',
    phoneNote:'Тот, на который оформлен доступ к курсу.',
    smsTitle:'Код доступа', smsTo:'Номер ', changePhone:'Изменить номер',
    smsHint:'Код из шести цифр выдаётся вместе с доступом. Если вы учитесь в 1English, код тот же.',
    wait:'Секунду…',
    choose:'Выбрать',
    homeTab:'Главная', myCourse:'Мой курс', otherCourses:'Другие курсы',
    allCourses:'Курсы', pickCourse:'Выберите курс — с него начнётся обучение.',
    brandLine1:NR.nom + ' с нуля для взрослых.',
    brandLine2:'Звуки, слова, живые фразы · 24 урока · A1',
    nLessons:function (n) { return n + ' ' + plural(n, 'урок', 'урока', 'уроков'); },
    lessonsOf:function (a, b) { return a + ' из ' + b + ' уроков'; },
    soon:'Готовится', lessonsDone:'Уроков пройдено',
    got:'Понятно',
    lessonsTab:'Уроки', profileTab:'Профиль',
    profile:'Профиль', name:'Имя', notSetM:'Не указан',
    notSetN:'Не указано', gender:'Пол',
    male:'Мужской', female:'Женский',
    langLabel:'Язык интерфейса',
    theme:'Тема оформления', themeSystem:'Системная', themeLight:'Светлая', themeDark:'Тёмная',
    soundLabel:'Звук в уроках', soundOn:'Включён', soundOff:'Выключен',
    save:'Сохранить', logout:'Выйти',
    consentShort:'Согласен на обработку моих данных',
    consentLink:'Что это значит',
    consentTitle:'Обработка персональных данных',
    consentText:CFG.brand + ' хранит ваш номер телефона, имя, пол и то, какие уроки вы прошли. Это нужно, чтобы прогресс не терялся при смене телефона и чтобы школа видела, кому нужна помощь.\n\nДанные лежат в базе Supabase и третьим лицам не передаются. Чтобы их удалили, нажмите «Удалить мои данные» в профиле или напишите в школу с того же номера.',
    tooMany:'Слишком много попыток. Подождите минуту.',
    notAllowed:'У этого номера пока нет доступа к курсу ' + NR.gen + '. Напишите в школу, где покупали курс.',
    noAccess:'Неверный код, либо доступ ещё не открыт. Если вы учитесь в 1English, код тот же. Если не помните код, напишите в школу.',
    wipe:'Удалить мои данные', wipeCap:'Профиль и прогресс по ' + NR.dat,
    wipeText:'Из базы пропадут имя, пол и весь пройденный курс ' + NR.gen + '. Вернуть это будет нельзя. Вход по номеру останется, если вы учитесь в 1English.',
    wipeGo:'Удалить', cancel:'Отмена', wiped:'Данные удалены'
  },
  kk: {
    next:'Әрі қарай', enter:'Кіру', phone:'Телефон нөмірі',
    phoneNote:'Курсқа қолжетімділік ашылған нөмір.',
    smsTitle:'Кіру коды', smsTo:'Нөмір ', changePhone:'Нөмірді өзгерту',
    smsHint:'Алты саннан тұратын код қолжетімділікпен бірге беріледі. 1English-те оқысаңыз, код сол.',
    wait:'Бір секунд…',
    choose:'Таңдау',
    homeTab:'Басты бет', myCourse:'Менің курсым', otherCourses:'Басқа курстар',
    allCourses:'Курстар', pickCourse:'Курс таңдаңыз — оқу содан басталады.',
    brandLine1:'Ересектерге арналған нөлден ' + NK + ' тілі.',
    brandLine2:'Дыбыстар, сөздер, тірі сөйлемдер · 24 сабақ · A1',
    nLessons:function (n) { return n + ' сабақ'; },
    lessonsOf:function (a, b) { return a + ' / ' + b + ' сабақ'; },
    soon:'Дайындалып жатыр', lessonsDone:'Өтілген сабақ',
    got:'Түсінікті',
    lessonsTab:'Сабақтар', profileTab:'Профиль',
    profile:'Профиль', name:'Аты', notSetM:'Көрсетілмеген',
    notSetN:'Көрсетілмеген', gender:'Жынысы',
    male:'Ер', female:'Әйел',
    langLabel:'Интерфейс тілі',
    theme:'Безендіру тақырыбы', themeSystem:'Жүйелік', themeLight:'Ашық', themeDark:'Қараңғы',
    soundLabel:'Сабақтағы дыбыс', soundOn:'Қосулы', soundOff:'Өшірулі',
    save:'Сақтау', logout:'Шығу',
    consentShort:'Деректерімді өңдеуге келісемін',
    consentLink:'Бұл нені білдіреді',
    consentTitle:'Дербес деректерді өңдеу',
    consentText:CFG.brand + ' сіздің телефон нөміріңізді, атыңызды, жынысыңызды және қандай сабақтарды өткеніңізді сақтайды. Бұл телефон ауысқанда прогресс жоғалмауы үшін және мектеп кімге көмек керегін көруі үшін қажет.\n\nДеректер Supabase базасында жатыр, үшінші тұлғаларға берілмейді. Өшіру үшін профильдегі «Деректерімді өшіру» батырмасын басыңыз немесе мектепке сол нөмірден жазыңыз.',
    tooMany:'Тым көп әрекет. Бір минут күтіңіз.',
    notAllowed:'Бұл нөмірде ' + NK + ' тілі курсына әзірге қолжетімділік жоқ. Курсты сатып алған мектепке жазыңыз.',
    noAccess:'Код қате, немесе қолжетімділік әлі ашылмаған. 1English-те оқысаңыз, код сол. Кодты ұмытсаңыз, мектепке жазыңыз.',
    wipe:'Деректерімді өшіру', wipeCap:NK.charAt(0).toUpperCase() + NK.slice(1) + ' тілі бойынша профиль мен прогресс',
    wipeText:'Базадан аты, жынысы және өтілген ' + NK + ' тілі курсы жойылады. Қайтару мүмкін болмайды. 1English-те оқысаңыз, нөмірмен кіру сақталады.',
    wipeGo:'Өшіру', cancel:'Болдырмау', wiped:'Деректер өшірілді'
  }
};
/* Строки, которые зависят от языка курса (бренд, согласие, доступ), —
   из CFG.ui: тот же ключ перекрывает общий. */
Object.keys(CFG.ui || {}).forEach(function (l) { if (LANG[l]) Object.keys(CFG.ui[l]).forEach(function (k) { LANG[l][k] = CFG.ui[l][k]; }); });
function plural(n, one, few, many) {
  var a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
}
function t(k) {
  var d = LANG[S.lang] || LANG.ru;
  return d[k] != null ? d[k] : (LANG.ru[k] != null ? LANG.ru[k] : k);
}

/* Пара переводов рядом: {ru:'…', kk:'…'} — пример, слово, задание. */
function trn(o) {
  if (!o) return '';
  return (S.lang === 'kk' && o.kk) ? o.kk : (o.ru || o.kk || '');
}
/* Поле с казахским соседом: rule ↔ ruleKk, subtitle ↔ subtitleKk, why ↔ whyKk. */
function tx(o, key) {
  if (!o) return '';
  return (S.lang === 'kk' && o[key + 'Kk']) ? o[key + 'Kk'] : (o[key] || o[key + 'Kk'] || '');
}

/* Тема живёт на <html>: system снимает атрибут и отдаёт выбор системе. */
function applyTheme() {
  var el = document.documentElement;
  if (S.theme === 'light' || S.theme === 'dark') el.setAttribute('data-theme', S.theme);
  else el.removeAttribute('data-theme');
}
applyTheme();

/* ══════════════════════════════════════════════════════════════════════
   КУРС: доступ к данным
   ══════════════════════════════════════════════════════════════════ */

/* ══════════════════════════════════════════════════════════════════════
   КУРС: доступ к данным
   ══════════════════════════════════════════════════════════════════ */
function level(id) {
  return COURSE.levels.filter(function (l) { return l.id === (id || S.level); })[0] || COURSE.levels[0];
}
function lesson(id) {
  var out = null;
  COURSE.levels.forEach(function (l) {
    l.lessons.forEach(function (s) { if (s.id === id) out = s; });
  });
  return out;
}
function levelStats(lv) { return LX.stats(lv); }

/* ══════════════════════════════════════════════════════════════════════
   МЕЛОЧИ
   ══════════════════════════════════════════════════════════════════ */
var view = document.getElementById('view');
var tabsEl = document.getElementById('tabs');

function h(html) { return html; }
/* Кавычки тоже: часть значений подставляется в атрибуты (value у поля
   имени, title у плеера), и имя с кавычкой иначе ломает разметку. */
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
  });
}
function $(sel, root) { return (root || view).querySelector(sel); }
function $$(sel, root) { return Array.prototype.slice.call((root || view).querySelectorAll(sel)); }
/* ── Навигация ──
   Вперёд — новый адрес в истории (go). Назад — шаг по истории, если на этот
   экран пришли оттуда, иначе замена адреса (back): иначе системный «назад»
   на телефоне возвращает на экран, с которого только что ушли.
   Шторка снизу — запись в истории без смены адреса: «назад» закрывает её,
   а не уводит со страницы. Пока шторка закрывается шагом назад, переход
   ждёт конца этого шага (PENDING), чтобы не потеряться в истории. */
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
  if (v && !(history.state && history.state.sheet)) { if (v.onbye) v.onbye(); v.remove(); }
  if (BACKING) { BACKING = false; var f = PENDING; PENDING = null; if (f) f(); }
});

function toast(text) {
  var el = document.createElement('div'), old = document.querySelector('.toast');
  if (old) old.remove();
  el.className = 'toast'; el.textContent = text;
  document.body.appendChild(el);
  setTimeout(function () { el.remove(); }, 1700);
}

/* Озвучка встроенная в браузер: файлов нет, интернет не нужен.
   Голос выбирается в app/lessons.js по CFG.bcp; нет голоса — кнопка молчит. */
function shuffle(a) {
  a = a.slice();
  for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}

/* ── иконки: один набор, одна толщина линии, никаких эмодзи в интерфейсе ── */
var IC = {
  book:  '<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="3.4"/><path d="M8.6 3.6v16.8"/><path d="M12.4 8.8h4.6M12.4 12.4h4.6"/>',
  game:  '<rect x="2.2" y="6.4" width="19.6" height="11.2" rx="5.6"/><path d="M7.3 9.8v2.9M5.85 11.25h2.9"/><circle cx="15.9" cy="10.6" r="1.15"/><circle cx="18.3" cy="13.6" r="1.15"/>',
  gear:  '<path d="M3.5 7.5h17M3.5 16.5h17"/><circle cx="9" cy="7.5" r="2.3"/><circle cx="15.5" cy="16.5" r="2.3"/>',
  home:  '<path d="M3.6 10.4 12 3.6l8.4 6.8v9.2a1 1 0 0 1-1 1h-4.6v-6.2H9.2v6.2H4.6a1 1 0 0 1-1-1z"/>',
  left:  '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  right: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
  check: '<path d="M4.5 12.5 9.5 17.5 19.5 6.5"/>',
  task:  '<rect x="3.8" y="3.8" width="16.4" height="16.4" rx="4"/><path d="M8.3 12.1l2.6 2.6 4.9-5.3"/>',
  cards: '<rect x="6.4" y="3.4" width="14" height="14" rx="3.4"/><path d="M16.4 20.6H7.2a3.8 3.8 0 0 1-3.8-3.8V7.6"/>',
  play:  '<path d="M8 5.6v12.8L19 12z"/>',
  bell:  '<path d="M6.2 16.6V11a5.8 5.8 0 0 1 11.6 0v5.6l1.6 1.8H4.6z"/><path d="M10 20.6a2.2 2.2 0 0 0 4 0"/>',
  sound: '<path d="M4 9.5h3.4L12 5.6v12.8L7.4 14.5H4z"/><path d="M15.6 9.4a3.6 3.6 0 0 1 0 5.2"/><path d="M18.1 6.9a7 7 0 0 1 0 10.2"/>',
  close:   '<path d="M6 6l12 12M18 6 6 18"/>',
  profile: '<circle cx="12" cy="8.2" r="3.9"/><path d="M4.6 20.2a7.4 7.4 0 0 1 14.8 0"/>',
  edit:    '<path d="M4.4 19.6h3.6l9.7-9.7-3.6-3.6-9.7 9.7z"/><path d="M14.1 6.3 16.6 3.8l3.6 3.6-2.5 2.5"/>',
  cam:     '<path d="M3.6 8.6h3.2l1.4-2.2h7.6l1.4 2.2h3.2v9.8H3.6z"/><circle cx="12" cy="13.3" r="3.1"/>',
  globe:   '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.3 2.4 3.4 5.3 3.4 8.6s-1.1 6.2-3.4 8.6c-2.3-2.4-3.4-5.3-3.4-8.6S9.7 5.8 12 3.4z"/>',
  pen:     '<path d="M13.4 3.8H6.6a2.2 2.2 0 0 0-2.2 2.2v12a2.2 2.2 0 0 0 2.2 2.2h10.8a2.2 2.2 0 0 0 2.2-2.2v-7"/><path d="M9 15.2l.5-3 7.6-7.6 2.5 2.5-7.6 7.6z"/>',
  back:    '<path d="M8.5 5.5 4 10l4.5 4.5"/><path d="M4 10h10a6 6 0 0 1 0 12h-3" transform="translate(0 -2)"/>',
  clock:   '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.2V12l3.2 2"/>',
  list:    '<path d="M8.4 6.4h12M8.4 12h12M8.4 17.6h12M4 6.4h.01M4 12h.01M4 17.6h.01"/>',
  flag:    '<path d="M5.6 20.8V3.8"/><path d="M5.6 4.6h11.6l-2.6 4.2 2.6 4.2H5.6"/>',
  flame:   '<path d="M12 21.2c-3.9 0-6.6-2.7-6.6-6.3 0-2.9 1.8-4.9 3.4-6.6.3 1.6 1.1 2.7 2.2 3.3-.2-3.4 1.2-6.4 3.7-8.4.2 2.6 1.4 4.3 2.7 5.9 1 1.3 1.8 2.8 1.8 4.9 0 4-3 7.2-7.2 7.2z"/><path d="M12 21.2c-1.7 0-2.9-1.2-2.9-2.8 0-1.6 1.1-2.6 2.2-3.5.2 1 .8 1.6 1.5 1.9.2-1 .7-1.8 1.4-2.4.6 1 1 2 1 3.1 0 2.2-1.4 3.7-3.2 3.7z"/>',
  bolt:    '<path d="M13.2 2.8 5.4 13.4h5.8l-1.2 7.8 7.8-10.6H12z"/>',
  brush:   '<path d="M19.6 4.4c-1.4-1.4-6.8 3.7-9.4 6.9l2.5 2.5c3.2-2.6 8.3-8 6.9-9.4z"/><path d="M10.2 11.3c-1.8-.4-3.6.6-4 2.6-.3 1.6-.9 3.6-2.6 4.6 3.4 1.2 7.4.3 8.6-3.6"/>',
  chat:    '<path d="M4 6.2A2.2 2.2 0 0 1 6.2 4h11.6A2.2 2.2 0 0 1 20 6.2v8.2a2.2 2.2 0 0 1-2.2 2.2h-6.4L7 20v-3.4h-.8A2.2 2.2 0 0 1 4 14.4z"/><path d="M8.4 9h7.2M8.4 12.2h4.6"/>',
  moon:    '<circle cx="12" cy="12" r="8.6"/><path d="M12 3.4v17.2a8.6 8.6 0 0 0 0-17.2z" fill="currentColor" stroke="none"/>'
};
function icon(name, size) {
  return '<svg width="' + (size || 24) + '" height="' + (size || 24) + '" viewBox="0 0 24 24" fill="none" ' +
         'stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + IC[name] + '</svg>';
}

function head(title, back) {
  return '<div class="head">' +
    (back ? '<button class="iconbtn" data-back="' + back + '">' + icon('left', 22) + '</button>' : '') +
    '<h1>' + esc(title) + '</h1></div>';
}


/* Шторка снизу: выбор уровня, имя, пол, язык, тема — всё спрашивается
   одинаково, поэтому обёртка одна. */
function openSheet(html, wire) {
  var veil = document.createElement('div');
  veil.className = 'veil';
  veil.innerHTML = '<div class="sheet"><div class="grip"></div>' + html + '</div>';
  var prev = document.querySelector('.veil:not(.fveil)');
  if (prev) prev.remove(); else history.pushState({ sheet: 1 }, '');   /* шторка вместо шторки — та же запись */
  document.body.appendChild(veil);
  function close() {
    if (!veil.parentNode) return;
    if (veil.onbye) veil.onbye();
    veil.remove();
    if (history.state && history.state.sheet) { BACKING = true; history.back(); }
  }
  veil.close = close;
  veil.onclick = function (e) { if (e.target === veil) close(); };
  if (wire) wire(veil, close);
  return veil;
}

/* Список с галочкой: тема, язык, пол устроены одинаково. */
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


/* Подбор кода. Шесть цифр перебираются, поэтому после пяти промахов ввод
   замирает на минуту. Это защита от соседа с чужим телефоном, а не от
   скрипта: скрипт пойдёт мимо экрана, прямо в API. Настоящая защита —
   список разрешённых номеров на сервере, см. РАЗВЁРТЫВАНИЕ.md. */
var TRY_KEY = CFG.key + '.tries';
function tries() { try { return JSON.parse(localStorage.getItem(TRY_KEY)) || {}; } catch (e) { return {}; } }
function lockLeft(phone) {
  var t = tries()[phone];
  return t && t.until > Date.now() ? Math.ceil((t.until - Date.now()) / 1000) : 0;
}
function addTry(phone) {
  var all = tries(), t = all[phone] || { n: 0, until: 0 };
  t.n++;
  if (t.n >= 5) { t.until = Date.now() + 60000; t.n = 0; }
  all[phone] = t;
  try { localStorage.setItem(TRY_KEY, JSON.stringify(all)); } catch (e) {}
}
function clearTries(phone) {
  var all = tries(); delete all[phone];
  try { localStorage.setItem(TRY_KEY, JSON.stringify(all)); } catch (e) {}
}

/* ══════════════════════════════════════════════════════════════════════
   ЭКРАН: ВХОД
   ══════════════════════════════════════════════════════════════════ */
function scrLogin() {
  var phone = '';

  function askPhone() {
    paint(
      '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 0 40px">' +
        '<img src="assets/logo.png" alt="' + esc(CFG.brand) + '" style="height:38px;width:auto;margin-bottom:28px">' +
        '<h1 style="margin-bottom:8px">' + t('phone') + '</h1>' +
        '<p class="sub" style="margin-bottom:22px">' + t('phoneNote') + '</p>' +
        '<input class="field" id="ph" type="tel" inputmode="numeric" value="+7">' +
        '<div class="gap-lg"></div>' +
        '<button class="btn" id="go" disabled>' + t('next') + '</button>' +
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
    $('#go').onclick = function () { phone = ph.value; askCode(); };
  }

  function askCode() {
    paint(
      '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 0 40px">' +
        '<h1 style="margin-bottom:8px">' + t('smsTitle') + '</h1>' +
        '<p class="sub" style="margin-bottom:22px">' + t('smsTo') + esc(phoneShow(phone)) + '</p>' +
        '<input class="field" id="cd" type="tel" inputmode="numeric" maxlength="6" placeholder="000000">' +
        '<label class="agree"><input type="checkbox" id="ag">' +
          '<span>' + t('consentShort') + '. <b id="more">' + t('consentLink') + '</b></span></label>' +
        '<p class="note" id="err" style="color:var(--accent);min-height:20px;margin:2px 0 10px"></p>' +
        '<button class="btn" id="go" disabled>' + t('enter') + '</button>' +
        '<div class="gap-sm"></div>' +
        '<button class="btn ghost" id="bk">' + t('changePhone') + '</button>' +
        '<div class="gap-lg"></div>' +
        '<p class="note">' + t('smsHint') + '</p>' +
      '</div>', true);

    var cd = $('#cd'), ag = $('#ag');
    function ok() { $('#go').disabled = !(cd.value.length === 6 && ag.checked); }
    cd.oninput = function () { cd.value = cd.value.replace(/\D/g, ''); ok(); };
    ag.onchange = ok;

    $('#more').onclick = function (e) {
      e.preventDefault();
      openSheet('<h2 style="margin-bottom:14px">' + t('consentTitle') + '</h2>' +
        '<p class="sub" style="white-space:pre-line;margin-bottom:22px">' + esc(t('consentText')) + '</p>' +
        '<button class="btn" id="cl">' + t('got') + '</button>',
        function (veil, close) { veil.querySelector('#cl').onclick = close; });
    };

    $('#go').onclick = function () {
      var btn = $('#go'), err = $('#err');
      var left = lockLeft(phone);
      if (left) { err.textContent = t('tooMany'); return; }

      btn.disabled = true; btn.textContent = t('wait'); err.textContent = '';

      DB.enter(phone, cd.value).then(function () {
        /* Список допущенных пуст — пускают всех; появился первый номер —
           только своих. Проверяет база, браузер лишь показывает ответ. */
        return DB.amIAllowed().then(function (okay) {
          if (!okay) { DB.signOut(); throw new Error(t('notAllowed')); }
        });
      }).then(function () {
        clearTries(phone);
        S.phone = phoneDigits(phone) || phone;
        if (!S.consent) S.consent = new Date().toISOString();
        save();
        syncProfile();
        return DB.pull().then(mergeServer);
      }).then(function () {
        go('#/home');
      }).catch(function (e) {
        addTry(phone);
        btn.disabled = false; btn.textContent = t('enter');
        err.textContent = e.noAccess ? t('noAccess') : e.message;
      });
    };
    $('#bk').onclick = askPhone;
    setTimeout(function () { cd.focus(); }, 250);
  }

  askPhone();
}


/* ══════════════════════════════════════════════════════════════════════
   ЭКРАН: ГЛАВНАЯ — школа и курсы
   Первое, что видит ученик после входа. Сверху школа: обложка, логотип,
   переключатель языка. Ниже «мой курс» с прогрессом и остальные курсы
   карточками — уровень выбирается и меняется здесь, отдельного экрана
   выбора уровня больше нет.
   ══════════════════════════════════════════════════════════════════ */
function courseCard(l, mine) {
  var st = levelStats(l);
  return '<button class="ccard' + (mine ? ' mine' : '') + '" data-lv="' + l.id + '">' +
    '<span class="pic">' +
      '<img src="app/covers/' + l.id + '.jpg" alt="" loading="lazy">' +
      '<span class="code">' + l.code + '</span>' +
      '<b' + (tx(l, 'title').length > 12 ? ' class="long"' : '') + '>' + esc(tx(l, 'title')) + '</b>' +
      '<i>' + esc(tx(l, 'tagline')) + '</i>' +
    '</span>' +
    '<span class="foot">' +
      '<span class="grow"><b>' + esc(tx(l, 'title')) + '</b>' +
        '<span class="cap">' + (!l.lessons.length ? t('soon')
            : mine ? t('lessonsOf')(st.done, st.total)
            : t('nLessons')(l.lessons.length)) + '</span></span>' +
      (mine ? '<span class="pct num">' + st.pct + '%</span>'
            : '<span class="chev">' + icon('right', 20) + '</span>') +
    '</span>' +
    (mine ? '<span class="bar"><i style="width:' + st.pct + '%"></i></span>' : '') +
  '</button>';
}

function scrHome() {
  var mine = S.level ? level(S.level) : null;
  var rest = COURSE.levels.filter(function (l) { return !mine || l.id !== mine.id; });

  paint(
    '<div class="hero">' +
      /* обложка школы, а не курса: под ней сразу лежит карточка курса
         со своей картинкой, и две одинаковые читались бы как сбой */
      '<img src="app/covers/school.jpg" alt="">' +
      '<img class="brand" src="assets/logo-white.png" alt="' + esc(CFG.brand) + '">' +
      '<div class="lang">' +
        '<button data-l="kk"' + (S.lang === 'kk' ? ' class="on"' : '') + '>KZ</button>' +
        '<button data-l="ru"' + (S.lang === 'ru' ? ' class="on"' : '') + '>RU</button>' +
      '</div>' +
    '</div>' +

    '<div class="ava logo"><img src="assets/logo.png" alt=""></div>' +
    '<div class="who">' +
      '<h2>' + esc(CFG.brand) + '</h2>' +
      '<p>' + t('brandLine1') + '<br>' + t('brandLine2') + '</p>' +
    '</div>' +
    (S.level ? LX.strip() : '') +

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
      S.lang = v; save(); syncProfile(); route();
    };
  });

  $$('[data-lv]').forEach(function (b) {
    b.onclick = function () {
      var id = b.getAttribute('data-lv');
      if (id === S.level) return go('#/lessons');
      sheet(id);
    };
  });

  function sheet(id) {
    var l = level(id);
    openSheet(
      '<span class="chip accent">' + l.code + '</span>' +
      '<h1 style="margin:14px 0 10px">' + esc(tx(l, 'title')) + '</h1>' +
      '<p class="sub" style="margin-bottom:22px">' + esc(tx(l, 'about')) + '</p>' +
      '<button class="btn" id="pick">' + t('choose') + '</button>',
      function (veil, close) {
        veil.querySelector('#pick').onclick = function () {
          S.level = id; save(); syncProfile(); close(); go('#/lessons');
        };
      });
  }
}

/* ══════════════════════════════════════════════════════════════════════
   ЭКРАН: УРОКИ (главная вкладка)

/* ══════════════════════════════════════════════════════════════════════
   ЭКРАН: УРОКИ (главная вкладка)
   Обложка уровня и итог — как в 1English. Ниже плашка с серией и целью
   дня и дорожка уроков: нажали на кружок — снизу шаги урока.
   ══════════════════════════════════════════════════════════════════ */
function scrLessons() {
  var lv = level(), st = levelStats(lv), ttl = tx(lv, 'title');

  paint(
    '<button class="cover" data-nav="#/home">' +
      '<img src="app/covers/' + lv.id + '.jpg" alt="" loading="lazy">' +
      '<img class="brand" src="assets/logo-white.png" alt="' + esc(CFG.brand) + '">' +
      '<span class="code">' + lv.code + '</span>' +
      /* длинное название уровня не должно наезжать на предмет справа */
      '<h2' + (ttl.length > 12 ? ' style="font-size:clamp(20px,6.2vw,28px)"' : '') + '>' + esc(ttl) + '</h2>' +
      '<p>' + esc(tx(lv, 'tagline')) + '</p>' +
      '<span class="swap">' + icon('right', 18) + '</span>' +
    '</button>' +

    '<div class="summary">' +
      '<div class="row2">' +
        '<span class="big num">' + st.pct + '%</span>' +
        '<span class="eyebrow num">' + (st.total ? t('lessonsOf')(st.done, st.total) : t('soon')) + '</span>' +
      '</div>' +
      '<div class="bar"><i style="width:' + st.pct + '%"></i></div>' +
    '</div>' +

    LX.strip() +
    '<div class="zl">' + LX.path(lv) + '</div>');

  LX.wirePath(lv);
}



/* Аватар вместо фото. Фото никто не ставит, а пустой кружок с иконкой
   выглядит как недоделка, поэтому рисуем силуэт по полу. Волосы — цветом
   текста, лицо и плечи — тоном светлее (--skin), иначе на тёмной теме
   картинка сливается в пятно. */
function avatar(g, size) {
  var hair = '', front = '';
  if (g === 'm') {
    hair = '<ellipse cx="32" cy="25" rx="14.5" ry="14" fill="currentColor"/>';
  } else if (g === 'f') {
    hair  = '<ellipse cx="32" cy="28" rx="17.5" ry="18" fill="currentColor"/>';
    front = '<rect x="14.5" y="28" width="7" height="24" rx="3.5" fill="currentColor"/>' +
            '<rect x="42.5" y="28" width="7" height="24" rx="3.5" fill="currentColor"/>';
  }
  var cy = g === 'f' ? 31 : (g === 'm' ? 29 : 27);
  return '<svg viewBox="0 0 64 64" width="' + (size || 96) + '" height="' + (size || 96) + '" aria-hidden="true">' +
    hair +
    '<circle cx="32" cy="' + cy + '" r="12.5" fill="var(--skin)"/>' +
    '<path d="M10 60c0-11 10-17 22-17s22 6 22 17z" fill="var(--skin)"/>' +
    front +
  '</svg>';
}

/* ══════════════════════════════════════════════════════════════════════
   ЭКРАН: ПРОФИЛЬ
   Уровень отсюда убран: он меняется нажатием на обложку курса, там же,
   где ученик его и видит. Здесь только то, что относится к человеку и к
   виду приложения.
   ══════════════════════════════════════════════════════════════════ */
function scrProfile() {
  var THEMES = [
    { v:'system', name:t('themeSystem') },
    { v:'light',  name:t('themeLight') },
    { v:'dark',   name:t('themeDark') }
  ];
  var LANGS = [ { v:'ru', name:'Русский' }, { v:'kk', name:'Қазақша' } ];
  var GENDERS = [ { v:'m', name:t('male') }, { v:'f', name:t('female') } ];

  function nameOf(list, v, dflt) {
    var hit = list.filter(function (x) { return x.v === v; })[0];
    return hit ? hit.name : dflt;
  }
  function row(ic, label, value, id) {
    return '<button class="gr" id="' + id + '">' +
      '<span class="ic">' + icon(ic, 22) + '</span>' +
      '<span class="grow"><span class="lbl">' + esc(label) + '</span>' +
        '<span class="val">' + esc(value) + '</span></span>' +
      '<span class="chev">' + icon('right', 18) + '</span></button>';
  }

  paint(
    '<div class="head" style="justify-content:center"><h1 style="flex:0;font-size:22px">' + t('profile') + '</h1></div>' +

    '<div class="ava' + (S.gender ? ' set' : '') + '">' + avatar(S.gender, 96) + '</div>' +

    '<div class="who">' +
      '<h2 id="nm">' + esc(S.name || t('notSetN')) + '</h2>' +
      '<p>' + esc(phoneShow(S.phone)) + '</p>' +
    '</div>' +

    '<div class="zl"><div class="z-stats">' +
      '<div><span>' + icon('flame', 22) + '</span><b class="num">' + LX.streak() + '</b><i>' + esc(LX.x('days')) + '</i></div>' +
      '<div><span>' + icon('bolt', 22) + '</span><b class="num">' + (S.xp || 0) + '</b><i>' + esc(LX.x('xpAll')) + '</i></div>' +
      '<div><span>' + icon('check', 22) + '</span><b class="num">' + doneCount() + '</b><i>' + esc(t('lessonsDone')) + '</i></div>' +
    '</div></div>' +

    '<div class="group">' +
      row('edit', t('name'), S.name || t('notSetN'), 'rName') +
      row('profile', t('gender'), nameOf(GENDERS, S.gender, t('notSetM')), 'rGender') +
    '</div>' +

    '<div class="group">' + row('globe', t('langLabel'), nameOf(LANGS, S.lang, 'Русский'), 'rLang') + '</div>' +
    '<div class="group">' + row('moon', t('theme'), nameOf(THEMES, S.theme, t('themeSystem')), 'rTheme') + '</div>' +
    '<div class="group">' + row('sound', t('soundLabel'), S.sound === false ? t('soundOff') : t('soundOn'), 'rSound') + '</div>' +

    '<div class="group">' +
      '<button class="gr" id="rWipe">' +
        '<span class="ic" style="color:var(--accent)">' + icon('close', 22) + '</span>' +
        '<span class="grow"><span class="lbl">' + t('wipeCap') + '</span>' +
          '<span class="val" style="color:var(--accent)">' + t('wipe') + '</span></span>' +
      '</button>' +
    '</div>' +

    '<div class="gap-sm"></div>' +
    '<button class="btn danger" id="out">' + t('logout') + '</button>');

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
          var b = this; b.disabled = true; b.textContent = t('wait');
          DB.deleteMe().then(function () {
            close(); S = blank(); save(); applyTheme(); toast(t('wiped')); go('#/login');
          }).catch(function (e) {
            b.disabled = false; b.textContent = t('wipeGo'); toast(e.message);
          });
        };
      });
  };

  $('#rName').onclick = function () {
    openSheet(
      '<h2 style="margin-bottom:16px">' + t('name') + '</h2>' +
      '<input class="field" id="v" type="text" value="' + esc(S.name) + '" placeholder="' + esc(t('notSetN')) + '">' +
      '<div class="gap-lg"></div><button class="btn" id="ok">' + t('save') + '</button>',
      function (veil, close) {
        var inp = veil.querySelector('#v');
        setTimeout(function () { inp.focus(); }, 250);
        veil.querySelector('#ok').onclick = function () {
          S.name = inp.value.trim().slice(0, 40); save(); syncProfile(); close(); route();
        };
      });
  };

  $('#rGender').onclick = function () {
    pickSheet(t('gender'), GENDERS, S.gender, function (v) { S.gender = v; save(); syncProfile(); route(); });
  };
  $('#rLang').onclick = function () {
    pickSheet(t('langLabel'), LANGS, S.lang, function (v) { S.lang = v; save(); syncProfile(); route(); });
  };
  $('#rTheme').onclick = function () {
    pickSheet(t('theme'), THEMES, S.theme, function (v) {
      S.theme = v; save(); applyTheme(); syncProfile(); route();
    });
  };

  $('#rSound').onclick = function () { S.sound = !S.sound; save(); route(); };
  $('#out').onclick = function () { DB.signOut(); S = blank(); save(); applyTheme(); go('#/login'); };
}

function doneCount() {
  var n = 0;
  COURSE.levels.forEach(function (l) { l.lessons.forEach(function (s) { if (LX.full(s)) n++; }); });
  return n;
}

/* ══════════════════════════════════════════════════════════════════════
   РОУТЕР
   ══════════════════════════════════════════════════════════════════ */
function tabs() {
  return [
    { to: '#/home',     ic: 'home',    name: t('homeTab') },
    { to: '#/lessons',  ic: 'book',    name: t('lessonsTab') },
    { to: '#/settings', ic: 'profile', name: t('profileTab') }
  ];
}
function paint(html, plain) {
  view.className = 'view enter' + (plain ? ' plain' : '');
  view.innerHTML = html;
  view.scrollTop = 0;
  window.scrollTo(0, 0);
  $$('[data-nav]').forEach(function (b) {
    b.onclick = function () { go(b.getAttribute('data-nav')); };
  });
  $$('[data-back]').forEach(function (b) {
    b.onclick = function () { back(b.getAttribute('data-back')); };
  });
}

function drawTabs(active) {
  tabsEl.className = 'tabs' + (active ? '' : ' off') + (tabs().length > 4 ? ' five' : '');
  if (!active) return;
  tabsEl.innerHTML = tabs().map(function (x) {
    return '<button class="tab' + (x.to === active ? ' on' : '') + '" data-to="' + x.to + '">' +
      icon(x.ic, 23) + '<span>' + x.name + '</span></button>';
  }).join('');
  Array.prototype.forEach.call(tabsEl.children, function (b) {
    b.onclick = function () { go(b.getAttribute('data-to')); };
  });
}

/* Слои поверх экрана (шторка, карта слова) живут только на своём адресе:
   любой переход их закрывает, иначе слой висит над чужим экраном. */
function closeLayers() {
  Array.prototype.forEach.call(document.querySelectorAll('.veil'), function (el) { el.remove(); });
}

/* Уроки лежат отдельным файлом (app/lessons.js) и получают отсюда всё общее:
   состояние, отрисовку, шторки, сохранение. */
var LXA = {
  state: function () { return S; }, save: save, sync: syncProfile, syncStep: syncStep,
  esc: esc, icon: icon, $: $, $$: $$, go: go, back: back, paint: paint, openSheet: openSheet,
  toast: toast, shuffle: shuffle, level: level, lesson: lesson
};
var LX = window.LX_UI(LXA);

function route() {
  var parts = (location.hash || '').replace(/^#\/?/, '').split('/').filter(Boolean);
  var r = parts[0] || '';

  /* Два входных условия, и оба обязательные: сначала номер, потом курс.
     Курс выбирается на главной — туда и упирается вход без уровня. */
  closeLayers();
  if (!S.phone) { if (r !== 'login') return location.replace('#/login'); }
  else if (!S.level && r !== 'home') return location.replace('#/home');

  if (r === 'login')  { drawTabs(null); return scrLogin(); }
  if (r === 'home')   { drawTabs(S.level ? '#/home' : null); return scrHome(); }
  if (r === 'settings') { drawTabs('#/settings'); return scrProfile(); }
  if (r === 'lesson' && parts[1]) { drawTabs(null); return LX.screen(parts[1], parts[2]); }
  if (r === 'check' && parts[1])  { drawTabs(null); return LX.check(parts[1]); }
  if (r === 'review')             { drawTabs(null); return LX.review(); }
  if (r !== 'lessons') return location.replace('#/lessons');

  drawTabs('#/lessons');
  scrLessons();
}

/* Падение у ученика иначе никто не увидит: он просто закроет вкладку. */
window.addEventListener('error', function (e) {
  if (window.DB && DB.ready) DB.logError(e.message, (e.filename || '') + ':' + (e.lineno || 0));
});
window.addEventListener('unhandledrejection', function (e) {
  var r = e.reason;
  if (window.DB && DB.ready) DB.logError((r && r.message) || String(r), 'promise');
});

window.addEventListener('hashchange', route);

/* Сессия могла остаться с прошлого раза: поднимаем её до первой отрисовки,
   а свежие данные подтягиваем следом и перерисовываем экран. Шаг урока
   посреди прохождения не перерисовываем — иначе сбросится задание. */
if (window.DB && DB.init() && S.phone) {
  DB.pull().then(function (d) {
    if (!d) return;
    mergeServer(d);
    if (!/^#\/(lesson|check|review)/.test(location.hash)) route();
  });
}
route();

/* автопроверка экрана: открыть index.html?test=1 и посмотреть консоль.
   Данные курса проверяет node app/check.cjs — здесь только вёрстка. */
if (location.search.indexOf('test=1') >= 0) {
  console.assert(document.body.scrollWidth <= window.innerWidth + 1, 'экран едет вбок');
  console.log('OK: ' + COURSE.levels.reduce(function (n, l) { return n + l.lessons.length; }, 0) +
              ' уроков, экран ' + window.innerWidth + 'px');
}

})();
