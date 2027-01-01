// Экраны, лагерь, управление и главный цикл.
import { UNITS, UNIT_ORDER, ENEMIES, LANDS, GIFTS, BOMB, STAT_NAMES, TOTAL, unitStats, upgradeCost, upgradeMax, squadIndex } from './data.js';
import { Battle } from './sim.js';
import { Renderer } from './render.js';
import { portrait } from './art.js';
import { load, store, wipe } from './save.js';
import * as snd from './audio.js';

const $ = (id) => document.getElementById(id);
const test = new URLSearchParams(location.search).get('test');
let S = load(), B = null, view = new Renderer($('view')), screen = 'title', paused = false, demo = null, slow = 0, cards = [], pick = null, reloadLater = false, callT = 0;
if (test) try { Object.assign(S, JSON.parse(test)); } catch (e) { /* обычная проверка без подмены */ }
if (test !== null) { const log = (k, m) => { let d = $('errs'); if (!d) { d = document.createElement('div'); d.id = 'errs'; d.style.cssText = 'position:fixed;left:0;top:60px;z-index:99;background:#900;font-size:11px;max-width:100%'; document.body.append(d); } d.textContent += k + ': ' + m + ' | '; }; window.addEventListener('error', (e) => log('error', e.message)); window.addEventListener('unhandledrejection', (e) => log('promise', e.reason)); for (const k of ['error', 'warn']) { const o = console[k]; console[k] = (...a) => { log(k, a.join(' ')); o(...a); }; } }
const save = () => store(S);
const fmt = (n) => Math.round(n).toLocaleString('ru-RU');
const pics = {};
const pic = (id) => pics[id] || (pics[id] = portrait(id, 78, 2).toDataURL());
const owned = (id) => !!S.owned[id];
const enemyNames = (land) => [...new Set(LANDS[land].squads.flat().map((q) => q[0]))];

// ---------- экраны ----------
function show(name) {
  screen = name;
  for (const s of ['title', 'camp', 'battle']) $(s).classList.toggle('on', s === name);
  snd.setMood(name === 'battle' ? 'war' : 'camp');
  if (name !== 'battle') { view.setInset(name === 'title' ? Math.min(150, innerHeight * 0.2) : 0); startDemo(); }
}
function sheet(html, mid) { $('sheetBody').innerHTML = html; $('sheet').className = 'over on' + (mid ? ' mid' : ''); $('sheetBody').scrollTop = 0; }
function closeSheet() { $('sheet').className = 'over'; pick = null; }
function startDemo() {
  const ids = UNIT_ORDER.filter(owned).slice(-4).reverse();
  const full = (id) => ({ id, up: { count: UNITS[id].size - UNITS[id].start } });
  const army = screen === 'title' && S.best < 8 ? ['knight', 'skeleton', 'shaman', 'archer'] : ids;
  demo = new Battle(army.map(full), { land: Math.min(S.clear, 5) }); demo.nextX = demo.squadX = 1e9; demo.foes = []; demo.peace = true; view.reset();
}

// ---------- лагерь ----------
function canUp(id) { return Object.keys(UNITS[id].costs).some((st) => { const l = S.owned[id][st] || 0; return l < upgradeMax(id, st) && upgradeCost(id, st, l) <= S.gold; }); }
function renderCamp() {
  $('day').textContent = `День ${S.day}` + (S.circle ? ` · круг ${S.circle + 1}` : '');
  $('gold').textContent = fmt(S.gold);
  $('bombBtn').innerHTML = `💣 ${S.bombs}/${BOMB.max}<br><span class="coin">${BOMB.price}</span>`;
  $('bombBtn').disabled = S.bombs >= BOMB.max || S.gold < BOMB.price;
  $('goBtn').disabled = !S.army.length;
  const L = LANDS[S.start], foes = enemyNames(S.start);
  const next = UNIT_ORDER.find((i) => !owned(i));
  $('campBody').innerHTML = `
    <div class="sec">Откуда начать<small>${S.best ? `рекорд: застава ${S.best} из ${TOTAL}` : ''}</small></div>
    <div class="path">${LANDS.map((l, i) => `<button class="node ${i <= S.clear ? 'open' : ''} ${i === S.start ? 'sel' : ''}" data-act="land" data-i="${i}" aria-label="${l.name}"><b>${i <= S.clear ? i + 1 : '🔒'}</b></button>`).join('')}</div>
    <div class="where"><div class="pics">${foes.map((f) => `<img src="${pic(f)}" alt="">`).join('')}</div><div><b>${L.name}</b><br>${foes.map((f) => ENEMIES[f].name).join(', ')}</div></div>
    <div class="sec">Строй<small>перетащи, чтобы поменять</small></div>
    <div class="slots" id="slots">${[3, 2, 1, 0].map((i) => { const id = S.army[i]; return id ? `<div class="slot ${i === 0 ? 'front' : ''}" data-slot="${i}"><img src="${pic(id)}" alt=""><span>${i === 0 ? 'фронт' : i === S.army.length - 1 ? 'тыл' : i + 1 + '-й ряд'}</span></div>` : `<div class="slot empty">пусто</div>`; }).join('')}</div>
    <div class="sec">Орда<small>коснись, чтобы улучшить</small></div>
    <div class="grid">${UNIT_ORDER.map((id) => {
    const u = UNITS[id];
    if (!owned(id)) return `<button class="ucard lock ${S.gold >= u.price ? 'can' : ''}" data-act="unit" data-id="${id}"><img src="${pic(id)}" alt="">${u.name}<span class="coin">${fmt(u.price)}</span></button>`;
    const s = unitStats(id, S.owned[id]);
    return `<button class="ucard" data-act="unit" data-id="${id}"><img src="${pic(id)}" alt="">${S.army.includes(id) ? '<i class="in"></i>' : ''}${canUp(id) ? '<i class="up">↑</i>' : ''}${u.name}<small>${s.count} из ${u.size}</small></button>`;
  }).join('')}</div>`;
  if (next && S.day === 2 && !S.seen.camp) { S.seen.camp = 1; save(); }
}
function statLine(id, st) {
  const up = S.owned[id], l = up[st] || 0, now = unitStats(id, up), nx = unitStats(id, { ...up, [st]: l + 1 }), max = l >= upgradeMax(id, st);
  const f = { spd: (s) => (1 / s.spd).toFixed(2) + ' в сек', range: (s) => s.range + (s.range < 5 ? ' ряда' : ' рядов'), skill: (s) => 'уровень ' + (s.skill + 1), count: (s) => s.count + ' в отряде' }[st] || ((s) => s[st]);
  const name = st === 'skill' ? UNITS[id].skill.name : STAT_NAMES[st];
  const c = max ? 0 : upgradeCost(id, st, l);
  return `<div class="uprow"><div>${name}<small>${f(now)}${max ? '' : ` → <b>${f(nx)}</b>`}</small></div>${max ? '<div class="buy max">макс</div>' : `<button class="buy" data-act="up" data-id="${id}" data-st="${st}" ${S.gold < c ? 'disabled' : ''}><span class="coin">${fmt(c)}</span></button>`}</div>`;
}
function unitSheet(id) {
  const u = UNITS[id], has = owned(id), i = S.army.indexOf(id), y = $('sheetBody').scrollTop, same = pick === id;
  const names = (a) => a.map((e) => ENEMIES[e].name.toLowerCase()).join(', ');
  sheet(`<div class="uh"><img src="${pic(id)}" alt=""><div><h2>${u.name}</h2><div class="vs"><b>Сильны:</b> ${names(u.strong)}<br><i>Слабы:</i> ${names(u.weak)}</div></div><button class="ic" data-act="close" aria-label="Закрыть">✕</button></div>
    <div class="skl"><b>${u.skill.name}.</b> ${u.skill.text}.</div>
    ${has ? `<div class="ups">${Object.keys(u.costs).map((s) => statLine(id, s)).join('')}</div>
      <div class="acts"><button class="btn alt" data-act="place" data-id="${id}" ${i >= 0 && S.army.length === 1 ? 'disabled' : ''}>${i >= 0 ? 'Убрать из строя' : S.army.length < 4 ? 'Поставить в строй' : 'Заменить задний ряд'}</button></div>`
    : `<p class="note">${u.ranged ? 'Бьют издалека: ставь за спины бойцов.' : u.size === 1 ? 'Один, но стоит целого отряда.' : 'Бойцы ближнего боя: место в первых рядах.'} Начальный отряд: ${u.start}, потом можно призвать до ${u.size}.</p>
      <div class="acts"><button class="btn big" data-act="hire" data-id="${id}" ${S.gold < u.price ? 'disabled' : ''}><span class="coin">${S.gold < u.price ? `не хватает ${fmt(u.price - S.gold)}` : `Призвать за ${fmt(u.price)}`}</span></button></div>`}`);
  pick = id; if (same) { $('sheetBody').scrollTop = y; $('sheetBody').style.animation = 'none'; } else $('sheetBody').style.animation = '';
  $('gold').textContent = fmt(S.gold);
}

// ---------- бой ----------
function go() {
  B = new Battle(S.army.map((id) => ({ id, up: S.owned[id] })), { land: S.start, circle: S.circle, bombs: S.bombs });
  B.bombs0 = S.bombs; B.from = S.start; paused = false; slow = 0; view.reset(); show('battle'); closeSheet();
  buildCards(); hud(true); snd.play('horn'); call(LANDS[S.start].name);
  requestAnimationFrame(fit);
}
function fit() { const h = $('panel').offsetHeight; document.documentElement.style.setProperty('--ph', h + 'px'); if (screen === 'battle') view.setInset(h); }
function buildCards() {
  $('cards').innerHTML = ''; cards = B.lines.map(() => {
    const d = document.createElement('div'); d.className = 'card'; d.setAttribute('role', 'button'); d.tabIndex = 0;
    d.innerHTML = '<img alt=""><div class="cd"></div><div class="m"></div><div class="n"></div><div class="nm"></div><div class="hp"><u></u></div>';
    const q = (s) => d.querySelector(s); return { d, img: q('img'), cd: q('.cd'), m: q('.m'), n: q('.n'), nm: q('.nm'), hp: q('u'), id: '' };
  });
  // справа стоит передний ряд, как и на поле
  [...cards].reverse().forEach((c) => $('cards').append(c.d));
  cards.forEach((c, i) => { c.d.dataset.card = i; });
}
const set = (o, k, v) => { if (o['_' + k] !== v) { o['_' + k] = v; return true; } return false; };
function hud(force) {
  const foe = B.foeLines.find((l) => B.foes.some((f) => f.line === l && !f.dead)), front = B.lines.find((l) => B.alive(l));
  let ready = 0;
  cards.forEach((c, i) => {
    const l = B.lines[i], n = B.alive(l), s = l.skill, on = s.active > 0 && s.dur > 1;
    if (set(c, 'id', l.id) || force) { c.img.src = pic(l.id); c.nm.textContent = l.def.skill.name; c.d.setAttribute('aria-label', l.def.name + ': ' + l.def.skill.name); }
    if (set(c, 'n', n)) c.n.textContent = n || '☠';
    const hp = Math.round(B.lineHp(l) * 100); if (set(c, 'hp', hp)) c.hp.style.width = hp + '%';
    const cd = on ? 0 : Math.round(s.cd / (s.max * B.mod.cd) * 50) / 50; if (set(c, 'cd', cd)) c.cd.style.transform = `scaleY(${Math.min(1, cd)})`;
    const rd = n > 0 && s.cd <= 0; if (rd && B.state === 'fight') ready++;
    const cls = 'card' + (l === front ? ' front' : '') + (n ? '' : ' dead') + (on && n ? ' act' : rd ? ' ready' : '') + (rd && !S.seen.skill && B.state === 'fight' ? ' pulse' : '');
    if (set(c, 'cls', cls)) { const dr = c.d.classList.contains('drag'); c.d.className = cls + (dr ? ' drag' : ''); }
    const v = foe ? (l.def.strong.includes(foe.id) ? 1 : l.def.weak.includes(foe.id) ? -1 : 0) : 0;
    if (set(c, 'v', v)) { c.m.textContent = v > 0 ? '▲' : v < 0 ? '▼' : ''; c.m.className = 'm ' + (v > 0 ? 'good' : 'bad'); }
  });
  if (set(view, 'gold', B.gold) || force) $('bgold').textContent = fmt(B.gold);
  const key = B.land + '-' + B.squad + '-' + B.foes.filter((f) => !f.dead).length;
  if (set(view, 'key', key) || force) {
    $('land').textContent = LANDS[B.land].name;
    $('pips').innerHTML = LANDS[B.land].squads.map((_, i) => `<i class="${i < B.squad ? 'on' : i === B.squad ? 'now' : ''}"></i>`).join('');
    $('ahead').innerHTML = B.foeLines.map((l) => [l, B.foes.filter((f) => f.line === l && !f.dead).length]).filter((q) => q[1]).map(([l, n]) => `<span><img src="${pic(l.id)}" alt="${l.def.name}"><b>${n}</b></span>`).join('');
  }
  const t = B.foes.find((f) => f.id === 'titan' && !f.dead); $('boss').classList.toggle('on', !!t); if (t) $('bossHp').style.width = Math.max(0, t.hp / t.max * 100) + '%';
  const sp = 'x' + S.speed; if (set(view, 'sp', sp) || force) $('speed').textContent = sp;
  $('throw').classList.toggle('on', B.bombs > 0); $('throw').disabled = B.state !== 'fight'; if (set(view, 'bm', B.bombs) || force) $('throw').innerHTML = `💣<b>${B.bombs}</b>`;
  hint(ready);
}
function hint(ready) {
  let t = '';
  if (B.state === 'fight') {
    if (ready && !S.seen.skill) t = 'Коснись светлой карточки: сработает умение';
    else if (S.seen.skill && B.lines.length > 1 && !S.seen.swap && B.time > 9) t = 'Перетащи карточку на другую, чтобы сменить ряд';
    else if (B.bombs && !S.seen.bomb && S.seen.skill) t = 'Кнопка 💣 отправит подрывника в гущу врагов';
  } else if (B.state === 'march' && !S.seen.arrow && B.lines.length > 1 && S.seen.swap) t = '▲ силён против этих врагов, ▼ слаб';
  if (set(view, 'hint', t)) { $('hint').textContent = t; $('hint').classList.toggle('on', !!t); $('hint').classList.toggle('high', B.bombs > 0); if (t.startsWith('▲')) setTimeout(() => { S.seen.arrow = 1; save(); }, 5000); }
}
function call(s) { const c = $('call'); c.textContent = s; c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); }
function useSkill(i) { if (!B || paused) return; if (B.useSkill(i)) { S.seen.skill = 1; } else snd.play('no'); }

const SND = { hit: 'hit', block: 'block', shoot: 'shoot', boom: 'boom', skill: 'skill', swap: 'swap', rise: 'rise', judge: 'judge' };
function drain() {
  const list = B.events; B.events = []; view.events(B, list);
  for (const e of list) {
    if (e.t === 'hit') snd.play(e.crit ? 'crit' : 'hit');
    else if (e.t === 'shoot') snd.play(e.kind === 'arrow' ? 'shoot' : 'magic');
    else if (SND[e.t]) snd.play(SND[e.t]);
    if (e.t === 'die') { snd.play('die'); if (e.gold) snd.play('coin'); if (e.big) slow = e.id === 'titan' ? 1.1 : 0.45; }
    if (e.t === 'skill') call(e.name);
    if (e.t === 'boom' && e.r > 60) slow = Math.max(slow, 0.12);
    if (e.t === 'land') { call(LANDS[e.land].name); snd.play('horn'); }
    if (e.t === 'engage' && B.foeLines.some((l) => l.id === 'treasurer')) { call('Казначей с золотом!'); snd.play('coin'); }
    if (e.t === 'engage' && B.foeLines.some((l) => l.id === 'titan')) { call('Титан'); snd.setMood('boss'); snd.play('judge'); }
    if (e.t === 'streak') call(e.n >= 15 ? `Бойня! ${e.n}` : `Резня! ${e.n}`);
    if (e.t === 'engage' && B.foeLines.some((l) => l.id === 'captain')) { call('Капитан'); snd.play('horn'); }
    if (e.t === 'flee') call('Казначей бежит!');
    if (e.t === 'landDone') landDone(e.land);
    if (e.t === 'won') setTimeout(() => finish('won'), 1500);
    if (e.t === 'lost') setTimeout(() => finish('lost'), 1100);
  }
}
function landDone(i) {
  const first = !S.got[i]; B.gold += Math.round(LANDS[i].bonus * (first ? 1 : 0.25) * (1 + S.circle * 0.5)); S.got[i] = 1; S.clear = Math.max(S.clear, i + 1); save(); snd.play('win');
  const no = new Set(); if (!B.men.some((m) => m.dead)) no.add('raise'); if (!B.men.some((m) => !m.dead && m.hp < m.max * 0.8)) no.add('feast'); if (i > 4) no.add('greed');
  const all = Object.keys(GIFTS).filter((g) => !no.has(g)).sort(() => Math.random() - 0.5).slice(0, 3);
  setTimeout(() => sheet(`<h2>${LANDS[i].name} пала</h2><p class="note">${first ? `Добыча: ${fmt(LANDS[i].bonus)} золота. Теперь поход можно начать с земли «${LANDS[i + 1].name}». ` : ''}Выбери дар тьмы до конца похода.</p>${all.map((g) => `<button class="gift" data-act="gift" data-g="${g}"><em>${GIFTS[g].icon}</em><span><b>${GIFTS[g].name}</b><small>${GIFTS[g].text}</small></span></button>`).join('')}`, true), 700);
}
const DEEDS = {
  first: ['Первая кровь', 'Убить 10 людей', 50, () => S.kills >= 10], village: ['Деревня наша', 'Взять первую землю', 80, () => S.clear >= 1],
  k500: ['Мясорубка', 'Убить 500 людей', 500, () => S.kills >= 500], four: ['Полный строй', 'Собрать четыре ряда', 300, () => S.army.length === 4],
  max: ['Кузница тьмы', 'Полностью улучшить отряд', 800, () => Object.keys(S.owned).some((id) => Object.keys(UNITS[id].costs).every((st) => (S.owned[id][st] || 0) >= upgradeMax(id, st)))],
  long: ['Три земли подряд', 'Взять три земли за один поход', 600, () => B && B.land - B.from >= 3], city: ['Столица пала', 'Взять Столицу', 1500, () => S.clear >= 5],
  demon: ['Из глубин', 'Призвать Демона', 1000, () => owned('demon')], titan: ['Гибель Титана', 'Свергнуть Титана', 3000, () => S.won > 0],
};
function deeds() { const got = []; for (const k in DEEDS) if (!S.deeds[k] && DEEDS[k][3]()) { S.deeds[k] = 1; S.gold += DEEDS[k][2]; got.push(DEEDS[k]); } return got; }
function finish(how) {
  if (!B || B.done) return; B.done = true;
  const at = squadIndex(B.land, B.squad) + (how === 'won' ? 1 : 0), rec = at > S.best, day = S.day;
  S.gold += B.gold; S.kills += B.kills; S.earned += B.gold; S.best = Math.max(S.best, at); S.bombs = Math.min(BOMB.max, B.bombs); S.day++;
  if (how === 'won') { S.won++; if (!S.bestDays || day < S.bestDays) S.bestDays = day; }
  const got = deeds(); save(); snd.setMood('camp'); snd.play(how === 'won' ? 'win' : 'lose');
  const foe = B.foeLines.find((l) => B.foes.some((f) => f.line === l && !f.dead)), goodU = foe ? UNIT_ORDER.filter((u) => UNITS[u].strong.includes(foe.id)) : [], nextU = UNIT_ORDER.find((u) => !owned(u));
  const tip = how === 'won' ? `Королевство пало за ${day} ${day % 10 === 1 && day % 100 !== 11 ? 'день' : day % 10 > 1 && day % 10 < 5 && (day % 100 < 10 || day % 100 > 20) ? 'дня' : 'дней'}. Можно начать новый круг: отряды останутся, враги станут сильнее, а золота больше.`
    : `${foe ? `${foe.id === 'titan' || foe.id === 'captain' ? `Вас остановил <b>${foe.def.name}</b>.` : `Вас остановили: <b>${foe.def.name.toLowerCase()}</b>.`}${goodU.length ? ` Против них хороши ${goodU.slice(0, 3).map((u) => UNITS[u].name.toLowerCase()).join(', ')}.` : foe.id === 'captain' ? ' Он бьёт по площади: встреть его свежим передним рядом или бомбой.' : ' Светлый круг на земле показывает, куда ударит луч: включай Твердыню заранее.'}` : ''}${nextU ? (S.gold >= UNITS[nextU].price ? ` Хватает золота на новый отряд: ${UNITS[nextU].name.toLowerCase()}.` : ` До отряда «${UNITS[nextU].name}» осталось ${fmt(UNITS[nextU].price - S.gold)}.`) : ''}`;
  sheet(`<h2>${how === 'won' ? 'Титан повержен' : how === 'flee' ? 'Отступление' : 'Орда пала'}</h2>
    <div class="stats"><div class="g"><b>+${fmt(B.gold)}</b>золота</div><div><b>${fmt(B.kills)}</b>убито</div><div><b>${at}/${TOTAL}</b>${rec ? 'новый рекорд' : 'застав'}</div></div>
    ${got.map((d) => `<div class="deed ok" style="margin-bottom:7px"><span>🏆</span><span>${d[0]}<small>${d[1]}</small></span><span>+${d[2]}</span></div>`).join('')}
    <p class="note">${tip}</p><div class="list">${how === 'won' ? '<button class="btn big" data-act="circle">Новый круг</button><button class="btn ghost" data-act="home">В лагерь</button>' : '<button class="btn big" data-act="home">В лагерь</button>'}</div>`, true);
}
function home() { B = null; if (reloadLater) { location.reload(); return; } closeSheet(); S.start = Math.min(S.start, S.clear, LANDS.length - 1); show('camp'); renderCamp(); $('campBody').scrollTop = 0; }

function menu() {
  const n = Object.keys(S.deeds).length;
  sheet(`<div class="uh"><div><h2>Меню</h2></div><button class="ic" data-act="close" aria-label="Закрыть">✕</button></div>
    <div class="stats"><div><b>${fmt(S.kills)}</b>убито</div><div class="g"><b>${fmt(S.earned)}</b>добыто</div><div><b>${S.bestDays || '—'}</b>дней до победы</div></div>
    <div class="list"><button class="btn alt" data-act="sound">Звук: ${S.sound ? 'включён' : 'выключен'}</button></div>
    <div class="sec">Трофеи<small>${n} из ${Object.keys(DEEDS).length}</small></div><div class="ups">${Object.entries(DEEDS).map(([k, d]) => `<div class="deed ${S.deeds[k] ? 'ok' : ''}"><span>${S.deeds[k] ? '🏆' : '·'}</span><span>${d[0]}<small>${d[1]}</small></span><span>+${d[2]}</span></div>`).join('')}</div>
    <div class="list"><button class="btn ghost" data-act="wipe">Начать игру заново</button></div>`);
}

// ---------- нажатия ----------
// Звук браузер разрешает только после касания
let touched = false;
function gesture() { if (!touched) { touched = true; snd.setSound(S.sound); } snd.unlock(); }
const acts = {
  enter() { show('camp'); renderCamp(); if (!S.seen.start) { S.seen.start = 1; save(); go(); } },
  close: closeSheet, menu,
  land(d) { const i = +d.i; if (i > S.clear) { snd.play('no'); return; } S.start = i; save(); snd.play('tap'); renderCamp(); },
  unit(d) { snd.play('tap'); unitSheet(d.id); },
  hire(d) { const u = UNITS[d.id]; if (S.gold < u.price) return; S.gold -= u.price; S.owned[d.id] = {}; if (S.army.length < 4) u.ranged ? S.army.push(d.id) : S.army.unshift(d.id); deeds(); save(); snd.play('horn'); pick = d.id; unitSheet(d.id); renderCamp(); },
  up(d) { const l = S.owned[d.id][d.st] || 0, c = upgradeCost(d.id, d.st, l); if (S.gold < c || l >= upgradeMax(d.id, d.st)) return; S.gold -= c; S.owned[d.id][d.st] = l + 1; deeds(); save(); snd.play('buy'); unitSheet(d.id); renderCamp(); },
  place(d) { const i = S.army.indexOf(d.id); if (i >= 0) { if (S.army.length > 1) S.army.splice(i, 1); } else { if (S.army.length >= 4) S.army.pop(); UNITS[d.id].ranged ? S.army.push(d.id) : S.army.unshift(d.id); } deeds(); save(); snd.play('swap'); closeSheet(); renderCamp(); },
  bomb() { if (S.gold < BOMB.price || S.bombs >= BOMB.max) return; S.gold -= BOMB.price; S.bombs++; save(); snd.play('buy'); renderCamp(); },
  go,
  throw() { if (!paused && B.useBomb()) { S.seen.bomb = 1; snd.play('swap'); } },
  speed() { S.speed = S.speed === 1 ? 2 : 1; save(); snd.play('tap'); hud(); },
  pause() { if (!B || B.done || B.state === 'gift' || B.state === 'won' || B.state === 'lost') return; paused = true; sheet(`<h2>Пауза</h2><p class="note">Добыто ${fmt(B.gold)} золота. При отступлении оно останется у вас.</p><div class="list"><button class="btn big" data-act="resume">Продолжить</button><button class="btn alt" data-act="sound2">Звук: ${S.sound ? 'включён' : 'выключен'}</button><button class="btn ghost" data-act="flee">Отступить в лагерь</button></div>`, true); },
  resume() { paused = false; closeSheet(); },
  flee() { paused = false; finish('flee'); },
  gift(d) { closeSheet(); snd.play('skill'); B.takeGift(d.g); drain(); },
  home, circle() { S.circle++; S.clear = 0; S.start = 0; S.best = 0; S.got = {}; S.day = 1; save(); home(); },
  sound() { S.sound = !S.sound; snd.setSound(S.sound); save(); menu(); },
  sound2() { S.sound = !S.sound; snd.setSound(S.sound); save(); acts.pause(); },
  wipe() { sheet('<h2>Стереть всё?</h2><p class="note">Отряды, золото и трофеи исчезнут навсегда.</p><div class="list"><button class="btn big" data-act="close">Оставить</button><button class="btn ghost" data-act="wipe2">Стереть и начать заново</button></div>', true); },
  wipe2() { S = wipe(); home(); },
};
document.addEventListener('click', (e) => {
  gesture();
  const t = e.target.closest('[data-act]');
  if (t && !t.disabled) acts[t.dataset.act](t.dataset);
  else if (e.target.id === 'sheet' && pick) closeSheet();
});
// Перетаскивание рядов: в бою и в лагере одинаково
let drag = null;
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.card,.slot[data-slot]'); if (!el || drag) return;
  drag = { el, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, card: el.classList.contains('card') };
  try { el.setPointerCapture(e.pointerId); } catch (q) { /* палец уже поднят */ }
});
document.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) > 12) { drag.moved = true; drag.el.classList.add('drag'); }
  if (drag.moved) drag.el.style.transform = `translate(${dx}px,${Math.max(-40, Math.min(20, dy))}px) scale(1.05)`;
});
function drop(e) {
  if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; d.el.classList.remove('drag'); d.el.style.transform = '';
  if (e.type === 'pointercancel') return;
  gesture();
  const from = +(d.card ? d.el.dataset.card : d.el.dataset.slot);
  if (!d.moved) { if (d.card) useSkill(from); else { snd.play('tap'); unitSheet(S.army[from]); } return; }
  let to = -1, best = 1e9; for (const q of document.querySelectorAll(d.card ? '.card' : '.slot[data-slot]')) { const r = q.getBoundingClientRect(), k = Math.abs(r.left + r.width / 2 - e.clientX); if (k < best) { best = k; to = +(d.card ? q.dataset.card : q.dataset.slot); } }
  if (to < 0 || to === from) return;
  if (d.card) { if (B && !paused && B.swap(from, to)) { S.seen.swap = 1; hud(true); } } else { [S.army[from], S.army[to]] = [S.army[to], S.army[from]]; save(); snd.play('swap'); renderCamp(); }
}
document.addEventListener('pointerup', drop); document.addEventListener('pointercancel', drop);
document.addEventListener('keydown', (e) => { if (e.key >= '1' && e.key <= '4' && B) useSkill(+e.key - 1); if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.card) useSkill(+e.target.dataset.card); });
for (const n of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu']) document.addEventListener(n, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (!e.target.closest('.scroll,.sheet')) e.preventDefault(); }, { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); snd.hush(); if (B && !paused && !$('sheet').classList.contains('on')) acts.pause(); } else { snd.wake(); lastT = 0; } });

// ---------- цикл ----------
let lastT = 0, acc = 0, hudT = 0; const DT = 1 / 60;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = lastT ? Math.min(0.06, (t - lastT) / 1000) : DT; lastT = t;
  if (B) {
    const hold = paused || B.done; slow = Math.max(0, slow - dt);
    acc += hold ? 0 : dt * S.speed * (slow > 0 ? 0.3 : 1);
    while (acc >= DT) { B.step(DT); acc -= DT; if (B.events.length) drain(); if (!B) return; }
    view.draw(B, paused ? 0 : dt);
    hudT += dt; if (hudT > 0.08) { hudT = 0; hud(); }
  } else if (demo) { demo.front += 46 * dt; for (const m of demo.men) m.at += dt; walkDemo(dt); view.draw(demo, dt); }
}
function walkDemo() { demo.lines.forEach((l, li) => { const q = demo.men.filter((m) => m.line === l); q.forEach((m, i) => { const h = demo.home(li, i, q.length, m.big); m.x = demo.front + 40 + h.x; m.y = h.y; m.anim = 'walk'; }); }); }
function resize() { view.resize(window.innerWidth, window.innerHeight); fit(); }
window.addEventListener('resize', resize); window.addEventListener('orientationchange', () => setTimeout(resize, 250));

const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
$('installTip').textContent = standalone ? '' : /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 'На iPhone: «Поделиться», затем «На экран Домой». Игра откроется на весь экран и без интернета.' : 'Добавь игру на главный экран: откроется на весь экран и без интернета.';
if (S.seen.start) $('enterBtn').textContent = 'Продолжить';
show('title'); resize(); requestAnimationFrame(frame);

// Новая версия: обновляемся сразу в лагере, а из боя не выдёргиваем
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; if (B) reloadLater = true; else location.reload(); });
}
