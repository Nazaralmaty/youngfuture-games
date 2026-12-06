// node 1math/check.mjs — validates course content: both languages, answers in range, tappable ids,
// generators over 300 runs, weekly tests after lessons 3/6/9/12. Exit 1 on any problem.
import fs from 'fs';
import vm from 'vm';
import path from 'path';
import { fileURLToPath } from 'url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const ctx = { console };
ctx.window = ctx;            // in the browser window IS the global object; content files rely on that
vm.createContext(ctx);
const files = fs.readdirSync(path.join(dir, 'content')).filter(f => f.endsWith('.js')).sort();
for (const f of files) vm.runInContext(fs.readFileSync(path.join(dir, 'content', f), 'utf8'), ctx, { filename: f });
vm.runInContext(fs.readFileSync(path.join(dir, 'course.js'), 'utf8'), ctx, { filename: 'course.js' });

const W = ctx.window, bad = [];
const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
function err(where, msg) { bad.push(where + ': ' + msg); }
function bi(o, where, min = 1) {
  if (!o || typeof o !== 'object') return err(where, 'missing {kk,ru}');
  for (const k of ['kk', 'ru']) if (typeof o[k] !== 'string' || o[k].trim().length < min) err(where, 'empty ' + k);
}
function task(q, where) {
  bi(q.q, where + '.q'); bi(q.why, where + '.why');
  const lists = Array.isArray(q.o) ? [q.o] : (q.o && q.o.kk && q.o.ru ? [q.o.kk, q.o.ru] : null);
  if (!lists) return err(where, 'o must be an array or {kk:[],ru:[]}');
  for (const o of lists) {
    if (o.length !== 5) err(where, 'ENT format needs 5 options, got ' + o.length);
    if (new Set(o.map(String)).size !== o.length) err(where, 'duplicate options ' + JSON.stringify(o));
    if (o.some(x => String(x).trim() === '')) err(where, 'empty option');
  }
  if (!(Number.isInteger(q.a) && q.a >= 0 && q.a < lists[0].length)) err(where, 'a out of range');
  if (q.svg && !/^<svg[\s>]/.test(q.svg)) err(where, 'svg must start with <svg');
}

const seen = new Set();
for (const m of W.MODULES) {
  for (const s of m.lessons) {
    if (only && !only.test(s.id)) continue;
    const w = s.id;
    if (!s.slides) { err(w, 'no content yet'); continue; }
    if (seen.has(w)) err(w, 'duplicate id'); seen.add(w);
    bi(s.title, w + '.title'); bi(s.sub, w + '.sub');
    if (s.slides.length < 6 || s.slides.length > 10) err(w, 'slides: want 6–10, got ' + s.slides.length);
    s.slides.forEach((sl, i) => {
      const at = w + '.slides[' + i + ']';
      bi(sl.title, at + '.title'); bi(sl.say, at + '.say');
      if (sl.kicker) bi(sl.kicker, at + '.kicker');
      if (sl.trap) bi(sl.trap, at + '.trap');
      if (sl.steps) sl.steps.forEach((st, k) => typeof st === 'string' || bi(st, at + '.steps[' + k + ']'));
      if (sl.svg && !/^<svg[\s>]/.test(sl.svg)) err(at, 'svg must start with <svg');
      if (sl.svg && !/viewBox="0 0 320 (180|200|220|240)"/.test(sl.svg)) err(at, 'svg viewBox must be 0 0 320 180..240');
    });
    if (!s.cards || s.cards.length < 4 || s.cards.length > 8) err(w, 'cards: want 4–8');
    const ids = new Set((s.cards || []).map(c => c.id));
    (s.cards || []).forEach((c, i) => { if (!c.id || !c.f) err(w + '.cards[' + i + ']', 'id and f required'); bi(c.name, w + '.cards[' + i + '].name'); bi(c.mean, w + '.cards[' + i + '].mean'); });
    bi(s.text, w + '.text', 200);
    for (const lang of ['kk', 'ru']) {
      const marks = [...String((s.text || {})[lang] || '').matchAll(/\[([^\]|]+)\|([^\]]+)\]/g)].map(x => x[2]);
      if (marks.length < 3) err(w + '.text.' + lang, 'want ≥3 [phrase|cardId] marks');
      marks.forEach(k => ids.has(k) || err(w + '.text.' + lang, 'unknown card id ' + k));
    }
    if (!s.tasks || s.tasks.length !== 10) err(w, 'tasks: want exactly 10, got ' + (s.tasks || []).length);
    (s.tasks || []).forEach((q, i) => task(q, w + '.tasks[' + i + ']'));
    if (!s.gen || s.gen.length < 3) err(w, 'gen: want ≥3 generators');
    (s.gen || []).forEach((g, i) => {
      for (let r = 0; r < 300; r++) {
        let q;
        try { q = g(R); } catch (e) { err(w + '.gen[' + i + ']', 'throws: ' + e.message); break; }
        const before = bad.length;
        task(q, w + '.gen[' + i + '] run ' + r);
        if (bad.length > before) { bad.splice(before + 1); break; }
      }
    });
  }
  const n = m.lessons.length;
  for (const k of [3, 6, 9, 12].filter(x => x <= n)) {
    const id = m.lessons[k - 1].id;
    if (only && !only.test(id)) continue;
    const c = (W.CTRL || {})[id];
    if (!c) { err('CTRL.' + id, 'missing weekly test'); continue; }
    const want = k === n ? 15 : 10;
    if (!c.test || c.test.length !== want) err('CTRL.' + id, 'want ' + want + ' questions, got ' + (c.test || []).length);
    (c.test || []).forEach((q, i) => task(q, 'CTRL.' + id + '[' + i + ']'));
  }
}
function R(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

if (bad.length) { console.log(bad.slice(0, 80).join('\n')); console.log('\n' + bad.length + ' problem(s)'); process.exit(1); }
console.log('ok: ' + seen.size + ' lessons, ' + Object.keys(W.CTRL || {}).length + ' weekly tests');
