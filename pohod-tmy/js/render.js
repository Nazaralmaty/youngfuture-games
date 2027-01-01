// Отрисовка боя: камера, слои, бойцы, снаряды, частицы.
import { sprite, setResolution, lookScale } from './art.js';
import { getScene, strip } from './scene.js';
import { LANDS } from './data.js';

const AURA = { gold: '255,206,74', fire: '255,130,40', blood: '255,50,80', rain: '120,90,255', rise: '120,255,170', ward: '120,170,255', howl: '255,90,60', meteor: '255,120,40', smash: '255,80,40' };
export class Renderer {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d', { alpha: false }); this.reset(); this.inset = 0; this.top = 0; }
  reset() { this.cam = null; this.anchor = 0.55; this.parts = []; this.texts = []; this.rings = []; this.corpses = []; this.shake = 0; this.flash = 0; this.dark = 0; this.t = 0; this.scene = null; this.fade = 0; }
  resize(w, h) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5); this.W = w; this.H = h;
    this.cv.width = Math.round(w * this.dpr); this.cv.height = Math.round(h * this.dpr);
    this.layout();
  }
  layout() {
    const fh = Math.max(200, this.H - this.inset);
    this.z = Math.max(0.78, Math.min(1.7, Math.min(this.W / 322, fh / 300)));
    this.hz = Math.round(fh * (fh > 430 ? 0.46 : 0.42));
    this.rowTop = this.hz + 42 * this.z;
    this.rowPx = Math.min(47 * this.z, (fh - this.rowTop - 16) / 4);
    setResolution(Math.min(3, this.z * this.dpr));
  }
  setInset(px) { if (Math.abs(px - this.inset) > 1) { this.inset = px; if (this.W) this.layout(); } }
  x(w) { return (w - this.cam) * this.z + this.W * this.anchor; }
  y(r) { return this.rowTop + r * this.rowPx; }
  k(r) { return (1.02 + r * 0.05) * this.z; }
  spark(x, y, n, col, sp, life = 0.45, g = 260, size = 2.2) {
    if (this.parts.length > 260) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = sp * (0.3 + Math.random()); this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - sp * 0.5, l: life * (0.6 + Math.random() * 0.6), t: 0, col, g, s: size * (0.6 + Math.random() * 0.8) }); }
  }
  text(x, y, s, col, size = 13, life = 0.8) { if (this.texts.length > 34) this.texts.shift(); this.texts.push({ x: x + (Math.random() - 0.5) * 14, y, s, col, size, t: 0, l: life }); }
  events(b, list) {
    for (const e of list) {
      const wy = e.y === undefined ? 0 : e.y, x = e.x, z = this.z, body = e.big ? 62 : 24;
      if (e.t === 'hit') {
        this.spark(x, this.y(wy) - body * z, e.crit ? 9 : 4, e.side ? '#ff6a5a' : '#c9b8d8', 90, 0.35);
        if (e.side || e.dmg > 30) this.text(x, this.y(wy) - (body + 22) * z, e.dmg, e.crit ? '#ffce4a' : e.side ? '#fff' : '#ff8fa0', e.crit ? 20 : 13);
        if (e.crit) this.shake = Math.max(this.shake, 3);
      } else if (e.t === 'block') this.spark(x, this.y(wy) - body * z, 3, '#ffe9a8', 110, 0.22, 0, 1.6);
      else if (e.t === 'heal') this.text(x, this.y(wy) - 50 * z, '+', '#7dffa8', 16, 0.6);
      else if (e.t === 'die') {
        this.corpses.push({ m: e.m, t: 0 }); if (this.corpses.length > 70) this.corpses.shift();
        this.spark(x, this.y(wy) - 14 * z, 8, e.side ? '#b3262f' : '#8a7a98', 80, 0.5);
        if (e.gold) { this.text(x, this.y(wy) - 46 * z, '+' + e.gold, '#ffce4a', 14, 1); this.spark(x, this.y(wy) - 20 * z, 3, '#ffce4a', 130, 0.6, 420, 3); }
        if (e.big) { this.shake = 16; this.flash = 0.4; this.spark(x, this.y(wy) - 60 * z, 60, '#ffd98a', 260, 1.2); }
      } else if (e.t === 'boom') {
        const big = e.r > 60; this.rings.push({ x, y: wy, r: e.r, t: 0, kind: e.kind });
        const col = e.kind === 'holy' ? '#fff0b0' : e.kind === 'stomp' ? '#b9a888' : '#ff9440';
        this.spark(x, this.y(wy) - 8 * z, big ? 34 : 12, col, big ? 230 : 130, big ? 0.8 : 0.5, 300, big ? 4 : 2.6);
        this.shake = Math.max(this.shake, big ? 12 : e.kind === 'fire' ? 1 : 4); if (big) this.flash = 0.3;
      } else if (e.t === 'rise') { this.rings.push({ x, y: wy, r: 20, t: 0, kind: 'rise' }); this.spark(x, this.y(wy), 9, '#8dffb4', 90, 0.6, -120); }
      else if (e.t === 'skill') { this.flash = 0.16; for (const m of b.men) if (m.line === e.line && !m.dead) this.spark(m.x, this.y(m.y) - 10 * z, 5, `rgb(${AURA[e.id]})`, 90, 0.6, -90); }
      else if (e.t === 'streak') this.text(x, this.y(wy) - 84 * z, '+' + e.gold, '#9be870', 19, 1.3);
      else if (e.t === 'land') { this.fade = 1; }
    }
  }
  draw(b, dt) {
    const c = this.c, W = this.W, H = this.H, z = this.z;
    this.t += dt;
    const goal = b.front + (W > H ? 30 : 18);
    if (this.cam === null) this.cam = goal; else this.cam += (goal - this.cam) * Math.min(1, dt * 4);
    // чем длиннее строй, тем правее передний ряд, чтобы тыл не уходил за край
    const rows = b.lines.filter((l) => b.men.some((m) => m.line === l && !m.dead)).length, want = W > H ? 0.47 : 0.47 + 0.04 * rows;
    this.anchor += (want - this.anchor) * Math.min(1, dt * 2);
    const theme = LANDS[b.land].theme, sc = this.scene = getScene(theme, W, H, this.hz, this.dpr);
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.drawImage(sc.sky, 0, 0, W, this.hz + 10);
    c.save();
    if (this.shake > 0.3) { c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake); this.shake *= Math.pow(0.004, dt); }
    const off = this.cam * z;
    strip(c, sc.far, off * 0.12, 0, this.hz + 10, W); strip(c, sc.mid, off * 0.45, 0, this.hz + 10, W); strip(c, sc.ground, off, this.hz, sc.gh, W);
    // тьма ползёт следом за ордой
    const fx = this.x(b.front - 40), dg = c.createLinearGradient(fx - 190 * z, 0, fx + 50 * z, 0); dg.addColorStop(0, 'rgba(22,6,40,.62)'); dg.addColorStop(1, 'rgba(22,6,40,0)');
    c.fillStyle = dg; c.fillRect(0, this.hz, Math.max(0, fx + 50 * z), H - this.hz);

    for (const q of this.corpses) { if (!q.m.dead) { q.gone = 1; continue; } q.t += dt; const m = q.m, X = this.x(m.x); if (X < -90 || X > W + 90) { if (X < -400) q.gone = 1; continue; } c.globalAlpha = 0.86; sprite(c, m.id, 'die', Math.min(0.99, q.t / 0.45), X, this.y(m.y) + 2, m.face, this.k(m.y)); }
    c.globalAlpha = 1; this.corpses = this.corpses.filter((q) => !q.gone);

    for (const m of b.meteors) { const k = m.t / m.T; if (k < 0) continue; c.strokeStyle = m.side ? `rgba(255,240,170,${0.4 + 0.5 * k})` : `rgba(255,110,40,${0.3 + 0.4 * k})`; c.fillStyle = m.side ? `rgba(255,240,170,${0.12 + 0.2 * k})` : 'rgba(255,90,30,.16)'; c.lineWidth = 2; c.beginPath(); c.ellipse(this.x(m.x), this.y(m.y), 46 * z, 17 * z, 0, 0, 7); c.fill(); c.stroke(); if (m.side) { c.beginPath(); c.ellipse(this.x(m.x), this.y(m.y), 46 * z * (1 - k), 17 * z * (1 - k), 0, 0, 7); c.stroke(); } }

    const all = []; for (const m of b.men) if (!m.dead) all.push(m); for (const m of b.foes) if (!m.dead) all.push(m);
    all.sort((p, q) => p.y - q.y);
    for (const m of all) {
      const X = this.x(m.x); if (X < -110 || X > W + 110) continue;
      const Y = this.y(m.y), k = this.k(m.y), s = lookScale(m.id);
      const skill = !m.side && m.line.skill.active > 0 ? AURA[m.line.skill.id] : null;
      c.fillStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.ellipse(X, Y + 1, 13 * s * k, 4.4 * s * k, 0, 0, 7); c.fill();
      if (skill) { const pu = 0.5 + 0.2 * Math.sin(this.t * 9 + m.x); c.fillStyle = `rgba(${skill},${pu * 0.55})`; c.beginPath(); c.ellipse(X, Y + 1, 17 * s * k, 6.4 * s * k, 0, 0, 7); c.fill(); c.strokeStyle = `rgba(${skill},.9)`; c.lineWidth = 1.3; c.stroke(); }
      let p; if (m.anim === 'walk') p = (m.at * (m.big ? 1.2 : 2)) % 1; else if (m.anim === 'idle') p = (m.at * 0.7) % 1; else p = Math.min(0.99, m.at / (m.animT || 0.5));
      if (m.rise > 0) c.globalAlpha = 1 - m.rise;
      sprite(c, m.id, m.anim === 'die' ? 'idle' : m.anim, p, X, Y, m.face, k, m.flash > 0.05);
      c.globalAlpha = 1;
      if (b.rain > 0 && m.side) { c.fillStyle = 'rgba(120,90,255,.9)'; c.beginPath(); c.arc(X, Y - 52 * s * k, 2.4, 0, 7); c.fill(); }
      if (m.hp < m.max && m.id !== 'titan') { const w = (m.big ? 46 : 17) * k, h = m.big ? 4.5 : 3, yy = Y - 50 * s * k; c.fillStyle = 'rgba(8,4,14,.75)'; c.fillRect(X - w / 2 - 1, yy - 1, w + 2, h + 2); c.fillStyle = m.side ? '#ff5d6e' : '#9be870'; c.fillRect(X - w / 2, yy, w * Math.max(0, m.hp / m.max), h); }
    }
    this.shots(b, z);
    for (const m of b.meteors) { const k = m.t / m.T; if (k < 0 || (m.side && k < 0.8)) continue; const X = this.x(m.x), Y = this.y(m.y); if (m.side) { const a = (k - 0.8) / 0.2, g = c.createLinearGradient(X - 30 * z, 0, X + 30 * z, 0); g.addColorStop(0, 'rgba(255,240,170,0)'); g.addColorStop(0.5, `rgba(255,250,220,${a})`); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.fillRect(X - 30 * z, 0, 60 * z, Y); } else { const u = 1 - k, mx = X - u * 120, my = Y - u * 330; c.strokeStyle = 'rgba(255,150,60,.75)'; c.lineWidth = 7 * z; c.lineCap = 'round'; c.beginPath(); c.moveTo(mx - 22, my - 60); c.lineTo(mx, my); c.stroke(); c.fillStyle = '#ffe2a0'; c.beginPath(); c.arc(mx, my, 6 * z, 0, 7); c.fill(); } }
    this.fx(dt, z);
    if (b.rain > 0) { c.fillStyle = 'rgba(30,10,60,.22)'; c.fillRect(-20, 0, W + 40, H); c.strokeStyle = 'rgba(170,140,255,.5)'; c.lineWidth = 1.3; c.beginPath(); for (let i = 0; i < 46; i++) { const X = ((i * 97.3 + this.t * 140) % (W + 60)) - 20, Y = ((i * 61.7 + this.t * 820) % (H + 40)) - 30; c.moveTo(X, Y); c.lineTo(X - 5, Y + 17); } c.stroke(); }
    strip(c, sc.fore, off * 1.35, H - this.inset - 30, 54, W);
    c.restore();
    c.fillStyle = '#0b0710'; if (this.inset) c.fillRect(0, H - this.inset + 20, W, this.inset);
    const v = c.createLinearGradient(0, 0, 0, H * 0.24); v.addColorStop(0, 'rgba(6,3,14,.62)'); v.addColorStop(1, 'rgba(6,3,14,0)'); c.fillStyle = v; c.fillRect(0, 0, W, H * 0.24);
    if (this.flash > 0) { c.fillStyle = `rgba(255,240,220,${this.flash * 0.5})`; c.fillRect(0, 0, W, H); this.flash = Math.max(0, this.flash - dt * 1.6); }
    if (this.fade > 0) { c.fillStyle = `rgba(8,3,16,${Math.min(1, this.fade)})`; c.fillRect(0, 0, W, H); this.fade = Math.max(0, this.fade - dt * 1.1); }
  }
  shots(b, z) {
    const c = this.c;
    for (const s of b.shots) {
      if (s.kind === 'bomber') { sprite(c, 'goblin', 'walk', (this.t * 3.4) % 1, this.x(s.x), this.y(s.y), 1, this.k(s.y)); const X = this.x(s.x), Y = this.y(s.y) - 46 * z; c.fillStyle = '#18121c'; c.beginPath(); c.arc(X, Y, 9 * z, 0, 7); c.fill(); c.strokeStyle = '#000'; c.stroke(); this.spark(s.x + 4, Y - 9 * z, 1, '#ffd060', 60, 0.25, 0, 2); continue; }
      const k = s.k || 0, X = this.x(s.x), arc = Math.sin(k * Math.PI) * (s.kind === 'arrow' ? 34 : 12) * z;
      const Y = this.y(s.y) - 24 * z - arc + (s.d.big ? -22 * z * k : 0);
      if (s.kind === 'arrow') {
        const a = -Math.cos(k * Math.PI) * 0.6, d = s.side ? -1 : 1;
        c.save(); c.translate(X, Y); c.scale(d, 1); c.rotate(a); c.strokeStyle = s.fire ? '#ffb04a' : '#efe6cc'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-9 * z, 0); c.lineTo(5 * z, 0); c.stroke(); c.fillStyle = s.fire ? '#ff6a20' : '#cfd6e2'; c.beginPath(); c.arc(5 * z, 0, s.fire ? 3.6 : 1.9, 0, 7); c.fill(); c.restore();
        if (s.fire && Math.random() < 0.5) this.spark(s.x, Y, 1, '#ff8a30', 20, 0.3, -60, 2);
      } else {
        const col = s.kind === 'orb' ? '99,242,162' : '199,110,255', r = (s.kind === 'orb' ? 9 : 11) * z, g = c.createRadialGradient(X, Y, 0, X, Y, r);
        g.addColorStop(0, '#fff'); g.addColorStop(0.35, `rgba(${col},.95)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(X - r, Y - r, r * 2, r * 2);
        if (Math.random() < 0.5) this.spark(s.x, Y, 1, `rgb(${col})`, 18, 0.3, 0, 2);
      }
    }
  }
  fx(dt, z) {
    const c = this.c;
    for (const r of this.rings) { r.t += dt; const k = r.t / 0.45; if (k >= 1) { r.gone = 1; continue; } const col = r.kind === 'rise' ? '140,255,180' : r.kind === 'holy' ? '255,244,190' : r.kind === 'stomp' ? '230,215,190' : '255,150,60', R = r.r * z * (0.35 + 0.75 * Math.sqrt(k)); if (r.r > 40 && k < 0.5) { c.fillStyle = `rgba(${col},${0.4 * (1 - k * 2)})`; c.beginPath(); c.ellipse(this.x(r.x), this.y(r.y) - 6, R, R * 0.5, 0, 0, 7); c.fill(); } c.strokeStyle = `rgba(${col},${1 - k})`; c.lineWidth = 4 * (1 - k) + 1; c.beginPath(); c.ellipse(this.x(r.x), this.y(r.y), R, R * 0.38, 0, 0, 7); c.stroke(); }
    this.rings = this.rings.filter((r) => !r.gone);
    for (const p of this.parts) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt / z; p.y += p.vy * dt; const k = 1 - p.t / p.l; if (k <= 0) continue; c.globalAlpha = Math.min(1, k * 1.6); c.fillStyle = p.col; const s = p.s * z; c.fillRect(this.x(p.x) - s / 2, p.y - s / 2, s, s); }
    c.globalAlpha = 1; this.parts = this.parts.filter((p) => p.t < p.l);
    c.textAlign = 'center'; c.lineJoin = 'round';
    for (const t of this.texts) { t.t += dt; const k = t.t / t.l; if (k >= 1) continue; const s = t.size * (k < 0.15 ? 0.7 + k * 3.3 : 1.2 - Math.min(0.2, (k - 0.15))) * Math.min(1.2, z); c.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1; c.font = `900 ${s}px -apple-system,Roboto,Inter,Arial`; c.strokeStyle = 'rgba(10,4,16,.85)'; c.lineWidth = 3.2; const X = this.x(t.x), Y = t.y - k * 30; c.strokeText(t.s, X, Y); c.fillStyle = t.col; c.fillText(t.s, X, Y); }
    c.globalAlpha = 1; this.texts = this.texts.filter((t) => t.t < t.l);
  }
}
