// Экраны, лагерь, управление и главный цикл.
import { LANDS, STAT_NAMES, TOTAL, squadIndex } from './data.js';
import { LEVELS, LEVEL_ORDER, TRAITS, TOUGH, book, layout } from './war.js';
import { Battle } from './sim.js';
import { War } from './sim2.js';
import { Renderer } from './render.js';
import { portrait, forget, warm, work } from './art.js';
import { img } from './icons.js';
import { load, store, wipe, peek, loadMeta, storeMeta } from './save.js';
import * as snd from './audio.js';

const $ = (id) => document.getElementById(id), test = new URLSearchParams(location.search).get('test');
let M = loadMeta(), K = book(M.level || 'normal'), S = load(K.level), B = null, view = new Renderer($('view')), screen = 'title', paused = false, demo = null, slow = 0, cards = [], pick = null, reloadLater = false;
if (test) try { const t = JSON.parse(test); if (t.level) { M.level = t.level; K = book(t.level); S = load(t.level); } if (t.meta) Object.assign(M, t.meta); Object.assign(S, t); } catch (e) { /* обычная проверка без подмены */ }
if (test !== null) { const log = (k, m) => { let d = $('errs'); if (!d) { d = document.createElement('div'); d.id = 'errs'; d.style.cssText = 'position:fixed;left:0;top:60px;z-index:99;background:#900;font-size:11px;max-width:100%'; document.body.append(d); } d.textContent += k + ': ' + m + ' | '; }; window.addEventListener('error', (e) => log('error', e.message)); window.addEventListener('unhandledrejection', (e) => log('promise', e.reason)); for (const k of ['error', 'warn']) { const o = console[k]; console[k] = (...a) => { log(k, a.join(' ')); o(...a); }; } }
const save = () => store(K.level, S), saveM = () => storeMeta(M), seen = (k) => !!M.seen[k], see = (k) => { if (!M.seen[k]) { M.seen[k] = 1; saveM(); } };
const fmt = (n) => Math.round(n).toLocaleString('ru-RU'), pics = {}, pic = (id) => pics[id] || (pics[id] = portrait(id, 78, 2).toDataURL()), owned = (id) => !!S.owned[id];
const plural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c);
const enemyNames = (land) => [...new Set(K.war ? K.lands[land].squads.flatMap((q) => [...q[0], ...q[1], ...(q[2] || [])]).map((q) => q[0]) : K.lands[land].squads.flat().map((q) => q[0]))];
const inArmy = () => S.army.filter(Boolean).length, place = (i) => (K.war ? `${i < 3 ? 'верхний' : 'нижний'} фланг, ${['фронт', 'второй ряд', 'тыл'][i % 3]}` : '');

// ---------- экраны ----------
function show(name) { screen = name; for (const s of ['title', 'camp', 'battle']) $(s).classList.toggle('on', s === name); snd.setMood(name === 'battle' ? 'war' : 'camp'); if (name !== 'battle') { view.setInset(name === 'title' ? Math.min(150, innerHeight * 0.2) : Math.max(0, innerHeight - 250)); startDemo(); } }
function sheet(html, mid) { $('sheetBody').innerHTML = html; $('sheet').className = 'over on' + (mid ? ' mid' : ''); $('sheetBody').scrollTop = 0; $('sheetBody').style.animation = ''; }
function closeSheet() { $('sheet').className = 'over'; pick = null; }
// Орда на марше за спиной заставки и лагеря
function startDemo() {
  let ids = S.army.filter(Boolean); if (screen === 'title' && ids.length < 3) ids = ['skeleton', 'knight', 'shaman', 'archer']; const men = [], lines = ids.slice(0, screen === 'title' ? 4 : 6).map((id) => ({ id, skill: { active: 0 } }));
  lines.forEach((line, li) => { const u = book('normal').units[line.id], n = u.big ? (u.size > 1 ? 2 : 1) : 5; for (let i = 0; i < n; i++) men.push({ id: line.id, line, side: 0, ox: 40 - li * 52 - (i % 2) * 8, y: u.big ? (n === 1 ? 2 : 1 + i * 2) : i + (Math.random() - 0.5) * 0.2, at: Math.random(), anim: 'walk', face: 1, hp: 1, max: 1, flash: 0, rise: 0, big: !!u.big }); });
  demo = { men, foes: [], meteors: [], shots: [], rain: 0, front: 0, land: Math.min(S.start, 6), peace: true }; view.reset();
}
function walkDemo(dt) { demo.front += 46 * dt; for (const m of demo.men) { m.at += dt; m.x = demo.front + m.ox; } }

// ---------- лагерь ----------
function canUp(id) { return Object.keys(K.units[id].costs).some((st) => { const l = S.owned[id][st] || 0; return l < K.max(id, st) && K.cost(id, st, l) <= S.gold; }); }
const chip = (id, n) => `<span class="chip"><img src="${pic(id)}" alt="">${n > 1 ? `<b>${n}</b>` : ''}</span>`;
function scout(land) { // разведка: кто стоит на каждой заставе и на каком фланге
  if (!K.war) { const f = enemyNames(land); return `<div class="where"><div class="pics">${f.map((e) => `<img src="${pic(e)}" alt="">`).join('')}</div><div><b>${LANDS[land].name}</b><br>${f.map((e) => K.foes[e].name).join(', ')}</div></div>`; }
  return `<div class="scout">${K.lands[land].squads.map((_, i) => { const p = layout(land, i, S.day), lane = (a) => `<div class="lane">${a.length ? a.map((q) => chip(q[0], q[1])).join('') : '<i>пусто</i>'}</div>`; return `<button class="post" data-act="post" data-land="${land}" data-i="${i}" aria-label="Застава ${i + 1}"><small>${i + 1}</small>${p.mid.length ? `<div class="lane mid">${p.mid.map((q) => chip(q[0], q[1])).join('')}</div>` : ''}${lane(p.lanes[0])}${lane(p.lanes[1])}</button>`; }).join('')}</div>`;
}
function slotHtml(i) {
  const id = S.army[i], f = K.war ? i % 3 === 0 : i === 0, cap = K.war ? ['фронт', '2-й ряд', 'тыл'][i % 3] : i === 0 ? 'фронт' : i === S.army.length - 1 ? 'тыл' : i + 1 + '-й ряд';
  return id ? `<div class="slot ${f ? 'front' : ''}" data-slot="${i}"><img src="${pic(id)}" alt="${K.units[id].name}"><span>${cap}</span></div>` : `<button class="slot empty" data-slot="${i}" data-act="fill" data-i="${i}" aria-label="Пустое место"><em>+</em><span>${cap}</span></button>`;
}
function renderCamp() {
  $('day').innerHTML = `День ${S.day}${S.circle ? `<small>круг ${S.circle + 1}</small>` : ''}`; $('lvl').textContent = K.L.name; $('lvl').className = 'lvl l-' + K.level; $('gold').textContent = fmt(S.gold);
  $('bombBtn').innerHTML = `${img('bombs')}<span>${S.bombs}/${K.bomb.max}<br><i class="coin">${K.bomb.price}</i></span>`; $('bombBtn').disabled = S.bombs >= K.bomb.max || S.gold < K.bomb.price; $('goBtn').disabled = !inArmy();
  const open = K.starts(S.clear); if (!open[S.start]) S.start = open.lastIndexOf(true); const L = LANDS[S.start];
  $('campBody').innerHTML = `<div class="peek"></div><div class="tent">
    <div class="sec">${L.name}<small>${S.best ? `рекорд: застава ${S.best} из ${TOTAL}` : 'выбери, откуда начать'}</small></div>
    <div class="path">${LANDS.map((l, i) => `<button class="node ${open[i] ? 'open' : i <= S.clear ? 'taken' : ''} ${i === S.start ? 'sel' : ''}" data-act="land" data-i="${i}" aria-label="${l.name}"><b>${i <= S.clear ? i + 1 : img('lock')}</b></button>`).join('')}</div>${scout(S.start)}
    <div class="sec">Строй<small>${K.war ? 'перетаскивай между флангами' : 'перетащи, чтобы поменять'}</small></div>
    <div class="slots ${K.war ? 'war' : ''}" id="slots">${(K.war ? [2, 1, 0, 5, 4, 3] : [3, 2, 1, 0]).map((i) => (K.war || S.army[i] ? slotHtml(i) : '<div class="slot empty">пусто</div>')).join('')}</div>
    <div class="sec">Орда<small>коснись, чтобы улучшить</small></div>
    <div class="grid">${K.order.map((id) => { const u = K.units[id]; if (!owned(id)) return `<button class="ucard lock ${S.gold >= u.price ? 'can' : ''}" data-act="unit" data-id="${id}"><img src="${pic(id)}" alt="">${u.name}<span class="coin">${fmt(u.price)}</span></button>`; const s = K.stats(id, S.owned[id]); return `<button class="ucard" data-act="unit" data-id="${id}"><img src="${pic(id)}" alt="">${S.army.includes(id) ? '<i class="in"></i>' : ''}${canUp(id) ? '<i class="up">↑</i>' : ''}${u.name}<small>${s.count} из ${u.size}</small></button>`; }).join('')}</div></div>`;
}
function statLine(id, st) {
  const up = S.owned[id], l = up[st] || 0, now = K.stats(id, up), nx = K.stats(id, { ...up, [st]: l + 1 }), max = l >= K.max(id, st), f = { spd: (s) => (1 / s.spd).toFixed(2) + ' в сек', range: (s) => s.range + (s.range < 5 ? ' ряда' : ' рядов'), skill: (s) => 'уровень ' + (s.skill + 1), count: (s) => s.count + ' в отряде' }[st] || ((s) => s[st]), name = st === 'skill' ? K.units[id].skill.name : STAT_NAMES[st], c = max ? 0 : K.cost(id, st, l);
  return `<div class="uprow"><div>${name}<small>${f(now)}${max ? '' : ` → <b>${f(nx)}</b>`}</small></div>${max ? '<div class="buy max">макс</div>' : `<button class="buy" data-act="up" data-id="${id}" data-st="${st}" ${S.gold < c ? 'disabled' : ''}><span class="coin">${fmt(c)}</span></button>`}</div>`;
}
const head = (id, name, body, foe) => `<div class="uh"><img class="${foe ? 'foe' : ''}" src="${pic(id)}" alt=""><div><h2>${name}</h2>${body}</div><button class="ic" data-act="close" aria-label="Закрыть">✕</button></div>`;
function unitSheet(id) {
  const u = K.units[id], has = owned(id), i = S.army.indexOf(id), y = $('sheetBody').scrollTop, same = pick === id, names = (a) => a.map((e) => K.foes[e].name.toLowerCase()).join(', '), tr = u.trait && K.war ? TRAITS[u.trait] : null, full = inArmy() >= K.slots;
  sheet(`${head(id, u.name, `<div class="vs"><b>Сильны:</b> ${names(u.strong)}<br><i>Слабы:</i> ${names(u.weak)}</div>`)}
    ${tr ? `<div class="skl trait"><b>${tr[0]}.</b> ${tr[1]}.</div>` : ''}<div class="skl"><b>${u.skill.name}.</b> ${u.skill.text}.</div>
    ${has ? `<div class="ups">${Object.keys(u.costs).map((s) => statLine(id, s)).join('')}</div><div class="acts"><button class="btn alt" data-act="place" data-id="${id}" ${i >= 0 && inArmy() === 1 ? 'disabled' : ''}>${i >= 0 ? 'Убрать из строя' : full ? 'Заменить отряд' : 'Поставить в строй'}</button></div>`
    : `<p class="note">${u.ranged ? 'Бьют издалека: ставь за спины бойцов.' : u.size === 1 ? 'Один, но стоит целого отряда.' : u.big ? 'Великаны ближнего боя: место в первом ряду.' : 'Бойцы ближнего боя: место в первых рядах.'} Начальный отряд: ${u.start}${u.size > u.start ? `, потом можно призвать до ${u.size}` : ''}.</p><div class="acts"><button class="btn big" data-act="hire" data-id="${id}" ${S.gold < u.price ? 'disabled' : ''}><span class="coin">${S.gold < u.price ? `не хватает ${fmt(u.price - S.gold)}` : `Призвать за ${fmt(u.price)}`}</span></button></div>`}`);
  pick = id; if (same) { $('sheetBody').scrollTop = y; $('sheetBody').style.animation = 'none'; } $('gold').textContent = fmt(S.gold);
}
const NOTE = { captain: 'Бьёт по площади. Встречай свежим первым рядом и бомбой', titan: 'Сражается сразу с обоими флангами. Светлый круг на земле показывает, куда ударит луч', madman: 'Бьют часто и больно, но сами почти без брони', guard: 'Тяжёлая броня и алебарды', paladin: 'Самая крепкая пехота королевства', swordsman: 'Крепкая пехота в кольчуге', bowman: 'Стреляют через головы своих', militia: 'Копьё, щит и немного отваги', peasant: 'Вилы против тьмы' };
function postSheet(land, i) {
  const p = layout(land, i, S.day), row = ([id, n]) => { const e = K.foes[id], good = K.order.filter((u) => K.units[u].strong.includes(id)).map((u) => K.units[u].name.toLowerCase()); return `<div class="foe"><img src="${pic(id)}" alt=""><div><b>${e.name}${n > 1 ? ` × ${n}` : ''}</b><small>${e.note || NOTE[id] || ''}.</small>${good.length ? `<small class="good">Хороши: ${good.join(', ')}</small>` : ''}</div></div>`; }, part = (t, a) => (a.length ? `<div class="sec">${t}<small>от первого ряда к тылу</small></div><div class="ups">${a.map(row).join('')}</div>` : `<div class="sec">${t}<small>никого</small></div>`);
  sheet(`<div class="uh"><div><h2>${LANDS[land].name}, застава ${i + 1}</h2><div class="vs">Завтра фланги могут поменяться</div></div><button class="ic" data-act="close" aria-label="Закрыть">✕</button></div>${p.mid.length ? part('В центре', p.mid) : ''}${part('Верхний фланг', p.lanes[0])}${part('Нижний фланг', p.lanes[1])}`); pick = 'post';
}
function levelSheet(first) {
  sheet(`${first ? '<h2>Выбери сложность</h2><p class="note">У каждого уровня свой поход: золото и отряды не смешиваются. Сменить можно в любой день.</p>' : `<div class="uh"><div><h2>Сложность</h2><div class="vs">У каждого уровня свой поход, прогресс не теряется</div></div><button class="ic" data-act="close" aria-label="Закрыть">✕</button></div>`}
    ${LEVEL_ORDER.map((k) => { const l = LEVELS[k], s = peek(k), on = k === K.level && !first; return `<button class="level l-${k} ${on ? 'on' : ''}" data-act="level" data-k="${k}"><span class="badge">${l.war ? LEVEL_ORDER.indexOf(k) + 1 : 1}</span><span><b>${l.name}</b><small>${l.line}</small>${s ? `<u>${s.won ? `Титан повержен, ` : ''}день ${s.day}, застава ${s.best} из ${TOTAL}</u>` : ''}</span></button>`; }).join('')}`, first); pick = first ? null : 'level';
}
function setLevel(k) { save(); M.level = k; M.seen.level = 1; saveM(); K = book(k); S = load(k); }
function news() { M.news = false; saveM(); sheet(`<h2>Вторая версия</h2><p class="note">Твой поход на месте: он продолжается на уровне «Лёгкая» с прежним балансом.</p><div class="list2"><p><b>Графика.</b> Бойцы, враги и земли нарисованы заново.</p><p><b>Ещё три уровня.</b> У каждого свой поход с первого дня.</p><p><b>Два фланга.</b> На новых уровнях в бой идут шесть отрядов вместо четырёх.</p><p><b>Новые враги.</b> Щитоносцы, копейщики, жрецы, всадники и баллисты.</p></div><div class="list"><button class="btn big" data-act="levels">Выбрать уровень</button><button class="btn ghost" data-act="close">Остаться на лёгком</button></div>`, true); }

// ---------- бой ----------
function need(land) { const a = [...S.army.filter(Boolean), ...enemyNames(land)]; forget(new Set([...a, ...(B ? B.foes.map((f) => f.id) : []), 'goblin', 'treasurer'])); warm(a); }
function go() {
  const arm = S.army.map((id) => id && { id, up: S.owned[id] }); B = K.war ? new War(arm, { level: K.level, land: S.start, circle: S.circle, bombs: S.bombs, day: S.day }) : new Battle(arm, { land: S.start, circle: S.circle, bombs: S.bombs });
  B.from = S.start; paused = false; slow = 0; view.reset(); view.setMode(K.war); need(S.start); show('battle'); closeSheet(); buildCards(); hud(true); snd.play('horn'); call(LANDS[S.start].name); requestAnimationFrame(fit);
}
function fit() { const h = $('panel').offsetHeight; document.documentElement.style.setProperty('--ph', h + 'px'); if (screen === 'battle') view.setInset(h); }
function buildCards() {
  $('cards').innerHTML = ''; $('cards').className = 'cards' + (K.war ? ' war' : ''); $('battle').classList.toggle('wr', K.war);
  cards = B.lines.map((_, i) => { const d = document.createElement('div'); d.className = 'card'; d.setAttribute('role', 'button'); d.tabIndex = 0; d.dataset.card = i; d.innerHTML = '<img alt=""><div class="cd"></div><div class="m"></div><div class="n"></div><div class="nm"></div><div class="hp"><u></u></div>'; const q = (s) => d.querySelector(s); return { d, img: q('img'), cd: q('.cd'), m: q('.m'), n: q('.n'), nm: q('.nm'), hp: q('u'), id: '' }; });
  // справа стоит передний ряд, как и на поле; при двух флангах карточки повторяют поле сверху вниз
  (K.war ? [2, 1, 0, 5, 4, 3] : cards.map((_, i) => cards.length - 1 - i)).forEach((i) => $('cards').append(cards[i].d));
}
const set = (o, k, v) => { if (o['_' + k] !== v) { o['_' + k] = v; return true; } return false; }, unset = (o) => { for (const k in o) if (k[0] === '_') delete o[k]; };
function hud(force) {
  const living = B.foeLines.filter((l) => B.foes.some((f) => f.line === l && !f.dead)), front = K.war ? null : B.lines.find((l) => B.alive(l)); let ready = 0;
  cards.forEach((c, i) => {
    const l = B.lines[i]; if (!l) { if (set(c, 'cls', 'card none') || force) { const dr = c.d.classList.contains('drag'); unset(c); c._cls = 'card none'; c.d.className = 'card none' + (dr ? ' drag' : ''); c.d.setAttribute('aria-label', 'Пустое место'); } return; }
    const n = B.alive(l), s = l.skill, on = s.active > 0 && s.dur > 1, foe = K.war ? living.find((q) => q.lane === l.lane) || living[0] : living[0];
    if (set(c, 'id', l.id) || force) { c.img.src = pic(l.id); c.nm.textContent = l.def.skill.name; c.d.setAttribute('aria-label', l.def.name + ': ' + l.def.skill.name); } if (set(c, 'n', n)) c.n.textContent = n || '☠'; const hp = Math.round(B.lineHp(l) * 100); if (set(c, 'hp', hp)) c.hp.style.width = hp + '%';
    const cd = on ? 0 : Math.round(s.cd / (s.max * B.mod.cd) * 50) / 50; if (set(c, 'cd', cd)) c.cd.style.transform = `scaleY(${Math.min(1, cd)})`; const rd = n > 0 && s.cd <= 0; if (rd && B.state === 'fight') ready++;
    const cls = 'card' + (l === front || (K.war && l.depth === 0) ? ' front' : '') + (n ? '' : ' dead') + (on && n ? ' act' : rd ? ' ready' : '') + (rd && !seen('skill') && B.state === 'fight' ? ' pulse' : ''); if (set(c, 'cls', cls)) { const dr = c.d.classList.contains('drag'); c.d.className = cls + (dr ? ' drag' : ''); }
    const v = foe ? (l.def.strong.includes(foe.id) ? 1 : l.def.weak.includes(foe.id) ? -1 : 0) : 0; if (set(c, 'v', v)) { c.m.textContent = v > 0 ? '▲' : v < 0 ? '▼' : ''; c.m.className = 'm ' + (v > 0 ? 'good' : 'bad'); }
  });
  if (set(view, 'gold', B.gold) || force) $('bgold').textContent = fmt(B.gold); const key = B.land + '-' + B.squad + '-' + B.foes.filter((f) => !f.dead).length;
  if (set(view, 'key', key) || force) {
    $('land').textContent = LANDS[B.land].name; $('pips').innerHTML = B.lands[B.land].squads.map((_, i) => `<i class="${i < B.squad ? 'on' : i === B.squad ? 'now' : ''}"></i>`).join('');
    const ch = living.map((l) => [l, B.foes.filter((f) => f.line === l && !f.dead).length]), h = ([l, n]) => `<span><img src="${pic(l.id)}" alt="${l.def.name}"><b>${n}</b></span>`; $('ahead').className = 'ahead' + (K.war ? ' war' : ''); $('ahead').innerHTML = K.war ? [0, 1].map((q) => `<div>${ch.filter((c) => c[0].lane === q || (q === 0 && c[0].lane < 0)).map(h).join('')}</div>`).join('') : ch.map(h).join('');
  }
  const t = B.foes.find((f) => f.id === 'titan' && !f.dead); $('boss').classList.toggle('on', !!t); if (t) $('bossHp').style.width = Math.max(0, t.hp / t.max * 100) + '%';
  const sp = 'x' + M.speed; if (set(view, 'sp', sp) || force) $('speed').textContent = sp; $('throw').classList.toggle('on', B.bombs > 0); $('throw').disabled = B.state !== 'fight'; $('throw').classList.toggle('aim', view.aim > 0); if (B.state !== 'fight' || !B.bombs) view.aim = 0; if (set(view, 'bm', B.bombs) || force) $('throw').innerHTML = `${img('bombs')}<b>${B.bombs}</b>`; hint(ready);
}
function hint(ready) {
  let t = ''; if (view.aim > 0) t = 'Коснись верхнего или нижнего фланга';
  else if (B.state === 'fight') { if (ready && !seen('skill')) t = 'Коснись светлой карточки: сработает умение'; else if (seen('skill') && inArmy() > 1 && !seen('swap') && B.time > 9) t = 'Перетащи карточку на другую, чтобы сменить место'; else if (B.bombs && !seen('bomb') && seen('skill')) t = 'Бомба отправит подрывника в гущу врагов'; }
  else if (B.state === 'march') { if (K.war && !seen('lanes') && B.squad > 0) { t = 'Два ряда карточек: верхний и нижний фланг. Победив на своём, отряды бьют соседям в бок'; if (B.time > 26) see('lanes'); } else if (!seen('arrow') && inArmy() > 1 && seen('swap')) t = '▲ силён против этих врагов, ▼ слаб'; }
  if (set(view, 'hint', t)) { $('hint').textContent = t; $('hint').classList.toggle('on', !!t); $('hint').classList.toggle('high', B.bombs > 0); if (t.startsWith('▲')) setTimeout(() => see('arrow'), 5000); if (t.startsWith('Два ряда')) setTimeout(() => see('lanes'), 7000); }
}
function call(s) { const c = $('call'); c.textContent = s; c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); }
function useSkill(i) { if (!B || paused) return; if (B.useSkill(i)) see('skill'); else snd.play('no'); }

const SND = { block: 'block', boom: 'boom', skill: 'skill', swap: 'swap', rise: 'rise', judge: 'judge', mend: 'mend', leap: 'leap', brace: 'block' };
function drain() {
  const list = B.events; B.events = []; view.events(B, list);
  for (const e of list) {
    if (e.t === 'hit') snd.play(e.crit ? 'crit' : 'hit'); else if (e.t === 'shoot') snd.play(e.kind === 'arrow' ? 'shoot' : e.kind === 'spike' ? 'bolt' : 'magic'); else if (SND[e.t]) snd.play(SND[e.t]);
    if (e.t === 'die') { snd.play('die'); if (e.gold) snd.play('coin'); if (e.big) slow = e.id === 'titan' ? 1.1 : e.id === 'captain' ? 0.45 : slow; } if (e.t === 'skill') { call(e.name); if (e.id === 'scream') snd.play('scream'); } if (e.t === 'boom' && e.r > 60) slow = Math.max(slow, 0.12); if (e.t === 'land') { call(LANDS[e.land].name); snd.play('horn'); need(e.land); }
    if (e.t === 'engage') { const has = (id) => B.foeLines.some((l) => l.id === id); if (has('treasurer')) { call('Казначей с золотом!'); snd.play('coin'); } if (has('titan')) { call('Титан'); snd.setMood('boss'); snd.play('judge'); } if (has('captain')) { call('Капитан'); snd.play('horn'); } else if (has('rider')) { call('Всадники!'); snd.play('hoof'); } }
    if (e.t === 'streak') call(e.n >= 15 ? `Бойня! ${e.n}` : `Резня! ${e.n}`); if (e.t === 'flee') call('Казначей бежит!'); if (e.t === 'landDone') landDone(e.land); if (e.t === 'won') setTimeout(() => finish('won'), 1500); if (e.t === 'lost') setTimeout(() => finish('lost'), 1100);
  }
}
function landDone(i) {
  const first = !S.got[i], prize = K.lands[i].bonus; B.gold += Math.round(prize * (first ? 1 : 0.25) * (1 + S.circle * 0.5)); S.got[i] = 1; S.clear = Math.max(S.clear, i + 1); save(); snd.play('win');
  const no = new Set(); if (!B.men.some((m) => m.dead)) no.add('raise'); if (!B.men.some((m) => !m.dead && m.hp < m.max * 0.8)) no.add('feast'); if (i > 4) no.add('greed'); const all = Object.keys(K.gifts).filter((g) => !no.has(g)).sort(() => Math.random() - 0.5).slice(0, K.L.gift || 3);
  setTimeout(() => sheet(`<h2>${LANDS[i].name}: взято</h2><p class="note">${first ? `Добыча: ${fmt(prize)} золота. ${K.starts(i + 1)[i + 1] ? `Теперь поход можно начать с земли «${LANDS[i + 1].name}». ` : ''}` : ''}${K.L.curse ? 'Каждый дар здесь чего-то стоит. Выбери один до конца похода.' : 'Выбери дар тьмы до конца похода.'}</p>${all.map((g) => `<button class="gift" data-act="gift" data-g="${g}">${img(g)}<span><b>${K.gifts[g].name}</b><small>${K.gifts[g].text}</small>${K.L.curse ? `<small class="cost">${K.gifts[g].cost}</small>` : ''}</span></button>`).join('')}`, true), 700);
}
const DEEDS = {
  first: ['Первая кровь', 'Убить 10 людей', 50, () => S.kills >= 10], village: ['Деревня наша', 'Взять первую землю', 80, () => S.clear >= 1], k500: ['Мясорубка', 'Убить 500 людей', 500, () => S.kills >= 500], four: ['Полный строй', 'Занять все места в строю', 300, () => inArmy() === K.slots],
  max: ['Кузница тьмы', 'Полностью улучшить отряд', 800, () => Object.keys(S.owned).some((id) => Object.keys(K.units[id].costs).every((st) => (S.owned[id][st] || 0) >= K.max(id, st)))], long: ['Три земли подряд', 'Взять три земли за один поход', 600, () => B && B.land - B.from >= 3], city: ['Столица пала', 'Взять Столицу', 1500, () => S.clear >= 5], demon: ['Из глубин', 'Призвать Демона', 1000, () => owned('demon')], titan: ['Гибель Титана', 'Свергнуть Титана', 3000, () => S.won > 0],
};
function deeds() { const got = []; for (const k in DEEDS) if (!S.deeds[k] && DEEDS[k][3]()) { S.deeds[k] = 1; S.gold += DEEDS[k][2]; got.push(DEEDS[k]); } return got; }
const deedRow = (d, ok, gap) => `<div class="deed ${ok ? 'ok' : ''}" ${gap ? 'style="margin-bottom:7px"' : ''}>${img('trophy')}<span>${d[0]}<small>${d[1]}</small></span><span>+${d[2]}</span></div>`;
function finish(how) {
  if (!B || B.done) return; B.done = true; const at = squadIndex(B.land, B.squad) + (how === 'won' ? 1 : 0), rec = at > S.best, day = S.day, loot = Math.round(B.gold * (how === 'lost' && K.L.keep ? K.L.keep : 1)), lostGold = B.gold - loot;
  S.gold += loot; S.kills += B.kills; S.earned += loot; S.best = Math.max(S.best, at); S.bombs = Math.min(K.bomb.max, B.bombs); S.day++; if (how === 'won') { S.won++; if (!S.bestDays || day < S.bestDays) S.bestDays = day; }
  const got = deeds(); save(); snd.setMood('camp'); snd.play(how === 'won' ? 'win' : 'lose');
  const foe = B.foeLines.find((l) => B.foes.some((f) => f.line === l && !f.dead)), goodU = foe ? K.order.filter((u) => K.units[u].strong.includes(foe.id)) : [], nextU = K.order.find((u) => !owned(u)), up = LEVEL_ORDER[LEVEL_ORDER.indexOf(K.level) + 1];
  const tip = how === 'won' ? `Королевство пало за ${day} ${plural(day, 'день', 'дня', 'дней')}. Можно начать новый круг с этими же отрядами: враги станут сильнее, золота больше.${up ? ` Или попробуй уровень «${LEVELS[up].name}».` : ''}` : `${foe ? `${foe.total === 1 ? `Вас остановил <b>${foe.def.name}</b>.`.replace('остановил <b>Баллиста', 'остановила <b>Баллиста') : `Вас остановили <b>${foe.def.name.toLowerCase()}</b>.`}${goodU.length ? ` Против них хороши ${goodU.slice(0, 3).map((u) => K.units[u].name.toLowerCase()).join(', ')}.` : foe.id === 'captain' ? ' Он бьёт по площади: встреть его свежим передним рядом или бомбой.' : foe.id === 'titan' ? ' Светлый круг на земле показывает, куда ударит луч.' : ''}` : ''}${nextU ? (S.gold >= K.units[nextU].price ? ` Хватает золота на новый отряд: ${K.units[nextU].name.toLowerCase()}.` : ` До отряда «${K.units[nextU].name}» осталось ${fmt(K.units[nextU].price - S.gold)}.`) : ''}${lostGold > 0 ? ` При разгроме потеряно ${fmt(lostGold)} золота: вовремя отступив, сохранишь всё.` : ''}`;
  sheet(`<h2>${how === 'won' ? 'Титан повержен' : how === 'flee' ? 'Отступление' : 'Орда пала'}</h2><div class="stats"><div class="g"><b>+${fmt(loot)}</b>золота</div><div><b>${fmt(B.kills)}</b>убито</div><div><b>${at}/${TOTAL}</b>${rec ? 'новый рекорд' : 'застав'}</div></div>${got.map((d) => deedRow(d, 1, 1)).join('')}<p class="note">${tip}</p><div class="list">${how === 'won' ? '<button class="btn big" data-act="circle">Новый круг</button><button class="btn ghost" data-act="home">В лагерь</button>' : '<button class="btn big" data-act="home">В лагерь</button>'}</div>`, true);
}
function home() { B = null; view.aim = 0; if (reloadLater) { location.reload(); return; } closeSheet(); renderCamp(); show('camp'); $('campBody').scrollTop = 0; }
function menu() {
  const n = Object.keys(S.deeds).length; sheet(`<div class="uh"><div><h2>Меню</h2></div><button class="ic" data-act="close" aria-label="Закрыть">✕</button></div><div class="stats"><div><b>${fmt(S.kills)}</b>убито</div><div class="g"><b>${fmt(S.earned)}</b>добыто</div><div><b>${S.bestDays || '—'}</b>дней до победы</div></div>
    <div class="list"><button class="btn alt" data-act="levels">Сложность: ${K.L.name.toLowerCase()}</button><button class="btn ghost" data-act="sound">Звук: ${M.sound ? 'включён' : 'выключен'}</button></div><div class="sec">Трофеи<small>${n} из ${Object.keys(DEEDS).length}</small></div><div class="ups">${Object.entries(DEEDS).map(([k, d]) => deedRow(d, S.deeds[k])).join('')}</div><div class="list"><button class="btn ghost" data-act="wipe">Начать этот уровень заново</button></div>`); pick = 'menu';
}

// ---------- нажатия ----------
// Звук браузер разрешает только после касания
let touched = false; function gesture() { if (!touched) { touched = true; snd.setSound(M.sound); } snd.unlock(); }
const freeSlot = (id) => { const r = K.units[id].ranged, o = r ? [1, 4, 2, 5, 0, 3] : [0, 3, 1, 4, 2, 5]; return o.find((i) => !S.army[i]); };
function join(id) { if (K.war) { const i = freeSlot(id); if (i === undefined) return false; S.army[i] = id; return true; } if (S.army.length >= K.slots) return false; K.units[id].ranged ? S.army.push(id) : S.army.unshift(id); return true; }
function done() { deeds(); save(); renderCampKeep(); } function renderCampKeep() { const y = $('campBody').scrollTop; renderCamp(); $('campBody').scrollTop = y; }
const acts = {
  enter() { if (!M.level) { show('camp'); renderCamp(); levelSheet(true); return; } enterCamp(); }, close: closeSheet, menu, levels() { levelSheet(false); },
  level(d) { const first = !M.level; if (d.k !== K.level || first) setLevel(d.k); closeSheet(); snd.play('horn'); if (first) enterCamp(); else { renderCamp(); show('camp'); $('campBody').scrollTop = 0; } },
  land(d) { const i = +d.i, ok = K.starts(S.clear)[i]; if (!ok) { snd.play('no'); if (i <= S.clear && K.war) sheet(`<h2>${LANDS[i].name}</h2><p class="note">${K.level === 'abyss' ? 'В Бездне каждый поход начинается с деревни.' : 'На тяжёлом уровне лагерь стоит через землю: начать можно с 1, 3, 5 или 7.'}</p>${scout(i)}<div class="list"><button class="btn ghost" data-act="close">Понятно</button></div>`); return; } S.start = i; save(); snd.play('tap'); renderCampKeep(); demo.land = i; },
  unit(d) { snd.play('tap'); unitSheet(d.id); }, post(d) { snd.play('tap'); postSheet(+d.land, +d.i); },
  fill(d) { const free = K.order.filter((id) => owned(id) && !S.army.includes(id)); sheet(`<div class="uh"><div><h2>Кого поставить?</h2><div class="vs">${place(+d.i)}</div></div><button class="ic" data-act="close" aria-label="Закрыть">✕</button></div>${free.length ? `<div class="grid">${free.map((id) => `<button class="ucard" data-act="seat" data-id="${id}" data-i="${d.i}"><img src="${pic(id)}" alt="">${K.units[id].name}</button>`).join('')}</div>` : '<p class="note">Свободных отрядов нет. Призови новый в разделе «Орда».</p>'}`); pick = 'fill'; },
  seat(d) { S.army[+d.i] = d.id; snd.play('swap'); closeSheet(); done(); },
  hire(d) { const u = K.units[d.id]; if (S.gold < u.price) return; S.gold -= u.price; S.owned[d.id] = {}; join(d.id); snd.play('horn'); done(); pick = d.id; unitSheet(d.id); },
  up(d) { const l = S.owned[d.id][d.st] || 0, c = K.cost(d.id, d.st, l); if (S.gold < c || l >= K.max(d.id, d.st)) return; S.gold -= c; S.owned[d.id][d.st] = l + 1; snd.play('buy'); done(); unitSheet(d.id); },
  place(d) { const i = S.army.indexOf(d.id); if (i >= 0) { if (inArmy() > 1) { if (K.war) S.army[i] = null; else S.army.splice(i, 1); } } else if (!join(d.id)) { sheet(`<div class="uh"><div><h2>Кого заменить?</h2><div class="vs">${K.units[d.id].name} встанут на это место</div></div><button class="ic" data-act="close" aria-label="Закрыть">✕</button></div><div class="grid">${(K.war ? [2, 1, 0, 5, 4, 3] : [3, 2, 1, 0]).map((q) => `<button class="ucard" data-act="seat" data-id="${d.id}" data-i="${q}"><img src="${pic(S.army[q])}" alt="">${K.units[S.army[q]].name}<small>${K.war ? place(q).replace(' фланг', '') : q === 0 ? 'фронт' : q + 1 + '-й ряд'}</small></button>`).join('')}</div>`); pick = 'fill'; return; } snd.play('swap'); closeSheet(); done(); },
  bomb() { if (S.gold < K.bomb.price || S.bombs >= K.bomb.max) return; S.gold -= K.bomb.price; S.bombs++; snd.play('buy'); save(); renderCampKeep(); }, go,
  throw() { if (paused || B.state !== 'fight') return; if (K.war && !view.aim) { view.aim = 1; snd.play('tap'); hud(); return; } view.aim = 0; if (B.useBomb()) { see('bomb'); snd.play('swap'); } hud(); },
  speed() { M.speed = M.speed === 1 ? 2 : 1; saveM(); snd.play('tap'); hud(); },
  pause() { if (!B || B.done || B.state === 'gift' || B.state === 'won' || B.state === 'lost') return; paused = true; view.aim = 0; sheet(`<h2>Пауза</h2><p class="note">Добыто ${fmt(B.gold)} золота. При отступлении оно останется у тебя целиком${K.L.keep < 1 ? `, а при разгроме только ${K.L.keep * 100}%` : ''}.</p><div class="list"><button class="btn big" data-act="resume">Продолжить</button><button class="btn alt" data-act="sound2">Звук: ${M.sound ? 'включён' : 'выключен'}</button><button class="btn ghost" data-act="flee">Отступить в лагерь</button></div>`, true); },
  resume() { paused = false; closeSheet(); }, flee() { paused = false; finish('flee'); }, gift(d) { closeSheet(); snd.play('skill'); B.takeGift(d.g); drain(); },
  home, circle() { S.circle++; S.clear = 0; S.start = 0; S.best = 0; S.got = {}; S.day = 1; save(); home(); },
  sound() { M.sound = !M.sound; snd.setSound(M.sound); saveM(); menu(); }, sound2() { M.sound = !M.sound; snd.setSound(M.sound); saveM(); acts.pause(); },
  wipe() { sheet(`<h2>Стереть поход?</h2><p class="note">Отряды, золото и трофеи уровня «${K.L.name}» исчезнут навсегда. Остальные уровни не изменятся.</p><div class="list"><button class="btn big" data-act="close">Оставить</button><button class="btn ghost" data-act="wipe2">Стереть и начать заново</button></div>`, true); }, wipe2() { S = wipe(K.level); home(); },
};
function enterCamp() { show('camp'); renderCamp(); if (M.news) { news(); return; } if (!seen('start')) { see('start'); save(); go(); } }
document.addEventListener('click', (e) => { gesture(); const t = e.target.closest('[data-act]'); if (t && !t.disabled) { if (!(t.dataset.act === 'fill' && justDragged())) acts[t.dataset.act](t.dataset); } else if (e.target.id === 'sheet' && pick) closeSheet(); });
// Цель для бомбы: касание верхней или нижней половины поля
$('view').addEventListener('pointerdown', (e) => { if (!B || !view.aim || paused) return; const lane = e.clientY < view.y(3.75) ? 0 : 1; view.aim = 0; if (B.useBomb(lane)) { see('bomb'); snd.play('swap'); } hud(); });
// Перетаскивание отрядов: в бою и в лагере одинаково
let drag = null, dragEnd = 0; const justDragged = () => performance.now() - dragEnd < 350;
document.addEventListener('pointerdown', (e) => { const el = e.target.closest('.card,.slot[data-slot]'); if (!el || drag || el.classList.contains('none') || el.classList.contains('empty')) return; drag = { el, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, card: el.classList.contains('card') }; try { el.setPointerCapture(e.pointerId); } catch (q) { /* палец уже поднят */ } });
const nearest = (d, e) => { let to = -1, best = 1e9, hit = null; for (const q of document.querySelectorAll(d.card ? '.card' : '.slot[data-slot]')) { const r = q === d.el ? d.rect : q.getBoundingClientRect(), k = Math.hypot(r.left + r.width / 2 - e.clientX, (r.top + r.height / 2 - e.clientY) * (K.war ? 1 : 0)); if (k < best) { best = k; hit = q; to = +(d.card ? q.dataset.card : q.dataset.slot); } } return [to, hit]; };
document.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(dx, dy) > 12) { drag.moved = true; drag.rect = drag.el.getBoundingClientRect(); drag.el.classList.add('drag'); } if (drag.moved) { drag.el.style.transform = `translate(${dx}px,${K.war ? dy : Math.max(-40, Math.min(20, dy))}px) scale(1.05)`; const h = nearest(drag, e)[1]; if (drag.over !== h) { if (drag.over) drag.over.classList.remove('over'); if (h && h !== drag.el) h.classList.add('over'); drag.over = h; } } });
function drop(e) {
  if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (d.over) d.over.classList.remove('over'); d.el.classList.remove('drag'); d.el.style.transform = ''; if (e.type === 'pointercancel') return; gesture(); const from = +(d.card ? d.el.dataset.card : d.el.dataset.slot);
  if (!d.moved) { if (d.card) useSkill(from); else { snd.play('tap'); unitSheet(S.army[from]); } return; } dragEnd = performance.now(); const to = nearest(d, e)[0]; if (to < 0 || to === from) return;
  if (d.card) { if (B && !paused && B.swap(from, to)) { see('swap'); hud(true); } } else { [S.army[from], S.army[to]] = [S.army[to], S.army[from]]; save(); snd.play('swap'); renderCampKeep(); }
}
document.addEventListener('pointerup', drop); document.addEventListener('pointercancel', drop);
document.addEventListener('keydown', (e) => { if (e.key >= '1' && e.key <= '6' && B) useSkill(+e.key - 1); if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.card) useSkill(+e.target.dataset.card); });
for (const n of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu']) document.addEventListener(n, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (drag || !e.target.closest('.scroll,.sheet')) e.preventDefault(); }, { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); saveM(); snd.hush(); if (B && !paused && !$('sheet').classList.contains('on')) acts.pause(); } else { snd.wake(); lastT = 0; } });

// ---------- цикл ----------
let lastT = 0, acc = 0, hudT = 0; const DT = 1 / 60;
function frame(t) {
  requestAnimationFrame(frame); if (B) work(5); const dt = lastT ? Math.min(0.06, (t - lastT) / 1000) : DT; lastT = t;
  if (B) { const hold = paused || B.done; slow = Math.max(0, slow - dt); acc += hold ? 0 : dt * M.speed * (slow > 0 ? 0.3 : view.aim ? 0.35 : 1); while (acc >= DT) { B.step(DT); acc -= DT; if (B.events.length) drain(); if (!B) return; } view.draw(B, paused ? 0 : dt); hudT += dt; if (hudT > 0.08) { hudT = 0; hud(); } }
  else if (demo) { walkDemo(dt); view.draw(demo, dt); }
}
function resize() { view.resize(window.innerWidth, window.innerHeight); if (screen === 'camp') view.setInset(Math.max(0, innerHeight - 250)); fit(); }
window.addEventListener('resize', resize); window.addEventListener('orientationchange', () => setTimeout(resize, 250));
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
$('installTip').textContent = standalone ? '' : /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 'На iPhone: «Поделиться», затем «На экран Домой». Игра откроется на весь экран и без интернета.' : 'Добавь игру на главный экран: откроется на весь экран и без интернета.';
if (M.level) { $('enterBtn').textContent = 'Продолжить'; $('titleLvl').textContent = `${K.L.name} сложность, день ${S.day}`; } void TOUGH;
show('title'); resize(); requestAnimationFrame(frame);

// Новая версия: обновляемся сразу в лагере, а из боя не выдёргиваем
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; if (B) reloadLater = true; else location.reload(); });
}
