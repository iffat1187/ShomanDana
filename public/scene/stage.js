// Two small films made with the same renderer: the walk to the open door, and the exam desk.
import * as THREE from '/scene/vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/environments/RoomEnvironment.js';
import { Person } from './people.js';
import * as S from './set.js';
import { Effects } from './fx.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (t) => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

let renderer, env, effects;
export function makeRenderer() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  effects = new Effects(renderer);
  return renderer;
}

function world(sun, target, span) {
  const s = new THREE.Scene(); s.environment = env; s.environmentIntensity = 0.3;
  const hemi = new THREE.HemisphereLight('#e9f5ff', '#f6e3cc', 0.95); s.add(hemi);
  const l = new THREE.DirectionalLight('#ffedd0', 3.3); l.position.copy(sun).add(target); l.target.position.copy(target); s.add(l, l.target);
  l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.radius = (23.5 * 0.042) / (2 * span); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02;
  Object.assign(l.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.5, far: 24 });
  s.userData.sun = l;
  // Day or evening. `extra` holds the lamps that belong to this scene.
  s.userData.mood = (dark, lamps = []) => {
    hemi.color.set(dark ? '#8fcfd0' : '#e9f5ff'); hemi.groundColor.set(dark ? '#3f5450' : '#f6e3cc'); hemi.intensity = dark ? 0.7 : 0.62;
    l.color.set(dark ? '#c4e6ea' : '#ffedd0'); l.intensity = dark ? 1.7 : 3.9; s.environmentIntensity = dark ? 0.1 : 0.26;
    s.fog?.color.set(dark ? '#183f44' : '#e6f4fb'); lamps.forEach((p) => { p.intensity = dark ? p.userData.power : 0; });
  };
  return s;
}

/** Hands on the wheel rims, pushing while the chair moves. */
function seatBoy(boy) {
  boy.play('sit', { from: 1 }); boy.mixer.update(0.001); boy.root.updateMatrixWorld(true);
  const hip = boy.root.worldToLocal(boy.bones.Pelvis.getWorldPosition(V(0, 0, 0))), seat = 0.43, chair = S.wheelchair(seat);
  boy.root.children[0].position.y += seat + 0.075 - hip.y; boy.root.children[0].position.z -= 0.06;
  boy.root.add(chair); boy.chair = chair; boy.push = 0; boy.rolling = 0;
  boy.after.push((p) => {
    const phase = p.push % 1, stroke = phase < 0.45 ? ease(phase / 0.45) : 1 - ease((phase - 0.45) / 0.55), lift = phase < 0.45 ? 0 : Math.sin(((phase - 0.45) / 0.55) * Math.PI) * 0.05;
    p.turn('Spine1', V(1, 0, 0), p.rolling * (0.05 + stroke * 0.13)); // the back helps with each push
    p.root.updateMatrixWorld(true);
    const a = -0.3 + p.rolling * stroke * 1.1, r = S.WHEEL.r - 0.012 + lift * p.rolling, q = p.root.quaternion;
    for (const [side, s] of [['L', 1], ['R', -1]]) {
      const along = V(0, -Math.sin(a), Math.cos(a)), out = V(0, Math.cos(a), Math.sin(a)); // along the rim, and away from the hub
      const palm = V(-s * 0.45, 0, 0).addScaledVector(out, -1), rim = V(s * (S.WHEEL.x + 0.016), S.WHEEL.r, S.WHEEL.z).addScaledVector(out, r);
      const wrist = rim.addScaledVector(along, -0.075).addScaledVector(out, 0.008).add(V(s * 0.012, 0, 0));
      p.reach(side, p.root.localToWorld(wrist), V(s * 0.55, -0.1, -1).applyQuaternion(q));
      p.orient(side, along.addScaledVector(out, 0.12).applyQuaternion(q), palm.applyQuaternion(q));
      const open = 1 - Math.min(1, lift * p.rolling * 14); p.grip(side, [12, 22, 18], [34 * open + 6, 46 * open + 6, 26 * open], [40 * open + 6, 52 * open + 6, 30 * open]);
    }
  });
}

/** Right hand holds a cane whose tip sweeps the paving: index finger along the shaft, the others closed around it. */
function giveCane(girl) {
  const stick = S.cane(1.04); girl.stick = stick; girl.sweep = 0; girl.t = 0;
  girl.after.push((p, dt) => {
    p.t += dt; p.root.updateMatrixWorld(true);
    const q = p.root.quaternion, swing = Math.sin(p.t * 4.19) * 0.2 * p.sweep;
    const wrist = V(-0.15 + swing * 0.12, 0.87, 0.22), tip = V(-0.09 + swing, 0.02, 0.9), shaft = tip.clone().sub(wrist).normalize();
    p.reach('R', p.root.localToWorld(wrist.clone()), V(-0.7, -0.6, -0.6).applyQuaternion(q));
    p.orient('R', shaft.clone().add(V(0, 0.3, 0.05)).applyQuaternion(q), V(1, -0.25, 0).applyQuaternion(q));
    p.grip('R', [18, 26, 20], [16, 12, 6], [58, 74, 44]);
    const hold = p.bones.RFinger1.getWorldPosition(V(0, 0, 0)).lerp(p.bones.RFinger3.getWorldPosition(V(0, 0, 0)), 0.35).add(V(0.021, -0.004, 0).applyQuaternion(q)), end = p.root.localToWorld(tip), dir = end.clone().sub(hold).normalize();
    stick.position.copy(hold).addScaledVector(dir, 0.012); stick.scale.y = end.distanceTo(stick.position) / 1.04; // the tip always meets the ground
    stick.quaternion.setFromUnitVectors(V(0, -1, 0), dir);
  });
  return stick;
}

export async function doorScene(progress = () => {}) {
  // The place is a still picture made with this same camera, so only the people, their shadows and their light are live.
  const s = world(V(-3.6, 6.4, 5.2), V(1.0, 0.6, 0.4), 5.4), cam = new THREE.PerspectiveCamera(1, 1, 0.1, 60);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 12), new THREE.ShadowMaterial({ opacity: 0.42, color: '#1a2024' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  const lamp = new THREE.PointLight('#ffb877', 0, 9, 1.6); lamp.position.set(2.7, 2.5, -2.4); lamp.userData.power = 26; s.add(lamp);

  const names = ['girl', 'mother', 'teacher', 'boy', 'boy2']; let done = 0;
  const [girl, mother, teacher, boy, friend] = await Promise.all(names.map((n) => Person.load(n).then((p) => { progress(++done / names.length); return p; })));
  const all = [girl, mother, teacher, boy, friend]; all.forEach((p) => s.add(p.root));
  s.add(giveCane(girl)); seatBoy(boy);
  // The friend waves with one hand until the others arrive.
  friend.hi = 0; friend.after.push((p) => {
    if (p.hi < 0.01) return;
    p.root.updateMatrixWorld(true); const q = p.root.quaternion, side = Math.sin(t * 5) * 0.05 * p.hi, u = p.hi;
    p.reach('R', p.root.localToWorld(V(-0.24 - 0.1 * u + side, 0.72 + 0.72 * u, 0.06 + 0.1 * u)), V(-1, -1, -0.2).applyQuaternion(q));
    p.orient('R', V(-0.1 + side * 3, -1 + 2 * u + 0.01, 0.35 * Math.sin(u * Math.PI)).applyQuaternion(q), V(0.6 * (1 - u) + 0.1, 0, u + 0.05).applyQuaternion(q)); p.grip('R', [4, 6, 4], [6, 8, 6], [6, 8, 6]);
  });

  const END = 6.6, SLOW = 1.1, speed = 0.8, W = Math.PI / 2, pace = { girl: speed / 0.731 / girl.size, mother: speed / 0.891 }; let t = 0, stage = -1;
  function restart() {
    t = 0; stage = 0;
    girl.play('walk', { fade: 0, speed: pace.girl }); mother.play('walk', { fade: 0, speed: pace.mother, from: 0.7 });
    teacher.at(2.78, -0.52, -0.42).play('idle', { fade: 0 }); friend.at(0.93, -0.3, -0.35).play('idle', { fade: 0, from: 3 });
  }
  function pose() {
    // A steady walk that slows over the last second, with the steps slowing too, so no foot slides.
    const left = Math.max(0, END - t), dist = left > SLOW ? speed * (left - SLOW / 2) : (speed * left * left) / (2 * SLOW), turn = ease(clamp((t - END + 0.9) / 1.7));
    if (stage < 2) for (const [p, n] of [[girl, 'girl'], [mother, 'mother']]) p.now.timeScale = pace[n] * clamp(left / SLOW, 0.4, 1);
    girl.at(1.5 - dist, 0.86, W - turn * 0.72); mother.at(0.32 - dist, 0.25, W - turn * 0.8); girl.sweep = 1 - turn;
    const go = ease(clamp((t - 0.4) / 5.6)), far = 1.7 * (1 - go); boy.at(3.6 + far * 0.94, 0.86 + far * 0.3, -0.62 - 0.6 * (1 - ease(clamp((t - 4.2) / 2))));
    boy.rolling = ease(clamp((5.7 - t) / 0.9)) * ease(clamp((t - 0.3) / 0.6)); boy.push = t * 0.72; boy.chair.wheels.forEach((w) => { w.rotation.x = (1.7 - far) / S.WHEEL.r; });
    friend.hi = ease(clamp((t - 0.5) / 0.9)) * ease(clamp((END + 1.6 - t) / 0.9));
    const at = (n, time, f) => { if (stage === n && t >= time) { stage++; f(); } };
    at(0, 2.2, () => teacher.play('wave', { once: true, fade: 1 })); at(1, END - 0.6, () => { girl.play('idle', { fade: 0.8 }); mother.play('idle', { fade: 0.8, from: 1.5 }); }); at(2, END + 0.2, () => teacher.play('talk', { fade: 0.8 }));
  }
  const point = new THREE.Vector2(9, 9);
  restart(); if (still) { t = END + 2; stage = 3; pose(); girl.play('idle', { fade: 0 }); mother.play('idle', { fade: 0, from: 1.5 }); }
  return {
    scene: s, cam, people: { girl, mother, teacher, boy, friend }, restart, point,
    mood(dark) { s.userData.mood(dark, [lamp]); s.userData.sun.intensity = dark ? 0.55 : 3.4; floor.material.opacity = dark ? 0.3 : 0.42; },
    step(dt) { t += dt; pose(); all.forEach((p) => {
      const free = t > END + 0.6 && point.x < 5, h = V(p.root.position.x, 1.35, p.root.position.z).project(cam);
      if (free) p.lookTo.set(clamp((point.x - h.x) * 0.55, -0.5, 0.5), clamp(-(point.y - h.y) * 0.3, -0.2, 0.25)); else p.lookTo.set(0, 0);
      p.update(dt); }); },
    seek(x) { while (t < x) this.step(1 / 30); },
    /** Cuts the same window out of the view that CSS `cover` cuts out of the picture (1600 by 760, held at 74% and the bottom). */
    frame(w, h) {
      const P = 1600 / 760, fw = Math.max(w, h * P), fh = fw / P, shift = 0.03 * fw;
      cam.fov = (2 * Math.atan(0.442 / P) * 180) / Math.PI; cam.aspect = P; cam.position.set(-0.6, 1.6, 12.7); cam.lookAt(-0.6, 1.6, 0);
      cam.setViewOffset(fw, fh, (fw - w) * 0.74, fh - h - shift, w, h);
    },
  };
}

export async function deskScene() {
  const s = world(V(-2.6, 4.4, 3.6), V(0, 0.8, 0), 2.6), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 40);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3.4, 72), new THREE.ShadowMaterial({ opacity: 0.16, color: '#7a5a34' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  const table = S.desk(); table.position.z = 0.34; s.add(table, S.stool(-0.36, -0.24, 0.47), S.stool(0.36, -0.24, 0.45));
  const [girl, scribe] = await Promise.all([Person.load('girl'), Person.load('boy2')]); s.add(girl.root, scribe.root);
  girl.at(-0.36, -0.2, 0.22).play('sit'); scribe.at(0.36, -0.2, -0.16).play('sit');
  for (const [p, seat] of [[girl, 0.57], [scribe, 0.57]]) { p.mixer.update(0.001); p.root.updateMatrixWorld(true); const y = p.bones.Pelvis.getWorldPosition(V(0, 0, 0)).y; p.root.children[0].position.y += (seat - y) / p.size; }
  const lampLight = new THREE.PointLight('#ffcf90', 0, 6, 1.6); lampLight.position.set(0.1, 2.1, 1.1); lampLight.userData.power = 7; s.add(lampLight);
  const pen = S.pen(); s.add(pen); let t = 0;
  scribe.after.push((p) => {
    p.root.updateMatrixWorld(true);
    const line = (t * 0.35) % 1, on = Math.sin(t * 0.7) > -0.5 ? 1 : 0.15, back = line > 0.9 ? 1 - (line - 0.9) * 10 : line / 0.9;
    const nib = V(0.2 + ease(back) * 0.09 + Math.sin(t * 9) * 0.004 * on, 0.734 + Math.abs(Math.sin(t * 7)) * 0.003 * on, 0.27 + Math.cos(t * 11) * 0.004 * on);
    p.reach('R', nib.clone().add(V(-0.045, 0.062, -0.105)), V(-0.9, -0.5, -0.3)); p.orient('R', V(0.42, -0.38, 0.86), V(0.55, -0.85, 0)); p.grip('R', [24, 24, 26], [46, 40, 18], [58, 62, 34]);
    const hold = p.bones.RFinger12.getWorldPosition(V(0, 0, 0)).lerp(p.bones.RFinger02.getWorldPosition(V(0, 0, 0)), 0.5).add(V(0.004, -0.008, 0.008));
    const up = hold.clone().sub(nib).normalize(); pen.position.copy(nib).addScaledVector(up, 0.051); pen.quaternion.setFromUnitVectors(V(0, 1, 0), up);
    p.reach('L', V(0.45, 0.765, 0.13), V(0.9, -0.5, -0.4)); p.orient('L', V(-0.55, -0.08, 0.8), V(0, -1, -0.05)); p.grip('L', [6, 8, 6], [8, 12, 8], [10, 14, 10]);
  });
  girl.after.push((p) => { p.root.updateMatrixWorld(true); const read = Math.sin(t * 0.8) * 0.045;
    p.reach('L', V(-0.2, 0.765, 0.13), V(0.8, -0.5, -0.5)); p.orient('L', V(-0.25, -0.1, 0.95), V(0, -1, -0.05)); p.grip('L', [6, 8, 6], [8, 14, 10], [10, 16, 10]);
    p.reach('R', V(-0.43 + read, 0.768, 0.15), V(-0.8, -0.5, -0.5)); p.orient('R', V(0.2, -0.14, 0.95), V(0, -1, -0.05)); p.grip('R', [6, 8, 6], [10, 16, 12], [16, 20, 12]); });
  return {
    scene: s, cam, people: { girl, scribe }, mood(dark) { s.userData.mood(dark, [lampLight]); }, point: new THREE.Vector2(9, 9),
    step(dt) { t += dt; girl.lookTo.set(0.32 + Math.sin(t * 0.5) * 0.12, 0.05); scribe.lookTo.set(Math.sin(t * 0.45) > 0.35 ? -0.4 : -0.05, Math.sin(t * 0.45) > 0.35 ? 0.05 : 0.38); girl.update(dt); scribe.update(dt); },
    seek(x) { while (t < x) this.step(1 / 30); }, restart() {},
    frame(w, h) { const a = w / h, tan = Math.tan((cam.fov * Math.PI) / 360), d = Math.max(1.12 / 2 / tan, 1.75 / 2 / tan / a); cam.aspect = a; cam.position.set(-0.3, 1.36, d + 0.3); cam.lookAt(0, 0.98, 0.1); cam.updateProjectionMatrix(); },
  };
}

/** Pictures for the six kinds of help, taken with the same people. Used once to make the files in /art. `shape` is width / height. */
export async function portrait(n, shape) {
  const s = world(V(-2.4, 4.6, 3.6), V(0, 0.6, 0), 2.6), cam = new THREE.PerspectiveCamera(20, shape, 0.1, 40), ps = [];
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), new THREE.ShadowMaterial({ opacity: 0.2, color: '#4a5a78' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  const add = async (w, x, z, r, clip, from) => { const p = await Person.load(w); p.at(x, z, r).play(clip, { from }); s.add(p.root); ps.push(p); return p; };
  const seat = (p) => { p.mixer.update(0.001); p.root.updateMatrixWorld(true); p.root.children[0].position.y += (0.57 - p.bones.Pelvis.getWorldPosition(V(0, 0, 0)).y) / p.size; };
  const table = () => { const d = S.desk(); d.position.z = 0.34; d.scale.x = 2.2; d.children.slice(-3).forEach((o) => d.remove(o)); s.add(d); };
  let look = V(0, 1.0, 0), h = 1.4, from = V(-0.12, 0.2, 1);
  if (n === 1) { const t = await add('teacher', 0.3, -0.22, -0.4, 'idle', 2), g = await add('girl', -0.32, 0.1, 0.5, 'idle', 1); s.add(giveCane(g)); g.lookTo.set(0.35, -0.12); t.lookTo.set(-0.35, 0.22); h = 1.42; look = V(0, 1.17, 0); }
  if (n === 2) { const t = await add('therapist', 0.45, -0.3, -0.6, 'talk', 2.4), b = await add('boy', -0.3, 0.08, 0.5, 'sit', 1); seatBoy(b); t.meshes.forEach((m) => { if (m.material.name === 'steth') m.visible = false; }); t.lookTo.set(-0.35, 0.3); b.lookTo.set(0.45, -0.18); h = 1.78; look = V(0.05, 0.96, 0); }
  if (n === 3) { const b = await add('boy2', 0.02, 0, 0.12, 'idle', 3); b.lookTo.set(-0.32, 0.02); b.after.push((p) => { p.root.updateMatrixWorld(true); p.reach('R', V(-0.34, 1.42, 0.16), V(-1, -1, -0.2)); p.orient('R', V(-0.12, 1, 0.05), V(0.1, 0, 1)); p.grip('R', [4, 6, 4], [6, 8, 6], [6, 8, 6]); }); h = 1.02; look = V(-0.04, 1.2, 0); }
  if (n === 4) { const g = await add('girl', 0, -0.2, 0.05, 'sit', 1); seat(g); table(); const k = S.braille(); k.position.set(0, 0.73, 0.32); s.add(k); g.lookTo.set(-0.25, 0.28);
    g.after.push((p) => { p.root.updateMatrixWorld(true); for (const [side, x, z] of [['L', 0.1, 0.12], ['R', -0.08, 0.15]]) { p.reach(side, V(x, 0.8, z), V(x * 8, -0.5, -0.5)); p.orient(side, V(-x * 1.4, -0.14, 0.95), V(0, -1, -0.05)); p.grip(side, [6, 8, 6], [10, 16, 12], [16, 20, 12]); } }); h = 0.86; look = V(0, 0.99, 0.1); from = V(-0.1, 0.4, 1); }
  if (n === 5) { const m = await add('mother', 0.24, -0.16, -0.3, 'idle', 3.2), c = await add('boy2', -0.3, 0.1, 0.4, 'idle', 3); m.lookTo.set(-0.3, 0.2); c.lookTo.set(0.3, -0.12); h = 1.4; look = V(0, 1.16, 0); }
  if (n === 6) { const d = await deskScene(); d.seek(4.2); d.scene.children.find((o) => o.position.z === 0.34).scale.x = 1; d.cam.fov = 20; d.cam.aspect = shape; d.cam.position.set(-0.4, 1.66, 3.75); d.cam.lookAt(0.05, 0.95, 0.05); d.cam.updateProjectionMatrix(); return d; }
  for (let i = 0; i < 40; i++) ps.forEach((p) => { p.happy = 1.15; p.eye = 1; p.update(i < 39 ? 0.02 : 0.001); });
  cam.position.copy(look).addScaledVector(from.normalize(), h / 2 / Math.tan((cam.fov * Math.PI) / 360)); cam.lookAt(look); return { scene: s, cam };
}
export { renderer, effects, still, Person, S };
