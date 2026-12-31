// Loads the rigged people and gives each one clips, a grounded shadow and simple arm control.
import * as THREE from '/scene/vendor/three.module.min.js';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';

const gltf = new GLTFLoader();
const images = new THREE.TextureLoader();
const cache = new Map();

function tex(name, colour) {
  if (!cache.has(name)) cache.set(name, images.loadAsync(`/scene/tex/${name}.webp`).then((t) => {
    t.flipY = false; t.anisotropy = 4;
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }));
  return cache.get(name);
}

async function material(who, part) {
  if (part === 'opacity') {
    return new THREE.MeshStandardMaterial({ map: await tex(`${who}_opacity`, true), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
  }
  if (part === 'stetoskop') return new THREE.MeshStandardMaterial({ map: await tex(`${who}_stetoskop`, true), roughness: 0.5 });
  const [map, normalMap] = await Promise.all([tex(`${who}_${part}`, true), tex(`${who}_${part}_n`, false)]);
  return new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(0.9, 0.9), roughness: part === 'head' ? 0.62 : 0.86 });
}

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), E = new THREE.Vector3();
const Q = new THREE.Quaternion(), P = new THREE.Quaternion(), W = new THREE.Quaternion();

/** Turns a bone so that the line from it to `child` points at `aim` (world space). */
function pointBone(bone, child, aim) {
  bone.getWorldPosition(A); child.getWorldPosition(B);
  Q.setFromUnitVectors(D.subVectors(B, A).normalize(), E.subVectors(aim, A).normalize());
  bone.getWorldQuaternion(W); bone.parent.getWorldQuaternion(P);
  bone.quaternion.copy(P.invert().multiply(Q.multiply(W)));
  bone.updateWorldMatrix(false, true);
}

/** A frame whose x runs along the fingers and whose y comes out of the palm. */
function handFrame(f, p) { const x = f.clone().normalize(), y = p.clone().addScaledVector(x, -p.dot(x)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))); }
const JOINTS = ['', '1', '2'];

/** Reads each hand in its rest shape: where the palm faces and how every finger joint bends. */
function readHands(bones) {
  const pos = (b) => b.getWorldPosition(new THREE.Vector3()), world = (b) => b.getWorldQuaternion(new THREE.Quaternion()), hands = {};
  for (const s of ['L', 'R']) {
    const f = pos(bones[`${s}Finger22`]).sub(pos(bones[`${s}Finger2`])).normalize(), across = pos(bones[`${s}Finger1`]).sub(pos(bones[`${s}Finger4`])).normalize();
    const palm = (s === 'R' ? across.clone().cross(f) : f.clone().cross(across)).normalize(), bend = f.clone().cross(palm).normalize();
    const thumb = pos(bones[`${s}Finger02`]).sub(pos(bones[`${s}Finger0`])).normalize(), close = thumb.clone().cross(palm.clone().sub(across).normalize()).normalize();
    hands[s] = { rel: handFrame(f, palm).invert().multiply(world(bones[`${s}Hand`])), joints: [0, 1, 2, 3, 4].map((n) => JOINTS.map((j) => { const bone = bones[`${s}Finger${n}${j}`]; return { bone, rest: bone.quaternion.clone(), axis: (n ? bend : close).clone().applyQuaternion(world(bone).invert()) }; })) };
  }
  return hands;
}

// The children are primary-school age: a smaller body with a relatively larger head.
const YOUNG = { girl: 0.84, boy: 0.84, boy2: 0.86 }, HEAD = 1.14;

/** A folded shirt collar with a tie knot, because the scanned boys wear round-neck shirts. It rides on the neck bone. */
function shirtCollar(p, wide) {
  const at = p.bones.Neck.getWorldPosition(new THREE.Vector3()), N = 48, v = [], f = [], g = new THREE.Group();
  for (let i = 0; i <= N; i++) {
    const a = 0.16 + (i / N) * (Math.PI * 2 - 0.32), front = Math.max(0, Math.cos(a)), tip = Math.exp(-(((Math.min(a, Math.PI * 2 - a) - 0.42) / 0.3) ** 2)); // a = 0 looks ahead
    for (const [r, y] of [[0.05, 0.028 - front * 0.026], [0.056, 0.036 - front * 0.03], [wide + tip * 0.012, -0.012 - front * 0.02 - tip * 0.034]]) v.push(Math.sin(a) * r, y, Math.cos(a) * r * 0.96);
    if (i < N) for (const k of [0, 1]) { const q = i * 3 + k; f.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex(f); geo.computeVertexNormals();
  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#f4f5f8', emissive: '#6d727c', roughness: 0.85, side: THREE.DoubleSide }));
  const knot = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.05, 12), new THREE.MeshStandardMaterial({ color: '#1e305c', roughness: 0.7 })); knot.position.set(0, -0.032, wide * 0.99); knot.rotation.x = 0.35;
  g.add(cloth, knot); g.traverse((o) => { o.castShadow = o.receiveShadow = true; }); g.position.copy(at).add(new THREE.Vector3(0, 0.0, 0.012)); p.root.add(g); p.root.updateMatrixWorld(true); p.bones.Neck.attach(g);
}

export class Person {
  static async load(who) {
    // The binary model travels as text, because a shared page does not serve .glb files to everyone.
    const { glb } = await (await fetch(`/scene/models/${who}.json`)).json();
    const file = await gltf.parseAsync(Uint8Array.from(atob(glb), (c) => c.charCodeAt(0)).buffer, '');
    const p = new Person();
    p.who = who; p.root = new THREE.Group(); p.root.add(file.scene);
    p.bones = {}; p.meshes = [];
    file.scene.traverse((o) => {
      if (o.isBone) p.bones[o.name.replace(/^Bip01_?/, '').replace(/_/g, '')] = o;
      if (o.isMesh) p.meshes.push(o);
    });
    for (const m of p.meshes) {
      const part = m.material.name.split('_').pop(); m.material = await material(who, part); if (part === 'stetoskop') m.material.name = 'steth';
      m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    }
    p.root.updateMatrixWorld(true); p.hands = readHands(p.bones); p.restHead = p.bones.Head.getWorldQuaternion(new THREE.Quaternion()).invert(); // before any clip plays, the head faces +z
    if (who === 'boy' || who === 'boy2') shirtCollar(p, who === 'boy' ? 0.078 : 0.094);
    p.size = YOUNG[who] ?? 1; p.root.scale.setScalar(p.size);
    p.mixer = new THREE.AnimationMixer(file.scene);
    p.clips = Object.fromEntries(file.animations.map((c) => [c.name, p.mixer.clipAction(c)]));
    p.look = new THREE.Vector2(); p.lookTo = new THREE.Vector2(); p.after = [];
    return p;
  }
  at(x, z, turn = 0) { this.root.position.set(x, 0, z); this.root.rotation.y = turn; return this; }
  play(name, { fade = 0.45, speed = 1, once = false, from = 0 } = {}) {
    const next = this.clips[name];
    if (this.now === next) return this;
    next.reset(); next.timeScale = speed; next.time = from;
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); next.clampWhenFinished = once;
    next.play(); next.setEffectiveWeight(this.now ? 0 : 1);
    this.mix = { t: 0, d: this.now ? fade : 0, next, old: Object.values(this.clips).filter((c) => c !== next && c.enabled && c.getEffectiveWeight() > 0).map((c) => [c, c.getEffectiveWeight()]) };
    this.now = next;
    return this;
  }
  /** Two-bone reach: puts a hand on `target`, bending the elbow towards `pole`. Both in world space. */
  reach(side, target, pole) {
    const { [`${side}UpperArm`]: up, [`${side}Forearm`]: fore, [`${side}Hand`]: hand } = this.bones;
    up.updateWorldMatrix(true, true);
    const s = up.getWorldPosition(new THREE.Vector3()), e = fore.getWorldPosition(new THREE.Vector3()), h = hand.getWorldPosition(new THREE.Vector3());
    const a = s.distanceTo(e), b = e.distanceTo(h), to = C.subVectors(target, s).clone(), d = Math.min(to.length(), (a + b) * 0.995);
    to.normalize();
    const along = (a * a - b * b + d * d) / (2 * d), out = Math.sqrt(Math.max(0, a * a - along * along));
    const side2 = pole.clone().addScaledVector(to, -pole.dot(to)).normalize();
    const elbow = s.clone().addScaledVector(to, along).addScaledVector(side2, out);
    pointBone(up, fore, elbow);
    pointBone(fore, hand, target);
  }
  /** The face is rigged too: lifts the mouth corners and cheeks. */
  smile(amount) {
    const face = this.bones.Head; face.updateWorldMatrix(true, true); face.getWorldQuaternion(W);
    for (const [bone, up, out] of [['MouthCorner', 0.0065, 0.0045], ['Cheek', 0.003, 0.002], ['MouthBottom', 0.0015, 0.0015], ['Upperlip', 0.0015, 0.001]]) for (const [s, k] of [['L', 1], ['R', -1]]) {
      const b = this.bones[s + bone]; if (!b) continue;
      b.userData.rest ??= b.position.clone();
      A.set(k * out, up, -out * 0.5).multiplyScalar(amount).applyQuaternion(this.facing());
      b.parent.getWorldQuaternion(P); b.position.copy(b.userData.rest).add(A.applyQuaternion(P.invert()));
    }
  }
  /** Which way the head points, as a turn from +z. */
  facing() { return this.bones.Head.getWorldQuaternion(new THREE.Quaternion()).multiply(this.restHead); }
  /** Turns a hand so its fingers point along `f` and its palm faces `p` (world space). */
  orient(side, f, p) {
    const hand = this.bones[`${side}Hand`]; hand.parent.getWorldQuaternion(P);
    hand.quaternion.copy(P.invert().multiply(handFrame(f, p).multiply(this.hands[side].rel))); hand.updateWorldMatrix(false, true);
  }
  /** Bends the fingers, in degrees per joint: thumb, index, and the other three together. */
  grip(side, thumb, index, rest) {
    this.hands[side].joints.forEach((joints, n) => joints.forEach(({ bone, rest: q, axis }, j) => { bone.quaternion.copy(q).multiply(Q.setFromAxisAngle(axis, ((n === 0 ? thumb : n === 1 ? index : rest)[j] * Math.PI) / 180)); }));
    this.bones[`${side}Hand`].updateWorldMatrix(false, true);
  }
  /** Turns one bone around an axis given in the person's own space (x is their left, z is ahead). */
  turn(bone, axis, angle) {
    const b = this.bones[bone]; b.updateWorldMatrix(true, false); b.getWorldQuaternion(W); b.parent.getWorldQuaternion(P);
    b.quaternion.copy(P.invert().multiply(Q.setFromAxisAngle(A.copy(axis).applyQuaternion(this.root.quaternion), angle).multiply(W)));
  }
  /** Lids close for a moment every few seconds. */
  blink(dt) {
    this.eye = (this.eye ?? Math.random() * 3) - dt; if (this.eye < -0.16) this.eye = 2 + Math.random() * 3.5;
    const shut = this.eye < 0 ? Math.sin((-this.eye / 0.16) * Math.PI) : 0, q = this.facing();
    for (const s of ['L', 'R']) { const b = this.bones[`${s}EyeBlinkTop`]; b.userData.q ??= b.quaternion.clone(); b.quaternion.copy(b.userData.q); if (!shut) continue; b.updateWorldMatrix(true, false); b.getWorldQuaternion(W); b.parent.getWorldQuaternion(P); b.quaternion.copy(P.invert().multiply(Q.setFromAxisAngle(A.set(1, 0, 0).applyQuaternion(q), shut * 0.62).multiply(W))); }
  }
  /** Melts one clip into the next with a soft start and a soft end. */
  blend(dt) {
    const m = this.mix; if (!m) return;
    m.t += dt; const k = m.d ? Math.min(1, m.t / m.d) : 1, w = k * k * k * (k * (k * 6 - 15) + 10);
    m.next.setEffectiveWeight(m.d ? w : 1); m.old.forEach(([c, from]) => { c.setEffectiveWeight(from * (1 - w)); if (k === 1) c.stop(); });
    if (k === 1) this.mix = null;
  }
  update(dt) {
    this.blend(dt); this.mixer.update(dt); if (this.size < 1) this.bones.Head.scale.setScalar(HEAD);
    this.look.lerp(this.lookTo, 1 - Math.exp(-dt * 4));
    if (this.look.lengthSq() > 1e-5) {
      for (const [bone, share] of [['Neck', 0.35], ['Head', 0.65]]) {
        const b = this.bones[bone];
        b.updateWorldMatrix(true, false); b.getWorldQuaternion(W); b.parent.getWorldQuaternion(P);
        Q.setFromEuler(new THREE.Euler(this.look.y * share, this.look.x * share, 0, 'YXZ'));
        b.quaternion.copy(P.invert().multiply(Q.multiply(W)));
      }
    }
    this.smile(this.happy ?? 1); this.blink(dt);
    for (const f of this.after) f(this, dt);
  }
}
