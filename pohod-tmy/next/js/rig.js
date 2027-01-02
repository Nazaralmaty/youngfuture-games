// Каркас фигурок: краски, суставы, позы. Сами бойцы описаны в art.js.
export const TAU = Math.PI * 2, INK = '#0d0811';
const cl = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
const num = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const hex = (r, g, b) => '#' + ((1 << 24) + (cl(r) << 16) + (cl(g) << 8) + cl(b)).toString(16).slice(1);
export const mix = (a, b, t) => { const p = num(a), q = num(b); return hex(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t); };
export const lt = (a, t) => mix(a, '#fff3dc', t);      // свет тёплый
export const dk = (a, t) => mix(a, '#10061c', t);      // тень холодная, сиреневая
export const rgba = (a, k) => { const p = num(a); return `rgba(${p[0]},${p[1]},${p[2]},${k})`; };

// Деталь: контур строкой SVG (только абсолютные M L Q C Z), объём задаёт градиент свет-цвет-тень
export function S(c, d, col, o = {}) {
  const p = new Path2D(d), n = d.match(/-?\d*\.?\d+(?:e-?\d+)?/g); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < n.length; i += 2) { const x = +n[i], y = +n[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  paint(c, p, col, x0, y0, x1, y1, o);
}
export function E(c, x, y, rx, ry, col, o = {}) {
  const p = new Path2D(); p.ellipse(x, y, rx, ry || rx, o.r || 0, 0, TAU); paint(c, p, col, x - rx, y - (ry || rx), x + rx, y + (ry || rx), o);
}
function paint(c, p, col, x0, y0, x1, y1, o) {
  if (o.flat) c.fillStyle = col;
  else {
    const k = o.g === undefined ? 1 : o.g, g = c.createLinearGradient(x1 - (x1 - x0) * 0.25, y0, x0 + (x1 - x0) * 0.2, y1);
    g.addColorStop(0, lt(col, 0.34 * k)); g.addColorStop(0.38, col); g.addColorStop(1, dk(col, 0.46 * k)); c.fillStyle = g;
  }
  c.fill(p);
  if (o.lw !== 0) { c.strokeStyle = o.line || dk(col, 0.74); c.lineWidth = o.lw || 0.9; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(p); }
}
export function L(c, col, w, ...pts) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); }
// Свечение откладывается и ложится поверх готовой фигурки, чтобы контур его не темнил
let sink = null;
export const later = (fn) => { sink = []; fn(); const q = sink; sink = null; return q; };
export function glow(c, x, y, r, col, k = 1) {
  if (sink) { sink.push([c.getTransform(), (q) => glow(q, x, y, r, col, k)]); return; }
  c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, k)); g.addColorStop(0.4, rgba(col, k * 0.35)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
export const defer = (c, fn, under) => { if (sink) sink.push([c.getTransform(), fn, under]); else fn(c); };
// Конечность из двух костей: сустав находится сам, bend задаёт сторону сгиба
export function bones(c, x1, y1, x2, y2, a, b, bend, w1, w2, col, o = {}) {
  let dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 0.01; const m = (a + b) * 0.995;
  if (d > m) { x2 = x1 + dx * m / d; y2 = y1 + dy * m / d; dx = x2 - x1; dy = y2 - y1; d = m; }
  const q = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - q * q)) * bend, jx = x1 + dx * q / d - dy * h / d, jy = y1 + dy * q / d + dx * h / d;
  const low = o.low || col, line = dk(col, 0.78);
  L(c, line, w1 + 1.7, x1, y1, jx, jy); L(c, line, w2 + 1.7, jx, jy, x2, y2);
  L(c, dk(low, 0.2), w2, jx, jy, x2, y2); L(c, low, w2 * 0.62, jx + w2 * 0.14, jy - w2 * 0.1, x2 + w2 * 0.14, y2 - w2 * 0.1);
  L(c, dk(col, 0.2), w1, x1, y1, jx, jy); L(c, col, w1 * 0.62, x1 + w1 * 0.14, y1 - w1 * 0.12, jx + w1 * 0.14, jy - w1 * 0.12);
  if (o.pad) E(c, jx + 0.4, jy, w1 * 0.62, w1 * 0.62, o.pad);
  return [jx, jy, x2, y2];
}

const ease = (t) => t * t * (3 - 2 * t);
export function kf(p, ...k) { // ключи: время, значение, время, значение...
  if (p <= k[0]) return k[1];
  for (let i = 2; i < k.length; i += 2) if (p <= k[i]) return k[i - 1] + (k[i + 1] - k[i - 1]) * ease((p - k[i - 2]) / (k[i] - k[i - 2]));
  return k[k.length - 1];
}
// Поза. Ноги в координатах земли, руки относительно таза. Удар приходится на p около 0.45.
export function pose(kind, anim, p) {
  const s = Math.sin(p * TAU), k = Math.cos(p * TAU);
  const P = { anim, p, hx: 0, hy: -16.5, lean: 0.04, f1: [4, 0], f2: [-5, 0], h1: [6.5, -1.5], h2: [10, -7], wa: -0.72, tilt: 0, draw: 0, sway: 0, rot: 0, fly: 0, smear: 0, jaw: 0, cast: 0 };
  if (kind === 'thrust') { P.h1 = [5.5, -3]; P.wa = -1.12; }
  if (kind === 'bow') { P.h1 = [4, -3]; P.h2 = [10, -5]; }
  if (kind === 'cast') { P.h1 = [9, -6]; P.h2 = [-3, -3]; }
  if (kind === 'claw') { P.h1 = [9, -1]; P.h2 = [11, -4]; P.lean = 0.32; }
  if (kind === 'smash') { P.h1 = [7, 1]; P.h2 = [9, -1]; P.wa = -0.75; }
  if (anim === 'walk') {
    P.f1 = [k * 7.5 + 0.5, -Math.max(0, -s) * 4.6]; P.f2 = [-k * 7.5 - 0.5, -Math.max(0, s) * 4.6];
    P.hy += Math.abs(s) * -1.5 + 0.8; P.lean += 0.08; P.h1[0] += -k * 2.2; P.h1[1] += Math.abs(k) * 0.8; P.h2[0] += k * 1.6; P.sway = s * 1.8 + 2.2; P.wa += k * 0.08; P.tilt = s * 0.03;
  } else if (anim === 'idle') { P.hy += s * 0.35; P.h1[1] += s * 0.7; P.h2[1] += s * 0.6; P.sway = s * 0.8 + 0.6; P.tilt = s * 0.02; P.wa += s * 0.03; }
  else if (anim === 'attack' || anim === 'shoot') {
    P.jaw = kf(p, 0, 0, 0.3, 0.4, 0.45, 1, 0.8, 0.2, 1, 0); P.sway = kf(p, 0, 0, 0.35, -2, 0.5, 5, 1, 0);
    if (kind === 'swing' || kind === 'smash') {
      const big = kind === 'smash' ? 1.15 : 1;
      P.hx = kf(p, 0, 0, 0.3, -2.5, 0.46, 4.5, 0.72, 4, 1, 0); P.hy += kf(p, 0, 0, 0.3, -0.6, 0.48, 2.4 * big, 0.75, 2, 1, 0);
      P.lean = kf(p, 0, 0.04, 0.3, -0.26 * big, 0.46, 0.36 * big, 0.72, 0.3, 1, 0.04);
      P.h1 = [kf(p, 0, P.h1[0], 0.3, -7, 0.4, 7, 0.47, 14, 0.65, 11, 1, P.h1[0]), kf(p, 0, P.h1[1], 0.3, -20, 0.4, -21, 0.47, -8, 0.65, -1, 1, P.h1[1])];
      P.wa = kf(p, 0, P.wa, 0.3, -2.5, 0.4, -1.2, 0.47, 0.25, 0.65, 0.9, 1, P.wa);
      P.f1 = [kf(p, 0, 4, 0.3, 4, 0.46, 11, 0.75, 11, 1, 4), -kf(p, 0, 0, 0.36, 2.6, 0.46, 0)]; P.f2 = [kf(p, 0, -5, 0.3, -6.5, 1, -5), 0];
      P.h2 = kind === 'smash' ? [P.h1[0] + 3, P.h1[1] - 1] : [kf(p, 0, 9, 0.3, 10, 0.47, 4, 1, 9), -7]; P.smear = p > 0.36 && p < 0.6 ? 1 - Math.abs(p - 0.47) / 0.14 : 0;
    } else if (kind === 'thrust') {
      P.hx = kf(p, 0, 0, 0.3, -2.5, 0.46, 5.5, 0.7, 4, 1, 0); P.lean = kf(p, 0, 0.04, 0.3, -0.12, 0.46, 0.3, 0.7, 0.2, 1, 0.04); P.hy += kf(p, 0, 0, 0.46, 2, 0.7, 1.5, 1, 0);
      P.h1 = [kf(p, 0, 5.5, 0.3, -6, 0.46, 12, 0.66, 9, 1, 5.5), kf(p, 0, -3, 0.3, -7, 0.46, -10, 0.66, -8, 1, -3)]; P.wa = kf(p, 0, -1.12, 0.22, -0.1, 0.46, -0.16, 0.7, -0.14, 1, -1.12);
      P.f1 = [kf(p, 0, 4, 0.3, 4, 0.46, 12, 0.7, 12, 1, 4), 0]; P.f2 = [-6, 0]; P.h2 = [kf(p, 0, 9, 0.3, 11, 0.46, 6, 1, 9), -7]; P.stab = p > 0.38 && p < 0.58 ? 1 - Math.abs(p - 0.47) / 0.11 : 0;
    } else if (kind === 'bow') {
      P.draw = p < 0.42 ? ease(p / 0.42) : Math.max(0, 1 - (p - 0.42) / 0.05); P.h2 = [13, -11.5]; P.h1 = [12 - P.draw * 11, -11.5 - P.draw * 0.8]; P.lean = -0.1 * P.draw + 0.02; P.f1 = [6, 0]; P.f2 = [-6, 0]; P.hx = -P.draw * 1.4;
      P.h1[0] = kf(p, 0, 6, 0.06, 11, 0.42, 1, 0.5, -2, 1, 6); P.nock = p < 0.43;
    } else if (kind === 'cast') {
      P.cast = kf(p, 0, 0, 0.42, 1, 0.6, 0.5, 1, 0); P.h1 = [kf(p, 0, 9, 0.3, 5, 0.47, 14, 0.7, 13, 1, 9), kf(p, 0, -6, 0.3, -15, 0.47, -13, 0.7, -10, 1, -6)]; P.h2 = [kf(p, 0, -3, 0.3, 3, 0.47, 11, 1, -3), kf(p, 0, -3, 0.3, -13, 0.47, -14, 1, -3)];
      P.lean = kf(p, 0, 0.04, 0.3, -0.14, 0.47, 0.2, 1, 0.04); P.hx = kf(p, 0, 0, 0.3, -1.5, 0.47, 2.5, 1, 0); P.f1 = [6, 0];
    } else if (kind === 'claw') {
      P.hx = kf(p, 0, 0, 0.28, -4, 0.45, 7, 0.7, 5, 1, 0); P.hy += kf(p, 0, 0, 0.28, 3.4, 0.42, -1.5, 0.6, 1, 1, 0); P.lean = kf(p, 0, 0.32, 0.28, 0.1, 0.45, 0.62, 0.75, 0.5, 1, 0.32);
      P.h1 = [kf(p, 0, 9, 0.28, -4, 0.38, 8, 0.46, 14, 0.66, 9, 1, 9), kf(p, 0, -1, 0.28, -17, 0.38, -18, 0.46, -6, 0.66, 1, 1, -1)]; P.h2 = [kf(p, 0, 11, 0.3, 2, 0.55, 15, 1, 11), kf(p, 0, -4, 0.3, -15, 0.55, -5, 1, -4)];
      P.f1 = [kf(p, 0, 5, 0.3, 3, 0.45, 13, 0.75, 12, 1, 5), 0]; P.f2 = [-7, 0]; P.smear = p > 0.36 && p < 0.6 ? 1 - Math.abs(p - 0.47) / 0.14 : 0;
    }
  } else if (anim === 'die') {
    const q = Math.min(1, p * 1.12); P.rot = -1.52 * kf(q, 0, 0, 0.18, 0.1, 0.7, 1, 0.82, 0.94, 1, 1); P.fly = kf(q, 0, 0, 0.3, 5, 0.7, 0, 0.82, 1.5, 1, 0);
    P.h1 = [kf(q, 0, 8, 0.5, 2, 1, 7), kf(q, 0, -4, 0.5, -20, 1, -17)]; P.h2 = [kf(q, 0, 9, 0.5, 9, 1, -4), kf(q, 0, -7, 0.5, -16, 1, -20)]; P.wa = kf(q, 0, -1, 0.5, -2.2, 1, -1.9); P.f1 = [4 + q * 4, -q * 4]; P.f2 = [-4, -q * 0.5]; P.lean = -0.15 * q; P.tilt = -0.25 * q; P.jaw = 0.7; P.dead = q;
  }
  return P;
}
