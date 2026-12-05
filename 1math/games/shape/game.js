import { T, V, SHAPES, COL } from "./shapes.js";
import { LEVELS } from "./levels.js";

const $ = (s) => document.querySelector(s);
const KEY = "1math-shape", store = { stars: {}, lang: "kk", ...JSON.parse(localStorage.getItem(KEY) || "{}") };
const save = () => localStorage.setItem(KEY, JSON.stringify(store));
const TX = {
  kk: { title: "Пішін шебері", sub: "Түсті шарларды тартып, пішінді өзгерт. Шарт орындалса, «Тексеру» бас.", check: "Тексеру", hint: "Кеңес", next: "Келесі", again: "Қайта", map: "Деңгейлер", win: "Жарайсың!", moves: "жүріс", coach: "Түсті шарды саусақпен тарт", smaller: "Шарт орындалды, бірақ бұдан кіші S бар", notcube: "Бұл текше емес: a = b = c болсын", need: "керек", min: "кішірейт", box: "Қорап", cyl: "Цилиндр", cone: "Конус", lvl: "Деңгей", lang: "РУС", Sb: "S бүйір" },
  ru: { title: "Мастер фигур", sub: "Тяни цветные шарики и меняй фигуру. Условие выполнено — жми «Проверить».", check: "Проверить", hint: "Подсказка", next: "Дальше", again: "Заново", map: "Уровни", win: "Отлично!", moves: "ходов", coach: "Потяни цветной шарик пальцем", smaller: "Условие выполнено, но есть S меньше", notcube: "Это не куб: нужно a = b = c", need: "нужно", min: "уменьши", box: "Коробка", cyl: "Цилиндр", cone: "Конус", lvl: "Уровень", lang: "ҚАЗ", Sb: "S бок" },
};
const t = (k) => TX[store.lang][k];
const nm = (k) => (k === "Sb" ? t("Sb") : k);
const near = (x, y) => Math.abs(x - y) < 1e-6;
LEVELS.forEach((L) => (L.mx = Object.fromEntries(Object.keys(L.start).map((k) => [k, typeof L.max === "object" ? L.max[k] : L.max]))));

const canvas = $("#gl"), renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.outputColorSpace = T.SRGBColorSpace;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(34, 1, 0.05, 80);
scene.add(new T.HemisphereLight(0xfff6ea, 0x8a7a66, 1.5));
const key = new T.DirectionalLight(0xfff0dc, 2.6); key.position.set(3, 7, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0005;
Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 }); scene.add(key);
const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
let grid;

const cam = { yaw: 0.7, pitch: 0.5, dist: 9, target: V(0, 0.8, 0) }, aim = { ...cam, target: V(0, 0.8, 0) };
let zoom = 1, locked = false, G = null, grab = null, orbit = null, pinch = 0;
const TAN = Math.tan((17 * Math.PI) / 180);
const fit = (w, h) => (Math.max(h, w / camera.aspect) / (2 * TAN)) * 1.1;
function look(target, w, h, pitch, yaw) { aim.target.copy(target); aim.dist = fit(w, h); aim.pitch = pitch; if (yaw !== undefined) aim.yaw = yaw; locked = true; }

const tweens = new Set();
const tween = (dur, f) => new Promise((res) => tweens.add({ t: 0, dur, f, res }));
let ac;
function tone(f, d = 0.07, type = "triangle", v = 0.12, at = 0) {
  ac ||= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + at;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(1e-4, t0 + d);
  o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + d);
}
const tick = (n) => { tone(440 + n * 50, 0.06); navigator.vibrate?.(8); };
const fx = { tween, tick, look };

const fxc = $("#fx"), fxg = fxc.getContext("2d"), parts = [];
function burst() { for (let i = 0; i < 110; i++) parts.push({ x: innerWidth / 2, y: innerHeight * 0.45, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 4, r: Math.random() * 6, c: ["#2F5BFF", "#FF5C2F", "#4FB81A", "#E3263B", "#FFCE4A"][i % 5], life: 1.8 }); }
function confetti(dt) {
  if (fxc.width !== innerWidth) { fxc.width = innerWidth; fxc.height = innerHeight; }
  fxg.clearRect(0, 0, fxc.width, fxc.height);
  for (const p of [...parts]) {
    p.vy += 40 * dt; p.x += p.vx * 60 * dt; p.y += p.vy * 60 * dt; p.r += 8 * dt; p.life -= dt;
    if (p.life <= 0) { parts.splice(parts.indexOf(p), 1); continue; }
    fxg.save(); fxg.translate(p.x, p.y); fxg.rotate(p.r); fxg.fillStyle = p.c; fxg.fillRect(-5, -3, 10, 6); fxg.restore();
  }
}

const clock = new T.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05), w = canvas.clientWidth, h = canvas.clientHeight, now = clock.elapsedTime;
  if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  for (const tw of [...tweens]) { tw.t += dt; const k = Math.min(1, tw.t / tw.dur); tw.f(k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2); if (k === 1) { tweens.delete(tw); tw.res(); } }
  if (G && !grab && !locked) { const f = G.shape.frame(G.p); aim.target.copy(f.c); aim.dist = fit(2 * Math.max(f.r, G.rmax * 0.4), 2 * Math.max(f.r, G.rmax * 0.4)) * zoom; }
  const s = 1 - Math.exp(-dt * 6);
  for (const k of ["yaw", "pitch", "dist"]) cam[k] += (aim[k] - cam[k]) * s;
  cam.target.lerp(aim.target, s);
  const c = Math.cos(cam.pitch) * cam.dist;
  camera.position.set(cam.target.x + Math.sin(cam.yaw) * c, cam.target.y + Math.sin(cam.pitch) * cam.dist, cam.target.z + Math.cos(cam.yaw) * c);
  camera.lookAt(cam.target);
  G?.shape.H.forEach((hd) => { const on = grab?.h === hd; hd.mesh.material.emissiveIntensity = on ? 0.9 : 0.3 + 0.18 * Math.sin(now * 4); hd.mesh.scale.setScalar(on ? 1.3 : 1); });
  if (parts.length) confetti(dt);
  renderer.render(scene, camera);
});

function toScreen(p) { const r = canvas.getBoundingClientRect(), v = p.clone().project(camera); return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]; }
function pick(e) {
  let best = null, bd = 40;
  for (const h of G.shape.H) { if (!h.mesh.visible) continue; const [x, y] = toScreen(h.mesh.getWorldPosition(V())), d = Math.hypot(x - e.clientX, y - e.clientY); if (d < bd) { bd = d; best = h; } }
  return best;
}
canvas.style.touchAction = "none";
const ptrs = new Map();
canvas.addEventListener("pointerdown", (e) => {
  canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 2) { grab = orbit = null; const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); return; }
  const h = G && !G.busy && pick(e);
  if (!h) { orbit = [e.clientX, e.clientY]; return; }
  const P = h.mesh.getWorldPosition(V()), [x0, y0] = toScreen(P), [x1, y1] = toScreen(P.addScaledVector(h.axis, G.shape.u));
  let w = [x1 - x0, y1 - y0]; if (Math.hypot(...w) < 12) w = [0, -30];
  grab = { h, x: e.clientX, y: e.clientY, v0: G.p[h.key], w };
});
canvas.addEventListener("pointermove", (e) => {
  if (!ptrs.has(e.pointerId)) { canvas.style.cursor = G && !G.busy && pick(e) ? "grab" : "default"; return; }
  ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom = Math.min(2, Math.max(0.5, (zoom * pinch) / d)); pinch = d; return; }
  if (grab) {
    const { h, w } = grab, k = ((e.clientX - grab.x) * w[0] + (e.clientY - grab.y) * w[1]) / (w[0] ** 2 + w[1] ** 2);
    const v = Math.min(G.L.mx[h.key], Math.max(1, Math.round(grab.v0 + k)));
    if (v !== G.p[h.key]) { G.p[h.key] = v; G.shape.set(G.p); tick(v); changed(); }
  } else if (orbit) {
    aim.yaw -= (e.clientX - orbit[0]) * 0.008; aim.pitch = Math.min(1.4, Math.max(0.08, aim.pitch + (e.clientY - orbit[1]) * 0.006)); orbit = [e.clientX, e.clientY];
  }
});
function release(e) {
  ptrs.delete(e.pointerId);
  if (grab && G.p[grab.h.key] !== grab.v0) G.moves++;
  grab = orbit = null; chips();
}
canvas.addEventListener("pointerup", release); canvas.addEventListener("pointercancel", release);
canvas.addEventListener("wheel", (e) => { e.preventDefault(); zoom = Math.min(2, Math.max(0.5, zoom * (1 + e.deltaY * 0.001))); }, { passive: false });

function combos(L) { let out = [{}]; for (const k in L.mx) out = out.flatMap((o) => Array.from({ length: L.mx[k] }, (_, i) => ({ ...o, [k]: i + 1 }))); return out; }
const goalOK = (L, q) => Object.entries(L.goal).every(([k, v]) => near(q[k], v));
const handles = (v) => G.shape.H.forEach((h) => (h.mesh.visible = v));
function banner(html, kind) { const b = $("#banner"); b.innerHTML = html; b.className = kind || ""; b.hidden = !html; G.hintOn = false; }

function load(i) {
  if (G) scene.remove(G.shape.g);
  const L = LEVELS[i], shape = SHAPES[L.shape](L, fx);
  scene.add(shape.g); shape.g.updateMatrixWorld(true);
  const base = combos(L).filter((p) => goalOK(L, shape.q(p)));
  const minv = L.min ? Math.min(...base.map((p) => shape.q(p)[L.min])) : 0;
  const par = Math.min(...base.filter((p) => !L.min || near(shape.q(p)[L.min], minv)).map((p) => Object.keys(p).filter((k) => p[k] !== L.start[k]).length));
  G = { i, L, shape, p: { ...L.start }, moves: 0, misses: 0, hint: false, busy: false, minv, par, rmax: shape.frame(L.mx).r };
  shape.set(G.p);
  if (grid) scene.remove(grid);
  const n = 2 * (Math.max(...Object.values(L.mx)) + 1);
  grid = new T.GridHelper(shape.u * n, n, 0xc9bfa9, 0xd3cab6); grid.position.set(shape.g.position.x, 0.003, shape.g.position.z); scene.add(grid);
  Object.assign(aim, { yaw: 0.7, pitch: 0.5 }); zoom = 1; locked = false;
  $("#win").hidden = $("#map").hidden = true;
  texts(); banner(i === 0 ? t("coach") : "", "info");
}
function texts() {
  document.documentElement.lang = store.lang;
  document.querySelectorAll(".lang").forEach((b) => (b.textContent = t("lang")));
  $("#mapTitle").textContent = t("title"); $("#mapSub").textContent = t("sub");
  $("#check").textContent = t("check"); $("#hint").textContent = t("hint");
  $("#next").textContent = t("next"); $("#again").textContent = t("again"); $("#tomap").textContent = t("map"); $("#winTitle").textContent = t("win");
  renderMap();
  if (!G) return;
  $("#lvl").textContent = `${t("lvl")} ${G.i + 1} / ${LEVELS.length} · ${t(G.L.shape)}`; $("#task").textContent = G.L[store.lang];
  chips(); if (G.hintOn) hint();
}
function chips() {
  const { L, shape } = G, q = shape.q(G.p);
  const keys = [...Object.keys(G.p), ...Object.keys(L.goal).filter((k) => !(k in G.p) && k !== "cube"), ...(L.min ? [L.min] : [])];
  $("#chips").innerHTML = keys.map((k) => {
    const tg = L.goal[k], ok = tg !== undefined && near(q[k], tg), c = COL[k] ? "#" + COL[k].toString(16).padStart(6, "0") : "#0b1437";
    const sub = tg !== undefined ? `${t("need")} ${shape.fmt(k, tg)}` : k === L.min ? t("min") : "";
    return `<span class="chip${ok ? " ok" : ""}${k in G.p ? " p" : ""}" style="--c:${c}"><b>${nm(k)} = ${shape.fmt(k, q[k])}</b>${sub ? `<i>${sub}</i>` : ""}</span>`;
  }).join("");
}
function changed() {
  chips();
  if (G.hintOn) hint(); else if (!$("#banner").hidden) banner("");
}
function hint() {
  const { L, shape } = G;
  banner(`${L.tip[store.lang]}<br>${[...Object.keys(L.goal), L.min].filter(Boolean).map((k) => shape.formula(k, G.p)).join("<br>")}`, "info");
  G.hint = G.hintOn = true;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function check() {
  if (G.busy) return;
  G.busy = true; handles(false);
  const { L, shape } = G, q = shape.q(G.p), k = L.min || Object.keys(L.goal).find((x) => shape.proof[x]);
  const pass = goalOK(L, q) && (!L.min || q[L.min] <= G.minv + 1e-6);
  banner(shape.formula(k, G.p), "info");
  await shape.proof[k]();
  if (pass) return win(k);
  G.misses++; tone(150, 0.3, "sawtooth", 0.07);
  const why = Object.entries(L.goal).filter(([x, v]) => !near(q[x], v)).map(([x, v]) => (x === "cube" ? t("notcube") : `${nm(x)} = ${shape.fmt(x, q[x])}, ${t("need")} ${shape.fmt(x, v)}`));
  banner(`${shape.formula(k, G.p)}<br><b>${why.length ? why.join("<br>") : t("smaller")}</b>`, "no");
  await wait(1400);
  shape.unproof(); handles(true); locked = false; G.busy = false;
}
function win(k) {
  const { i } = G, score = G.moves + 2 * G.misses + (G.hint ? 2 : 0);
  const stars = score <= G.par + 1 ? 3 : score <= 2 * G.par + 4 ? 2 : 1;
  store.stars[i] = Math.max(store.stars[i] || 0, stars); save();
  [523, 659, 784, 1047].forEach((f, j) => tone(f, 0.2, "triangle", 0.12, j * 0.09)); navigator.vibrate?.([20, 40, 20]); burst();
  banner(`${G.shape.formula(k, G.p)} ✓`, "ok");
  setTimeout(() => {
    $("#stars").innerHTML = [1, 2, 3].map((n) => `<span class="${n <= stars ? "on" : ""}">★</span>`).join("");
    $("#winMoves").textContent = `${G.moves} ${t("moves")}`;
    $("#next").hidden = i === LEVELS.length - 1; $("#win").hidden = false; renderMap();
  }, 1400);
}
function renderMap() {
  $("#levels").innerHTML = ["box", "cyl", "cone"].map((s) => `<h2>${t(s)}</h2><div class="grid">${LEVELS.map((L, i) => {
    if (L.shape !== s) return "";
    const st = store.stars[i] || 0, open = i === 0 || store.stars[i - 1];
    return `<button class="tile" data-i="${i}" ${open ? "" : "disabled"}><b>${i + 1}</b><span>${"★".repeat(st)}<em>${"★".repeat(3 - st)}</em></span></button>`;
  }).join("")}</div>`).join("");
}

$("#levels").onclick = (e) => { const b = e.target.closest(".tile"); if (b && !b.disabled) load(+b.dataset.i); };
$("#check").onclick = check;
$("#hint").onclick = () => !G.busy && hint();
$("#reset").onclick = () => load(G.i);
$("#back").onclick = $("#tomap").onclick = () => { renderMap(); $("#win").hidden = true; $("#map").hidden = false; };
$("#again").onclick = () => load(G.i);
$("#next").onclick = () => load(G.i + 1);
document.querySelectorAll(".lang").forEach((b) => (b.onclick = () => { store.lang = store.lang === "kk" ? "ru" : "kk"; save(); texts(); }));
await document.fonts.load("800 40px Montserrat");
load(Math.max(0, LEVELS.findIndex((_, i) => !store.stars[i])));
$("#map").hidden = false;
