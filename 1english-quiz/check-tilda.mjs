// Puts tilda-quiz.html into a Tilda-like page (narrow column, Tilda's own link/heading CSS) and walks it in headless Chrome.
// Pixels are stubbed: nothing reaches Meta, TikTok or Google. node check-tilda.mjs   |  SHOTS=/dir node check-tilda.mjs
import { createRequire } from 'module';
import fs from 'fs';
import http from 'http';
const require = createRequire(process.env.HOME + '/.claude/engine/');
const puppeteer = require('puppeteer');
const here = new URL('.', import.meta.url);
const block = fs.readFileSync(new URL('tilda-quiz.html', here), 'utf8');
const EXEC = 'https://script.google.com/macros/s/TEST/exec';
const withUrl = u => block.replace(/var Q1E_SHEET_URL = '[^']*'/, () => `var Q1E_SHEET_URL = '${u}'`);
const page_ = (b) => `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="stylesheet" href="https://static.tildacdn.com/css/tilda-grid-3.0.min.css"><style>#allrecords a{color:#ff8562;text-decoration:none}</style>
<script src="https://static.tildacdn.com/js/tilda-scripts-3.0.min.js" defer></script></head><body class="t-body" style="margin:0">
<div id="allrecords" class="t-records"><div id="rec1" class="r t-rec" data-record-type="131"><div class="t123"><div class="t-container_100"><div class="t-width t-width_100">${b}</div></div></div></div></div></body></html>`;
const bodies = { '/live': page_(withUrl(EXEC)), '/test': page_(withUrl('')),
  '/narrow': page_(`<div style="max-width:560px;margin:0 auto;padding:0 20px">${withUrl(EXEC)}</div>`) };
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(bodies[q.url.split('?')[0]] || ''); }).listen(0);
const base = `http://localhost:${srv.address().port}`;
const assert = (c, m) => { if (!c) { console.error('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const b = await puppeteer.launch({ headless: 'new', executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
async function open(path = '/live', w = 375, h = 812, ctx, mode) {
  const p = await (ctx || await b.createBrowserContext()).newPage();
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, hasTouch: w < 700, isMobile: w < 700 });
  p.posts = []; p.errors = []; p.mode = mode || 'ok'; p.hits = [];
  p.on('pageerror', e => { p.errors.push(e.message); console.error('JS', e.message, e.stack?.slice(0, 300)); });
  await p.setRequestInterception(true);
  p.on('request', r => {
    const u = r.url();
    if (u.startsWith('https://script.google.com')) {
      p.posts.push(r.postData());
      if (p.mode === 'fail') return r.abort();
      return r.respond({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: p.mode === 'dup' ? '{"ok":false,"error":"duplicate"}' : '{"ok":true}' });
    }
    if (/facebook|tiktok/.test(new URL(u).hostname)) { p.hits.push(u); return r.respond({ status: 200, contentType: 'text/javascript', body: '' }); }
    const m = u.match(/1english-quiz\/img\/(\w+\.webp)$/);
    if (m) return p.noimg ? r.abort() : r.respond({ status: 200, contentType: 'image/webp', body: fs.readFileSync(new URL('img/' + m[1], here)) });
    r.continue();
  });
  await p.goto(base + path, { waitUntil: 'load' }); await wait(500);
  return p;
}
const step = p => p.evaluate(() => [...document.querySelectorAll('#q1e .step')].findIndex(s => s.classList.contains('on')));
const tap = async (p, i) => { const l = await p.$$('#q1e .step.on label'); await l[i].click(); await wait(600); };
const endKind = p => p.evaluate(() => document.getElementById('q1e').dataset.end || null);
const ev = p => p.evaluate(() => ({ fb: (fbq.queue || []).map(a => [...a].slice(0, 2).join(':')), tt: ttq.filter(a => Array.isArray(a)).map(a => a.slice(0, 2).join(':')) }));
const shot = (p, n) => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${n}.png` });
const go = async (p, n = '7011234567') => { for (const i of [2, 1, 0, 2, 0]) await tap(p, i); await p.type('#q1e-n', 'Тест Тестов'); await p.type('#q1e-p', n); };
const click = (p) => p.click('#q1e .next');
const noScroll = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

for (const [w, h] of [[375, 812], [320, 640], [768, 1024], [1280, 800]]) {
  const p = await open('/live?utm_source=tiktok&ttclid=abc', w, h);
  for (let s = 0; s < 6; s++) {
    assert(await step(p) === s && await noScroll(p), `${w}px: step ${s + 1} open, no horizontal scroll`);
    await shot(p, `${w}_${s}`); if (s < 5) await tap(p, [2, 1, 0, 2, 0][s]);
  }
  await p.close();
}
let p = await open('/live?utm_source=tiktok&utm_campaign=%D0%BB%D0%B8%D0%B4&ttclid=abc&x=1');
let e = await ev(p);
assert(e.fb.includes('init:2168758820343543') && e.fb.includes('track:PageView'), 'Meta PageView on load');
assert(e.tt.some(x => x.startsWith('page')) && p.hits.some(u => u.includes('sdkid=DA73T3BC77UC8FLJ5OLG')), 'TikTok pixel loads, page view on load');
await go(p);
assert(await p.$eval('#q1e-p', x => x.value) === '(701) 123-45-67', 'phone mask');
await click(p); await wait(700);
const d = Object.fromEntries(new URLSearchParams(p.posts[0]));
assert(p.posts.length === 1 && d.age === '26–35 жас' && d.goal === 'Шетелде жұмыс' && d.level.startsWith('Beginner') && d.since === 'Әлі бастамадым.' && d.ready === 'Иә, дәл қазір бастаймын' && d.name === 'Тест Тестов' && d.phone === '77011234567' && d.utm_campaign === 'лид' && d.ttclid === 'abc' && !d.x, 'lead: ' + JSON.stringify(d));
e = await ev(p);
assert(e.fb.filter(x => x === 'track:Lead').length === 1 && e.tt.filter(x => x === 'track:Lead').length === 1, 'one Lead in Meta, one in TikTok');
assert(await endKind(p) === 'thanks' && await p.$eval('#q1e a.ig', a => a.href === 'https://www.instagram.com/1eng.kz/' && getComputedStyle(a).color === 'rgb(255, 255, 255)'), 'thank-you with Instagram button');
await shot(p, 'thanks');
let back = await open('/live', 375, 812, p.browserContext());
assert(await endKind(back) === 'sent', 'second visit: «қабылданды», quiz closed');

for (const i of [0, 4]) { p = await open(); await tap(p, i); await p.reload(); await wait(400);
  assert(await endKind(p) === 'stop' && p.posts.length === 0 && !(await ev(p)).tt.includes('track:Lead'), `age answer ${i}: stop, survives reload, no lead`); }
await shot(p, 'stop');
p = await open(); await click(p); assert(await step(p) === 0 && await p.$eval('#q1e .err', x => x.classList.contains('on')), 'Next without an answer: error');
await tap(p, 1); await p.click('#q1e .prev'); await wait(200); await tap(p, 1); assert(await step(p) === 1, 'back and the same answer again moves on');
p = await open(); for (const i of [1, 0, 0, 0, 0]) await tap(p, i); await click(p); await wait(200);
assert(p.posts.length === 0 && await endKind(p) === null, 'empty form not sent');
await p.type('#q1e-n', 'Тест'); await p.type('#q1e-p', '70112'); await click(p); await wait(200); assert(p.posts.length === 0, 'short phone not sent'); await shot(p, 'form_error');
for (const [typed, want] of [['87011234567', '(701) 123-45-67'], ['77011234567', '(701) 123-45-67'], ['77771234567'.slice(1) + '9', '(777) 123-45-67'], ['+77011234567', '(701) 123-45-67']]) {
  await p.$eval('#q1e-p', x => { x.value = ''; }); await p.type('#q1e-p', typed); const v = await p.$eval('#q1e-p', x => x.value); assert(v === want, `typed ${typed} → ${v}`); }
await p.$eval('#q1e-p', x => { x.value = '+7 777 123 45 67'; x.dispatchEvent(new InputEvent('input', { inputType: 'insertReplacementText', bubbles: true })); });
assert(await p.$eval('#q1e-p', x => x.value) === '(777) 123-45-67', 'autofilled +7 777… keeps all digits');

p = await open('/live', 375, 812, null, 'dup'); await go(p); await click(p); await wait(500);
assert(await endKind(p) === 'sent' && !(await ev(p)).tt.includes('track:Lead'), 'known phone: «қабылданды», no Lead');
p = await open('/live', 375, 812, null, 'fail'); await go(p); await click(p); await wait(600);
assert(await endKind(p) === null && await p.$eval('#q1e .err', x => x.classList.contains('on')) && !(await ev(p)).fb.includes('track:Lead'), 'failed send: error on the form, no Lead');
await shot(p, 'fail'); p.mode = 'dup'; await click(p); await wait(500);
assert(await endKind(p) === 'thanks' && (await ev(p)).tt.filter(x => x === 'track:Lead').length === 1, 'retry after a lost answer counts as one Lead');
p = await open('/test'); await go(p); assert(await p.$eval('#q1e .test', x => x.offsetHeight > 0), 'empty SHEET_URL: red test notice'); await click(p); await wait(300);
assert(p.posts.length === 0 && !(await ev(p)).fb.includes('track:Lead'), 'empty SHEET_URL: nothing sent, no Lead');
p = await open('/narrow', 1280, 800); const r = await p.$eval('#q1e', x => { const q = x.getBoundingClientRect(); return [q.left, q.width]; });
assert(r[0] === 0 && r[1] === 1280, 'inside a 560 px column the quiz still fills the screen');
assert(p.errors.length === 0, 'no JS errors ' + p.errors.join(' | '));
await b.close(); srv.close();
