// node 1chinese/check.mjs [lessonRegex] [--voice] — validates course content; --voice also writes au/*.mp3
// that are missing (macOS `say -v Tingting -r 150` + ffmpeg). Exit 1 on any problem.
import fs from 'fs';
import vm from 'vm';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const ctx = { console };
ctx.window = ctx;            // in the browser window IS the global object; content files rely on that
vm.createContext(ctx);
const cdir = path.join(dir, 'content');
const files = fs.existsSync(cdir) ? fs.readdirSync(cdir).filter(f => f.endsWith('.js')).sort() : [];
for (const f of files) vm.runInContext(fs.readFileSync(path.join(cdir, f), 'utf8'), ctx, { filename: f });
vm.runInContext(fs.readFileSync(path.join(dir, 'course.js'), 'utf8'), ctx, { filename: 'course.js' });

const W = ctx.window, bad = [], AU = new Map();
const args = process.argv.slice(2), VOICE = args.includes('--voice');
const only = args.find(a => !a.startsWith('--')) ? new RegExp(args.find(a => !a.startsWith('--'))) : null;
const POSES = ['hero', 'teach', 'listen', 'greet', 'happy', 'oops', 'bye'];
const WHO = ['li', 'bao', 'both', 'lao'];
function err(where, msg) { bad.push(where + ': ' + msg); }
function bi(o, where) {
  if (!o || typeof o !== 'object') return err(where, 'missing {kk,ru}');
  for (const k of ['kk', 'ru']) if (typeof o[k] !== 'string' || !o[k].trim()) err(where, 'empty ' + k);
}
function voice(au, text, where) {
  if (!au) return;
  if (!/^[a-z0-9_]+$/.test(au)) err(where, 'au key must be [a-z0-9_]: ' + au);
  text = String(text).replace(/\[([^\]|]+)\|[^\]]+\]/g, '$1');
  if (AU.has(au) && AU.get(au) !== text) err(where, 'au "' + au + '" already voices «' + AU.get(au) + '», not «' + text + '»');
  else AU.set(au, text);
}
const TONES = new Set(['ma1', 'ma2', 'ma3', 'ma4']);
function task(q, where, lessonAu) {
  bi(q.q, where + '.q'); bi(q.why, where + '.why');
  if (!['listen', 'read', 'tone', 'ask', 'order'].includes(q.kind)) err(where, 'kind must be listen|read|tone|ask|order');
  if (q.pose && !POSES.includes(q.pose)) err(where, 'unknown pose ' + q.pose);
  if (q.au && !lessonAu.has(q.au) && !TONES.has(q.au)) err(where, 'au "' + q.au + '" is not voiced in this lesson (cards/story/dialog)');
  if (q.kind === 'listen' && !q.au) err(where, 'listen needs au');
  if (q.kind === 'order') {
    if (!Array.isArray(q.tiles) || q.tiles.length < 3 || q.tiles.length > 7) err(where, 'order needs 3–7 tiles in the right order');
    return;
  }
  const lists = Array.isArray(q.o) ? [q.o] : (q.o && q.o.kk && q.o.ru ? [q.o.kk, q.o.ru] : null);
  if (!lists) return err(where, 'o must be an array or {kk:[],ru:[]}');
  for (const o of lists) {
    if (o.length < 3 || o.length > 4) err(where, 'want 3–4 options');
    if (new Set(o).size !== o.length) err(where, 'duplicate options');
  }
  if (!(Number.isInteger(q.a) && q.a >= 0 && q.a < lists[0].length)) err(where, 'a out of range');
}

const seen = new Set();
for (const m of W.MODULES) {
  for (const s of m.lessons) {
    const w = s.id;
    if (!s.story) { if (!only || only.test(w)) err(w, 'no content yet'); continue; }
    const lessonAu = new Set();
    const v = (au, text, at) => { voice(au, text, at); if (au) lessonAu.add(au); };
    seen.add(w);
    s.story.forEach((sl, i) => {
      const at = w + '.story[' + i + ']', sh = sl.show || {};
      if (!POSES.includes(sl.pose)) err(at, 'unknown pose ' + sl.pose);
      bi(sl.say, at + '.say');
      if (sh.hz) v(sh.au, sh.hz, at);
      (sh.pair || []).forEach(p => v(p[2], p[0], at));
      (sh.grid || []).forEach(p => { v(p[2], p[0], at); if (p[3]) bi(p[3], at + '.grid mean'); });
    });
    (s.cards || []).forEach((c, i) => { const at = w + '.cards[' + i + ']'; if (!c.id || !c.hz || !c.py || !c.au) err(at, 'id, hz, py, au required'); v(c.au, c.hz, at); bi(c.mean, at + '.mean'); });
    const ids = new Set((s.cards || []).map(c => c.id));
    (s.dialog || []).forEach((l, i) => {
      const at = w + '.dialog[' + i + ']';
      if (l.note) return bi(l.note, at + '.note');
      if (!WHO.includes(l.who)) err(at, 'who must be li|bao|both|lao');
      if (!l.hz || !l.py || !l.au) err(at, 'hz, py, au required');
      bi(l.tr, at + '.tr'); v(l.au, l.hz, at);
      [...String(l.hz).matchAll(/\[[^\]|]+\|([^\]]+)\]/g)].forEach(x => ids.has(x[1]) || err(at, 'unknown card id ' + x[1]));
    });
    if (only && !only.test(w)) continue;
    bi(s.title, w + '.title'); bi(s.sub, w + '.sub');
    if (s.story.length < 6 || s.story.length > 10) err(w, 'story: want 6–10 slides');
    if (!s.cards || s.cards.length < 7 || s.cards.length > 12) err(w, 'cards: want 7–12');
    if (!s.dialog || s.dialog.filter(l => !l.note).length < 6) err(w, 'dialog: want ≥6 lines');
    if (!s.tasks || s.tasks.length < 8 || s.tasks.length > 10) err(w, 'tasks: want 8–10');
    (s.tasks || []).forEach((q, i) => task(q, w + '.tasks[' + i + ']', lessonAu));
    if (!(s.tasks || []).some(q => q.kind === 'order')) err(w, 'tasks: want at least one order task');
  }
  const n = m.lessons.length;
  for (const k of [3, 6, 9, 12].filter(x => x <= n)) {
    const id = m.lessons[k - 1].id;
    if (only && !only.test(id)) continue;
    const c = (W.CTRL || {})[id];
    if (!c) { err('CTRL.' + id, 'missing weekly test'); continue; }
    const want = k === n ? 15 : 10;
    if (!c.test || c.test.length !== want) err('CTRL.' + id, 'want ' + want + ' questions, got ' + (c.test || []).length);
    const pool = new Set();
    m.lessons.slice(0, k).forEach(s => {
      (s.cards || []).forEach(c => pool.add(c.au));
      (s.dialog || []).forEach(l => l.au && pool.add(l.au));
      (s.story || []).forEach(sl => { const sh = sl.show || {}; if (sh.au) pool.add(sh.au); (sh.pair || []).concat(sh.grid || []).forEach(p => pool.add(p[2])); });
    });
    (c.test || []).forEach((q, i) => task(q, 'CTRL.' + id + '[' + i + ']', pool));
  }
}

if (VOICE) {
  let made = 0;
  for (const [au, text] of AU) {
    const out = path.join(dir, 'au', au + '.mp3');
    if (fs.existsSync(out)) continue;
    const tmp = path.join(dir, 'au', '.' + au + '.' + process.pid + '.aiff');
    execFileSync('say', ['-v', 'Tingting', '-r', '150', '-o', tmp, text.replace(/[，。！？、]/g, m => m === '，' || m === '、' ? '，' : m)]);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse', '-ac', '1', '-b:a', '64k', out]);
    fs.unlinkSync(tmp); made++;
  }
  console.log('voiced ' + made + ' new file(s)');
}
for (const au of AU.keys()) if (!fs.existsSync(path.join(dir, 'au', au + '.mp3'))) err('au/' + au + '.mp3', 'missing audio (run with --voice)');

if (bad.length) { console.log(bad.slice(0, 80).join('\n')); console.log('\n' + bad.length + ' problem(s)'); process.exit(1); }
console.log('ok: ' + seen.size + ' lessons, ' + AU.size + ' voiced keys, ' + Object.keys(W.CTRL || {}).length + ' weekly tests');
