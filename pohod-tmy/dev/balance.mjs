// Проверка баланса без экрана: простой бот играет кампанию. node dev/balance.mjs normal [прогонов] [подробно]
import { War } from '../js/sim2.js';
import { Battle } from '../js/sim.js';
import { book, WAR_LANDS, LEVELS } from '../js/war.js';
import { squadIndex } from '../js/data.js';
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const MEL = ['demon', 'knight', 'troll', 'pit', 'skeleton', 'wolf', 'goblin'], BACK = ['mage', 'banshee', 'shaman', 'archer'];
// расстановка: в первых рядах ближний бой, сзади стрелки; style меняет долю стрелков
export function form(owned, land, style = 'mix') {
  const B = book('normal'), foes = WAR_LANDS[land].squads.flatMap((q) => [...q[0], ...q[1], ...(q[2] || [])]).map((q) => q[0]);
  const val = (id) => { const s = B.stats(id, owned[id]), u = B.units[id]; let k = 1; for (const f of foes) k += (u.strong.includes(f) ? 0.12 : 0) - (u.weak.includes(f) ? 0.07 : 0); return s.count * (s.hp / 100) ** 0.5 * s.atk / s.spd * k; };
  const has = (a) => a.filter((i) => owned[i]).sort((a, b) => val(b) - val(a)); let m = has(MEL), b = has(BACK);
  const nb = style === 'ranged' ? 4 : style === 'melee' ? 0 : 2; b = b.slice(0, Math.max(nb, 6 - m.length)); m = m.slice(0, 6 - b.length); const a = [null, null, null, null, null, null];
  const tank = (id) => B.stats(id, owned[id]).hp * B.stats(id, owned[id]).count * (1 + B.stats(id, owned[id]).arm / 70); m.sort((x, y) => tank(y) - tank(x)); const slots = [0, 3, 1, 4, 2, 5]; for (const id of [...m, ...b]) a[slots.shift()] = id; return a;
}
export function fight(b, r, secs, hurry = 0.03) {
  const B = book(b.L ? Object.keys(LEVELS).find((k) => LEVELS[k] === b.L0) : 'normal'); let t = 0;
  while (t < secs) { b.step(1 / 30); t += 1 / 30; b.events.length = 0;
    if (b.state === 'fight') { b.lines.forEach((l, i) => { if (l && l.skill.cd <= 0 && r() < hurry) b.useSkill(i); }); if (b.bombs && b.foes.filter((f) => !f.dead).length > 6 && r() < 0.005) b.useBomb(); }
    if (b.state === 'gift') { b.onLand(b.land); const k = Object.keys(B.gifts); b.takeGift(k[Math.floor(r() * k.length)]); } if (b.state === 'won' || b.state === 'lost') break; } return t;
}
export function campaign(level, seed, log, style) {
  const B = book(level), r = rng(seed), S = { gold: 0, owned: { goblin: {}, archer: {} }, clear: 0, got: {} }; let secs = 0, per = [];
  for (let day = 1; day <= 140; day++) {
    for (let g = 0; g < 80; g++) {
      const nu = B.order.find((i) => !S.owned[i]), army = form(S.owned, Math.min(S.clear, 6), style).filter(Boolean), o = [];
      for (const id of army) for (const st in B.units[id].costs) { const l = S.owned[id][st] || 0; if (l < B.max(id, st)) o.push([B.cost(id, st, l) * (st === 'count' ? 0.6 : 1), id, st, B.cost(id, st, l)]); }
      o.sort((a, b) => a[0] - b[0]); if (nu && S.gold >= B.units[nu].price) { S.gold -= B.units[nu].price; S.owned[nu] = {}; if (log) console.log('   +', nu); continue; }
      if (o[0] && S.gold >= o[0][3] && (!nu || o[0][3] < B.units[nu].price * 0.5)) { S.gold -= o[0][3]; S.owned[o[0][1]][o[0][2]] = (S.owned[o[0][1]][o[0][2]] || 0) + 1; continue; } break;
    }
    const open = B.starts(S.clear).map((v, i) => (v ? i : -1)).filter((i) => i >= 0), start = open.length > 1 && r() < 0.4 ? open[open.length - 2] : open[open.length - 1], a = form(S.owned, Math.min(6, S.clear), style);
    const b = new War(a.map((id) => id && { id, up: S.owned[id] }), { level, land: start, rng: r, day }); b.L0 = LEVELS[level]; b.onLand = (i) => { S.clear = Math.max(S.clear, i + 1); b.gold += Math.round(WAR_LANDS[i].bonus * (S.got[i] ? 0.25 : 1)); S.got[i] = 1; };
    const t = fight(b, r, 2400), got = Math.round(b.gold * (b.state === 'won' ? 1 : B.L.keep)); secs += t; S.gold += got; per.push(t);
    if (log) console.log(`день ${day}: ${start + 1} → ${b.land + 1}-${b.squad + 1} (${squadIndex(b.land, b.squad)}), +${got}, ${Math.round(t)}с, ${a.map((i) => i || '·').join(' ')} ${b.state}`);
    if (b.state === 'won') return { level, day, min: Math.round(secs / 60), perDay: Math.round(secs / day) };
  } return { level, day: 999, clear: S.clear, min: Math.round(secs / 60) };
}
if (process.argv[1].endsWith('balance.mjs')) { const lv = process.argv[2] || 'normal', n = +process.argv[3] || 3; for (let i = 1; i <= n; i++) console.log(JSON.stringify(campaign(lv, i * 77, i === 1 && process.argv[4] !== undefined, process.argv[5]))); void Battle; }
