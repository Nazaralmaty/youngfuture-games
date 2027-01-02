// Большая война: два фланга, в каждом до трёх отрядов. Основа боя общая с sim.js, движение и правила свои.
import { Battle, clamp } from './sim.js';
import { WAR_UNITS, WAR_ENEMIES, WAR_LANDS, LEVELS, LOOT, FOE, POWER, layout, applyGift, book } from './war.js';
const ROWS = 4, COL = 23, RG = 13, LANE = 4.5, ENGAGE = 225, GAP = 290, LAND_GAP = 150;
const MIDS = [1.5, 1.5 + LANE], CENTER = (MIDS[0] + MIDS[1]) / 2;
const SIDE_BACK = 62;

export class War extends Battle {
  init(army, opts) {
    this.L = LEVELS[opts.level || 'normal']; this.lands = WAR_LANDS; this.rest = this.L.rest; this.yMax = 3 + LANE; this.war = true; this.day = opts.day || 1;
    this.rng = opts.rng || Math.random; this.land = opts.land || 0; this.squad = -1; this.circle = opts.circle || 0; this.scale = 1 + this.circle * 0.45; this.bombs = opts.bombs || 0;
    this.time = 0; this.gold = 0; this.kills = 0; this.front = 0; this.events = []; this.shots = []; this.foes = []; this.men = []; this.meteors = []; this.gifts = []; this.killsBy = {};
    this.mod = { atk: 1, arm: 1, cd: 1, gold: this.L.gold, vamp: 0, spd: 1, front: 1, flank: 1.25 }; this.state = 'march'; this.rain = 0; this.dread = [0, 0];
    this.lf = [0, 0]; this.ff = [0, 0]; this.stats = book(opts.level || 'normal').stats;
    this.lines = [0, 1, 2, 3, 4, 5].map((i) => (army[i] ? this.makeLine(army[i], i) : null));
    for (const l of this.lines) if (l) for (let s = 0; s < l.st.count; s++) { const p = this.spot(l, s, l.st.count); this.men.push(this.soldier(0, l.id, l.def, l.st, p.x - l.depth * SIDE_BACK, p.y, l)); }
    this.nextX = 300; this.spawnSquad();
  }
  makeLine(a, i) {
    const d = WAR_UNITS[a.id], st = this.stats(a.id, a.up), lvl = st.skill;
    return { id: a.id, def: d, st, total: st.count, slot: i, lane: i / 3 | 0, depth: i % 3, trait: d.trait, skill: { id: d.skill.id, lvl, cd: 3, active: 0, dur: d.skill.dur * (1 + 0.2 * lvl), max: d.skill.cd * this.L.cd * (1 - 0.1 * lvl) } };
  }
  get living() { return this.lines.filter((l) => l && this.alive(l)); }
  // Место бойца внутри отряда: до четырёх по высоте фланга, остальные вторым столбцом
  spot(l, s, n) {
    const mid = l.lane < 0 ? CENTER : MIDS[l.lane];
    if (l.def.big) return { x: 0, y: mid + (s - (n - 1) / 2) * (n > 2 ? 1.25 : 1.7) };
    const col = Math.floor(s / ROWS), inCol = Math.min(ROWS, n - col * ROWS); return { x: -col * COL - (s % 2) * 4, y: mid + (s % ROWS) - (inCol - 1) / 2 };
  }
  width(l, n) { return l.def.big ? 52 : Math.ceil(n / ROWS) * COL + 21; }
  spawnSquad() {
    this.squad++; const plan = layout(this.land, this.squad, this.day); this.plan = plan;
    this.fightT = 0; this.leapt = false; this.foes = this.foes.filter((f) => !f.dead); this.squadX = this.nextX; this.foeLines = [];
    const pw = POWER[this.land], k = this.scale * this.L.hp * FOE * pw, ak = (1 + (this.scale - 1) * 0.7) * this.L.atk * (1 + (pw - 1) * 0.6);
    const add = ([id, n, power = 1], lane, depth) => {
      const e = WAR_ENEMIES[id], st = { ...e, hp: Math.round(e.hp * k), atk: Math.round(e.atk * ak) };
      if (id === 'captain') { st.hp = Math.round(st.hp * power); st.atk = Math.round(st.atk * (0.6 + power * 0.4)); st.gold = Math.round(e.gold * power * power); st.arm += power * 4; }
      if (e.runner) { st.hp = Math.round(e.hp * k * (1 + this.land * 0.6)); st.gold = Math.round(LOOT.gold[this.land] * 0.6); }
      const line = { id, def: st.gold !== e.gold ? { ...e, gold: st.gold } : e, st, total: n, foe: true, lane, depth, trait: e.trait };
      for (let s = 0; s < n; s++) { const p = this.spot(line, s, n); this.foes.push(this.soldier(1, id, line.def, st, this.squadX + depth * SIDE_BACK - p.x, p.y, line)); }
      this.foeLines.push(line);
    };
    plan.lanes.forEach((ls, lane) => ls.forEach((q, i) => add(q, lane, i))); plan.mid.forEach((q) => add(q, -1, 0));
    if (LOOT.gold[this.land] && this.squad > 0 && this.rng() < 0.14) add(['treasurer', 1], this.rng() < 0.5 ? 0 : 1, 3);
    for (const f of this.foes) if (f.def.charge) f.charge = 1;
    this.state = 'march';
  }

  // ---- приказы ----
  useSkill(i) {
    const l = this.lines[i], s = l && l.skill; if (!l || s.cd > 0 || this.state !== 'fight' || !this.alive(l)) return false;
    s.cd = s.max * this.mod.cd; s.active = s.dur; this.emit('skill', { id: s.id, name: l.def.skill.name, line: l });
    if (s.id === 'rain') this.rain = s.dur;
    if (s.id === 'rise') for (const m of this.men) if (m.line === l && m.dead && m.at < 3) this.revive(m, 0.33);
    if (s.id === 'smash') { const d = this.men.find((m) => m.line === l && !m.dead), x = d.x + 48; d.anim = 'attack'; d.at = 0; d.animT = 0.6; this.blast(x, d.y, 92, d.st.atk * this.mod.atk * (1.25 + 0.3 * s.lvl), 0, true); this.emit('boom', { x, y: d.y, r: 92, kind: 'smash' }); }
    if (s.id === 'rock') { const t = this.crowd(l.lane), d = this.men.find((m) => m.line === l && !m.dead); if (t) { d.anim = 'attack'; d.at = 0; d.animT = 0.6; this.shots.push({ kind: 'rock', x0: d.x, y0: d.y, x: d.x, y: d.y, tx: t.x, ty: t.y, t: -0.25, T: 0.75, side: 0, dmg: l.st.atk * this.alive(l) ** 0.5 * (1.3 + 0.3 * s.lvl) * this.mod.atk }); } }
    if (s.id === 'scream') for (const f of this.foes) if (!f.dead && (f.line.lane === l.lane || f.line.lane < 0 || this.clear(l.lane))) { f.stun = (f.big ? 1.2 : 2.5) * (1 + 0.2 * s.lvl); f.charge = 0; this.emit('stun', { x: f.x, y: f.y, big: f.big }); }
    return true;
  }
  clear(lane) { return !this.foes.some((f) => !f.dead && f.line.lane === lane); }
  crowd(lane) { const f = this.foes.filter((q) => !q.dead && !q.air), own = f.filter((q) => q.line.lane === lane || q.line.lane < 0), a = own.length ? own : f; let best = null, bn = -1; for (const p of a) { let n = 0; for (const q of a) if (Math.hypot(q.x - p.x, (q.y - p.y) * RG) < 50) n++; if (n > bn) { bn = n; best = p; } } return best; }
  swap(i, j) {
    if (i === j || (!this.lines[i] && !this.lines[j])) return false; const a = this.lines[i], b = this.lines[j]; this.lines[i] = b; this.lines[j] = a;
    for (const [l, s] of [[b, i], [a, j]]) if (l) { l.slot = s; l.lane = s / 3 | 0; l.depth = s % 3; for (const m of this.men) if (m.line === l && !m.dead) { m.tgt = null; m.move = 1.1; } } this.emit('swap', {}); return true;
  }
  useBomb(lane) {
    if (this.bombs <= 0 || this.state !== 'fight') return false; if (lane === undefined) { const t = this.crowd(-9); lane = t && t.y > CENTER ? 1 : 0; }
    this.bombs--; this.shots.push({ kind: 'bomber', lane, x: this.lf[lane] - 70, y: MIDS[lane], t: 0, side: 0 }); this.emit('bomber', {}); return true;
  }
  takeGift(id) { this.gifts.push(id); applyGift(this, id, this.L.curse); this.nextLand(); }
  nextLand() { this.land++; this.squad = -1; this.nextX = this.front + GAP + LAND_GAP; this.emit('land', { land: this.land }); this.spawnSquad(); }

  // ---- урон ----
  hitChance(a, d) {
    let agi = a.st.agi, def = d.st.def; if (a.side && this.rain > 0) agi *= 0.72; if (!d.side) { if (this.has(d.line, 'ward')) def *= 1.4; if (this.has(d.line, 'blood')) def = def * 1.25 + 12; }
    let p = clamp(0.64 + (agi - def) / 110, 0.18, 0.95); if (a.def.ranged && a.shoot) p *= 1 - Math.min(0.3, Math.abs(a.x - d.x) * 0.0011); return p;
  }
  // стрелы вязнут в щитах: и у своих скелетов, и у вражеских щитоносцев
  cover(d) { if (d.line.trait === 'wall') return d.side ? 0.28 : 0.5; for (const l of d.side ? this.foeLines : this.lines) if (l && l.trait === 'wall' && l.lane === d.line.lane && l.depth < d.line.depth && this.cnt.get(l)) return 0.5; return 1; }
  damage(a, d) {
    let atk = a.st.atk, arm = d.st.arm, k = 1; const arrow = a.shoot && (a.def.ranged === 'arrow' || a.def.ranged === 'spike'), fl = a.line.lane >= 0 && d.line.lane >= 0 && a.line.lane !== d.line.lane;
    if (!a.side) {
      atk *= this.mod.atk; if (this.has(a.line, 'howl')) k *= 1.8 + 0.15 * a.line.skill.lvl; if (this.has(a.line, 'fire')) k *= 1.3 + 0.2 * a.line.skill.lvl; if (a.def.strong.includes(d.id)) k *= 1.45; if (a.def.weak.includes(d.id)) k *= 0.68;
      if (a.line.trait === 'pack' && d.mark > 1) k *= 1.3; if (d.curse) arm *= 1 - 0.13 * d.curse; if (fl || a.behind) k *= this.mod.flank; if (this.rain > 0) k *= 1.25;
    } else {
      if (d.def.strong.includes(a.id)) k *= 0.75; if (d.def.weak.includes(a.id)) k *= 1.35; if (fl) k *= 1.2; if (a.line.lane >= 0 ? this.dread[a.line.lane] : this.dread[0] || this.dread[1]) k *= 0.86;
      if (a.def.reach && (d.big || d.id === 'wolf')) k *= 1.25; arm *= this.mod.arm; if (this.has(d.line, 'ward')) arm = arm * 1.4 + 25; if (d.line.first) k *= this.mod.front;
    }
    if (arrow) k *= this.cover(d); return atk * k * (100 / (100 + arm * 1.4)) * (0.85 + this.rng() * 0.3);
  }
  strike(a, d, mult = 1) {
    if (d.dead || d.air) return;
    if (!a.sure && this.rng() > this.hitChance(a, d)) { this.emit('block', { x: d.x, y: d.y, big: d.big }); if (!d.side && this.has(d.line, 'blood')) { d.hp = Math.min(d.max, d.hp + d.max * (0.06 + 0.02 * d.line.skill.lvl)); this.emit('heal', { x: d.x, y: d.y }); } return; }
    const crit = this.rng() < 0.08 && d.line.trait !== 'plate', dmg = this.damage(a, d) * mult * (crit ? 1.9 : 1); this.hurt(d, dmg, crit, a);
    if (a.side || a.dead) return; if (this.mod.vamp) a.hp = Math.min(a.max, a.hp + dmg * this.mod.vamp); if (a.line.trait === 'curse' && a.shoot) d.curse = Math.min(3, (d.curse || 0) + 1); if (d.dead && a.line.trait === 'blood') { a.hp = Math.min(a.max, a.hp + a.max * 0.18); this.emit('heal', { x: a.x, y: a.y }); }
  }
  kill(d) { if (!d.side && this.has(d.line, 'rise')) { this.revive(d, 0.33 + 0.06 * d.line.skill.lvl); return; } const sk = this.lines.find((l) => l && this.has(l, 'gold')), keep = this.mod.gold; if (sk && d.side) this.mod.gold = keep * (1.3 + 0.12 * sk.skill.lvl) / (1.5 + 0.35 * sk.skill.lvl); super.kill(d); this.mod.gold = keep; }

  // ---- ход боя ----
  step(dt) {
    this.time += dt; for (const arr of [this.men, this.foes]) for (const m of arr) { m.at += dt; m.flash = Math.max(0, m.flash - dt); m.rise = Math.max(0, m.rise - dt); }
    if (this.state === 'gift' || this.state === 'won' || this.state === 'lost') return; const fight = this.state === 'fight';
    for (const l of this.lines) if (l) { const s = l.skill; s.active = Math.max(0, s.active - dt); if (fight || s.cd > 0) s.cd = Math.max(0, s.cd - dt * (fight ? 1 : 0.4)); if (s.id === 'meteor' && s.active > 0) { s.tick = (s.tick || 0) - dt; if (s.tick <= 0) { s.tick = 0.42; this.dropMeteor(l); } } }
    this.rain = Math.max(0, this.rain - dt); if (fight) this.fightT += dt;
    const men = this.men.filter((m) => !m.dead), foes = this.foes.filter((f) => !f.dead);
    if (!men.length) { this.state = 'lost'; this.emit('lost', {}); return; } if (!foes.length) { this.front = Math.max(...this.lf); this.squadDone(); return; }
    const grp = new Map(); for (const arr of [men, foes]) for (const m of arr) { const g = grp.get(m.line); g ? g.push(m) : grp.set(m.line, [m]); } this.cnt = grp;
    const ord = (ls, lane) => ls.filter((l) => l && l.lane === lane && grp.has(l)).sort((a, b) => a.depth - b.depth), mo = [ord(this.lines, 0), ord(this.lines, 1)], fo = [ord(this.foeLines, 0), ord(this.foeLines, 1)];
    for (const l of this.lines) if (l) l.first = mo[l.lane][0] === l; this.dread = [0, 1].map((i) => mo[i].some((l) => l.trait === 'dread'));
    const lead = Math.max(...men.map((m) => m.x)), near = Math.min(...foes.map((f) => f.x)); if (!fight && near - lead < ENGAGE) { this.state = 'fight'; this.emit('engage', {}); }
    if (this.state === 'march') { this.front += 64 * dt; this.lf = this.lf.map((v) => v + clamp(this.front - v, -70 * dt, 110 * dt)); this.ff = [this.squadX, this.squadX]; }
    else for (const i of [0, 1]) { const inl = foes.filter((f) => (f.line.lane === i || f.line.lane < 0) && !f.air && !f.def.runner), x = inl.length ? Math.min(...inl.map((f) => f.x)) : null; if (x !== null && mo[i].length) { const g = x - this.lf[i]; if (g > 34) this.lf[i] += 42 * dt; else if (g < 20) this.lf[i] -= 14 * dt; } this.ff[i] = Math.max((mo[i].length ? this.lf[i] : Math.max(this.lf[1 - i], this.front)) + 30, this.ff[i] - 46 * dt); }
    if (fight) this.front = mo[0].length && mo[1].length ? (this.lf[0] + this.lf[1]) / 2 : this.lf[mo[0].length ? 0 : 1];
    for (const m of men) m.mark = 0; for (const f of foes) f.mark = 0; for (const m of men) if (m.tgt && !m.tgt.dead) m.tgt.mark++; for (const f of foes) if (f.tgt && !f.tgt.dead) f.tgt.mark++;
    if (fight && !this.leapt && this.fightT > 1) { this.leapt = true; this.leap(mo, fo, grp); }
    this.army(men, foes, mo, grp, 1, dt); this.army(foes, men, fo, grp, -1, dt); this.separate(men, dt); this.separate(foes, dt); this.moveShots(dt, foes, men); if (this.boss) this.bossStep(dt, men);
  }
  leap(mo, fo, grp) {
    for (const lane of [0, 1]) for (const l of mo[lane]) if (l.trait === 'leap' && mo[lane].indexOf(l) < 2) {
      const ls = fo[lane].length > 1 ? fo[lane] : fo[1 - lane].length > 1 ? fo[1 - lane] : null; if (!ls) continue; const back = grp.get(ls[ls.length - 1]), pikes = ls.some((q) => q.def.reach);
      grp.get(l).forEach((m, i) => { const t = back[i % back.length]; m.air = { t: -i * 0.05, T: 0.75, x0: m.x, y0: m.y, x1: t.x + 30, y1: clamp(t.y + (i % 2 ? 0.3 : -0.3), 0, this.yMax) }; m.tgt = t; m.behind = true; if (pikes) this.hurt(m, m.max * 0.16, false, null); }); this.emit('leap', { line: l });
    }
  }
  army(mine, theirs, orders, grp, dir, dt) {
    const fight = this.state === 'fight', by = [theirs.filter((t) => t.line.lane !== 1 && !t.air), theirs.filter((t) => t.line.lane !== 0 && !t.air)], all = theirs.filter((t) => !t.air);
    for (const [line, list] of grp) {
      if (!!line.foe !== (dir < 0)) continue; const lane = line.lane, ord = lane < 0 ? [line] : orders[lane], li = ord.indexOf(line), front = lane < 0 ? (dir > 0 ? this.front : Math.max(this.ff[0], this.ff[1]) + 26) : dir > 0 ? this.lf[lane] : this.ff[lane];
      let back = 0; for (let i = 0; i < li; i++) back += this.width(ord[i], grp.get(ord[i]).length); const foesHere = lane < 0 ? all : by[lane].length ? by[lane] : all, free = lane >= 0 && !by[lane].length, d = line.def;
      for (let n = 0; n < list.length; n++) {
        const m = list[n]; m.cd -= dt;
        if (m.air) { const a = m.air; a.t += dt; const k = clamp(a.t / a.T, 0, 1); m.x = a.x0 + (a.x1 - a.x0) * k; m.y = a.y0 + (a.y1 - a.y0) * k; m.lift = Math.sin(k * Math.PI) * 62; m.anim = 'attack'; m.at = k * 0.3; m.animT = 0.7; if (k >= 1) { m.air = null; m.lift = 0; m.face = -dir; m.cd = 0.1; this.emit('boom', { x: m.x, y: m.y, r: 16, kind: 'stomp' }); } continue; }
        if (line.trait === 'regen') m.hp = Math.min(m.max, m.hp + m.max * 0.011 * dt);
        if (m.stun > 0) { m.stun -= dt; m.wind = 0; this.setAnim(m, 'idle'); continue; }
        if (m.wind > 0) { m.wind -= dt; if (m.wind <= 0) this.release(m); } m.x += m.vx * dt; m.vx *= Math.pow(0.002, dt); if (m.move > 0) m.move -= dt;
        if (d.runner && this.fightT > LOOT.after) { if (!m.fled) { m.fled = 1; this.emit('flee', {}); } m.wind = 0; m.x += d.move * dt; m.face = 1; this.setAnim(m, 'walk'); if (m.x > this.front + 340) { m.dead = true; this.emit('escaped', {}); } continue; }
        if (fight && !(m.move > 0)) {
          if (m.charge) { const t = this.pick(m, foesHere, true); if (t) { m.tgt = t; m.face = dir; if (Math.abs(t.x - m.x) < 42) this.crash(m, t); else { m.x += dir * 175 * dt; m.y += clamp(t.y - m.y, -1.4 * dt, 1.4 * dt); this.setAnim(m, 'walk'); } continue; } }
          if (d.heals && m.cd <= 0) { let w = null; for (const q of mine) if (q !== m && !q.air && (q.line.lane === lane || lane < 0) && q.hp < q.max * 0.94 && Math.abs(q.x - m.x) < 230 && (!w || q.hp / q.max < w.hp / w.max)) w = q; if (w) { m.heal = w; this.begin(m, m.st.spd, true); continue; } }
          if (!m.tgt || m.tgt.dead || m.tgt.air || this.rng() < dt * 1.1) m.tgt = this.pick(m, m.behind && m.tgt && !m.tgt.dead ? [m.tgt] : foesHere); const t = m.tgt;
          if (t) {
            const dx = Math.abs(t.x - m.x), dy = Math.abs(t.y - m.y), reach = 30 + (m.big ? 18 : 0) + (t.big ? 18 : 0), long = d.reach && li === 1 ? 62 : d.reach ? 14 : 0, close = dx < reach + long && dy < (m.big || t.big ? 1.7 : 0.85) + (long > 20 ? 0.3 : 0);
            const spd = m.st.spd / ((m.side ? 1 : this.mod.spd) * (!m.side && this.has(line, 'gold') ? 1.3 : 1)); if (close && d.ranged !== 'spike') { m.face = t.x >= m.x ? 1 : -1; if (m.cd <= 0) this.begin(m, spd, false); else if (m.anim === 'walk') this.setAnim(m, 'idle'); continue; }
            if (d.ranged && dx < 96 + m.st.range * 50) { m.face = t.x >= m.x ? 1 : -1; if (m.cd <= 0) { this.begin(m, spd, true); continue; } if (li === 0 || dx < 60) { if (m.anim === 'walk') this.setAnim(m, 'idle'); continue; } }
            // первый ряд идёт в схватку, при пустом фланге помогает соседям весь ближний бой
            if (!d.ranged && ((li === 0 && dx < 190) || free || m.behind)) { this.walk(m, t.x - Math.sign(t.x - m.x || dir) * (reach - 6), t.y, dt); continue; }
          }
        }
        if (!fight) m.behind = false; const p = this.spot(line, n, list.length); this.walk(m, front - dir * back + dir * p.x + (m.big ? 0 : m.jx), p.y + (m.big ? 0 : m.jy), dt, !fight);
      }
    }
  }
  crash(m, t) {
    m.charge = 0; const tr = t.line.trait; m.cd = 0.5; m.anim = 'attack'; m.at = 0.28; m.animT = 0.62;
    if (tr === 'wall' || tr === 'plate' || t.big) { m.stun = 1; m.vx = m.side ? 120 : -120; this.hurt(m, m.max * 0.14, false, null); this.emit('boom', { x: (m.x + t.x) / 2, y: m.y, r: 24, kind: 'stomp' }); this.emit('brace', { x: t.x, y: t.y }); return; }
    for (const q of this.men) if (!q.dead && !q.air && Math.hypot(q.x - t.x, (q.y - t.y) * RG) < 46) { this.hurt(q, m.st.atk * 1.1 * (100 / (100 + q.st.arm * this.mod.arm)), false, m); q.vx -= 170; q.stun = 0.5; } this.emit('boom', { x: t.x, y: t.y, r: 46, kind: 'stomp' });
  }
  pick(m, list, near) {
    let best = null, bs = 1e9; const hunt = m.line.trait === 'hunter';
    for (const t of list) { const s = Math.abs(t.x - m.x) + Math.abs(t.y - m.y) * 20 + (near ? 0 : m.def.ranged ? this.rng() * 46 : (t.mark || 0) * 14) - (t === m.tgt ? 12 : 0) - (hunt && (t.def.ranged || t.def.runner) && Math.abs(t.x - m.x) < 96 + m.st.range * 50 ? 260 : 0); if (s < bs) { bs = s; best = t; } } return best;
  }
  release(m) {
    if (m.heal) { const w = m.heal; m.heal = null; if (!w.dead) { const v = m.def.heals * FOE * this.L.hp * (1 + this.land * 0.16); w.hp = Math.min(w.max, w.hp + v); this.emit('mend', { x: w.x, y: w.y, x0: m.x, y0: m.y, big: w.big }); } return; }
    const t = m.tgt; if (!t || t.dead) return;
    if (m.shoot && m.def.pierce) { const row = this.men.filter((q) => !q.dead && !q.air && Math.abs(q.y - t.y) < 0.75 && q.x < m.x).sort((a, b) => b.x - a.x); let k = 1; for (const q of row) { this.strike(m, q, k); k *= q.line.trait === 'wall' ? 0.35 : 0.78; } this.shots.push({ kind: 'spike', a: null, d: null, x0: m.x - 34, y0: m.y, tx: this.front - 200, ty: t.y, x: m.x, y: m.y, t: 0, T: 0.32, side: 1 }); this.emit('shoot', { kind: 'spike', x: m.x }); return; }
    super.release(m);
  }
  separate(list, dt) {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j]; if (a.air || b.air) continue; const min = a.big && b.big ? 30 : a.big || b.big ? 22 : 13, dx = b.x - a.x; if (dx > min || dx < -min) continue; const dy = (b.y - a.y) * RG, d = Math.hypot(dx, dy) || 0.1; if (d >= min) continue;
      const p = (min - d) / d * Math.min(1, dt * 5) * 0.5; a.x -= dx * p; b.x += dx * p; a.y = clamp(a.y - dy * p / RG, -0.3, this.yMax + 0.3); b.y = clamp(b.y + dy * p / RG, -0.3, this.yMax + 0.3);
    }
  }
  moveShots(dt, foes, men) {
    const mine = this.shots.filter((s) => s.kind === 'bomber' || s.kind === 'rock' || s.kind === 'spike'); this.shots = this.shots.filter((s) => !mine.includes(s));
    for (const s of this.shots) if (s.d && s.k > 0.9 && s.a && s.a.line.trait === 'fireball' && !s.burst) { s.burst = 1; this.blast(s.d.x, s.d.y, 30, s.a.st.atk * 0.45 * this.mod.atk, 0, false); this.emit('boom', { x: s.d.x, y: s.d.y, r: 22, kind: 'magic' }); }
    super.moveShots(dt, foes, men);
    for (const s of mine) { s.t += dt;
      if (s.kind === 'bomber') { s.x += 210 * dt; const own = foes.filter((f) => f.line.lane === s.lane || f.line.lane < 0), a = own.length ? own : foes, t = a.length ? a.reduce((p, q) => (p.x < q.x ? p : q)) : null; if (!t || s.x >= t.x - 6) { s.done = true; this.blast(s.x + 18, s.y, 66, 230 * (1 + this.land * 0.25) * this.mod.atk, 0, true); this.emit('boom', { x: s.x + 18, y: s.y, r: 66, kind: 'bomb' }); } else s.y += (t.y - s.y) * Math.min(1, dt * 2); continue; }
      const k = clamp(s.t / s.T, 0, 1); s.k = k; s.x = s.x0 + (s.tx - s.x0) * k; s.y = s.y0 + (s.ty - s.y0) * k; if (k >= 1) { s.done = true; if (s.kind === 'rock') { this.blast(s.x, s.y, 62, s.dmg, 0, true); this.emit('boom', { x: s.x, y: s.y, r: 62, kind: 'rock' }); } } }
    this.shots.push(...mine.filter((s) => !s.done));
  }
  dropMeteor(l) { const f = this.foes.filter((q) => !q.dead), own = f.filter((q) => q.line.lane === l.lane || q.line.lane < 0), a = own.length ? own : f; if (!a.length) return; const t = a[Math.floor(this.rng() * a.length)]; this.meteors.push({ x: t.x + (this.rng() - 0.5) * 30, y: t.y, t: 0, T: 0.55, dmg: l.st.atk * (1.3 + 0.25 * l.skill.lvl) * this.mod.atk }); }
}
