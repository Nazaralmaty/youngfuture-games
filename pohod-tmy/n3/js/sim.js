// Симуляция боя. Не знает про экран: наружу отдаёт события, которые рисует render.js.
import { UNITS, ENEMIES, LANDS, BOMB, LOOT, unitStats } from './data.js';

export const LINE_GAP = 50, COL_GAP = 25, ROWS = 5, ROW_GAP = 15;
const SQUAD_GAP = 300, ENGAGE = 235, LAND_GAP = 150;
const MID = (ROWS - 1) / 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Battle {
  // army: [{id, up}] от переднего ряда к заднему; opts: {land, circle, bombs, rng}
  constructor(army, opts = {}) { this.init(army, opts); }
  init(army, opts) {
    this.lands = opts.lands || LANDS; this.foesBook = opts.enemies || ENEMIES; this.rest = 0.12; this.yMax = ROWS - 1;
    this.rng = opts.rng || Math.random;
    this.land = opts.land || 0;
    this.squad = -1;
    this.circle = opts.circle || 0;
    this.scale = 1 + this.circle * 0.55;
    this.bombs = opts.bombs || 0;
    this.time = 0; this.gold = 0; this.kills = 0; this.front = 0;
    this.events = []; this.shots = []; this.foes = []; this.men = []; this.meteors = [];
    this.gifts = []; this.killsBy = {};
    this.mod = { atk: 1, arm: 1, cd: 1, gold: 1, vamp: 0, spd: 1 };
    this.state = 'march'; // march | fight | gift | won | lost
    this.rain = 0;
    this.lines = army.map((a) => this.makeLine(a));
    this.lines.forEach((l, i) => this.spawnLine(l, i));
    this.landStart = 0;
    this.nextX = 300;
    this.spawnSquad();
  }
  makeLine(a) {
    const s = unitStats(a.id, a.up), u = UNITS[a.id];
    return { id: a.id, def: u, st: s, total: s.count, skill: { cd: 2.5, active: 0, ...this.skillSpec(u, s.skill) } };
  }
  skillSpec(u, lvl) {
    return { id: u.skill.id, lvl, dur: u.skill.dur * (1 + 0.3 * lvl), max: u.skill.cd * (1 - 0.1 * lvl) };
  }
  home(lineIdx, slot, n, big) {
    if (big) return { x: -lineIdx * LINE_GAP - 8, y: MID };
    const col = Math.floor(slot / ROWS), inCol = Math.min(ROWS, n - col * ROWS);
    return { x: -lineIdx * LINE_GAP - col * COL_GAP - (slot % 2) * 4, y: MID + (slot % ROWS) - (inCol - 1) / 2 };
  }
  spawnLine(l, i) {
    for (let s = 0; s < l.st.count; s++) {
      const h = this.home(i, s, l.st.count, l.def.big);
      this.men.push(this.soldier(0, l.id, l.def, l.st, this.front + h.x, h.y, l));
    }
  }
  soldier(side, id, def, st, x, y, line) {
    return {
      side, id, def, st, line, x, y, hp: st.hp, max: st.hp, cd: this.rng() * 0.5, wind: 0, tgt: null,
      anim: 'idle', at: this.rng() * 2, jx: (this.rng() - 0.5) * 9, jy: (this.rng() - 0.5) * 0.24, face: side ? -1 : 1, flash: 0, dead: false, vx: 0, big: !!def.big, rise: 0,
    };
  }
  squadDef(land = this.land, squad = this.squad) { return this.lands[land].squads[squad]; }
  spawnSquad() {
    this.squad++;
    let def = this.squadDef();
    const loot = LOOT.gold[this.land] && this.squad > 0 && this.rng() < LOOT.chance;
    if (loot) def = [...def, ['treasurer', 1]];
    this.fightT = 0;
    this.foes = this.foes.filter((f) => !f.dead);
    this.squadX = this.nextX;
    this.foeLines = def.map(([id, n, power = 1], i) => {
      const e = ENEMIES[id], k = this.scale;
      const st = { ...e, hp: Math.round(e.hp * k), atk: Math.round(e.atk * (1 + (k - 1) * 0.7)) };
      if (id === 'captain') { st.hp = Math.round(st.hp * power); st.atk = Math.round(st.atk * (0.6 + power * 0.4)); st.gold = Math.round(e.gold * power * power); st.arm += power * 4; }
      if (e.runner) { st.hp = Math.round(e.hp * k * (1 + this.land * 0.55)); st.gold = LOOT.gold[this.land]; }
      const line = { id, def: st.gold !== e.gold ? { ...e, gold: st.gold } : e, st, total: n, foe: true };
      for (let s = 0; s < n; s++) {
        const h = this.home(i, s, n, e.big);
        this.foes.push(this.soldier(1, id, line.def, st, this.squadX - h.x, h.y, line));
      }
      return line;
    });
    this.state = 'march';
  }
  emit(t, o) { this.events.push({ t, ...o }); }
  alive(line) { let n = 0; for (const m of this.men) if (m.line === line && !m.dead) n++; return n; }
  lineHp(line) { let h = 0; for (const m of this.men) if (m.line === line && !m.dead) h += m.hp; return h / (line.total * line.st.hp); }

  // ---- действия игрока ----
  useSkill(i) {
    const l = this.lines[i];
    if (!l || l.skill.cd > 0 || this.state !== 'fight' || !this.alive(l)) return false;
    l.skill.cd = l.skill.max * this.mod.cd;
    l.skill.active = l.skill.dur;
    this.emit('skill', { id: l.skill.id, name: l.def.skill.name, line: l });
    if (l.skill.id === 'rain') this.rain = l.skill.dur;
    if (l.skill.id === 'rise') {
      // поднимаем тех, кто пал только что
      for (const m of this.men) if (m.line === l && m.dead && m.at < 4) this.revive(m, 0.5);
    }
    if (l.skill.id === 'smash') {
      const d = this.men.find((m) => m.line === l && !m.dead);
      const x = d.x + 50;
      d.anim = 'attack'; d.at = 0; d.wind = 0;
      this.blast(x, MID, 105, d.st.atk * this.mod.atk * (1.5 + 0.35 * l.skill.lvl), 0, true);
      this.emit('boom', { x, y: MID, r: 105, kind: 'smash' });
    }
    return true;
  }
  swap(i, j) {
    if (i === j || !this.lines[i] || !this.lines[j]) return false;
    [this.lines[i], this.lines[j]] = [this.lines[j], this.lines[i]];
    for (const m of this.men) if (!m.dead && (m.line === this.lines[i] || m.line === this.lines[j])) m.tgt = null;
    this.emit('swap', {});
    return true;
  }
  useBomb() {
    if (this.bombs <= 0 || this.state !== 'fight') return false;
    this.bombs--;
    this.shots.push({ kind: 'bomber', x: this.front - 60, y: MID, t: 0, side: 0 });
    this.emit('bomber', {});
    return true;
  }
  takeGift(id) {
    this.gifts.push(id);
    const m = this.mod;
    if (id === 'rage') m.atk *= 1.25;
    if (id === 'skin') m.arm *= 1.35;
    if (id === 'haste') m.cd *= 0.7;
    if (id === 'greed') m.gold *= 1.5;
    if (id === 'vamp') m.vamp += 0.12;
    if (id === 'fury') m.spd *= 1.2;
    if (id === 'bombs') this.bombs += 2;
    if (id === 'feast') for (const s of this.men) if (!s.dead) s.hp = s.max;
    if (id === 'raise') {
      for (const l of this.lines) {
        const d = this.men.filter((s) => s.line === l && s.dead);
        d.slice(0, Math.ceil(d.length / 2)).forEach((s) => this.revive(s, 0.7));
      }
    }
    this.nextLand();
  }
  nextLand() {
    this.land++; this.squad = -1;
    this.nextX = this.front + SQUAD_GAP + LAND_GAP;
    this.emit('land', { land: this.land });
    this.spawnSquad();
  }
  revive(m, part) {
    m.dead = false; m.hp = m.max * part; m.anim = 'idle'; m.at = 0; m.rise = 0.6; m.tgt = null; m.gone = false;
    if (m.x < this.front - 260) m.x = this.front - 220;
    this.emit('rise', { x: m.x, y: m.y });
  }

  // ---- бой ----
  has(line, id) { return line.skill && line.skill.id === id && line.skill.active > 0; }
  hitChance(a, d) {
    let agi = a.st.agi, def = d.st.def;
    if (a.side && this.rain > 0) agi *= 0.5;
    if (!d.side) {
      if (this.has(d.line, 'ward')) def *= 1.5;
      if (this.has(d.line, 'blood')) def = def * 1.3 + 15;
    }
    return clamp(0.62 + (agi - def) / 110, 0.18, 0.96);
  }
  damage(a, d) {
    let atk = a.st.atk, arm = d.st.arm;
    if (!a.side) {
      atk *= this.mod.atk;
      if (this.has(a.line, 'howl')) atk *= 3;
      if (this.has(a.line, 'fire')) atk *= 1.7 + 0.4 * a.line.skill.lvl;
      if (a.def.strong.includes(d.id)) atk *= 1.35;
      if (a.def.weak.includes(d.id)) atk *= 0.75;
    } else {
      if (d.def.strong.includes(a.id)) atk *= 0.75;
      if (d.def.weak.includes(a.id)) atk *= 1.3;
      arm *= this.mod.arm;
      if (this.has(d.line, 'ward')) arm = arm * 1.5 + 30;
    }
    let dmg = atk * (100 / (100 + arm * 1.4)) * (0.85 + this.rng() * 0.3);
    if (d.side && this.rain > 0) dmg *= 1.5;
    return dmg;
  }
  strike(a, d, mult = 1) {
    if (d.dead) return;
    if (!a.sure && this.rng() > this.hitChance(a, d)) {
      this.emit('block', { x: d.x, y: d.y, big: d.big });
      if (!d.side && this.has(d.line, 'blood')) { d.hp = Math.min(d.max, d.hp + d.max * (0.1 + 0.03 * d.line.skill.lvl)); this.emit('heal', { x: d.x, y: d.y }); }
      return;
    }
    const crit = this.rng() < 0.08;
    const dmg = this.damage(a, d) * mult * (crit ? 2 : 1);
    this.hurt(d, dmg, crit, a);
    if (!a.side && this.mod.vamp && !a.dead) a.hp = Math.min(a.max, a.hp + dmg * this.mod.vamp);
  }
  hurt(d, dmg, crit, by) {
    if (d.dead) return;
    d.hp -= dmg; d.flash = 0.13;
    if (!d.big && by) d.vx += (d.side ? 1 : -1) * (crit ? 60 : 22);
    this.emit('hit', { x: d.x, y: d.y, dmg: Math.round(dmg), crit, side: d.side, big: d.big });
    if (d.hp <= 0) this.kill(d);
  }
  kill(d) {
    if (!d.side && this.has(d.line, 'rise')) { this.revive(d, 0.45 + 0.1 * d.line.skill.lvl); return; }
    d.dead = true; d.anim = 'die'; d.at = 0; d.hp = 0;
    let gold = 0;
    if (d.side) {
      this.kills++;
      this.killsBy[d.id] = (this.killsBy[d.id] || 0) + 1;
      gold = d.def.gold * this.mod.gold * (1 + this.circle * 0.5);
      const g = this.lines.find((l) => l && this.has(l, 'gold'));
      if (g) gold *= 1.5 + 0.35 * g.skill.lvl;
      gold = Math.round(gold); this.gold += gold;
      // резня: много убитых подряд дают премию
      this.streak = this.time - (this.lastKill ?? -9) < 1.6 ? this.streak + 1 : 1; this.lastKill = this.time;
      if (this.streak % 5 === 0) { const bonus = Math.round(this.streak * (2 + this.land * 3) * this.mod.gold); this.gold += bonus; this.emit('streak', { n: this.streak, gold: bonus, x: d.x, y: d.y }); }
    }
    this.emit('die', { m: d, x: d.x, y: d.y, side: d.side, id: d.id, gold, big: d.big });
  }
  blast(x, y, r, dmg, side, push) {
    for (const f of side ? this.men : this.foes) {
      if (f.dead) continue;
      const dx = f.x - x, dy = (f.y - y) * ROW_GAP;
      const dist = Math.hypot(dx, dy);
      if (dist > r) continue;
      if (push && !f.big) f.vx += 150 * (1 - dist / r) * (side ? -1 : 1) + 40;
      const arm = f.side ? f.st.arm : f.st.arm * this.mod.arm * (this.has(f.line, 'ward') ? 2 : 1);
      this.hurt(f, dmg * (1 - 0.35 * dist / r) * (100 / (100 + arm)) * (f.side && this.rain > 0 ? 1.5 : 1), false, null);
    }
  }

  step(dt) {
    this.time += dt;
    for (const arr of [this.men, this.foes]) for (const m of arr) { m.at += dt; m.flash = Math.max(0, m.flash - dt); m.rise = Math.max(0, m.rise - dt); }
    if (this.state === 'gift' || this.state === 'won' || this.state === 'lost') return;
    for (const l of this.lines) {
      const s = l.skill;
      s.active = Math.max(0, s.active - dt);
      // на марше умения заряжаются медленнее, чтобы не было смысла стоять и ждать
      if (this.state === 'fight' || s.cd > 0) s.cd = Math.max(0, s.cd - dt * (this.state === 'fight' ? 1 : 0.6));
      if (s.id === 'meteor' && s.active > 0) {
        s.tick = (s.tick || 0) - dt;
        if (s.tick <= 0) { s.tick = 0.3; this.dropMeteor(l); }
      }
    }
    this.rain = Math.max(0, this.rain - dt);
    if (this.state === 'fight') this.fightT += dt;

    const men = this.men.filter((m) => !m.dead), foes = this.foes.filter((f) => !f.dead);
    if (!men.length) { this.state = 'lost'; this.emit('lost', {}); return; }
    if (!foes.length) { this.squadDone(); return; }

    const lead = Math.max(...men.map((m) => m.x)), near = Math.min(...foes.map((f) => f.x));
    if (this.state === 'march' && near - lead < ENGAGE) { this.state = 'fight'; this.emit('engage', {}); }

    // первый живой ряд — передний
    const order = this.lines.filter((l) => men.some((m) => m.line === l));
    const fOrder = this.foeLines.filter((l) => foes.some((f) => f.line === l));
    if (this.state === 'march') this.front += 62 * dt;
    else if (near - this.front > 34) this.front += 40 * dt;
    else if (near - this.front < 20) this.front -= 14 * dt;
    const fFront = this.state === 'march' ? this.squadX : (this.foeFront = Math.max(this.front + 30, (this.foeFront || this.squadX) - 46 * dt));
    if (this.state === 'march') this.foeFront = this.squadX;

    for (const m of men) m.mark = 0;
    for (const f of foes) f.mark = 0;
    for (const m of men) if (m.tgt && !m.tgt.dead) m.tgt.mark++;
    for (const f of foes) if (f.tgt && !f.tgt.dead) f.tgt.mark++;

    this.squadMove(men, foes, order, this.front, 1, dt);
    this.squadMove(foes, men, fOrder, fFront, -1, dt);
    this.separate(men, dt); this.separate(foes, dt);
    this.moveShots(dt, foes, men);
    if (this.boss) this.bossStep(dt, men);
  }

  squadMove(mine, theirs, order, front, dir, dt) {
    const slotOf = new Map();
    for (const m of mine) {
      const li = order.indexOf(m.line), n = slotOf.get(m.line) || 0;
      slotOf.set(m.line, n + 1);
      m.cd -= dt;
      if (m.wind > 0) {
        m.wind -= dt;
        if (m.wind <= 0) this.release(m);
      }
      m.x += m.vx * dt; m.vx *= Math.pow(0.002, dt);
      const fight = this.state === 'fight';
      if (m.def.runner && this.fightT > LOOT.after) {
        if (!m.fled) { m.fled = 1; this.emit('flee', {}); }
        m.wind = 0; m.x += m.def.move * dt; m.face = 1; this.setAnim(m, 'walk');
        if (m.x > this.front + 330) { m.dead = true; this.emit('escaped', {}); }
        continue;
      }
      if (fight) {
        if (!m.tgt || m.tgt.dead || this.rng() < dt * 1.2) m.tgt = this.pick(m, theirs);
        const t = m.tgt;
        if (t) {
          const dx = Math.abs(t.x - m.x), dy = Math.abs(t.y - m.y);
          const reach = 31 + (m.big ? 20 : 0) + (t.big ? 20 : 0);
          const close = dx < reach && dy < (m.big || t.big ? 2.6 : 0.8);
          const spd = m.st.spd / ((m.side ? 1 : this.mod.spd) * (!m.side && this.has(m.line, 'gold') ? 1.35 : 1));
          if (close) {
            m.face = t.x >= m.x ? 1 : -1;
            if (m.cd <= 0) this.begin(m, spd, false);
            else if (m.anim === 'walk') this.setAnim(m, 'idle');
            continue;
          }
          if (m.def.ranged && dx < 96 + m.st.range * 50) {
            m.face = dir;
            if (m.cd <= 0) { this.begin(m, spd, true); continue; }
            if (li === 0 || dx < 60) { if (m.anim === 'walk') this.setAnim(m, 'idle'); continue; }
          }
          if (li === 0 && !m.def.ranged && dx < 190) { this.walk(m, t.x - dir * (reach - 5), t.y, dt); continue; }
        }
      }
      const line = m.line, alive = mine.reduce((c, q) => c + (q.line === line), 0);
      const h = this.home(li, n, alive, m.big);
      this.walk(m, front + dir * h.x + (m.big ? 0 : m.jx), h.y + (m.big ? 0 : m.jy), dt, !fight);
    }
  }
  pick(m, list) {
    let best = null, bs = 1e9;
    for (const t of list) {
      const s = Math.abs(t.x - m.x) + Math.abs(t.y - m.y) * 22 + (m.def.ranged ? this.rng() * 50 : (t.mark || 0) * 14) - (t === m.tgt ? 12 : 0);
      if (s < bs) { bs = s; best = t; }
    }
    return best;
  }
  setAnim(m, a) { if (m.anim !== a) { m.anim = a; m.at = a === 'walk' ? this.rng() : 0; } }
  begin(m, spd, shoot) {
    m.cd = spd * (0.9 + this.rng() * 0.2);
    m.shoot = shoot; m.wind = Math.min(0.28, spd * 0.35);
    m.anim = shoot ? 'shoot' : 'attack'; m.at = 0; m.animT = Math.min(spd * 0.9, 0.62);
  }
  release(m) {
    const t = m.tgt;
    if (!t || t.dead) return;
    if (m.shoot) {
      const dist = Math.abs(t.x - m.x);
      this.shots.push({ kind: m.def.ranged, fire: !m.side && this.has(m.line, 'fire'), a: m, d: t, x0: m.x + m.face * 10, y0: m.y, x: m.x, y: m.y, t: 0, T: 0.18 + dist / 430, side: m.side });
      this.emit('shoot', { kind: m.def.ranged, x: m.x });
      return;
    }
    if (m.def.splash) {
      const r = m.def.splash;
      for (const q of (m.side ? this.men : this.foes)) if (!q.dead && Math.hypot(q.x - t.x, (q.y - t.y) * ROW_GAP) < r) this.strike(m, q, q === t ? 1 : 0.6);
      this.emit('boom', { x: t.x, y: t.y, r: r * 0.8, kind: 'stomp' });
      return;
    }
    this.strike(m, t, m.def.ranged ? 0.6 : 1);
  }
  walk(m, x, y, dt, march) {
    if (m.wind > 0) return;
    const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy * ROW_GAP);
    if (m.at < m.animT && (m.anim === 'attack' || m.anim === 'shoot')) return;
    if (d < 2.5) { if (!march) this.setAnim(m, 'idle'); else this.setAnim(m, this.state === 'march' && m.side === 0 ? 'walk' : 'idle'); m.x += march ? dx : 0; if (!m.side) m.face = 1; else m.face = -1; return; }
    const sp = (m.def.move * (d > 60 ? 1.35 : 1)) * dt, k = Math.min(1, sp / d);
    m.x += dx * k; m.y += dy * k;
    this.setAnim(m, 'walk');
    if (Math.abs(dx) > 6) m.face = dx > 0 ? 1 : -1;
    if (march) m.face = m.side ? -1 : 1;
  }
  separate(list, dt) {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      const min = a.big || b.big ? 30 : 13;
      const dx = b.x - a.x, dy = (b.y - a.y) * ROW_GAP;
      if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
      const d = Math.hypot(dx, dy) || 0.1;
      if (d >= min) continue;
      const p = (min - d) / d * Math.min(1, dt * 5) * 0.5;
      a.x -= dx * p; b.x += dx * p; a.y -= dy * p / ROW_GAP; b.y += dy * p / ROW_GAP;
      a.y = clamp(a.y, -0.3, ROWS - 0.7); b.y = clamp(b.y, -0.3, ROWS - 0.7);
    }
  }
  moveShots(dt, foes, men) {
    for (const s of this.shots) {
      s.t += dt;
      if (s.kind === 'bomber') {
        s.x += 210 * dt;
        const t = foes.length ? foes.reduce((a, b) => (a.x < b.x ? a : b)) : null;
        if (!t || s.x >= t.x - 6) {
          s.done = true;
          this.blast(s.x + 18, s.y, BOMB.radius, BOMB.dmg * (1 + this.land * 0.22) * this.mod.atk, 0, true);
          this.emit('boom', { x: s.x + 18, y: s.y, r: BOMB.radius, kind: 'bomb' });
        } else s.y += (t.y - s.y) * Math.min(1, dt * 3);
        continue;
      }
      const k = Math.min(1, s.t / s.T);
      s.x = s.x0 + (s.d.x - s.x0) * k; s.y = s.y0 + (s.d.y - s.y0) * k; s.k = k;
      if (k >= 1) {
        s.done = true;
        this.strike(s.a, s.d);
        if (s.fire) { this.blast(s.d.x, s.d.y, 30, s.a.st.atk * 0.8 * this.mod.atk, 0, false); this.emit('boom', { x: s.d.x, y: s.d.y, r: 18, kind: 'fire' }); }
      }
    }
    for (const m of this.meteors) {
      m.t += dt;
      if (m.t >= m.T && !m.done) {
        m.done = true;
        this.blast(m.x, m.y, 48, m.dmg, m.side || 0, false);
        this.emit('boom', { x: m.x, y: m.y, r: 48, kind: m.side ? 'holy' : 'meteor' });
      }
    }
    this.shots = this.shots.filter((s) => !s.done);
    this.meteors = this.meteors.filter((m) => !m.done);
  }
  dropMeteor(l) {
    const f = this.foes.filter((q) => !q.dead);
    if (!f.length) return;
    const t = f[Math.floor(this.rng() * f.length)];
    this.meteors.push({ x: t.x + (this.rng() - 0.5) * 30, y: t.y, t: 0, T: 0.55, dmg: l.st.atk * (1.5 + 0.3 * l.skill.lvl) * this.mod.atk });
  }
  // Титан: раз в несколько секунд бьёт светом по площади, место удара видно заранее
  bossStep(dt, men) {
    const b = this.foes.find((f) => f.id === 'titan' && !f.dead);
    if (!b || this.state !== 'fight') return;
    b.judge = (b.judge === undefined ? 5 : b.judge) - dt;
    if (b.judge <= 0) {
      b.judge = b.hp < b.max * 0.4 ? 4.5 : 7;
      const n = b.hp < b.max * 0.4 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const t = men[Math.floor(this.rng() * men.length)];
        this.meteors.push({ side: 1, x: t.x, y: t.y, t: -i * 0.25, T: 1.3, dmg: 210 * this.scale });
      }
      this.emit('judge', {});
    }
  }
  squadDone() {
    const L = this.lands[this.land];
    this.shots = this.shots.filter((s) => s.kind !== 'bomber');
    this.emit('squad', { land: this.land, squad: this.squad });
    // короткий привал: живые немного восстанавливаются
    for (const m of this.men) if (!m.dead) m.hp = Math.min(m.max, m.hp + m.max * this.rest);
    if (this.squad + 1 < L.squads.length) {
      this.nextX = this.front + SQUAD_GAP;
      this.spawnSquad();
    } else if (this.land + 1 < this.lands.length) {
      this.state = 'gift'; this.emit('landDone', { land: this.land });
    } else { this.state = 'won'; this.emit('won', {}); }
  }
  get boss() { return this.lands[this.land].theme === 'throne'; }
  // Какой отряд впереди: для подсказки игроку
  ahead() { return this.squadDef(); }
}
