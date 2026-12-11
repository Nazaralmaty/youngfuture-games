/* Проверка 1Chinese без браузера: index.html в jsdom.
   1. Данные: у каждого урока есть шаги, звук на месте, черты для письма есть,
      слова в диалоге ведут на карточки, ответы в заданиях существуют.
   2. Экраны: проходит каждый шаг каждого урока (слайды, слова, письмо,
      практика с одной нарочно неверной попыткой, диалог, «ещё 10 заданий»),
      все проверки разделов, главную и профиль. В базу ничего не уходит:
      сессии нет, DB.ready = false.
   Запуск из папки 1chinese-adult: node app/check.cjs
   Нужен jsdom: NODE_PATH=<папка с node_modules> или npm i jsdom рядом. */
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0, checks = 0;
const ok = (c, n, e) => { checks++; if (!c) { fails++; console.log('FAIL ' + n + (e ? ' → ' + e : '')); } };

/* ── 1. данные ───────────────────────────────────────────────────────── */
global.window = global;
fs.readdirSync(path.join(ROOT, 'app/content')).forEach(f => require(path.join(ROOT, 'app/content', f)));
fs.readdirSync(path.join(ROOT, 'app/strokes')).forEach(f => require(path.join(ROOT, 'app/strokes', f)));
require(path.join(ROOT, 'app/course.js'));
const C = global.COURSE;
const AU = new Set(fs.readdirSync(path.join(ROOT, 'au')).map(f => f.replace(/\.mp3$/, '')));
ok(C.levels.length === 4, 'четыре уровня');
ok(C.levels[0].lessons.length === 12 && C.levels[1].lessons.length === 12, 'HSK 1 и HSK 2 по 12 уроков');
const ALL = C.levels.flatMap(l => l.lessons);
for (const s of ALL) {
  const id = s.id, cards = new Set(s.cards.map(c => c.id));
  ok(s.story.length >= 5 && s.cards.length >= 5 && s.tasks.length >= 8 && s.dialog.length >= 4, id + ': есть все части урока');
  ok(s.write.length >= 3, id + ': есть иероглифы для письма');
  const aus = [];
  s.story.forEach(sl => { const sh = sl.show || {}; if (sh.au) aus.push(sh.au); (sh.pair || []).concat(sh.grid || []).forEach(w => aus.push(w[2])); ok(sl.say && sl.say.ru && sl.say.kk, id + ': у слайда есть текст на двух языках'); });
  (s.tones || []).forEach(t => aus.push(t.au));
  s.cards.forEach(c => { aus.push(c.au); ok(c.mean && c.mean.ru && c.mean.kk, id + ': перевод карточки ' + c.id); });
  s.dialog.forEach(l => {
    if (l.note) return;
    aus.push(l.au);
    ok(l.tr && l.tr.ru && l.tr.kk, id + ': перевод реплики');
    (l.hz.match(/\[[^\]|]+\|([^\]]+)\]/g) || []).forEach(m => {
      const k = m.split('|')[1].slice(0, -1);
      ok(cards.has(k), id + ': слово диалога ведёт на карточку', k);
    });
  });
  s.tasks.forEach((q, n) => {
    if (q.au) aus.push(q.au);
    if (q.kind === 'order') ok(q.tiles && q.tiles.length > 1, id + ' #' + n + ': в сборке больше одной плитки');
    else {
      const o = Array.isArray(q.o) ? q.o : q.o.ru;
      ok(o && q.a >= 0 && q.a < o.length, id + ' #' + n + ': ответ среди вариантов');
      if (!Array.isArray(q.o)) ok(q.o.kk && q.o.kk.length === q.o.ru.length, id + ' #' + n + ': варианты на двух языках');
    }
    ok(q.why && q.why.ru && q.why.kk, id + ' #' + n + ': есть объяснение на двух языках');
  });
  aus.forEach(a => ok(AU.has(a), id + ': есть звук au/' + a + '.mp3'));
  s.write.forEach(w => {
    ok(global.STROKES[w.ch] && global.STROKES[w.ch].strokes.length > 0, id + ': черты для ' + w.ch);
    ok(cards.has(w.card), id + ': иероглиф ' + w.ch + ' привязан к карточке', w.card);
  });
}

/* ── 2. экраны ───────────────────────────────────────────────────────── */
/* У file:// в jsdom нет localStorage, поэтому страница живёт на
   https://zh.test/, а файлы читаются с диска. */
const { ResourceLoader } = require('jsdom');
class DiskLoader extends ResourceLoader {
  fetch(url, opts) {
    const u = new URL(url);
    if (u.host !== 'zh.test') return null;
    const f = path.join(ROOT, decodeURIComponent(u.pathname));
    return Promise.resolve(fs.readFileSync(f));
  }
}
(async () => {
  const errs = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => errs.push(e.message + (e.detail ? ' ' + e.detail : '')));
  vc.on('error', e => errs.push(String(e)));
  const dom = await JSDOM.fromFile(path.join(ROOT, 'index.html'), {
    runScripts: 'dangerously', resources: new DiskLoader(), pretendToBeVisual: true,
    url: 'https://zh.test/index.html', virtualConsole: vc,
    beforeParse(w) {
      w.localStorage.setItem('1zh.v1', JSON.stringify({ phone: '77011234567', level: 'a-hsk1', lang: 'ru', consent: '2026-12-11' }));
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
      w.HTMLMediaElement.prototype.play = function () { w.__played = (w.__played || 0) + 1; return Promise.resolve(); };
      w.HTMLMediaElement.prototype.pause = () => {};
      /* hanzi-writer рисует и слушает касания, а в jsdom нет ни того, ни
         другого. Подменяем его: черты «пишутся» сами, первая с ошибкой. */
      w.HanziWriter = { create(el, ch, opt) {
        let data = null;
        opt.charDataLoader(ch, x => { data = x; });
        return {
          animateCharacter() {}, hideCharacter() {},
          quiz(q) {
            const n = data.strokes.length;
            setTimeout(() => {
              q.onMistake({});
              for (let i = 0; i < n; i++) q.onCorrectStroke({ strokeNum: i });
              q.onComplete({ totalMistakes: 1 });
            }, 1);
          }
        };
      } };
    }
  });
  const w = dom.window, d = w.document;
  await new Promise(r => w.addEventListener('load', r)); await sleep(300);
  const $ = s => d.querySelector(s), $$ = s => [...d.querySelectorAll(s)];
  const nav = async h => { w.location.hash = h; await sleep(40); };
  const click = async el => { el.click(); await sleep(6); };
  const st = () => JSON.parse(w.localStorage.getItem('1zh.v1'));
  const view = () => $('#view').innerHTML.slice(0, 300);

  /* главная и дорожка */
  await nav('#/home');
  ok($$('.ccard').length === 4, 'на главной четыре курса');
  ok(!!$('.z-strip'), 'на главной плашка серии');
  await nav('#/lessons');
  ok($$('.z-node').length === 12, 'на дорожке 12 уроков', $$('.z-node').length);
  ok($$('.z-ck').length === 4, 'на дорожке 4 проверки');
  ok(!!$('.z-node.on'), 'текущий урок подсвечен');
  await click($('.z-node'));
  ok($$('.veil .step').length === 5, 'в шторке урока пять шагов', $$('.veil .step').length);
  $('.veil').close(); await sleep(30);

  async function untilFin(name, fn, max) {
    for (let g = 0; g < (max || 120) && !$('.z-fin'); g++) { if (!(await fn())) break; }
    ok(!!$('.z-fin'), name + ': дошли до итога', view());
  }

  async function practice(name, lessonIds) {
    let wrongOnce = false;
    const L = lessonIds.map(id => ALL.find(s => s.id === id));
    await untilFin(name, async () => {
      if ($('#nx') && $('.z-dock.ok, .z-dock.no')) { await click($('#nx')); return true; }
      if ($('#op')) {
        const opts = $$('#op .z-opt');
        /* верный ответ узнаём по данным урока: ищем вопрос с этими вариантами */
        const texts = opts.map(o => o.textContent);
        const h2 = $('.z-q').textContent;
        let a = -1;
        for (const s of L) for (const q of s.tasks) {
          if (q.kind === 'order') continue;
          const o = Array.isArray(q.o) ? q.o : q.o.ru;
          if (o.join('|') === texts.join('|') && (!q.q || q.q.ru === h2)) a = q.a;
        }
        if (a < 0) {   /* задание собрано из карточек или тонов урока */
          const hz = ($('.z-qhz') || {}).textContent;
          const cards = L.flatMap(s => s.cards);
          const au = ($('#qa [data-au]') || { getAttribute() {} }).getAttribute('data-au');
          let c = au ? cards.find(x => x.au === au && texts.includes(x.hz)) : null;
          if (!c && hz) c = cards.find(x => x.hz === hz);
          if (!c) c = cards.find(x => h2.includes('«' + x.mean.ru + '»'));
          if (c) a = texts.findIndex(t => t === c.hz || t === c.mean.ru);
          const tq = L.flatMap(s => s.tones || []).find(t => t.au === au);
          if (a < 0 && tq) a = texts.indexOf(tq.py);
        }
        ok(a >= 0, name + ': нашли верный ответ', h2 + ' · ' + texts.join('|'));
        const pick = !wrongOnce && a > 0 ? 0 : Math.max(a, 0);
        if (pick !== a) wrongOnce = true;
        await click(opts[pick]);
        await click($('#ck'));
        ok($$('#op .z-opt.ok').length === 1, name + ': после проверки подсвечен один верный');
        return true;
      }
      if ($('.z-order')) {
        const pool = $$('.z-order .pool .z-tile').map(t => t.textContent);
        const q = L.flatMap(s => s.tasks).find(q => q.kind === 'order' && q.tiles.slice().sort().join() === pool.slice().sort().join());
        ok(!!q, name + ': сборка из плиток урока', pool.join('|'));
        if (!q) return false;
        for (const tile of q.tiles) await click($$('.z-order .pool .z-tile').find(x => x.textContent === tile));
        ok(!$('#ck').disabled, name + ': после сборки можно проверить');
        await click($('#ck'));
        ok(!!$('.z-order.ok'), name + ': верная сборка засчитана');
        return true;
      }
      if ($('.z-pairs')) {
        for (const b of $$('.z-pairs [data-l]')) {
          await click(b);
          await click($$('.z-pairs [data-r]').find(r => r.getAttribute('data-r') === b.getAttribute('data-l') && !r.classList.contains('ok')));
        }
        ok(!!$('.z-dock.ok'), name + ': все пары собраны без ошибок');
        return true;
      }
      ok(false, name + ': непонятный экран', view());
      return false;
    }, 200);
    return wrongOnce;
  }

  for (const s of ALL) {
    const id = s.id;
    await nav('#/lesson/' + id + '/read');
    ok($$('.z-say').length === 1, id + ': слайд с репликой Бао');
    await untilFin(id + ' слайды', async () => { const b = $('#nx'); if (!b) return false; await click(b); return true; });
    await nav('#/lesson/' + id + '/words');
    await untilFin(id + ' слова', async () => {
      if ($('#fl')) { await click($('#fl')); return true; }
      if ($('#ok')) { await click($('#ok')); return true; }
      return false;
    });
    await nav('#/lesson/' + id + '/write');
    await sleep(80);
    ok(!!$('.z-pad'), id + ': открылась клетка для письма', view());
    await untilFin(id + ' письмо', async () => {
      await sleep(8);
      const b = $('#go'); if (!b) return !!$('.z-pad');
      await click(b); return true;
    }, 300);
    await nav('#/lesson/' + id + '/task');
    const wrong = await practice(id + ' практика', [id]);
    const p = st().p[id] || {};
    const total = s.tasks.length + (s.cards.length >= 4 ? 1 : 0) + (s.tones && !s.tasks.some(q => q.kind === 'tone') ? 2 : 0);
    ok(p.task && p.task.total === total, id + ': итог практики считает каждое задание по разу', JSON.stringify(p.task) + ' / ' + total);
    if (wrong) ok(p.task.right === p.task.total - 1, id + ': одна ошибка в итоге', JSON.stringify(p.task));
    await nav('#/lesson/' + id + '/text');
    ok($$('[data-w]').length > 0, id + ': в диалоге есть слова-карточки');
    await click($('[data-w]')); ok(!!$('.z-fveil'), id + ': слово открывает карточку');
    $('.z-fveil').remove();
    await click($('#ok'));
    ok(!!$('.z-fin'), id + ' диалог: итог');
    await nav('#/lesson/' + id + '/more');
    await practice(id + ' ещё 10', [id]);
    const q = st().p[id];
    ok(['read', 'words', 'write', 'text'].every(k => q[k] === true) && q.task, id + ': все пять шагов отмечены', JSON.stringify(q));
  }

  for (const lv of C.levels) for (const n of [3, 6, 9, 12]) {
    const s = lv.lessons.find(x => x.n === n); if (!s) continue;
    await nav('#/check/' + s.id);
    await practice('проверка ' + s.id, lv.lessons.filter(x => x.n > n - 3 && x.n <= n).map(x => x.id));
    const c = st().p[s.id].check;
    ok(c && c.total >= 10, 'проверка ' + s.id + ' записана', JSON.stringify(c));
  }

  const S = st();
  ok(S.xp > 1000, 'опыт начислен', S.xp);
  ok(Object.keys(S.days).length === 1, 'день занятий записан');
  await nav('#/lessons');
  ok($$('.z-node.done').length === 12, 'все уроки HSK 1 закрыты на дорожке', $$('.z-node.done').length);
  ok($$('.z-ck.done').length === 4, 'все проверки HSK 1 сданы', $$('.z-ck.done').length);
  ok(/^1/.test($('.z-pill.hot b').textContent), 'серия — 1 день');
  await nav('#/settings');
  ok(!!$('.z-stats') && /24/.test($('.z-stats').textContent), 'в профиле 24 пройденных урока');
  await click($('#rLang'));
  await click($$('.veil [data-v]').find(b => b.getAttribute('data-v') === 'kk'));
  await sleep(40);
  await nav('#/lessons');
  ok(/сабақ/.test($('#view').textContent), 'казахский интерфейс на дорожке');
  ok(w.__played > 100, 'звук запускался', w.__played);

  ok(!errs.length, 'ошибок в консоли нет', errs.slice(0, 5).join('\n'));
  console.log((fails ? 'FAIL ' + fails : 'OK') + ' · проверок ' + checks + ' · уроков ' + ALL.length);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
