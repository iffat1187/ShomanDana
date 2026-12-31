// The school front, its doors, the paving, plants, wheelchair, cane and exam desk. Everything here is drawn in code.
import * as THREE from '/scene/vendor/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

export const C = { wall: '#fffaf1', dado: '#cfe7f1', coral: '#f6a493', butter: '#f9d587', mint: '#a9dcc6', ground: '#b7dba0', tactile: '#f7c95c', wood: '#dcb68c', ink: '#24425a', steel: '#c3ccd3' };
const mat = (color, roughness = 0.85, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
const M = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, mat(v)]));
M.wall.emissive.set('#ffe9cf'); M.wall.emissiveIntensity = 0.16; M.steel = mat(C.steel, 0.3, { metalness: 0.75 }); M.rubber = mat('#4b5963', 0.7); M.white = mat('#ffffff', 0.6);

// Normal maps, worked out from small height pictures: they give flat walls, slabs, wood and bark a surface that catches light.
const N = 256, dice = Array.from({ length: 4096 }, (_, i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); });
/** Smooth noise that repeats after `a` cells across and `b` cells down. */
function wave(u, v, a, b, seed = 0) {
  const x = u * a, y = v * b, i = Math.floor(x), j = Math.floor(y), s = (t) => t * t * (3 - 2 * t), f = s(x - i), g = s(y - j), at = (p, q) => dice[(((p + a) % a) * 57 + ((q + b) % b) * 131 + seed * 977) % 4096];
  return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
}
function relief(height, strength, across = 1, down = 1) {
  const h = new Float32Array(N * N), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), d = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = height(x / N, y / N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)]) * strength, dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * strength, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
    d.data[i] = (-dx / l) * 127 + 128; d.data[i + 1] = (dy / l) * 127 + 128; d.data[i + 2] = (1 / l) * 127 + 128; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(across, down); t.anisotropy = 8; return t;
}
const PLASTER = (u, v) => wave(u, v, 7, 7) * 0.9 + wave(u, v, 19, 19, 1) * 0.5 + wave(u, v, 53, 53, 2) * 0.28;
const GRAIN = (u, v) => wave(u, v, 34, 3) * 0.8 + wave(u, v, 90, 5, 3) * 0.45;
const SLABS = (u, v) => { const e = Math.min(u % 0.5, 0.5 - (u % 0.5), v % 0.5, 0.5 - (v % 0.5)); return Math.min(1, e / 0.014) * 1.6 + wave(u, v, 23, 23) * 0.35 + wave(u, v, 71, 71, 4) * 0.22; };
const grain = relief(GRAIN, 1.5), grainAcross = relief((u, v) => GRAIN(v, u), 1.5);
M.wall.normalMap = relief(PLASTER, 1.15, 0.8, 0.8); M.dado.normalMap = relief(PLASTER, 0.8, 2, 1);

function box(w, h, d, m, x = 0, y = 0, z = 0, r = 0) {
  const g = r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d);
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o;
}
function tube(points, r, m, closed = false) {
  const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed, 'catmullrom', 0.15), 32, r, 8, closed), m);
  o.castShadow = true; return o;
}
function sign(text, bg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 512, 160);
  g.fillStyle = C.ink; g.font = '700 88px Baloo, "Baloo Da 2", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 88);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const o = box(0.78, 0.245, 0.03, M.white, 0, 0, 0, 0.01);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.21), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })); f.position.z = 0.0165; o.add(f); return o;
}
/** One leaf of a panelled door. Its hinge is at x = 0. */
function leaf(m, w = 0.5, h = 2.1) {
  m = m.clone(); m.normalMap = grain; m.roughness = 0.62; const g = new THREE.Group(); g.add(box(w - 0.01, h, 0.045, m, w / 2, h / 2));
  const deep = m.clone(); deep.color.multiplyScalar(0.93);
  for (const [y, ph] of [[0.5, 0.72], [1.45, 0.98]]) for (const z of [0.026, -0.026]) g.add(box(w - 0.17, ph, 0.012, deep, w / 2, y, z, 0.004));
  for (const z of [0.05, -0.05]) g.add(tube([[w - 0.07, 0.98, z * 0.5], [w - 0.07, 1.0, z * 1.5], [w - 0.07, 1.14, z * 1.5], [w - 0.07, 1.16, z * 0.5]], 0.009, M.steel));
  return g;
}
const DOOR_W = 1.0, DOOR_H = 2.12, WALL_Z = -1.25;
export const DOORS = [0.05, 1.55, 3.05];

/** Lights that only burn in the evening, and what glows with them. */
export const evening = { lights: [], bulb: mat('#fff4dc', 0.5, { emissive: '#ffd48a', emissiveIntensity: 0 }), room: null, wall: M.wall };
function lamp(g, x, power) {
  const y = DOOR_H + 0.62, z = WALL_Z + 0.16; g.add(tube([[x, y + 0.02, WALL_Z], [x, y + 0.07, WALL_Z + 0.08], [x, y + 0.03, z]], 0.01, M.steel));
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.09, 28, 1, true), M.mint); shade.material = M.mint.clone(); shade.material.side = THREE.DoubleSide; shade.position.set(x, y, z); g.add(shade);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.036, 18, 12), evening.bulb); b.position.set(x, y - 0.03, z); g.add(b);
  const l = new THREE.PointLight('#ffc77d', 0, 5.5, 1.7); l.position.set(x, y - 0.1, z + 0.55); l.userData.power = power; g.add(l); evening.lights.push(l);
}
export function school() {
  const g = new THREE.Group();
  const s = new THREE.Shape(); s.moveTo(-0.85, 0); s.lineTo(9, 0); s.lineTo(9, 3.05); s.lineTo(-0.85, 3.05); s.closePath();
  for (const x of DOORS) { const h = new THREE.Path(); h.moveTo(x - 0.5, 0); h.lineTo(x - 0.5, DOOR_H); h.lineTo(x + 0.5, DOOR_H); h.lineTo(x + 0.5, 0); h.closePath(); s.holes.push(h); }
  const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }), M.wall); wall.position.z = WALL_Z - 0.2; wall.receiveShadow = wall.castShadow = true; g.add(wall);
  const edges = [-0.85, ...DOORS.flatMap((x) => [x - 0.58, x + 0.58]), 9];
  for (let i = 0; i < edges.length; i += 2) { const w = edges[i + 1] - edges[i]; g.add(box(w, 0.92, 0.02, M.dado, edges[i] + w / 2, 0.46, WALL_Z + 0.01)); g.add(box(w, 0.035, 0.035, M.white, edges[i] + w / 2, 0.935, WALL_Z + 0.015)); }
  // roof edge
  g.add(box(10.4, 0.1, 0.72, M.white, 4.1, 3.1, WALL_Z + 0.1)); g.add(box(10.5, 0.16, 0.05, M.mint, 4.1, 3.08, WALL_Z + 0.48));
  const looks = [[M.coral, 'আসন পূর্ণ', '#fde4dd'], [M.butter, 'এখন বন্ধ', '#fdf0cf'], [M.mint, 'স্বাগতম', '#dcf3e8']];
  DOORS.forEach((x, i) => {
    const [m, text, bg] = looks[i], open = i === 2 ? 1.95 : 0;
    for (const [dx, w, h, y] of [[-0.54, 0.09, DOOR_H + 0.09, (DOOR_H + 0.09) / 2], [0.54, 0.09, DOOR_H + 0.09, (DOOR_H + 0.09) / 2], [0, 1.17, 0.09, DOOR_H + 0.045]]) g.add(box(w, h, 0.09, M.white, x + dx, y, WALL_Z + 0.03, 0.008));
    const a = leaf(m), b = leaf(m); a.position.set(x - 0.5, 0.01, WALL_Z - 0.03); b.position.set(x + 0.5, 0.01, WALL_Z - 0.03); b.scale.x = -1;
    a.rotation.y = -open; b.rotation.y = open; g.add(a, b);
    const p = sign(text, bg); p.position.set(x, DOOR_H + 0.27, WALL_Z + 0.03); g.add(p);
  });
  // the room behind the open door
  const x = DOORS[2], room = new THREE.Group(), warm = new THREE.MeshStandardMaterial({ color: '#fff1cf', roughness: 1, emissive: '#ffe3a6', emissiveIntensity: 0.42, side: THREE.BackSide });
  const r = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3, 3), warm); r.position.set(x, 1.49, WALL_Z - 1.72); room.add(r);
  room.add(box(1.7, 0.95, 0.04, mat('#5f8f80'), x + 0.1, 1.5, WALL_Z - 3.1)); room.add(box(1.8, 0.05, 0.05, M.wood, x + 0.1, 1.0, WALL_Z - 3.08));
  room.add(box(0.9, 0.04, 0.4, M.wood, x - 0.35, 0.62, WALL_Z - 2.1)); room.add(box(0.05, 0.6, 0.36, M.wood, x - 0.7, 0.31, WALL_Z - 2.1)); room.add(box(0.05, 0.6, 0.36, M.wood, x, 0.31, WALL_Z - 2.1));
  g.add(box(9.85, 0.012, 3.3, mat('#efdcc0'), 4.07, 0, WALL_Z - 1.62)); // indoor floor
  g.add(room); evening.room = warm;
  DOORS.forEach((d, i) => lamp(g, d, i === 2 ? 3.4 : 2));
  const glow = new THREE.PointLight('#ffcf8a', 0, 7, 1.5); glow.position.set(x, 1.75, WALL_Z - 0.35); glow.userData.power = 7; g.add(glow); evening.lights.push(glow);
  // a gentle ramp at the open door
  const w = new THREE.Shape(); w.moveTo(0, 0); w.lineTo(0.62, 0); w.lineTo(0, 0.07); w.closePath();
  const ramp = new THREE.Mesh(new THREE.ExtrudeGeometry(w, { depth: 1.5, bevelEnabled: false }), mat('#e9dfce')); ramp.rotation.y = -Math.PI / 2; ramp.position.set(x + 0.75, 0, WALL_Z + 0.02); ramp.receiveShadow = true; g.add(ramp);
  return g;
}

/** Raised yellow paving that a cane can follow, from the left edge to the open door. */
export function paving() {
  const g = new THREE.Group(), z = 0.92, end = DOORS[2] - 0.55, tiles = [], bars = [], dots = [];
  for (let x = end - 0.3; x > -9; x -= 0.3) { tiles.push([x, z]); for (const d of [-0.1, -0.035, 0.035, 0.1]) bars.push([x, z + d, 0]); }
  for (let zz = z - 0.3; zz > WALL_Z + 0.75; zz -= 0.3) { tiles.push([end, zz]); for (const d of [-0.1, -0.035, 0.035, 0.1]) bars.push([end + d, zz, 1]); }
  tiles.push([end, z]); for (let i = 0; i < 25; i++) dots.push([end - 0.11 + (i % 5) * 0.055, z - 0.11 + Math.floor(i / 5) * 0.055]);
  const put = (geo, m, list, y) => { const o = new THREE.InstancedMesh(geo, m, list.length), k = new THREE.Object3D(); list.forEach(([x, zz, t], i) => { k.position.set(x, y, zz); k.rotation.y = t ? Math.PI / 2 : 0; k.updateMatrix(); o.setMatrixAt(i, k.matrix); }); o.receiveShadow = true; g.add(o); };
  put(new THREE.BoxGeometry(0.294, 0.012, 0.294), M.tactile, tiles, 0.004);
  put(new RoundedBoxGeometry(0.25, 0.012, 0.022, 2, 0.005), M.tactile, bars, 0.013);
  put(new THREE.SphereGeometry(0.014, 10, 6), M.tactile, dots, 0.011);
  return g;
}

/** Joined slabs for the walkway in front of the school. */
export function walkway() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#f6eddf'; g.fillRect(0, 0, 256, 256);
  for (const [x, y, w, h, f] of [[0, 0, 128, 128, '#f8f0e4'], [128, 0, 128, 128, '#f2e8d8'], [0, 128, 128, 128, '#f1e7d8'], [128, 128, 128, 128, '#f7efe2']]) { g.fillStyle = f; g.fillRect(x, y, w, h); g.strokeStyle = '#d9ccb8'; g.lineWidth = 2.5; g.strokeRect(x, y, w, h); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(20, 2.2); t.anisotropy = 8;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(24, 2.64), new THREE.MeshStandardMaterial({ map: t, normalMap: relief(SLABS, 2.2, 20, 2.2), roughness: 0.92 })); o.rotation.x = -Math.PI / 2; o.position.set(0, 0.003, 0.07); o.receiveShadow = true;
  const kerb = box(24, 0.05, 0.07, mat('#e9dfcd'), 0, 0.012, 1.42, 0.01), k = new THREE.Group(); k.add(o, kerb); return k;
}
/** Grass that sways: bent blades in patches given as [x0, x1, z0, z1, how many]. */
export function grass(patches) {
  const total = patches.reduce((n, p) => n + p[4], 0), geo = new THREE.BufferGeometry(), wind = { value: 0 };
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.36, 0.5, 0.1, 0.36, 0.5, 0.1, 0, 1, 0.36], 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0.2, 0, 1, 0.2, 0, 1, 0.2, 0, 1, 0.2, 0, 1, 0.2], 3)); geo.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { s.uniforms.wind = wind; s.vertexShader = `uniform float wind;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 at = instanceMatrix[3].xyz; transformed.x += position.y * position.y * (sin(wind * 1.7 + at.x * 1.4 + at.z) * 0.9 + sin(wind * 3.1 + at.x * 4.0) * 0.35);').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  const o = new THREE.InstancedMesh(geo, m, total), k = new THREE.Object3D(), c = new THREE.Color(); let i = 0;
  for (const [x0, x1, z0, z1, n] of patches) for (let j = 0; j < n; j++, i++) { k.position.set(x0 + rnd() * (x1 - x0), 0, z0 + rnd() * (z1 - z0)); k.rotation.y = (rnd() - 0.5) * 2.4; const h = 0.06 + rnd() * 0.075; k.scale.set(0.013 + rnd() * 0.008, h, h); k.updateMatrix(); o.setMatrixAt(i, k.matrix); o.setColorAt(i, c.set(['#a9d58c', '#97c97f', '#bbe09b', '#88be78'][Math.floor(rnd() * 4)])); }
  o.receiveShadow = true; o.frustumCulled = false; o.userData.wind = wind; return o;
}
/** Small daisies in the grass. */
export function daisies(x0, x1, z0, z1, n) {
  const g = new THREE.Group(), k = new THREE.Object3D(), a = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 10, 5), M.white, n), b = new THREE.InstancedMesh(new THREE.SphereGeometry(0.009, 8, 6), M.tactile, n);
  for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), y = 0.1 + rnd() * 0.04; k.position.set(x, y, z); k.scale.set(1, 0.35, 1); k.updateMatrix(); a.setMatrixAt(i, k.matrix); k.position.y += 0.007; k.scale.setScalar(1); k.updateMatrix(); b.setMatrixAt(i, k.matrix); }
  g.add(a, b); return g;
}

const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
/** Many small leaves around a few centres. */
function leaves(centres, count, size, hues) {
  const L = new THREE.Shape(); L.moveTo(-size / 2, 0); L.quadraticCurveTo(-size * 0.1, size * 0.34, size / 2, 0); L.quadraticCurveTo(-size * 0.1, -size * 0.34, -size / 2, 0); const geo = new THREE.ShapeGeometry(L, 3); geo.computeVertexNormals();
  const o = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide }), count), k = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const [x, y, z, r] = centres[i % centres.length], a = rnd() * 6.283, b = Math.acos(2 * rnd() - 1), q = r * (0.72 + 0.3 * rnd());
    k.position.set(x + q * Math.sin(b) * Math.cos(a), y + q * Math.cos(b) * 0.8, z + q * Math.sin(b) * Math.sin(a)); k.rotation.set(rnd() * 6.3, rnd() * 6.3, rnd() * 6.3); k.scale.setScalar(0.7 + rnd() * 0.6); k.updateMatrix(); o.setMatrixAt(i, k.matrix);
    c.set(hues[Math.floor(rnd() * hues.length)]).multiplyScalar(0.8 + 0.3 * Math.max(0, Math.cos(b))); o.setColorAt(i, c);
  }
  o.castShadow = o.receiveShadow = true; return o;
}
export function tree(x, z, s = 1) {
  const g = new THREE.Group(), bark = mat('#b99c80', 0.95, { normalMap: relief((u, v) => wave(u, v, 6, 26) + wave(u, v, 12, 60, 5) * 0.5, 4, 6, 1) });
  for (const [p, r] of [[[[0, 0, 0], [0.05, 0.9, 0], [-0.04, 1.7, 0.03], [0.02, 2.3, 0]], 0.1], [[[0, 1.5, 0], [0.35, 2.0, 0.1], [0.65, 2.5, 0.1]], 0.05], [[[0, 1.6, 0], [-0.35, 2.1, -0.05], [-0.6, 2.6, 0]], 0.05]]) g.add(tube(p, r, bark));
  g.add(leaves([[0, 3.05, 0, 0.75], [0.7, 2.75, 0.15, 0.6], [-0.7, 2.8, 0, 0.62], [0.2, 2.6, 0.5, 0.5], [-0.25, 3.45, -0.1, 0.5]], 9500, 0.115, ['#9ccf9a', '#84c08c', '#b4dca0', '#a5d3a6']));
  g.position.set(x, 0, z); g.scale.setScalar(s); return g;
}
export function pot(x, z, m, flower) {
  const g = new THREE.Group(), o = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.165, 0.27], [0.185, 0.27], [0.185, 0.31], [0.15, 0.31], [0.14, 0.26], [0, 0.26]].map((p) => new THREE.Vector2(...p)), 28), M[m]); o.castShadow = o.receiveShadow = true;
  g.add(o, leaves([[0, 0.47, 0, 0.19], [0.07, 0.56, 0.05, 0.13], [-0.08, 0.55, 0, 0.13]], 520, 0.085, ['#8fc795', '#a7d6a1', '#79b886']));
  if (flower) { const f = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.028, 1), mat(flower, 0.9), 16), k = new THREE.Object3D(); for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, r = 0.2 * Math.sqrt(rnd()); k.position.set(Math.cos(a) * r, 0.62 + rnd() * 0.08 - r * 0.3, Math.sin(a) * r); k.scale.setScalar(0.8 + rnd() * 0.5); k.updateMatrix(); f.setMatrixAt(i, k.matrix); } f.castShadow = true; g.add(f); }
  g.position.set(x, 0, z); return g;
}

export const WHEEL = { r: 0.29, x: 0.265, z: -0.06 };
/** Seat is `seat` metres high; the child faces +z. */
export function wheelchair(seat) {
  const g = new THREE.Group(), frame = mat('#7fc0d8', 0.35, { metalness: 0.35 }), cloth = mat('#58717f', 0.9); g.wheels = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(), add = (r, t, m) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, t, 12, 56), m); o.rotation.y = Math.PI / 2; o.castShadow = true; w.add(o); return o; };
    add(WHEEL.r - 0.013, 0.013, M.rubber); add(WHEEL.r - 0.032, 0.007, M.steel); add(WHEEL.r - 0.045, 0.006, M.steel).position.x = s * 0.028;
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, o = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, WHEEL.r - 0.03, 4), M.steel); o.position.set(0, Math.cos(a) * (WHEEL.r - 0.03) / 2, Math.sin(a) * (WHEEL.r - 0.03) / 2); o.rotation.x = a; w.add(o); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.05, 16), M.steel); hub.rotation.z = Math.PI / 2; w.add(hub);
    w.position.set(s * WHEEL.x, WHEEL.r, WHEEL.z); g.add(w); g.wheels.push(w);
    const x = s * 0.205;
    g.add(tube([[x, seat + 0.42, -0.24], [x, seat + 0.36, -0.2], [x, seat, -0.17], [x, seat - 0.02, 0.2], [x, seat - 0.12, 0.29], [x * 0.85, 0.12, 0.37]], 0.012, frame));
    g.add(tube([[x, seat + 0.42, -0.24], [x, seat + 0.425, -0.32]], 0.016, M.rubber));
    g.add(tube([[x, seat - 0.02, -0.16], [x, WHEEL.r, -0.06], [x, 0.17, 0.19]], 0.01, frame));
    g.add(tube([[x, seat + 0.0, 0.12], [x, seat + 0.17, 0.1], [x, seat + 0.18, -0.12], [x, seat + 0.15, -0.19]], 0.009, frame)); g.add(box(0.035, 0.022, 0.22, cloth, x, seat + 0.195, -0.02, 0.009));
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.013, 10, 24), M.rubber); c.rotation.y = Math.PI / 2; c.position.set(x, 0.066, 0.2); c.castShadow = true; g.add(c); g.add(tube([[x, 0.066, 0.2], [x, 0.17, 0.19]], 0.008, M.steel));
    g.add(box(0.13, 0.012, 0.17, M.rubber, s * 0.085, 0.105, 0.41, 0.005));
  }
  g.add(box(0.4, 0.035, 0.4, cloth, 0, seat - 0.02, 0.0, 0.015)); const back = box(0.4, 0.36, 0.025, cloth, 0, seat + 0.2, -0.2, 0.01); back.rotation.x = -0.09; g.add(back);
  return g;
}

/** A white cane, one metre long along -y, with a red end. */
export function cane(length) {
  const g = new THREE.Group(), cyl = (r, h, m, y) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, h, 12), m); o.position.y = y; o.castShadow = true; g.add(o); };
  cyl(0.0085, length - 0.36, M.white, -(length - 0.36) / 2 - 0.12); cyl(0.0088, 0.22, mat('#ee6a5b', 0.6), -length + 0.13); cyl(0.013, 0.2, M.rubber, -0.05);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 10), M.white); tip.position.y = -length + 0.01; g.add(tip); return g;
}

export function desk() {
  const g = new THREE.Group(), wood = mat('#e6c49c', 0.6, { normalMap: grainAcross });
  g.add(box(1.7, 0.04, 0.62, wood, 0, 0.71, 0, 0.012)); for (const x of [-0.76, 0.76]) for (const z of [-0.24, 0.24]) g.add(box(0.05, 0.69, 0.05, wood, x, 0.345, z, 0.008));
  g.add(box(1.5, 0.09, 0.025, wood, 0, 0.64, 0.24));
  const paper = (x, z, r, lines) => {
    const c = document.createElement('canvas'); c.width = 420; c.height = 594; const k = c.getContext('2d'); k.fillStyle = '#fffefa'; k.fillRect(0, 0, 420, 594); k.fillStyle = C.ink;
    k.font = '600 30px Hind, "Hind Siliguri", sans-serif'; k.textAlign = 'center'; k.fillText(lines ? 'প্রশ্নপত্র' : 'উত্তরপত্র', 210, 60); k.globalAlpha = lines ? 0.55 : 0.4;
    for (let i = 0; i < (lines ? 15 : 9); i++) k.fillRect(48, 104 + i * 30, 320 * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.3))), lines ? 7 : 4);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const o = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.297), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); o.rotation.set(-Math.PI / 2, 0, r + Math.PI); o.position.set(x, 0.733, z); o.receiveShadow = true; g.add(o);
  };
  paper(-0.32, -0.1, 0.06, true); paper(0.25, -0.1, -0.08, false); paper(0.58, -0.06, -0.2, true);
  return g;
}
/** An open braille book. The dots are real bumps. */
export function braille() {
  const g = new THREE.Group(), page = mat('#fffaf0', 0.9), cover = mat('#7fb6cf', 0.7), dots = []; g.add(box(0.5, 0.012, 0.32, cover, 0, 0.006, 0, 0.005));
  for (const s of [-1, 1]) { g.add(box(0.235, 0.016, 0.3, page, s * 0.12, 0.018, 0, 0.004)); for (let r = 0; r < 11; r++) for (let c = 0; c < 13; c++) { if (r % 4 === 3 && c > 7) continue; for (let d = 0; d < 6; d++) if (rnd() > 0.5) dots.push([s * 0.12 - 0.095 + c * 0.0155 + (d % 2) * 0.0055, -0.125 + r * 0.0245 + Math.floor(d / 2) * 0.0055]); } }
  const o = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0024, 8, 5), mat('#e3d3b2', 0.8), dots.length), k = new THREE.Object3D(); dots.forEach(([x, z], i) => { k.position.set(x, 0.0262, z); k.updateMatrix(); o.setMatrixAt(i, k.matrix); }); o.castShadow = true; g.add(o); return g;
}
export function stool(x, z, h = 0.45) { const g = new THREE.Group(), wood = mat('#e6c49c', 0.6, { normalMap: grainAcross }); g.add(box(0.42, 0.035, 0.38, wood, 0, h - 0.018, 0, 0.012)); for (const a of [-0.17, 0.17]) for (const b of [-0.15, 0.15]) g.add(box(0.035, h - 0.03, 0.035, wood, a, (h - 0.03) / 2, b, 0.006)); g.position.set(x, 0, z); return g; }
export function pen() { const g = new THREE.Group(); const o = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.13, 10), mat('#ee7d6c', 0.4)); o.position.y = 0.03; const t = new THREE.Mesh(new THREE.ConeGeometry(0.0045, 0.016, 10), M.steel); t.rotation.x = Math.PI; t.position.y = -0.043; g.add(o, t); g.traverse((q) => { q.castShadow = true; }); return g; }
