/* Trial entry against the REAL base: a fresh visitor opens 1chinese with ?ref=, starts a lesson with no number,
   the step lands in Supabase under the guest key, then leaves a test number and the progress moves onto it.
   Cleans up after itself (lp_delete_me on the test number). 375 px audit of the new screens.
   Run:  node lp/check_trial.cjs [shots dir] */
const fs = require('fs'), http = require('http'), path = require('path');
const puppeteer = require(process.env.HOME + '/.claude/engine/node_modules/puppeteer');
const ROOT = path.resolve(__dirname, '..');
const OUT = (process.argv[2] || '/tmp/lp_shots').replace(/\/?$/, '/');
fs.mkdirSync(OUT, { recursive: true });
const SRC = fs.readFileSync(path.join(__dirname, 'db.js'), 'utf8');
const BASE = SRC.match(/URL_BASE = '([^']+)'/)[1], ANON = SRC.match(/ANON = '([^']+)'/)[1];
const PHONE = '77000000077', REF = 'check_trial';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
}).listen(0);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const ok = (cond, name, info) => { if (!cond) { fails++; console.log('FAIL ' + name + (info ? ' → ' + info : '')); } };
const rpc = (fn, body) => fetch(BASE + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: ANON, 'Content-Type': 'application/json' },
  body: JSON.stringify(Object.assign({ p_app: 'chinese' }, body)) }).then(r => r.json());

async function audit(p, tag) {
  const r = await p.evaluate(() => {
    const out = { over: document.scrollingElement.scrollWidth - innerWidth, small: [] };
    document.querySelectorAll('button, a, input').forEach(el => {
      const b = el.getBoundingClientRect();
      if (!b.width || el.closest('.tabs.off')) return;
      if (b.height < 43.5 || b.width < 43.5) out.small.push((el.id || el.className) + ' ' + Math.round(b.width) + '×' + Math.round(b.height));
    });
    return out;
  });
  ok(r.over <= 1, tag + ' horizontal scroll', r.over + 'px');
  ok(!r.small.length, tag + ' small targets', r.small.join(', '));
}

(async () => {
  const b = await puppeteer.launch({ headless: 'new', executablePath: require(process.env.HOME + '/.claude/engine/browser.js').exe });
  const p = await (await b.createBrowserContext()).newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/favicon|\.mp4|\.mp3/.test(m.text())) errs.push(m.text()); });
  await p.setViewport({ width: 375, height: 760, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const S = () => p.evaluate(() => JSON.parse(localStorage.getItem('1chinese.v1')));
  try {
    await p.goto('http://localhost:' + server.address().port + '/1chinese/index.html?ref=' + REF, { waitUntil: 'networkidle0' });
    await sleep(400);
    ok(!/login/.test(await p.evaluate(() => location.hash)), 'first open goes to lessons, not the number screen');
    const guest = (await S()).guest;
    ok(/^g:[0-9a-f-]{36}$/.test(guest), 'guest key created', guest);

    await p.evaluate(() => document.querySelectorAll('.veil').forEach(v => v.remove()));
    await (await p.$('[data-lv]')).click(); await sleep(300);
    await (await p.$('#pick')).click(); await sleep(400);
    await p.evaluate(() => { location.hash = '#/lesson/h1/video'; }); await sleep(400);
    await (await p.$('#ok')).click(); await sleep(1800);

    let d = await rpc('lp_enter', { p_phone: guest });
    ok(d.profile && d.profile.src && d.profile.src.ref === REF, 'guest row in the base with ?ref', JSON.stringify(d.profile && d.profile.src));
    ok(d.profile && d.profile.level === 'hsk1', 'level saved for the guest', d.profile && d.profile.level);
    ok((d.progress || []).some(x => x.lesson === 'h1' && x.step === 'video'), 'guest step reached the base', JSON.stringify(d.progress));

    await p.evaluate(() => { location.hash = '#/home'; }); await sleep(400);
    await p.evaluate(() => document.querySelectorAll('.veil').forEach(v => v.remove()));
    ok(!!(await p.$('.next[data-nav="#/login"]')), 'home shows "save progress" for a guest');
    await audit(p, 'home_guest'); await p.screenshot({ path: OUT + 'trial_home.png' });

    await (await p.$('.next[data-nav="#/login"]')).click(); await sleep(400);
    await audit(p, 'save_screen'); await p.screenshot({ path: OUT + 'trial_save.png' });
    await p.type('#ph', PHONE.slice(1)); await sleep(100);
    await (await p.$('#go')).click(); await sleep(2500);
    const s = await S();
    ok(s.phone === PHONE && s.claimed === true, 'number saved and claimed', JSON.stringify({ phone: s.phone, claimed: s.claimed }));
    ok(!(await p.$('.next[data-nav="#/login"]')), 'banner gone after the number');

    d = await rpc('lp_enter', { p_phone: PHONE });
    ok((d.progress || []).some(x => x.lesson === 'h1' && x.step === 'video'), 'guest progress moved onto the number', JSON.stringify(d.progress));
    ok(d.profile && d.profile.src && d.profile.src.ref === REF && d.profile.claimed_at, 'source and claim time kept on the number');
    ok(!errs.length, 'console clean', errs.join(' | '));
  } finally {
    await rpc('lp_delete_me', { p_phone: PHONE }).catch(() => {});
    await b.close(); server.close();
    console.log(fails ? fails + ' failed' : 'ok');
    process.exit(fails ? 1 : 0);
  }
})();
