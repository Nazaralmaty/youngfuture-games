import * as T from "./vendor/three.module.js";
export { T };
export const COL = { a: 0x2f5bff, b: 0xff5c2f, c: 0x4fb81a, d: 0xe3263b, kraft: 0xd2a874 };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

export function stage(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(34, 1, 0.05, 50);
  scene.add(new T.HemisphereLight(0xfff6ea, 0x8a7a66, 1.6));
  const key = new T.DirectionalLight(0xfff0dc, 2.4); key.position.set(2.5, 5, 3.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5 }); key.shadow.radius = 4; scene.add(key);
  const floor = new T.Mesh(new T.PlaneGeometry(20, 20), new T.ShadowMaterial({ opacity: 0.22 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const root = new T.Group(); scene.add(root);
  const view = { yaw: 0.6, pitch: 0.45, dist: 5.2, target: V(0, 0.8, 0) };
  let drag = null;
  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", (e) => { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (!drag) return; view.yaw -= (e.clientX - drag[0]) * 0.008; view.pitch = Math.min(1.35, Math.max(0.05, view.pitch + (e.clientY - drag[1]) * 0.006)); drag = [e.clientX, e.clientY]; });
  addEventListener("pointerup", () => (drag = null));
  const hooks = [];
  const clock = new T.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05), w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    const fit = Math.max(1, 0.72 / camera.aspect);
    hooks.forEach((f) => f(dt));
    camera.position.set(view.target.x + Math.sin(view.yaw) * Math.cos(view.pitch) * view.dist * fit, view.target.y + Math.sin(view.pitch) * view.dist * fit, view.target.z + Math.cos(view.yaw) * Math.cos(view.pitch) * view.dist * fit);
    camera.lookAt(view.target); renderer.render(scene, camera);
  });
  return { scene, camera, renderer, root, view, onFrame: (f) => hooks.push(f), isDragging: () => !!drag };
}

export function label(text, bg = "#111", color = "#fff") {
  const c = document.createElement("canvas"); c.width = 512; c.height = 160;
  const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, transparent: true })); s.renderOrder = 9;
  s.set = (txt, b = bg) => { const g = c.getContext("2d"); g.clearRect(0, 0, 512, 160); g.font = "800 84px Montserrat, sans-serif"; const w = g.measureText(txt).width + 64; g.fillStyle = b; g.beginPath(); g.roundRect((512 - w) / 2, 16, w, 128, 60); g.fill(); g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 256, 84); s.material.map.colorSpace = T.SRGBColorSpace; s.material.map.needsUpdate = true; };
  s.set(text); s.scale.set(0.8, 0.25, 1); return s;
}
function rod(color, r = 0.02) { const m = new T.Mesh(new T.CylinderGeometry(r, r, 1, 16), new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.3, roughness: 0.4 })); m.castShadow = true; return m; }
export function place(m, p, q) { const d = q.clone().sub(p), L = d.length(); m.position.copy(p).addScaledVector(d, 0.5); m.scale.set(1, Math.max(L, 1e-4), 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.visible = L > 1e-3; }

export function boxModel(parent) {
  const g = new T.Group(); parent.add(g);
  const mats = [0, 1, 2, 3, 4, 5].map(() => new T.MeshStandardMaterial({ color: COL.kraft, roughness: 0.85, transparent: true, opacity: 0.25, depthWrite: false }));
  const body = new T.Mesh(new T.BoxGeometry(1, 1, 1), mats);
  body.castShadow = true; g.add(body);
  const edges = [], tags = { a: label("a", "#2f5bff"), b: label("b", "#ff5c2f"), c: label("c", "#4fb81a"), d: label("d", "#e3263b") };
  for (let i = 0; i < 12; i++) { const e = rod([COL.a, COL.b, COL.c][Math.floor(i / 4)]); edges.push(e); g.add(e); }
  const diag = rod(COL.d, 0.03), d1 = rod(COL.d, 0.022); g.add(diag, d1);
  Object.values(tags).forEach((t) => g.add(t));
  const cubes = new T.InstancedMesh(new T.BoxGeometry(0.9, 0.9, 0.9), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }), 400); cubes.castShadow = true; cubes.frustumCulled = false; cubes.count = 0; g.add(cubes);
  const m = { group: g, body, diag, d1, tags, cubes, size: V(1, 1, 1), k: 1 };
  const PAIRS = [COL.b, COL.b, COL.a, COL.a, COL.c, COL.c], kraft = new T.Color(COL.kraft), o = new T.Object3D();
  m.tint = (k) => mats.forEach((x, i) => { x.color.copy(kraft).lerp(new T.Color(PAIRS[i]), k * 0.8); x.opacity = 0.25 + 0.5 * k; });
  m.fill = (k, a, b, c) => {
    const n = a * b * c, shown = Math.floor(n * k); cubes.count = shown;
    for (let i = 0; i < shown; i++) { const x = i % a, z = Math.floor(i / a) % b, y = Math.floor(i / (a * b)); o.position.set((x + 0.5 - a / 2) * m.k, (y + 0.5) * m.k, (z + 0.5 - b / 2) * m.k); o.scale.setScalar(m.k); o.updateMatrix(); cubes.setMatrixAt(i, o.matrix); cubes.setColorAt(i, new T.Color(y % 2 ? 0x8fa6ff : COL.a)); }
    cubes.instanceMatrix.needsUpdate = true; if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true;
  };
  m.set = (a, b, c, show = {}) => {
    const k = 1.9 / Math.max(a, b, c, 1e-3), X = a * k, Y = c * k, Z = b * k; m.k = k; m.size.set(X, Y, Z);
    body.scale.set(X, Y, Z); body.position.y = Y / 2;
    const x = X / 2, z = Z / 2; let i = 0;
    for (const s of [-1, 1]) for (const y of [0, Y]) place(edges[i++], V(-x, y, s * z), V(x, y, s * z));
    for (const s of [-1, 1]) for (const y of [0, Y]) place(edges[i++], V(s * x, y, -z), V(s * x, y, z));
    for (const s of [-1, 1]) for (const r of [-1, 1]) place(edges[i++], V(s * x, 0, r * z), V(s * x, Y, r * z));
    tags.a.position.set(0, -0.12, z + 0.25); tags.b.position.set(x + 0.45, -0.05, 0); tags.c.position.set(x + 0.45, Y / 2, z);
    tags.d.position.set(-0.1, Y / 2 + 0.25, 0);
    m.diagK = show.diag ?? 0; m.d1K = show.d1 ?? 0; m.update(); m.tint(0); cubes.count = 0;
  };
  m.P = () => { const s = m.size; return [V(-s.x / 2, 0, s.z / 2), V(s.x / 2, 0, -s.z / 2), V(s.x / 2, s.y, -s.z / 2)]; };
  m.update = () => { const [p0, p2, p3] = m.P(); place(d1, p0, p0.clone().lerp(p2, m.d1K)); place(diag, p0, p0.clone().lerp(p3, m.diagK)); tags.d.visible = m.diagK > 0.99; };
  return m;
}
