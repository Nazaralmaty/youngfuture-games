// Фигурки бойцов: рисуются кодом по частям и складываются в кэш кадров.
const OUT = '#120c16', TAU = Math.PI * 2;
export const FRAMES = { walk: 8, idle: 4, attack: 8, shoot: 8, die: 6 };

const bone = '#dcd4ba', steel = '#aab4c4', dsteel = '#3a3f55';
// kind: облик; всё остальное — цвета и снаряжение
const LOOK = {
  goblin:    { s: 0.86, skin: '#7fae45', body: '#6b4526', leg: '#4b3320', head: 'goblin', wpn: 'cleaver', shield: ['#7a4f2a', '#3d2612'], limb: 5 },
  archer:    { s: 0.95, skin: bone, body: bone, leg: bone, ribs: 1, head: 'skull', hood: '#4a2f63', bow: '#6d3f22', limb: 3, cape: '#3a2450' },
  skeleton:  { s: 1.0, skin: bone, body: bone, leg: bone, ribs: 1, head: 'skull', helm: 'horned', wpn: 'sword', shield: ['#9b2233', '#4d0f1b'], limb: 3.4 },
  shaman:    { s: 0.98, skin: '#8c6aa0', body: '#47305c', leg: '#33223f', robe: '#47305c', head: 'mask', staff: '#63f2a2', limb: 4 },
  pit:       { s: 1.06, skin: '#b8453a', body: '#b8453a', leg: '#2a1b22', belt: '#d7a03c', head: 'brute', wpn: 'sickle', off: 'sickle', limb: 6 },
  knight:    { s: 1.12, skin: '#2f3346', body: '#373c54', leg: '#262a3b', plate: 1, head: 'visor', wpn: 'great', shield: ['#2b2f43', '#c22e4a'], cape: '#6b1428', limb: 6.4 },
  wolf:      { s: 1.2, skin: '#5a5468', body: '#5a5468', leg: '#433e50', fur: 1, head: 'wolf', claws: 1, limb: 7, hunch: 1 },
  mage:      { s: 1.05, skin: '#1b1230', body: '#34205e', leg: '#1b1230', robe: '#34205e', head: 'hood', hood: '#34205e', orb: '#c77bff', limb: 4.4 },
  demon:     { s: 2.15, skin: '#a8242b', body: '#a8242b', leg: '#571019', head: 'demon', wpn: 'axe', wings: '#3c0d18', limb: 8.5, belt: '#e0a03a', hunch: 0.2 },
  peasant:   { s: 0.94, skin: '#e9b78d', body: '#c9a36a', leg: '#6d5136', head: 'straw', wpn: 'fork', limb: 4.4 },
  militia:   { s: 0.98, skin: '#e9b78d', body: '#3f74b5', leg: '#5b4a3c', head: 'cap', wpn: 'spear', shield: ['#9c713f', '#5c3d1c'], limb: 4.6 },
  bowman:    { s: 0.97, skin: '#e9b78d', body: '#4e8a53', leg: '#5b4a3c', head: 'hooded', hood: '#3c6e42', bow: '#8b5a2c', limb: 4.2 },
  captain:   { s: 1.95, skin: '#e9b78d', body: '#2b55a0', leg: '#6f7a90', plate: 1, head: 'plume', wpn: 'halberd', shield: ['#dfe6f2', '#c9973a'], cape: '#8f1f34', belt: '#e0a93a', limb: 7.4 },
  treasurer: { s: 1.0, skin: '#f0c49b', body: '#d9a62e', leg: '#6b4a1a', robe: '#d9a62e', head: 'hooded', hood: '#b9801a', staff: '#ffe27a', limb: 4.6 },
  swordsman: { s: 1.04, skin: '#e9b78d', body: '#2f66b0', leg: '#7a8496', plate: 1, head: 'helm', wpn: 'sword', shield: ['#2f66b0', '#f0f4ff'], limb: 5.4 },
  madman:    { s: 1.12, skin: '#dba27a', body: '#dba27a', leg: '#6a4a33', belt: '#4b2f1b', head: 'mad', wpn: 'axe', off: 'axe', limb: 6.4 },
  guard:     { s: 1.14, skin: '#e9b78d', body: '#8f9bb0', leg: '#6f7a90', plate: 1, head: 'plume', wpn: 'halberd', shield: ['#dfe6f2', '#2f66b0'], limb: 6.4 },
  paladin:   { s: 1.16, skin: '#f2e7c4', body: '#f1ead2', leg: '#cdbf94', plate: 1, head: 'crown', wpn: 'hammer', shield: ['#fff6d8', '#e0a93a'], cape: '#f7f3e6', limb: 6.6, halo: 1 },
  titan:     { s: 3.4, skin: '#d8cfb6', body: '#e5dcc2', leg: '#b9ad8f', plate: 1, head: 'titan', wpn: 'maul', limb: 9, halo: 1, belt: '#e0a93a', cape: '#8c97ad' },
};
export const lookScale = (id) => LOOK[id].s;

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`;
}
function limb(c, x1, y1, x2, y2, w, col) {
  c.lineCap = 'round';
  c.strokeStyle = OUT; c.lineWidth = w + 2.2; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}
function shape(c, col, fn, lw = 1.3) {
  c.beginPath(); fn(c); c.fillStyle = col; c.fill();
  c.lineWidth = lw; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke();
}
const ell = (x, y, rx, ry, r = 0) => (c) => c.ellipse(x, y, rx, ry, r, 0, TAU);
const poly = (...p) => (c) => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
function glow(c, x, y, r, col) {
  c.save(); c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}

function weapon(c, kind, x, y, a) {
  c.save(); c.translate(x, y); c.rotate(a);
  const wood = '#7b5231';
  if (kind === 'sword' || kind === 'great') {
    const L = kind === 'great' ? 27 : 20, w = kind === 'great' ? 3 : 2.2, col = kind === 'great' ? '#8f95ad' : '#d7deea';
    shape(c, col, poly(3, -w, L - 4, -w * 0.8, L, 0, L - 4, w * 0.8, 3, w));
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(5, 0); c.lineTo(L - 5, 0); c.stroke();
    shape(c, kind === 'great' ? '#c22e4a' : '#c9973a', poly(1.5, -4.5, 3.8, -4.5, 3.8, 4.5, 1.5, 4.5), 1);
  } else if (kind === 'cleaver') {
    shape(c, '#b4a68f', poly(3, -2, 14, -5, 17, -1, 14, 2.5, 3, 2));
  } else if (kind === 'sickle') {
    shape(c, '#cfd3df', (q) => { q.moveTo(3, -2); q.quadraticCurveTo(17, -7, 19, 5); q.quadraticCurveTo(13, -1, 3, 2); q.closePath(); });
  } else if (kind === 'axe') {
    limb(c, -4, 0, 14, 0, 2, wood);
    shape(c, steel, (q) => { q.moveTo(9, -2); q.quadraticCurveTo(10, -9, 17, -9); q.quadraticCurveTo(20, 0, 16, 7); q.quadraticCurveTo(11, 5, 9, 2); q.closePath(); });
  } else if (kind === 'fork') {
    limb(c, -12, 0, 15, 0, 1.6, wood);
    c.strokeStyle = OUT; c.lineWidth = 2.6; for (let k = 0; k < 2; k++) { c.beginPath(); for (const d of [-4, 0, 4]) { c.moveTo(15, d); c.lineTo(23, d); } c.moveTo(15, -4); c.lineTo(15, 4); c.stroke(); c.strokeStyle = '#b9bfca'; c.lineWidth = 1.3; }
  } else if (kind === 'spear') {
    limb(c, -14, 0, 20, 0, 1.7, wood); shape(c, '#d7deea', poly(19, -2.8, 28, 0, 19, 2.8), 1);
  } else if (kind === 'halberd') {
    limb(c, -14, 0, 20, 0, 1.9, wood); shape(c, '#e2e8f3', poly(20, -2, 30, 0, 20, 2), 1);
    shape(c, '#e2e8f3', (q) => { q.moveTo(13, 1); q.quadraticCurveTo(12, 9, 20, 9); q.lineTo(19, 1); q.closePath(); }, 1);
  } else if (kind === 'hammer' || kind === 'maul') {
    limb(c, -6, 0, 16, 0, 2.2, '#8b6a35');
    shape(c, kind === 'maul' ? '#cfd6e6' : '#f4d98a', poly(12, -7, 21, -7, 21, 7, 12, 7));
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(13.5, -5.5, 2, 11);
  }
  c.restore();
}

function head(c, L, hx, hy, R, t) {
  const sk = L.skin;
  const eye = (x, y, col, r = 1.3) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const hair = (col) => shape(c, col, (q) => { q.arc(hx - 0.6, hy - 1, R + 0.6, Math.PI * 0.95, Math.PI * 1.95); q.closePath(); });
  switch (L.head) {
    case 'goblin':
      shape(c, shade(sk, -0.15), poly(hx - 3, hy - 3, hx - 17, hy - 8, hx - 4, hy + 3));
      shape(c, sk, ell(hx, hy, R, R * 0.92));
      shape(c, sk, poly(hx + R - 3, hy - 2, hx + R + 6, hy + 2, hx + R - 3, hy + 3.5), 1);
      shape(c, '#6b4526', (q) => { q.arc(hx - 0.5, hy - 2.5, R * 0.95, Math.PI, 0); q.closePath(); });
      eye(hx + 3.5, hy - 0.5, '#ffe55c', 1.9); eye(hx + 4.2, hy - 0.5, '#1a0d0d', 0.9);
      c.fillStyle = '#f5f0da'; c.beginPath(); c.moveTo(hx + 2, hy + 5); c.lineTo(hx + 4, hy + 5); c.lineTo(hx + 3, hy + 2); c.fill();
      break;
    case 'skull':
      if (L.hood) shape(c, L.hood, (q) => { q.moveTo(hx - R - 2, hy + R); q.quadraticCurveTo(hx - R - 4, hy - R - 4, hx + 1, hy - R - 3); q.quadraticCurveTo(hx + R + 3, hy - R, hx + R * 0.6, hy - 2); q.lineTo(hx, hy + R); q.closePath(); });
      shape(c, bone, (q) => { q.ellipse(hx + 1, hy - 1, R * 0.86, R * 0.84, 0, Math.PI * 0.8, Math.PI * 2.1); q.lineTo(hx + 6, hy + 6.5); q.lineTo(hx - 1, hy + 6.5); q.closePath(); });
      c.fillStyle = '#1b0f18'; c.beginPath(); c.ellipse(hx + 4, hy - 0.6, 2.4, 2.7, 0, 0, TAU); c.fill();
      eye(hx + 4.3, hy - 0.4, L.hood ? '#ff9b3d' : '#ff4040', 1.1);
      c.strokeStyle = '#1b0f18'; c.lineWidth = 0.8; c.beginPath(); for (const d of [0.5, 2.5, 4.5]) { c.moveTo(hx + d, hy + 4); c.lineTo(hx + d, hy + 6.2); } c.stroke();
      if (L.helm) {
        shape(c, '#6a6f84', (q) => { q.arc(hx, hy - 2.5, R * 0.98, Math.PI, 0); q.closePath(); });
        shape(c, '#efe6c6', (q) => { q.moveTo(hx - 3, hy - 9); q.quadraticCurveTo(hx - 12, hy - 11, hx - 11, hy - 20); q.quadraticCurveTo(hx - 6, hy - 14, hx + 1, hy - 11); q.closePath(); }, 1);
      }
      break;
    case 'mask':
      for (const [dx, col] of [[-6, '#35c48a'], [-1, '#ff7f50'], [4, '#35c48a']]) shape(c, col, (q) => { q.moveTo(hx + dx - 2, hy - 6); q.quadraticCurveTo(hx + dx - 7, hy - 16, hx + dx - 3, hy - 21); q.quadraticCurveTo(hx + dx + 3, hy - 14, hx + dx + 2, hy - 6); q.closePath(); }, 1);
      shape(c, sk, ell(hx, hy, R, R));
      shape(c, '#e8dcc0', poly(hx - 2, hy - 7, hx + 8, hy - 6, hx + 9, hy + 2, hx + 4, hy + 9, hx - 1, hy + 5));
      eye(hx + 4.5, hy - 1.5, '#63f2a2', 1.9);
      c.strokeStyle = '#c2432f'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(hx + 1, hy + 2.5); c.lineTo(hx + 7.5, hy + 2.5); c.stroke();
      break;
    case 'brute':
      shape(c, sk, ell(hx, hy, R * 0.92, R * 0.95));
      shape(c, '#2a1b22', poly(hx - 3, hy, hx + 8.5, hy, hx + 7, hy + 7.5, hx - 1, hy + 8));
      c.fillStyle = '#e8dcc0'; for (const d of [1, 3.6, 6.2]) { c.beginPath(); c.moveTo(hx + d - 1, hy + 1); c.lineTo(hx + d + 1, hy + 1); c.lineTo(hx + d, hy + 5); c.fill(); }
      for (const d of [-5, -1, 3]) shape(c, '#2a1b22', poly(hx + d - 2, hy - 6.5, hx + d, hy - 15, hx + d + 2, hy - 7), 0.9);
      eye(hx + 4, hy - 2.6, '#ffd23d', 1.5);
      break;
    case 'visor':
      shape(c, '#4a5070', (q) => { q.moveTo(hx - R, hy + 7); q.lineTo(hx - R, hy - 3); q.quadraticCurveTo(hx - R + 1, hy - R - 2, hx, hy - R - 2); q.quadraticCurveTo(hx + R + 1, hy - R, hx + R + 1, hy - 1); q.lineTo(hx + R - 2, hy + 8); q.closePath(); });
      c.fillStyle = '#0a0710'; c.fillRect(hx - 1, hy - 3, 10, 3.4);
      c.fillStyle = '#ff3350'; c.fillRect(hx + 2.5, hy - 2.4, 5.5, 2); glow(c, hx + 5, hy - 1.5, 7, 'rgba(255,40,70,.55)');
      shape(c, '#2b2f43', poly(hx - 3, hy - 9, hx - 8, hy - 19, hx + 1, hy - 11), 1);
      shape(c, '#2b2f43', poly(hx + 2, hy - 10, hx + 6, hy - 19, hx + 6, hy - 9), 1);
      break;
    case 'wolf':
      shape(c, shade(sk, -0.2), poly(hx - 5, hy - 5, hx - 6, hy - 17, hx + 1, hy - 8));
      shape(c, sk, ell(hx, hy, R, R * 0.9));
      shape(c, sk, poly(hx + 3, hy - 4, hx + 17, hy + 1, hx + 15, hy + 5, hx + 3, hy + 6));
      shape(c, sk, poly(hx - 1, hy - 7, hx + 1, hy - 18, hx + 5, hy - 6));
      c.fillStyle = '#fff'; for (const d of [7, 10, 13]) { c.beginPath(); c.moveTo(hx + d - 1, hy + 4); c.lineTo(hx + d + 1, hy + 4); c.lineTo(hx + d, hy + 7.5); c.fill(); }
      c.fillStyle = '#120c16'; c.beginPath(); c.arc(hx + 16, hy + 1.4, 1.7, 0, TAU); c.fill();
      eye(hx + 4, hy - 2.5, '#ffcf3d', 1.7); glow(c, hx + 4, hy - 2.5, 5, 'rgba(255,190,40,.5)');
      break;
    case 'hood':
      shape(c, L.hood, (q) => { q.moveTo(hx - R - 3, hy + R + 2); q.quadraticCurveTo(hx - R - 6, hy - R - 2, hx - 4, hy - R - 8); q.quadraticCurveTo(hx + R + 5, hy - R - 3, hx + R + 1, hy + 2); q.lineTo(hx + 3, hy + R + 2); q.closePath(); });
      c.fillStyle = '#08040f'; c.beginPath(); c.ellipse(hx + 3.5, hy, 5, 7, 0, 0, TAU); c.fill();
      eye(hx + 3, hy - 1, '#e0a5ff', 1.4); eye(hx + 7, hy - 1, '#e0a5ff', 1.2); glow(c, hx + 5, hy - 1, 8, 'rgba(199,90,255,.6)');
      break;
    case 'demon': {
      const horn = (x, w) => shape(c, '#e8d3a8', (q) => { q.moveTo(x - 2.6, hy - 5); q.quadraticCurveTo(x - 7 * w, hy - 12, x - 3 * w, hy - 23); q.quadraticCurveTo(x - 1 * w, hy - 13, x + 2.6, hy - 7); q.closePath(); }, 1);
      horn(hx - 3.5, 1.1);
      shape(c, sk, (q) => { q.moveTo(hx - R + 1, hy + 4); q.quadraticCurveTo(hx - R - 1, hy - R, hx, hy - R); q.quadraticCurveTo(hx + R + 1, hy - R + 1, hx + R, hy); q.lineTo(hx + R + 1, hy + 4); q.lineTo(hx + 4, hy + 10); q.quadraticCurveTo(hx - 4, hy + 10, hx - R + 1, hy + 4); q.closePath(); });
      horn(hx + 3.5, 0.9);
      c.strokeStyle = '#3c0d18'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(hx, hy - 4.6); c.lineTo(hx + 5, hy - 2.8); c.lineTo(hx + 8.5, hy - 4.2); c.stroke();
      eye(hx + 3, hy - 1.5, '#ffe169', 1.7); eye(hx + 7, hy - 1.5, '#ffe169', 1.3); glow(c, hx + 5, hy - 1, 8, 'rgba(255,190,40,.6)');
      c.fillStyle = '#1b0509'; c.fillRect(hx + 1, hy + 3, 7, 2.6); c.fillStyle = '#fff'; for (const d of [1.5, 4, 6.5]) c.fillRect(hx + d, hy + 3, 1, 1.6);
      break;
    }
    case 'straw':
      shape(c, sk, ell(hx, hy, R * 0.9, R * 0.92)); eye(hx + 4, hy - 0.5, '#22160f'); eye(hx + 7, hy - 0.5, '#22160f', 1);
      c.strokeStyle = '#7a3e28'; c.lineWidth = 1; c.beginPath(); c.arc(hx + 5, hy + 5.5, 1.8, Math.PI, 0); c.stroke();
      shape(c, '#e3bf5e', ell(hx, hy - 5, R + 6, 3)); shape(c, '#edd07a', (q) => { q.arc(hx - 0.5, hy - 5.5, 6.5, Math.PI, 0); q.closePath(); });
      break;
    case 'cap':
      shape(c, sk, ell(hx, hy, R * 0.9, R * 0.92)); eye(hx + 4, hy, '#22160f'); eye(hx + 7, hy, '#22160f', 1);
      shape(c, '#8a929f', (q) => { q.arc(hx, hy - 2, R, Math.PI, 0); q.lineTo(hx + R + 3, hy - 1); q.lineTo(hx - R - 2, hy - 1); q.closePath(); });
      break;
    case 'hooded':
      shape(c, sk, ell(hx, hy, R * 0.9, R * 0.92)); eye(hx + 4, hy, '#22160f'); eye(hx + 7, hy, '#22160f', 1);
      shape(c, L.hood, (q) => { q.moveTo(hx - R - 1, hy + R); q.quadraticCurveTo(hx - R - 4, hy - R - 3, hx, hy - R - 2); q.quadraticCurveTo(hx + R, hy - R, hx + R, hy - 3); q.quadraticCurveTo(hx + 2, hy - 5, hx, hy + R); q.closePath(); });
      break;
    case 'helm':
      shape(c, sk, ell(hx, hy, R * 0.9, R * 0.92)); eye(hx + 4, hy, '#22160f'); eye(hx + 7, hy, '#22160f', 1);
      shape(c, '#c3ccda', (q) => { q.moveTo(hx - R, hy + 6); q.lineTo(hx - R, hy - 2); q.arc(hx, hy - 2, R, Math.PI, 0); q.lineTo(hx + R, hy - 2); q.lineTo(hx + 1, hy - 2); q.lineTo(hx - 1, hy + 6); q.closePath(); });
      shape(c, '#c3ccda', poly(hx + 5, hy - 3, hx + 7, hy - 3, hx + 7.5, hy + 4, hx + 5.5, hy + 4), 0.9);
      break;
    case 'mad':
      for (let k = -4; k <= 3; k++) shape(c, '#d4602a', poly(hx + k * 2.2 - 2.5, hy - 4, hx + k * 3.2 - 1, hy - 15 - (k % 2) * 3, hx + k * 2.2 + 2.5, hy - 5), 0.9);
      shape(c, sk, ell(hx, hy, R * 0.92, R * 0.95));
      c.fillStyle = '#c52c2c'; c.fillRect(hx, hy - 3.4, 9, 2.6);
      eye(hx + 3.5, hy - 2, '#fff', 2); eye(hx + 7.2, hy - 2, '#fff', 1.7); eye(hx + 4, hy - 2, '#111', 0.8); eye(hx + 7.5, hy - 2, '#111', 0.7);
      shape(c, '#d4602a', poly(hx - 2, hy + 3, hx + 8, hy + 3, hx + 4, hy + 13), 1); c.fillStyle = '#3a0d0d'; c.fillRect(hx + 2, hy + 3.4, 5, 2);
      break;
    case 'plume':
      shape(c, '#2f66d0', (q) => { q.moveTo(hx, hy - 9); q.quadraticCurveTo(hx - 6, hy - 22, hx - 17, hy - 13); q.quadraticCurveTo(hx - 9, hy - 11, hx - 6, hy - 5); q.closePath(); });
      shape(c, '#b9c4d6', (q) => { q.moveTo(hx - R, hy + 8); q.lineTo(hx - R, hy - 2); q.arc(hx, hy - 2, R, Math.PI, 0); q.lineTo(hx + R + 1, hy + 2); q.lineTo(hx + R - 2, hy + 8); q.closePath(); });
      c.fillStyle = '#1b2233'; c.fillRect(hx, hy - 2, 9, 2.4); c.fillRect(hx + 4, hy, 1.6, 6);
      break;
    case 'crown': case 'titan':
      shape(c, L.head === 'titan' ? '#efe6cc' : '#fff4d2', (q) => { q.moveTo(hx - R, hy + 8); q.lineTo(hx - R, hy - 2); q.arc(hx, hy - 2, R, Math.PI, 0); q.lineTo(hx + R + 1, hy + 2); q.lineTo(hx + R - 2, hy + 8); q.closePath(); });
      shape(c, '#e0a93a', poly(hx - R, hy - 4, hx - R - 1, hy - 13, hx - 4, hy - 8, hx, hy - 16, hx + 4, hy - 8, hx + R + 1, hy - 13, hx + R, hy - 4), 1);
      c.fillStyle = L.head === 'titan' ? '#fff' : '#3c2d10'; c.fillRect(hx, hy - 1.5, 8.5, 2.3);
      if (L.head === 'titan') glow(c, hx + 5, hy, 11, 'rgba(160,220,255,.95)');
      break;
  }
}

// Поза из анимации и фазы p (0..1)
function poseOf(anim, p) {
  const s = Math.sin(p * TAU), o = { l1: 0, l2: 0, u1: 0, u2: 0, bob: 0, lean: 0, arm: 0.75, wa: -0.9, back: 0.9, draw: 0, rot: 0 };
  if (anim === 'walk') { o.l1 = s * 7; o.l2 = -s * 7; o.u1 = Math.max(0, Math.cos(p * TAU)) * 4; o.u2 = Math.max(0, -Math.cos(p * TAU)) * 4; o.bob = Math.abs(Math.cos(p * TAU)) * 1.6; o.lean = 0.09; o.arm += s * 0.25; o.back -= s * 0.3; }
  else if (anim === 'idle') { o.bob = s * 0.6; o.arm += s * 0.06; o.l1 = 4; o.l2 = -4; }
  else if (anim === 'attack') {
    o.l1 = 6; o.l2 = -5;
    if (p < 0.42) { const k = p / 0.42; o.arm = 0.75 - 3.0 * k; o.wa = -0.9 - 1.3 * k; o.lean = -0.16 * k; }
    else if (p < 0.6) { const k = (p - 0.42) / 0.18; o.arm = -2.25 + 2.6 * k; o.wa = -2.2 + 2.7 * k; o.lean = -0.16 + 0.44 * k; o.l1 = 6 + 4 * k; }
    else { const k = (p - 0.6) / 0.4; o.arm = 0.35 + 0.4 * k; o.wa = 0.5 - 1.4 * k; o.lean = 0.28 * (1 - k); o.l1 = 10 - 6 * k; }
  } else if (anim === 'shoot') { o.l1 = 5; o.l2 = -5; o.arm = -0.1; o.draw = p < 0.45 ? p / 0.45 : Math.max(0, 1 - (p - 0.45) / 0.08); o.lean = -0.08 * o.draw; }
  else if (anim === 'die') { const k = Math.min(1, p * 1.25); o.rot = -1.5 * k * k; o.arm = -1.4 * k; o.wa = -1.5; o.l1 = 5 * k; o.bob = -3 * Math.sin(k * Math.PI); }
  return o;
}

export function drawFigure(c, id, anim, p) {
  const L = LOOK[id], o = poseOf(anim, p), big = L.s > 2;
  c.save(); c.scale(L.s, L.s);
  if (o.rot) { c.translate(0, -3 * Math.min(1, -o.rot)); c.rotate(o.rot); }
  const hip = -13 - o.bob, chest = -27 - o.bob, lw = L.limb;
  const leg = (x, lift, col, sx) => { const fx = sx + x, fy = -1.5 - lift; limb(c, sx * 0.7, hip, fx, fy, lw, col); shape(c, L.ribs ? bone : shade(L.leg.startsWith('#') ? L.leg : '#333333', -0.35), ell(fx + 2, fy, lw * 0.75 + 1, 2.1), 1); };
  if (L.halo) glow(c, 0, -26, big ? 30 : 24, big ? 'rgba(180,215,255,.35)' : 'rgba(255,225,140,.28)');
  c.save(); c.translate(0, hip); c.rotate(o.lean + (L.hunch ? 0.22 * L.hunch : 0)); c.translate(0, -hip);
  if (L.wings) for (const k of [1, 0.75]) shape(c, L.wings, (q) => { const f = Math.sin(p * TAU) * 2; q.moveTo(-3, chest + 3); q.quadraticCurveTo(-18 * k, chest - 22 - f, -33 * k, chest - 16 - f); q.lineTo(-27 * k, chest - 3); q.lineTo(-29 * k, chest + 8); q.lineTo(-19 * k, chest + 5); q.lineTo(-16 * k, chest + 14); q.closePath(); });
  if (L.cape) shape(c, L.cape, (q) => { const f = Math.sin(p * TAU) * 2.5; q.moveTo(-1, chest - 1); q.quadraticCurveTo(-13, -18, -13 - f, -4); q.lineTo(-3, -5); q.lineTo(3, chest); q.closePath(); });
  c.restore();
  if (!L.robe) { leg(o.l2, o.u2, shade(L.leg, -0.25), -3); leg(o.l1, o.u1, L.leg, 3); }
  c.save(); c.translate(0, hip); c.rotate(o.lean + (L.hunch ? 0.22 * L.hunch : 0)); c.translate(0, -hip);
  // дальняя рука
  const bx = 4 + Math.cos(o.back) * 9, by = chest + 4 + Math.sin(o.back) * 9;
  if (L.off) { const a = anim === 'attack' ? o.arm * 0.7 + 0.5 : o.back; const hx = 2 + Math.cos(a) * 11, hy = chest + 4 + Math.sin(a) * 11; limb(c, 2, chest + 4, hx, hy, lw * 0.8, shade(L.skin, -0.25)); weapon(c, L.off, hx, hy, o.wa + 0.3); }
  else if (!L.bow) limb(c, 2, chest + 4, bx, by, lw * 0.8, shade(L.skin, -0.25));
  // тело
  const wide = 6 + lw * 0.45;
  if (L.ribs) {
    limb(c, 0, hip, 0, chest + 2, 2.6, bone);
    shape(c, '#4a2f3a', (q) => q.ellipse(0.5, chest + 6, 6.2, 7, 0, 0, TAU));
    c.strokeStyle = bone; c.lineWidth = 1.7; for (const d of [1.5, 5, 8.5]) { c.beginPath(); c.ellipse(0.5, chest + d + 1, 5.6, 2, 0, 0.1, Math.PI - 0.1); c.stroke(); }
    shape(c, '#5a3a52', poly(-5, hip - 3, 5.5, hip - 3, 4, hip + 5, -4, hip + 5), 1);
  } else if (L.robe) {
    const f = anim === 'walk' ? Math.sin(p * TAU) * 2.5 : 0;
    shape(c, L.robe, (q) => { q.moveTo(-5, chest); q.lineTo(6, chest); q.quadraticCurveTo(8, -12, 11 + f, -0.5); q.lineTo(-10 + f, -0.5); q.quadraticCurveTo(-8, -12, -5, chest); q.closePath(); });
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.moveTo(-5, chest); c.lineTo(-1, chest); c.lineTo(-3 + f, -1); c.lineTo(-9 + f, -1); c.fill();
    c.strokeStyle = L.orb ? '#c77bff' : '#d7a03c'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(2, chest + 1); c.lineTo(4 + f, -1.5); c.moveTo(-5.5, hip - 1); c.lineTo(7, hip - 1); c.stroke();
  } else {
    shape(c, L.body, (q) => { q.moveTo(-wide, chest + 2); q.quadraticCurveTo(0, chest - 4, wide + 0.5, chest + 2); q.lineTo(wide * 0.72, hip + 3); q.lineTo(-wide * 0.72, hip + 3); q.closePath(); });
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.moveTo(-wide, chest + 2); c.lineTo(-wide * 0.35, chest); c.lineTo(-wide * 0.2, hip + 3); c.lineTo(-wide * 0.72, hip + 3); c.fill();
    if (L.plate) { c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(3, chest + 5, 2.4, 4.5, 0.2, 0, TAU); c.fill(); shape(c, shade(L.body, 0.12), ell(-wide * 0.5, chest + 3, 4.2, 3.6), 1); }
    if (L.fur) { c.strokeStyle = '#8d86a0'; c.lineWidth = 1.5; c.beginPath(); for (const d of [0, 4, 8]) { c.moveTo(0, chest + d + 2); c.lineTo(3, chest + d + 5); c.lineTo(6, chest + d + 2); } c.stroke(); }
    shape(c, L.belt || shade(L.leg, -0.2), poly(-wide * 0.78, hip - 1, wide * 0.8, hip - 1, wide * 0.8, hip + 3.5, -wide * 0.78, hip + 3.5), 1);
  }
  // голова
  const R = big ? 7.5 : 8.6;
  head(c, L, L.hunch ? 6 : 1.5, chest - R + (L.hunch ? 3 : 0.5), R, p);
  // ближняя рука и оружие
  const sx = 3, sy = chest + 4;
  if (L.bow) {
    const ax = sx + 12, ay = sy - 1;
    limb(c, sx - 1, sy, ax, ay, lw * 0.9, L.skin);
    c.save(); c.translate(ax + 1, ay); if (anim !== 'shoot') c.rotate(0.5);
    for (const [col, w] of [[OUT, 3.6], [L.bow, 1.9]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(-7, 0, 13, -1.05, 1.05); c.stroke(); }
    c.strokeStyle = '#eee'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-0.6, -11.2); c.lineTo(-1 - o.draw * 9, 0); c.lineTo(-0.6, 11.2); c.stroke();
    if (o.draw > 0.1) { limb(c, -1 - o.draw * 9, 0, 8 - o.draw * 2, 0, 0.9, '#e9dfc4'); }
    c.restore();
    limb(c, sx - 2, sy, anim === 'shoot' ? ax - o.draw * 9 - 1 : sx + 6, anim === 'shoot' ? ay : sy + 8, lw * 0.9, shade(L.skin, -0.1));
  } else if (L.staff) {
    const lift = anim === 'shoot' ? o.draw * 6 : 0;
    limb(c, sx, sy, sx + 10, sy + 3 - lift, lw, L.skin);
    limb(c, sx + 9, sy + 23 - lift, sx + 11, sy - 17 - lift, 2, '#6b4a2c');
    shape(c, L.staff, ell(sx + 11, sy - 20 - lift, 4, 4)); glow(c, sx + 11, sy - 20 - lift, 10 + o.draw * 9, 'rgba(99,242,162,.7)');
  } else if (L.orb) {
    const k = anim === 'shoot' ? o.draw : 0;
    limb(c, sx, sy, sx + 11, sy - 2 - k * 9, lw, L.skin); glow(c, sx + 14, sy - 6 - k * 9, 11 + k * 10, 'rgba(199,90,255,.85)');
    c.fillStyle = '#f3d9ff'; c.beginPath(); c.arc(sx + 14, sy - 6 - k * 9, 2.6 + k * 1.5, 0, TAU); c.fill();
  } else {
    const hx = sx + Math.cos(o.arm) * 11, hy = sy + Math.sin(o.arm) * 11;
    if (L.wpn) weapon(c, L.wpn, hx, hy, o.wa);
    limb(c, sx, sy, hx, hy, lw, L.plate ? shade(L.body, -0.1) : L.skin);
    if (L.claws) { c.strokeStyle = '#f2ecd8'; c.lineWidth = 1.5; c.beginPath(); for (const d of [-0.5, 0, 0.5]) { c.moveTo(hx, hy); c.lineTo(hx + Math.cos(o.arm + d) * 7, hy + Math.sin(o.arm + d) * 7); } c.stroke(); }
    if (L.shield && anim !== 'die') {
      const ux = anim === 'attack' ? 4 : 9, uy = chest + 11;
      shape(c, L.shield[1], ell(ux, uy, 5.4, 8)); c.fillStyle = L.shield[0]; c.beginPath(); c.ellipse(ux, uy, 4, 6.4, 0, 0, TAU); c.fill();
      c.fillStyle = L.shield[1]; c.beginPath(); c.arc(ux, uy, 1.8, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(ux - 1.4, uy - 2.6, 1.1, 2.4, 0.3, 0, TAU); c.fill();
    }
  }
  c.restore(); c.restore();
}

// ---- кэш кадров ----
const cache = new Map();
let res = 2;
export function setResolution(r) { if (Math.abs(r - res) > 0.01) { res = r; cache.clear(); } }
function build(id, anim, f, white) {
  const s = LOOK[id].s, W = 96 * s, H = 76 * s;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(W * res); cv.height = Math.ceil(H * res);
  const c = cv.getContext('2d'); c.scale(res, res); c.translate(W / 2, H - 8 * s);
  drawFigure(c, id, anim, (f + (anim === 'die' ? 1 : 0)) / FRAMES[anim]);
  if (white) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,255,255,.82)'; c.fillRect(0, 0, cv.width, cv.height); }
  return cv;
}
export function sprite(c, id, anim, p, x, y, face, k = 1, white = false) {
  const n = FRAMES[anim], f = Math.max(0, Math.min(n - 1, Math.floor(p * n)));
  const key = id + anim + f + (white ? 'w' : '');
  let cv = cache.get(key);
  if (!cv) { cv = build(id, anim, f, white); cache.set(key, cv); }
  const s = LOOK[id].s * k, W = 96 * s, H = 76 * s;
  c.save(); c.translate(x, y); if (face < 0) c.scale(-1, 1);
  c.drawImage(cv, -W / 2, -H + 8 * s, W, H); c.restore();
}
// Портрет для карточек: голова и плечи
export function portrait(id, size = 64, dpr = 2) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size * dpr;
  const c = cv.getContext('2d'), s = LOOK[id].s;
  const k = size * dpr / (id === 'demon' || id === 'titan' ? 54 : 44);
  c.scale(k, k); c.translate(id === 'wolf' ? 17 : 20, id === 'demon' || id === 'titan' ? 54 : 50); c.scale(1 / s, 1 / s);
  drawFigure(c, id, 'idle', 0.1);
  return cv;
}
