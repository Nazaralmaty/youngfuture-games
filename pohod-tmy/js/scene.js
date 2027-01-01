// Фоны земель: слои рисуются один раз в полоски и прокручиваются с разной скоростью.
const T = {
  village: { sky: ['#1d2440', '#5a4a63', '#c98a5a'], far: '#3a3650', mid: '#2a2638', g: ['#5e6b35', '#3b4522'], patch: '#6b5a36', tuft: '#7c8a44', orb: ['#ffe3b0', 0.74, 0.5] },
  outpost: { sky: ['#1b2138', '#4f4560', '#b86f4c'], far: '#35304a', mid: '#2b2230', g: ['#5f5a33', '#3c371f'], patch: '#6a4f30', tuft: '#7f7a42', orb: ['#ffd29a', 0.25, 0.55] },
  fields: { sky: ['#1a2b45', '#3f6078', '#d2b072'], far: '#33455a', mid: '#253344', g: ['#6d7434', '#454b20'], patch: '#8a7a3c', tuft: '#98a04c', orb: ['#fff0c0', 0.66, 0.42] },
  forest: { sky: ['#0b1a20', '#16373a', '#3f6a58'], far: '#17343a', mid: '#0e2226', g: ['#2f4a35', '#1a2c20'], patch: '#3b3a28', tuft: '#4f7a4c', orb: ['#c9ffe6', 0.3, 0.35] },
  city: { sky: ['#1b1c38', '#4a3f66', '#a8708a'], far: '#3b365a', mid: '#2a2744', g: ['#5b5868', '#3a3848'], patch: '#4a4658', tuft: '#77738a', orb: ['#ffdcec', 0.7, 0.4] },
  holy: { sky: ['#3b4a78', '#8f8fb0', '#ffe2a0'], far: '#8a86a6', mid: '#6b688c', g: ['#b3a878', '#7d7450'], patch: '#c7ba8a', tuft: '#d8cf9c', orb: ['#fffbe0', 0.5, 0.5] },
  throne: { sky: ['#12040c', '#4b0f1e', '#c0432c'], far: '#2c0b18', mid: '#1b0711', g: ['#4f2f33', '#2c181d'], patch: '#6b2e2a', tuft: '#7a4038', orb: ['#ff9a6a', 0.5, 0.42] },
};
const TILE = 900;
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function canvas(w, h, dpr) { const cv = document.createElement('canvas'); cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr); const c = cv.getContext('2d'); c.scale(dpr, dpr); return [cv, c]; }

function tree(c, x, y, h, col, r, pine) {
  c.fillStyle = col; c.fillRect(x - h * 0.03, y - h * 0.4, h * 0.06, h * 0.42);
  if (pine) for (let i = 0; i < 4; i++) { const w = h * (0.34 - i * 0.065), yy = y - h * (0.18 + i * 0.2); c.beginPath(); c.moveTo(x - w, yy); c.lineTo(x, yy - h * 0.34); c.lineTo(x + w, yy); c.fill(); }
  else for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x + (r() - 0.5) * h * 0.45, y - h * (0.5 + r() * 0.35), h * (0.15 + r() * 0.1), 0, 7); c.fill(); }
}
function house(c, x, y, s, col, lit) {
  c.fillStyle = col; c.fillRect(x, y - s * 0.6, s, s * 0.62);
  c.beginPath(); c.moveTo(x - s * 0.14, y - s * 0.55); c.lineTo(x + s * 0.5, y - s * 1.15); c.lineTo(x + s * 1.14, y - s * 0.55); c.fill();
  c.fillStyle = lit; c.fillRect(x + s * 0.2, y - s * 0.4, s * 0.16, s * 0.18); c.fillRect(x + s * 0.62, y - s * 0.4, s * 0.16, s * 0.18);
}
function tower(c, x, y, w, h, col, lit) {
  c.fillStyle = col; c.fillRect(x, y - h, w, h);
  for (let i = 0; i < 4; i++) c.fillRect(x - 3 + i * (w + 6) / 4, y - h - 7, (w + 6) / 7, 9);
  c.fillStyle = lit; c.fillRect(x + w * 0.4, y - h * 0.75, w * 0.18, h * 0.1); c.fillRect(x + w * 0.4, y - h * 0.45, w * 0.18, h * 0.1);
}
function temple(c, x, y, w, h, col) {
  c.fillStyle = col; c.beginPath(); c.moveTo(x - 8, y - h); c.lineTo(x + w / 2, y - h * 1.45); c.lineTo(x + w + 8, y - h); c.fill();
  c.fillRect(x - 6, y - h, w + 12, 7); const n = Math.round(w / 20); for (let i = 0; i <= n; i++) c.fillRect(x + i * (w - 9) / n, y - h, 9, h); c.fillRect(x - 8, y - 6, w + 16, 7);
}

function mid(c, name, t, y, r) {
  const lit = name === 'holy' ? '#fff3c0' : '#ffbe55', col = t.mid;
  for (let wrap = -1; wrap < 2; wrap++) {
    const q = rnd(name.length * 7 + 31); c.save(); c.translate(wrap * TILE, 0);
    if (name === 'village') { for (let i = 0; i < 6; i++) house(c, 30 + i * 150 + q() * 40, y, 42 + q() * 22, col, lit); for (let i = 0; i < 9; i++) tree(c, q() * TILE, y, 50 + q() * 34, col, q); }
    if (name === 'outpost') { c.fillStyle = col; for (let i = 0; i < 60; i++) { const h = 38 + q() * 8; c.fillRect(i * 15, y - h, 11, h); c.beginPath(); c.moveTo(i * 15, y - h); c.lineTo(i * 15 + 5.5, y - h - 9); c.lineTo(i * 15 + 11, y - h); c.fill(); } for (const x of [140, 470, 760]) tower(c, x, y, 42, 105, col, lit); }
    if (name === 'fields') { for (const x of [110, 560]) { tower(c, x, y, 26, 62, col, lit); c.save(); c.translate(x + 13, y - 62); c.rotate(0.5); c.fillStyle = col; for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.fillRect(0, -3, 46, 7); } c.restore(); } for (let i = 0; i < 10; i++) tree(c, q() * TILE, y, 34 + q() * 26, col, q); house(c, 340, y, 46, col, lit); house(c, 790, y, 40, col, lit); }
    if (name === 'forest') for (let i = 0; i < 34; i++) tree(c, i * 27 + q() * 20, y + 4, 90 + q() * 75, i % 3 ? col : '#143034', q, i % 2);
    if (name === 'city') { for (let i = 0; i < 14; i++) house(c, i * 66 + q() * 16, y - 26, 38 + q() * 30, '#37335a', lit); c.fillStyle = col; c.fillRect(0, y - 44, TILE, 46); for (let i = 0; i < 45; i++) c.fillRect(i * 20, y - 53, 11, 10); for (const x of [90, 380, 680]) tower(c, x, y, 50, 112, col, lit); }
    if (name === 'holy') { temple(c, 80, y, 150, 62, col); temple(c, 420, y, 110, 48, col); temple(c, 650, y, 180, 72, col); for (let i = 0; i < 7; i++) tree(c, q() * TILE, y, 62 + q() * 20, '#5d6b72', q, 1); }
    if (name === 'throne') { c.fillStyle = col; for (let i = 0; i < 8; i++) { const x = i * 112 + q() * 20, h = 110 + q() * 80; c.fillRect(x, y - h, 26, h); c.fillRect(x - 6, y - h, 38, 9); if (i % 3 === 1) { c.save(); c.translate(x + 60, y); c.rotate(-0.5); c.fillRect(0, -70, 22, 70); c.restore(); } } c.strokeStyle = 'rgba(255,90,40,.5)'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { c.beginPath(); let x = q() * TILE, yy = y; c.moveTo(x, yy); for (let k = 0; k < 4; k++) { x += (q() - 0.5) * 30; yy -= 12; c.lineTo(x, yy); } c.stroke(); } }
    c.restore();
  }
}

const made = {};
let size = '';
export function getScene(name, W, H, hz, dpr) {
  const sz = [W, H, hz, dpr].join();
  if (sz !== size) { for (const k in made) delete made[k]; size = sz; }
  if (made[name]) return made[name];
  const keys = Object.keys(made); if (keys.length > 1) delete made[keys[0]];
  const t = T[name], r = rnd(name.length * 991 + 17), d = Math.min(dpr, 2);
  const [sky, s] = canvas(W, hz + 10, d);
  const g = s.createLinearGradient(0, 0, 0, hz + 10); t.sky.forEach((c, i) => g.addColorStop(i / 2, c)); s.fillStyle = g; s.fillRect(0, 0, W, hz + 10);
  for (let i = 0; i < 60; i++) { s.fillStyle = `rgba(255,255,255,${r() * 0.5})`; s.fillRect(r() * W, r() * hz * 0.5, 1.3, 1.3); }
  const ox = t.orb[1] * W, oy = t.orb[2] * hz, og = s.createRadialGradient(ox, oy, 4, ox, oy, 110);
  og.addColorStop(0, t.orb[0]); og.addColorStop(0.2, t.orb[0] + '66'); og.addColorStop(1, t.orb[0] + '00'); s.fillStyle = og; s.fillRect(0, 0, W, hz + 10);
  s.fillStyle = t.orb[0]; s.beginPath(); s.arc(ox, oy, 19, 0, 7); s.fill();
  for (let i = 0; i < 7; i++) { s.fillStyle = 'rgba(20,12,30,.16)'; s.beginPath(); s.ellipse(r() * W, hz * (0.15 + r() * 0.5), 60 + r() * 110, 6 + r() * 11, 0, 0, 7); s.fill(); }

  const [far, f] = canvas(TILE, hz + 10, d); f.fillStyle = t.far; f.beginPath(); f.moveTo(0, hz + 10);
  for (let x = 0; x <= TILE; x += 10) { const a = x / TILE * Math.PI * 2; f.lineTo(x, hz - 46 - 20 * Math.sin(a * 3 + 1) - 13 * Math.sin(a * 7) - 8 * Math.sin(a * 13 + 2)); } f.lineTo(TILE, hz + 10); f.fill();
  const haze = f.createLinearGradient(0, hz - 70, 0, hz + 10); haze.addColorStop(0, 'rgba(0,0,0,0)'); haze.addColorStop(1, t.sky[2] + '88'); f.globalCompositeOperation = 'source-atop'; f.fillStyle = haze; f.fillRect(0, 0, TILE, hz + 10);

  const [md, m] = canvas(TILE, hz + 10, d); mid(m, name, t, hz + 6, r);

  const gh = H - hz, [gr, q] = canvas(TILE, gh, d);
  const gg = q.createLinearGradient(0, 0, 0, gh); gg.addColorStop(0, t.g[0]); gg.addColorStop(1, t.g[1]); q.fillStyle = gg; q.fillRect(0, 0, TILE, gh);
  for (let i = 0; i < 46; i++) { const x = r() * TILE, y = 8 + r() * gh, w = 24 + r() * 60; for (const k of [0, -TILE, TILE]) { q.fillStyle = i % 2 ? t.patch + '44' : 'rgba(0,0,0,.10)'; q.beginPath(); q.ellipse(x + k, y, w, w * 0.24, 0, 0, 7); q.fill(); } }
  for (let i = 0; i < 420; i++) { const x = r() * TILE, y = 5 + r() * gh, h = 2 + y / gh * 6; q.strokeStyle = i % 3 ? t.tuft + '77' : 'rgba(0,0,0,.25)'; q.lineWidth = 1.2; q.beginPath(); q.moveTo(x, y); q.lineTo(x - 2, y - h); q.moveTo(x, y); q.lineTo(x + 2.4, y - h * 0.9); q.stroke(); }
  if (name === 'city' || name === 'holy') { q.strokeStyle = 'rgba(0,0,0,.14)'; q.lineWidth = 1.2; for (let y = 10, k = 0; y < gh; y += 10 + k * 3, k++) { q.beginPath(); q.moveTo(0, y); q.lineTo(TILE, y); for (let x = (k % 2) * 25; x < TILE; x += 50) { q.moveTo(x, y); q.lineTo(x - 5, y + 10 + k * 3); } q.stroke(); } }
  const sh = q.createLinearGradient(0, 0, 0, 26); sh.addColorStop(0, 'rgba(0,0,0,.4)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = sh; q.fillRect(0, 0, TILE, 26);

  const [fg, e] = canvas(TILE, 54, d); e.fillStyle = '#0b0710';
  for (let i = 0; i < 190; i++) { const x = r() * TILE, h = 12 + r() * 30, b = (r() - 0.5) * 16; for (const k of [0, -TILE, TILE]) { e.beginPath(); e.moveTo(x + k - 3, 54); e.quadraticCurveTo(x + k, 54 - h * 0.6, x + k + b, 54 - h); e.quadraticCurveTo(x + k + 3, 54 - h * 0.5, x + k + 4, 54); e.fill(); } }
  return made[name] = { sky, far, mid: md, ground: gr, fore: fg, tile: TILE, hz, gh, t };
}
export function strip(c, img, off, y, h, W) {
  let x = -((off % TILE) + TILE) % TILE; for (; x < W; x += TILE) c.drawImage(img, x, y, TILE + 0.5, h);
}
