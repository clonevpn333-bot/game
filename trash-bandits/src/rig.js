import { THREE, v3, Q4, clamp, lerp, damp, sstep, G, rr } from './core.js'; import { gunMesh, gunInfo, GUN } from './guns.js'; import { TRIG, FIST, CUP, REST, FLAT } from './body.js'; import { chips } from './fx.js';
/* puts a weapon in somebody's hands. The gun is aimed from the shoulder, the wrists are worked out from the gun,
   and when the arms have moved the gun is locked to the right palm, so it can never drift away from it. */
const eu = new THREE.Euler(), m4 = new THREE.Matrix4(), q1 = new Q4(), q2 = new Q4(), t1 = v3(), t2 = v3(), X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1), { sin, cos, min, max, PI } = Math;
const base = (x, y, z) => new Q4().setFromRotationMatrix(m4.makeBasis(x, y, z)), rot = (a, t) => new Q4().setFromAxisAngle(a, t);
const SIDE = base(v3(-1, 0, 0), v3(0, 0, 1), v3(0, 1, 0)), UNDER = base(v3(0, -1, 0), v3(-1, 0, 0), v3(0, 0, -1)), PALM = base(v3(0, 1, 0), v3(0, 0, 1), v3(1, 0, 0));
const grip = (rake, x, y, z, yw = .30) => ({ p: v3(x, y, z), q: rot(X, -rake).multiply(rot(Y, yw)).multiply(SIDE) }), under = (y, z) => ({ p: v3(-.040, y - .026, z + .016), q: rot(Y, .42).multiply(rot(Z, .50)).multiply(UNDER) }), palm = (y, z = .046) => ({ p: v3(0, y, z), q: PALM.clone() });
const PIST = { p: v3(-.050, -.050, .052), q: rot(X, -.24).multiply(rot(Y, -.62)).multiply(SIDE) };
export const HOLD = {
  pistol: { r: grip(.24, .036, -.040, .070), l: PIST }, revolver: { r: grip(.30, .034, -.044, .070), l: PIST }, rifle: { r: grip(.34, .034, -.048, .070), l: under(.010, -.315), butt: [-.004, .285], long: 1 }, pump: { r: grip(.55, .034, -.040, .072), l: under(.004, -.36), butt: [-.022, .262], long: 1 },
  mallet: { r: grip(0, .032, -.052, .060) }, bomb: { r: palm(-.098) }, bottle: { r: grip(0, .046, -.060, .062) }, radio: { r: palm(-.062) }, mat: { r: palm(-.075) } };
/* open hands on a box, a bar or a wheel. L = the carrier's left, F = forward */
export const palmsIn = (L, F, up = Y) => base(L, t2.copy(F).negate(), up), palmDown = (s, L, F) => base(t1.copy(Y).multiplyScalar(s), t2.copy(F).negate().clone(), L.clone().multiplyScalar(-s));
export class Rig {
  constructor(scene) { this.scene = scene; this.m = {}; this.k = null; this.p = v3(); this.q = new Q4(); this.gk = 0; this.gv = 0; this.fresh = 0; this.up = 0; }
  mesh(k) { return this.m[k] ??= (m => { m.traverse(o => o.layers.enableAll()); this.scene.add(m); return m; })(gunMesh(k)); }
  hide() { for (const k in this.m) this.m[k].visible = false; this.k = null; }
  muzzle(o = v3()) { return o.fromArray(gunInfo(this.k).muz).applyQuaternion(this.q).add(this.p); }
  kick(k) { this.gv += 15 * k; }
  /* a = { k, aim 0..1, yaw, pitch, rel (0..1 progress or 0), swing, run, by (body yaw) }. fills s for Body.update */
  pose(dt, s, a) {
    const k = a.k, H = HOLD[k], long = !!H.long; if (this.k !== k) { this.hide(); this.k = k; this.up = 0; } this.up = damp(this.up, 1, 11, dt); const n = Math.ceil(dt / .008), h = dt / n; for (let i = 0; i < n; i++) { this.gv += (-this.gk * 420 - this.gv * 27) * h; this.gk += this.gv * h; } this.a = a; s.grips = [null, null]; s.gripQ = [null, null]; s.fing = [CUP, long || k === 'pistol' || k === 'revolver' ? TRIG : k === 'bomb' || k === 'radio' || k === 'mat' ? CUP : FIST]; this.fing = s.fing[1];
    const free = !long && a.aim < .06 && !a.rel && !a.swing; this.free = free; s.snap = 1; if (!free) { s.blade = long ? -lerp(.38, .80, a.aim) : k === 'mallet' ? -.35 : H.l ? -.22 * a.aim : -.5 * a.aim; s.cheek = long ? a.aim : 0; s.elbow = long ? [.10, lerp(.55, .85, a.aim)] : [.45, .45]; } s.rig = b => this.solve(b, s, H, long, free, a);
  }
  solve(b, s, H, long, free, a) {
    if (free) { b.cv[1] = b.cv[1].map((v, i) => lerp(v, this.fing[i], .3)); s.free = 1; return; } const sl = b.root.scale.x, by = a.by, F = v3(sin(by), 0, cos(by)), Rt = v3(-F.z, 0, F.x), sR = b.wpos('armR'), sL = b.wpos('armL'), D = v3(sin(a.yaw) * cos(a.pitch), sin(a.pitch), cos(a.yaw) * cos(a.pitch)), Ra = v3(-cos(a.yaw), 0, sin(a.yaw)), U = v3().crossVectors(Ra, D), u = sstep(0, 1, a.aim), gk = this.gk, P = v3(), Q = new Q4(), rel = a.rel || 0, rk = rel ? sstep(0, .15, rel) * (1 - sstep(.86, 1, rel)) : 0;
    if (this.k === 'mallet' || !H.l) { // one hand, thrown from the hip
      const w = a.swing || 0, thr = this.k !== 'mallet'; const W = w < 0 ? w : w, wind = max(0, -W), hit = max(0, W); P.copy(sR).addScaledVector(D, (thr ? .20 : .27) - wind * .34 + hit * .16).addScaledVector(Ra, .05 + wind * .10 - hit * .22).addScaledVector(Y, (thr ? .06 : -.03) + wind * .22 - hit * .10); Q.setFromEuler(eu.set(a.pitch + .18 + wind * 1.55 - hit * 1.75, a.yaw + PI + wind * .45 + hit * .45, 0, 'YXZ'));
    } else {
      q1.setFromEuler(eu.set(a.pitch + gk * (long ? .9 : 1.9), a.yaw + PI, 0, 'YXZ')); if (long) { t1.set(0, H.butt[0], H.butt[1]).applyQuaternion(q1); P.copy(sR).addScaledVector(D, .050 - gk * .55).addScaledVector(U, .010).addScaledVector(Ra, -.030).sub(t1); } else P.copy(sR).lerp(sL, .5).addScaledVector(D, .385 - gk * .75).addScaledVector(U, .085 + gk * .15).addScaledVector(Ra, .035);
      const rn = a.run || 0, st = sin(b.ph * PI * 2), lo = v3().copy(sR).addScaledVector(F, long ? lerp(.15, .16, rn) : .22).addScaledVector(Rt, long ? lerp(-.02, -.05, rn) + st * .035 * rn : -.03).addScaledVector(Y, (long ? lerp(-.235, -.150, rn) : -.12) + cos(b.ph * PI * 4) * .02 * rn); q2.setFromEuler(eu.set(long ? lerp(-.50, .62, rn) + st * .06 * rn : -.45, by + PI + (long ? lerp(.62, .95, rn) : .1), long ? lerp(.1, .35, rn) : 0, 'YXZ')); P.lerp(lo, 1 - u); Q.copy(q2).slerp(q1, u);
      if (rk) { P.addScaledVector(Y, -.05 * rk).addScaledVector(F, -.05 * rk); Q.slerp(q1.setFromEuler(eu.set(.42, a.yaw + PI + .35, .55, 'YXZ')), rk * .85); }
    } P.y -= (1 - this.up) * .22; Q.premultiply(q1.setFromAxisAngle(Rt, (this.up - 1) * .9));
    const wr = H.r.p.clone().applyQuaternion(Q).add(P); t1.subVectors(wr, sR); const mx = .438 * sl, l = t1.length(); if (l > mx) { t1.multiplyScalar(mx / l - 1); wr.add(t1); P.add(t1); } s.grips[1] = wr; s.gripQ[1] = Q.clone().multiply(H.r.q);
    if (H.l) { const pump = this.k === 'pump' ? a.rack || 0 : 0, lp = H.l.p.clone(); lp.z += pump * .085; const L = lp.applyQuaternion(Q).add(P), LQ = Q.clone().multiply(H.l.q); if (rel) { const well = t1.fromArray(long ? (this.k === 'pump' ? [-.03, -.005, -.10] : [-.02, -.16, -.13]) : [-.02, -.12, .02]).applyQuaternion(Q).add(P).clone(), belt = b.wpos('hips').addScaledVector(F, .11).addScaledVector(Rt, -.15).addScaledVector(Y, .06); const o = sstep(.04, .18, rel), d = sstep(.24, .42, rel), r = sstep(.52, .72, rel), e = sstep(.84, .97, rel); L.lerp(well, o).lerp(belt, d * (1 - r)); if (r > 0) L.lerp(well.addScaledVector(Y, -(1 - sstep(.70, .78, rel)) * .05), r); if (e) L.lerp(H.l.p.clone().applyQuaternion(Q).add(P), e); LQ.slerp(q1.setFromAxisAngle(Y, by), d * (1 - r)); s.fing[0] = d > .5 && r < .3 ? REST : FIST; }
      t1.subVectors(L, sL); const m2 = .452 * sl, l2 = t1.length(); if (l2 > m2) L.addScaledVector(t1, m2 / l2 - 1); s.grips[0] = L; s.gripQ[0] = LQ; }
  }
  /* after the arms have moved: lock the gun to the palm */
  lock(b) { const k = this.k; if (!k) return; const H = HOLD[k], m = this.mesh(k), h = b.bone('handR'); b.root.updateMatrixWorld(true); h.matrixWorld.decompose(t1, q1, t2); this.q.copy(q1).multiply(q2.copy(H.r.q).invert()); this.p.copy(H.r.p).applyQuaternion(this.q).negate().add(t1); m.position.copy(this.p); m.quaternion.copy(this.q); m.visible = true; this.fresh = G.t; const a = this.a, rel = a.rel || 0; if (m.slide) { m.slide.position.z = k === 'pump' ? (a.rack || 0) * .085 : k === 'revolver' ? 0 : max(0, min(.034, this.gk * .5)) + (rel > .86 ? sin((rel - .86) / .14 * PI) * .034 : 0); if (k === 'revolver') m.slide.position.x = rel ? -.03 * sstep(.05, .2, rel) * (1 - sstep(.85, .97, rel)) : 0; } if (m.mag) { const out = rel > .16 && rel < .56; if (out && !this.out) chips(this.p, 1, ['#3a3743'], { sp: .3, sz: .07, T: 6 }); this.out = out; m.mag.visible = !out; m.mag.position.y = rel >= .56 ? -.10 * (1 - sstep(.66, .78, rel)) : rel > 0 ? -.10 * sstep(.06, .16, rel) : 0; } }
  /* a spent case hops out of the side */
  eject() { if (!this.k) return; t1.set(.022, .07, -.05).applyQuaternion(this.q).add(this.p); t2.set(1, .7, .25).applyQuaternion(this.q); chips(t1, 1, [this.k === 'pump' ? '#b5342a' : '#e0b04a'], { sp: 2.2, sz: this.k === 'pump' ? .030 : .018, flat: .5, w: [0, 0, 0], dir: t2, T: 5 }); }
  dispose() { for (const k in this.m) this.m[k].removeFromParent(); }
}
