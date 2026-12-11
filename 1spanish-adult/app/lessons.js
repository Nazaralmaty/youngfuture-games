/*!
 * Уроки: путь, слайды, слова, диктант, практика, диалог, проверки,
 * повторение слов по интервалам, опыт (XP) и серия дней.
 *
 * Движок общий для европейских языков (испанский, немецкий, итальянский,
 * французский). Всё, что зависит от языка, лежит в app/lang.js (window.CFG).
 * Каркас (вход, главная, профиль, роутер) живёт в app.js и отдаёт сюда общее
 * через объект A, как в 1English и 1Chinese.
 *
 * Урок — пять шагов по порядку: объяснение (слайды гида со звуком), слова
 * (карточки), диктант (слушаем и пишем), практика (короткие задания) и
 * диалог. После уроков 3, 6, 9, 12 — проверка по трём урокам.
 *
 * Прогресс: S.p[id] = { read, words, write, task:{right,total}, text, check:{right,total} }.
 * Опыт: S.xp — всего, S.days — { 'ГГГГ-ММ-ДД': xp за день }.
 * Повторение: S.srs — { 'урок:карточка': [коробка 0–6, день, когда повторить] },
 * день считается от 1970-01-01. Интервалы 1, 2, 4, 7, 14, 30, 60 дней.
 */
(function (global) {
'use strict';

var CFG = global.CFG;

var T = {
  ru: {
    read:'Объяснение', words:'Слова', write:'Диктант', task:'Практика', text:'Диалог', check:'Проверка',
    readCap:function (n) { return n + ' ' + plural(n, 'слайд', 'слайда', 'слайдов') + ' со звуком'; },
    wordsCap:function (n) { return n + ' ' + plural(n, 'карточка', 'карточки', 'карточек'); },
    writeCap:function (n) { return 'Слушаем и пишем ' + n + ' ' + plural(n, 'слово', 'слова', 'слов'); },
    taskCap:function (n) { return n + ' ' + plural(n, 'короткое задание', 'коротких задания', 'коротких заданий'); },
    textCap:'Читаем и слушаем', result:function (a, b) { return 'Верно ' + a + ' из ' + b; },
    unit:function (n) { return 'Раздел ' + n; }, lessonsAB:function (a, b) { return 'Уроки ' + a + '–' + b; },
    lessonN:function (n) { return 'Урок ' + n; },
    start:'Начать', cont:'Продолжить', again:'Повторить', next:'Дальше', got:'Понятно', check2:'Проверить',
    toLessons:'К урокам', close:'Закрыть', finish:'Готово',
    streak:function (n) { return n ? n + ' ' + plural(n, 'день', 'дня', 'дней') + ' подряд' : 'Серия не начата'; },
    today:function (a, b) { return a + ' из ' + b + ' XP'; },
    goal:'Цель на день', xpAll:'Всего опыта', days:'Серия',
    plusXp:function (n) { return '+' + n + ' XP'; },
    goalDone:'Цель дня выполнена', streakNow:function (n) { return 'Серия: ' + n + ' ' + plural(n, 'день', 'дня', 'дней'); },
    stepDone:'Шаг пройден', lessonDone:'Урок пройден целиком',
    nextStep:function (s) { return 'Дальше: ' + s; },
    flip:'Нажмите, чтобы перевернуть', show:'Показать перевод', know:'Знаю', oneMore:'Ещё раз',
    tapWord:'Нажмите на выделенное слово, откроется карточка', seen:function (a, b) { return 'Открыто ' + a + ' из ' + b; },
    readDone:'Прочитано', guide:CFG.guide.name.ru, both:'Вместе',
    order:'Нажимайте на слова по порядку',
    right:'Правильно!', wrong:'Не совсем.', answer:'Правильный ответ:', almost:'Почти! Проверьте знаки над буквами:',
    caseNote:'Обратите внимание на большие и маленькие буквы:',
    match:'Соедините пары', listen:'Послушать', slow:'Медленно',
    repeat:'Повторим ошибки', acc:function (n) { return 'Точность ' + n + '%'; },
    plus10:'Ещё 10 заданий', qListen:'Послушайте и выберите, что прозвучало', qMean:'Что это значит?', qSay:'Как сказать',
    qFill:'Вставьте нужное слово',
    wCap:'Послушайте и напишите', wPh:'Напишите здесь', wHint:function (s) { return 'Подсказка: ' + s; },
    wKeys:'Буквы со знаками', wShow:'Не знаю, показать',
    ckTitle:function (a, b) { return 'Проверка: уроки ' + a + '–' + b; },
    ckCap:'Задания по трём урокам. Наберите 80%, чтобы пройти.',
    ckLocked:function (a, b) { return 'Сначала пройдите практику уроков ' + a + '–' + b; },
    ckPass:'Проверка пройдена', ckFail:'Пока не хватает до 80%. Повторите уроки и попробуйте снова.',
    ckBest:function (a, b) { return 'Лучший результат: ' + a + ' из ' + b; },
    rv:'Повторение слов', rvCap:function (n) { return n ? 'Пора повторить: ' + n + ' ' + plural(n, 'слово', 'слова', 'слов') : 'На сегодня всё повторено'; },
    rvGo:'Повторить', rvNone:'Новых слов для повторения пока нет. Пройдите шаг «Слова» в любом уроке.',
    rvDone:'Слова повторены', rvNext:'Слова вернутся, когда пора будет вспомнить их снова.',
    empty:'Этот уровень готовится. Пока откройте первый уровень на главной.',
    sure:'Выйти из задания?', sureCap:'Прогресс этого захода не сохранится.', stay:'Остаться', leave:'Выйти'
  },
  kk: {
    read:'Түсіндірме', words:'Сөздер', write:'Диктант', task:'Жаттығу', text:'Диалог', check:'Тексеру',
    readCap:function (n) { return n + ' слайд, дыбысымен'; },
    wordsCap:function (n) { return n + ' карточка'; },
    writeCap:function (n) { return n + ' сөзді тыңдап жазамыз'; },
    taskCap:function (n) { return n + ' қысқа тапсырма'; },
    textCap:'Оқимыз және тыңдаймыз', result:function (a, b) { return 'Дұрысы: ' + a + ' / ' + b; },
    unit:function (n) { return n + '-бөлім'; }, lessonsAB:function (a, b) { return a + '–' + b + '-сабақтар'; },
    lessonN:function (n) { return n + '-сабақ'; },
    start:'Бастау', cont:'Жалғастыру', again:'Қайталау', next:'Келесі', got:'Түсінікті', check2:'Тексеру',
    toLessons:'Сабақтарға', close:'Жабу', finish:'Дайын',
    streak:function (n) { return n ? 'Қатарынан ' + n + ' күн' : 'Серия әлі басталмаған'; },
    today:function (a, b) { return a + ' / ' + b + ' XP'; },
    goal:'Күндік мақсат', xpAll:'Жалпы тәжірибе', days:'Серия',
    plusXp:function (n) { return '+' + n + ' XP'; },
    goalDone:'Күндік мақсат орындалды', streakNow:function (n) { return 'Серия: ' + n + ' күн'; },
    stepDone:'Қадам өтілді', lessonDone:'Сабақ толық өтілді',
    nextStep:function (s) { return 'Келесі: ' + s; },
    flip:'Аудару үшін басыңыз', show:'Аудармасын көрсету', know:'Білемін', oneMore:'Тағы бір рет',
    tapWord:'Белгіленген сөзді басыңыз, карточка ашылады', seen:function (a, b) { return 'Ашылғаны: ' + a + ' / ' + b; },
    readDone:'Оқылды', guide:CFG.guide.name.kk, both:'Бірге',
    order:'Сөздерді ретімен басыңыз',
    right:'Дұрыс!', wrong:'Дұрыс емес.', answer:'Дұрыс жауап:', almost:'Сәл қалды! Әріп үстіндегі белгілерді тексеріңіз:',
    caseNote:'Бас әріп пен кіші әріпке назар аударыңыз:',
    match:'Жұптарын табыңыз', listen:'Тыңдау', slow:'Баяу',
    repeat:'Қателерді қайталаймыз', acc:function (n) { return 'Дәлдік ' + n + '%'; },
    plus10:'Тағы 10 тапсырма', qListen:'Тыңдап, естігеніңізді таңдаңыз', qMean:'Мағынасы қандай?', qSay:'Қалай айтылады',
    qFill:'Керек сөзді қойыңыз',
    wCap:'Тыңдап, жазыңыз', wPh:'Осында жазыңыз', wHint:function (s) { return 'Көмек: ' + s; },
    wKeys:'Белгілі әріптер', wShow:'Білмеймін, көрсету',
    ckTitle:function (a, b) { return 'Тексеру: ' + a + '–' + b + '-сабақтар'; },
    ckCap:'Үш сабақ бойынша тапсырмалар. Өту үшін 80% жинаңыз.',
    ckLocked:function (a, b) { return 'Алдымен ' + a + '–' + b + '-сабақтардың жаттығуын өтіңіз'; },
    ckPass:'Тексеру өтілді', ckFail:'80%-ға әлі жетпеді. Сабақтарды қайталап, тағы көріңіз.',
    ckBest:function (a, b) { return 'Ең жақсы нәтиже: ' + a + ' / ' + b; },
    rv:'Сөздерді қайталау', rvCap:function (n) { return n ? 'Қайталайтын уақыт келді: ' + n + ' сөз' : 'Бүгінгі қайталау бітті'; },
    rvGo:'Қайталау', rvNone:'Қайталайтын сөз әлі жоқ. Кез келген сабақтың «Сөздер» қадамын өтіңіз.',
    rvDone:'Сөздер қайталанды', rvNext:'Сөздер оларды қайта еске түсіретін уақыт келгенде оралады.',
    empty:'Бұл деңгей дайындалып жатыр. Әзірге басты беттен бірінші деңгейді ашыңыз.',
    sure:'Тапсырмадан шығасыз ба?', sureCap:'Осы жолғы нәтиже сақталмайды.', stay:'Қалу', leave:'Шығу'
  }
};
function plural(n, one, few, many) {
  var a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
}

var DAY_GOAL = 30;
var XP = { read: 10, words: 10, write: 15, task: 15, text: 10, check: 25, extra: 10, clean: 5, review: 10 };
var STEP_IC = { read: 'play', words: 'cards', write: 'pen', task: 'bolt', text: 'chat' };
var SRS_GAP = [1, 2, 4, 7, 14, 30, 60];

global.LX_UI = function (A) {
  var esc = A.esc, icon = A.icon, $ = A.$, $$ = A.$$;
  var L = CFG.code;
  function S() { return A.state(); }
  function x(k) { var d = T[S().lang] || T.ru; return d[k] != null ? d[k] : T.ru[k]; }
  function trn(o) { if (o == null) return ''; if (typeof o === 'string') return o; return (S().lang === 'kk' && o.kk) ? o.kk : (o.ru || o.kk || ''); }
  function prog(id) { var s = S(); return s.p[id] || (s.p[id] = {}); }
  function title(s) { return trn(s.title) || x('lessonN')(s.n); }
  function plain(t) { return String(t || '').replace(/\[([^\]|]+)\|[^\]]+\]/g, '$1'); }

  /* ── звук ─────────────────────────────────────────────────────────────
     Готовый mp3 (app/audio.js: AUDIO['строка'] = 'имя') или голос браузера.
     Голос выбираем один раз: сначала «улучшенные» и «премиум» голоса
     системы, потом любой на языке курса. Нет голоса — кнопка молчит. */
  var player = typeof Audio !== 'undefined' ? new Audio() : null, voice = null, voiced = false;
  function pickVoice() {
    if (voiced || !global.speechSynthesis) return voice;
    var all = global.speechSynthesis.getVoices() || [];
    if (!all.length) return null;
    voiced = true;
    var mine = all.filter(function (v) { return (v.lang || '').replace('_', '-').toLowerCase().indexOf(L) === 0; });
    var exact = mine.filter(function (v) { return (v.lang || '').replace('_', '-').toLowerCase() === CFG.bcp.toLowerCase(); });
    var pool = exact.length ? exact : mine;
    function score(v) {
      var n = (v.name || '').toLowerCase();
      return (/premium|enhanced|neural|natural|online/.test(n) ? 4 : 0) + (/google/.test(n) ? 2 : 0) +
        ((CFG.voices || []).some(function (p) { return n.indexOf(p) >= 0; }) ? 3 : 0) + (v.localService ? 1 : 0);
    }
    voice = pool.sort(function (a, b) { return score(b) - score(a); })[0] || null;
    return voice;
  }
  if (global.speechSynthesis && global.speechSynthesis.addEventListener)
    global.speechSynthesis.addEventListener('voiceschanged', function () { voiced = false; pickVoice(); });
  function speak(text, slow) {
    var sy = global.speechSynthesis;
    if (!sy || typeof SpeechSynthesisUtterance === 'undefined') return;
    try {
      sy.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = CFG.bcp; var v = pickVoice(); if (v) u.voice = v;
      u.rate = slow ? .62 : .9;
      sy.speak(u);
    } catch (e) {}
  }
  function hear(text, btn, slow) {
    if (!text || S().sound === false) return;
    text = plain(text);
    var file = (global.AUDIO || {})[text];
    if (file && player && !slow) {
      try { player.pause(); player.src = 'au/' + file + '.mp3'; var p = player.play(); if (p && p.catch) p.catch(function () { speak(text); }); } catch (e) { speak(text); }
    } else speak(text, slow);
    if (btn) { btn.classList.remove('ping'); void btn.offsetWidth; btn.classList.add('ping'); }
  }
  var actx = null;
  function sfx(name) {
    if (S().sound === false) return;
    try {
      actx = actx || new (global.AudioContext || global.webkitAudioContext)();
      var now = actx.currentTime;
      var tone = function (f, at, dur, type, vol, f2) {
        var o = actx.createOscillator(), g = actx.createGain();
        o.type = type; o.frequency.setValueAtTime(f, now + at);
        if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + at + dur);
        g.gain.setValueAtTime(0, now + at); g.gain.linearRampToValueAtTime(vol, now + at + .015);
        g.gain.exponentialRampToValueAtTime(.0001, now + at + dur);
        o.connect(g); g.connect(actx.destination); o.start(now + at); o.stop(now + at + dur + .02);
      };
      ({
        ok:   function () { tone(880, 0, .16, 'triangle', .2); tone(1318.5, .09, .3, 'triangle', .2); },
        no:   function () { tone(233, 0, .22, 'square', .05, 180); tone(175, .13, .32, 'square', .05, 120); },
        tap:  function () { tone(520, 0, .07, 'sine', .12, 900); },
        win:  function () { [523.3, 659.3, 784, 1046.5].forEach(function (f, i) { tone(f, i * .09, .32, 'triangle', .16); }); }
      })[name]();
    } catch (e) {}
  }
  function sndBtn(text, label, slow) {
    return '<button class="z-snd' + (slow ? ' slow' : '') + '" data-au="' + esc(plain(text)) + '"' + (slow ? ' data-slow="1"' : '') +
      ' aria-label="' + esc(x(slow ? 'slow' : 'listen')) + '">' + icon(slow ? 'turtle' : 'sound', 22) +
      (label ? '<span>' + esc(label) + '</span>' : '') + '</button>';
  }
  function wireSound(root) {
    $$('[data-au]', root).forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); hear(b.getAttribute('data-au'), b, !!b.getAttribute('data-slow')); });
    });
  }

  /* ── гид: рисованный портрет, без картинок-файлов ─────────────────────
     Позы меняют брови, глаза и рот. Цвета волос, кожи и одежды — в CFG.guide. */
  function face(pose, who) {
    var g = who || CFG.guide, mouth, brows = 'M38 41q5-3 10 0M62 41q5-3 10 0', eyes;
    eyes = '<circle cx="43" cy="49" r="3.2"/><circle cx="67" cy="49" r="3.2"/>';
    if (pose === 'happy' || pose === 'greet') { mouth = '<path d="M44 62q11 11 22 0" class="lip"/>'; eyes = '<path d="M39 50q4-5 8 0M63 50q4-5 8 0" class="ln"/>'; }
    else if (pose === 'oops') { mouth = '<ellipse cx="55" cy="65" rx="4.5" ry="5.5" class="o"/>'; brows = 'M38 39q5 -5 10 -1M62 38q5 -4 10 1'; }
    else if (pose === 'listen') { mouth = '<path d="M47 64q8 4 16 0" class="ln"/>'; }
    else if (pose === 'bye') { mouth = '<path d="M46 63q9 7 18 0" class="ln"/>'; eyes = '<path d="M39 50q4-4 8 0" class="ln"/><circle cx="67" cy="49" r="3.2"/>'; }
    else if (pose === 'teach') { mouth = '<path d="M46 63q9 6 18 0" class="ln"/>'; brows = 'M38 40q5-4 10 0M62 38q5-3 10 1'; }
    else { mouth = '<path d="M45 62q10 9 20 0" class="lip"/>'; }
    var extra = pose === 'listen' ? '<path d="M92 44q7 8 0 18M99 38q11 14 0 30" class="snd"/>'
      : pose === 'greet' || pose === 'bye' ? '<g class="hand"><circle cx="96" cy="76" r="8"/><path d="M90 70l-4-10M95 68l-1-11M100 69l2-10M104 73l5-7"/></g>' : '';
    return '<svg viewBox="0 0 110 110" aria-hidden="true">' +
      '<circle cx="55" cy="55" r="53" fill="' + g.bg + '"/>' +
      '<path d="M18 110q4-26 37-26t37 26z" fill="' + g.top + '"/>' +
      '<rect x="48" y="72" width="14" height="14" rx="5" fill="' + g.skin + '"/>' +
      (g.long ? '<path d="M27 52q-2-32 28-34t28 34v28q-6 4-12 2V50H39v32q-6 2-12-2z" fill="' + g.hair + '"/>' : '') +
      '<ellipse cx="55" cy="52" rx="25" ry="27" fill="' + g.skin + '"/>' +
      '<path d="' + (g.long ? 'M30 47q2-24 25-25t25 25q-12-3-20-12-8 9-30 12z' : 'M30 46q0-22 25-23t25 23q-6-2-9-8-10 6-32 4-5 2-9 4z') + '" fill="' + g.hair + '"/>' +
      '<g class="face-f" fill="#2A1E1A" stroke="#2A1E1A">' + eyes + '<path d="' + brows + '" class="ln"/>' + mouth + '</g>' +
      '<circle cx="40" cy="60" r="4" fill="#F28B82" opacity=".35"/><circle cx="70" cy="60" r="4" fill="#F28B82" opacity=".35"/>' +
      extra + '</svg>';
  }
  function bao(pose, cls) { return '<span class="z-bao z-guide ' + (cls || '') + '">' + face(pose) + '</span>'; }
  function shuffle(a) { return A.shuffle(a.slice()); }

  /* ── опыт и серия ─────────────────────────────────────────────────── */
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function dayNum(d) { d = d || new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); }
  function todayXp() { return (S().days || {})[dayKey()] || 0; }
  function streak() {
    var days = S().days || {}, d = new Date(), n = 0;
    if (!days[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function gain(n) {
    var s = S(), k = dayKey(), was = todayXp();
    s.days = s.days || {};
    s.days[k] = (s.days[k] || 0) + n;
    s.xp = (s.xp || 0) + n;
    var keys = Object.keys(s.days).sort();
    if (keys.length > 60) keys.slice(0, keys.length - 60).forEach(function (q) { delete s.days[q]; });
    A.save(); A.sync();
    return { xp: n, goal: was < DAY_GOAL && was + n >= DAY_GOAL };
  }

  /* ── повторение по интервалам ─────────────────────────────────────── */
  function srs() { var s = S(); return s.srs || (s.srs = {}); }
  function srsAdd(lesson) {
    var box = srs(), today = dayNum();
    lesson.cards.forEach(function (c) { var k = lesson.id + ':' + c.id; if (!box[k]) box[k] = [0, today + 1]; });
  }
  function srsMark(key, good) {
    var box = srs(), r = box[key] || [0, 0], b = good ? Math.min(r[0] + 1, SRS_GAP.length - 1) : 0;
    box[key] = [b, dayNum() + (good ? SRS_GAP[r[0]] : 1)];
  }
  function cardByKey(k) {
    var p = k.split(':'), s = A.lesson(p[0]);
    var c = s && s.cards.filter(function (q) { return q.id === p[1]; })[0];
    return c ? { s: s, c: c, key: k } : null;
  }
  function due() {
    var box = srs(), today = dayNum();
    return Object.keys(box).filter(function (k) { return box[k][1] <= today; })
      .sort(function (a, b) { return box[a][1] - box[b][1] || box[a][0] - box[b][0]; })
      .map(cardByKey).filter(Boolean);
  }

  /* ── урок: шаги и статус ──────────────────────────────────────────── */
  function stepsOf(s) {
    return global.STEPS.filter(function (k) {
      return k === 'read' ? s.story.length : k === 'words' ? s.cards.length : k === 'write' ? s.write.length
           : k === 'task' ? s.tasks.length : k === 'text' ? s.dialog.length : false;
    });
  }
  function stepsDone(s) { var p = S().p[s.id] || {}; return stepsOf(s).filter(function (k) { return !!p[k]; }).length; }
  function nextStepOf(s) { var p = S().p[s.id] || {}; return stepsOf(s).filter(function (k) { return !p[k]; })[0] || null; }
  function full(s) { return stepsDone(s) === stepsOf(s).length; }
  function stats(lv) {
    var all = 0, mine = 0, done = 0;
    lv.lessons.forEach(function (s) { var n = stepsOf(s).length; all += n; mine += stepsDone(s); if (full(s)) done++; });
    return { done: done, total: lv.lessons.length, pct: all ? Math.round(mine / all * 100) : 0 };
  }
  function capOf(s, k) {
    var p = S().p[s.id] || {};
    if (k === 'read') return x('readCap')(s.story.length);
    if (k === 'words') return x('wordsCap')(s.cards.length);
    if (k === 'write') return x('writeCap')(s.write.length);
    if (k === 'task') return p.task ? x('result')(p.task.right, p.task.total) : x('taskCap')(s.tasks.length);
    return x('textCap');
  }

  /* ══════════════════════════════════════════════════════════════════
     ПУТЬ УРОВНЯ (вкладка «Уроки»)
     ══════════════════════════════════════════════════════════════ */
  var SHIFT = [0, 44, 66, 44, 0, -44, -66, -44];

  function strip() {
    var tx = todayXp(), pct = Math.min(1, tx / DAY_GOAL), st = streak();
    return '<div class="z-strip">' +
      '<div class="z-pill' + (st ? ' hot' : '') + '" title="' + esc(x('days')) + '">' + icon('flame', 20) + '<b class="num">' + st + '</b>' +
        '<span>' + esc(x('streak')(st)) + '</span></div>' +
      '<div class="z-pill goal' + (pct >= 1 ? ' done' : '') + '">' +
        '<span class="z-ring" style="--p:' + Math.round(pct * 100) + '"></span>' +
        '<b class="num">' + esc(x('today')(tx, DAY_GOAL)) + '</b><span>' + esc(x('goal')) + '</span></div>' +
      '<div class="z-pill">' + icon('bolt', 20) + '<b class="num">' + (S().xp || 0) + '</b><span>' + esc(x('xpAll')) + '</span></div>' +
    '</div>';
  }
  function reviewRow() {
    var n = due().length, any = Object.keys(srs()).length;
    if (!any) return '';
    return '<button class="z-ck z-rv' + (n ? '' : ' done') + '" id="rvgo">' +
      '<span class="z-ckic">' + icon(n ? 'cards' : 'check', 22) + '</span>' +
      '<span class="grow"><b>' + esc(x('rv')) + '</b><span class="cap">' + esc(x('rvCap')(n)) + '</span></span>' +
      '<span class="chev">' + icon('right', 18) + '</span></button>';
  }

  function current(lv) { return lv.lessons.filter(function (s) { return !full(s); })[0] || null; }
  function ckOpen(lv, n) {
    return lv.lessons.filter(function (s) { return s.n > n - 3 && s.n <= n; })
      .every(function (s) { return !!(S().p[s.id] || {}).task; });
  }
  function shortTitle(q) { return trn(q.title).replace(/\s*[·:—].*$/, ''); }

  function path(lv) {
    if (!lv.lessons.length) return '<div class="z-empty">' + bao('teach') + '<p>' + esc(x('empty')) + '</p></div>';
    var cur = current(lv), html = reviewRow() + '<div class="z-path">', k = 0;
    lv.lessons.forEach(function (s, i) {
      if (i % 3 === 0) {
        var to = Math.min(s.n + 2, lv.lessons[lv.lessons.length - 1].n);
        html += '<div class="z-unit"><span>' + esc(x('unit')(i / 3 + 1)) + '</span><b>' + esc(x('lessonsAB')(s.n, to)) + '</b>' +
          '<i>' + lv.lessons.slice(i, i + 3).map(function (q) { return esc(shortTitle(q)); }).join(' · ') + '</i></div>';
      }
      var n = stepsOf(s).length, d = stepsDone(s), on = cur && cur.id === s.id, ok = full(s);
      html += '<div class="z-row" style="--dx:' + SHIFT[k++ % SHIFT.length] + 'px">' +
        (on ? '<span class="z-tip">' + esc(d ? x('cont') : x('start')) + '</span>' : '') +
        '<button class="z-node' + (ok ? ' done' : '') + (on ? ' on' : '') + '" data-lesson="' + s.id + '" style="--p:' + Math.round(d / n * 100) + '" ' +
          'aria-label="' + esc(x('lessonN')(s.n) + ', ' + title(s)) + '">' +
          '<span class="z-face">' + (ok ? icon('check', 30) : '<b class="num">' + s.n + '</b>') + '</span></button>' +
        '<span class="z-cap"><b>' + esc(title(s)) + '</b><span>' + esc(trn(s.sub)) + '</span></span>' +
      '</div>';
      if (global.CHECKPOINTS.indexOf(s.n) >= 0) {
        var c = (S().p[s.id] || {}).check, open = ckOpen(lv, s.n), pass = c && c.right / c.total >= .8;
        html += '<button class="z-ck' + (pass ? ' done' : '') + (open ? '' : ' off') + '" data-check="' + s.id + '">' +
          '<span class="z-ckic">' + icon(pass ? 'check' : 'flag', 22) + '</span>' +
          '<span class="grow"><b>' + esc(x('ckTitle')(s.n - 2, s.n)) + '</b>' +
          '<span class="cap">' + esc(c ? x('ckBest')(c.right, c.total) : open ? x('ckCap') : x('ckLocked')(s.n - 2, s.n)) + '</span></span>' +
          '<span class="chev">' + icon('right', 18) + '</span></button>';
      }
    });
    return html + '</div>';
  }

  function wirePath(lv) {
    $$('[data-lesson]').forEach(function (b) { b.onclick = function () { sheet(A.lesson(b.getAttribute('data-lesson'))); }; });
    $$('[data-check]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-check'), n = +id.slice(1);
        if (!ckOpen(lv, n)) return A.toast(x('ckLocked')(n - 2, n));
        A.go('#/check/' + id);
      };
    });
    if ($('#rvgo')) $('#rvgo').onclick = function () {
      if (!due().length) return A.toast(x('rvCap')(0));
      A.go('#/review');
    };
    var on = $('.z-node.on');
    if (on && on.scrollIntoView && on.getBoundingClientRect().top > global.innerHeight - 140)
      setTimeout(function () { on.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 80);
  }

  function sheet(s) {
    var p = S().p[s.id] || {}, nx = nextStepOf(s);
    A.openSheet(
      '<span class="chip accent">' + esc(x('lessonN')(s.n)) + '</span>' +
      '<h1 style="margin:12px 0 4px">' + esc(title(s)) + '</h1>' +
      '<p class="sub" style="margin-bottom:16px">' + esc(trn(s.sub)) + '</p>' +
      '<div class="z-steps">' + stepsOf(s).map(function (k) {
        return '<button class="step" data-go="#/lesson/' + s.id + '/' + k + '">' +
          '<span class="smark' + (p[k] ? ' done' : '') + '">' + icon(p[k] ? 'check' : STEP_IC[k], 20) + '</span>' +
          '<span class="grow"><b>' + esc(x(k)) + '</b><span class="cap">' + esc(capOf(s, k)) + '</span></span>' +
          '<span class="chev">' + icon('right', 18) + '</span></button>';
      }).join('') + '</div>' +
      '<button class="btn" data-go="#/lesson/' + s.id + '/' + (nx || 'task') + '">' +
        esc(nx ? (stepsDone(s) ? x('cont') + ': ' + x(nx).toLowerCase() : x('start')) : x('again') + ': ' + x('task').toLowerCase()) + '</button>',
      function (veil, close) {
        Array.prototype.forEach.call(veil.querySelectorAll('[data-go]'), function (b) {
          b.onclick = function () { var to = b.getAttribute('data-go'); close(); setTimeout(function () { A.go(to); }, 0); };
        });
      });
  }

  /* ══════════════════════════════════════════════════════════════════
     ОБЩЕЕ ДЛЯ ШАГОВ
     ══════════════════════════════════════════════════════════════ */
  function top(i, n, ask) {
    return '<div class="z-top"><button class="iconbtn" id="zx" aria-label="' + esc(x('close')) + '"' + (ask ? ' data-ask="1"' : '') + '>' + icon('close', 22) + '</button>' +
      '<div class="z-bar"><i style="transform:scaleX(' + (n ? Math.min(1, i / n) : 0) + ')"></i></div>' +
      '<span class="z-combo" id="zc"></span></div>';
  }
  function wireTop() {
    var b = $('#zx'); if (!b) return;
    b.onclick = function () {
      if (!b.getAttribute('data-ask')) return A.back('#/lessons');
      A.openSheet('<h2 style="margin:0 0 8px">' + esc(x('sure')) + '</h2><p class="sub" style="margin-bottom:20px">' + esc(x('sureCap')) + '</p>' +
        '<button class="btn" id="st">' + esc(x('stay')) + '</button><div class="gap-sm"></div><button class="btn quiet" id="lv">' + esc(x('leave')) + '</button>',
        function (veil, close) {
          veil.querySelector('#st').onclick = close;
          veil.querySelector('#lv').onclick = function () { close(); setTimeout(function () { A.back('#/lessons'); }, 0); };
        });
    };
  }
  function setBar(i, n) { var b = $('.z-bar i'); if (b) b.style.transform = 'scaleX(' + Math.min(1, i / n) + ')'; }

  function finish(s, step, res, extraXp) {
    var p = prog(s.id), first = !p[step];
    if (step === 'task' || step === 'check') {
      if (!p[step] || p[step].right <= res.right) p[step] = { right: res.right, total: res.total };
    } else p[step] = true;
    if (step === 'words') srsAdd(s);
    A.save(); A.syncStep(s.id, step, res && res.right, res && res.total);
    var xp = (first ? XP[step] : Math.ceil(XP[step] / 2)) + (extraXp || 0);
    var g = gain(xp), nx = nextStepOf(s), whole = full(s);
    sfx('win'); A.confetti && A.confetti();
    A.paint(
      '<div class="zl z-fin">' + bao(whole || !res || res.right === res.total ? 'happy' : 'bye', 'pop') +
        '<h1>' + esc(whole ? x('lessonDone') : x('stepDone')) + '</h1>' +
        (res ? '<p class="z-score num">' + esc(x('result')(res.right, res.total)) + '</p>' : '') +
        '<div class="z-gains">' +
          '<span class="z-gain xp">' + icon('bolt', 20) + '<b>' + esc(x('plusXp')(xp)) + '</b></span>' +
          '<span class="z-gain fire">' + icon('flame', 20) + '<b>' + esc(x('streakNow')(streak())) + '</b></span>' +
        '</div>' +
        (g.goal ? '<p class="z-goal">' + icon('check', 18) + esc(x('goalDone')) + '</p>' : '') +
      '</div>' +
      '<div class="dock">' +
        (nx ? '<button class="btn" id="nx">' + esc(x('nextStep')(x(nx).toLowerCase())) + '</button><div class="gap-sm"></div>' : '') +
        '<button class="btn ' + (nx ? 'quiet' : '') + '" data-back="#/lessons">' + esc(x('toLessons')) + '</button>' +
        (step === 'task' ? '<div class="gap-sm"></div><button class="btn quiet" id="more">' + esc(x('plus10')) + '</button>' : '') +
      '</div>', true);
    if ($('#nx')) $('#nx').onclick = function () { location.replace('#/lesson/' + s.id + '/' + nx); };
    if ($('#more')) $('#more').onclick = function () { location.replace('#/lesson/' + s.id + '/more'); };
  }

  /* ══════════════════════════════════════════════════════════════════
     1. ОБЪЯСНЕНИЕ: слайды гида со звуком
     ══════════════════════════════════════════════════════════════ */
  function wordBlock(w, hint, mean) {
    var long = plain(w).length > 14 ? ' long' : plain(w).length > 9 ? ' mid' : '';
    return '<button class="z-hz z-w' + long + '" data-au="' + esc(plain(w)) + '">' +
      '<span class="hz" lang="' + L + '">' + esc(plain(w)) + '</span>' + (hint ? '<span class="py">' + esc(hint) + '</span>' : '') +
      (mean ? '<span class="mean">' + esc(mean) + '</span>' : '') +
      '<span class="mini">' + icon('sound', 16) + '</span></button>';
  }
  function soundBoard(s) {
    return '<div class="z-tones z-sounds">' + s.sounds.map(function (o) {
      return '<button class="z-tone" data-au="' + esc(o.ex) + '">' +
        '<span class="py" lang="' + L + '">' + esc(o.l) + '</span>' +
        '<span class="sm"><span lang="' + L + '">' + esc(o.ex) + '</span>' + (o.hint ? ' · ' + esc(o.hint) : '') + '</span>' +
        '<span class="nm">' + esc(trn(o.name)) + '</span></button>';
    }).join('') + '</div>';
  }
  function tableBlock(rows) {
    return '<div class="z-table">' + rows.map(function (r) {
      var say = plain(r[0] + ' ' + r[1]);
      return '<button class="z-trow" data-au="' + esc(say) + '"><span lang="' + L + '">' + esc(r[0]) + '</span>' +
        '<b lang="' + L + '">' + esc(r[1]) + '</b>' + (r[2] ? '<i>' + esc(trn(r[2])) + '</i>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function scrStory(s) {
    var i = 0;
    function draw() {
      var sl = s.story[i], sh = sl.show || {}, last = i === s.story.length - 1;
      var show = sh.sounds && s.sounds ? soundBoard(s)
        : sh.table ? tableBlock(sh.table)
        : sh.pair ? '<div class="z-pair' + (sh.pair.length === 3 ? ' three' : '') + '">' + sh.pair.map(function (w) { return wordBlock(w[0], w[1]); }).join('') + '</div>'
        : sh.grid ? '<div class="z-grid">' + sh.grid.map(function (w) { return wordBlock(w[0], w[1], trn(w[2])); }).join('') + '</div>'
        : sh.w ? wordBlock(sh.w, sh.hint) : '';
      A.paint(
        '<div class="zl">' + top(i + 1, s.story.length) +
        '<div class="z-scene">' + bao(sl.pose, 'pop') + '<div class="z-say">' + esc(trn(sl.say)) + '</div></div>' +
        (show ? '<div class="z-show">' + show + '</div>' : '') + '</div>' +
        '<div class="dock"><div class="pair">' +
          '<button class="btn quiet" id="pv"' + (i ? '' : ' disabled') + ' aria-label="←">' + icon('left', 20) + '</button>' +
          '<button class="btn" id="nx">' + esc(last ? x('got') : x('next')) + '</button>' +
        '</div></div>', true);
      wireTop(); wireSound();
      if (sh.w) setTimeout(function () { hear(sh.w); }, 350);
      $('#pv').onclick = function () { i--; draw(); };
      $('#nx').onclick = function () { if (!last) { i++; return draw(); } finish(s, 'read'); };
    }
    draw();
  }

  /* ══════════════════════════════════════════════════════════════════
     2. СЛОВА: карточки
     ══════════════════════════════════════════════════════════════ */
  function sizeOf(w) { var n = plain(w).length; return n > 16 ? ' xs' : n > 10 ? ' s' : ''; }
  function faces(c) {
    return '<div class="face"><div class="hz big' + sizeOf(c.w) + '" lang="' + L + '">' + esc(c.w) + '</div>' +
        (c.hint ? '<div class="py">' + esc(c.hint) + '</div>' : '') +
        '<div class="z-sndrow">' + sndBtn(c.w) + sndBtn(c.w, '', true) + '</div><div class="hint">' + esc(x('flip')) + '</div></div>' +
      '<div class="face b"><div class="tr">' + esc(trn(c.mean)) + '</div>' +
        '<div class="hz mid"><span lang="' + L + '">' + esc(c.w) + '</span></div>' +
        (c.ex ? '<div class="z-ex"><span lang="' + L + '">' + esc(c.ex.t) + '</span><i>' + esc(trn(c.ex.tr)) + '</i></div>' : '') +
        sndBtn(c.ex ? c.ex.t : c.w) + '</div>';
  }
  function cardPop(c, onFlip) {
    var veil = document.createElement('div');
    veil.className = 'veil z-fveil';
    veil.innerHTML = '<div class="z-flip" role="button" tabindex="0"><div class="in">' + faces(c) + '</div></div>';
    document.body.appendChild(veil);
    wireSound(veil); hear(c.w);
    var f = veil.querySelector('.z-flip');
    veil.onclick = function (e) {
      if (e.target === veil || f.classList.contains('back')) return veil.remove();
      f.classList.add('back'); sfx('tap'); if (onFlip) onFlip();
    };
  }
  function scrWords(s) {
    var queue = s.cards.slice(), known = 0;
    function draw() {
      if (!queue.length) return finish(s, 'words');
      var c = queue[0];
      A.paint(
        '<div class="zl">' + top(known, s.cards.length) +
        '<div class="z-flip w" id="cd" role="button" tabindex="0"><div class="in">' + faces(c) + '</div></div></div>' +
        '<div class="dock" id="dk"></div>', true);
      wireTop(); wireSound(); hear(c.w);
      var el = $('#cd');
      function open() { return el.classList.contains('back'); }
      function dock() {
        $('#dk').innerHTML = open()
          ? '<div class="pair"><button class="btn quiet" id="no">' + esc(x('oneMore')) + '</button><button class="btn" id="ok">' + esc(x('know')) + '</button></div>'
          : '<button class="btn" id="fl">' + esc(x('show')) + '</button>';
        if ($('#fl')) $('#fl').onclick = turn;
        if ($('#ok')) $('#ok').onclick = function () { sfx('ok'); known++; queue.shift(); draw(); };
        if ($('#no')) $('#no').onclick = function () { queue.push(queue.shift()); draw(); };
      }
      function turn() { if (!open()) { el.classList.add('back'); sfx('tap'); dock(); if (c.ex) setTimeout(function () { hear(c.ex.t); }, 300); } }
      el.onclick = turn;
      el.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(); } };
      dock();
    }
    draw();
  }

  /* ══════════════════════════════════════════════════════════════════
     3. ДИКТАНТ: слушаем слово и пишем его
     Сравнение прощает регистр и знаки препинания на концах. Ошибка только
     в знаках над буквами засчитывается, но ученик видит, где она. Ошибки
     возвращаются в конец один раз. Под полем — кнопки букв, которых нет
     на русской раскладке.
     ══════════════════════════════════════════════════════════════ */
  function norm(t) {
    return plain(t).toLowerCase().replace(/[’`]/g, "'").replace(/[¡¿!?.,;:«»"“”()]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function bare(t) { return norm(t).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/œ/g, 'oe'); }
  function judge(typed, want) {
    if (norm(typed) === norm(want)) {
      var a = plain(typed).replace(/[¡¿!?.,;:]/g, '').trim(), b = plain(want).replace(/[¡¿!?.,;:]/g, '').trim();
      return a === b || !CFG.caseMatters ? 'ok' : 'case';
    }
    return bare(typed) === bare(want) ? 'marks' : 'no';
  }
  function scrWrite(s, deckIn, onEnd) {
    var list = deckIn || s.write.map(function (id) { return s.cards.filter(function (c) { return c.id === id; })[0]; }).filter(Boolean);
    var deck = list.slice(), first = deck.length, i = 0, right = 0, missed = [], again = false;
    function draw() {
      if (i >= deck.length) {
        if (missed.length && !again) { again = true; deck = deck.concat(missed); missed = []; A.toast(x('repeat')); }
        else return onEnd ? onEnd({ right: right, total: first }) : finish(s, 'write', { right: right, total: first }, right === first ? XP.clean : 0);
      }
      var c = deck[i], done = false;
      A.paint(
        '<div class="zl">' + top(Math.min(i, first), first, true) +
        '<h2 class="z-q">' + esc(x('wCap')) + '</h2>' +
        '<div class="z-qbox">' + bao('listen', 'sm') + '<div class="z-qin"><div class="z-sndrow">' + sndBtn(c.w, x('listen')) + sndBtn(c.w, '', true) + '</div>' +
          '<div class="z-qtip">' + esc(trn(c.mean)) + '</div></div></div>' +
        '<input class="z-in" id="tw" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="' + L + '" placeholder="' + esc(x('wPh')) + '">' +
        '<div class="z-keys" aria-label="' + esc(x('wKeys')) + '">' + (CFG.keys || []).map(function (k) {
          return '<button class="z-key" data-k="' + esc(k) + '" lang="' + L + '">' + esc(k) + '</button>'; }).join('') + '</div>' +
        '<button class="z-link" id="ws">' + esc(x('wShow')) + '</button>' +
        '</div><div class="dock z-dock" id="dk"><button class="btn" id="ck" disabled>' + esc(x('check2')) + '</button></div>', true);
      wireTop(); wireSound();
      setTimeout(function () { hear(c.w); }, 250);
      var inp = $('#tw');
      inp.oninput = function () { $('#ck').disabled = !inp.value.trim() || done; };
      inp.onkeydown = function (e) { if (e.key === 'Enter' && !$('#ck').disabled) { e.preventDefault(); check(); } };
      $$('.z-key').forEach(function (b) {
        b.onclick = function () {
          if (done) return;
          var k = b.getAttribute('data-k'), a = inp.selectionStart == null ? inp.value.length : inp.selectionStart, z = inp.selectionEnd == null ? a : inp.selectionEnd;
          inp.value = inp.value.slice(0, a) + k + inp.value.slice(z);
          try { inp.focus(); inp.setSelectionRange(a + k.length, a + k.length); } catch (e) {}
          inp.oninput(); sfx('tap');
        };
      });
      $('#ws').onclick = function () { if (!done) { inp.value = ''; check(true); } };
      $('#ck').onclick = function () { check(); };
      function check(gaveUp) {
        if (done) return; done = true;
        var v = gaveUp ? 'no' : judge(inp.value, c.w), good = v !== 'no';
        if (c.__first === undefined) { c.__first = good; if (good) right++; else missed.push(c); }
        sfx(good ? 'ok' : 'no');
        inp.classList.add(good ? 'ok' : 'no'); inp.readOnly = true;
        setTimeout(function () { hear(c.w); }, 350);
        var note = v === 'marks' ? x('almost') : v === 'case' ? x('caseNote') : v === 'no' ? x('answer') : '';
        $('#dk').className = 'dock z-dock ' + (good ? 'ok' : 'no');
        $('#dk').innerHTML = '<div class="z-fb"><b>' + icon(good ? 'check' : 'close', 20) + esc(good ? x('right') : x('wrong')) + '</b>' +
          (note ? '<span class="z-ans">' + esc(note) + ' <span lang="' + L + '">' + esc(c.w) + '</span></span>' : '') +
          (c.hint ? '<span class="z-why">' + esc(c.hint) + ' — ' + esc(trn(c.mean)) + '</span>' : '') + '</div>' +
          '<button class="btn" id="nx">' + esc(x('next')) + '</button>';
        $('#nx').onclick = function () { i++; draw(); global.scrollTo(0, 0); };
      }
    }
    draw();
  }

  /* ══════════════════════════════════════════════════════════════════
     4. ПРАКТИКА: короткие задания одно за другим
     listen, read, ask, fill, order из урока; pairs и слова собираются сами.
     ══════════════════════════════════════════════════════════════ */
  function opts(q) { return Array.isArray(q.o) ? q.o : (S().lang === 'kk' ? q.o.kk : q.o.ru) || q.o.ru; }

  function pairsItem(cards) {
    var seen = {}, uniq = cards.filter(function (c) { var k = plain(c.w); if (seen[k]) return false; seen[k] = 1; return true; });
    return { kind: 'pairs', cards: shuffle(uniq).slice(0, Math.min(5, uniq.length)) };
  }
  function wordItem(c, pool, kind, keyRef) {
    var others = shuffle(pool.filter(function (y) { return plain(y.w) !== plain(c.w) && trn(y.mean) !== trn(c.mean); })).slice(0, 3);
    var o = shuffle([c].concat(others)), a = o.indexOf(c);
    var why = { ru: c.w + ' — «' + c.mean.ru + '»', kk: c.w + ' — «' + c.mean.kk + '»' };
    var q;
    if (kind === 0) q = { kind: 'listen', say: c.w, q: { ru: T.ru.qListen, kk: T.kk.qListen }, o: o.map(function (y) { return y.w; }), a: a, why: why };
    else if (kind === 1) q = { kind: 'read', w: c.w, hint: c.hint, q: { ru: T.ru.qMean, kk: T.kk.qMean },
      o: { ru: o.map(function (y) { return y.mean.ru; }), kk: o.map(function (y) { return y.mean.kk; }) }, a: a, why: why };
    else q = { kind: 'ask', q: { ru: T.ru.qSay + ' «' + c.mean.ru + '»?', kk: '«' + c.mean.kk + '» — ' + T.kk.qSay + '?' },
      o: o.map(function (y) { return y.w; }), a: a, why: why };
    if (keyRef) q.srs = keyRef;
    return q;
  }
  function wordItems(s, n) {
    var out = [];
    for (var k = 0; k < n && s.cards.length > 3; k++) out.push(wordItem(s.cards[Math.floor(Math.random() * s.cards.length)], s.cards, k % 3));
    return out;
  }
  /* два слова из прошлых уроков в каждую практику: чередование и повторение */
  function olderItems(s, n) {
    var older = [];
    global.COURSE.levels.forEach(function (l) { l.lessons.forEach(function (q) { if (q.id !== s.id && (S().p[q.id] || {}).words) older = older.concat(q.cards); }); });
    if (older.length < 4) return [];
    return shuffle(older).slice(0, n).map(function (c, k) { return wordItem(c, older, k % 3); });
  }

  function practice(cfg) {
    var deck = cfg.deck.slice(), first = deck.length, i = 0, right = 0, combo = 0, missed = [], again = false;

    function draw() {
      if (i >= deck.length) {
        if (cfg.requeue && missed.length && !again) { again = true; deck = deck.concat(missed); missed = []; A.toast(x('repeat')); }
        else return end();
      }
      var q = deck[i];
      A.paint('<div class="zl">' + top(Math.min(i, first), first, true) + '<div id="qa"></div></div><div class="dock z-dock" id="dk"></div>', true);
      wireTop();
      $('#zc').innerHTML = combo >= 3 ? icon('flame', 16) + combo : '';
      if (q.kind === 'pairs') return drawPairs(q);
      drawChoice(q);
    }

    function lead(q) {
      if (q.q) return trn(q.q);
      return q.kind === 'listen' ? x('qListen') : q.kind === 'read' ? x('qMean') : q.kind === 'fill' ? x('qFill') : q.kind === 'order' ? x('order') : '';
    }

    function drawChoice(q) {
      var done = false, list = q.kind === 'order' ? null : opts(q);
      var big = q.kind === 'listen' || q.kind === 'ask' || q.kind === 'fill';
      var au = q.kind === 'listen' ? q.say : null;
      var gap = q.kind === 'fill' ? '<div class="z-qhz z-gap" lang="' + L + '">' + esc(q.t).replace(/_{2,}/, '<span class="z-blank">&nbsp;</span>') + '</div>' : '';
      $('#qa').innerHTML =
        '<h2 class="z-q">' + esc(lead(q)) + '</h2>' +
        '<div class="z-qbox">' + bao(q.pose || (au ? 'listen' : 'teach'), 'sm') + '<div class="z-qin">' +
          (au ? '<div class="z-sndrow">' + sndBtn(au, x('listen')) + sndBtn(au, '', true) + '</div>' : '') +
          (q.w ? '<button class="z-qhz z-qw" data-au="' + esc(plain(q.w)) + '" lang="' + L + '">' + esc(q.w) + ' ' + icon('sound', 18) + '</button>' + (q.hint ? '<div class="z-qpy">' + esc(q.hint) + '</div>' : '') : '') +
          gap +
          (!au && !q.w && !gap ? '<div class="z-qtip">' + esc(q.kind === 'order' ? x('order') : '') + '</div>' : '') +
        '</div></div>' +
        (list ? '<div class="z-opts' + (big ? ' tl' : '') + '" id="op">' + list.map(function (o, k) {
            return '<button class="z-opt" data-k="' + k + '"' + (big ? ' lang="' + L + '"' : '') + '>' + esc(o) + '</button>'; }).join('') + '</div>'
              : '<div id="ord"></div>');
      wireSound($('#qa'));
      if (au) setTimeout(function () { hear(au); }, 250);
      if (q.w) setTimeout(function () { hear(q.w); }, 250);
      var pick = null;
      $('#dk').innerHTML = '<button class="btn" id="ck" disabled>' + esc(x('check2')) + '</button>';
      if (list) {
        $$('#op .z-opt').forEach(function (b) {
          b.onclick = function () {
            if (done) return;
            pick = +b.getAttribute('data-k'); sfx('tap');
            if (big && q.kind !== 'listen') hear(list[pick]);
            $$('#op .z-opt').forEach(function (o) { o.classList.toggle('pick', o === b); });
            $('#ck').disabled = false;
          };
        });
        $('#ck').onclick = function () {
          done = true;
          $$('#op .z-opt').forEach(function (o, n) { o.classList.add(n === q.a ? 'ok' : n === pick ? 'no' : 'mute'); });
          if (q.kind === 'fill') setTimeout(function () { hear(q.t.replace(/_{2,}/, list[q.a])); }, 400);
          verdict(q, pick === q.a, list[q.a]);
        };
      } else {
        $('#ord').appendChild(orderBox(q, function (v) { pick = v; if (!done) $('#ck').disabled = !v; }));
        $('#ck').onclick = function () {
          done = true;
          var good = !!pick && pick.map(function (k) { return q.tiles[k]; }).join(' ') === q.tiles.join(' ');
          $('#ord .z-order').classList.add(good ? 'ok' : 'no');
          verdict(q, good, q.tiles.join(' '));
        };
      }
    }

    function orderBox(q, onDone) {
      var pool = shuffle(q.tiles.map(function (t0, k) { return { t: t0, k: k }; })), line = [];
      if (q.tiles.length > 1 && pool.map(function (p) { return p.t; }).join() === q.tiles.join()) pool.push(pool.shift());
      var box = document.createElement('div');
      box.className = 'z-order';
      function draw0() {
        box.innerHTML = '<div class="line">' + line.map(function (p, n) { return '<button class="z-tile in" data-n="' + n + '" lang="' + L + '">' + esc(p.t) + '</button>'; }).join('') + '</div>' +
          '<div class="pool">' + pool.map(function (p, n) { return '<button class="z-tile" data-p="' + n + '" lang="' + L + '">' + esc(p.t) + '</button>'; }).join('') + '</div>';
        Array.prototype.forEach.call(box.querySelectorAll('[data-p]'), function (b) {
          b.onclick = function () { if (box.classList.contains('ok') || box.classList.contains('no')) return; line.push(pool.splice(+b.getAttribute('data-p'), 1)[0]); sfx('tap'); draw0(); onDone(pool.length ? null : line.map(function (p) { return p.k; })); };
        });
        Array.prototype.forEach.call(box.querySelectorAll('[data-n]'), function (b) {
          b.onclick = function () { if (box.classList.contains('ok') || box.classList.contains('no')) return; pool.push(line.splice(+b.getAttribute('data-n'), 1)[0]); draw0(); onDone(null); };
        });
      }
      draw0();
      return box;
    }

    function drawPairs(q) {
      var left = shuffle(q.cards), rightCol = shuffle(q.cards), sel = null, got = 0, miss = 0;
      $('#qa').innerHTML = '<h2 class="z-q">' + esc(x('match')) + '</h2>' +
        '<div class="z-pairs"><div>' + left.map(function (c, n) { return '<button class="z-opt" data-l="' + n + '" data-id="' + esc(plain(c.w)) + '" lang="' + L + '">' + esc(c.w) + '</button>'; }).join('') + '</div>' +
        '<div>' + rightCol.map(function (c, n) { return '<button class="z-opt" data-r="' + n + '" data-id="' + esc(plain(c.w)) + '">' + esc(trn(c.mean)) + '</button>'; }).join('') + '</div></div>';
      $('#dk').innerHTML = '';
      function click(b) {
        if (b.classList.contains('ok')) return;
        var side = b.hasAttribute('data-l') ? 'l' : 'r';
        if (side === 'l') hear(b.getAttribute('data-id'));
        if (!sel || sel.side === side) {
          $$('.z-pairs .z-opt.pick').forEach(function (o) { o.classList.remove('pick'); });
          sel = { side: side, b: b }; b.classList.add('pick'); return;
        }
        var a = sel.b;
        a.classList.remove('pick'); sel = null;
        if (a.getAttribute('data-id') === b.getAttribute('data-id')) {
          a.classList.add('ok'); b.classList.add('ok'); sfx('ok');
          if (++got === q.cards.length) verdict(q, miss === 0, null);
        } else {
          miss++; sfx('no'); a.classList.add('no'); b.classList.add('no');
          setTimeout(function () { a.classList.remove('no'); b.classList.remove('no'); }, 450);
        }
      }
      $$('.z-pairs .z-opt').forEach(function (b) { b.onclick = function () { click(b); }; });
    }

    function verdict(q, good, ans) {
      if (q.__first === undefined) {
        q.__first = good; if (good) right++; else if (cfg.requeue) missed.push(q);
        if (q.srs) srsMark(q.srs, good);
      }
      combo = good ? combo + 1 : 0;
      sfx(good ? 'ok' : 'no');
      if (q.kind === 'order') setTimeout(function () { hear(q.tiles.join(' ')); }, 450);
      var why = q.why ? trn(q.why) : '';
      $('#dk').className = 'dock z-dock ' + (good ? 'ok' : 'no');
      $('#dk').innerHTML =
        '<div class="z-fb"><b>' + icon(good ? 'check' : 'close', 20) + esc(good ? x('right') : x('wrong')) + '</b>' +
          (!good && ans && q.kind !== 'pairs' ? '<span class="z-ans">' + esc(x('answer')) + ' <span' + (q.kind === 'read' ? '' : ' lang="' + L + '"') + '>' + esc(ans) + '</span></span>' : '') +
          (why ? '<span class="z-why">' + esc(why) + '</span>' : '') + '</div>' +
        '<button class="btn" id="nx">' + esc(x('next')) + '</button>';
      $('#nx').onclick = function () { i++; setBar(Math.min(i, first), first); draw(); global.scrollTo(0, 0); };
    }

    function end() {
      var res = { right: right, total: first };
      deck.forEach(function (q) { delete q.__first; });
      if (cfg.step === 'extra' || cfg.step === 'review') {
        var add = cfg.step === 'review' ? XP.review : XP.extra, g = gain(add);
        A.save(); A.sync();
        sfx('win');
        A.paint('<div class="zl z-fin">' + bao(right === first ? 'happy' : 'bye', 'pop') +
          '<h1>' + esc(cfg.step === 'review' ? x('rvDone') : x('result')(right, first)) + '</h1>' +
          (cfg.step === 'review' ? '<p class="z-score">' + esc(x('result')(right, first)) + '. ' + esc(x('rvNext')) + '</p>' : '') +
          '<div class="z-gains"><span class="z-gain xp">' + icon('bolt', 20) + '<b>' + esc(x('plusXp')(add)) + '</b></span></div>' +
          (g.goal ? '<p class="z-goal">' + icon('check', 18) + esc(x('goalDone')) + '</p>' : '') + '</div>' +
          '<div class="dock">' + (cfg.step === 'extra' ? '<button class="btn" id="more">' + esc(x('plus10')) + '</button><div class="gap-sm"></div>' : '') +
          '<button class="btn' + (cfg.step === 'extra' ? ' quiet' : '') + '" data-back="#/lessons">' + esc(x('toLessons')) + '</button></div>', true);
        if ($('#more')) $('#more').onclick = function () { extra(cfg.s); };
        return;
      }
      if (cfg.step === 'check') return checkEnd(cfg.s, res);
      finish(cfg.s, 'task', res, right === first ? XP.clean : 0);
    }
    draw();
  }

  function scrTask(s) {
    var deck = shuffle(s.tasks).concat(olderItems(s, 2));
    if (s.cards.length >= 4) deck.splice(Math.min(4, deck.length), 0, pairsItem(s.cards));
    practice({ s: s, step: 'task', deck: deck, requeue: true });
  }
  function extra(s) {
    var deck = wordItems(s, 8), orders = s.tasks.filter(function (q) { return q.kind === 'order' || q.kind === 'fill'; });
    if (orders.length) deck.push(orders[Math.floor(Math.random() * orders.length)]);
    deck.splice(3, 0, pairsItem(s.cards));
    practice({ s: s, step: 'extra', deck: deck, requeue: true });
  }
  function review() {
    var list = due().slice(0, 12);
    if (!list.length) {
      A.paint('<div class="zl">' + top(0, 1) + '<div class="z-empty">' + bao('teach') + '<p>' + esc(x('rvNone')) + '</p></div></div>', true);
      return wireTop();
    }
    var pool = []; global.COURSE.levels.forEach(function (l) { l.lessons.forEach(function (q) { pool = pool.concat(q.cards); }); });
    var deck = list.map(function (r, k) { return wordItem(r.c, pool, k % 3, r.key); });
    practice({ s: list[0].s, step: 'review', deck: deck, requeue: true });
  }

  /* ── проверка раздела ─────────────────────────────────────────────── */
  function lessonsOfCheck(s) {
    var lv = A.level(), out = [];
    global.COURSE.levels.forEach(function (l) { l.lessons.forEach(function (q) { if (q.id === s.id) lv = l; }); });
    lv.lessons.forEach(function (q) { if (q.n > s.n - 3 && q.n <= s.n) out.push(q); });
    return out;
  }
  function scrCheck(s) {
    var ls = lessonsOfCheck(s), deck = [];
    ls.forEach(function (q) { deck = deck.concat(shuffle(q.tasks.filter(function (t0) { return t0.kind !== 'order'; })).slice(0, 3)); });
    ls.forEach(function (q) { var o = shuffle(q.tasks.filter(function (t0) { return t0.kind === 'order'; }))[0]; if (o) deck.push(o); });
    deck = shuffle(deck);
    var cards = []; ls.forEach(function (q) { cards = cards.concat(q.cards); });
    deck.splice(5, 0, pairsItem(cards));
    practice({ s: s, step: 'check', deck: deck, requeue: false });
  }
  function checkEnd(s, res) {
    var p = prog(s.id), best = p.check, pass = res.right / res.total >= .8, first = !best || best.right / best.total < .8;
    if (!best || best.right <= res.right) p.check = { right: res.right, total: res.total };
    A.save(); A.syncStep(s.id, 'check', res.right, res.total);
    var xp = pass && first ? XP.check : 5, g = gain(xp);
    sfx(pass ? 'win' : 'no'); if (pass && A.confetti) A.confetti();
    A.paint('<div class="zl z-fin">' + bao(pass ? 'happy' : 'oops', 'pop') +
      '<h1>' + esc(pass ? x('ckPass') : x('result')(res.right, res.total)) + '</h1>' +
      '<p class="z-score">' + esc(pass ? x('result')(res.right, res.total) : x('ckFail')) + '</p>' +
      '<div class="z-gains"><span class="z-gain xp">' + icon('bolt', 20) + '<b>' + esc(x('plusXp')(xp)) + '</b></span>' +
        '<span class="z-gain fire">' + icon('flame', 20) + '<b>' + esc(x('streakNow')(streak())) + '</b></span></div>' +
      (g.goal ? '<p class="z-goal">' + icon('check', 18) + esc(x('goalDone')) + '</p>' : '') + '</div>' +
      '<div class="dock">' + (pass ? '' : '<button class="btn" id="ag">' + esc(x('again')) + '</button><div class="gap-sm"></div>') +
        '<button class="btn' + (pass ? '' : ' quiet') + '" data-back="#/lessons">' + esc(x('toLessons')) + '</button></div>', true);
    if ($('#ag')) $('#ag').onclick = function () { scrCheck(s); };
  }

  /* ══════════════════════════════════════════════════════════════════
     5. ДИАЛОГ
     who: g — гид, a и b — герои из CFG.people. Реплики справа у b.
     ══════════════════════════════════════════════════════════════ */
  function scrDialog(s) {
    var seen = {}, keys = [];
    s.dialog.forEach(function (l) { if (l.t) l.t.replace(/\[[^\]|]+\|([^\]]+)\]/g, function (_, k) { if (keys.indexOf(k) < 0) keys.push(k); }); });
    function mark(t) {
      var out = '', last = 0, re = /\[([^\]|]+)\|([^\]]+)\]/g, m;
      while ((m = re.exec(t))) {
        out += esc(t.slice(last, m.index)) + '<button class="z-rw' + (seen[m[2]] ? ' seen' : '') + '" data-w="' + esc(m[2]) + '">' + esc(m[1]) + '</button>';
        last = re.lastIndex;
      }
      return out + esc(t.slice(last));
    }
    function who(l) {
      if (l.who === 'g') return { name: x('guide'), ava: bao('greet', 'z-ava') };
      var p = (CFG.people || {})[l.who] || { name: { ru: l.who, kk: l.who }, ini: '?', bg: '#ddd' };
      return { name: trn(p.name), ava: '<span class="z-ava pp" style="background:' + p.bg + '">' + face('hero', p) + '</span>' };
    }
    function line(l) {
      if (l.note) return '<div class="z-note">' + esc(trn(l.note)) + '</div>';
      var w = who(l);
      return '<div class="z-msg ' + (l.who === 'b' ? 'li' : esc(l.who)) + '"><div class="z-who">' + w.ava + '<span>' + esc(w.name) + '</span></div>' +
        '<div class="z-mb"><div class="hz" lang="' + L + '">' + mark(l.t) + '</div>' +
        '<div class="tr">' + esc(trn(l.tr)) + '</div><div class="z-sndrow">' + sndBtn(l.t) + sndBtn(l.t, '', true) + '</div></div></div>';
    }
    function draw() {
      var y = global.scrollY || 0, n = keys.filter(function (k) { return seen[k]; }).length;
      A.paint('<div class="zl">' + top(n, keys.length || 1) +
        '<div class="vcap">' + esc(x('tapWord')) + '</div>' +
        '<div class="z-chat">' + s.dialog.map(line).join('') + '</div>' +
        (keys.length ? '<div class="z-count">' + esc(x('seen')(n, keys.length)) + '</div>' : '') + '</div>' +
        '<div class="dock"><button class="btn" id="ok">' + esc(x('readDone')) + '</button></div>', true);
      global.scrollTo(0, y);
      wireTop(); wireSound();
      $$('[data-w]').forEach(function (b) {
        b.onclick = function () {
          var k = b.getAttribute('data-w'), c = s.cards.filter(function (q) { return q.id === k; })[0];
          if (!c) return;
          cardPop(c, function () { if (!seen[k]) { seen[k] = true; setTimeout(draw, 650); } });
        };
      });
      $('#ok').onclick = function () { finish(s, 'text'); };
    }
    draw();
  }

  /* ── вход в шаг ───────────────────────────────────────────────────── */
  function screen(id, step) {
    var s = A.lesson(id);
    if (!s) return location.replace('#/lessons');
    if (step === 'read' && s.story.length) return scrStory(s);
    if (step === 'words' && s.cards.length) return scrWords(s);
    if (step === 'write' && s.write.length) return scrWrite(s);
    if (step === 'task' && s.tasks.length) return scrTask(s);
    if (step === 'more' && s.cards.length) return extra(s);
    if (step === 'text' && s.dialog.length) return scrDialog(s);
    location.replace('#/lessons');
  }
  function check(id) {
    var s = A.lesson(id);
    if (!s || global.CHECKPOINTS.indexOf(s.n) < 0) return location.replace('#/lessons');
    scrCheck(s);
  }

  return {
    strip: strip, path: path, wirePath: wirePath, screen: screen, check: check, review: review,
    stats: stats, stepsOf: stepsOf, full: full, streak: streak, todayXp: todayXp, x: x, trn: trn, title: title,
    cardPop: cardPop, face: face, due: due
  };
};
})(window);
