// Весь звук синтезируется на лету: файлов нет.
let ctx, master, music, noiseBuf, on = true, timer = null, beat = 0, mood = 'camp';
const last = {};
export function unlock() {
  if (!on) return;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = 0.32; music.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') ctx.resume();
  if (!timer) timer = setInterval(tick, 120);
}
export function setSound(v) { on = v; if (!v) { clearInterval(timer); timer = null; if (ctx) ctx.suspend(); } else unlock(); }
export function setMood(m) { mood = m; }
export function hush() { if (ctx && ctx.state === 'running') ctx.suspend(); }
export function wake() { if (on && ctx) ctx.resume(); }

function tone(f0, f1, dur, type, vol, dest, when = 0) {
  const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(freq, q, dur, vol, type = 'bandpass', dest, when = 0) {
  const t = ctx.currentTime + when, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(dest || master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
const S = {
  hit: () => { noise(900 + Math.random() * 700, 0.8, 0.07, 0.3); tone(170, 70, 0.08, 'triangle', 0.25); },
  crit: () => { noise(600, 0.6, 0.14, 0.5); tone(220, 50, 0.16, 'square', 0.16); },
  block: () => { const f = 2100 + Math.random() * 900; tone(f, f * 0.96, 0.12, 'triangle', 0.1); tone(f * 1.51, f * 1.45, 0.09, 'sine', 0.06); },
  shoot: () => noise(2600, 1.4, 0.1, 0.13),
  magic: () => tone(520, 900, 0.14, 'sine', 0.1),
  die: () => { tone(230 + Math.random() * 90, 70, 0.22, 'sawtooth', 0.07); noise(300, 0.7, 0.16, 0.25, 'lowpass'); },
  coin: () => { tone(1180, 1190, 0.06, 'square', 0.035); tone(1760, 1770, 0.1, 'square', 0.035, null, 0.05); },
  boom: () => { noise(220, 0.5, 0.5, 0.9, 'lowpass'); tone(110, 28, 0.5, 'sine', 0.7); },
  skill: () => { tone(140, 420, 0.3, 'sawtooth', 0.1); tone(280, 840, 0.3, 'triangle', 0.14, null, 0.05); noise(1500, 0.6, 0.3, 0.12); },
  horn: () => { for (const [f, d] of [[146, 0], [220, 0.22], [293, 0.44]]) { tone(f, f * 1.01, 0.5, 'sawtooth', 0.09, null, d); tone(f / 2, f / 2, 0.55, 'triangle', 0.14, null, d); } },
  buy: () => { noise(3000, 2, 0.07, 0.25); tone(660, 660, 0.09, 'triangle', 0.16); tone(990, 990, 0.16, 'triangle', 0.16, null, 0.08); },
  tap: () => tone(420, 300, 0.05, 'triangle', 0.14),
  no: () => tone(160, 120, 0.13, 'square', 0.07),
  swap: () => { noise(700, 1, 0.14, 0.2); tone(260, 390, 0.13, 'triangle', 0.12); },
  win: () => [0, 4, 7, 12, 16, 19].forEach((n, i) => tone(196 * 2 ** (n / 12), 196 * 2 ** (n / 12), 0.55, 'triangle', 0.18, null, i * 0.13)),
  lose: () => [7, 3, 0, -5].forEach((n, i) => { tone(147 * 2 ** (n / 12), 145 * 2 ** (n / 12), 0.7, 'sawtooth', 0.08, null, i * 0.24); }),
  rise: () => tone(120, 520, 0.35, 'triangle', 0.14),
  mend: () => { tone(660, 990, 0.3, 'sine', 0.07); tone(990, 1320, 0.3, 'sine', 0.05, null, 0.08); },
  leap: () => { noise(500, 0.8, 0.35, 0.25); tone(200, 90, 0.4, 'sawtooth', 0.08); },
  bolt: () => { noise(1400, 0.8, 0.16, 0.4); tone(190, 60, 0.2, 'triangle', 0.3); },
  hoof: () => { for (let i = 0; i < 6; i++) { tone(120, 60, 0.07, 'triangle', 0.3, null, i * 0.11); noise(400, 1, 0.05, 0.2, 'bandpass', null, i * 0.11); } },
  scream: () => { tone(900, 1700, 0.7, 'sawtooth', 0.05); tone(930, 1560, 0.7, 'sine', 0.09); noise(2600, 2, 0.6, 0.08); },
  judge: () => { tone(880, 1320, 0.9, 'sine', 0.12); tone(1108, 1660, 0.9, 'sine', 0.08); },
};
const GAP = { hit: 0.045, block: 0.06, shoot: 0.05, magic: 0.06, die: 0.06, coin: 0.07, boom: 0.08, mend: 0.2, bolt: 0.1, leap: 0.3 };
export function play(n) {
  if (!on || !ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime; if (last[n] && t - last[n] < (GAP[n] || 0.02)) return; last[n] = t; S[n]();
}
// Барабаны и тёмный гул
const BASS = [0, 0, 3, 0, 5, 5, 3, -2];
function tick() {
  if (!on || !ctx || ctx.state !== 'running' || document.hidden) return;
  const b = beat++ % 16, bar = Math.floor(beat / 16) % BASS.length, root = 55 * 2 ** (BASS[bar] / 12);
  if (mood === 'camp') {
    if (b === 0) { tone(root, root, 1.9, 'triangle', 0.35, music); tone(root * 1.5, root * 1.5, 1.9, 'sine', 0.2, music); }
    if (b === 0 || b === 10) tone(90, 45, 0.28, 'sine', 0.4, music);
    if (b % 4 === 2 && Math.random() < 0.4) { const n = [0, 3, 5, 7, 10][Math.floor(Math.random() * 5)]; tone(220 * 2 ** (n / 12), 220 * 2 ** (n / 12), 0.9, 'sine', 0.14, music); }
  } else {
    if ([0, 3, 6, 8, 11, 14].includes(b)) tone(b === 0 || b === 8 ? 120 : 92, 42, 0.2, 'sine', b % 8 === 0 ? 0.9 : 0.55, music);
    if (b === 4 || b === 12) noise(1700, 0.7, 0.12, 0.32, 'bandpass', music);
    if (b % 2 === 0) tone(root * (b % 8 === 6 ? 1.5 : 1), root, 0.2, 'sawtooth', 0.17, music);
    if (b === 0 && mood === 'boss') { tone(root * 4, root * 4, 1.6, 'sawtooth', 0.08, music); tone(root * 4.76, root * 4.76, 1.6, 'sawtooth', 0.08, music); }
  }
}
