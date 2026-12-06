/* Both platforms in a real browser at 375 px, kk and ru, demo mode (no base): every lesson's slides,
   cards, reading/dialog, tasks, endless round, mistakes, weekly test run, games, profile, dashboard demo.
   Fails on console errors, horizontal scroll, tap targets under 44 px.
   Run from anywhere:  node lp/check_ui.cjs [math|chinese|dash] [shots dir] — serves youngfuture-games/ itself. */
const fs = require('fs');
const puppeteer = require(process.env.HOME + '/.claude/engine/node_modules/puppeteer');
const only = process.argv[2];
const OUT = (process.argv[3] || '/tmp/lp_shots').replace(/\/?$/, '/');
fs.mkdirSync(OUT, { recursive: true });
const http = require('http'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ttf': 'font/ttf', '.mp4': 'video/mp4', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
}).listen(0);
let ORIGIN = '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const bad = (n, e) => { fails++; console.log('FAIL ' + n + (e ? ' → ' + e : '')); };

async function audit(p, tag) {
  const r = await p.evaluate(() => {
    const W = innerWidth, out = { over: document.scrollingElement.scrollWidth - W, small: [] };
    document.querySelectorAll('button, a, [role=button], input').forEach(el => {
      const b = el.getBoundingClientRect(), cs = getComputedStyle(el);
      if (!b.width || cs.visibility === 'hidden' || el.closest('.tabs.off') || el.classList.contains('rw')) return;
      if (b.height < 43.5 || b.width < 43.5) out.small.push((el.id || el.className || el.tagName) + ' ' + Math.round(b.width) + '×' + Math.round(b.height));
    });
    return out;
  });
  if (r.over > 1) bad(tag + ' horizontal scroll', r.over + 'px');
  if (r.small.length) bad(tag + ' small targets', r.small.slice(0, 4).join(', '));
}

async function click(p, sel) { const el = await p.$(sel); if (!el) return false; await el.click(); await sleep(140); return true; }

async function run(b, app, lang) {
  const c = await b.createBrowserContext(), p = await c.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_FILE|net::/.test(m.text())) errs.push(m.text()); });
  p.on('requestfailed', r => { if (!/supabase|\.mp3|\.mp4/.test(r.url())) errs.push('request failed ' + r.url()); });
  p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });
  await p.setViewport({ width: 375, height: 760, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const base = ORIGIN + '/1' + app + '/index.html?demo=1';
  await p.goto(base + '#/home', { waitUntil: 'networkidle0' });
  await p.evaluate(l => { const k = Object.keys(localStorage).find(k => /demo$/.test(k)); const s = JSON.parse(localStorage.getItem(k)); s.lang = l; localStorage.setItem(k, JSON.stringify(s)); }, lang);
  const tag = app + '_' + lang + '_';
  async function go(hash, name) {
    await p.evaluate(h => { location.hash = h; }, hash); await sleep(260);
    await p.evaluate(() => document.querySelectorAll('.veil').forEach(v => v.remove()));
    await audit(p, tag + name);
  }
  async function shot(name) { await p.screenshot({ path: OUT + tag + name + '.png' }); }

  await p.reload({ waitUntil: 'networkidle0' }); await sleep(300);
  await shot('home_news');
  await go('#/home', 'home'); await shot('home');
  await go('#/lessons', 'lessons'); await shot('lessons');

  const lessons = await p.evaluate(() => MODULES.flatMap(m => m.lessons.filter(s => s.tasks).map(s => s.id)));
  for (const id of lessons) {
    await go('#/lesson/' + id + '/read', id + '_read');
    for (let k = 0; k < 40; k++) {
      if (k === 1 && id === lessons[0]) await shot('slide');
      if (await click(p, '#line')) continue;
      const last = await p.$eval('#nx', b => b.textContent).catch(() => null);
      if (last == null) break;
      await click(p, '#nx');
      if (!(await p.$('#nx'))) break;
    }
    const step = app === 'math' ? 'text' : 'text';
    await go('#/lesson/' + id + '/' + step, id + '_text');
    if (id === lessons[0]) { await shot('text'); const w = await p.$('[data-w]'); if (w) { await w.tap(); await sleep(250); await shot('flip'); } }
    await go('#/lesson/' + id + '/task', id + '_task');
    const n = await p.evaluate(id => (MODULES.flatMap(m => m.lessons).find(s => s.id === id).tasks || []).length, id);
    for (let k = 0; k < n; k++) {
      if (await p.$('#ord')) {
        const tiles = await p.$$('#ord .opool .tile');
        for (let i = 0; i < tiles.length; i++) { const t = await p.$('#ord .opool .tile'); if (t) await t.tap(); await sleep(60); }
        await click(p, '#chk');
      } else await click(p, '#opts .opt');
      if (k === 0 && id === lessons[0]) await shot('task');
      await click(p, '#next');
    }
    if (id === lessons[0]) { await shot('task_end'); await go('#/lesson/' + id + '/words', id + '_words'); await shot('words'); }
  }
  await go('#/lesson/' + lessons[0] + '/gen', 'gen'); await shot('gen');
  await go('#/miss', 'miss');
  await go('#/control', 'control'); await shot('control');
  // the first weekly test this demo student has not taken yet (the demo pre-fills one as reviewed)
  const pt = await p.evaluate(() => { const k = Object.keys(localStorage).find(k => /demo$/.test(k)), w = JSON.parse(localStorage.getItem(k)).w;
    return Object.keys(window.CTRL || {}).find(id => !w[id]); });
  if (!pt) bad(tag + 'no weekly tests');
  else {
    await go('#/control/' + pt, 'point'); await shot('point');
    await go('#/control/' + pt + '/run', 'run'); await shot('run');
    const n = await p.evaluate(pt => CTRL[pt].test.length, pt);
    for (let k = 0; k < n; k++) {
      if (await p.$('#ord')) { const tiles = await p.$$('#ord .opool .tile'); for (let i = 0; i < tiles.length; i++) { const t = await p.$('#ord .opool .tile'); if (t) await t.tap(); await sleep(50); } }
      else await click(p, '#opts .opt');
      await click(p, '#nx');
    }
    await click(p, '#yes'); await sleep(700); await shot('test_review');
    const st = await p.evaluate(pt => { const k = Object.keys(localStorage).find(k => /demo$/.test(k)); return JSON.parse(localStorage.getItem(k)).w[pt]; }, pt);
    if (!st || st.status !== 'submitted') bad(tag + 'weekly test not stored', JSON.stringify(st));
  }
  await go('#/games', 'games'); await shot('games');
  await go('#/settings', 'settings'); await shot('settings');
  if (errs.length) bad(tag + 'console', [...new Set(errs)].slice(0, 6).join(' | '));
  await c.close();
}

(async () => {
  await new Promise(r => server.listening ? r() : server.on('listening', r));
  ORIGIN = 'http://localhost:' + server.address().port;
  const b = await puppeteer.launch({ headless: 'new', executablePath: require(process.env.HOME + '/.claude/engine/browser.js').exe });
  for (const app of ['math', 'chinese']) {
    if (only && only !== app) continue;
    for (const lang of ['kk', 'ru']) await run(b, app, lang);
  }
  if (!only || only === 'dash') {
    const c = await b.createBrowserContext(), p = await c.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.setViewport({ width: 1280, height: 800 });
    for (const app of ['math', 'chinese']) {
      await p.goto(ORIGIN + '/lp/dashboard.html?demo=1', { waitUntil: 'networkidle0' });
      await p.evaluate(a => localStorage.setItem('lp.dash.app', a), app);
      await p.reload({ waitUntil: 'networkidle0' }); await sleep(400);
      await p.screenshot({ path: OUT + 'dash_' + app + '.png' });
      await click(p, '[data-st]'); await sleep(300); await p.screenshot({ path: OUT + 'dash_' + app + '_student.png' });
      await p.evaluate(() => document.querySelector('.veil') && document.querySelector('.veil').remove());
      await click(p, '[data-tab=queue]'); await click(p, '[data-w]'); await sleep(300);
      await p.screenshot({ path: OUT + 'dash_' + app + '_work.png' });
      await click(p, '#acc'); await sleep(200);
    }
    if (errs.length) bad('dashboard console', errs.join(' | '));
    await c.close();
  }
  await b.close(); server.close();
  console.log(fails ? fails + ' problem(s)' : 'ok');
  process.exit(fails ? 1 : 0);
})();
