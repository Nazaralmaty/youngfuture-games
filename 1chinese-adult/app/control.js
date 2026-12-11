/*!
 * 1Chinese · раздел «Контроль»: итоговый тест недели, диктанты, эссе и экран куратора.
 *
 * Итоговый тест недели (бывший БЖБ) и диктант стоят после уроков 3, 6, 9, 12 и 14, эссе — на каждый урок
 * с уровня Elementary (содержание — control_data.js). Машина проверяет тест и
 * диктант, куратор читает всё и принимает работу или возвращает её.
 *
 * У работы четыре состояния: нет строки — не начата; submitted — у
 * куратора; returned — вернули с комментарием; accepted — принята. Пока
 * работа не начата или возвращена, ученик её правит, черновик лежит рядом.
 *
 * Хранилище: демо — localStorage; ученик — localStorage + zh_work_submit;
 * кабинет куратора (curator.html) — zh_works и zh_work_review
 * (backend/patch_2026-12-02_control.sql).
 */
(function (global) {
'use strict';

var T = {
  ru: {
    title:'Контроль', points:'Итоговый тест недели', pointsTab:'Тесты недели', essays:'Эссе',
    parts:'тест и диктант', finalT:'Итоговый тест уровня',
    test:'Тест', dict:'Диктант', essay:'Эссе', homework:'Домашняя работа',
    lessons:function (a, b) { return 'Уроки ' + a + '–' + b; }, final:'Итоговый тест уровня',
    finalCap:'Уроки 13–14 и весь уровень', lessonN:function (n) { return 'Урок ' + n; },
    none:'Не начато', draft:'Черновик', submitted:'У куратора', returned:'Доработать', accepted:'Принято',
    sum:function (a, b) { return 'Принято ' + a + ' из ' + b; },
    sumCap:function (w, r) { return [w ? 'у куратора ' + w : '', r ? 'доработать ' + r : ''].filter(Boolean).join(', ') || 'Работы проверяет куратор'; },
    noEssay:'Эссе появятся на уровне Elementary. На Beginner хватает тестов недели и диктантов.',
    reminded:'Куратор ждёт эту работу', fixFirst:'Вернули на доработку',
    testAbout:'Десять вопросов по этим урокам. Ответы видны в конце, после отправки.',
    dictAbout:'Пять предложений. Слушаете и пишете иероглифами, через пиньинь-клавиатуру. Слушать можно сколько угодно раз.',
    start:'Начать', cont:'Продолжить', next:'Дальше', send:'Отправить куратору', redo:'Пройти ещё раз',
    play:'Послушать', slow:'Медленно', type:'Напишите, что услышали',
    noVoice:'На этом устройстве нет китайского голоса, диктант не прозвучит. Откройте страницу в Chrome или Safari на телефоне либо попросите куратора продиктовать.',
    sentence:function (a, b) { return 'Предложение ' + a + ' из ' + b; },
    waiting:'Куратор ещё не смотрел работу. Ответ появится здесь.',
    okNote:'Куратор принял работу.', comment:'Комментарий куратора',
    yourAnswers:'Ваши ответы', answer:'Ответ ученика', right:'Верно', mist:'Ошибки', noMist:'Без ошибок',
    was:'ответ', must:'верно', empty:'пусто', wordsRight:function (a, b) { return 'Верных слов ' + a + ' из ' + b; },
    ansRight:function (a, b) { return 'Верно ' + a + ' из ' + b; },
    plan:'План', useful:'Полезные слова', write:'Пишите здесь, по-китайски: иероглифами или пиньинем',
    size:function (a, b) { return 'Объём от ' + a + ' до ' + b + ' иероглифов'; }, words:'иероглифов', soon:'Тесты и диктанты этого уровня появятся вместе с уроками.',
    less:function (n) { return 'ещё ' + n; }, more:function (n) { return 'лишних ' + n; }, fits:'объём подходит',
    saved:'Черновик сохранён', sent:'Отправлено куратору', back:'К разделу',
    sureSend:'Отправить работу?', sureCap:'После отправки править её нельзя, пока куратор не вернёт.', cancel:'Отмена',
    cTitle:'Работы учеников', all:'Все', due:'Не сдали', remind:'Напомнить', remindedBtn:'Напомнили',
    accept:'Принять', ret:'Вернуть', needComment:'Напишите, что исправить', cPlace:'Комментарий ученику',
    accDone:'Работа принята', retDone:'Работа возвращена', none_c:'Здесь пусто', pick:'Выберите работу в списке',
    allLevels:'Все уровни', allKinds:'Все виды', topic:'Тема', prevComment:'Прошлый комментарий',
    tries:function (n) { return 'попытка ' + n; }, dueCap:'Урок пройден, работа не начата', toList:'К списку',
    reopen:'Изменить решение', homeRow:'Эссе к уроку', me:'вы'
  },
  kk: {
    title:'Бақылау', points:'Апталық қорытынды тест', pointsTab:'Апталық тест', essays:'Эссе',
    parts:'тест пен диктант', finalT:'Деңгейдің қорытынды тесті',
    test:'Тест', dict:'Диктант', essay:'Эссе', homework:'Үй жұмысы',
    lessons:function (a, b) { return a + '–' + b + '-сабақ'; }, final:'Деңгейдің қорытынды тесті',
    finalCap:'13–14-сабақ және бүкіл деңгей', lessonN:function (n) { return n + '-сабақ'; },
    none:'Басталмаған', draft:'Қаралама', submitted:'Кураторда', returned:'Түзету керек', accepted:'Қабылданды',
    sum:function (a, b) { return 'Қабылданды: ' + a + ' / ' + b; },
    sumCap:function (w, r) { return [w ? 'кураторда: ' + w : '', r ? 'түзету керек: ' + r : ''].filter(Boolean).join(', ') || 'Жұмысты куратор тексереді'; },
    noEssay:'Эссе Elementary деңгейінен басталады. Beginner деңгейінде апталық тест пен диктант жеткілікті.',
    reminded:'Куратор бұл жұмысты күтіп отыр', fixFirst:'Түзетуге қайтарылды',
    testAbout:'Осы сабақтар бойынша он сұрақ. Жауаптары жібергеннен кейін көрінеді.',
    dictAbout:'Бес сөйлем. Тыңдап, иероглифпен жазасыз, пиньинь-пернетақта арқылы. Қанша рет тыңдасаңыз да болады.',
    start:'Бастау', cont:'Жалғастыру', next:'Келесі', send:'Кураторға жіберу', redo:'Қайта өту',
    play:'Тыңдау', slow:'Баяу', type:'Естігеніңізді жазыңыз',
    noVoice:'Бұл құрылғыда қытай дауысы жоқ, диктант естілмейді. Бетті телефондағы Chrome не Safari арқылы ашыңыз немесе куратордан оқып беруін сұраңыз.',
    sentence:function (a, b) { return a + '-сөйлем, барлығы ' + b; },
    waiting:'Куратор жұмысты әлі қараған жоқ. Жауабы осы жерде шығады.',
    okNote:'Куратор жұмысты қабылдады.', comment:'Куратордың пікірі',
    yourAnswers:'Жауаптарыңыз', answer:'Оқушының жауабы', right:'Дұрыс', mist:'Қателер', noMist:'Қатесіз',
    was:'жауап', must:'дұрысы', empty:'бос', wordsRight:function (a, b) { return 'Дұрыс сөз: ' + a + ' / ' + b; },
    ansRight:function (a, b) { return 'Дұрыс жауап: ' + a + ' / ' + b; },
    plan:'Жоспар', useful:'Пайдалы сөздер', write:'Осында қытайша жазыңыз: иероглифпен не пиньиньмен',
    size:function (a, b) { return 'Көлемі ' + a + '–' + b + ' иероглиф'; }, words:'иероглиф', soon:'Бұл деңгейдің тесттері мен диктанттары сабақтармен бірге шығады.',
    less:function (n) { return 'тағы ' + n; }, more:function (n) { return 'артығы ' + n; }, fits:'көлемі жеткілікті',
    saved:'Қаралама сақталды', sent:'Кураторға жіберілді', back:'Бөлімге қайту',
    sureSend:'Жұмысты жібереміз бе?', sureCap:'Жібергеннен кейін куратор қайтармайынша өзгерту мүмкін емес.', cancel:'Болдырмау',
    cTitle:'Оқушылардың жұмыстары', all:'Бәрі', due:'Тапсырмаған', remind:'Еске салу', remindedBtn:'Еске салынды',
    accept:'Қабылдау', ret:'Қайтару', needComment:'Нені түзету керегін жазыңыз', cPlace:'Оқушыға пікір',
    accDone:'Жұмыс қабылданды', retDone:'Жұмыс қайтарылды', none_c:'Бұл жерде жұмыс жоқ', pick:'Тізімнен жұмысты таңдаңыз',
    allLevels:'Барлық деңгей', allKinds:'Барлық түрі', topic:'Тақырып', prevComment:'Алдыңғы пікір',
    tries:function (n) { return n + '-әрекет'; }, dueCap:'Сабақ өтілген, жұмыс басталмаған', toList:'Тізімге',
    reopen:'Шешімді өзгерту', homeRow:'Сабақ эссесі', me:'сіз'
  }
};

/* ── чистые функции: их проверяет check_control.mjs ─────────────────── */
var POINTS = [3, 6, 9, 12, 14];
function from(n) { return n === 14 ? 13 : n - 2; }

/* Китайский пишется без пробелов, поэтому сверяем по иероглифам:
   «我喝茶。» → ['我','喝','茶']. Латиница и цифры (WiFi, 8) идут целыми кусками. */
var HAN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
function norm(text) {
  var out = [], buf = '';
  String(text || '').toLowerCase().split('').forEach(function (c) {
    if (HAN.test(c)) { if (buf) { out.push(buf); buf = ''; } out.push(c); }
    else if (/[a-z0-9]/.test(c)) buf += c;
    else if (buf) { out.push(buf); buf = ''; }
  });
  if (buf) out.push(buf);
  return out;
}
/* Сверка по словам: самая длинная общая цепочка. Пропущенное и лишнее видно
   отдельно, поэтому одно забытое слово не валит всё, что после него. */
function diff(expected, typed) {
  var show = norm(expected), a = show, b = norm(typed), i, j, m = [];
  for (i = a.length; i >= 0; i--) {
    m[i] = [];
    for (j = b.length; j >= 0; j--)
      m[i][j] = i === a.length || j === b.length ? 0
        : a[i] === b[j] ? m[i + 1][j + 1] + 1 : Math.max(m[i + 1][j], m[i][j + 1]);
  }
  var out = [], hit = 0, miss = 0, extra = 0;
  i = j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { out.push({ w: show[i], s: 'ok' }); hit++; i++; j++; }
    else if (j >= b.length || (i < a.length && m[i + 1][j] >= m[i][j + 1])) { out.push({ w: show[i], s: 'miss' }); miss++; i++; }
    else { out.push({ w: b[j], s: 'extra' }); extra++; j++; }
  }
  return { parts: out, right: Math.max(0, a.length - Math.max(miss, extra)), total: a.length };
}
/* Объём китайского текста считают в иероглифах. */
function wordCount(text) {
  return String(text || '').split('').filter(function (c) { return HAN.test(c); }).length;
}
global.CONTROL_LIB = { POINTS: POINTS, norm: norm, diff: diff, wordCount: wordCount };

global.CONTROL_UI = function (A) {
  var esc = A.esc, icon = A.icon, $ = A.$, $$ = A.$$;
  function S() { return A.state(); }
  function x(k) { return T[S().lang === 'kk' ? 'kk' : 'ru'][k]; }
  function pre(levelId) { return levelId[0]; }
  function lvOf(lessonId) { return COURSE.levels.filter(function (l) { return pre(l.id) === lessonId[0]; })[0]; }
  function num(lessonId) { return +lessonId.slice(1); }

  /* ── хранилище ─────────────────────────────────────────────────────────
     Три режима, экраны одни и те же:
     • демо (demo.html) — всё в localStorage, с выдуманными учениками;
     • ученик (index.html) — своя копия в localStorage, сдача уходит в базу
       через zh_work_submit; не ушла (нет сети, патч ещё не применён) — лежит
       с пометкой pending и уезжает при следующем открытии;
     • кабинет куратора (curator.html) — только база: работы учеников, которых
       ему отдаёт RLS, ответ через zh_work_review. */
  var MODE = A.cabinet ? 'cabinet' : A.demo ? 'demo' : 'live';
  var DBX = global.DB;
  if (MODE === 'live' && DBX && !DBX.ready && DBX.init) DBX.init();   /* сессия читается раньше app.js */
  /* ключ по ученику: на одном телефоне могут входить двое */
  function key() { return MODE === 'demo' ? '1zh.demo.works' : '1zh.works.' + ((DBX && DBX.userId) || 'local'); }
  var KEY = key(), ME = 'me', WORKS = null;
  function loadWorks() {
    if (MODE === 'cabinet') { WORKS = WORKS || []; return; }
    KEY = key(); WORKS = null;
    try { WORKS = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (!WORKS) { WORKS = MODE === 'demo' && global.DEMO_WORKS ? global.DEMO_WORKS() : []; saveWorks(); }
  }
  function saveWorks() { if (MODE === 'cabinet') return; try { localStorage.setItem(KEY, JSON.stringify(WORKS)); } catch (e) {} }
  loadWorks();

  /* строка zh_works → работа экрана */
  function fromRow(r, who, name) {
    return {
      id: who === ME ? [ME, r.kind, r.lesson].join('-') : r.id, row: r.id, student: who, name: name,
      kind: r.kind, lesson: r.lesson, status: r.status, ans: r.answers || undefined, text: r.body || '',
      right: r.right_count, total: r.total_count, tries: r.tries, comment: r.comment || '', prev: r.prev_comment || '',
      at: Date.parse(r.submitted_at) || Date.now(), checked: r.reviewed_at ? Date.parse(r.reviewed_at) : null
    };
  }
  function push(w) {
    if (MODE !== 'live' || !DBX || !DBX.ready) return;
    DBX.rpc('zh_work_submit', {
      p_kind: w.kind, p_lesson: w.lesson, p_answers: w.ans == null ? null : w.ans, p_body: w.text || null,
      p_right: w.right == null ? null : w.right, p_total: w.total == null ? null : w.total
    }).then(function (r) { w.pending = false; if (r && r.id) w.row = r.id; saveWorks(); })
      .catch(function (e) { console.warn('[control] работа не ушла:', e.message); });
  }
  /* Ученик: забрать свои работы из базы. Ответ куратора приходит только
     отсюда, поэтому база главнее — кроме того, что ещё не уехало. */
  function pullMine() {
    if (MODE !== 'live' || !DBX || !DBX.ready) return Promise.resolve();
    if (key() !== KEY) loadWorks();
    return DBX.rest('zh_works?select=*&student_id=eq.' + DBX.userId).then(function (rows) {
      (rows || []).forEach(function (r) {
        var id = [ME, r.kind, r.lesson].join('-'), w = byId(id);
        if (w && w.pending) return;
        var v = fromRow(r, ME);
        if (w) { var d = w.draft; Object.keys(v).forEach(function (k) { w[k] = v[k]; }); w.draft = d; }
        else WORKS.push(v);
      });
      saveWorks();
    }).catch(function (e) { console.warn('[control] работы не прочитаны:', e.message); })
      .then(function () { WORKS.filter(function (w) { return w.pending; }).forEach(push); });
  }
  /* Кабинет: все работы, которые RLS отдаёт этому куратору, и имена учеников. */
  function pullAll() {
    if (MODE !== 'cabinet' || !DBX || !DBX.ready) return Promise.resolve();
    return Promise.all([
      DBX.rest('zh_works?select=*&order=submitted_at'),
      DBX.rest('zh_students?select=id,name,phone').catch(function () { return []; }),
      DBX.rest('zh_curator_students?select=phone,name').catch(function () { return []; })
    ]).then(function (r) {
      var byPhone = {}, names = {};
      (r[2] || []).forEach(function (c) { if (c.name) byPhone[c.phone] = c.name; });
      (r[1] || []).forEach(function (st) { names[st.id] = st.name || byPhone[st.phone] || st.phone || '—'; });
      WORKS = (r[0] || []).map(function (row) { return fromRow(row, row.student_id, names[row.student_id] || '—'); });
    });
  }

  function byId(id) { return WORKS.filter(function (w) { return w.id === id; })[0]; }
  function find(kind, lesson, who) { return byId([who || ME, kind, lesson].join('-')); }
  function mine(kind, lesson) {
    var w = find(kind, lesson);
    if (!w) {
      w = { id: [ME, kind, lesson].join('-'), student: ME, kind: kind, lesson: lesson, status: 'none', tries: 0 };
      WORKS.push(w);
    }
    return w;
  }
  function nameOf(w) { return w.student === ME ? (S().name || 'Аяжан') : w.name; }
  function submit(w) {
    w.status = 'submitted'; w.at = Date.now(); w.tries = (w.tries || 0) + 1; w.remind = false;
    if (w.comment) { w.prev = w.comment; w.comment = ''; }
    if (MODE === 'live') w.pending = true;
    saveWorks(); push(w);
  }
  function has(levelId) { var p = pre(levelId); return Object.keys(ESSAYS).some(function (k) { return k[0] === p; }); }
  /* Точки контроля есть только у уровней, для которых уже написаны тесты. */
  function pts(p) { return POINTS.filter(function (n) { return CONTROL_POINTS[p + n]; }); }

  /* ── мелочи вида ───────────────────────────────────────────────────── */
  var TONE = { none: '', draft: '', submitted: ' navy', returned: ' accent', accepted: ' ok' };
  function statusOf(w) {
    if (!w || w.status === 'none') return w && w.draft ? 'draft' : 'none';
    return w.status;
  }
  function chip(w) { var s = statusOf(w); return '<span class="chip st' + TONE[s] + '">' + x(s) + '</span>'; }
  /* в демо комментарий бывает парой {ru, kk}, у живого куратора это строка */
  function said(c) { return c && typeof c === 'object' ? A.trn(c) : c || ''; }
  function score(w) {
    if (!w || w.right == null || statusOf(w) === 'none') return '';
    return w.kind === 'dict' ? x('wordsRight')(w.right, w.total) : x('ansRight')(w.right, w.total);
  }
  function day(ts) {
    var d = new Date(ts); function p(n) { return (n < 10 ? '0' : '') + n; }
    return p(d.getDate()) + '.' + p(d.getMonth() + 1) + ', ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function pointName(lesson) {
    var n = num(lesson);
    return n === 14 ? x('final') : x('lessons')(from(n), n);
  }
  function workName(w) {
    return w.kind === 'essay' ? x('essay') + ': ' + (ESSAYS[w.lesson] || {}).title : x(w.kind) + ', ' + pointName(w.lesson).replace(/^./, function (c) { return c.toLowerCase(); });
  }
  var KIC = { test: 'check', dict: 'sound', essay: 'pen' };

  function stepRow(kind, lesson, name, cap) {
    var w = find(kind, lesson), s = statusOf(w);
    return '<button class="step" data-nav="#/control/' + kind + '/' + lesson + '">' +
      '<span class="smark' + (s === 'accepted' ? ' done' : '') + '">' + icon(s === 'accepted' ? 'check' : KIC[kind], 20) + '</span>' +
      '<span class="grow"><b>' + esc(name) + '</b>' + (cap ? '<span class="cap">' + esc(cap) + '</span>' : '') + '</span>' +
      chip(w) + '</button>';
  }

  /* ── ряды в списке уроков ──────────────────────────────────────────── */
  function lessonRow(s) {
    var n = num(s.id);
    if (POINTS.indexOf(n) < 0 || !CONTROL_POINTS[s.id]) return '';
    var a = find('test', s.id), b = find('dict', s.id);
    var bad = [a, b].filter(function (w) { return statusOf(w) === 'returned'; })[0];
    var ok = statusOf(a) === 'accepted' && statusOf(b) === 'accepted';
    /* две «пилюли» — что внутри недели и в каком оно состоянии */
    function pip(k, w) {
      var st = statusOf(w);
      return '<span class="pip ' + st + '">' + (st === 'accepted' ? icon('check', 13) : '<i></i>') + x(k) + '</span>';
    }
    return '<button class="ctrow wk' + (ok ? ' ok' : '') + '" data-nav="#/control/at/' + s.id + '">' +
      '<span class="wkic">' + icon(ok ? 'check' : 'flag', 22) + '</span>' +
      '<span class="grow"><span class="wkeye">' + x('lessons')(from(n), n) + '</span>' +
        '<b>' + x(n === 14 ? 'finalT' : 'points') + '</b>' +
        '<span class="pips">' + pip('test', a) + pip('dict', b) + '</span></span>' +
      (bad ? chip(bad) : '<span class="chev">' + icon('right', 20) + '</span>') + '</button>';
  }
  function homeRow(s) {
    if (!ESSAYS[s.id]) return '';
    return '<div class="sgrp">' + x('homework') + '</div>' + stepRow('essay', s.id, x('homeRow'), ESSAYS[s.id].title);
  }

  /* ══ УЧЕНИК ═════════════════════════════════════════════════════════ */
  var TAB = 'points';
  function screen(parts) {
    wide(false);
    var k = parts[0], id = parts[1];
    if (k === 'test' && CONTROL_POINTS[id]) return scrTest(id);
    if (k === 'dict' && CONTROL_POINTS[id]) return scrDict(id);
    if (k === 'essay' && ESSAYS[id]) return scrEssay(id);
    if (k === 'at') TAB = 'points';
    scrRoot(k === 'at' ? id : null);
  }

  function scrRoot(at) {
    var lv = A.level(), p = pre(lv.id), can = has(lv.id);
    if (!can) TAB = 'points';
    var list = [];
    pts(p).forEach(function (n) { list.push(['test', p + n], ['dict', p + n]); });
    if (can) lv.lessons.forEach(function (s) { if (ESSAYS[s.id]) list.push(['essay', s.id]); });
    if (!list.length) return A.paint('<h1 class="lt" style="margin-top:8px">' + x('title') + '</h1><p class="note">' + x('soon') + '</p>');
    var ws = list.map(function (q) { return find(q[0], q[1]); });
    function cnt(s) { return ws.filter(function (w) { return statusOf(w) === s; }).length; }
    var back = ws.filter(function (w) { return w && (w.status === 'returned' || w.remind); });

    A.paint(
      '<h1 class="lt" style="margin-top:8px">' + x('title') + '</h1>' +
      '<div class="summary"><div class="row2"><b>' + x('sum')(cnt('accepted'), list.length) + '</b>' +
        '<span class="eyebrow">' + lv.code + '</span></div>' +
        '<div class="bar"><i style="width:' + Math.round(cnt('accepted') / list.length * 100) + '%"></i></div>' +
        '<span class="cap" style="margin-top:10px">' + esc(x('sumCap')(cnt('submitted'), cnt('returned'))) + '</span></div>' +
      back.map(function (w) {
        return '<button class="row cfix" data-nav="#/control/' + w.kind + '/' + w.lesson + '">' +
          '<span class="smark hot">' + icon(w.remind ? 'bell' : 'back', 20) + '</span>' +
          '<span class="grow"><b>' + esc(workName(w)) + '</b><span class="cap">' + esc(w.remind && w.status !== 'returned' ? x('reminded') : said(w.comment) || x('fixFirst')) + '</span></span>' +
          '<span class="chev">' + icon('right', 20) + '</span></button>';
      }).join('') +
      (can ? '<div class="seg2 cseg"><button data-tab="points"' + (TAB === 'points' ? ' class="on"' : '') + '>' + x('pointsTab') + '</button>' +
        '<button data-tab="essays"' + (TAB === 'essays' ? ' class="on"' : '') + '>' + x('essays') + '</button></div>' : '') +
      (TAB === 'points'
        ? pts(p).map(function (n) {
            var id = p + n;
            return '<div class="group cgroup" id="pt-' + id + '"><div class="sgrp">' + pointName(id) + '</div>' +
              stepRow('test', id, x('test'), score(find('test', id)) || (n === 14 ? x('finalCap') : '')) +
              stepRow('dict', id, x('dict'), score(find('dict', id))) + '</div>';
          }).join('')
        : '<div class="group cgroup">' + lv.lessons.filter(function (s) { return ESSAYS[s.id]; }).map(function (s) {
            return stepRow('essay', s.id, ESSAYS[s.id].title, x('lessonN')(s.n) + ', ' + s.title);
          }).join('') + '</div>') +
      (can ? '' : '<p class="note">' + x('noEssay') + '</p>'));

    $$('[data-tab]').forEach(function (b) { b.onclick = function () { TAB = b.getAttribute('data-tab'); scrRoot(); }; });
    var el = at && document.getElementById('pt-' + at);
    if (el) el.scrollIntoView({ block: 'center' });
  }

  function note(w) {
    if (w.remind && w.status === 'none') return '<div class="cnote">' + icon('bell', 20) + '<span>' + x('reminded') + '</span></div>';
    if (w.status === 'submitted') return '<div class="cnote">' + icon('clock', 20) + '<span>' + x('waiting') + '</span></div>';
    if (w.status === 'returned' || w.status === 'accepted')
      return '<div class="cnote ' + (w.status === 'accepted' ? 'ok' : 'hot') + '">' + icon(w.status === 'accepted' ? 'check' : 'back', 20) +
        '<span><b>' + (w.comment ? x('comment') : x('okNote')) + '</b>' + (w.comment ? esc(said(w.comment)) : '') + '</span></div>';
    return '';
  }
  function intro(w, about, go) {
    var done = w.status !== 'none';
    A.paint(
      A.head(x(w.kind), '#/control') +
      '<div class="ctop"><span class="cap">' + pointName(w.lesson) + '</span>' + chip(w) + '</div>' +
      note(w) +
      (done ? '<div class="fin"><div class="score num">' + w.right + ' / ' + w.total + '</div>' +
          '<div class="cap">' + (w.kind === 'dict' ? x('wordsRight')(w.right, w.total) : x('ansRight')(w.right, w.total)) + '</div></div>' +
          '<div class="vcap">' + x('yourAnswers') + '</div>' + answers(w)
        : '<div class="rule">' + x(about) + '</div>') +
      (done && w.status !== 'returned' ? '<div class="dock"><button class="btn ghost" data-back="#/control">' + x('back') + '</button></div>'
        : '<div class="dock"><button class="btn" id="go">' + x(done ? 'redo' : w.draft ? 'cont' : 'start') + '</button></div>'), true);
    if ($('#go')) $('#go').onclick = go;
  }
  function confirmSend(go) {
    A.openSheet('<h2 style="margin-bottom:10px">' + x('sureSend') + '</h2><p class="sub" style="margin-bottom:22px">' + x('sureCap') + '</p>' +
      '<button class="btn" id="yes">' + x('send') + '</button><div class="gap-sm"></div><button class="btn quiet" id="no">' + x('cancel') + '</button>',
      function (veil, close) {
        veil.querySelector('#no').onclick = close;
        veil.querySelector('#yes').onclick = function () { close(); go(); };
      });
  }

  /* Разбор отправленной работы: один и тот же у ученика и у куратора. */
  function answers(w) {
    if (w.kind === 'essay') return '<div class="rtext cessay">' + esc(w.text || '').replace(/\n+/g, '<br>') + '</div>';
    var d = CONTROL_POINTS[w.lesson];
    if (w.kind === 'test') return '<div class="group cans">' + d.test.map(function (q, i) {
      var k = (w.ans || [])[i], ok = k === q.a;
      return '<div class="can"><span class="cdot ' + (ok ? 'ok' : 'no') + '">' + icon(ok ? 'check' : 'close', 14) + '</span>' +
        '<span class="grow"><b lang="zh">' + esc(q.q).replace('___', '<u>' + esc(q.opts[q.a]) + '</u>') + '</b>' +
        (q.qPy ? '<span class="cap py">' + esc(q.qPy) + '</span>' : '') +
        (q.q.indexOf('___') < 0 ? '<span class="cap">' + x('must') + ': ' + esc(q.opts[q.a]) + '</span>' : '') +
        (ok ? '' : '<span class="cap no">' + x('was') + ': ' + esc(q.opts[k] || x('empty')) + '</span>') + '</span></div>';
    }).join('') + '</div>';
    return '<div class="group cans">' + d.dict.map(function (s, i) {
      var r = diff(s, (w.ans || [])[i]);
      return '<div class="can"><span class="cdot ' + (r.right === r.total ? 'ok' : 'no') + '">' + icon(r.right === r.total ? 'check' : 'close', 14) + '</span>' +
        '<span class="grow cdiff" lang="zh">' + r.parts.map(function (p) { return '<i class="' + p.s + '">' + esc(p.w) + '</i>'; }).join('') +
        (d.dictPy && d.dictPy[i] ? '<span class="cap py">' + esc(d.dictPy[i]) + '</span>' : '') +
        (r.right === r.total ? '' : '<span class="cap">' + x('was') + ': ' + esc((w.ans || [])[i] || x('empty')) + '</span>') + '</span></div>';
    }).join('') + '</div>';
  }

  /* ── тест недели ───────────────────────────────────────────────────────────── */
  function scrTest(id) {
    var w = mine('test', id), qs = CONTROL_POINTS[id].test, ans, i;
    intro(w, 'testAbout', function () {
      ans = (w.draft || []).slice(); i = Math.min(ans.length, qs.length - 1); draw();
    });
    function draw() {
      var q = qs[i], pick = ans[i];
      A.paint(
        A.head(x('test'), '#/control') + bar(qs.length, i) +
        '<div class="q" lang="zh">' + esc(A.tx(q, 'q')).replace(/___/g, '<span class="gap">___</span>') + '</div>' +
        (q.qPy ? '<div class="qpy">' + esc(q.qPy) + '</div>' : '') +
        '<div class="rows" id="opts" role="radiogroup">' + q.opts.map(function (o, k) {
          return '<button class="opt' + (k === pick ? ' pick' : '') + '" role="radio" aria-checked="' + (k === pick) + '" data-k="' + k + '"><span class="ot" lang="zh">' + esc(o) + '</span>' +
            (q.optsPy && q.optsPy[k] ? '<span class="opy">' + esc(q.optsPy[k]) + '</span>' : '') + '</button>';
        }).join('') + '</div><div class="gap-lg"></div>' +
        '<div class="dock"><button class="btn" id="nx"' + (pick == null ? ' disabled' : '') + '>' + x(i === qs.length - 1 ? 'send' : 'next') + '</button></div>', true);
      $$('#opts .opt').forEach(function (b) {
        b.onclick = function () {
          ans[i] = +b.getAttribute('data-k'); w.draft = ans; saveWorks();
          $$('#opts .opt').forEach(function (o) { var on = o === b; o.classList.toggle('pick', on); o.setAttribute('aria-checked', on); });
          $('#nx').disabled = false;
        };
      });
      $('#nx').onclick = function () {
        if (i < qs.length - 1) { i++; return draw(); }
        confirmSend(function () {
          w.ans = ans; w.draft = null; w.total = qs.length;
          w.right = qs.filter(function (q, k) { return ans[k] === q.a; }).length;
          submit(w); A.toast(x('sent')); scrTest(id);
        });
      };
    }
  }
  function bar(n, i) {
    var s = ''; for (var k = 0; k < n; k++) s += '<i class="' + (k <= i ? 'on' : '') + '"></i>';
    return '<div class="steps" style="margin:0 0 18px">' + s + '</div>';
  }

  /* ── диктант ───────────────────────────────────────────────────────── */
  function voice() {
    try {
      var v = speechSynthesis.getVoices().filter(function (o) { return /^(zh|cmn)/i.test(o.lang); });
      return v.filter(function (o) { return /(zh|cmn)[-_](CN|Hans)/i.test(o.lang); })[0] || v[0] || null;
    } catch (e) { return null; }
  }
  function dictate(text, slow) {
    try {
      var u = new SpeechSynthesisUtterance(text), v = voice();
      if (v) u.voice = v;
      u.lang = 'zh-CN'; u.rate = slow ? .5 : .8;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) {}
  }
  function scrDict(id) {
    var w = mine('dict', id), list = CONTROL_POINTS[id].dict, ans, i;
    intro(w, 'dictAbout', function () {
      ans = (w.draft || []).slice(); i = Math.min(ans.filter(Boolean).length, list.length - 1); draw();
    });
    function draw() {
      A.paint(
        A.head(x('dict'), '#/control') + bar(list.length, i) +
        '<div class="vcap">' + x('sentence')(i + 1, list.length) + '</div>' +
        '<div class="cplay"><button class="btn" id="pl">' + icon('sound', 22) + x('play') + '</button>' +
          '<button class="btn quiet" id="sl">' + x('slow') + '</button></div>' +
        '<div class="cnote hot" id="nv" hidden>' + icon('sound', 20) + '<span>' + x('noVoice') + '</span></div>' +
        '<textarea class="carea short" id="tx" lang="zh" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" ' +
          'aria-label="' + x('type') + '" placeholder="' + x('type') + '">' + esc(ans[i] || '') + '</textarea>' +
        '<div class="dock"><button class="btn" id="nx">' + x(i === list.length - 1 ? 'send' : 'next') + '</button></div>', true);
      var tx = $('#tx'), nx = $('#nx');
      function upd() { nx.disabled = !tx.value.trim(); }
      tx.oninput = function () { ans[i] = tx.value; w.draft = ans; saveWorks(); upd(); };
      upd();
      $('#pl').onclick = function () { dictate(list[i]); };
      $('#sl').onclick = function () { dictate(list[i], true); };
      /* голоса подгружаются не сразу: ждём полторы секунды и говорим честно */
      var nv = $('#nv');
      setTimeout(function () { if (nv.isConnected) nv.hidden = !!voice(); }, 1500);
      nx.onclick = function () {
        if (i < list.length - 1) { i++; return draw(); }
        confirmSend(function () {
          w.ans = ans; w.draft = null; w.right = w.total = 0;
          list.forEach(function (s, k) { var r = diff(s, ans[k]); w.right += r.right; w.total += r.total; });
          submit(w); A.toast(x('sent')); scrDict(id);
        });
      };
    }
  }

  /* ── эссе ──────────────────────────────────────────────────────────── */
  function brief(id) {
    var e = ESSAYS[id], z = ESSAY_SIZE[id[0]];
    return '<div class="card cbrief"><h2>' + esc(e.title) + '</h2><p>' + esc(A.tx(e, 'task')) + '</p>' +
      '<div class="vcap">' + x('plan') + '</div><ol>' + A.tx(e, 'plan').map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      '<span class="cap">' + x('size')(z[0], z[1]) + '</span></div>';
  }
  function scrEssay(id) {
    var w = mine('essay', id), s = A.lesson(id), z = ESSAY_SIZE[id[0]], edit = w.status === 'none' || w.status === 'returned';
    A.paint(
      A.head(x('essay'), '#/control') +
      '<div class="ctop"><span class="cap">' + x('lessonN')(s.n) + ', ' + esc(s.title) + '</span>' + chip(w) + '</div>' +
      note(w) + brief(id) +
      (edit
        ? '<div class="vcap">' + x('useful') + '</div><div class="cwords">' + s.words.map(function (o, k) {
              return '<button class="chip" lang="zh" data-w="' + k + '">' + esc(o.en) + '</button>'; }).join('') + '</div>' +
          '<textarea class="carea" id="tx" lang="zh" aria-label="' + x('essay') + '" placeholder="' + x('write') + '">' + esc(w.draft != null && w.draft !== '' ? w.draft : w.text || '') + '</textarea>' +
          '<div class="ccount"><span id="cn"></span><span id="sv"></span></div>' +
          '<div class="dock still"><button class="btn" id="nx">' + x('send') + '</button></div>'
        : '<div class="vcap">' + x('yourAnswers') + '</div>' + answers(w) +
          '<div class="dock"><button class="btn ghost" data-back="#/control">' + x('back') + '</button></div>'), true);
    if (!edit) return;
    var tx = $('#tx'), tm;
    function upd() {
      var n = wordCount(tx.value), ok = n >= z[0] && n <= z[1];
      $('#cn').className = ok ? 'ok' : n > z[1] ? 'no' : '';
      $('#cn').innerHTML = '<b class="num">' + n + '</b> ' + x('words') + ' · ' + (n < z[0] ? x('less')(z[0] - n) : n > z[1] ? x('more')(n - z[1]) : x('fits'));
      $('#nx').disabled = !ok;
      tx.style.height = 'auto'; tx.style.height = Math.max(220, tx.scrollHeight) + 'px';
    }
    tx.oninput = function () {
      upd(); w.draft = tx.value; saveWorks();
      $('#sv').textContent = x('saved'); clearTimeout(tm);
      tm = setTimeout(function () { var el = $('#sv'); if (el) el.textContent = ''; }, 1600);
    };
    upd();
    $$('[data-w]').forEach(function (b) {
      b.onclick = function () { A.flipCard(s.words[+b.getAttribute('data-w')]); };
    });
    $('#nx').onclick = function () {
      confirmSend(function () { w.text = tx.value.trim(); w.draft = ''; submit(w); A.toast(x('sent')); scrEssay(id); });
    };
  }

  /* ══ КУРАТОР ════════════════════════════════════════════════════════ */
  var F = { st: 'submitted', kind: '', lv: '' };
  function wide(on) { document.querySelector('.app').classList.toggle('wide', !!on); }

  /* Кто прошёл урок контрольной точки и не начал работу. Сколько уроков
     пройдено, у выдуманных учеников лежит в DEMO_STUDENTS, у «вас» — по
     отметкам о заданиях. */
  function students() {
    var lv = A.level(), done = 0;
    lv.lessons.forEach(function (s) { if ((S().p[s.id] || {}).task) done = s.n; });
    return [{ id: ME, name: (S().name || 'Аяжан') + ' (' + x('me') + ')', level: lv.id, done: done }].concat(global.DEMO_STUDENTS || []);
  }
  function dueList() {
    var out = [];
    students().forEach(function (st) {
      var p = pre(st.level), list = [];
      pts(p).forEach(function (n) { if (n <= st.done) list.push(['test', p + n], ['dict', p + n]); });
      if (has(st.level)) for (var n = 1; n <= st.done; n++) if (ESSAYS[p + n]) list.push(['essay', p + n]);
      list.forEach(function (q) {
        var w = find(q[0], q[1], st.id);
        if (statusOf(w) === 'none' || statusOf(w) === 'draft')
          out.push(w || { id: [st.id, q[0], q[1]].join('-'), student: st.id, name: st.name, kind: q[0], lesson: q[1], status: 'none', fresh: true });
      });
    });
    return out;
  }
  function listOf(st) {
    var a = st === 'due' ? (MODE === 'cabinet' ? [] : dueList()) : WORKS.filter(function (w) { return w.status !== 'none' && (!st || w.status === st); });
    a = a.filter(function (w) { return (!F.kind || w.kind === F.kind) && (!F.lv || lvOf(w.lesson).id === F.lv); });
    /* на проверке — сначала те, кто ждёт дольше; остальное — свежее сверху */
    return a.sort(function (p, q) { return st === 'submitted' ? p.at - q.at : (q.at || 0) - (p.at || 0); });
  }

  function curator(parts) {
    wide(true);
    var w = parts[0] === 'work' ? byId(parts[1]) : null;
    if (w && w.status === 'none') w = null;
    var CH = [['submitted', x('submitted')], ['due', x('due')], ['returned', x('returned')], ['accepted', x('accepted')], ['', x('all')]];
    if (MODE === 'cabinet') CH = CH.filter(function (c) { return c[0] !== 'due'; });   /* «не сдали» считается только в демо */
    var list = listOf(F.st);
    A.paint(
      '<div class="cgrid' + (w ? ' open' : '') + '"><section class="cleft">' +
        '<h1 class="lt" style="margin-top:8px">' + x('cTitle') + '</h1>' +
        '<div class="fchips">' + CH.map(function (c) {
          return '<button data-st="' + c[0] + '"' + (F.st === c[0] ? ' class="on"' : '') + '>' + c[1] + ' <span class="num">' + listOf(c[0]).length + '</span></button>';
        }).join('') + '</div>' +
        '<div class="csel"><select id="fk" aria-label="' + x('allKinds') + '"><option value="">' + x('allKinds') + '</option>' +
          ['test', 'dict', 'essay'].map(function (k) { return '<option value="' + k + '"' + (F.kind === k ? ' selected' : '') + '>' + x(k) + '</option>'; }).join('') + '</select>' +
          '<select id="fl" aria-label="' + x('allLevels') + '"><option value="">' + x('allLevels') + '</option>' +
          COURSE.levels.map(function (l) { return '<option value="' + l.id + '"' + (F.lv === l.id ? ' selected' : '') + '>' + l.title + '</option>'; }).join('') + '</select></div>' +
        (list.length ? '<div class="group clist">' + list.map(function (v) { return workRow(v, w); }).join('') + '</div>'
                     : '<p class="note" style="padding:36px 0">' + x('none_c') + '</p>') +
      '</section><section class="cright">' + (w ? review(w) : '<p class="note cempty">' + x('pick') + '</p>') + '</section></div>', true);

    $$('[data-st]').forEach(function (b) { b.onclick = function () { F.st = b.getAttribute('data-st'); refresh(); }; });
    $('#fk').onchange = function () { F.kind = this.value; refresh(); };
    $('#fl').onchange = function () { F.lv = this.value; refresh(); };
    $$('[data-work]').forEach(function (b) {
      b.onclick = function () {
        var h = '#/curator/work/' + b.getAttribute('data-work');
        /* на широком экране список и работа рядом: история не растёт */
        if (w) location.replace(h); else A.go(h);
      };
    });
    $$('[data-remind]').forEach(function (b) {
      b.onclick = function () {
        var v = dueList().filter(function (q) { return q.id === b.getAttribute('data-remind'); })[0];
        if (!v) return;
        if (v.fresh) { delete v.fresh; v.tries = 0; WORKS.push(v); }
        v.remind = true; saveWorks(); curator(parts);
      };
    });
    if (w) wireReview(w);
  }
  function refresh() { if (location.hash === '#/curator') curator([]); else location.replace('#/curator'); }

  function workRow(w, open) {
    var lv = lvOf(w.lesson), due = w.status === 'none';
    var cap = workName(w) + ' · ' + lv.title;
    var tail = due
      ? '<button class="chip' + (w.remind ? ' ok' : '') + ' rem"' + (w.remind ? ' disabled' : ' data-remind="' + w.id + '"') + '>' + x(w.remind ? 'remindedBtn' : 'remind') + '</button>'
      : '<span class="cend">' + chip(w) + '<span class="cap num">' + day(w.at) + '</span></span>';
    var body = '<span class="cava">' + esc(nameOf(w).charAt(0)) + '</span><span class="grow"><b>' + esc(nameOf(w)) + '</b>' +
      '<span class="cap">' + esc(cap) + '</span>' + (!due && score(w) ? '<span class="cap">' + esc(score(w)) + '</span>' : '') + '</span>' + tail;
    return due ? '<div class="crow">' + body + '</div>'
               : '<button class="crow' + (open && open.id === w.id ? ' on' : '') + '" data-work="' + w.id + '">' + body + '</button>';
  }

  function review(w) {
    var fresh = w.status === 'submitted' || w.edit;
    return '<div class="cback"><button class="iconbtn" data-back="#/curator" aria-label="' + x('toList') + '">' + icon('left', 22) + '</button></div>' +
      '<div class="chead"><span class="grow"><h2>' + esc(nameOf(w)) + '</h2><span class="cap">' + esc(workName(w)) + ' · ' + lvOf(w.lesson).title +
        ' · ' + x('tries')(w.tries || 1) + '</span></span>' + chip(w) + '</div>' +
      (w.prev ? '<div class="cnote">' + icon('back', 20) + '<span><b>' + x('prevComment') + '</b>' + esc(said(w.prev)) + '</span></div>' : '') +
      (w.kind === 'essay'
        ? brief(w.lesson) + '<div class="vcap">' + x('answer') + ' · ' + wordCount(w.text) + ' ' + x('words') + '</div>'
        : '<div class="vcap">' + score(w) + '</div>') +
      answers(w) +
      (fresh
        ? '<textarea class="carea short" id="cm" maxlength="1000" aria-label="' + x('cPlace') + '" placeholder="' + x('cPlace') + '"></textarea>' +
          '<div class="pair cbtn"><button class="btn danger" id="re">' + x('ret') + '</button><button class="btn" id="ac">' + x('accept') + '</button></div>'
        : note(w) + '<button class="btn ghost" id="un">' + x('reopen') + '</button>');
  }
  function wireReview(w) {
    if ($('#un')) $('#un').onclick = function () {
      if (MODE === 'cabinet') { w.edit = true; return curator(['work', w.id]); }   /* в базе решение просто перепишется */
      w.prev = w.comment || w.prev; w.comment = ''; w.status = 'submitted'; saveWorks(); curator(['work', w.id]);
    };
    if (!$('#ac')) return;
    function done(status) {
      var c = $('#cm').value.trim();
      if (status === 'returned' && !c) { A.toast(x('needComment')); return $('#cm').focus(); }
      if (MODE === 'cabinet') {
        var bt = $$('.cbtn .btn'); bt.forEach(function (b) { b.disabled = true; });
        return DBX.rpc('zh_work_review', { p_id: w.row, p_status: status, p_comment: c }).then(function () {
          w.status = status; w.comment = c; w.checked = Date.now(); w.edit = false; after(status);
        }).catch(function (e) { bt.forEach(function (b) { b.disabled = false; }); A.toast(e.message || 'Ошибка'); });
      }
      w.status = status; w.comment = c; w.checked = Date.now(); saveWorks();
      after(status);
    }
    function after(status) {
      A.toast(x(status === 'accepted' ? 'accDone' : 'retDone'));
      /* следующая работа той же очереди, чтобы куратор не возвращался к списку */
      var nx = F.st === 'submitted' ? listOf('submitted')[0] : null;
      if (nx) location.replace('#/curator/work/' + nx.id); else A.back('#/curator');
    }
    $('#ac').onclick = function () { done('accepted'); };
    $('#re').onclick = function () { done('returned'); };
  }

  return { screen: screen, curator: curator, lessonRow: lessonRow, homeRow: homeRow, narrow: function () { wide(false); },
           pull: MODE === 'cabinet' ? pullAll : pullMine,
           reset: function () { try { localStorage.removeItem(KEY); } catch (e) {} loadWorks(); } };
};
})(window);
