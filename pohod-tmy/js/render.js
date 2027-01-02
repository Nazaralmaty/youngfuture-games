// Отрисовка боя: камера, слои, бойцы, снаряды, частицы. Знает про два вида поля: ряды (лёгкий уровень) и фланги.
import { sprite, setResolution, lookScale } from './art.js';
import { getScene, strip, air } from './scene.js';
import { rgba, TAU } from './rig.js';
import { LANDS } from './data.js';

const AURA = { gold: '#ffce4a', fire: '#ff8228', blood: '#ff3250', rain: '#785aff', rise: '#78ffaa', ward: '#78aaff', howl: '#ff5a3c', meteor: '#ff7828', smash: '#ff5028', rock: '#c8a878', scream: '#7ff4ff' };
const RING = { rise: '#8cffb4', holy: '#fff4be', stomp: '#e6d7be', rock: '#d8c4a0', magic: '#c77bff', mend: '#b8ffb0' };
const dots = new Map(); // мягкая точка нужного цвета рисуется один раз
function dot(col) { let d = dots.get(col); if (!d) { d = document.createElement('canvas'); d.width = d.height = 32; const c = d.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.28, rgba(col, 1)); g.addColorStop(0.6, rgba(col, 0.35)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(0, 0, 32, 32); dots.set(col, d); } return d; }
let shade = null;
function shadow() { if (!shade) { shade = document.createElement('canvas'); shade.width = shade.height = 64; const c = shade.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(14,8,12,1)'); g.addColorStop(0.6, 'rgba(20,10,14,.7)'); g.addColorStop(1, 'rgba(20,10,14,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); } return shade; }
const clamp01 = (v) => Math.max(0, Math.min(1, v));

export class Renderer {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d', { alpha: false }); this.inset = 0; this.war = false; this.reset(); }
  reset() { this.cam = null; this.anchor = 0.55; this.parts = []; this.texts = []; this.rings = []; this.corpses = []; this.marks = []; this.beams = []; this.slashes = []; this.shake = 0; this.flash = 0; this.t = 0; this.fade = 0; this.aim = 0; }
  setMode(war) { if (this.war !== war) { this.war = war; if (this.W) this.layout(); } }
  resize(w, h) { this.dpr = Math.min(window.devicePixelRatio || 1, 2.5); this.W = w; this.H = h; this.cv.width = Math.round(w * this.dpr); this.cv.height = Math.round(h * this.dpr); this.vig = null; this.layout(); }
  layout() {
    const fh = Math.max(200, this.H - this.inset), tall = fh > 430;
    if (this.war) { this.z = Math.max(0.74, Math.min(1.5, Math.min(this.W / 338, fh / 330))); this.hz = Math.round(fh * (tall ? 0.31 : 0.27)); this.rowTop = this.hz + 40 * this.z; this.rowPx = Math.min(44 * this.z, (fh - this.rowTop - 14) / 7.5); this.fig = tall ? 0.87 : 0.8; }
    else { this.z = Math.max(0.78, Math.min(1.7, Math.min(this.W / 322, fh / 300))); this.hz = Math.round(fh * (tall ? 0.42 : 0.38)); this.rowTop = this.hz + 46 * this.z; this.rowPx = Math.min(47 * this.z, (fh - this.rowTop - 16) / 4); this.fig = 1; }
    setResolution(Math.min(2.1, this.z * this.fig * this.dpr));
  }
  setInset(px) { if (Math.abs(px - this.inset) > 1) { this.inset = px; if (this.W) this.layout(); } }
  x(w) { return (w - this.cam) * this.z + this.W * this.anchor; }
  y(r) { return this.rowTop + r * this.rowPx; }
  k(r) { return (1.02 + r * (this.war ? 0.018 : 0.05)) * this.z * this.fig; }
  spark(x, y, n, col, sp, life = 0.45, g = 260, size = 2.2) { if (this.parts.length > 240) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = sp * (0.3 + Math.random()); this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - sp * 0.5, l: life * (0.6 + Math.random() * 0.6), t: 0, col, g, s: size * (0.6 + Math.random() * 0.8) }); } }
  text(x, y, s, col, size = 13, life = 0.8) { if (this.texts.length > 30) this.texts.shift(); this.texts.push({ x: x + (Math.random() - 0.5) * 14, y, s, col, size, t: 0, l: life }); }
  mark(x, y, r, kind) { if (this.marks.length > 60) this.marks.shift(); this.marks.push({ x, y, r, kind, a: Math.random() * 6, t: 0 }); }
  events(b, list) {
    const z = this.z * this.fig;
    for (const e of list) {
      const wy = e.y === undefined ? 0 : e.y, x = e.x, body = e.big ? 52 : 24, Y = this.y(wy);
      if (e.t === 'hit') {
        this.spark(x, Y - body * z, e.crit ? 9 : 3, e.side ? '#ff5a4a' : '#b9a2e0', 90, 0.35); if (Math.random() < 0.6 || e.crit) this.slashes.push({ x, y: Y - body * z, t: 0, a: -0.9 + Math.random() * 1.4, s: e.crit ? 1.5 : 1, d: e.side ? 1 : -1 });
        if (e.crit || ((e.side ? e.dmg > 11 : e.dmg > 34) && (!this.war || Math.random() < 0.42))) this.text(x, Y - (body + 22) * z, e.dmg, e.crit ? '#ffce4a' : e.side ? '#ffffff' : '#ff8fa0', e.crit ? 20 : 12.5); if (e.crit) this.shake = Math.max(this.shake, 3);
      } else if (e.t === 'block') this.spark(x + (Math.random() - 0.5) * 8, Y - body * z, 3, '#ffe9a8', 120, 0.22, 0, 1.8);
      else if (e.t === 'heal') this.text(x, Y - 50 * z, '+', '#7dffa8', 16, 0.6);
      else if (e.t === 'mend') { this.beams.push({ x0: e.x0, y0: this.y(e.y0) - 58 * z, x1: x, y1: Y - body * z, t: 0 }); this.rings.push({ x, y: wy, r: 18, t: 0, kind: 'mend' }); this.spark(x, Y - 10 * z, 5, '#c8ffb0', 50, 0.7, -110, 2.4); }
      else if (e.t === 'stun') { for (let i = 0; i < 3; i++) this.spark(x, Y - (body + 26) * z, 1, '#8ff2ff', 40, 1, 0, 3); }
      else if (e.t === 'brace') { this.text(x, Y - 66 * z, 'Устояли!', '#9be8ff', 14, 1); this.shake = Math.max(this.shake, 5); }
      else if (e.t === 'leap') { for (const m of b.men) if (m.line === e.line && !m.dead) this.spark(m.x, this.y(m.y), 5, '#b9a888', 70, 0.5, 120, 2.6); }
      else if (e.t === 'die') {
        this.corpses.push({ m: e.m, x: e.x, y: wy, face: e.m.face, id: e.id, t: 0 }); if (this.corpses.length > 46) this.corpses.shift(); if (e.id !== 'ballista' && Math.random() < 0.8) this.mark(x, wy, e.big ? 26 : 13, e.side ? 'blood' : 'dark');
        this.spark(x, Y - 14 * z, 8, e.side ? '#c42a34' : '#7a5aa8', 80, 0.5); if (e.gold) { this.text(x, Y - 46 * z, '+' + e.gold, '#ffce4a', 14, 1); this.spark(x, Y - 20 * z, 3, '#ffce4a', 130, 0.6, 420, 3); }
        if (e.big) { this.shake = e.id === 'titan' ? 16 : 8; this.flash = e.id === 'titan' ? 0.5 : 0.18; this.spark(x, Y - 50 * z, e.id === 'titan' ? 70 : 26, '#ffd98a', 240, 1.1); }
      } else if (e.t === 'boom') {
        const big = e.r > 58, fire = e.kind !== 'stomp' && e.kind !== 'holy' && e.kind !== 'rock'; this.rings.push({ x, y: wy, r: e.r, t: 0, kind: e.kind }); const col = e.kind === 'holy' ? '#fff0b0' : e.kind === 'magic' ? '#c77bff' : fire ? '#ff9440' : '#b9a888';
        this.spark(x, Y - 8 * z, big ? 30 : 9, col, big ? 230 : 120, big ? 0.8 : 0.5, 300, big ? 5 : 3); if (big) { this.mark(x, wy, e.r * 0.8, 'burn'); this.flash = 0.26; for (let i = 0; i < 7; i++) this.parts.push({ x: x + (Math.random() - 0.5) * 30, y: Y - 6, vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 40, l: 1 + Math.random() * 0.6, t: 0, col: '#3a3040', g: -14, s: 15 + Math.random() * 14, smoke: 1 }); }
        this.shake = Math.max(this.shake, big ? 11 : e.kind === 'fire' || e.kind === 'magic' ? 1 : 3.5);
      } else if (e.t === 'rise') { this.rings.push({ x, y: wy, r: 20, t: 0, kind: 'rise' }); this.spark(x, Y, 9, '#8dffb4', 90, 0.6, -120); }
      else if (e.t === 'skill') { const col = AURA[e.id]; this.flash = 0.12; for (const m of b.men) if (m.line === e.line && !m.dead) { this.spark(m.x, this.y(m.y) - 10 * z, 5, col, 90, 0.6, -90, 2.8); this.rings.push({ x: m.x, y: m.y, r: 15, t: 0, kind: 'aura', col }); } if (e.id === 'scream') { const q = b.men.filter((m) => m.line === e.line && !m.dead)[0]; if (q) for (const r of [70, 130, 200]) this.rings.push({ x: q.x, y: q.y, r, t: -r / 900, kind: 'aura', col }); } }
      else if (e.t === 'streak') this.text(x, Y - 84 * z, '+' + e.gold, '#9be870', 19, 1.3);
      else if (e.t === 'land') this.fade = 1;
    }
  }
  draw(b, dt) {
    const c = this.c, W = this.W, H = this.H, z = this.z; this.t += dt; this.setMode(!!b.war);
    // камера держит свою армию слева, но так, чтобы первый ряд врага был виден
    const back = b.men.reduce((v, m) => (m.dead || m.behind || m.air ? v : Math.min(v, m.x)), 1e9), deep = back < 1e9 ? Math.max(60, Math.min(this.war ? 205 : 190, b.front - back + 26)) : 90;
    const want = b.peace ? 0.66 : Math.max(0.36, Math.min(0.66, (deep * z + 14) / W)); this.anchor += (want - this.anchor) * Math.min(1, dt * 2); if (this.cam === null) { this.cam = b.front; this.anchor = want; } this.cam += (b.front - this.cam) * Math.min(1, dt * 5);
    const sc = getScene(LANDS[b.land].theme, W, H, this.hz, this.dpr, Math.min(1.25, z)), off = this.cam * z; this.shake = Math.max(0, this.shake - dt * 26); const sx = (Math.random() - 0.5) * this.shake, sy = (Math.random() - 0.5) * this.shake;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.save(); c.translate(sx, sy); c.drawImage(sc.sky, -6, -6, W + 12, this.hz + 18); strip(c, sc.far, off * 0.12, 0, this.hz + 12, W + 8); strip(c, sc.mid, off * 0.42, 0, this.hz + 12, W + 8); strip(c, sc.ground, off, this.hz, H - this.hz + 8, W + 8); strip(c, sc.edge, off, this.hz - 84, 120, W + 8); air(c, sc, W, this.hz, H - this.inset, this.t, off);
    // тьма ползёт за ордой
    const fx = this.x(b.front) + 20, dg = c.createLinearGradient(fx - 260 * z, 0, fx + 40 * z, 0); dg.addColorStop(0, 'rgba(18,6,36,.5)'); dg.addColorStop(1, 'rgba(18,6,36,0)'); c.fillStyle = dg; c.fillRect(-8, this.hz, Math.max(0, fx + 50 * z), H - this.hz);
    if (this.aim > 0 && b.war) for (const lane of [0, 1]) { const y0 = this.y(lane * 4.5 - 0.75), y1 = this.y(lane * 4.5 + 3.5), a = 0.14 + 0.07 * Math.sin(this.t * 7 + lane * 2); c.fillStyle = `rgba(255,150,60,${a})`; c.fillRect(0, y0, W, y1 - y0); c.strokeStyle = 'rgba(255,190,110,.9)'; c.lineWidth = 2; c.setLineDash([9, 7]); c.strokeRect(5, y0, W - 10, y1 - y0); c.setLineDash([]); }
    for (const m of this.marks) { const X = this.x(m.x); if (X < -60 || X > W + 60) continue; m.t += dt; const Y = this.y(m.y) + 2, r = m.r * z * Math.min(1, 0.4 + m.t * 3); if (m.kind === 'burn') { c.globalAlpha = 0.75; c.drawImage(shadow(), X - r * 1.3, Y - r * 0.46, r * 2.6, r * 0.92); c.globalAlpha = 1; continue; } c.save(); c.translate(X, Y); c.scale(1, 0.34); c.globalAlpha = 0.5; c.fillStyle = m.kind === 'blood' ? '#5c0d16' : '#1c1030'; c.beginPath(); for (let i = 0; i <= 12; i++) { const a = m.a + i / 12 * TAU, q = r * (0.72 + 0.28 * Math.sin(i * 2.4 + m.a * 5)); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); c.restore(); }
    for (const q of this.corpses) { if (!q.m.dead && !q.m.side) { q.gone = 1; continue; } q.t += dt; const X = this.x(q.x); if (X < -90 || X > W + 120) { if (X < -400) q.gone = 1; continue; } c.globalAlpha = q.t > 9 ? clamp01(1 - (q.t - 9) / 3) : 0.92; if (q.t > 12) q.gone = 1; sprite(c, q.id, 'die', Math.min(0.99, q.t / 0.5), X, this.y(q.y) + 2, q.face, this.k(q.y)); }
    c.globalAlpha = 1; this.corpses = this.corpses.filter((q) => !q.gone); this.marks = this.marks.filter((m) => this.x(m.x) > -300);
    for (const m of b.meteors) { const k = m.t / m.T; if (k < 0) continue; const X = this.x(m.x), Y = this.y(m.y), r = 46 * z; c.strokeStyle = m.side ? `rgba(255,240,170,${0.4 + 0.5 * k})` : `rgba(255,110,40,${0.3 + 0.4 * k})`; c.fillStyle = m.side ? `rgba(255,240,170,${0.12 + 0.2 * k})` : 'rgba(255,90,30,.16)'; c.lineWidth = 2; c.beginPath(); c.ellipse(X, Y, r, r * 0.37, 0, 0, 7); c.fill(); c.stroke(); if (m.side) { c.beginPath(); c.ellipse(X, Y, r * (1 - k), r * 0.37 * (1 - k), 0, 0, 7); c.stroke(); } }

    const all = []; for (const m of b.men) if (!m.dead) all.push(m); for (const m of b.foes) if (!m.dead) all.push(m); all.sort((p, q) => p.y - q.y);
    for (const m of all) {
      const X = this.x(m.x); if (X < -110 || X > W + 120) continue; const Y0 = this.y(m.y), lift = (m.lift || 0) * z, Y = Y0 - lift, k = this.k(m.y), s = lookScale(m.id), skill = !m.side && m.line.skill.active > 0 ? AURA[m.line.skill.id] : null, sw = m.id === 'rider' || m.id === 'ballista' ? 1.5 : 1;
      c.fillStyle = `rgba(6,2,12,${0.42 - lift * 0.003})`; c.beginPath(); c.ellipse(X + 2, Y0 + 1, 13.5 * s * k * sw, 4.6 * s * k, 0, 0, 7); c.fill();
      if (skill) { const r = 21 * s * k, pu = 0.75 + 0.25 * Math.sin(this.t * 9 + m.x); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6 * pu; c.drawImage(dot(skill), X - r, Y0 - r * 0.42, r * 2, r * 0.84); c.restore(); c.strokeStyle = rgba(skill, 0.9); c.lineWidth = 1.4; c.beginPath(); c.ellipse(X, Y0 + 1, 16 * s * k, 6 * s * k, 0, 0, 7); c.stroke(); }
      let p; if (m.anim === 'walk') p = (m.at * (m.charge ? 2.6 : m.big ? 1.15 : 1.75)) % 1; else if (m.anim === 'idle') p = (m.at * 0.6) % 1; else p = Math.min(0.99, m.at / (m.animT || 0.5));
      if (m.rise > 0) c.globalAlpha = clamp01(1 - m.rise); const shiver = m.stun > 0 ? Math.sin(this.t * 40 + m.x) * 1.1 : 0; sprite(c, m.id, m.anim === 'die' ? 'idle' : m.anim, p, X + shiver, Y, m.face, k, m.flash > 0.02 ? Math.min(0.75, m.flash * 6) : 0); c.globalAlpha = 1;
      const top = Y - (s > 1.3 && m.id !== 'rider' ? 47 : m.id === 'rider' ? 54 : 52) * s * k; if (b.rain > 0 && m.side) { c.fillStyle = 'rgba(140,110,255,.95)'; c.beginPath(); c.arc(X, top - 5, 2.4, 0, 7); c.fill(); } if (m.stun > 0) for (let i = 0; i < 3; i++) { const a = this.t * 5 + i * 2.1; c.drawImage(dot('#8ff2ff'), X + Math.cos(a) * 10 * k - 4, top + Math.sin(a) * 3 - 4, 8, 8); } if (m.curse) for (let i = 0; i < m.curse; i++) { c.fillStyle = '#5cffb0'; c.fillRect(X - 7 + i * 5, top - 6, 3.4, 3.4); }
      if (m.hp < m.max && m.id !== 'titan') { const w = (m.big ? 40 : 17) * k, h = m.big ? 4.5 : 3, yy = top; c.fillStyle = 'rgba(8,4,14,.8)'; c.fillRect(X - w / 2 - 1, yy - 1, w + 2, h + 2); c.fillStyle = m.side ? '#ff5d6e' : '#9be870'; c.fillRect(X - w / 2, yy, w * Math.max(0, m.hp / m.max), h); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(X - w / 2, yy, w * Math.max(0, m.hp / m.max), 1); }
    }
    this.shots(b, z);
    for (const m of b.meteors) { const k = m.t / m.T; if (k < 0 || (m.side && k < 0.8)) continue; const X = this.x(m.x), Y = this.y(m.y); c.save(); c.globalCompositeOperation = 'lighter'; if (m.side) { const a = (k - 0.8) / 0.2, g = c.createLinearGradient(X - 30 * z, 0, X + 30 * z, 0); g.addColorStop(0, 'rgba(255,240,170,0)'); g.addColorStop(0.5, `rgba(255,250,220,${a})`); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.fillRect(X - 30 * z, 0, 60 * z, Y); } else { const u = 1 - k, mx = X - u * 120, my = Y - u * 330; for (let i = 5; i >= 0; i--) { const r = (20 - i * 2.4) * z; c.globalAlpha = 1 - i * 0.15; c.drawImage(dot(i ? '#ff7a28' : '#ffe2a0'), mx - i * 7 - r, my - i * 19 - r, r * 2, r * 2); } } c.restore(); }
    this.fx(dt, z);
    if (b.rain > 0) { c.fillStyle = 'rgba(30,10,60,.22)'; c.fillRect(-20, 0, W + 40, H); c.strokeStyle = 'rgba(170,140,255,.5)'; c.lineWidth = 1.3; c.beginPath(); for (let i = 0; i < 46; i++) { const X = ((i * 97.3 + this.t * 140) % (W + 60)) - 20, Y = ((i * 61.7 + this.t * 820) % (H + 40)) - 30; c.moveTo(X, Y); c.lineTo(X - 5, Y + 17); } c.stroke(); }
    strip(c, sc.fore, off * 1.3, H - this.inset - 26, 60, W + 8); c.restore();
    if (this.inset) { c.fillStyle = '#0b0710'; c.fillRect(0, H - this.inset + 30, W, this.inset); }
    if (!this.vig) { this.vig = c.createRadialGradient(W / 2, H * 0.42, Math.min(W, H) * 0.42, W / 2, H * 0.42, Math.max(W, H) * 0.72); this.vig.addColorStop(0, 'rgba(6,2,14,0)'); this.vig.addColorStop(1, 'rgba(6,2,14,.62)'); this.topg = c.createLinearGradient(0, 0, 0, Math.min(130, H * 0.24)); this.topg.addColorStop(0, 'rgba(6,3,14,.66)'); this.topg.addColorStop(1, 'rgba(6,3,14,0)'); }
    c.fillStyle = this.vig; c.fillRect(0, 0, W, H); c.fillStyle = this.topg; c.fillRect(0, 0, W, Math.min(130, H * 0.24));
    if (this.flash > 0) { c.fillStyle = `rgba(255,240,220,${this.flash * 0.5})`; c.fillRect(0, 0, W, H); this.flash = Math.max(0, this.flash - dt * 1.6); } if (this.fade > 0) { c.fillStyle = `rgba(8,3,16,${Math.min(1, this.fade)})`; c.fillRect(0, 0, W, H); this.fade = Math.max(0, this.fade - dt * 1.1); }
  }
  shots(b, z) {
    const c = this.c, f = z * this.fig;
    for (const s of b.shots) {
      const X = this.x(s.x), gy = this.y(s.y);
      if (s.kind === 'bomber') { sprite(c, 'goblin', 'walk', (this.t * 3) % 1, X, gy, 1, this.k(s.y)); const Y = gy - 54 * f; c.fillStyle = '#17121c'; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); c.arc(X, Y, 10 * f, 0, 7); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(X - 3 * f, Y - 4 * f, 2.6 * f, 0, 7); c.fill(); this.spark(s.x + 4, Y - 11 * f, 1, '#ffd060', 60, 0.25, 0, 3); continue; }
      if (s.kind === 'rock') { if (s.t < 0) continue; const k = s.k || 0, Y = gy - Math.sin(k * Math.PI) * 110 * z - 20 * f * (1 - k), r = 13 * f; c.save(); c.translate(X, Y); c.rotate(this.t * 7); c.fillStyle = '#6f6a7c'; c.strokeStyle = '#17121c'; c.lineWidth = 1.6; c.beginPath(); for (const [a, q] of [[0, 1], [0.9, 0.85], [1.9, 1.05], [2.9, 0.9], [3.8, 1], [5, 0.86]]) c.lineTo(Math.cos(a) * r * q, Math.sin(a) * r * q); c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(-r * 0.5, -r * 0.6, r * 0.7, r * 0.4); c.restore(); continue; }
      if (s.kind === 'spike') { const Y = gy - 27 * f; c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(X + 60 * f, Y); c.lineTo(X, Y); c.stroke(); c.strokeStyle = '#1a121c'; c.lineWidth = 5; c.beginPath(); c.moveTo(X + 26 * f, Y); c.lineTo(X - 8 * f, Y); c.stroke(); c.strokeStyle = '#e6d2a4'; c.lineWidth = 2.6; c.stroke(); continue; }
      const k = s.k || 0, arc = Math.sin(k * Math.PI) * (s.kind === 'arrow' ? 32 : 12) * z, Y = gy - 24 * f - arc + (s.d.big ? -18 * f * k : 0);
      if (s.kind === 'arrow') { const a = -Math.cos(k * Math.PI) * 0.6, d = s.side ? -1 : 1; if (s.fire) { c.globalCompositeOperation = 'lighter'; c.drawImage(dot('#ff7a20'), X - 11, Y - 11, 22, 22); c.globalCompositeOperation = 'source-over'; } c.save(); c.translate(X, Y); c.scale(d, 1); c.rotate(a); c.strokeStyle = '#1a121c'; c.lineWidth = 3; c.beginPath(); c.moveTo(-10 * f, 0); c.lineTo(6 * f, 0); c.stroke(); c.strokeStyle = s.fire ? '#ffb04a' : '#efe0bc'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = s.fire ? '#fff0b0' : '#dfe6f0'; c.beginPath(); c.moveTo(10 * f, 0); c.lineTo(4 * f, -2.6 * f); c.lineTo(4 * f, 2.6 * f); c.fill(); c.fillStyle = s.side ? '#f2f2ea' : '#c43a4a'; c.fillRect(-11 * f, -1.8 * f, 4 * f, 3.6 * f); c.restore(); if (s.fire && Math.random() < 0.4) this.spark(s.x, Y, 1, '#ff8a30', 20, 0.3, -60, 2.6); continue; }
      const col = s.kind === 'orb' ? '#63f2a2' : s.kind === 'holy' ? '#ffe28a' : s.kind === 'wail' ? '#7ff4ff' : '#c76eff', r = (s.kind === 'orb' ? 12 : 14) * f; c.globalCompositeOperation = 'lighter'; c.drawImage(dot(col), X - r, Y - r, r * 2, r * 2); c.globalAlpha = 0.5; const dx = s.side ? r * 0.7 : -r * 0.7; c.drawImage(dot(col), X + dx - r * 0.7, Y - r * 0.7, r * 1.4, r * 1.4); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; if (Math.random() < 0.4) this.spark(s.x, Y, 1, col, 18, 0.3, 0, 2.6);
    }
  }
  fx(dt, z) {
    const c = this.c; c.save();
    for (const r of this.rings) { r.t += dt; if (r.t < 0) continue; const k = r.t / 0.45; if (k >= 1) { r.gone = 1; continue; } const col = r.col || RING[r.kind] || '#ff963c', R = r.r * z * (0.35 + 0.75 * Math.sqrt(k)), X = this.x(r.x), Y = this.y(r.y); if (r.r > 40 && r.kind !== 'aura' && k < 0.6) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.9 * (1 - k / 0.6); c.drawImage(dot(col), X - R * 1.2, Y - R * 1.05, R * 2.4, R * 1.5); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } c.strokeStyle = rgba(col, 1 - k); c.lineWidth = 4 * (1 - k) + 1; c.beginPath(); c.ellipse(X, Y, R, R * 0.38, 0, 0, 7); c.stroke(); }
    this.rings = this.rings.filter((r) => !r.gone); c.globalCompositeOperation = 'lighter';
    for (const s of this.slashes) { s.t += dt; const k = s.t / 0.14; if (k >= 1) continue; const X = this.x(s.x), r = 15 * z * s.s; c.save(); c.translate(X, s.y); c.scale(s.d, 1); c.rotate(s.a); c.globalAlpha = 1 - k; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-r * (0.4 + k), 0); c.quadraticCurveTo(0, -r * 0.34, r * (0.5 + k), 0); c.quadraticCurveTo(0, -r * 0.1, -r * (0.4 + k), 0); c.fill(); c.restore(); } this.slashes = this.slashes.filter((s) => s.t < 0.14);
    for (const q of this.beams) { q.t += dt; const k = q.t / 0.4; if (k >= 1) continue; const a = this.x(q.x0), d = this.x(q.x1); c.strokeStyle = `rgba(230,255,170,${1 - k})`; c.lineWidth = 3 * (1 - k) + 1; c.beginPath(); c.moveTo(a, q.y0); c.quadraticCurveTo((a + d) / 2, Math.min(q.y0, q.y1) - 26, d, q.y1); c.stroke(); } this.beams = this.beams.filter((q) => q.t < 0.4);
    for (const p of this.parts) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt / z; p.y += p.vy * dt; const k = 1 - p.t / p.l; if (k <= 0) continue; const s = p.s * z * (p.smoke ? 1.6 - k * 0.6 : 2.3); if (p.smoke) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = k * 0.4; c.fillStyle = p.col; c.beginPath(); c.arc(this.x(p.x), p.y, s, 0, 7); c.fill(); c.globalCompositeOperation = 'lighter'; continue; } c.globalAlpha = Math.min(1, k * 1.6); c.drawImage(dot(p.col), this.x(p.x) - s, p.y - s, s * 2, s * 2); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; this.parts = this.parts.filter((p) => p.t < p.l); c.textAlign = 'center'; c.lineJoin = 'round';
    for (const t of this.texts) { t.t += dt; const k = t.t / t.l; if (k >= 1) continue; const s = t.size * (k < 0.15 ? 0.7 + k * 3.3 : 1.2 - Math.min(0.2, (k - 0.15))) * Math.min(1.2, z); c.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1; c.font = `900 ${s}px -apple-system,Roboto,Inter,Arial`; c.strokeStyle = 'rgba(10,4,16,.9)'; c.lineWidth = 3.4; const X = this.x(t.x), Y = t.y - k * 30; c.strokeText(t.s, X, Y); c.fillStyle = t.col; c.fillText(t.s, X, Y); }
    c.globalAlpha = 1; this.texts = this.texts.filter((t) => t.t < t.l); c.restore();
  }
}
