// Значки даров, бомб и наград: тем же приёмом, что и бойцы.
import { S, E, L, later, glow, TAU } from './rig.js';
import { light } from './art.js';
const G = '#e8b446', B = '#e6dcc0';
const D = {
  rage: (c) => { c.save(); c.rotate(0.78); for (const s of [1]) { S(c, `M-1.8 7 L-1.8 -12 L0 -16 L1.8 -12 L1.8 7 Z`, '#dfe4ee'); S(c, 'M-5 6 L5 6 L5 8.4 L-5 8.4 Z', G); void s; } S(c, 'M-1.3 8 L1.3 8 L1.3 14 L-1.3 14 Z', '#7a3a2a'); c.restore(); c.save(); c.rotate(-0.78); S(c, 'M-1.8 7 L-1.8 -12 L0 -16 L1.8 -12 L1.8 7 Z', '#dfe4ee'); S(c, 'M-5 6 L5 6 L5 8.4 L-5 8.4 Z', G); S(c, 'M-1.3 8 L1.3 8 L1.3 14 L-1.3 14 Z', '#7a3a2a'); c.restore(); },
  skin: (c) => { S(c, 'M0 -14 L12 -10 Q13 5 0 15 Q-13 5 -12 -10 Z', '#8a90a6'); S(c, 'M0 -10 L8.6 -7 Q9 4 0 10.6 Q-9 4 -8.6 -7 Z', '#5f6580'); L(c, '#2a2d3c', 1.4, -3, -8, 1, -2, -3, 2, 1, 8); L(c, '#2a2d3c', 1.1, 1, -2, 6, -4); },
  feast: (c) => { S(c, 'M-12 9 L-5 2 L-2 5 L-9 12 Z', B); E(c, -12, 10, 3, 3, B); E(c, -9.6, 12.6, 3, 3, B); S(c, 'M-6 4 Q-8 -10 4 -13 Q15 -13 13 -2 Q10 9 -2 7 Z', '#b8603a'); S(c, 'M2 -9 Q9 -10 9.6 -4 Q6 -6 2 -9 Z', '#f0a070', { lw: 0 }); },
  raise: (c) => { S(c, 'M-10 14 L-10 -4 Q-10 -14 0 -14 Q10 -14 10 -4 L10 14 Z', '#77748e'); L(c, '#2a2636', 2.4, 0, -8, 0, 4); L(c, '#2a2636', 2.4, -4.6, -4, 4.6, -4); S(c, 'M-14 15 Q-8 9 0 12 Q8 9 14 15 Z', '#4a6a3c'); glow(c, 0, 10, 12, '#63ffa2', 0.7); },
  haste: (c) => { S(c, 'M-9 -14 L9 -14 L9 -11 L-9 -11 Z', G); S(c, 'M-9 11 L9 11 L9 14 L-9 14 Z', G); S(c, 'M-7 -11 L7 -11 Q7 -4 1.4 0 Q7 4 7 11 L-7 11 Q-7 4 -1.4 0 Q-7 -4 -7 -11 Z', '#b8d8e8'); S(c, 'M-5 -5 L5 -5 L0 -0.4 Z', '#e0a23a', { lw: 0 }); S(c, 'M-5.4 10.6 L0 3 L5.4 10.6 Z', '#e0a23a', { lw: 0 }); },
  greed: (c) => { S(c, 'M-5 -8 Q-14 2 -11 11 Q0 17 11 11 Q14 2 5 -8 Z', '#a87438'); S(c, 'M-6 -8 L6 -8 L9 -14 L3 -11.4 L0 -15 L-3 -11.4 L-9 -14 Z', '#8a5a2a'); L(c, G, 1.8, -5.6, -7.6, 5.6, -7.6); E(c, 0, 3.6, 5, 5, G); E(c, 9, 11, 3.6, 3.6, G); E(c, 3.4, 13, 3.6, 3.6, '#ffd36a'); },
  vamp: (c) => { S(c, 'M0 -15 Q12 0 10 7 Q7 15 0 15 Q-7 15 -10 7 Q-12 0 0 -15 Z', '#c41f38'); S(c, 'M-4 0 Q-6 8 -1 10.6 Q-7 11 -7.4 5 Q-7 2 -4 0 Z', '#ff8a98', { lw: 0 }); },
  fury: (c) => { S(c, 'M-1 -15 Q9 -7 7 -1 Q10 -3 10 -6 Q15 4 9 11 Q5 15 0 15 Q-9 15 -11 6 Q-11 -1 -6 -5 Q-6 0 -3 1 Q-5 -8 -1 -15 Z', '#e8541f'); S(c, 'M0 -3 Q6 3 5 8 Q4 13 0 13 Q-5 13 -5 8 Q-4 4 -1.6 5 Q-2 0 0 -3 Z', '#ffc43d', { lw: 0 }); glow(c, 0, 5, 15, '#ff8a2c', 0.5); },
  bombs: (c) => { E(c, -1, 3, 11, 11, '#3a3648'); E(c, -5, -1.4, 2.8, 2.2, '#8a86a0', { lw: 0 }); S(c, 'M3 -9 L8 -12 L10.4 -8 L6 -5 Z', '#6a6478'); L(c, '#c9a06a', 1.8, 9, -10, 11.6, -13, 14, -12.4); E(c, 14, -12.6, 2.4, 2.4, '#ffe08a', { lw: 0 }); glow(c, 14, -12.6, 4.5, '#ff9a3c', 1); },
  wall: (c) => { for (const x of [7, -1, -9]) { S(c, `M${x - 5} -11 Q${x + 1} -14 ${x + 7} -11 L${x + 7} 9 Q${x + 1} 13 ${x - 5} 9 Z`, x === -9 ? '#a53048' : '#7d2338'); L(c, B, 1.4, x + 1, -8, x + 1, 8); } },
  ambush: (c) => { S(c, 'M-15 -9 L-4 -9 L-4 -13 L6 -5 L-4 3 L-4 -1 L-15 -1 Z', '#9b6bff'); S(c, 'M15 1 L4 1 L4 -3 L-6 5 L4 13 L4 9 L15 9 Z', '#e0476a'); },
  trophy: (c) => { S(c, 'M-8 -13 L8 -13 Q8 1 0 4 Q-8 1 -8 -13 Z', G); c.strokeStyle = '#a87a1c'; c.lineWidth = 2; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 9, -8, 4, 0, TAU); c.stroke(); } S(c, 'M-2 3 L2 3 L2.6 9 L-2.6 9 Z', G); S(c, 'M-7 9 L7 9 L7 13 L-7 13 Z', '#8a5a2a'); },
  lock: (c) => { c.strokeStyle = '#8f86a8'; c.lineWidth = 3.4; c.beginPath(); c.arc(0, -4, 6, Math.PI, 0); c.lineTo(6, 2); c.moveTo(-6, -4); c.lineTo(-6, 2); c.stroke(); S(c, 'M-9 0 L9 0 L9 13 L-9 13 Z', '#8f86a8'); E(c, 0, 5.4, 2, 2, '#241b33', { lw: 0 }); },
  skull: (c) => { S(c, 'M-11 -2 Q-11 -14 0 -14 Q11 -14 11 -2 Q11 4 6.6 6 L6.6 12 L-6.6 12 L-6.6 6 Q-11 4 -11 -2 Z', B); E(c, -4.4, -1, 3.2, 3.6, '#1b0d16', { lw: 0 }); E(c, 4.4, -1, 3.2, 3.6, '#1b0d16', { lw: 0 }); S(c, 'M0 3 L1.6 6 L-1.6 6 Z', '#1b0d16', { lw: 0 }); for (const x of [-3, 0, 3]) L(c, '#3c2a2c', 1, x, 8.6, x, 12); },
};
const done = {};
export function icon(id, px = 44) { if (!done[id]) { const w = px * 2, cv = document.createElement('canvas'); cv.width = cv.height = w; const c = cv.getContext('2d'), k = w / 36; c.scale(k, k); c.translate(18, 18); const g = later(() => D[id](c)); done[id] = light(cv, w, w, k, 1, true, g).toDataURL(); } return done[id]; }
export const img = (id, cls = '') => `<img class="ico ${cls}" src="${icon(id)}" alt="">`;
