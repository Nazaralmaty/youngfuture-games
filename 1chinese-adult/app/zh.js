/*!
 * 1Chinese · уроки: путь, слайды, слова, письмо иероглифов, практика, диалог,
 * проверки, опыт (XP) и серия дней.
 *
 * Каркас (вход, главная, профиль, роутер) живёт в app.js и отдаёт сюда общее
 * через объект A — так же, как в 1English отдельным файлом живёт «Контроль».
 *
 * Урок — пять шагов по порядку: объяснение (слайды Бао со звуком), слова
 * (карточки), иероглифы (пишем по чертам), практика (короткие задания) и
 * диалог. После уроков 3, 6, 9, 12 — проверка по трём урокам.
 *
 * Прогресс: S.p[id] = { read, words, write, task:{right,total}, text, check:{right,total} }.
 * Опыт: S.xp — всего, S.days — { 'ГГГГ-ММ-ДД': xp за день }. Серия считается
 * по дням, в которые набран хотя бы один XP.
 */
(function (global) {
'use strict';

var T = {
  ru: {
    read:'Объяснение', words:'Слова', write:'Иероглифы', task:'Практика', text:'Диалог', check:'Проверка',
    readCap:function (n) { return n + ' слайдов со звуком'; },
    wordsCap:function (n) { return n + ' карточек'; },
    writeCap:function (s) { return 'Пишем ' + s + ' по чертам'; },
    taskCap:function (n) { return n + ' коротких заданий'; },
    textCap:'Читаем и слушаем', result:function (a, b) { return 'Верно ' + a + ' из ' + b; },
    unit:function (n) { return 'Раздел ' + n; }, lessonsAB:function (a, b) { return 'Уроки ' + a + '–' + b; },
    lessonN:function (n) { return 'Урок ' + n; },
    start:'Начать', cont:'Продолжить', again:'Повторить', next:'Дальше', got:'Понятно', check2:'Проверить',
    toLessons:'К урокам', close:'Закрыть', finish:'Готово',
    streak:function (n) { return n ? n + ' ' + plural(n, 'день', 'дня', 'дней') + ' подряд' : 'Серия не начата'; },
    streakShort:function (n) { return String(n); },
    today:function (a, b) { return a + ' из ' + b + ' XP'; }, total:function (n) { return n + ' XP'; },
    goal:'Цель на день', xpAll:'Всего опыта', days:'Серия',
    plusXp:function (n) { return '+' + n + ' XP'; },
    goalDone:'Цель дня выполнена', streakNow:function (n) { return 'Серия: ' + n + ' ' + plural(n, 'день', 'дня', 'дней'); },
    stepDone:'Шаг пройден', lessonDone:'Урок пройден целиком',
    nextStep:function (s) { return 'Дальше: ' + s; },
    flip:'Нажмите, чтобы перевернуть', show:'Показать перевод', know:'Знаю', oneMore:'Ещё раз',
    tapWord:'Нажмите на выделенное слово, откроется карточка', seen:function (a, b) { return 'Открыто ' + a + ' из ' + b; },
    readDone:'Прочитано',
    li:'Лили', bao:'Бао', both:'Вместе', lao:'Преподаватель',
    order:'Нажимайте на слова по порядку',
    right:'Правильно!', wrong:'Не совсем.', answer:'Правильный ответ:',
    match:'Соедините пары', tone:'Какой тон вы слышите?', listen:'Послушать',
    repeat:'Повторим ошибки', noMist:'Без ошибок', acc:function (n) { return 'Точность ' + n + '%'; },
    plus10:'Ещё 10 заданий', qListen:'Послушайте и выберите иероглифы', qMean:'Что это значит?', qHz:'Как написать',
    wWatch:'Смотрите порядок черт', wTrace:'Обведите по контуру', wFree:'Теперь по памяти',
    wHint:'Пишите пальцем прямо в клетке. Черты идут сверху вниз и слева направо.',
    wStroke:function (a, b) { return 'Черта ' + a + ' из ' + b; },
    wMiss:'Не та черта или не в ту сторону. Посмотрите на подсказку.',
    wClean:'Ни одной ошибки в порядке черт', wSome:function (n) { return 'Ошибок в чертах: ' + n; },
    wReplay:'Показать ещё раз', wGo:'Попробовать самому', wNextCh:'Следующий иероглиф',
    wStrokes:function (n) { return n + ' ' + plural(n, 'черта', 'черты', 'черт'); },
    wNoData:'Не удалось загрузить черты. Проверьте интернет и откройте шаг ещё раз.',
    ckTitle:function (a, b) { return 'Проверка: уроки ' + a + '–' + b; },
    ckCap:'Задания по трём урокам. Наберите 80%, чтобы пройти.',
    ckLocked:function (a, b) { return 'Сначала пройдите практику уроков ' + a + '–' + b; },
    ckPass:'Проверка пройдена', ckFail:'Пока не хватает до 80%. Повторите уроки и попробуйте снова.',
    ckBest:function (a, b) { return 'Лучший результат: ' + a + ' из ' + b; },
    empty:'Этот уровень готовится. Пока откройте «Старт» или «База» на главной.',
    sure:'Выйти из задания?', sureCap:'Прогресс этого захода не сохранится.', stay:'Остаться', leave:'Выйти'
  },
  kk: {
    read:'Түсіндірме', words:'Сөздер', write:'Иероглифтер', task:'Жаттығу', text:'Диалог', check:'Тексеру',
    readCap:function (n) { return n + ' слайд, дыбысымен'; },
    wordsCap:function (n) { return n + ' карточка'; },
    writeCap:function (s) { return s + ' — сызықтап жазамыз'; },
    taskCap:function (n) { return n + ' қысқа тапсырма'; },
    textCap:'Оқимыз және тыңдаймыз', result:function (a, b) { return 'Дұрысы: ' + a + ' / ' + b; },
    unit:function (n) { return n + '-бөлім'; }, lessonsAB:function (a, b) { return a + '–' + b + '-сабақтар'; },
    lessonN:function (n) { return n + '-сабақ'; },
    start:'Бастау', cont:'Жалғастыру', again:'Қайталау', next:'Келесі', got:'Түсінікті', check2:'Тексеру',
    toLessons:'Сабақтарға', close:'Жабу', finish:'Дайын',
    streak:function (n) { return n ? 'Қатарынан ' + n + ' күн' : 'Серия әлі басталмаған'; },
    streakShort:function (n) { return String(n); },
    today:function (a, b) { return a + ' / ' + b + ' XP'; }, total:function (n) { return n + ' XP'; },
    goal:'Күндік мақсат', xpAll:'Жалпы тәжірибе', days:'Серия',
    plusXp:function (n) { return '+' + n + ' XP'; },
    goalDone:'Күндік мақсат орындалды', streakNow:function (n) { return 'Серия: ' + n + ' күн'; },
    stepDone:'Қадам өтілді', lessonDone:'Сабақ толық өтілді',
    nextStep:function (s) { return 'Келесі: ' + s; },
    flip:'Аудару үшін басыңыз', show:'Аудармасын көрсету', know:'Білемін', oneMore:'Тағы бір рет',
    tapWord:'Белгіленген сөзді басыңыз, карточка ашылады', seen:function (a, b) { return 'Ашылғаны: ' + a + ' / ' + b; },
    readDone:'Оқылды',
    li:'Лили', bao:'Бао', both:'Бірге', lao:'Оқытушы',
    order:'Сөздерді ретімен басыңыз',
    right:'Дұрыс!', wrong:'Дұрыс емес.', answer:'Дұрыс жауап:',
    match:'Жұптарын табыңыз', tone:'Қай тонды естіп тұрсыз?', listen:'Тыңдау',
    repeat:'Қателерді қайталаймыз', noMist:'Қатесіз', acc:function (n) { return 'Дәлдік ' + n + '%'; },
    plus10:'Тағы 10 тапсырма', qListen:'Тыңдап, иероглифтерін таңдаңыз', qMean:'Мағынасы қандай?', qHz:'Қалай жазылады',
    wWatch:'Сызықтардың ретін қараңыз', wTrace:'Контур бойымен жүргізіңіз', wFree:'Енді жаттан жазыңыз',
    wHint:'Саусақпен тура торкөзге жазыңыз. Сызықтар жоғарыдан төмен, солдан оңға қарай жүреді.',
    wStroke:function (a, b) { return 'Сызық: ' + a + ' / ' + b; },
    wMiss:'Сызық қате немесе бағыты басқа. Нұсқауға қараңыз.',
    wClean:'Сызық ретінде бірде-бір қате жоқ', wSome:function (n) { return 'Сызықтағы қате: ' + n; },
    wReplay:'Тағы көрсету', wGo:'Өзім жазып көремін', wNextCh:'Келесі иероглиф',
    wStrokes:function (n) { return n + ' сызық'; },
    wNoData:'Сызықтар жүктелмеді. Интернетті тексеріп, қадамды қайта ашыңыз.',
    ckTitle:function (a, b) { return 'Тексеру: ' + a + '–' + b + '-сабақтар'; },
    ckCap:'Үш сабақ бойынша тапсырмалар. Өту үшін 80% жинаңыз.',
    ckLocked:function (a, b) { return 'Алдымен ' + a + '–' + b + '-сабақтардың жаттығуын өтіңіз'; },
    ckPass:'Тексеру өтілді', ckFail:'80%-ға әлі жетпеді. Сабақтарды қайталап, тағы көріңіз.',
    ckBest:function (a, b) { return 'Ең жақсы нәтиже: ' + a + ' / ' + b; },
    empty:'Бұл деңгей дайындалып жатыр. Әзірге басты беттен «Бастау» не «Негіз» деңгейін ашыңыз.',
    sure:'Тапсырмадан шығасыз ба?', sureCap:'Осы жолғы нәтиже сақталмайды.', stay:'Қалу', leave:'Шығу'
  }
};
function plural(n, one, few, many) {
  var a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
}

var DAY_GOAL = 30;
var XP = { read: 10, words: 10, write: 15, task: 15, text: 10, check: 25, extra: 10, clean: 5 };
var STEP_IC = { read: 'play', words: 'cards', write: 'brush', task: 'bolt', text: 'chat' };

global.ZH_UI = function (A) {
  var esc = A.esc, icon = A.icon, $ = A.$, $$ = A.$$;
  function S() { return A.state(); }
  function x(k) { var d = T[S().lang] || T.ru; return d[k] != null ? d[k] : T.ru[k]; }
  function trn(o) { if (o == null) return ''; if (typeof o === 'string') return o; return (S().lang === 'kk' && o.kk) ? o.kk : (o.ru || o.kk || ''); }
  function prog(id) { var s = S(); return s.p[id] || (s.p[id] = {}); }
  function title(s) { return trn(s.title) || x('lessonN')(s.n); }

  /* ── звук ─────────────────────────────────────────────────────────── */
  var player = typeof Audio !== 'undefined' ? new Audio() : null;
  function hear(au, btn) {
    if (!au || !player || S().sound === false) return;
    try { player.pause(); player.src = 'au/' + au + '.mp3'; var p = player.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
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
  function sndBtn(au, label) {
    return '<button class="z-snd" data-au="' + esc(au) + '" aria-label="' + esc(x('listen')) + '">' + icon('sound', 22) +
      (label ? '<span>' + esc(label) + '</span>' : '') + '</button>';
  }
  function wireSound(root) {
    $$('[data-au]', root).forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); hear(b.getAttribute('data-au'), b); });
    });
  }
  function bao(pose, cls) {
    return '<img class="z-bao ' + (cls || '') + '" src="img/bao-' + (pose || 'teach') + '.png" alt="" draggable="false">';
  }
  function shuffle(a) { return A.shuffle(a.slice()); }

  /* ── опыт и серия ─────────────────────────────────────────────────── */
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function todayXp() { return (S().days || {})[dayKey()] || 0; }
  function streak() {
    var days = S().days || {}, d = new Date(), n = 0;
    if (!days[dayKey(d)]) d.setDate(d.getDate() - 1);   /* сегодня ещё не занимались — серия живёт до вечера */
    while (days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function gain(n) {
    var s = S(), k = dayKey(), was = todayXp();
    s.days = s.days || {};
    s.days[k] = (s.days[k] || 0) + n;
    s.xp = (s.xp || 0) + n;
    /* в базу уезжают последние 60 дней — для серии этого хватает */
    var keys = Object.keys(s.days).sort();
    if (keys.length > 60) keys.slice(0, keys.length - 60).forEach(function (q) { delete s.days[q]; });
    A.save(); A.sync();
    return { xp: n, goal: was < DAY_GOAL && was + n >= DAY_GOAL };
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
    if (k === 'write') return x('writeCap')(s.write.map(function (w) { return w.ch; }).join(' '));
    if (k === 'task') return p.task ? x('result')(p.task.right, p.task.total) : x('taskCap')(s.tasks.length);
    return x('textCap');
  }

  /* ══════════════════════════════════════════════════════════════════
     ПУТЬ УРОВНЯ (вкладка «Уроки»)
     Плашка с серией и целью дня, затем разделы по три урока. Урок —
     кружок на дорожке, после каждого раздела — проверка.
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

  function current(lv) { return lv.lessons.filter(function (s) { return !full(s); })[0] || null; }

  function ckOpen(lv, n) {
    return lv.lessons.filter(function (s) { return s.n > n - 3 && s.n <= n; })
      .every(function (s) { return !!(S().p[s.id] || {}).task; });
  }

  function path(lv) {
    if (!lv.lessons.length) return '<div class="z-empty">' + bao('teach') + '<p>' + esc(x('empty')) + '</p></div>';
    var cur = current(lv), html = '<div class="z-path">', k = 0;
    lv.lessons.forEach(function (s, i) {
      if (i % 3 === 0) {
        var to = Math.min(s.n + 2, lv.lessons[lv.lessons.length - 1].n);
        html += '<div class="z-unit"><span>' + esc(x('unit')(i / 3 + 1)) + '</span><b>' + esc(x('lessonsAB')(s.n, to)) + '</b>' +
          '<i>' + lv.lessons.slice(i, i + 3).map(function (q) { return esc(trn(q.title).replace(/[\s·]*[一-鿿].*$/, '')); }).join(' · ') + '</i></div>';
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
     Шаг идёт на весь экран: сверху крестик и полоска прогресса, снизу
     кнопка. Выход посреди шага переспрашивает.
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

  /* Шаг закончен: отметка, база, опыт и экран итога с кнопкой на следующий шаг. */
  function finish(s, step, res, extraXp) {
    var p = prog(s.id), first = !p[step];
    if (step === 'task' || step === 'check') {
      if (!p[step] || p[step].right <= res.right) p[step] = { right: res.right, total: res.total };
    } else p[step] = true;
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
     1. ОБЪЯСНЕНИЕ: слайды Бао со звуком
     ══════════════════════════════════════════════════════════════ */
  function hanziBlock(hz, py, au, mean) {
    return '<button class="z-hz" data-au="' + esc(au) + '">' +
      '<span class="hz" lang="zh">' + esc(hz) + '</span><span class="py">' + esc(py) + '</span>' +
      (mean ? '<span class="mean">' + esc(mean) + '</span>' : '') +
      '<span class="mini">' + icon('sound', 16) + '</span></button>';
  }
  function toneBoard(s) {
    return '<div class="z-tones">' + s.tones.map(function (o, k) {
      return '<button class="z-tone t' + (k + 1) + '" data-au="' + esc(o.au) + '">' +
        '<svg viewBox="0 0 64 52" class="contour"><path d="' + esc(o.d) + '"/></svg>' +
        '<span class="py">' + esc(o.py) + '</span>' +
        '<span class="sm"><span lang="zh">' + esc(o.hz) + '</span> · ' + esc(trn(o.mean)) + '</span>' +
        '<span class="nm">' + esc(trn(o.name)) + '</span></button>';
    }).join('') + '</div>';
  }
  function scrStory(s) {
    var i = 0;
    function draw() {
      var sl = s.story[i], sh = sl.show || {}, last = i === s.story.length - 1;
      var show = sh.tones && s.tones ? toneBoard(s)
        : sh.pair ? '<div class="z-pair">' + sh.pair.map(function (w) { return hanziBlock(w[0], w[1], w[2]); }).join('') + '</div>'
        : sh.grid ? '<div class="z-grid">' + sh.grid.map(function (w) { return hanziBlock(w[0], w[1], w[2], trn(w[3])); }).join('') + '</div>'
        : sh.hz ? hanziBlock(sh.hz, sh.py, sh.au) : '';
      A.paint(
        '<div class="zl">' + top(i + 1, s.story.length) +
        '<div class="z-scene">' + bao(sl.pose, 'pop') + '<div class="z-say">' + esc(trn(sl.say)) + '</div></div>' +
        (show ? '<div class="z-show">' + show + '</div>' : '') + '</div>' +
        '<div class="dock"><div class="pair">' +
          '<button class="btn quiet" id="pv"' + (i ? '' : ' disabled') + ' aria-label="←">' + icon('left', 20) + '</button>' +
          '<button class="btn" id="nx">' + esc(last ? x('got') : x('next')) + '</button>' +
        '</div></div>', true);
      wireTop(); wireSound();
      if (sh.au) setTimeout(function () { hear(sh.au); }, 300);
      $('#pv').onclick = function () { i--; draw(); };
      $('#nx').onclick = function () { if (!last) { i++; return draw(); } finish(s, 'read'); };
    }
    draw();
  }

  /* ══════════════════════════════════════════════════════════════════
     2. СЛОВА: карточки
     ══════════════════════════════════════════════════════════════ */
  function faces(c) {
    return '<div class="face"><div class="hz big" lang="zh">' + esc(c.hz) + '</div><div class="py">' + esc(c.py) + '</div>' +
        sndBtn(c.au) + '<div class="hint">' + esc(x('flip')) + '</div></div>' +
      '<div class="face b"><div class="tr">' + esc(trn(c.mean)) + '</div>' +
        '<div class="hz mid"><span lang="zh">' + esc(c.hz) + '</span> · ' + esc(c.py) + '</div>' + sndBtn(c.au) + '</div>';
  }
  function cardPop(c, onFlip) {
    var veil = document.createElement('div');
    veil.className = 'veil z-fveil';
    veil.innerHTML = '<div class="z-flip" role="button" tabindex="0"><div class="in">' + faces(c) + '</div></div>';
    document.body.appendChild(veil);
    wireSound(veil); hear(c.au);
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
      wireTop(); wireSound(); hear(c.au);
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
      function turn() { if (!open()) { el.classList.add('back'); sfx('tap'); dock(); } }
      el.onclick = turn;
      el.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(); } };
      dock();
    }
    draw();
  }

  /* ══════════════════════════════════════════════════════════════════
     3. ИЕРОГЛИФЫ: письмо по чертам
     Для каждого знака три подхода: смотрим анимацию, обводим по контуру,
     пишем по памяти. Проверяет hanzi-writer: черту не в том порядке или
     не в ту сторону он не засчитывает и после двух промахов подсвечивает.
     ══════════════════════════════════════════════════════════════ */
  function loadScript(src) {
    return new Promise(function (ok, fail) {
      if (document.querySelector('script[data-src="' + src + '"]')) return ok();
      var el = document.createElement('script');
      el.src = src; el.async = true; el.setAttribute('data-src', src);
      el.onload = function () { ok(); }; el.onerror = function () { el.remove(); fail(new Error(src)); };
      document.head.appendChild(el);
    });
  }
  function grid() {
    return '<svg class="z-mi" viewBox="0 0 100 100" aria-hidden="true">' +
      '<rect x="1" y="1" width="98" height="98" rx="6"/>' +
      '<path d="M50 1V99M1 50H99M1 1 99 99M99 1 1 99"/></svg>';
  }
  function scrWrite(s) {
    var i = 0, misses = 0;
    Promise.all([
      global.HanziWriter ? Promise.resolve() : loadScript('app/vendor/hanzi-writer.min.js'),
      loadScript('app/strokes/' + s.id + '.js')
    ]).then(function () { draw(0); }, function () {
      A.paint('<div class="zl">' + top(0, 1) + '<div class="z-empty">' + bao('oops') + '<p>' + esc(x('wNoData')) + '</p></div></div>', true);
      wireTop();
    });

    function card(w) { return s.cards.filter(function (c) { return c.id === w.card; })[0] || {}; }
    function draw(stage) {
      var w = s.write[i], c = card(w), data = (global.STROKES || {})[w.ch];
      if (!data) return next();
      var n = data.strokes.length, total = s.write.length * 3, step = i * 3 + stage;
      var cap = [x('wWatch'), x('wTrace'), x('wFree')][stage];
      A.paint(
        '<div class="zl">' + top(step, total, true) +
        '<div class="z-wtop"><div><span class="z-wch" lang="zh">' + esc(w.ch) + '</span>' +
          '<span class="z-wmeta"><b>' + esc(c.py || '') + '</b><span>' + esc(c.hz && c.hz !== w.ch ? c.hz + ' · ' : '') + esc(trn(c.mean)) + '</span>' +
          '<span>' + esc(x('wStrokes')(n)) + '</span></span></div>' + (c.au ? sndBtn(c.au) : '') + '</div>' +
        '<div class="z-wcap">' + esc(cap) + '</div>' +
        '<div class="z-pad">' + grid() + '<div id="hw"></div></div>' +
        '<div class="z-wfb" id="fb">' + esc(stage ? x('wHint') : '') + '</div></div>' +
        '<div class="dock" id="dk"></div>', true);
      wireTop(); wireSound();
      var size = Math.min(300, ($('.z-pad').clientWidth || 300));
      var css = getComputedStyle(document.documentElement);
      var ink = (css.getPropertyValue('--ink') || '#0E1B2E').trim(), navy = (css.getPropertyValue('--navy') || '#0A3161').trim();
      var hw = global.HanziWriter.create('hw', w.ch, {
        width: size, height: size, padding: 14,
        showCharacter: false, showOutline: stage < 2,
        strokeColor: ink, radicalColor: navy, outlineColor: 'rgba(120,130,145,.28)',
        drawingColor: navy, drawingWidth: 9, highlightColor: '#E0A21B',
        strokeAnimationSpeed: 1.1, delayBetweenStrokes: 180,
        charDataLoader: function (ch, done) { done(global.STROKES[ch]); }
      });
      if (stage === 0) {
        var play = function () { hw.hideCharacter(); hw.animateCharacter(); };
        play();
        $('#dk').innerHTML = '<div class="pair"><button class="btn quiet" id="rp">' + esc(x('wReplay')) + '</button>' +
          '<button class="btn" id="go">' + esc(x('wGo')) + '</button></div>';
        $('#rp').onclick = play;
        $('#go').onclick = function () { draw(1); };
        return;
      }
      var mine = 0;
      $('#dk').innerHTML = '<button class="btn" disabled>' + esc(x('wStroke')(0, n)) + '</button>';
      hw.quiz({
        showHintAfterMisses: stage === 1 ? 2 : 3, leniency: stage === 1 ? 1.2 : 1, highlightOnComplete: true,
        onMistake: function () { mine++; sfx('no'); $('#fb').className = 'z-wfb no'; $('#fb').textContent = x('wMiss'); },
        onCorrectStroke: function (d) {
          sfx('tap'); $('#fb').className = 'z-wfb'; $('#fb').textContent = '';
          $('#dk .btn').textContent = x('wStroke')(d.strokeNum + 1, n);
        },
        onComplete: function () {
          misses += mine; sfx(mine ? 'tap' : 'ok');
          $('#fb').className = 'z-wfb ' + (mine ? 'no' : 'ok');
          $('#fb').textContent = mine ? x('wSome')(mine) : x('wClean');
          var last = stage === 2 && i === s.write.length - 1;
          $('#dk').innerHTML = '<button class="btn" id="go">' + esc(last ? x('finish') : stage === 2 ? x('wNextCh') : x('next')) + '</button>';
          $('#go').onclick = function () { if (stage === 1) return draw(2); next(); };
        }
      });
    }
    function next() {
      if (++i >= s.write.length) return finish(s, 'write', null, misses ? 0 : XP.clean);
      draw(0);
    }
  }

  /* ══════════════════════════════════════════════════════════════════
     4. ПРАКТИКА: короткие задания одно за другим
     Виды: listen (слушаем, выбираем иероглифы), read (что значит / как
     читается), ask (что сказать), order (собрать фразу), pairs (соединить
     пары), tone (какой тон). Ошибки возвращаются в конце захода.
     ══════════════════════════════════════════════════════════════ */
  function opts(q) { return Array.isArray(q.o) ? q.o : (S().lang === 'kk' ? q.o.kk : q.o.ru) || q.o.ru; }

  function pairsItem(cards) {
    var pick = shuffle(cards).slice(0, Math.min(5, cards.length));
    return { kind: 'pairs', cards: pick };
  }
  function toneItems(s) {
    if (!s.tones || s.tasks.some(function (q) { return q.kind === 'tone'; })) return [];
    return shuffle(s.tones).slice(0, 2).map(function (t0) {
      return { kind: 'tone', au: t0.au, o: s.tones.map(function (t1) { return t1.py; }), a: s.tones.indexOf(t0),
        why: { ru: t0.py + ' — ' + t0.name.ru, kk: t0.py + ' — ' + t0.name.kk } };
    });
  }
  function wordItems(s, n) {
    var cards = s.cards, out = [];
    function others(c) { return shuffle(cards.filter(function (y) { return y !== c && y.hz !== c.hz; })).slice(0, 3); }
    for (var k = 0; k < n && cards.length > 3; k++) {
      var c = cards[Math.floor(Math.random() * cards.length)], o = shuffle([c].concat(others(c))), a = o.indexOf(c);
      var why = { ru: c.hz + ' ' + c.py + ' — «' + c.mean.ru + '»', kk: c.hz + ' ' + c.py + ' — «' + c.mean.kk + '»' };
      var kind = k % 3;
      if (kind === 0) out.push({ kind: 'listen', au: c.au, q: { ru: T.ru.qListen, kk: T.kk.qListen }, o: o.map(function (y) { return y.hz; }), a: a, why: why });
      else if (kind === 1) out.push({ kind: 'read', hz: c.hz, py: c.py, q: { ru: T.ru.qMean, kk: T.kk.qMean },
        o: { ru: o.map(function (y) { return y.mean.ru; }), kk: o.map(function (y) { return y.mean.kk; }) }, a: a, why: why });
      else out.push({ kind: 'ask', q: { ru: T.ru.qHz + ' «' + c.mean.ru + '»?', kk: '«' + c.mean.kk + '» — ' + T.kk.qHz + '?' },
        o: o.map(function (y) { return y.hz; }), a: a, why: why });
    }
    return out;
  }

  function practice(cfg) {
    /* cfg: { s, step: 'task'|'check'|'extra', deck, requeue } */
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
      return q.kind === 'tone' ? x('tone') : q.kind === 'order' ? x('order') : '';
    }

    function drawChoice(q) {
      var done = false, big = q.kind === 'listen' || q.kind === 'ask', list = q.kind === 'order' ? null : opts(q);
      /* в сборке фразы звук — подсказка к ответу, поэтому он звучит после проверки */
      var au = q.kind === 'order' ? null : q.au;
      $('#qa').innerHTML =
        '<h2 class="z-q">' + esc(lead(q)) + '</h2>' +
        '<div class="z-qbox">' + bao(q.pose || (au ? 'listen' : 'teach'), 'sm') + '<div class="z-qin">' +
          (au ? sndBtn(au, x('listen')) : '') +
          (q.hz ? '<div class="z-qhz" lang="zh">' + esc(q.hz) + '</div>' + (q.py ? '<div class="z-qpy">' + esc(q.py) + '</div>' : '') : '') +
          (!au && !q.hz ? '<div class="z-qtip">' + esc(q.kind === 'order' ? x('order') : '') + '</div>' : '') +
        '</div></div>' +
        (list ? '<div class="z-opts' + (big ? ' hz' : '') + (q.kind === 'tone' ? ' tone' : '') + '" id="op">' + list.map(function (o, k) {
            return '<button class="z-opt" data-k="' + k + '"' + (big ? ' lang="zh"' : '') + '>' + esc(o) + '</button>'; }).join('') + '</div>'
              : '<div id="ord"></div>');
      wireSound($('#qa'));
      if (au) setTimeout(function () { hear(au); }, 250);
      var pick = null;
      $('#dk').innerHTML = '<button class="btn" id="ck" disabled>' + esc(x('check2')) + '</button>';
      if (list) {
        $$('#op .z-opt').forEach(function (b) {
          b.onclick = function () {
            if (done) return;
            pick = +b.getAttribute('data-k'); sfx('tap');
            $$('#op .z-opt').forEach(function (o) { o.classList.toggle('pick', o === b); });
            $('#ck').disabled = false;
          };
        });
        $('#ck').onclick = function () {
          done = true;
          $$('#op .z-opt').forEach(function (o, n) { o.classList.add(n === q.a ? 'ok' : n === pick ? 'no' : 'mute'); });
          verdict(q, pick === q.a, list[q.a]);
        };
      } else {
        $('#ord').appendChild(orderBox(q, function (v) { pick = v; if (!done) $('#ck').disabled = !v; }));
        $('#ck').onclick = function () {
          done = true;
          var good = !!pick && pick.map(function (k) { return q.tiles[k]; }).join('') === q.tiles.join('');
          $('#ord .z-order').classList.add(good ? 'ok' : 'no');
          verdict(q, good, q.tiles.join(''));
        };
      }
    }

    function orderBox(q, onDone) {
      var pool = shuffle(q.tiles.map(function (t0, k) { return { t: t0, k: k }; })), line = [];
      if (q.tiles.length > 1 && pool.map(function (p) { return p.k; }).join() === q.tiles.map(function (_, k) { return k; }).join()) pool.push(pool.shift());
      var box = document.createElement('div');
      box.className = 'z-order';
      function draw0() {
        box.innerHTML = '<div class="line">' + line.map(function (p, n) { return '<button class="z-tile in" data-n="' + n + '" lang="zh">' + esc(p.t) + '</button>'; }).join('') + '</div>' +
          '<div class="pool">' + pool.map(function (p, n) { return '<button class="z-tile" data-p="' + n + '" lang="zh">' + esc(p.t) + '</button>'; }).join('') + '</div>';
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
        '<div class="z-pairs"><div>' + left.map(function (c) { return '<button class="z-opt" data-l="' + esc(c.id) + '" lang="zh">' + esc(c.hz) + '</button>'; }).join('') + '</div>' +
        '<div>' + rightCol.map(function (c) { return '<button class="z-opt" data-r="' + esc(c.id) + '">' + esc(trn(c.mean)) + '</button>'; }).join('') + '</div></div>';
      $('#dk').innerHTML = '';
      function click(b) {
        if (b.classList.contains('ok')) return;
        var side = b.hasAttribute('data-l') ? 'l' : 'r';
        if (side === 'l') { var c = q.cards.filter(function (y) { return y.id === b.getAttribute('data-l'); })[0]; if (c) hear(c.au); }
        if (!sel || sel.side === side) {
          $$('.z-pairs .z-opt.pick').forEach(function (o) { o.classList.remove('pick'); });
          sel = { side: side, b: b }; b.classList.add('pick'); return;
        }
        var a = sel.b, idA = a.getAttribute('data-l') || a.getAttribute('data-r'), idB = b.getAttribute('data-l') || b.getAttribute('data-r');
        a.classList.remove('pick'); sel = null;
        if (idA === idB) {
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
      if (q.__first === undefined) { q.__first = good; if (good) right++; else if (cfg.requeue) missed.push(q); }
      combo = good ? combo + 1 : 0;
      sfx(good ? 'ok' : 'no');
      if (q.kind === 'order' && q.au) setTimeout(function () { hear(q.au); }, 450);
      var why = q.why ? trn(q.why) : '';
      $('#dk').className = 'dock z-dock ' + (good ? 'ok' : 'no');
      $('#dk').innerHTML =
        '<div class="z-fb"><b>' + icon(good ? 'check' : 'close', 20) + esc(good ? x('right') : x('wrong')) + '</b>' +
          (!good && ans && q.kind !== 'pairs' ? '<span class="z-ans">' + esc(x('answer')) + ' <span lang="zh">' + esc(ans) + '</span></span>' : '') +
          (why ? '<span class="z-why">' + esc(why) + '</span>' : '') + '</div>' +
        '<button class="btn" id="nx">' + esc(x('next')) + '</button>';
      $('#nx').onclick = function () { i++; setBar(Math.min(i, first), first); draw(); global.scrollTo(0, 0); };
    }

    function end() {
      var res = { right: right, total: first };
      deck.forEach(function (q) { delete q.__first; });
      if (cfg.step === 'extra') {
        var g = gain(XP.extra);
        sfx('win');
        A.paint('<div class="zl z-fin">' + bao(right === first ? 'happy' : 'bye', 'pop') + '<h1>' + esc(x('result')(right, first)) + '</h1>' +
          '<div class="z-gains"><span class="z-gain xp">' + icon('bolt', 20) + '<b>' + esc(x('plusXp')(XP.extra)) + '</b></span></div>' +
          (g.goal ? '<p class="z-goal">' + icon('check', 18) + esc(x('goalDone')) + '</p>' : '') + '</div>' +
          '<div class="dock"><button class="btn" id="more">' + esc(x('plus10')) + '</button><div class="gap-sm"></div>' +
          '<button class="btn quiet" data-back="#/lessons">' + esc(x('toLessons')) + '</button></div>', true);
        $('#more').onclick = function () { extra(cfg.s); };
        return;
      }
      if (cfg.step === 'check') return checkEnd(cfg.s, res);
      finish(cfg.s, 'task', res, right === first ? XP.clean : 0);
    }
    draw();
  }

  function scrTask(s) {
    var deck = shuffle(s.tasks).concat(toneItems(s));
    if (s.cards.length >= 4) deck.splice(Math.min(4, deck.length), 0, pairsItem(s.cards));
    practice({ s: s, step: 'task', deck: deck, requeue: true });
  }
  function extra(s) {
    var deck = wordItems(s, 8), orders = s.tasks.filter(function (q) { return q.kind === 'order'; });
    if (orders.length) deck.push(orders[Math.floor(Math.random() * orders.length)]);
    deck.splice(3, 0, pairsItem(s.cards));
    practice({ s: s, step: 'extra', deck: deck, requeue: true });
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
     ══════════════════════════════════════════════════════════════ */
  function scrDialog(s) {
    var seen = {}, keys = [];
    s.dialog.forEach(function (l) { if (l.hz) l.hz.replace(/\[[^\]|]+\|([^\]]+)\]/g, function (_, k) { if (keys.indexOf(k) < 0) keys.push(k); }); });
    function mark(hz) {
      var out = '', last = 0, re = /\[([^\]|]+)\|([^\]]+)\]/g, m;
      while ((m = re.exec(hz))) {
        out += esc(hz.slice(last, m.index)) + '<button class="z-rw' + (seen[m[2]] ? ' seen' : '') + '" data-w="' + esc(m[2]) + '">' + esc(m[1]) + '</button>';
        last = re.lastIndex;
      }
      return out + esc(hz.slice(last));
    }
    function line(l) {
      if (l.note) return '<div class="z-note">' + esc(trn(l.note)) + '</div>';
      var who = l.who, ava = who === 'li' ? '<span class="z-ava li" lang="zh">丽</span>' : who === 'lao' ? '<span class="z-ava lao" lang="zh">师</span>'
        : bao(who === 'both' ? 'happy' : 'greet', 'z-ava');
      return '<div class="z-msg ' + esc(who) + '"><div class="z-who">' + ava + '<span>' + esc(x(who) || who) + '</span></div>' +
        '<div class="z-mb"><div class="hz" lang="zh">' + mark(l.hz) + '</div><div class="py">' + esc(l.py) + '</div>' +
        '<div class="tr">' + esc(trn(l.tr)) + '</div>' + (l.au ? sndBtn(l.au) : '') + '</div></div>';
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
    strip: strip, path: path, wirePath: wirePath, screen: screen, check: check,
    stats: stats, stepsOf: stepsOf, full: full, streak: streak, todayXp: todayXp, x: x, trn: trn, title: title,
    cardPop: cardPop
  };
};
})(window);
