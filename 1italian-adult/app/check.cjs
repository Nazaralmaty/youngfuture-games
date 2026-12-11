/* Проверка платформы без браузера: index.html в jsdom.
   1. Данные: у каждого урока есть все части, тексты на русском и казахском,
      слова в диалоге ведут на карточки, ответы в заданиях существуют,
      в «вставьте слово» есть пропуск, диктант ссылается на карточки.
   2. Экраны: проходит каждый шаг каждого урока (слайды, слова, диктант с
      ошибкой в знаках и с «не знаю», практика с одной нарочно неверной
      попыткой, диалог, «ещё 10 заданий»), все проверки разделов,
      повторение слов, главную и профиль. В базу ничего не уходит:
      сессии нет, DB.ready = false.
   Запуск из папки платформы: node app/check.cjs
   Нужен jsdom: NODE_PATH=<папка с node_modules> или npm i jsdom рядом. */
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole, ResourceLoader } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0, checks = 0;
const ok = (c, n, e) => { checks++; if (!c) { fails++; console.log('FAIL ' + n + (e ? ' → ' + e : '')); } };
const plain = t => String(t || '').replace(/\[([^\]|]+)\|[^\]]+\]/g, '$1');
const ONLY = process.argv[2] ? process.argv[2].split(',') : null;   /* node app/check.cjs a1,a2 — только эти уроки */

/* ── 1. данные ───────────────────────────────────────────────────────── */
global.window = global;
require(path.join(ROOT, 'app/lang.js'));
const CFG = global.CFG;
fs.readdirSync(path.join(ROOT, 'app/content')).forEach(f => require(path.join(ROOT, 'app/content', f)));
require(path.join(ROOT, 'app/course.js'));
const C = global.COURSE;
ok(C.levels.length === 2, 'два уровня beginner');
const ALL = C.levels.flatMap(l => l.lessons).filter(s => !ONLY || ONLY.includes(s.id));
const pair = (o, what) => o && typeof o.ru === 'string' && typeof o.kk === 'string' && o.ru.trim() && o.kk.trim()
  && !(o.ru.length > 14 && o.ru === o.kk);
const seenW = {};
for (const s of ALL) {
  const id = s.id, cards = new Set(s.cards.map(c => c.id));
  ok(pair(s.title) && pair(s.sub), id + ': название и подзаголовок на двух языках');
  ok(s.story.length >= 7 && s.cards.length >= 8 && s.tasks.length >= 10 && s.dialog.length >= 6,
     id + ': есть все части урока', [s.story.length, s.cards.length, s.tasks.length, s.dialog.length].join('/'));
  ok(s.write.length >= 4 && s.write.length <= 7, id + ': в диктанте 4–7 слов', s.write.length);
  ok(cards.size === s.cards.length, id + ': id карточек не повторяются');
  const ws = s.cards.map(c => plain(c.w).toLowerCase());
  ok(new Set(ws).size === ws.length, id + ': слова карточек не повторяются');
  s.story.forEach((sl, n) => {
    ok(pair(sl.say), id + ': слайд ' + n + ' на двух языках');
    ok(!sl.pose || ['hero', 'teach', 'listen', 'greet', 'happy', 'oops', 'bye'].includes(sl.pose), id + ': поза слайда ' + n, sl.pose);
    const sh = sl.show || {};
    if (sh.sounds) ok(s.sounds && s.sounds.length >= 3, id + ': на слайде доска звуков, а звуков нет');
    (sh.grid || []).forEach(g => ok(g.length === 3 && pair(g[2]), id + ': в сетке слайда ' + n + ' перевод на двух языках'));
    (sh.table || []).forEach(r => ok(r.length >= 2 && (!r[2] || pair(r[2])), id + ': строка таблицы слайда ' + n));
  });
  (s.sounds || []).forEach(o => ok(o.l && o.ex && pair(o.name), id + ': звук ' + o.l));
  s.cards.forEach(c => {
    ok(c.w && c.hint && pair(c.mean), id + ': карточка ' + c.id + ' целиком', JSON.stringify(c).slice(0, 80));
    if (c.ex) ok(c.ex.t && pair(c.ex.tr), id + ': пример карточки ' + c.id);
    const k = plain(c.w).toLowerCase();
    if (seenW[k] && seenW[k] !== id) ok(c.mean.ru === seenW[k + '#'], id + ': слово «' + k + '» уже было в ' + seenW[k] + ' с другим переводом', c.mean.ru + ' / ' + seenW[k + '#']);
    else { seenW[k] = id; seenW[k + '#'] = c.mean.ru; }
  });
  s.dialog.forEach(l => {
    if (l.note) return ok(pair(l.note), id + ': ремарка на двух языках');
    ok(['a', 'b', 'g'].includes(l.who), id + ': кто говорит', l.who);
    ok(pair(l.tr), id + ': перевод реплики', l.t);
    (l.t.match(/\[[^\]|]+\|([^\]]+)\]/g) || []).forEach(m => {
      const k = m.split('|')[1].slice(0, -1);
      ok(cards.has(k), id + ': слово диалога ведёт на карточку', k);
    });
  });
  ok(s.dialog.some(l => /\[[^\]|]+\|[^\]]+\]/.test(l.t || '')), id + ': в диалоге есть слова-карточки');
  const kinds = new Set(s.tasks.map(q => q.kind));
  ok(['listen', 'read', 'ask', 'fill', 'order'].every(k => kinds.has(k)), id + ': есть задания всех пяти видов', [...kinds].join());
  s.tasks.forEach((q, n) => {
    const tag = id + ' #' + n + ' (' + q.kind + ')';
    ok(['listen', 'read', 'ask', 'fill', 'order'].includes(q.kind), tag + ': вид задания');
    if (q.kind === 'order') {
      ok(q.tiles && q.tiles.length > 1 && pair(q.q), tag + ': сборка из плиток с вопросом');
      ok(new Set(q.tiles).size === q.tiles.length, tag + ': плитки не повторяются', q.tiles.join('|'));
    } else {
      const o = Array.isArray(q.o) ? q.o : q.o.ru;
      ok(o && q.a >= 0 && q.a < o.length, tag + ': ответ среди вариантов');
      ok(new Set(o).size === o.length, tag + ': варианты не повторяются', o.join('|'));
      if (!Array.isArray(q.o)) ok(q.o.kk && q.o.kk.length === q.o.ru.length && new Set(q.o.kk).size === q.o.kk.length, tag + ': варианты на двух языках');
      if (q.kind === 'listen') ok(plain(o[q.a]).toLowerCase() === plain(q.say).toLowerCase(), tag + ': звучит верный вариант', q.say + ' / ' + o[q.a]);
      if (q.kind === 'read') ok(q.w, tag + ': есть слово');
      if (q.kind === 'ask') ok(pair(q.q), tag + ': вопрос на двух языках');
      if (q.kind === 'fill') ok(/_{3}/.test(q.t) && (q.t.match(/_{2,}/g) || []).length === 1, tag + ': в предложении один пропуск ___', q.t);
      if (q.q) ok(pair(q.q), tag + ': вопрос на двух языках');
    }
    ok(pair(q.why), tag + ': есть объяснение на двух языках');
  });
  s.write.forEach(k => ok(cards.has(k), id + ': слово диктанта есть среди карточек', k));
}

/* ── 2. экраны ───────────────────────────────────────────────────────── */
/* У file:// в jsdom нет localStorage, поэтому страница живёт на
   https://lx.test/, а файлы читаются с диска. */
class DiskLoader extends ResourceLoader {
  fetch(url) {
    const u = new URL(url);
    if (u.host !== 'lx.test') return null;
    return Promise.resolve(fs.readFileSync(path.join(ROOT, decodeURIComponent(u.pathname))));
  }
}
(async () => {
  const errs = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => errs.push(e.message + (e.detail ? ' ' + e.detail : '')));
  vc.on('error', e => errs.push(String(e)));
  const KEY = CFG.key + '.v1';
  const dom = await JSDOM.fromFile(path.join(ROOT, 'index.html'), {
    runScripts: 'dangerously', resources: new DiskLoader(), pretendToBeVisual: true,
    url: 'https://lx.test/index.html', virtualConsole: vc,
    beforeParse(w) {
      w.localStorage.setItem(KEY, JSON.stringify({ phone: '77011234567', level: 'a-start', lang: 'ru', consent: '2026-12-11' }));
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
      w.HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
      w.HTMLMediaElement.prototype.pause = () => {};
      /* голос браузера: считаем, сколько раз что-то прозвучало */
      w.__said = [];
      w.SpeechSynthesisUtterance = function (t) { this.text = t; };
      w.speechSynthesis = { getVoices: () => [{ name: 'Test', lang: CFG.bcp, localService: true }], cancel() {}, speak(u) { w.__said.push(u.text); }, addEventListener() {} };
    }
  });
  const w = dom.window, d = w.document;
  await new Promise(r => w.addEventListener('load', r)); await sleep(300);
  const $ = s => d.querySelector(s), $$ = s => [...d.querySelectorAll(s)];
  const nav = async h => { w.location.hash = h; await sleep(40); };
  const click = async el => { el.click(); await sleep(6); };
  const st = () => JSON.parse(w.localStorage.getItem(KEY));
  const view = () => $('#view').innerHTML.slice(0, 300);
  const EVERY = C.levels.flatMap(l => l.lessons);
  const allCards = EVERY.flatMap(s => s.cards);

  await nav('#/home');
  ok($$('.ccard').length === 2, 'на главной два курса', $$('.ccard').length);
  ok(!!$('.z-strip'), 'на главной плашка серии');
  ok(d.title === CFG.brand, 'заголовок страницы — бренд', d.title);
  ok(!/Chinese|китай|иероглиф/i.test(d.body.textContent), 'на главной нет китайского');
  await nav('#/lessons');
  const lv0 = C.levels[0].lessons.length;
  ok($$('.z-node').length === lv0, 'на дорожке все уроки уровня', $$('.z-node').length);
  ok(!!$('.z-node.on') || !lv0, 'текущий урок подсвечен');
  if (lv0) {
    await click($('.z-node'));
    ok($$('.veil .step').length === 5, 'в шторке урока пять шагов', $$('.veil .step').length);
    $('.veil').close(); await sleep(30);
  }

  async function untilFin(name, fn, max) {
    for (let g = 0; g < (max || 120) && !$('.z-fin'); g++) { if (!(await fn())) break; }
    ok(!!$('.z-fin'), name + ': дошли до итога', view());
  }

  async function practice(name, lessonIds, pool) {
    let wrongOnce = false;
    const L = lessonIds.map(id => EVERY.find(s => s.id === id));
    const cards = pool || allCards;
    await untilFin(name, async () => {
      if ($('#nx') && $('.z-dock.ok, .z-dock.no')) { await click($('#nx')); return true; }
      if ($('#op')) {
        const opts = $$('#op .z-opt');
        const texts = opts.map(o => o.textContent);
        const h2 = $('.z-q').textContent;
        const gap = ($('.z-gap') || {}).textContent;
        let a = -1;
        for (const s of L) for (const q of s.tasks) {
          if (q.kind === 'order') continue;
          const o = Array.isArray(q.o) ? q.o : q.o.ru;
          if (o.join('|') === texts.join('|') && (!q.q || q.q.ru === h2)) a = q.a;
        }
        if (a < 0) {   /* задание собрано из карточек */
          const au = ($('#qa [data-au]') || { getAttribute() {} }).getAttribute('data-au');
          let c = null;
          if (/Что это значит/.test(h2)) c = cards.find(x => plain(x.w) === au && texts.includes(x.mean.ru));
          else if (/Послушайте/.test(h2)) c = cards.find(x => plain(x.w) === au && texts.includes(x.w));
          else c = cards.find(x => h2.includes('«' + x.mean.ru + '»') && texts.includes(x.w));
          if (c) a = texts.findIndex(t => t === c.w || t === c.mean.ru);
        }
        ok(a >= 0, name + ': нашли верный ответ', h2 + ' · ' + (gap || '') + ' · ' + texts.join('|'));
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
          await click($$('.z-pairs [data-r]').find(r => r.getAttribute('data-id') === b.getAttribute('data-id') && !r.classList.contains('ok')));
        }
        ok(!!$('.z-dock.ok'), name + ': все пары собраны без ошибок');
        return true;
      }
      ok(false, name + ': непонятный экран', view());
      return false;
    }, 200);
    return wrongOnce;
  }

  const bare = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '');
  let lessonNo = 0;
  for (const s of ALL) {
    const id = s.id;
    await nav('#/lesson/' + id + '/read');
    ok($$('.z-say').length === 1 && !!$('.z-guide svg'), id + ': слайд с репликой гида');
    await untilFin(id + ' слайды', async () => { const b = $('#nx'); if (!b) return false; await click(b); return true; });
    await nav('#/lesson/' + id + '/words');
    await untilFin(id + ' слова', async () => {
      if ($('#fl')) { await click($('#fl')); return true; }
      if ($('#ok')) { await click($('#ok')); return true; }
      return false;
    });
    ok(Object.keys(st().srs || {}).some(k => k.indexOf(id + ':') === 0), id + ': слова попали в повторение');

    /* диктант: первое слово без знаков над буквами (если они есть), второе — «не знаю» */
    await nav('#/lesson/' + id + '/write');
    let k = 0, gaveUp = false, marks = false;
    await untilFin(id + ' диктант', async () => {
      if ($('#nx')) { await click($('#nx')); return true; }
      const inp = $('#tw'); if (!inp) return false;
      const want = $('.z-sndrow [data-au]').getAttribute('data-au');
      if (k === 1 && !gaveUp) { gaveUp = true; await click($('#ws')); ok(!!$('.z-dock.no'), id + ': «не знаю» показывает ответ'); k++; return true; }
      let v = want;
      if (k === 0 && bare(want) !== want) { v = bare(want); marks = true; }
      inp.value = v.toUpperCase() === v ? v : v; inp.dispatchEvent(new w.Event('input'));
      await click($('#ck'));
      ok(!!$('.z-dock.ok'), id + ': диктант принял «' + v + '»', view());
      if (marks && k === 0) ok(/Почти/.test($('.z-dock').textContent), id + ': подсказали про знаки над буквами');
      k++; return true;
    }, 60);
    const wr = st().p[id].write;
    ok(wr === true, id + ': диктант отмечен');

    await nav('#/lesson/' + id + '/task');
    const wrong = await practice(id + ' практика', [id]);
    const p = st().p[id] || {};
    const total = s.tasks.length + (s.cards.length >= 4 ? 1 : 0) + (lessonNo ? 2 : 0);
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
    lessonNo++;
  }

  for (const lv of C.levels) for (const n of [3, 6, 9, 12]) {
    const s = lv.lessons.find(x => x.n === n); if (!s || (ONLY && !ONLY.includes(s.id))) continue;
    const ids = lv.lessons.filter(x => x.n > n - 3 && x.n <= n).map(x => x.id);
    if (ids.length < 3) continue;
    await nav('#/check/' + s.id);
    await practice('проверка ' + s.id, ids);
    const c = st().p[s.id].check;
    ok(c && c.total >= 10, 'проверка ' + s.id + ' записана', JSON.stringify(c));
  }

  /* повторение: переводим часы на 40 дней вперёд, все слова «пора повторить» */
  const days0 = Object.keys(st().days).length;
  ok(days0 === 1, 'день занятий записан');
  const RD = w.Date, shift = 40 * 864e5;
  w.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + shift); } static now() { return RD.now() + shift; } };
  await nav('#/lessons');
  ok(!!$('#rvgo') && !$('#rvgo').classList.contains('done'), 'на дорожке кнопка повторения');
  await click($('#rvgo')); await sleep(40);
  if (ALL.length) {
    await practice('повторение', ALL.map(s => s.id));
    const S1 = st(), today = Math.floor(w.Date.now() / 864e5);
    ok(Object.values(S1.srs).some(r => r[1] > today), 'после повторения слова получили новые сроки');
  }
  w.Date = RD;

  const S = st();
  ok(S.xp > 50 * ALL.length, 'опыт начислен', S.xp);
  await nav('#/settings');
  ok(!!$('.z-stats'), 'в профиле итоги');
  await click($('#rLang'));
  await click($$('.veil [data-v]').find(b => b.getAttribute('data-v') === 'kk'));
  await sleep(40);
  await nav('#/lessons');
  ok(/сабақ/.test($('#view').textContent), 'казахский интерфейс на дорожке');
  ok(w.__said.length > 20 * ALL.length, 'звук запускался', w.__said.length);
  const said = w.__said.filter(t => /[\[\]|]/.test(t));
  ok(!said.length, 'вслух не читается разметка', said.slice(0, 3).join(' / '));

  ok(!errs.length, 'ошибок в консоли нет', errs.slice(0, 5).join('\n'));
  console.log((fails ? 'FAIL ' + fails : 'OK') + ' · проверок ' + checks + ' · уроков ' + ALL.length);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
