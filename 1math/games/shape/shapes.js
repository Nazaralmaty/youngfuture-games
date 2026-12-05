import * as T from "../../vendor/three.module.js";
export { T };
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const COL = { a: 0x2f5bff, b: 0xff5c2f, c: 0x4fb81a, r: 0xff5c2f, h: 0x4fb81a, d: 0xe3263b, l: 0xe3263b, kraft: 0xe9cf9f };
const HEX = (n) => "#" + n.toString(16).padStart(6, "0");
const CUBE = new T.BoxGeometry(1, 1, 1), SPH = new T.SphereGeometry(0.12, 32, 16), TIP = new T.ConeGeometry(0.06, 0.12, 20);
const ROD = new T.CylinderGeometry(1, 1, 1, 16), DISC = new T.CylinderGeometry(1, 1, 1, 64), CIRC = new T.CircleGeometry(1, 64).rotateX(-Math.PI / 2);

function label(text, bg = "#0b1437", color = "#fff") {
  const c = document.createElement("canvas"); c.width = 512; c.height = 160;
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false, transparent: true, sizeAttenuation: false })); s.renderOrder = 9;
  s.set = (txt, b = bg) => { const g = c.getContext("2d"); g.clearRect(0, 0, 512, 160); g.font = "800 80px Montserrat, sans-serif"; const w = Math.min(500, g.measureText(txt).width + 60); g.fillStyle = b; g.beginPath(); g.roundRect((512 - w) / 2, 18, w, 124, 62); g.fill(); g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 256, 84, 460); map.needsUpdate = true; };
  s.set(text); s.scale.set(0.128, 0.04, 1); return s;
}
function rod(color, r = 0.022) { const m = new T.Mesh(ROD, new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25, roughness: 0.4 })); m.scale.x = m.scale.z = r; m.castShadow = true; return m; }
function place(m, p, q) { const d = q.clone().sub(p), L = d.length(); m.position.copy(p).addScaledVector(d, 0.5); m.scale.y = Math.max(L, 1e-4); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.visible = L > 1e-3; }
function tri(color) {
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(9), 3));
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ color, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }));
  m.set = (...p) => { p.forEach((v, i) => g.attributes.position.setXYZ(i, v.x, v.y, v.z)); g.attributes.position.needsUpdate = true; g.computeBoundingSphere(); };
  return m;
}
let tex;
function gridMat(color, opacity) {
  if (!tex) { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 64); g.strokeStyle = "rgba(11,20,55,.32)"; g.lineWidth = 4; g.strokeRect(0, 0, 64, 64); tex = new T.CanvasTexture(c); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; }
  const map = tex.clone(); map.needsUpdate = true;
  return new T.MeshStandardMaterial({ color, map, roughness: 0.8, transparent: true, opacity, side: T.DoubleSide, depthWrite: false });
}
const solid = (color, opacity = 1) => new T.MeshStandardMaterial({ color, roughness: 0.45, transparent: opacity < 1, opacity, side: T.DoubleSide, depthWrite: opacity === 1 });
const pop = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2);
const sq = (v) => { const n = Math.round(v * v), s = Math.round(Math.sqrt(n)); return s * s === n ? `${s}` : `√${n}`; };
const pi = (v) => { const w = Math.round(v * 3), s = w % 3 ? `${w}/3` : `${w / 3}`; return (s === "1" ? "" : s) + "π"; };

function handle(key, axis) {
  const color = COL[key], mat = new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.3, roughness: 0.25 });
  const mesh = new T.Mesh(SPH, mat); mesh.castShadow = true;
  for (const s of [1, -1]) { const t = new T.Mesh(TIP, mat), d = axis.clone().multiplyScalar(s); t.position.copy(d).multiplyScalar(0.2); t.quaternion.setFromUnitVectors(V(0, 1, 0), d); mesh.add(t); }
  const tag = label(key, HEX(color)); tag.position.copy(axis).multiplyScalar(0.3).add(V(0, 0.24, 0)); mesh.add(tag);
  return { key, axis, mesh, tag };
}
function shapeBase(keys, fmtk) {
  const g = new T.Group(), H = keys.map(([k, axis]) => handle(k, axis));
  H.forEach((h) => g.add(h.mesh));
  const fmt = (k, v) => (fmtk[k] ? fmtk[k](v) : `${v}`);
  return { g, H, fmt, tags: (p) => H.forEach((h) => h.tag.set(`${h.key} = ${p[h.key]}`)) };
}
const fade = (fx, mats, to) => { const from = mats.map((m) => m.opacity); return fx.tween(0.35, (k) => mats.forEach((m, i) => (m.opacity = from[i] + (to - from[i]) * k))); };

function box(L, fx) {
  const mx = L.mx, u = 2.4 / Math.max(mx.a, mx.b, mx.c), t = 0.02;
  const S = shapeBase([["a", V(1, 0, 0)], ["b", V(0, 0, 1)], ["c", V(0, 1, 0)]], { d: sq });
  const { g, H } = S; g.position.set((-mx.a * u) / 2, 0.011, (-mx.b * u) / 2);
  const P = { front: new T.Group(), back: new T.Group(), right: new T.Group(), left: new T.Group(), top: new T.Group() };
  g.add(P.front, P.back, P.right, P.left); P.back.add(P.top);
  const PAIR = { ab: COL.a, ac: COL.c, bc: COL.b };
  const face = (parent, pair) => { const m = new T.Mesh(CUBE, gridMat(COL.kraft, 0.82)); m.castShadow = m.receiveShadow = true; m.pair = pair; m.tag = label(""); m.tag.visible = false; g.add(m.tag); parent.add(m); return m; };
  const F = [face(g, "ab"), face(P.top, "ab"), face(P.front, "ac"), face(P.back, "ac"), face(P.right, "bc"), face(P.left, "bc")];
  const edges = [0, 1, 2].flatMap((i) => [0, 1, 2, 3].map(() => rod([COL.a, COL.b, COL.c][i])));
  const cubes = new T.InstancedMesh(CUBE, new T.MeshStandardMaterial({ roughness: 0.35 }), mx.a * mx.b * mx.c);
  cubes.castShadow = true; cubes.frustumCulled = false; cubes.count = 0;
  const diag = rod(COL.d, 0.03), d1 = rod(COL.d, 0.022), t1 = tri(COL.d), t2 = tri(COL.d), dtag = label("d", HEX(COL.d));
  g.add(...edges, cubes, diag, d1, t1, t2, dtag);
  d1.visible = false;
  const live = "d" in L.goal, o = new T.Object3D(), kraft = new T.Color(COL.kraft);
  let p = null, pts = [];
  const unfold = (k) => { const a = (k * Math.PI) / 2; P.front.rotation.x = a; P.back.rotation.x = -a; P.top.rotation.x = -a; P.right.rotation.z = -a; P.left.rotation.z = a; };
  const rep = (f, x, y) => f.material.map.repeat.set(x, y);
  function set(np) {
    p = { ...np }; const { a, b, c } = p, X = a * u, Y = c * u, Z = b * u;
    F[0].position.set(X / 2, 0, Z / 2); F[0].scale.set(X, t, Z); rep(F[0], a, b);
    P.top.position.set(0, Y, 0); F[1].position.set(0, 0, Z / 2); F[1].scale.set(X, t, Z); rep(F[1], a, b);
    P.front.position.set(X / 2, 0, Z); P.back.position.set(X / 2, 0, 0);
    for (const f of [F[2], F[3]]) { f.position.set(0, Y / 2, 0); f.scale.set(X, Y, t); rep(f, a, c); }
    P.right.position.set(X, 0, Z / 2); P.left.position.set(0, 0, Z / 2);
    for (const f of [F[4], F[5]]) { f.position.set(0, Y / 2, 0); f.scale.set(t, Y, Z); rep(f, b, c); }
    let i = 0;
    for (const y of [0, Y]) for (const z of [0, Z]) place(edges[i++], V(0, y, z), V(X, y, z));
    for (const x of [0, X]) for (const y of [0, Y]) place(edges[i++], V(x, y, 0), V(x, y, Z));
    for (const x of [0, X]) for (const z of [0, Z]) place(edges[i++], V(x, 0, z), V(x, Y, z));
    H[0].mesh.position.set(X + 0.1, Y / 2, Z / 2); H[1].mesh.position.set(X / 2, Y / 2, Z + 0.1); H[2].mesh.position.set(X / 2, Y + 0.1, Z / 2);
    S.tags(p);
    pts = [V(0, 0, Z), V(X, 0, Z), V(X, 0, 0), V(X, Y, 0)];
    place(diag, pts[0], pts[3]); diag.visible = dtag.visible = live;
    dtag.position.copy(pts[0]).lerp(pts[3], 0.75).add(V(0, 0.15, 0)); dtag.set(`d = ${sq(q(p).d)}`);
  }
  const q = ({ a, b, c }) => ({ a, b, c, V: a * b * c, S: 2 * (a * b + b * c + a * c), d: Math.sqrt(a * a + b * b + c * c), cube: +(a === b && b === c) });
  function fill(k) {
    const { a, b, c } = p; let i = 0;
    for (let y = 0; y < c; y++) for (let z = 0; z < b; z++) for (let x = 0; x < a; x++) {
      o.position.set((x + 0.5) * u, (y + 0.5) * u, (z + 0.5) * u); o.scale.setScalar(Math.max(1e-4, pop((k - y) * 1.4) * 0.9 * u)); o.updateMatrix();
      cubes.setMatrixAt(i, o.matrix); cubes.setColorAt(i++, new T.Color(y % 2 ? 0x8fa6ff : COL.a));
    }
    cubes.count = i; cubes.instanceMatrix.needsUpdate = true; cubes.instanceColor.needsUpdate = true;
  }
  const mats = F.map((f) => f.material);
  const proof = {
    async V() {
      await fade(fx, mats, 0.12); let last = -1;
      await fx.tween(0.5 + 0.25 * p.c, (k) => { const y = k * (p.c + 0.3); fill(y); if (Math.floor(y) > last && Math.floor(y) < p.c) fx.tick(++last); });
    },
    async S() {
      edges.forEach((e) => (e.visible = false)); diag.visible = dtag.visible = false;
      const X = p.a * u, Y = p.c * u, Z = p.b * u;
      fx.look(g.localToWorld(V(X / 2, 0, 0)), X + 2 * Y + 0.6, 2 * Z + 2 * Y + 0.6, 1.25, 0);
      await fx.tween(1.3, (k) => { unfold(k); F.forEach((f) => f.material.color.copy(kraft).lerp(new T.Color(PAIR[f.pair]), k * 0.55)); });
      const area = { ab: p.a * p.b, ac: p.a * p.c, bc: p.b * p.c };
      F.forEach((f, i) => { g.worldToLocal(f.getWorldPosition(f.tag.position)).y += 0.08; f.tag.set(`${area[f.pair]}`, HEX(PAIR[f.pair])); f.tag.visible = true; fx.tick(i); });
      await fx.tween(0.4, () => {});
    },
    async d() {
      await fade(fx, mats, 0.2); d1.visible = true;
      await fx.tween(0.5, (k) => place(d1, pts[0], pts[0].clone().lerp(pts[2], k))); fx.tick(0);
      t1.set(pts[0], pts[1], pts[2]); await fx.tween(0.3, (k) => (t1.material.opacity = 0.45 * k));
      await fx.tween(0.5, (k) => place(diag, pts[0], pts[0].clone().lerp(pts[3], k))); fx.tick(1);
      t2.set(pts[0], pts[2], pts[3]); await fx.tween(0.3, (k) => (t2.material.opacity = 0.45 * k)); dtag.visible = true;
    },
  };
  function unproof() {
    unfold(0); F.forEach((f) => { f.material.color.copy(kraft); f.material.opacity = 0.82; f.tag.visible = false; });
    edges.forEach((e) => (e.visible = true)); cubes.count = 0; d1.visible = false; t1.material.opacity = t2.material.opacity = 0; set(p);
  }
  const formula = (k, { a, b, c }) => ({
    V: `V = a·b·c = ${a}·${b}·${c} = ${a * b * c}`,
    S: `S = 2(ab + bc + ac) = 2(${a * b} + ${b * c} + ${a * c}) = ${2 * (a * b + b * c + a * c)}`,
    d: `d² = a² + b² + c² = ${a * a} + ${b * b} + ${c * c} = ${a * a + b * b + c * c} → d = ${sq(q({ a, b, c }).d)}`,
    c: `c = ${c}`, cube: `a = ${a}, b = ${b}, c = ${c}`,
  })[k];
  const frame = ({ a, b, c }) => ({ c: g.localToWorld(V((a * u) / 2, (c * u) / 2, (b * u) / 2)), r: (u * Math.hypot(a, b, c)) / 2 + 0.3 });
  return { ...S, u, set, q, proof, unproof, formula, frame };
}

function round(L, fx, cone) {
  const mx = L.mx, u = 2.4 / Math.max(2 * mx.r, mx.h), dir = V(1, 0, -0.85).normalize(), N = 64;
  const S = shapeBase([["r", dir], ["h", V(0, 1, 0)]], cone ? { V: pi, l: sq } : { V: pi, Sb: pi });
  const { g, H } = S, kraft = new T.Color(COL.kraft), o = new T.Object3D();
  const sideMat = gridMat(COL.kraft, 0.8);
  let side;
  if (cone) side = new T.Mesh(new T.ConeGeometry(1, 1, N, 1, true), sideMat);
  else {
    const geo = new T.BufferGeometry(), uv = [], idx = [];
    for (let i = 0; i <= N; i++) uv.push(i / N, 0, i / N, 1);
    for (let i = 0; i < N; i++) idx.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3);
    geo.setAttribute("position", new T.BufferAttribute(new Float32Array((N + 1) * 6), 3)); geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    side = new T.Mesh(geo, sideMat);
  }
  side.castShadow = side.receiveShadow = true;
  const caps = (cone ? [0] : [0, 1]).map(() => { const m = new T.Mesh(CIRC, gridMat(COL.kraft, 0.85)); m.receiveShadow = m.castShadow = true; return m; });
  const mats = [sideMat, ...caps.map((c) => c.material)];
  const rr = rod(COL.r), hr = rod(COL.h), lr = rod(COL.l, 0.03), tr = tri(COL.d);
  const ltag = label("l", HEX(COL.l)), wtag = label("", HEX(COL.b)), htag = label("", HEX(COL.h));
  const layers = new T.InstancedMesh(DISC, new T.MeshStandardMaterial({ roughness: 0.35 }), mx.h); layers.castShadow = true; layers.count = 0; layers.frustumCulled = false;
  const ghost = new T.Mesh(DISC, new T.MeshStandardMaterial({ color: COL.a, transparent: true, opacity: 0.18, depthWrite: false, side: T.DoubleSide }));
  const fillc = new T.Mesh(new T.ConeGeometry(1, 1, N), solid(COL.a)); fillc.castShadow = true;
  g.add(side, ...caps, rr, hr, lr, tr, ltag, wtag, htag, layers, ghost, fillc);
  const live = "l" in L.goal;
  let p, R, Hh, pts;
  function bend(t) {
    const a = side.geometry.attributes.position;
    for (let i = 0; i <= N; i++) {
      const s = R * (-Math.PI + (2 * Math.PI * i) / N); let x = s, z = R;
      if (t < 0.999) { const rho = R / (1 - t), al = s / rho; x = rho * Math.sin(al); z = R - rho + rho * Math.cos(al); }
      a.setXYZ(2 * i, x, 0, z); a.setXYZ(2 * i + 1, x, Hh, z);
    }
    a.needsUpdate = true; side.geometry.computeVertexNormals(); side.geometry.computeBoundingSphere();
  }
  const q = cone ? ({ r, h }) => ({ r, h, V: (r * r * h) / 3, l: Math.hypot(r, h) }) : ({ r, h }) => ({ r, h, V: r * r * h, Sb: 2 * r * h });
  function set(np) {
    p = { ...np }; R = p.r * u; Hh = p.h * u;
    if (cone) { side.scale.set(R, Hh, R); side.position.y = Hh / 2; } else bend(0);
    side.material.map.repeat.set(Math.max(1, Math.round(2 * Math.PI * p.r)), p.h);
    caps.forEach((c, i) => { c.scale.set(R, 1, R); c.position.y = i ? Hh : 0.004; c.material.map.repeat.set(2 * p.r, 2 * p.r); });
    const rim = dir.clone().multiplyScalar(R), top = V(0, Hh, 0);
    place(rr, V(0, 0.012, 0), rim); place(hr, V(), top);
    H[0].mesh.position.copy(rim).addScaledVector(dir, 0.1).setY(0.12); H[1].mesh.position.set(0, Hh + 0.12, 0);
    S.tags(p);
    pts = [V(), rim, top];
    place(lr, top, rim); lr.visible = ltag.visible = live;
    ltag.position.copy(top).lerp(rim, 0.5).add(V(0.25, 0.15, 0)); if (cone) ltag.set(`l = ${sq(q(p).l)}`);
  }
  function stack(k) {
    for (let i = 0; i < p.h; i++) {
      o.position.set(0, (i + 0.5) * u, 0); o.scale.set(R * 0.97, Math.max(1e-4, pop((k - i) * 1.4)) * u * 0.92, R * 0.97); o.updateMatrix();
      layers.setMatrixAt(i, o.matrix); layers.setColorAt(i, new T.Color(i % 2 ? 0x8fa6ff : COL.a));
    }
    layers.count = p.h; layers.instanceMatrix.needsUpdate = true; layers.instanceColor.needsUpdate = true;
  }
  const proof = cone ? {
    async l() {
      await fade(fx, mats, 0.2); tr.set(...pts); await fx.tween(0.3, (k) => (tr.material.opacity = 0.45 * k));
      lr.visible = true; await fx.tween(0.5, (k) => place(lr, pts[2], pts[2].clone().lerp(pts[1], k))); ltag.visible = true; fx.tick(1);
    },
    async V() {
      ghost.visible = true; await fx.tween(0.7, (k) => { ghost.scale.set(R, Math.max(1e-4, Hh * k), R); ghost.position.y = (Hh * k) / 2; }); fx.tick(0);
      await fade(fx, mats, 0.15); fillc.visible = true;
      await fx.tween(0.7, (k) => { const s = Math.max(1e-4, pop(k)); fillc.scale.set(R * 0.98 * s, Hh * s, R * 0.98 * s); fillc.position.y = (Hh * s) / 2; }); fx.tick(1);
    },
  } : {
    async V() {
      await fade(fx, mats, 0.12); let last = -1;
      await fx.tween(0.5 + 0.2 * p.h, (k) => { const y = k * (p.h + 0.3); stack(y); if (Math.floor(y) > last && Math.floor(y) < p.h) fx.tick(++last); });
    },
    async Sb() {
      rr.visible = hr.visible = false;
      fx.look(g.localToWorld(V(0, Hh / 2, R)), 2 * Math.PI * R + 1.8, Hh + 1, 0.2, 0);
      await fade(fx, caps.map((c) => c.material), 0);
      await fx.tween(1.3, (k) => { bend(k); sideMat.color.copy(kraft).lerp(new T.Color(COL.b), 0.55 * k); });
      wtag.position.set(0, Hh + 0.22, R); wtag.set(`2πr = ${pi(2 * p.r)}`); wtag.visible = true; fx.tick(0);
      htag.position.set(Math.PI * R + 0.4, Hh / 2, R); htag.set(`h = ${p.h}`); htag.visible = true; fx.tick(1);
      await fx.tween(0.3, () => {});
    },
  };
  function unproof() {
    mats.forEach((m) => (m.opacity = m === sideMat ? 0.8 : 0.85)); sideMat.color.copy(kraft);
    layers.count = 0; ghost.visible = fillc.visible = wtag.visible = htag.visible = false; tr.material.opacity = 0; rr.visible = hr.visible = true; set(p);
  }
  const formula = (k, { r, h }) => (cone ? {
    V: `V = ⅓πr²h = ⅓π·${r * r}·${h} = ${pi((r * r * h) / 3)}`,
    l: `l² = r² + h² = ${r * r} + ${h * h} = ${r * r + h * h} → l = ${sq(Math.hypot(r, h))}`,
  } : {
    V: `V = πr²h = π·${r * r}·${h} = ${pi(r * r * h)}`,
    Sb: `S = 2πrh = 2π·${r}·${h} = ${pi(2 * r * h)}`,
  })[k];
  const frame = ({ r, h }) => ({ c: g.localToWorld(V(0, (h * u) / 2, 0)), r: u * Math.hypot(r, h / 2) + 0.3 });
  ghost.visible = fillc.visible = wtag.visible = htag.visible = false;
  return { ...S, u, set, q, proof, unproof, formula, frame };
}

export const SHAPES = { box, cyl: (L, fx) => round(L, fx, false), cone: (L, fx) => round(L, fx, true) };
