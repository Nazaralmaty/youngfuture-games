// Проверка баланса без экрана: простой бот играет кампанию. node dev/balance.mjs [сколько прогонов]
import { UNITS, UNIT_ORDER, LANDS, GIFTS, upgradeCost, upgradeMax, squadIndex, BOMB } from '../js/data.js';
import { Battle } from '../js/sim.js';
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function campaign(seed, log) {
  const r = rng(seed), S = { gold: 0, owned: { goblin: {} }, best: 0, clear: 0 };
  let secs = 0;
  for (let day = 1; day <= 90; day++) {
    // покупки: сперва новый отряд, если хватает, иначе самое дешёвое улучшение отрядов в строю
    const front = () => ['demon', 'wolf', 'knight', 'pit', 'skeleton', 'goblin'].filter((i) => S.owned[i]);
    const back = () => ['mage', 'shaman', 'archer'].filter((i) => S.owned[i]);
    const army = () => { const f = front(), b = back(); const mel = f.slice(0, 4 - Math.min(2, b.length)); return [...mel, ...b.slice(0, 4 - mel.length)]; };
    for (let guard = 0; guard < 60; guard++) {
      const nu = UNIT_ORDER.find((i) => !S.owned[i]);
      let opts = [];
      for (const id of army()) for (const st in UNITS[id].costs) { const l = S.owned[id][st] || 0; if (l < upgradeMax(id, st)) opts.push([upgradeCost(id, st, l) * (st === 'count' ? 0.6 : 1), id, st, upgradeCost(id, st, l)]); }
      opts.sort((a, b) => a[0] - b[0]);
      if (nu && S.gold >= UNITS[nu].price) { S.gold -= UNITS[nu].price; S.owned[nu] = {}; if (log) console.log('   +', nu); continue; }
      const o = opts[0];
      if (o && S.gold >= o[3] && (!nu || o[3] < UNITS[nu].price * 0.5)) { S.gold -= o[3]; S.owned[o[1]][o[2]] = (S.owned[o[1]][o[2]] || 0) + 1; continue; }
      break;
    }
    const start = Math.max(0, S.clear - (r() < 0.5 ? 1 : 0));
    const b = new Battle(army().map((id) => ({ id, up: S.owned[id] })), { land: Math.min(start, LANDS.length - 1), rng: r });
    let t = 0;
    while (t < 1200) {
      b.step(1 / 30); t += 1 / 30; b.events.length = 0;
      if (b.state === 'fight') b.lines.forEach((l, i) => { if (l.skill.cd <= 0 && r() < 0.02) b.useSkill(i); });
      if (b.state === 'gift') { S.clear = Math.max(S.clear, b.land + 1); b.gold += LANDS[b.land].bonus * (S.got?.[b.land] ? 0.25 : 1); (S.got ||= {})[b.land] = 1; const k = Object.keys(GIFTS); b.takeGift(k[Math.floor(r() * k.length)]); }
      if (b.state === 'won' || b.state === 'lost') break;
    }
    secs += t; S.gold += Math.round(b.gold);
    S.best = Math.max(S.best, squadIndex(b.land, b.squad));
    if (log) console.log(`день ${day}: старт ${start + 1}, дошёл ${b.land + 1}-${b.squad + 1}, золото +${Math.round(b.gold)}, ${Math.round(t)}с, ${army().join(',')} ${b.state}`);
    if (b.state === 'won') return { day, min: secs / 60 };
  }
  return { day: 99, min: secs / 60, clear: S.clear };
}
const n = +process.argv[2] || 3;
for (let i = 1; i <= n; i++) console.log(campaign(i * 77, i === 1));
