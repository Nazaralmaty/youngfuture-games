(function () {
'use strict';

var DEMO = /[?&]demo=1/.test(location.search);
var KEY = DEMO ? '1math.demo' : '1math.v1';
var NEWS_ID = '2026-12-levels';
var SEC_PER_Q = 120;               // weekly test: two minutes per question, as on ENT

function blank() {
  return { phone: '', level: null, lang: 'kk', theme: 'system', sfx: true, name: '', best: 0, solved: 0,
           days: [], miss: [], news: {}, p: {}, w: {} };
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
function syncProfile() {
  DB.saveProfile({ name: S.name, level: S.level, lang: S.lang,
                   prefs: { theme: S.theme, sfx: S.sfx, best: S.best, solved: S.solved, news: S.news } });
}
function syncStep(lesson, step, right, total) { touchDay(); DB.saveStep(lesson, step, right, total); }

function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function touchDay() {
  var k = today();
  if (S.days[S.days.length - 1] !== k) { S.days.push(k); S.days = S.days.slice(-60); save(); }
}
function streak() {
  var n = 0, d = new Date();
  if (S.days.indexOf(today()) < 0) d.setDate(d.getDate() - 1);
  while (S.days.indexOf(d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate()) >= 0) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

if (DEMO) {
  if (!S.phone) {
    S.phone = '77011234567'; S.name = 'Айсұлтан'; S.level = 'alg'; S.solved = 46; S.days = [today()];
    S.p = { a1: { read: true, words: true, text: true, task: { right: 8, total: 10 } }, a2: { read: true, words: true, text: true, task: { right: 10, total: 10 } },
            a3: { read: true, words: true, text: true, task: { right: 7, total: 10 } }, a4: { read: true } };
    S.w = { a3: { status: 'returned', right: 6, total: 10, tries: 1, answers: [], comment: 'ФСУ-дағы таңбаларды қайталаңыз: (a − b)² = a² − 2ab + b². Сосын қайта тапсырыңыз.' } };
    S.miss = ['a1:6', 'a3:8']; save();
  }
  document.addEventListener('DOMContentLoaded', function () {
    document.body.insertAdjacentHTML('afterbegin', '<div class="demo-strip">' + t('demo') + '</div>');
  });
}

var LANG = {
  kk: {
    enter:'Кіру', phone:'Телефон нөмірі', phoneNote:'Нөмір — сіздің кіруіңіз. Код керек емес.',
    loginHead:'ҰБТ математикасы. Жүйелі түрде.', loginSub:'Слайд-сабақ, формула, ҰБТ форматындағы есеп, апта сайын тест.',
    brandLine1:'ҰБТ математикасы', brandLine2:'2 деңгей · 24 сабақ · апталық тест',
    hi:function (n) { return n ? 'Сәлем, ' + n + '!' : 'Сәлем!'; },
    streak:function (n) { return n + ' күн қатарынан'; }, solvedN:function (n) { return n + ' есеп шешілді'; },
    nextUp:'Келесі қадам', allDone:'Деңгей толық өтілді', allDoneCap:'Апталық тесттер мен блицті қайталаңыз.',
    myCourse:'Менің деңгейім', otherCourses:'Басқа деңгейлер', allCourses:'Деңгейлер',
    pickCourse:'Деңгей таңдаңыз — оқу содан басталады.', choose:'Таңдау', soon:'Жақында',
    nLessons:function (n) { return n + ' сабақ'; },
    lessonsOf:function (a, b) { return a + ' / ' + b + ' сабақ'; },
    lessonN:function (n) { return n + '-сабақ'; },
    theory:'Теория', practice:'Жаттығу',
    videoLesson:'Бейнесабақ', videoCap:'3D бейне',
    slides:'Слайд-сабақ', slidesCap:function (n) { return n + ' слайд'; },
    formulas:'Формулалар', nFormulas:function (n) { return n + ' формула'; },
    examples:'Өмірдегі мысалдар', readCap:function (n) { return 'Мәтін, ' + n + ' формула'; },
    tasks:'Есептер', nTasks:function (n) { return n + ' есеп, ҰБТ форматы'; },
    endless:'Шексіз жаттығу', endlessCap:'Сандары әр жолы жаңа', roundN:function (n) { return n + '-раунд'; },
    resultOf:function (a, b) { return 'Нәтиже: ' + a + ' / ' + b; },
    got:'Түсінікті', next:'Әрі қарай', more:'Келесі', total:'Қорытынды', right:'Дұрыс.', wrong:'Қате.',
    stepShow:'Келесі жол', solution:'Шешуі',
    noMistakes:'Қатесіз. Тақырып меңгерілді.', canRetry:'Қатені слайдтан қайта қарап, қайта шешіңіз.',
    toLessons:'Сабақтарға', again:'Қайта шешу', drag:'Денені саусақпен айналдырыңыз',
    tapWord:'Белгіленген сөзді басыңыз', wordsOpen:function (a, b) { return a + ' / ' + b + ' формула'; },
    flipHint:'Аудару үшін басыңыз', readDone:'Оқыдым',
    showFormula:'Формуланы көру', know:'Білемін', oneMore:'Тағы бір рет', formulasDone:'формула өтілді',
    plus10:'Тағы 10 есеп',
    miss:'Қатемен жұмыс', missCap:function (n) { return n + ' есеп қайта шешуді күтеді'; },
    missEmpty:'Қате қалмады', missDone:'Қате жойылды',
    homeTab:'Басты бет', lessonsTab:'Сабақтар', ctrlTab:'Бақылау', gamesTab:'Ойындар', profileTab:'Профиль',
    ctrl:'Бақылау', ctrlNote:'Әр үш сабақтан кейін — апталық қорытынды тест. Уақыт шектеулі, жауаптар соңында көрінеді. Нәтижені куратор қарайды.',
    point:'Апталық қорытынды тест', final:'Деңгейдің қорытынды тесті',
    pointLessons:function (a, b) { return a + '–' + b + '-сабақ'; },
    qMin:function (q, m) { return q + ' сұрақ · ' + m + ' минут'; },
    locked:function (a, b) { return 'Алдымен ' + a + '–' + b + '-сабақтың есептерін шешіңіз'; },
    st_none:'Тапсырылмаған', st_submitted:'Кураторда', st_returned:'Қайта тапсыру', st_accepted:'Қабылданды',
    startTest:'Тестті бастау', testRules:'Әр сұраққа бір жауап. Жауапты өзгертуге болады, «Аяқтау» басылғанша. Уақыт біткенде тест өзі жабылады.',
    finish:'Аяқтау', sureFinish:'Тестті аяқтау керек пе?', unanswered:function (n) { return 'Жауапсыз: ' + n; },
    cancel:'Болдырмау', sent:'Нәтиже кураторға жіберілді', sentOff:'Желі жоқ: нәтиже телефонда, желі қосылғанда кетеді',
    yourAns:'Сіздің жауабыңыз', rightAns:'Дұрыс жауап', noAns:'жауап жоқ', review:'Жауаптарды қарау',
    curatorSays:'Куратор пікірі', waiting:'Куратор әлі қарамады. Пікір осында шығады.', retake:'Қайта тапсыру',
    timeLeft:'Қалған уақыт', timeUp:'Уақыт бітті',
    gamesNote:'Сабақта өткенді ойында бекітіңіз.', gShape:'Пішін шебері', gShapeNote:'3D конструктор: денені өзіңіз құрастырыңыз',
    gBlitz:'ҰБТ блиц', gBlitzNote:'60 секунд: өткен тақырыптардан мүмкіндігінше көп есеп',
    best:'Рекорд', play:'Ойнау', newBest:'Жаңа рекорд!', time:'Уақыт бітті', combo:'комбо',
    newsTitle:'Не жаңалық', newsLv:'Екі деңгей, 24 сабақ', newsLvCap:'Алгебра мен геометрия: слайд-сабақ, формула карточкалары, 10 есеп және шексіз жаттығу.',
    newsCtrl:'«Бақылау» бөлімі', newsCtrlCap:'Әр үш сабақтан кейін уақытпен апталық тест. Нәтижені куратор қарайды.',
    newsMiss:'Қатемен жұмыс', newsMissCap:'Қате шешілген есептер жиналып, қайта шешуге шығады.',
    newsGo:'Түсінікті',
    profile:'Профиль', name:'Аты', notSet:'Көрсетілмеген', langLabel:'Интерфейс тілі',
    sfxL:'Дыбыс эффектілері', sfxCap:'Дұрыс пен қате жауапқа дыбыс',
    theme:'Безендіру тақырыбы', themeSystem:'Жүйелік', themeLight:'Ашық', themeDark:'Қараңғы', save:'Сақтау',
    wipe:'Деректерімді өшіру', wipeCap:'Профиль және прогресс',
    wipeText:'Нөмір, аты, өткен сабақтар мен тесттер жойылады. Қайтару мүмкін болмайды.',
    wipeGo:'Өшіру', wiped:'Деректер өшірілді',
    statStreak:'күн қатарынан', statSolved:'есеп шешілді', statTests:'тест тапсырылды',
    demo:'Демо: деректер ойдан алынған'
  },
  ru: {
    enter:'Войти', phone:'Номер телефона', phoneNote:'Номер — ваш вход. Код не нужен.',
    loginHead:'Математика ЕНТ. По системе.', loginSub:'Слайд-уроки, формулы, задачи в формате ЕНТ, тест каждую неделю.',
    brandLine1:'Математика ЕНТ', brandLine2:'2 уровня · 24 урока · тест недели',
    hi:function (n) { return n ? 'Привет, ' + n + '!' : 'Привет!'; },
    streak:function (n) { return n + ' дн. подряд'; }, solvedN:function (n) { return n + ' задач решено'; },
    nextUp:'Следующий шаг', allDone:'Уровень пройден целиком', allDoneCap:'Повторите тесты недели и блиц.',
    myCourse:'Мой уровень', otherCourses:'Другие уровни', allCourses:'Уровни',
    pickCourse:'Выберите уровень — с него начнётся обучение.', choose:'Выбрать', soon:'Скоро',
    nLessons:function (n) { return n + ' уроков'; },
    lessonsOf:function (a, b) { return a + ' из ' + b + ' уроков'; },
    lessonN:function (n) { return 'Урок ' + n; },
    theory:'Теория', practice:'Практика',
    videoLesson:'Видеоурок', videoCap:'3D-видео',
    slides:'Слайд-урок', slidesCap:function (n) { return n + ' слайдов'; },
    formulas:'Формулы', nFormulas:function (n) { return n + ' формул'; },
    examples:'Примеры из жизни', readCap:function (n) { return 'Текст, ' + n + ' формулы'; },
    tasks:'Задачи', nTasks:function (n) { return n + ' задач в формате ЕНТ'; },
    endless:'Бесконечная тренировка', endlessCap:'Каждый раз новые числа', roundN:function (n) { return 'Раунд ' + n; },
    resultOf:function (a, b) { return 'Результат ' + a + ' из ' + b; },
    got:'Понятно', next:'Дальше', more:'Дальше', total:'Итог', right:'Верно.', wrong:'Неверно.',
    stepShow:'Следующая строка', solution:'Решение',
    noMistakes:'Без ошибок. Тема освоена.', canRetry:'Пересмотрите слайды и решите ещё раз.',
    toLessons:'К урокам', again:'Решить заново', drag:'Фигуру можно вращать пальцем',
    tapWord:'Нажмите на выделенное слово', wordsOpen:function (a, b) { return a + ' из ' + b + ' формул'; },
    flipHint:'Нажмите, чтобы перевернуть', readDone:'Прочитал',
    showFormula:'Показать формулу', know:'Знаю', oneMore:'Ещё раз', formulasDone:'формул пройдено',
    plus10:'Ещё 10 задач',
    miss:'Работа над ошибками', missCap:function (n) { return n + ' задач ждут повторного решения'; },
    missEmpty:'Ошибок не осталось', missDone:'Ошибка исправлена',
    homeTab:'Главная', lessonsTab:'Уроки', ctrlTab:'Контроль', gamesTab:'Игры', profileTab:'Профиль',
    ctrl:'Контроль', ctrlNote:'После каждых трёх уроков — итоговый тест недели. Время ограничено, ответы видны в конце. Результат смотрит куратор.',
    point:'Итоговый тест недели', final:'Итоговый тест уровня',
    pointLessons:function (a, b) { return 'Уроки ' + a + '–' + b; },
    qMin:function (q, m) { return q + ' вопросов · ' + m + ' минут'; },
    locked:function (a, b) { return 'Сначала решите задачи уроков ' + a + '–' + b; },
    st_none:'Не сдан', st_submitted:'У куратора', st_returned:'Пересдать', st_accepted:'Принят',
    startTest:'Начать тест', testRules:'На каждый вопрос один ответ. Ответ можно менять, пока не нажата «Завершить». Когда время выйдет, тест закроется сам.',
    finish:'Завершить', sureFinish:'Завершить тест?', unanswered:function (n) { return 'Без ответа: ' + n; },
    cancel:'Отмена', sent:'Результат отправлен куратору', sentOff:'Нет сети: результат на телефоне, уйдёт, когда появится сеть',
    yourAns:'Ваш ответ', rightAns:'Верный ответ', noAns:'нет ответа', review:'Разбор ответов',
    curatorSays:'Комментарий куратора', waiting:'Куратор ещё не смотрел. Комментарий появится здесь.', retake:'Пересдать',
    timeLeft:'Осталось', timeUp:'Время вышло',
    gamesNote:'Закрепите пройденное в игре.', gShape:'Пішін шебері', gShapeNote:'3D-конструктор: соберите фигуру сами',
    gBlitz:'Блиц ЕНТ', gBlitzNote:'60 секунд: как можно больше задач по пройденным темам',
    best:'Рекорд', play:'Играть', newBest:'Новый рекорд!', time:'Время вышло', combo:'комбо',
    newsTitle:'Что нового', newsLv:'Два уровня, 24 урока', newsLvCap:'Алгебра и геометрия: слайд-уроки, карточки формул, 10 задач и бесконечная тренировка.',
    newsCtrl:'Раздел «Контроль»', newsCtrlCap:'После каждых трёх уроков — тест недели на время. Результат смотрит куратор.',
    newsMiss:'Работа над ошибками', newsMissCap:'Задачи, решённые с ошибкой, собираются и выходят на повтор.',
    newsGo:'Понятно',
    profile:'Профиль', name:'Имя', notSet:'Не указано', langLabel:'Язык интерфейса',
    sfxL:'Звуковые эффекты', sfxCap:'Звук на верный и неверный ответ',
    theme:'Тема оформления', themeSystem:'Системная', themeLight:'Светлая', themeDark:'Тёмная', save:'Сохранить',
    wipe:'Удалить мои данные', wipeCap:'Профиль и прогресс',
    wipeText:'Пропадут номер, имя, пройденные уроки и тесты. Вернуть это будет нельзя.',
    wipeGo:'Удалить', wiped:'Данные удалены',
    statStreak:'дней подряд', statSolved:'задач решено', statTests:'тестов сдано',
    demo:'Демо: данные выдуманные'
  }
};
function t(k) { return (LANG[S.lang] || LANG.kk)[k]; }
function trn(o) { return o == null ? '' : typeof o === 'string' ? o : (o[S.lang] || o.kk || ''); }

function applyTheme() {
  var el = document.documentElement;
  if (S.theme === 'light' || S.theme === 'dark') el.setAttribute('data-theme', S.theme);
  else el.removeAttribute('data-theme');
  el.lang = S.lang;
}
applyTheme();

/* ── course helpers ───────────────────────────────────────────────────── */
function level(id) { return MODULES.filter(function (l) { return l.id === (id || S.level); })[0] || MODULES[0]; }
function lesson(id) {
  var out = null;
  MODULES.forEach(function (l) { l.lessons.forEach(function (s) { if (s.id === id) out = s; }); });
  return out;
}
function levelOf(id) { return MODULES.filter(function (l) { return l.lessons.some(function (s) { return s.id === id; }); })[0]; }
function stepsOf(s) {
  var out = [];
  if (s.video) out.push('video');
  if (s.slides) out.push('read');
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
// Weekly tests of a level: [{id, from, to, final}] — id = the lesson the test stands after.
function points(lv) {
  var out = [], from = 1, C = window.CTRL || {};
  lv.lessons.forEach(function (s, k) {
    if (!C[s.id]) return;
    out.push({ id: s.id, from: from, to: k + 1, final: k === lv.lessons.length - 1, lv: lv });
    from = k + 2;
  });
  return out;
}
function pointOpen(pt) {
  if (DEMO) return true;
  return pt.lv.lessons.slice(pt.from - 1, pt.to).every(function (s) { return !s.tasks || (S.p[s.id] || {}).task; });
}
function opts(q) { return Array.isArray(q.o) ? q.o : trn(q.o); }
// Five short answers fit in a row; anything longer than a number goes in a column.
function wide(o) { return o.some(function (x) { return String(x).length > 6; }); }
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
function R(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function genTask(s) { var g = s.gen[Math.floor(Math.random() * s.gen.length)]; try { return g(R); } catch (e) { return null; } }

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
  setTimeout(function () { el.remove(); }, 2200);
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
    ok:   function () { tone(880, 0, 0.14, 'triangle', 0.2); tone(1318.5, 0.08, 0.26, 'triangle', 0.2); },
    no:   function () { tone(220, 0, 0.2, 'square', 0.05, 170); tone(165, 0.12, 0.28, 'square', 0.05, 120); },
    tick: function () { tone(1200, 0, 0.05, 'sine', 0.08); },
    flip: function () { tone(520, 0, 0.08, 'sine', 0.12, 980); },
    win:  function () {
      [523.3, 659.3, 784, 1046.5].forEach(function (f, i) { tone(f, i * 0.08, 0.3, 'triangle', 0.15); });
      tone(1568, 0.34, 0.5, 'sine', 0.08);
    }
  })[name]();
}

function burst() {
  sfx('win');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var box = document.createElement('div'), C = ['#6D4BFF', '#FF5C2F', '#21D4FD', '#9BE870', '#FFCE4A'];
  box.className = 'confetti';
  for (var i = 0; i < 40; i++) {
    var p = document.createElement('i');
    p.style.left = Math.random() * 100 + '%';
    p.style.background = C[i % C.length];
    p.style.animationDelay = (Math.random() * 0.4) + 's';
    p.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
    p.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(function () { box.remove(); }, 2400);
}

var IC = {
  book:  '<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="3.4"/><path d="M8.6 3.6v16.8"/><path d="M12.4 8.8h4.6M12.4 12.4h4.6"/>',
  game:  '<rect x="2.2" y="6.4" width="19.6" height="11.2" rx="5.6"/><path d="M7.3 9.8v2.9M5.85 11.25h2.9"/><circle cx="15.9" cy="10.6" r="1.15"/><circle cx="18.3" cy="13.6" r="1.15"/>',
  home:  '<path d="M3.6 10.4 12 3.6l8.4 6.8v9.2a1 1 0 0 1-1 1h-4.6v-6.2H9.2v6.2H4.6a1 1 0 0 1-1-1z"/>',
  left:  '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  right: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
  check: '<path d="M4.5 12.5 9.5 17.5 19.5 6.5"/>',
  cards: '<rect x="6.4" y="3.4" width="14" height="14" rx="3.4"/><path d="M16.4 20.6H7.2a3.8 3.8 0 0 1-3.8-3.8V7.6"/>',
  slides:'<rect x="3" y="4.4" width="18" height="12.4" rx="2.6"/><path d="M8.6 20.4h6.8M12 16.8v3.6"/><path d="M7.4 12.4l2.8-3 2.4 2.2 3.8-4"/>',
  play:  '<path d="M8 5.6v12.8L19 12z"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  lock:  '<rect x="5" y="10.6" width="14" height="10" rx="2.6"/><path d="M8.4 10.6V7.8a3.6 3.6 0 0 1 7.2 0v2.8"/>',
  profile: '<circle cx="12" cy="8.2" r="3.9"/><path d="M4.6 20.2a7.4 7.4 0 0 1 14.8 0"/>',
  edit:  '<path d="M4.4 19.6h3.6l9.7-9.7-3.6-3.6-9.7 9.7z"/><path d="M14.1 6.3 16.6 3.8l3.6 3.6-2.5 2.5"/>',
  globe: '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.3 2.4 3.4 5.3 3.4 8.6s-1.1 6.2-3.4 8.6c-2.3-2.4-3.4-5.3-3.4-8.6S9.7 5.8 12 3.4z"/>',
  cube:  '<path d="M12 3.2 20 7.6v8.8L12 20.8 4 16.4V7.6z"/><path d="M4 7.6l8 4.4 8-4.4M12 12v8.8"/>',
  moon:  '<circle cx="12" cy="12" r="8.6"/><path d="M12 3.4v17.2a8.6 8.6 0 0 0 0-17.2z" fill="currentColor" stroke="none"/>',
  shield:'<path d="M12 3.2 19.4 6v5.6c0 4.6-3.1 8.2-7.4 9.4-4.3-1.2-7.4-4.8-7.4-9.4V6z"/><path d="M8.6 12.2l2.4 2.4 4.4-4.6"/>',
  bolt:  '<path d="M13.2 2.8 5.4 13.4h6l-1 7.8 7.8-10.6h-6z"/>',
  flame: '<path d="M12 21c-3.9 0-6.6-2.7-6.6-6.3 0-3.4 2.4-5.4 3.6-8.1.6 1.6 1.6 2.6 2.6 3.2.2-2.6 1.4-5 3.4-6.6.2 3 2.2 4.8 3.4 6.8.9 1.4 1.2 2.9 1.2 4.6C19.6 18.3 16.4 21 12 21z"/>',
  loop:  '<path d="M4.4 12a7.6 7.6 0 0 1 13-5.4L20 9.2"/><path d="M20 4v5.2h-5.2"/><path d="M19.6 12a7.6 7.6 0 0 1-13 5.4L4 14.8"/><path d="M4 20v-5.2h5.2"/>',
  fix:   '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.6v5M12 16.2v.2"/>',
  sound: '<path d="M4 9.4h3.4L12 5.4v13.2l-4.6-4H4z"/><path d="M15.6 8.6a5 5 0 0 1 0 6.8"/>',
  clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7v5.2l3.4 2"/>'
};
function icon(name, size) {
  return '<svg width="' + (size || 24) + '" height="' + (size || 24) + '" viewBox="0 0 24 24" fill="none" ' +
         'stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + IC[name] + '</svg>';
}
function logo(big) { return '<span class="logo' + (big ? ' big' : '') + '"><b>1</b>math</span>'; }

function head(title, back, extra) {
  return '<div class="head">' +
    (back ? '<button class="iconbtn" data-back="' + back + '" aria-label="‹">' + icon('left', 22) + '</button>' : '') +
    '<h1>' + esc(title) + '</h1>' + (extra || '') + '</div>';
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

/* ── server copy ──────────────────────────────────────────────────────── */
// The screen draws from localStorage; the server copy only adds what this phone has not seen yet.
function mergeServer(d) {
  if (!d) return false;
  var changed = false, p = d.profile || {};
  if (!S.name && p.name) { S.name = p.name; changed = true; }
  if (!S.level && p.level) { S.level = p.level; changed = true; }
  var pr = p.prefs || {};
  if ((pr.best || 0) > S.best) { S.best = pr.best; changed = true; }
  if ((pr.solved || 0) > S.solved) { S.solved = pr.solved; changed = true; }
  if (pr.news) Object.keys(pr.news).forEach(function (k) { if (!S.news[k]) { S.news[k] = true; changed = true; } });
  (d.progress || []).forEach(function (r) {
    var x = prog(r.lesson);
    if (r.step === 'task') {
      if (!x.task || (r.right || 0) > x.task.right) { x.task = { right: r.right || 0, total: r.total || 0 }; changed = true; }
    } else if (!x[r.step]) { x[r.step] = true; changed = true; }
  });
  (d.works || []).forEach(function (w) {
    var l = S.w[w.point] || {};
    if (l.status !== w.status || l.comment !== w.comment) changed = true;
    S.w[w.point] = { status: w.status, right: w.right, total: w.total, tries: w.tries, comment: w.comment,
                     answers: w.answers || l.answers || [] };
  });
  if (changed) save();
  return changed;
}

/* ── screens ──────────────────────────────────────────────────────────── */
function scrLogin() {
  paint(
    '<div class="login">' +
      '<div class="login-art" aria-hidden="true"><span>x²</span><span>√</span><span>π</span><span>Σ</span><span>△</span><span>∫</span></div>' +
      '<div style="margin-bottom:18px">' + logo(true) + '</div>' +
      '<h1 style="margin-bottom:8px">' + t('loginHead') + '</h1>' +
      '<p class="sub" style="margin-bottom:26px">' + t('loginSub') + '</p>' +
      '<label class="eyebrow" for="ph" style="display:block;margin:0 0 8px 4px">' + t('phone') + '</label>' +
      '<input class="field" id="ph" type="tel" inputmode="numeric" autocomplete="tel" value="+7">' +
      '<p class="sub" style="margin:10px 4px 0;font-size:13.5px">' + t('phoneNote') + '</p>' +
      '<div class="gap-lg"></div>' +
      '<button class="btn" id="go" disabled>' + t('enter') + '</button>' +
      '<div class="lang login-lang">' +
        '<button data-l="kk"' + (S.lang === 'kk' ? ' class="on"' : '') + '>Қазақша</button>' +
        '<button data-l="ru"' + (S.lang === 'ru' ? ' class="on"' : '') + '>Русский</button>' +
      '</div>' +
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
  wireLang();
  $('#go').onclick = function () {
    var b = $('#go'); b.disabled = true;
    S.phone = phoneDigits(ph.value); save();
    DB.enter(S.phone).then(function (d) { mergeServer(d); syncProfile(); go('#/home'); });
  };
}

function wireLang() {
  $$('[data-l]').forEach(function (b) {
    b.onclick = function () {
      var v = b.getAttribute('data-l');
      if (v === S.lang) return;
      S.lang = v; save(); applyTheme(); if (S.phone) syncProfile(); route();
    };
  });
}

function courseCard(l, mine) {
  var st = levelStats(l);
  return '<button class="ccard' + (mine ? ' mine' : '') + (l.open ? '' : ' shut') + '" data-lv="' + l.id + '" style="--c:' + l.color + '">' +
    '<span class="pic">' +
      '<span class="glyph">' + l.glyph + '</span>' +
      '<span class="code">' + (l.open ? t('nLessons')(l.lessons.length) : t('soon')) + '</span>' +
      '<b>' + esc(trn(l.title)) + '</b>' +
      '<i>' + esc(trn(l.tagline)) + '</i>' +
    '</span>' +
    '<span class="foot">' +
      '<span class="grow"><span class="cap">' + (mine && st.total ? t('lessonsOf')(st.done, st.total) : t('nLessons')(l.lessons.length)) + '</span></span>' +
      (mine ? '<span class="pct num">' + st.pct + '%</span>' : '<span class="chev">' + icon('right', 20) + '</span>') +
    '</span>' +
    (mine ? '<span class="bar"><i style="width:' + st.pct + '%"></i></span>' : '') +
  '</button>';
}

// First unfinished step of the chosen level — the one-tap «continue».
function nextStep() {
  var lv = level(), out = null;
  lv.lessons.some(function (s) {
    var p = S.p[s.id] || {};
    var k = stepsOf(s).filter(function (x) { return !p[x]; })[0];
    if (k) out = { s: s, k: k };
    return !!out;
  });
  return out;
}
var STEP_NAME = { video: 'videoLesson', read: 'slides', words: 'formulas', text: 'examples', task: 'tasks' };

function scrHome() {
  var mine = S.level ? level(S.level) : null;
  var rest = MODULES.filter(function (l) { return !mine || l.id !== mine.id; });
  var nx = mine && nextStep(), sk = streak();

  paint(
    '<div class="hero">' +
      '<div class="hero-art" aria-hidden="true"><span>a²+b²=c²</span><span>x₁,₂</span><span>log₂8=3</span><span>V=⅓Sh</span><span>sin²α+cos²α=1</span></div>' +
      '<div class="lang">' +
        '<button data-l="kk"' + (S.lang === 'kk' ? ' class="on"' : '') + '>KZ</button>' +
        '<button data-l="ru"' + (S.lang === 'ru' ? ' class="on"' : '') + '>RU</button>' +
      '</div>' +
      '<div class="hero-in">' + logo() +
        '<h1>' + esc(t('hi')(S.name)) + '</h1>' +
        '<p>' + t('brandLine1') + ' · ' + t('brandLine2') + '</p>' +
        (mine ? '<div class="hstats"><span>' + icon('flame', 18) + '<b class="num">' + sk + '</b> ' + esc(t('statStreak')) + '</span>' +
                '<span>' + icon('check', 18) + '<b class="num">' + S.solved + '</b> ' + esc(t('statSolved')) + '</span></div>' : '') +
      '</div>' +
    '</div>' +
    (nx ? '<button class="next" data-nav="#/lesson/' + nx.s.id + '/' + nx.k + '">' +
            '<span class="eyebrow">' + t('nextUp') + '</span>' +
            '<b>' + esc(t('lessonN')(nx.s.n) + ' · ' + t(STEP_NAME[nx.k])) + '</b>' +
            '<span class="cap">' + esc(trn(nx.s.title)) + '</span>' +
            '<span class="go">' + icon('play', 22) + '</span></button>'
        : mine ? '<div class="next done"><b>' + t('allDone') + '</b><span class="cap">' + t('allDoneCap') + '</span></div>' : '') +
    (mine
      ? '<h2 class="sect">' + t('myCourse') + '</h2>' + courseCard(mine, true) +
        (rest.length ? '<h2 class="sect">' + t('otherCourses') + '</h2>' : '')
      : '<h2 class="sect">' + t('allCourses') + '</h2>' +
        '<p class="sub" style="margin:-6px 0 14px">' + t('pickCourse') + '</p>') +
    rest.map(function (l) { return courseCard(l, false); }).join(''));

  wireLang();
  $$('[data-lv]').forEach(function (b) {
    b.onclick = function () {
      var id = b.getAttribute('data-lv');
      if (id === S.level) return go('#/lessons');
      var l = level(id);
      openSheet(
        '<span class="chip accent">' + t('nLessons')(l.lessons.length) + '</span>' +
        '<h1 style="margin:14px 0 10px">' + esc(trn(l.title)) + '</h1>' +
        '<p class="sub" style="margin-bottom:22px">' + esc(trn(l.about || l.tagline)) + '</p>' +
        '<button class="btn" id="pick">' + t('choose') + '</button>',
        function (veil, close) {
          veil.querySelector('#pick').onclick = function () {
            S.level = id; save(); syncProfile(); close(); go('#/lessons');
          };
        });
    };
  });
}

function missList() {
  return S.miss.map(function (k) {
    var p = k.split(':'), s = lesson(p[0]);
    return s && s.tasks && s.tasks[+p[1]] ? { key: k, s: s, q: s.tasks[+p[1]] } : null;
  }).filter(Boolean);
}

function pointRow(pt) {
  var w = S.w[pt.id], st = w ? w.status : 'none', open = pointOpen(pt);
  var n = (CTRL[pt.id].test || []).length;
  return '<button class="prow' + (open ? '' : ' shut') + '" data-nav="#/control/' + pt.id + '">' +
    '<span class="pmark st-' + st + '">' + icon(open ? 'shield' : 'lock', 22) + '</span>' +
    '<span class="grow"><b>' + esc(pt.final ? t('final') : t('point')) + '</b>' +
      '<span class="cap">' + esc(t('pointLessons')(pt.from, pt.to) + ' · ' + t('qMin')(n, Math.round(n * SEC_PER_Q / 60))) + '</span>' +
      '<span class="chip st-' + st + '">' + (w && w.total ? w.right + '/' + w.total + ' · ' : '') + t('st_' + st) + '</span>' + '</span>' +
    '<span class="chev">' + icon('right', 18) + '</span>' +
  '</button>';
}

function scrLessons() {
  var lv = level(), st = levelStats(lv), miss = missList(), pts = points(lv);

  paint(
    '<button class="cover" data-nav="#/home" style="--c:' + lv.color + '">' +
      '<span class="glyph">' + lv.glyph + '</span>' +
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
    (miss.length ? '<button class="row missrow" data-nav="#/miss">' +
        '<span class="mark hot">' + icon('fix', 24) + '</span>' +
        '<span class="grow"><b>' + t('miss') + '</b><span class="cap">' + t('missCap')(miss.length) + '</span></span>' +
        '<span class="chev">' + icon('right', 20) + '</span></button>' : '') +
    lv.lessons.map(function (s) {
      var av = stepsOf(s), n = stepsDone(s), full = av.length && n === av.length;
      var pt = pts.filter(function (x) { return x.id === s.id; })[0];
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
      '</div>' + (pt ? pointRow(pt) : '');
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
    row('read', 'slides', t('slides'), t('slidesCap')(s.slides.length), !!p.read) +
    sect(t('practice')) +
    row('words', 'cards', t('formulas'), t('nFormulas')(s.cards.length), !!p.words) +
    row('text', 'book', t('examples'), t('readCap')(textKeys(s).length), !!p.text) +
    row('task', 'cube', t('tasks'), p.task ? t('resultOf')(p.task.right, p.task.total) : t('nTasks')(s.tasks.length), !!p.task) +
    (s.gen && s.gen.length ? row('gen', 'loop', t('endless'), t('endlessCap'), false) : '');
}

function scrVideo(id) {
  var s = lesson(id); if (!s || !s.video) return go('#/lessons');
  paint(
    head(t('videoLesson'), '#/lessons') +
    '<div class="frame tall"><video src="' + s.video + '" poster="' + (s.poster || '') + '" controls playsinline preload="metadata"></video></div>' +
    '<div class="dock"><button class="btn" id="ok">' + t('got') + '</button></div>', true);
  $('#ok').onclick = function () { prog(id).video = true; save(); syncStep(id, 'video'); back('#/lessons'); };
}

// Slide lesson: kicker, title, figure, the formula big, the worked example revealed line by line, the ENT trap.
function scrSlides(id) {
  var s = lesson(id); if (!s || !s.slides) return go('#/lessons');
  var i = 0, shown = 0;

  function draw(dir) {
    var sl = s.slides[i], last = i === s.slides.length - 1, st = sl.steps || [];
    var more = shown < st.length;
    paint(
      head(trn(s.title), '#/lessons', '<span class="num pager">' + (i + 1) + '/' + s.slides.length + '</span>') +
      '<div class="steps" style="margin:0 0 14px">' + s.slides.map(function (_, k) {
        return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
      '<article class="slide' + (dir ? ' from-' + dir : '') + '">' +
        (sl.kicker ? '<span class="kicker">' + esc(trn(sl.kicker)) + '</span>' : '') +
        '<h2>' + esc(trn(sl.title)) + '</h2>' +
        (sl.svg ? '<div class="fig">' + sl.svg + '</div>' : '') +
        '<p class="say">' + esc(trn(sl.say)) + '</p>' +
        (sl.f ? '<div class="formula">' + sl.f.split(/\s{2,}/).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' : '') +
        (st.length ? '<div class="work"><span class="eyebrow">' + t('solution') + '</span>' +
          st.slice(0, shown).map(function (x, k) {
            return '<div class="wl' + (k === st.length - 1 ? ' ans' : '') + (k === shown - 1 ? ' new' : '') + '">' + esc(trn(x)) + '</div>';
          }).join('') + '</div>' : '') +
        (sl.trap && !more ? '<div class="trap"><b>!</b><span>' + esc(trn(sl.trap)) + '</span></div>' : '') +
      '</article>' +
      '<div class="dock"><div class="pair">' +
        '<button class="btn quiet" id="prev"' + (i ? '' : ' disabled') + '>' + icon('left', 20) + '</button>' +
        (more ? '<button class="btn alt" id="line">' + t('stepShow') + ' · ' + (shown + 1) + '/' + st.length + '</button>'
              : '<button class="btn" id="nx">' + (last ? t('got') : t('next')) + '</button>') +
      '</div></div>', true);
    $('#prev').onclick = function () { i--; shown = (s.slides[i].steps || []).length; draw('l'); };
    if ($('#line')) $('#line').onclick = function () { shown++; sfx('tick'); draw(); window.scrollTo(0, document.body.scrollHeight); };
    if ($('#nx')) $('#nx').onclick = function () {
      if (!last) { i++; shown = 0; return draw('r'); }
      prog(id).read = true; save(); syncStep(id, 'read'); burst(); back('#/lessons');
    };
    swipe($('.slide'), function (d) {
      if (d > 0 && i) $('#prev').click();
      if (d < 0) ($('#line') || $('#nx')).click();
    });
  }
  draw();
}

function swipe(el, on) {
  var x0 = null, y0 = 0;
  el.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchend', function (e) {
    if (x0 == null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) on(dx);
  });
}

function cardFaces(c) {
  return '<div class="face"><div class="en">' + esc(trn(c.name)) + '</div>' +
      '<div class="hint">' + t('flipHint') + '</div></div>' +
    '<div class="face b"><div class="tr">' + esc(c.f) + '</div>' +
      '<div class="en sm">' + esc(trn(c.mean)) + '</div>' +
      (c.ex ? '<div class="wex">' + esc(c.ex) + '</div>' : '') + '</div>';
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
      head(t('examples'), '#/lessons') +
      '<div class="vcap">' + t('tapWord') + '</div>' +
      '<div class="rtext">' + markup() +
        '<div class="rcount"><span class="track"><i style="transform:scaleX(' + n / keys.length + ')"></i></span>' +
        '<span class="num">' + t('wordsOpen')(n, keys.length) + '</span></div></div>' +
      '<div class="dock"><button class="btn" id="ok">' + t('readDone') + '</button></div>', true);
    window.scrollTo(0, y);
    $$('[data-w]').forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-w'), c = card(s, k);
        if (c) flipCard(c, function () { if (!seen[k]) { seen[k] = true; draw(); } });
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
    flip.classList.add('back'); sfx('flip');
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
      if ($('#yes')) $('#yes').onclick = function () { sfx('ok'); known++; queue.shift(); draw(); };
      if ($('#no')) $('#no').onclick = function () { queue.push(queue.shift()); draw(); };
    }
    function turn() { if (!isOpen()) { el.classList.add('back'); sfx('flip'); dock(); } }
    el.onclick = turn;
    el.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(); } };
    dock();
  }

  function end() {
    prog(id).words = true; save(); syncStep(id, 'words'); burst();
    paint(
      head(t('formulas'), '#/lessons') +
      '<div class="fin"><div class="score num">' + s.cards.length + '</div><div class="cap">' + t('formulasDone') + '</div></div>' +
      '<div class="dock"><button class="btn" data-back="#/lessons">' + t('toLessons') + '</button></div>', true);
  }

  draw();
}

/* ── one quiz engine for lesson tasks, endless rounds and mistakes ───────
   cfg: { title, back, deck: [task], keys?: [miss key per task], onEnd(right, total, chosen) }      */
function quiz(cfg) {
  var deck = cfg.deck, i = 0, right = 0, answered = false, M = null, G = null, anim = null;
  var has3d = deck.some(function (q) { return q.dims; });

  paint(
    head(cfg.title, cfg.back) +
    '<div class="steps" id="bar" style="margin:0 0 14px"></div>' +
    (has3d ? '<div class="stage" id="stage"><canvas id="gl" aria-label="' + esc(t('drag')) + '"></canvas></div>' : '') +
    '<div id="qa"></div>' +
    '<div class="dock" id="dock"></div>', true);

  if (has3d) {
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
    }).catch(function () { var st = $('#stage'); if (st) st.remove(); });
  }

  function shape() {
    var st = $('#stage'), q = deck[i];
    if (st) st.style.display = q.dims ? '' : 'none';
    if (!M || !q.dims) return;
    var d = q.dims, tg = q.tags || {};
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
    var q = deck[i];
    if (!M || !q.dims) return;
    var d = q.dims;
    if (q.reveal) M.tags.a.set(q.reveal);
    anim = { t: 0, f: q.kind === 'fill' ? function (x) { M.fill(Math.min(1, x / 2.2), d[0], d[1], d[2]); }
      : q.kind === 'tint' ? function (x) { M.tint(Math.min(1, x / 0.8)); }
      : function (x) { M.d1K = Math.min(1, x / 0.6); M.diagK = Math.min(1, Math.max(0, (x - 0.6) / 0.7)); M.update(); } };
  }

  function draw() {
    var q = deck[i], o = opts(q);
    answered = false;
    $('#bar').innerHTML = deck.map(function (_, k) { return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('');
    $('#qa').innerHTML =
      (q.svg ? '<div class="fig qfig">' + q.svg + '</div>' : '') +
      '<div class="q">' + esc(trn(q.q)) + '</div>' +
      '<div class="abc' + (wide(o) ? ' list' : '') + '" id="opts">' +
        o.map(function (x, k) { return '<button class="opt" data-k="' + k + '"><small>' + 'ABCDE'[k] + '</small><span>' + esc(x) + '</span></button>'; }).join('') +
      '</div><div id="fb"></div>';
    $('#dock').innerHTML = '';
    shape();
    $$('#opts .opt').forEach(function (b) {
      b.onclick = function () {
        if (answered) return;
        answered = true;
        var k = +b.getAttribute('data-k'), good = k === q.a;
        if (good) { right++; S.solved++; }
        sfx(good ? 'ok' : 'no');
        if (cfg.keys) {
          var key = cfg.keys[i];
          if (!good && key && S.miss.indexOf(key) < 0) S.miss.push(key);
          if (good && cfg.fixes && key) S.miss = S.miss.filter(function (x) { return x !== key; });
        }
        save();
        $$('#opts .opt').forEach(function (el, n) { el.classList.add(n === q.a ? 'ok' : n === k ? 'no' : 'mute'); });
        $('#fb').innerHTML = '<div class="why ' + (good ? 'good' : 'bad') + '"><b>' + (good ? t('right') : t('wrong')) + '</b> ' + esc(trn(q.why)) + '</div>';
        $('#dock').innerHTML = '<button class="btn" id="next">' + (i === deck.length - 1 ? t('total') : t('more')) + '</button>';
        $('#next').onclick = function () {
          if (++i >= deck.length) return cfg.onEnd(right, deck.length);
          draw(); window.scrollTo(0, 0);
        };
        play();
        setTimeout(function () { $('#fb').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60);
      };
    });
  }
  draw();
}

function finScreen(title, backTo, right, total, extra) {
  var full = right === total;
  if (right >= total - 1) burst();
  paint(
    head(title, backTo) +
    '<div class="fin"><div class="ring" style="--p:' + Math.round(right / total * 100) + '"><span class="num">' + right + '<small>/' + total + '</small></span></div>' +
      '<div class="cap">' + (full ? t('noMistakes') : t('canRetry')) + '</div></div>' +
    '<div class="dock">' + (extra || '') +
      '<button class="btn ghost" data-back="' + backTo + '">' + t('toLessons') + '</button></div>', true);
}

function scrTask(id) {
  var s = lesson(id); if (!s || !s.tasks) return go('#/lessons');
  quiz({
    title: t('tasks'), back: '#/lessons', deck: s.tasks,
    keys: s.tasks.map(function (_, k) { return id + ':' + k; }), fixes: true,
    onEnd: function (right, total) {
      var was = S.p[id] && S.p[id].task;
      if (!was || was.right < right) prog(id).task = { right: right, total: total };
      save(); syncStep(id, 'task', right, total);
      finScreen(t('tasks'), '#/lessons', right, total,
        (s.gen && s.gen.length ? '<button class="btn" id="plus">' + icon('loop', 20) + ' ' + t('plus10') + '</button><div class="gap-sm"></div>' : '') +
        '<button class="btn quiet" id="again">' + t('again') + '</button><div class="gap-sm"></div>');
      if ($('#plus')) $('#plus').onclick = function () { location.replace('#/lesson/' + id + '/gen'); };
      $('#again').onclick = function () { scrTask(id); };
    }
  });
}

// Endless practice: ten fresh generated tasks per round, as many rounds as the student wants.
function scrGen(id, round) {
  var s = lesson(id); if (!s || !s.gen || !s.gen.length) return go('#/lessons');
  round = round || 1;
  var deck = [];
  for (var k = 0; deck.length < 10 && k < 40; k++) { var q = genTask(s); if (q) deck.push(q); }
  quiz({
    title: t('endless') + ' · ' + t('roundN')(round), back: '#/lessons', deck: deck,
    onEnd: function (right, total) {
      touchDay(); syncProfile();
      finScreen(t('endless'), '#/lessons', right, total, '<button class="btn" id="plus">' + icon('loop', 20) + ' ' + t('plus10') + '</button><div class="gap-sm"></div>');
      $('#plus').onclick = function () { scrGen(id, round + 1); };
    }
  });
}

function scrMiss() {
  var list = missList();
  if (!list.length) { toast(t('missEmpty')); return location.replace('#/lessons'); }
  list = list.slice(0, 10);
  quiz({
    title: t('miss'), back: '#/lessons', deck: list.map(function (x) { return x.q; }),
    keys: list.map(function (x) { return x.key; }), fixes: true,
    onEnd: function (right, total) { syncProfile(); finScreen(t('miss'), '#/lessons', right, total); }
  });
}

/* ── «Бақылау»: weekly tests ─────────────────────────────────────────── */
function scrControl() {
  var lv = level(), pts = points(lv);
  var done = pts.filter(function (p) { return S.w[p.id]; }).length;
  paint(
    '<div class="head"><h1>' + t('ctrl') + '</h1><span class="chip">' + done + ' / ' + pts.length + '</span></div>' +
    '<p class="sub" style="margin:-8px 0 18px">' + t('ctrlNote') + '</p>' +
    '<div class="vcap">' + esc(trn(lv.title)) + '</div>' +
    pts.map(pointRow).join(''));
}

function pointOf(id) { return points(levelOf(id) || level()).filter(function (p) { return p.id === id; })[0]; }

function scrPoint(id) {
  var pt = pointOf(id), C = window.CTRL || {};
  if (!pt || !C[id]) return location.replace('#/control');
  var w = S.w[id], n = C[id].test.length, open = pointOpen(pt);
  var title = pt.final ? t('final') : t('point');
  paint(
    head(title, '#/control') +
    '<div class="pcard">' +
      '<span class="eyebrow">' + esc(trn(pt.lv.title)) + '</span>' +
      '<h2>' + esc(t('pointLessons')(pt.from, pt.to)) + '</h2>' +
      '<div class="pmeta"><span>' + icon('check', 18) + ' ' + t('qMin')(n, Math.round(n * SEC_PER_Q / 60)) + '</span></div>' +
      (w ? '<div class="pres"><span class="big num">' + w.right + '<small>/' + w.total + '</small></span>' +
             '<span class="chip st-' + w.status + '">' + t('st_' + w.status) + '</span></div>' : '') +
    '</div>' +
    (w && w.comment ? '<div class="note-c"><span class="eyebrow">' + t('curatorSays') + '</span><p>' + esc(w.comment) + '</p></div>'
      : w && w.status === 'submitted' ? '<p class="sub" style="margin:0 4px 14px">' + t('waiting') + '</p>' : '') +
    (!w ? '<p class="sub" style="margin:0 4px 14px">' + t('testRules') + '</p>' : '') +
    (!open ? '<p class="sub lockline">' + icon('lock', 18) + ' ' + esc(t('locked')(pt.from, pt.to)) + '</p>' : '') +
    '<div class="dock">' +
      (w && w.answers && w.answers.length ? '<button class="btn quiet" id="rev">' + t('review') + '</button><div class="gap-sm"></div>' : '') +
      (!w || w.status === 'returned' ? '<button class="btn" id="start"' + (open ? '' : ' disabled') + '>' + (w ? t('retake') : t('startTest')) + '</button>' : '') +
    '</div>', true);
  if ($('#start')) $('#start').onclick = function () { location.replace('#/control/' + id + '/run'); };
  if ($('#rev')) $('#rev').onclick = function () { reviewSheet(C[id].test, w.answers); };
}

function reviewSheet(test, answers) {
  openSheet(
    '<h2 style="margin-bottom:14px">' + t('review') + '</h2><div class="revlist">' +
    test.map(function (q, k) {
      var o = opts(q), a = answers[k], good = a === q.a;
      return '<div class="rev ' + (good ? 'good' : 'bad') + '"><span class="rn num">' + (k + 1) + '</span><div>' +
        '<p>' + esc(trn(q.q)) + '</p>' +
        '<span class="cap">' + t('yourAns') + ': <b>' + (a == null ? t('noAns') : 'ABCDE'[a] + ') ' + esc(o[a])) + '</b>' +
          (good ? '' : ' · ' + t('rightAns') + ': <b>' + 'ABCDE'[q.a] + ') ' + esc(o[q.a]) + '</b>') + '</span>' +
        (good ? '' : '<span class="cap">' + esc(trn(q.why)) + '</span>') +
      '</div></div>';
    }).join('') + '</div>');
}

function scrRun(id) {
  var pt = pointOf(id), C = window.CTRL || {};
  if (!pt || !C[id] || !pointOpen(pt)) return location.replace('#/control');
  var w = S.w[id];
  if (w && w.status !== 'returned') return location.replace('#/control/' + id);
  var test = C[id].test, ans = test.map(function () { return null; }), i = 0;
  var LEN = test.length * SEC_PER_Q, end = Date.now() + LEN * 1000, timer = null;

  paint(
    head(pt.final ? t('final') : t('point'), '#/control/' + id,
      '<span class="clock num" id="clk">' + icon('clock', 18) + '<b></b></span>') +
    '<div class="qnav" id="qnav"></div>' +
    '<div id="qa"></div>' +
    '<div class="dock"><div class="pair">' +
      '<button class="btn quiet" id="prev">' + icon('left', 20) + '</button>' +
      '<button class="btn" id="nx"></button>' +
    '</div></div>', true);

  function tick() {
    var left = Math.max(0, Math.round((end - Date.now()) / 1000));
    var b = $('#clk b'); if (!b) return;
    b.textContent = Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2);
    $('#clk').classList.toggle('hot', left < 60);
    if (!left) { clearInterval(timer); toast(t('timeUp')); finish(); }
  }
  timer = setInterval(tick, 500); tick();
  leave = function () { clearInterval(timer); };

  function draw() {
    var q = test[i], o = opts(q);
    $('#qnav').innerHTML = test.map(function (_, k) {
      return '<button class="qn' + (k === i ? ' cur' : '') + (ans[k] != null ? ' on' : '') + '" data-q="' + k + '">' + (k + 1) + '</button>';
    }).join('');
    $('#qa').innerHTML =
      (q.svg ? '<div class="fig qfig">' + q.svg + '</div>' : '') +
      '<div class="q">' + esc(trn(q.q)) + '</div>' +
      '<div class="abc list" id="opts">' +
        o.map(function (x, k) { return '<button class="opt' + (ans[i] === k ? ' pick' : '') + '" data-k="' + k + '"><small>' + 'ABCDE'[k] + '</small><span>' + esc(x) + '</span></button>'; }).join('') +
      '</div>';
    $('#prev').disabled = !i;
    $('#nx').textContent = i === test.length - 1 ? t('finish') : t('next');
    $$('#opts .opt').forEach(function (b) {
      b.onclick = function () {
        ans[i] = +b.getAttribute('data-k'); sfx('tick');
        $$('#opts .opt').forEach(function (x) { x.classList.toggle('pick', x === b); });
        $$('#qnav .qn')[i].classList.add('on');
      };
    });
    $$('#qnav .qn').forEach(function (b) { b.onclick = function () { i = +b.getAttribute('data-q'); draw(); }; });
  }
  $('#prev').onclick = function () { if (i) { i--; draw(); window.scrollTo(0, 0); } };
  $('#nx').onclick = function () {
    if (i < test.length - 1) { i++; draw(); window.scrollTo(0, 0); return; }
    var empty = ans.filter(function (a) { return a == null; }).length;
    openSheet('<h2 style="margin-bottom:10px">' + t('sureFinish') + '</h2>' +
      (empty ? '<p class="sub" style="margin-bottom:18px">' + t('unanswered')(empty) + '</p>' : '<div class="gap-sm"></div>') +
      '<button class="btn" id="yes">' + t('finish') + '</button><div class="gap-sm"></div>' +
      '<button class="btn quiet" id="no">' + t('cancel') + '</button>',
      function (veil, close) {
        veil.querySelector('#no').onclick = close;
        veil.querySelector('#yes').onclick = function () { close(); finish(); };
      });
  };

  function finish() {
    clearInterval(timer);
    var right = test.filter(function (q, k) { return ans[k] === q.a; }).length;
    var tries = (w && w.tries || 0) + 1;
    S.w[id] = { status: 'submitted', right: right, total: test.length, answers: ans, tries: tries, comment: null };
    save(); touchDay();
    DB.submitWork(id, ans, right, test.length)
      .then(function (r) { if (r !== null) toast(t('sent')); })
      .catch(function (e) { if (!e.status || e.status >= 500) toast(t('sentOff')); });
    if (right >= test.length * 0.8) burst();
    location.replace('#/control/' + id);
    setTimeout(function () { reviewSheet(test, ans); }, 350);
  }
  draw();
}

/* ── games ────────────────────────────────────────────────────────────── */
function scrGames() {
  paint(
    '<div class="head"><h1>' + t('gamesTab') + '</h1></div>' +
    '<p class="sub" style="margin:-8px 0 20px">' + t('gamesNote') + '</p>' +
    '<button class="gcard blitz" data-nav="#/game/blitz">' +
      '<span class="gpic"><span class="gbig">60″</span>' + icon('bolt', 54) + '</span>' +
      '<span class="gfoot"><span class="grow"><b>' + t('gBlitz') + '</b><span class="cap">' + t('gBlitzNote') + '</span></span>' +
      '<span class="chip accent">' + t('best') + ' ' + S.best + '</span></span>' +
    '</button>' +
    '<a class="gcard shape" href="games/shape/">' +
      '<span class="gpic"><span class="gbig">3D</span>' + icon('cube', 54) + '</span>' +
      '<span class="gfoot"><span class="grow"><b>' + t('gShape') + '</b><span class="cap">' + t('gShapeNote') + '</span></span>' +
      '<span class="chev">' + icon('right', 20) + '</span></span>' +
    '</a>');
}

// «ҰБТ блиц»: 60 s of generated tasks from the lessons already opened; a wrong answer costs 3 s.
function scrBlitz() {
  var lv = level();
  var pool = lv.lessons.filter(function (s) { return s.gen && s.gen.length && (S.p[s.id] || {}).read; });
  if (!pool.length) pool = lv.lessons.filter(function (s) { return s.gen && s.gen.length; }).slice(0, 2);
  var LEN = 60, left = LEN, score = 0, combo = 0, cur = null, timer = null, lock = false;

  paint(
    head(t('gBlitz'), '#/games') +
    '<div class="game-top"><span class="chip">' + icon('bolt', 16) + ' <b id="sc" class="num">0</b></span>' +
      '<span class="chip accent" id="cb">×1</span></div>' +
    '<div class="bar timebar"><i id="tm" style="width:100%"></i></div>' +
    '<div id="qa"></div>', true);

  function round() {
    var k = 0;
    do { cur = genTask(pool[Math.floor(Math.random() * pool.length)]); } while (!cur && ++k < 10);
    if (!cur) return finish();
    $('#qa').innerHTML = '<div class="q blitzq">' + esc(trn(cur.q)) + '</div>' +
      '<div class="abc list" id="opts">' + cur.o.map(function (x, n) {
        return '<button class="opt" data-k="' + n + '"><small>' + 'ABCDE'[n] + '</small><span>' + esc(x) + '</span></button>'; }).join('') + '</div>';
    lock = false;
    $$('#opts .opt').forEach(function (b) {
      b.onclick = function () {
        if (lock) return;
        lock = true;
        var good = +b.getAttribute('data-k') === cur.a;
        b.classList.add(good ? 'ok' : 'no');
        if (!good) $$('#opts .opt')[cur.a].classList.add('ok');
        sfx(good ? 'ok' : 'no');
        if (good) { combo++; score += Math.min(combo, 5); S.solved++; }
        else { combo = 0; left = Math.max(0, left - 3); }
        $('#sc').textContent = score;
        $('#cb').textContent = '×' + Math.max(1, Math.min(combo, 5));
        setTimeout(function () { if (left > 0) round(); }, good ? 350 : 900);
      };
    });
  }
  timer = setInterval(function () {
    left = Math.max(0, left - 0.1);
    var tm = $('#tm'); if (tm) tm.style.width = (left / LEN * 100) + '%';
    if (left <= 0) finish();
  }, 100);
  leave = function () { clearInterval(timer); };

  function finish() {
    clearInterval(timer);
    var rec = score > S.best;
    if (rec) { S.best = score; burst(); }
    save(); touchDay(); syncProfile();
    paint(
      head(t('gBlitz'), '#/games') +
      '<div class="fin"><div class="ring" style="--p:' + Math.min(100, score * 4) + '"><span class="num">' + score + '</span></div>' +
        '<div class="cap">' + (rec ? t('newBest') : t('time') + ' · ' + t('best') + ': ' + S.best) + '</div></div>' +
      '<div class="dock"><button class="btn" id="again">' + t('play') + '</button><div class="gap-sm"></div>' +
        '<button class="btn ghost" data-back="#/games">' + t('gamesTab') + '</button></div>', true);
    $('#again').onclick = scrBlitz;
  }
  round();
}

/* ── profile ──────────────────────────────────────────────────────────── */
function scrProfile() {
  var THEMES = [
    { v:'system', name:t('themeSystem') },
    { v:'light',  name:t('themeLight') },
    { v:'dark',   name:t('themeDark') }
  ];
  var LANGS = [ { v:'kk', name:'Қазақша' }, { v:'ru', name:'Русский' } ];
  var tests = Object.keys(S.w).length;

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
    '<div class="ava">' + esc((S.name || '1').charAt(0).toUpperCase()) + '</div>' +
    '<div class="who">' +
      '<h2>' + esc(S.name || t('notSet')) + '</h2>' +
      '<p>' + esc(phoneShow(S.phone)) + '</p>' +
    '</div>' +
    '<div class="stats">' +
      '<div><b class="num">' + streak() + '</b><span>' + t('statStreak') + '</span></div>' +
      '<div><b class="num">' + S.solved + '</b><span>' + t('statSolved') + '</span></div>' +
      '<div><b class="num">' + tests + '</b><span>' + t('statTests') + '</span></div>' +
    '</div>' +
    '<div class="group">' + row('edit', t('name'), S.name || t('notSet'), 'rName') + '</div>' +
    '<div class="group">' + row('globe', t('langLabel'), nameOf(LANGS, S.lang), 'rLang') + '</div>' +
    '<div class="group">' + row('moon', t('theme'), nameOf(THEMES, S.theme), 'rTheme') + '</div>' +
    '<div class="group">' +
      '<button class="gr" id="rSfx" role="switch" aria-checked="' + S.sfx + '">' +
        '<span class="ic">' + icon('sound', 22) + '</span>' +
        '<span class="grow"><span class="val">' + t('sfxL') + '</span><span class="lbl">' + t('sfxCap') + '</span></span>' +
        '<span class="switch' + (S.sfx ? ' on' : '') + '"><i></i></span>' +
      '</button>' +
    '</div>' +
    '<div class="group">' +
      '<button class="gr" id="rWipe">' +
        '<span class="ic" style="color:var(--no)">' + icon('close', 22) + '</span>' +
        '<span class="grow"><span class="lbl">' + t('wipeCap') + '</span>' +
          '<span class="val" style="color:var(--no)">' + t('wipe') + '</span></span>' +
      '</button>' +
    '</div>');

  $('#rSfx').onclick = function () { S.sfx = !S.sfx; save(); syncProfile(); route(); sfx('ok'); };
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

// «Что нового» once per release; the mark travels to the profile so the other phone does not show it again.
function news() {
  if (S.news[NEWS_ID] || !S.level || document.querySelector('.veil')) return;
  openSheet(
    '<h2 style="margin-bottom:16px">' + t('newsTitle') + '</h2>' +
    '<div class="news">' +
      '<div>' + icon('slides', 24) + '<span><b>' + t('newsLv') + '</b>' + t('newsLvCap') + '</span></div>' +
      '<div>' + icon('shield', 24) + '<span><b>' + t('newsCtrl') + '</b>' + t('newsCtrlCap') + '</span></div>' +
      '<div>' + icon('fix', 24) + '<span><b>' + t('newsMiss') + '</b>' + t('newsMissCap') + '</span></div>' +
    '</div><div class="gap-lg"></div>' +
    '<button class="btn" id="ok">' + t('newsGo') + '</button>',
    function (veil, close) { veil.querySelector('#ok').onclick = close; });
  S.news[NEWS_ID] = true; save(); syncProfile();
}

function tabs() {
  return [
    { to: '#/home',     ic: 'home',    name: t('homeTab') },
    { to: '#/lessons',  ic: 'book',    name: t('lessonsTab') },
    { to: '#/control',  ic: 'shield',  name: t('ctrlTab') },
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
  var miss = 0;
  points(level()).forEach(function (p) { var w = S.w[p.id]; if (w && w.status === 'returned') miss++; });
  tabsEl.innerHTML = tabs().map(function (x) {
    return '<button class="tab' + (x.to === active ? ' on' : '') + '" data-to="' + x.to + '">' +
      icon(x.ic, 23) + '<span>' + x.name + '</span>' + (x.to === '#/control' && miss ? '<em>' + miss + '</em>' : '') + '</button>';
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
  if (r === 'home')     { drawTabs(S.level ? '#/home' : null); scrHome(); return news(); }
  if (r === 'games')    { drawTabs('#/games'); return scrGames(); }
  if (r === 'game')     { drawTabs(null); return scrBlitz(); }
  if (r === 'settings') { drawTabs('#/settings'); return scrProfile(); }
  if (r === 'miss')     { drawTabs(null); return scrMiss(); }
  if (r === 'control') {
    if (parts[1] && parts[2] === 'run') { drawTabs(null); return scrRun(parts[1]); }
    if (parts[1]) { drawTabs(null); return scrPoint(parts[1]); }
    drawTabs('#/control'); return scrControl();
  }

  if (r === 'lesson' && parts[1]) {
    var id = parts[1], step = parts[2];
    openId = id;
    drawTabs(null);
    if (step === 'video') return scrVideo(id);
    if (step === 'read')  return scrSlides(id);
    if (step === 'words') return scrWords(id);
    if (step === 'text')  return scrText(id);
    if (step === 'task')  return scrTask(id);
    if (step === 'gen')   return scrGen(id);
    return location.replace('#/lessons');
  }

  drawTabs('#/lessons');
  scrLessons(); news();
}

window.addEventListener('hashchange', route);
route();

// Pull the server copy once per open: progress from another phone, the curator's verdicts.
if (S.phone && !DEMO) {
  DB.enter(S.phone).then(function (d) {
    if (mergeServer(d) && !/\/(run|read|task|gen|words|text)$|^#\/(miss|game)/.test(location.hash)) route();
  });
}

})();
