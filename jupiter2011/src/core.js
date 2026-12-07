import * as THREE from 'three';
export { THREE };

// Global game state shared by every module.
export const G = {
  time: 0,          // real time since start (s)
  gameTime: 0,      // advances only while not paused
  dt: 0,
  run: 0,           // bumps whenever a chapter (re)starts; stale scripts cancel themselves
  mode: 'menu',     // menu | play | cut | dead | pause
  skipping: false,  // cutscene skip in progress
  waiters: [],
  tweens: [],
  enemies: [],
  npcs: [],
  interactables: [],
  pickups: [],
  updaters: [],     // per-chapter update callbacks
  shake: 0,
  chapter: 0,
  settings: { sens: 1, vol: 0.8, vhs: true, invert: false, music: 0.7 },
};

export const CANCEL = { cancelled: true };

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const ease = {
  linear: (t) => t,
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  back: (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};
export function angDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// ---- Script timing helpers (cancel-safe) ----
export function waitFor(cond) {
  const run = G.run;
  try { if (cond()) return Promise.resolve(); } catch (e) { /* evaluate later */ }
  return new Promise((res, rej) => G.waiters.push({ cond, res, rej, run }));
}
export function wait(sec) {
  if (G.skipping) return guard();
  const t = G.gameTime + sec;
  return waitFor(() => G.gameTime >= t || G.skipping);
}
// resolves immediately but still throws if the run went stale
export function guard() {
  const run = G.run;
  return Promise.resolve().then(() => { if (run !== G.run) throw CANCEL; });
}
export function updateWaiters() {
  for (let i = G.waiters.length - 1; i >= 0; i--) {
    const w = G.waiters[i];
    if (w.run !== G.run) { G.waiters.splice(i, 1); w.rej(CANCEL); continue; }
    let ok = false;
    try { ok = w.cond(); } catch (e) { ok = false; }
    if (ok) { G.waiters.splice(i, 1); w.res(); }
  }
}

// tween(dur, fn(t)) – fn receives eased 0..1
export function tween(dur, fn, e = ease.inOut) {
  const run = G.run;
  if (G.skipping || dur <= 0) { fn(1); return guard(); }
  return new Promise((res, rej) => G.tweens.push({ t: 0, dur, fn, e, res, rej, run }));
}
export function updateTweens(dt) {
  for (let i = G.tweens.length - 1; i >= 0; i--) {
    const tw = G.tweens[i];
    if (tw.run !== G.run) { G.tweens.splice(i, 1); tw.rej(CANCEL); continue; }
    tw.t += dt;
    const k = G.skipping ? 1 : Math.min(1, tw.t / tw.dur);
    tw.fn(tw.e(k));
    if (k >= 1) { G.tweens.splice(i, 1); tw.res(); }
  }
}

export const tmpV = new THREE.Vector3();
export const tmpV2 = new THREE.Vector3();
export const UP = new THREE.Vector3(0, 1, 0);
