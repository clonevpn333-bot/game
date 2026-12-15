// The camera is a physical thing somebody is holding. Applied to the render camera just before drawing
// and undone right after, so game logic (aiming, raycasts) never sees it.
//  - weight: the view lags a hair behind where you turn, like a camcorder in a hand
//  - footsteps and landings jolt it
//  - in cutscenes it breathes and drifts instead of sitting on a tripod
//  - it can be dropped: it tumbles, hits the floor, lies on its side recording, then is picked back up
import { THREE, G, clamp } from './core.js';
import { A } from './audio.js';

const lagQ = new THREE.Quaternion(), saveQ = new THREE.Quaternion(), saveP = new THREE.Vector3();
const tq = new THREE.Quaternion(), te = new THREE.Euler(), tv = new THREE.Vector3(), tm = new THREE.Matrix4();
const spring = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
const sw = { ox: 0, oy: 0, vx: 0, vy: 0, rx: 0, ry: 0, px: 0, py: 0, init: false };
let primed = false, active = false;

// ---------- fumble: the operator flinches at something and nearly loses the camera ----------
// s 0..1. The lens jerks down and twists away, the hands scramble to re-grip (a burst of little jolts,
// the autofocus hunting), then it searches its way back to what they were looking at.
const fum = { t: 0, dur: 0, s: 0, side: 1, next: 0 };
export function fumble(s = 0.6) {
  s = Math.max(0.15, Math.min(1, s));
  if (fum.dur && fum.t < fum.dur * 0.4 && fum.s >= s) return;   // already mid-fumble
  Object.assign(fum, { t: 0, dur: 1.1 + s * 0.9, s, side: Math.random() < 0.5 ? -1 : 1, next: 0.08 });
  jolt(-0.06 * s, 0.08 * s * fum.side, 0.05 * s * fum.side);
  if (G.cam) G.cam.hunt = Math.max(G.cam.hunt || 0, 0.35 + s * 0.4);
  A.play('fumble', 0.35 + s * 0.5);
}
G.fumble = fumble;
function fumbleTick(cam, dt) {
  if (!fum.dur) return [0, 0, 0];
  fum.t += dt; const t = fum.t, s = fum.s, sd = fum.side;
  if (t >= fum.dur) { fum.dur = 0; return [0, 0, 0]; }
  // re-grips: fast at first, petering out
  fum.next -= dt;
  if (fum.next <= 0 && t < fum.dur * 0.7) { const k = s * (1 - t / fum.dur); jolt((Math.random() - 0.5) * 0.05 * k, (Math.random() - 0.5) * 0.06 * k, (Math.random() - 0.5) * 0.04 * k); fum.next = 0.05 + Math.random() * 0.11 + t * 0.08; }
  // the flinch: out fast, back slow, overshooting the way a startled arm does
  const e = (1 - Math.exp(-t * 16)) * Math.exp(-t * 2.4) * (1 + 0.3 * Math.sin(t * 8.5)) * Math.min(1, (fum.dur - t) * 3);
  tv.set(0, 0, -1).applyQuaternion(cam.quaternion).setY(0);
  cam.position.y -= 0.07 * s * e; cam.position.addScaledVector(tv, -0.12 * s * e);   // ducks and pulls back
  return [-0.16 * s * e, 0.2 * s * e * sd, 0.24 * s * e * sd];                        // dips, swings away, cants over
}
export function jolt(pitch = 0.01, roll = 0, yaw = 0) { spring.vx += pitch * 60; spring.vz += roll * 60; spring.vy += yaw * 60; }

// ---------- drop & pick up ----------
// state: { phase: 'fall'|'rest'|'up', t, p0, q0, p1, q1, bounce }
export function camDrop({ look = null, at = null, side = Math.random() < 0.5 ? -1 : 1, dist = 0.7, floor = 0.07, dur = 0.8 } = {}) {
  const cam = G.camera;
  // it falls toward whatever the operator was reaching for, and lands where it can still see it:
  // try a few spots around that direction and keep the one with the clearest line to the target
  const L = G.level, Y = new THREE.Vector3(0, 1, 0);
  const base = look ? tv.copy(look).sub(cam.position).setY(0) : cam.getWorldDirection(tv).setY(0);
  if (base.lengthSq() < 1e-4) base.set(0, 0, -1); base.normalize();
  let p1 = null, tgt = null, best = -1;
  // open floor around a spot (doorways and wall edges make for a view of a door jamb)
  const open = (p) => {
    if (!L || !L.type) return 1;
    if (L.type(L.cellX(p.x), L.cellX(p.z)) !== '.') return 0.5;
    let n = 0; for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2; if (L.type(L.cellX(p.x + Math.cos(an) * 0.9), L.cellX(p.z + Math.sin(an) * 0.9)) === '.') n++; }
    return 0.6 + n / 8 * 0.4;
  };
  if (at) { p1 = at.clone(); tgt = look ? look.clone() : p1.clone().addScaledVector(base, 4).setY(0.9); }
  else for (const [a, dd] of [[0, dist], [0, dist * 2.4], [0.45, dist], [-0.45, dist], [0.45, dist * 2.4], [-0.45, dist * 2.4], [0.9, dist], [-0.9, dist], [1.5, dist], [-1.5, dist], [2.4, dist], [-2.4, dist]]) {
    const dir = base.clone().applyAxisAngle(Y, a);
    const p = cam.position.clone().addScaledVector(dir, dd); p.y = 0.3;
    if (L && L.collide) L.collide(p, 0.3);
    const t = look ? look.clone() : p.clone().addScaledVector(dir, 4).setY(0.9);
    const ray = t.clone().sub(p), len = Math.max(0.01, ray.length()); ray.divideScalar(len);
    const hit = L && L.raycast ? Math.min(len, L.raycast(p, ray, len).t) : len;
    const score = (hit / len) * open(p) - Math.abs(a) * 0.04 - (dd > dist ? 0.03 : 0);
    if (score > best) { best = score; p1 = p; tgt = t; }
  }
  if (!p1) { p1 = cam.position.clone().addScaledVector(base, dist * 0.5); tgt = look ? look.clone() : p1.clone().addScaledVector(base, 4).setY(0.9); }   // boxed in: drop it at your feet
  p1.y = floor;
  tm.lookAt(p1, tgt, Y); const q1 = new THREE.Quaternion().setFromRotationMatrix(tm);
  q1.multiply(tq.setFromAxisAngle(new THREE.Vector3(0, 0, 1), side * (1.0 + Math.random() * 0.3)));      // lying on its side
  G.drop = { phase: 'fall', t: 0, dur, p0: cam.position.clone(), q0: cam.quaternion.clone(), p1, q1, side, spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, side).normalize() };
  A.play('whoosh', 0.5);
  return new Promise((res) => { G.drop.onRest = res; });
}
export function camPickup(dur = 1.1) {
  if (!G.drop) return Promise.resolve();
  G.drop.phase = 'up'; G.drop.t = 0; G.drop.dur = dur; G.drop.pr = G.drop.p1.clone(); G.drop.qr = G.drop.q1.clone();
  A.play('step', 0.5, 0, 0, 'metal'); A.play('whoosh', 0.3, 0, 0.3);
  return new Promise((res) => { G.drop.onUp = res; });
}

function updateDrop(cam, dt) {
  const d = G.drop; d.t += dt;
  if (d.phase === 'fall') {
    const k = clamp(d.t / d.dur, 0, 1);
    // falls like a dropped object: accelerating, with one tumble on the way down
    cam.position.lerpVectors(d.p0, d.p1, k * k);
    cam.position.y = d.p0.y + (d.p1.y - d.p0.y) * k * k;
    cam.quaternion.copy(d.q0).slerp(d.q1, k);
    cam.quaternion.multiply(tq.setFromAxisAngle(d.spin, Math.sin(k * Math.PI) * 2.4));
    if (k >= 1) {
      d.phase = 'bounce'; d.t = 0;
      A.play('hit', 1.1); A.play('step', 0.9, 0, 0, G.level && G.level.style === 'ice' ? 'ice' : 'metal');
      G.glitchT = Math.max(G.glitchT || 0, 0.7); G.shake = 0; if (G.cam) { G.cam.hunt = 0.5; G.cam.focus = 0.6; }
      G.expoKick = -0.25;
    }
  } else if (d.phase === 'bounce') {
    // two little hops and a settle
    const t = d.t, h = t < 0.22 ? Math.sin(t / 0.22 * Math.PI) * 0.09 : t < 0.36 ? Math.sin((t - 0.22) / 0.14 * Math.PI) * 0.025 : 0;
    cam.position.copy(d.p1); cam.position.y += h;
    cam.quaternion.copy(d.q1).multiply(tq.setFromAxisAngle(d.spin, h * 2.2 * d.side));
    if (t > 0.22 && t - dt <= 0.22) A.play('step', 0.4, 0, 0, 'metal');
    if (t > 0.45) { d.phase = 'rest'; d.t = 0; d.onRest && d.onRest(); }
  } else if (d.phase === 'rest') {
    cam.position.copy(d.p1); cam.quaternion.copy(d.q1);
    // a lens on the floor: tiny settling wobble only
    cam.quaternion.multiply(tq.setFromEuler(te.set(Math.sin(G.time * 0.6) * 0.002, 0, Math.sin(G.time * 0.4) * 0.002)));
  } else if (d.phase === 'up') {
    const k = clamp(d.t / d.dur, 0, 1), e = k * k * (3 - 2 * k);
    tv.copy(saveP); tq.copy(saveQ);                  // where the operator's hands end up
    cam.position.lerpVectors(d.pr, tv, e); cam.position.y += Math.sin(k * Math.PI) * 0.25;
    cam.quaternion.copy(d.qr).slerp(tq, e);
    const sh = Math.sin(k * Math.PI) * 0.06;
    cam.quaternion.multiply(tq.setFromEuler(te.set((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh)));
    if (k >= 1) { const cb = d.onUp; G.drop = null; lagQ.copy(saveQ); jolt(0.03, 0.02); cb && cb(); }
  }
}

// call right before rendering; returns nothing, restore() undoes it
export function applyHandheld(dt) {
  const cam = G.camera;
  saveP.copy(cam.position); saveQ.copy(cam.quaternion); active = true;
  if (!primed) { lagQ.copy(saveQ); primed = true; }
  if (G.drop) { updateDrop(cam, dt); cam.updateMatrixWorld(); return; }
  if (G.mode === 'menu') { lagQ.copy(saveQ); return; }
  // weight: the camera has momentum. Start a turn and it trails a little; stop, and it keeps going a
  // couple of degrees too far, then eases back once, the way an arm over-corrects a camcorder.
  // Driven by the change in (smoothed) turn speed, so a held turn sits right on target and mouse
  // jitter never reaches the lens.
  te.setFromQuaternion(saveQ, 'YXZ');
  const ty = te.y, tx = te.x, tz = te.z, d = Math.min(dt, 0.05);
  let dy = ty - sw.py; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const dx = tx - sw.px;
  sw.py = ty; sw.px = tx;
  if (!sw.init || Math.abs(dy) > 0.6 || Math.abs(dx) > 0.6) { sw.ox = sw.oy = sw.vx = sw.vy = sw.rx = sw.ry = 0; sw.init = true; }   // a cut: no swing across the room
  else if (d > 0) {
    const run = G.mode === 'play' ? G.sprintAmt || 0 : 0, cut = G.mode === 'cut';
    const tau = 0.12, a = 1 - Math.exp(-d / tau);
    const ny = sw.ry + (dy / d - sw.ry) * a, nx = sw.rx + (dx / d - sw.rx) * a;
    const c = (cut ? 0.2 : 0.26) * (1 + run * 0.9);           // running: the camera's heavier and swings further
    sw.vy -= c * (ny - sw.ry); sw.vx -= c * 0.7 * (nx - sw.rx); sw.ry = ny; sw.rx = nx;
    const w = cut ? 5.2 : 6.3 - run * 0.8, z = 0.62;
    sw.vy += (-w * w * sw.oy - 2 * z * w * sw.vy) * d; sw.vx += (-w * w * sw.ox - 2 * z * w * sw.vx) * d;
    sw.oy += sw.vy * d; sw.ox += sw.vx * d;
  }
  // soft limit: it eases into a few degrees rather than hitting a wall
  const Ly = 0.11, Lx = 0.08;
  lagQ.setFromEuler(te.set(tx + Lx * Math.tanh(sw.ox / Lx), ty + Ly * Math.tanh(sw.oy / Ly), tz, 'YXZ'));
  cam.quaternion.copy(lagQ);
  // jolt spring
  const k = 260, c = 18;
  for (const a of ['x', 'y', 'z']) { const v = 'v' + a; spring[v] += (-k * spring[a] - c * spring[v]) * dt; spring[a] += spring[v] * dt; }
  let px = spring.x, py = spring.y, pz = spring.z;
  // cutscenes: an operator breathing behind the lens
  if (G.mode === 'cut') {
    const t = G.time, f = 1 + (G.fear || 0) * 1.5;
    px += (Math.sin(t * 0.8) * 0.5 + Math.sin(t * 2.1 + 1) * 0.25 + Math.sin(t * 4.7) * 0.08) * 0.007 * f;
    py += (Math.sin(t * 0.6 + 2) * 0.5 + Math.sin(t * 1.7 + 0.3) * 0.3) * 0.008 * f;
    pz += (Math.sin(t * 0.45 + 0.5) * 0.6 + Math.sin(t * 1.3) * 0.2) * 0.012 * f;
    cam.position.y += Math.sin(t * 1.6) * 0.008 * f;
  }
  const fb = fumbleTick(cam, dt); px += fb[0]; py += fb[1]; pz += fb[2];
  cam.quaternion.multiply(tq.setFromEuler(te.set(px, py, pz, 'YXZ')));
  cam.updateMatrixWorld();
}
export function restoreHandheld() {
  if (!active) return; active = false;
  G.camera.position.copy(saveP); G.camera.quaternion.copy(saveQ); G.camera.updateMatrixWorld();
}
export function resetHandheld() { G.drop = null; primed = false; sw.init = false; spring.x = spring.y = spring.z = spring.vx = spring.vy = spring.vz = 0; }
