// The person holding the camera, and the person cutting the film.
// A scene says where it wants to be seen from: that is the master. The operator leans in, drifts round and finds the frame again after every cut.
// When people talk to each other in front of it, the editor covers them: over a shoulder, close on whoever it costs something, the listener's face, and back.
import { THREE, V, clamp, lerp, damp, R, Save, camera } from './core.js'; import { G } from './game.js'; import { EMO } from './acting.js';
const UP = V(0, 1, 0), a1 = V(), a2 = V(), a3 = V(), a4 = V(), TAU = Math.PI * 2;
export const Film = { n: 0, cuts: 0, cov: null, focus: 5, apt: 0, size: 1, log: null };
const HARD = new Set(['anger', 'rage', 'cold', 'strain']), SOFT = new Set(['grief', 'sad', 'tender', 'pain', 'tired', 'closed', 'fear', 'shock']);
const COLD = /^(silasveyr|theheir|cantor)/;
const head = a => a.bone('head'), seen = a => a && a.g?.visible && !a.gone && a.o.H < 2.2 && a.o.H > .4;
/* ---------- the operator ---------- */
// what this set-up does while it lasts. Decided by how big the subject is in the frame, never the same twice running
export function rolling(s, o) {
  s.t = 0; s.n = ++Film.n; s.keep = o.keep; s.lines = 0; s.v = 0; s.was = null; s.kick = o.still ? 0 : 1; s.move = o.still ? 'none' : o.move || null; s.dir = Film.n % 2 ? 1 : -1; s.q = V(); s.qv = V(); s.out = Film.cov ? 1 : 0; Film.cov = null;
}
const pickMove = (s, D) => D < 1.7 ? ['push', 'arc', 'push'][s.n % 3] : D < 7 ? ['arc', 'push', 'rise', 'arc', 'pull'][s.n % 5] : D < 40 ? ['rise', 'arc', 'push', 'sink'][s.n % 4] : 'none';
// P where the camera is, L what it looks at. Both are changed in place
export function operate(s, P, L, dt) {
  s.t += dt; const D = a1.subVectors(P, L).length(); if (s.was && dt > 0) s.v = damp(s.v, a2.subVectors(P, s.was).length() / dt, 5, dt); (s.was ||= V()).copy(P); if (!s.move) { s.eyes = !!G.stage?.list.some(q => q.b?.head && q.o.H < 2.2 && head(q).distanceTo(P) < .42); s.move = G.stage?.away || s.eyes ? 'none' : pickMove(s, D); } if (s.eyes) s.keep = 1;   // through somebody's own eyes: it is theirs, not ours
  if (s.move === 'none' || D < .3) return 0; const own = 1 - clamp((s.v - .12) * 3), e = own * (1 - Math.exp(-s.t / 5.5)), k = s.dir; let roll = 0;   // a camera that is already going somewhere is left to it
  if (s.move === 'push') a1.multiplyScalar(1 - .17 * e); else if (s.move === 'pull') a1.multiplyScalar(1 + .14 * e);
  else if (s.move === 'arc') { a1.applyAxisAngle(UP, k * .2 * e); a1.multiplyScalar(1 - .05 * e); roll = k * -.006 * e; }
  else { const y = (s.move === 'rise' ? 1 : -1) * clamp(D * .085, .08, 1.1) * e; a1.y += y; a1.applyAxisAngle(UP, k * .07 * e); }
  a2.copy(L).add(a1); if (e > .01 && G.stage) { const st = G.stage; if (a2.y < st.floor(a2.x, a2.z) + .22 || st.blocked(L, a2) < 1 && st.blocked(L, P) >= 1) return 0; } P.copy(a2); return roll;
}
// the eye goes where the subject goes, a little late and a little too far
export function follow(s, L, dt, snap) {
  if (!s.L || snap) { s.L = L.clone(); s.lv = V(); return s.L; } const w = 3.2 + s.lag * .75, n = Math.max(1, Math.ceil(dt / .02)), h = dt / n; if (s.L.distanceTo(L) > 30) { s.L.copy(L); s.lv.set(0, 0, 0); return s.L; }
  for (let i = 0; i < n; i++) { a3.subVectors(L, s.L).multiplyScalar(w * w).addScaledVector(s.lv, -2 * .78 * w); s.lv.addScaledVector(a3, h); s.L.addScaledVector(s.lv, h); } return s.L;
}
/* ---------- the editor ---------- */
const clear = (P, L, ok) => {   // nothing solid and nobody else in the way
  const st = G.stage; if (P.y < st.floor(P.x, P.z) + .3 || st.blocked(L, P) < 1) return false; for (const s of st.solids) { if (s.off || P.y > s.top + .1 || P.y < s.bot) continue; const x = P.x - s.x, z = P.z - s.z; if (Math.abs(x * s.c - z * s.s) < s.hx + .12 && Math.abs(x * s.s + z * s.c) < s.hz + .12) return false; }
  a3.subVectors(L, P); const l = a3.length(); a3.divideScalar(l);
  for (const q of st.list) { if (!q.g.visible || q === ok[0]) continue; const c = q.pos, H = 1.8 * q.o.H; const t = clamp((c.x - P.x) * a3.x + (c.z - P.z) * a3.z, 0, l), x = P.x + a3.x * t - c.x, z = P.z + a3.z * t - c.z, y = P.y + a3.y * t - c.y, d = Math.hypot(x, z); if (y > H + .1) continue; if (q === ok[1] ? d < .2 : d < .42) return false; } return true;
};
// doors, posts, lamps: what the floor plan does not know about. Three looks, left, middle and right of whoever is being filmed
const ray = new THREE.Raycaster(), sph = new THREE.Sphere(), seg = new THREE.Line3(), hits = [];
function open(P, L) {
  const near = [], l = P.distanceTo(L), far = l - .55; if (far < .3) return true; seg.set(P, L); const side = V().subVectors(L, P).cross(UP).normalize().multiplyScalar(.13 * l);
  const look = o => { if (!o.visible || o.isSkinnedMesh || o.isInstancedMesh || o.isPoints || o.isSprite || G.stage.list.some(a => a.g === o)) return; if (o.isMesh && !o.material.isShaderMaterial && !o.material.transparent && o.geometry.attributes.position) { const g = o.geometry; g.boundingSphere || g.computeBoundingSphere(); sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); seg.closestPointToPoint(sph.center, true, a1); if (a1.distanceTo(sph.center) < sph.radius + .13 * l && (g.index ? g.index.count : g.attributes.position.count) < 4e4) near.push(o); } for (const c of o.children) look(c); };
  look(G.stage.scene); ray.near = .02; ray.far = far; for (const k of [0, -1, 1]) { ray.set(P, a2.copy(L).addScaledVector(side, k).sub(P).normalize()); hits.length = 0; ray.intersectObjects(near, false, hits); if (hits.length) return false; } return true;
}
const partner = a => { const L = a.look; if (L?.bone && L !== a && seen(L) && L.pos.distanceTo(a.pos) < 6) return L; let b = null, bd = 4.6; for (const q of G.stage.list) { if (q === a || !seen(q)) continue; const d = q.pos.distanceTo(a.pos), f = a.fwd(), g = ((q.pos.x - a.pos.x) * f.x + (q.pos.z - a.pos.z) * f.z) / (d || 1); if (d - g * 1.2 < bd && d < 6) { bd = d - g * 1.2; b = q; } } return b; };
// angle(kind) -> where from, what at, how long the lens. side keeps everybody on their own side of the line
function angle(kind, a, b, side) {
  const f = a.fwd(), H = a.o.H, u = b ? V().subVectors(b.pos, a.pos).setY(0).normalize() : f.clone(); if (b && u.dot(f) < -.2) u.copy(f); const n = V(u.z, 0, -u.x).multiplyScalar(side); const h = () => head(a), low = v => V(0, v * H, 0);
  if (kind === 'over' && b) { const w = V().subVectors(a.pos, b.pos).setY(0).normalize(); return { p: () => head(b).addScaledVector(w, -.78).addScaledVector(n, .5).add(V(0, .1, 0)), at: () => h().add(low(-.07)), fov: 34, on: a, by: b }; }
  if (kind === 'close') return { p: () => h().addScaledVector(u, 1.2 * H).addScaledVector(n, .5).add(low(.0)), at: () => h().add(low(-.02)), fov: 28, on: a };
  if (kind === 'mid') return { p: () => h().addScaledVector(u, 1.75 * H).addScaledVector(n, 1.0).add(low(-.06)), at: () => h().add(low(-.16)), fov: 36, on: a };
  if (kind === 'low') return { p: () => h().addScaledVector(u, 1.45 * H).addScaledVector(n, .75).add(low(-.62)), at: () => h().add(low(-.1)), fov: 38, on: a, roll: side * .02 };
  if (kind === 'side') return { p: () => h().addScaledVector(n, 1.35 * H).addScaledVector(u, .32).add(low(.02)), at: () => h().addScaledVector(u, .1).add(low(-.03)), fov: 30, on: a };
  if (kind === 'two' && b && a.pos.distanceTo(b.pos) < 2.8) { const m = () => head(a).lerp(head(b), .5), d = a.pos.distanceTo(b.pos); return { p: () => m().addScaledVector(n, 1.5 + d * .75).addScaledVector(u, .5).add(low(-.12)), at: () => m().add(low(-.18)), fov: 40, on: a, by: b }; }
}
function cut(kinds, a, b, id) {
  const st = G.stage, s = G.shot, L0 = s.L || a.pos; const c = Film.cov, P0 = a4.copy(camera.position), ref = s.was || P0; const u = b ? a1.subVectors(b.pos, a.pos).setY(0) : a.fwd(); const side = (ref.x - a.pos.x) * u.z - (ref.z - a.pos.z) * u.x >= 0 ? 1 : -1;
  for (const k of kinds) for (const sd of b ? [side] : [side, -side]) {
    const q = angle(k, a, b, sd); if (!q) continue; const P = q.p(), L = q.at(); if (!clear(P, L, [q.on, q.by])) continue; if (k !== 'two') { const f = a2.set(P.x - q.on.pos.x, 0, P.z - q.on.pos.z).normalize(); if (f.dot(q.on.fwd()) < .1) continue; }   // a face, not the back of a head
    const v0 = V().subVectors(P0, c ? c.L : L0).normalize(), v1 = V().subVectors(P, L).normalize(), turn = v0.angleTo(v1), big = (P.distanceTo(L) * Math.tan(q.fov * .00873)) / Math.max(.05, P0.distanceTo(c ? c.L : L0) * Math.tan(camera.fov * .00873)), same = (c ? c.on : null) === q.on; if (same && turn < .42 && big > .62 && big < 1.6) continue;   // too like the last one: it would look like a mistake
    const t0 = performance.now(), ok = open(P, L) && (k !== 'two' || open(P, head(a)) && open(P, head(b))); Film.ms = Math.max(Film.ms || 0, performance.now() - t0); if (!ok) { Film.shut = (Film.shut || 0) + 1; continue; }
    Film.cuts++; Film.cov = { ...q, k, id, t: 0, quiet: 0, L: L.clone(), P: P.clone(), lv: V(), lag: 4, dir: Film.cuts % 2 ? 1 : -1, kick: 1, roll: q.roll || 0, who: a, soft: SOFT.has(EMO[id]?.[0]) }; Film.log?.push([+G.t.toFixed(1), id, k, a.as]); return true;
  } return false;
}
// a line begins. d: how long it lasts
export function covers(a, d, id) {
  const s = G.shot, c = Film.cov; if (!s) return; s.lines++; if (s.keep || G.inBg || G.stage?.away || !a?.bone || !seen(a) || a.fly && a.air || a.doing?.prop) { if (c && c.on !== a) Film.cov = null; return; }
  if (s.was && (head(a).distanceTo(s.L || s.was) > 6.5 || s.was.distanceTo(s.L || s.was) > 13) || s.v > .5) { Film.cov = null; return; }
  const b = partner(a), m = EMO[id]?.[0], hard = HARD.has(m), soft = SOFT.has(m); if (c && c.on === a && c.t < 2.2) { c.until = 0; return; }   // the same person, still talking
  if (s.lines < 2 && s.t < 1.6 && !(d > 5)) return;   // let them see where they are first
  const n = s.lines + s.n, kinds = soft ? n % 3 ? ['close', 'side', 'mid', 'over'] : ['side', 'close', 'over', 'mid'] : COLD.test(a.id) && G.beat && +G.beat.id > 15 ? ['low', 'close', 'over', 'mid'] : hard ? ['close', 'low', 'over', 'mid'] : n % 4 === 3 ? ['two', 'over', 'mid', 'close'] : n % 2 ? ['over', 'mid', 'close', 'side'] : ['mid', 'over', 'side', 'close'];
  const start = d > 5 && s.lines < 2 ? 1.7 : 0; Film.next = null; if (start) Film.next = { t: start, f: () => cut(kinds, a, b, id) }; else cut(kinds, a, b, id);
  if (b && d > 4.4 && !start) Film.next = { t: d * (.52 + (n % 3) * .06), f: () => { const w = n % 2; w ? cut(['close', 'mid', 'side'], b, a, id) || cut(['close', 'side'], a, b, id) : cut(soft ? ['side', 'close'] : ['close', 'side', 'two'], a, b, id) || cut(['close', 'mid'], b, a, id); } };
}
// a cut away from the master, for as long as somebody is speaking. P and L are replaced
export function edit(s, P, L, dt, talking) {
  const x = Film.next; if (x && !talking) Film.next = null; else if (x && (x.t -= dt) <= 0) { Film.next = null; if (!s.keep) x.f(); }
  const c = Film.cov; if (!c) return null; c.t += dt; c.quiet = talking ? 0 : c.quiet + dt; if (c.quiet > .85 || !seen(c.on) || c.by && !seen(c.by) || Math.hypot(c.on.vel.x, c.on.vel.z) > 1.3) { Film.cov = null; s.kick = 1; s.t0 = 0; return null; }
  const p = c.p(), l = c.at(); if (dt > 0) { c.P.lerp(p, 1 - Math.exp(-4 * dt)); follow(c, l, dt); } const e = 1 - Math.exp(-c.t / 5); a1.subVectors(c.P, c.L).multiplyScalar(1 - (c.soft ? .2 : .11) * e).applyAxisAngle(UP, c.dir * (c.soft ? .03 : .09) * e); P.copy(c.L).add(a1); L.copy(c.L); return c;
}
/* ---------- the lens ---------- */
// what is sharp. The focus is pulled from one face to the next, not switched
export function lens(on, d, dt, snap) {
  const wide = Film.cov?.by ? .5 : 1, near = clamp((13 - d) / 9), want = on && !G.stage?.away ? wide * near * clamp((62 - camera.fov) / 26, .15, 1) : 0; Film.apt = snap ? want : damp(Film.apt, want, 6, dt); Film.focus = snap || Film.focus > 200 ? d : damp(Film.focus, d, 5.5, dt); R.apt = Film.apt; R.focus = Film.focus;
}
// the first half second after a cut: the frame is found, not given
export const settle = (s, dt) => { const k = s.kick || 0; if (k <= .002) return 0; s.kick = k * Math.exp(-5.5 * dt); return k * Math.sin(s.kick * 7) * .011 * Math.min(1, Save.set.shake); };
