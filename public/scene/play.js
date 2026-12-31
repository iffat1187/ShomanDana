// Plays the 3D scenes. One renderer moves to whichever scene is on screen; the still pictures stay if 3D cannot run.
import { makeRenderer, effects, doorScene, deskScene, still } from './stage.js';

const make = { doors: doorScene, desk: deskScene }, built = {}, mounted = new Map();
const dark = () => document.documentElement.dataset.theme === 'dark';
let renderer, live = null, last = 0, slow = 0, sharp = Math.min(devicePixelRatio || 1, 1.75);

function fit() {
  const { el, scene, name } = live ?? {};
  if (!scene || !el.clientWidth) return;
  effects.setSize(el.clientWidth, el.clientHeight, sharp); scene.frame(el.clientWidth, el.clientHeight);
}
const draw = () => { if (live?.scene) effects.render(live.scene); };
async function show(stage) {
  live = stage;
  try {
    stage.scene = await (built[stage.name] ??= make[stage.name]((p) => mounted.get(stage.el)?.progress?.(p)));
    if (live !== stage) return;
    stage.scene.mood(dark()); stage.el.append(renderer.domElement); fit(); stage.scene.step(1 / 60); draw();
    for (const s of mounted.values()) s.el.classList.toggle('on', s === stage);
    stage.ready?.(!still);
  } catch (error) { delete built[stage.name]; console.warn('3D scene not shown', error); stage.progress?.(1); }
}
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  if (!live?.scene || live.paused || still || document.hidden) return;
  live.scene.step(dt); draw();
  // A slow device first gets fewer pixels, then no fog or occlusion. The movement itself stays full speed.
  slow = dt > 0.03 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 40) { slow = 0; if (sharp > 1) sharp = 1; else if (effects.on) effects.on = false; else if (sharp > 0.7) sharp = 0.7; fit(); }
}
const watch = new IntersectionObserver((list) => {
  for (const e of list) { const s = mounted.get(e.target); if (s) s.seen = e.intersectionRatio; }
  const best = [...mounted.values()].sort((a, b) => b.seen - a.seen)[0];
  if (best?.seen > 0) { if (live !== best) show(best); } else live = null;
}, { threshold: [0, 0.1, 0.25, 0.5, 0.75] });
const resized = new ResizeObserver(() => { fit(); draw(); });

/** Puts a scene inside `el`. Returns its controls; call `leave` when the page goes away. */
export function mount(el, name, { progress, ready } = {}) {
  if (!renderer) {
    renderer = makeRenderer(); requestAnimationFrame(tick);
    new MutationObserver(() => { live?.scene?.mood(dark()); draw(); }).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  }
  const stage = { el, name, progress, ready, seen: 0, paused: false };
  mounted.set(el, stage); watch.observe(el); resized.observe(el);
  const look = (e) => { if (e.pointerType !== 'mouse' || !stage.scene?.point) return; const r = el.getBoundingClientRect(); stage.scene.point.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); };
  addEventListener('pointermove', look);
  return {
    pause: (on) => { stage.paused = on; },
    restart: () => { stage.paused = false; stage.scene?.restart?.(); },
    leave: () => { removeEventListener('pointermove', look); watch.unobserve(el); resized.unobserve(el); mounted.delete(el); if (live === stage) live = null; },
  };
}
