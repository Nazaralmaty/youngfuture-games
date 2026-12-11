/* Проверка 1Chinese без браузера: demo.html в jsdom.
   Проходит все уроки (задание и «Ещё задания» верными ответами, текст,
   словарь), тест и диктант каждой точки контроля и кабинет куратора.
   Запуск из папки 1chinese-adult: node app/check.cjs
   Нужен jsdom: NODE_PATH=<папка с node_modules> или npm i jsdom рядом. */
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const ROOT = path.resolve(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0, checks = 0;
const ok = (c, n, e) => { checks++; if (!c) { fails++; console.log('FAIL ' + n + (e ? ' → ' + e : '')); } };

(async () => {
  const errs = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => errs.push(e.message + (e.detail ? ' ' + e.detail : '')));
  vc.on('error', e => errs.push(String(e)));
  const dom = await JSDOM.fromFile(path.join(ROOT, 'demo.html'), {
    runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
    url: 'file://' + path.join(ROOT, 'demo.html'), virtualConsole: vc,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
      w.speechSynthesis = { getVoices: () => [], speak() {}, cancel() {}, addEventListener() {} };
      w.SpeechSynthesisUtterance = function (t) { this.text = t; };
    }
  });
  const w = dom.window, d = w.document;
  await new Promise(r => w.addEventListener('load', r)); await sleep(300);
  const $ = s => d.querySelector(s), $$ = s => [...d.querySelectorAll(s)];
  const nav = async h => { w.location.hash = h; await sleep(30); };
  const click = async el => { el.click(); await sleep(5); };
  const zh = x => String(x || '').replace(/[\s，。？！、,.?!]/g, '');

  /* курс */
  const C = w.COURSE;
  ok(C.levels.length === 4, 'четыре уровня');
  const L1 = C.levels[0].lessons;
  ok(L1.every(s => s.ready && s.tasks.length === 15 && s.words.length === 15 && s.more.length === 10), 'HSK 1: 14 уроков по 15 заданий, 15 слов, 10 доп.');
  ok(L1.every(s => s.text && s.textPy), 'HSK 1: у каждого урока текст и пиньинь текста');

  async function passTask(id, extra) {
    await nav('#/lesson/' + id + '/' + (extra ? 'more' : 'task'));
    for (let guard = 0; guard < 40; guard++) {
      if ($('.fin')) break;
      if ($('#opts')) {
        /* правильный ответ ищем по зелёной подсветке: жмём любой, смотрим, где ok — так проверяется и сам экран */
        const opts = $$('#opts .opt'); await click(opts[0]);
        ok($$('#opts .opt.ok').length === 1, id + ': у вопроса один верный ответ');
      } else if ($('.match')) {
        for (const b of $$('.match [data-en]')) {
          await click(b);
          const tr = $$('.match [data-tr]').find(x => x.getAttribute('data-tr') === b.getAttribute('data-en') && !x.classList.contains('ok'));
          ok(!!tr, id + ': у пары есть перевод'); if (tr) await click(tr);
        }
      } else if ($('#bank')) {
        /* собираем ответ жадно по плиткам: так ловим плитки, из которых ответ не собрать */
        const tiles = $$('#bank .tok');
        const all = tiles.map(t => t.textContent);
        ok(all.length > 1, id + ': в сборке больше одной плитки');
        await click($('#check'));          /* пусто: должен попросить все плитки */
        for (const t of tiles) await click(t);
        await click($('#check'));
      }
      const nx = $('#next'); ok(!!nx, id + (extra ? ' more' : ' task') + ': после ответа есть «Дальше»', d.querySelector('#view').innerHTML.slice(0, 200));
      if (!nx) break; await click(nx);
    }
    ok(!!$('.fin'), id + (extra ? ' more' : ' task') + ': дошли до итога');
  }

  /* сборки: проверяем, что верный ответ собирается из плиток ровно */
  for (const s of L1) for (const q of s.tasks.concat(s.more)) if (q.t === 'order') {
    const left = q.words.slice().sort((a, b) => b.length - a.length);
    let rest = zh(q.a), used = [];
    while (rest.length) {
      const k = left.findIndex(t => zh(t) && rest.startsWith(zh(t)));
      if (k < 0) break; used.push(left[k]); rest = rest.slice(zh(left[k]).length); left.splice(k, 1);
    }
    ok(!rest.length && !left.filter(t => zh(t)).length, s.id + ': ответ «' + q.a + '» собирается из плиток', q.words.join('|'));
  }
  for (const s of L1) for (const q of s.tasks.concat(s.more)) if (q.opts) {
    ok(q.a >= 0 && q.a < q.opts.length && new Set(q.opts).size === q.opts.length, s.id + ': варианты разные, ответ в пределах', q.q);
    if (q.optsPy) ok(q.optsPy.length === q.opts.length, s.id + ': пиньинь у каждого варианта', q.q);
  }

  for (const s of L1) {
    await passTask(s.id); await passTask(s.id, true);
    await nav('#/lesson/' + s.id + '/text'); ok(!!$('.rpy') && $$('[lang=zh]').length > 0, s.id + ': текст с пиньинем');
    await nav('#/lesson/' + s.id + '/words'); ok($('#view').textContent.length > 50, s.id + ': словарь открылся');
  }
  await nav('#/lessons');
  ok($$('.item').length === 14, 'в списке 14 уроков');
  ok($$('.item.empty').length === 0, 'на HSK 1 нет пустых уроков');

  /* контроль */
  const P = w.CONTROL_POINTS, LIB = w.CONTROL_LIB;
  ok(Object.keys(P).sort().join() === 'a12,a14,a3,a6,a9', 'пять точек контроля HSK 1');
  for (const id of Object.keys(P)) {
    const p = P[id];
    ok(p.test.length === (id === 'a14' ? 15 : 10) && p.dict.length === 5 && p.dictPy.length === 5, id + ': 10/15 вопросов и 5 диктантов');
    p.dict.forEach(s => { const r = LIB.diff(s, s); ok(r.right === r.total && r.total > 2, id + ': диктант сам с собой сходится', s); });
    const r = LIB.diff(p.dict[0], p.dict[0].slice(0, -2)); ok(r.right < r.total, id + ': недописанный диктант ловится');
    await nav('#/control/test/' + id);
    const go = $('#go'); if (go) await click(go);
    const sent = !$('#opts');   /* в демо часть работ уже отправлена: тогда виден разбор */
    if (sent) ok($$('.cans .can').length === p.test.length, id + ': разбор теста показан целиком');
    for (let i = 0; !sent && i < p.test.length; i++) {
      const b = $$('#opts .opt')[p.test[i].a]; ok(!!b, id + ': вариант теста есть'); if (!b) break;
      await click(b); await click($('#nx'));
    }
    const yes = d.querySelector('.veil #yes'); if (yes) await click(yes);
    await nav('#/control/dict/' + id);
    const go2 = $('#go'); if (go2) await click(go2);
    const sent2 = !$('#tx');
    if (sent2) ok($$('.cans .can').length === p.dict.length, id + ': разбор диктанта показан целиком');
    for (let i = 0; !sent2 && i < p.dict.length; i++) {
      const tx = $('#tx'); ok(!!tx && tx.getAttribute('lang') === 'zh', id + ': поле диктанта китайское'); if (!tx) break;
      tx.value = p.dict[i]; tx.dispatchEvent(new w.Event('input')); await click($('#nx'));
    }
    const yes2 = d.querySelector('.veil #yes'); if (yes2) await click(yes2);
  }
  ok(LIB.wordCount('我是阿尔曼。I am') === 5, 'объём считается в иероглифах');
  await nav('#/control'); ok($('#view').textContent.length > 50, 'экран контроля открылся');
  await nav('#/curator'); ok($('#view').textContent.length > 50, 'кабинет куратора открылся');

  /* второй уровень пока пустой, но не ломается */
  w.ENG.state().level = 'b-hsk2'; await nav('#/lessons'); await nav('#/home'); await nav('#/lessons');
  ok($$('.item').length === 14 && $$('.item.empty').length === 14, 'HSK 2: 14 уроков с пометкой «скоро»');
  await nav('#/control'); ok(/появятся/.test($('#view').textContent), 'HSK 2: контроль честно пишет, что тестов пока нет');

  errs.filter(e => !/Not implemented|Could not parse CSS/.test(e)).forEach(e => ok(false, 'ошибка на странице', e.slice(0, 300)));
  console.log((fails ? 'FAIL ' + fails : 'OK') + ': проверок ' + checks);
  process.exit(fails ? 1 : 0);
})();
