// When a fight is big enough, the place it is happening in takes part.
// The ground outside the fight tears into slabs and goes up; the worlds it is going up to come lower. How far depends on how far the fight has got.
import { THREE, V, clamp, lerp, damp, smooth, rnd, TAU, R, S, Save, camera, G, shot, rec, loop } from './game.js'; import { world } from './stages.js'; import { pieces } from './torn.js'; import { glowMap } from './crash.js';
// c: middle, r: nearest and furthest slab, H: how high they go, y: the ground there if the plan does not say, sky: [world, where it comes down to]
const AT = {
  school: { kind: 'school', c: [-6, 14], r: [50, 100], H: [11, 50], n: 18, s: [1, 2.7], glow: '#ff7a30', up: .8, side: '#6e5a46', sky: ['near', [-380, 280, -560]], arc: '#ffb07a' },
  castle: { kind: 'veyr', c: [0, -6], r: [34, 84], H: [19, 52], n: 18, s: [1, 2.4], glow: '#4affa4', up: .3, side: '#7c8494', arc: '#a8d8ff', w: [560, [980, 860, -1500], [760, 560, -1300]] },
  court: { kind: 'veyr', c: [0, -38], r: [36, 74], H: [30, 58], n: 15, s: [1, 2.2], glow: '#4affa4', up: .3, side: '#7c8494', arc: '#8affc0', w: [620, [700, 760, -1300], [420, 520, -1150]] },
  // the city round her, turning with the rest of it
  rubble: { kind: 'burnt', c: [0, -8], r: [25, 74], H: [7, 38], n: 21, s: [.8, 2], glow: '#ff3a1c', up: .7, side: '#5c4a42', arc: '#ffb0a0', orbit: .055 },
  // what is left of a floor
  abstract: { kind: 'veyr', c: [0, 0], r: [15, 52], H: [3, 28], y: -13, n: 16, s: [.45, 1.5], glow: '#3affa0', up: .45, side: '#5c6f6a', arc: '#8affc0', orbit: -.02 },
  street: { kind: 'street', c: [0, 0], r: [36, 96], H: [28, 58], n: 15, s: [1, 2.1], glow: '#ff8a4a', up: .6, side: '#8a7a6a', arc: '#ffc08a' },
};
class Grand {
  constructor(st, o) {
    this.st = st; this.o = o; this.k = 0; this.to = 0; this.t = 0; this.arc = 3; const F = Save.set.quality ? 1 : .7, u = this.u = { value: new THREE.Color(o.glow).multiplyScalar(o.up) }, P = pieces(o.kind, u), N = Math.round(o.n * F), mk = (L, n) => ({ n, m: L.map(([g, mt]) => { const q = new THREE.InstancedMesh(g, mt, n); q.frustumCulled = false; q.castShadow = q.receiveShadow = false; q.visible = false; st.add(q); return q; }) });
    this.sets = P.big.map((L, i) => mk(L, Math.floor(N / 3) + (i < N % 3 ? 1 : 0))); const cnt = [0, 0, 0]; this.L = [];
    for (let j = 0; j < N; j++) { const a = j % 3, an = j * 2.39996 + rnd(-.2, .2), f = (j + .5) / N, r = lerp(o.r[0], o.r[1], Math.sqrt(f)), x = o.c[0] + Math.sin(an) * r, z = o.c[1] + Math.cos(an) * r; this.L.push({ q: this.sets[a], i: cnt[a]++, x, z, s: lerp(o.s[0], o.s[1], f * .6 + rnd() * .4), big: 1, y0: o.y ?? st.floor(x, z), H: lerp(o.H[0], o.H[1], f * .5 + rnd() * .5), at: lerp(.04, .74, (j * .618) % 1), ry: rnd(TAU), ax: rnd(-.3, .3), az: rnd(-.3, .3), ph: rnd(TAU), up: 0 }); }
    // the loose stones that came up with each of them, and are still coming off
    const nb = this.L.length, M2 = Math.round(nb * 6 * F), ss = P.st.map(L => mk(L, Math.ceil(M2 / 2))), c2 = [0, 0]; this.sets.push(...ss); for (let j = 0; j < M2; j++) { const b = this.L[j % nb], a = j % 2, an = rnd(TAU), r = b.s * rnd(2, 10.5); this.L.push({ q: ss[a], i: c2[a]++, x: b.x + Math.sin(an) * r, z: b.z + Math.cos(an) * r, s: b.s * rnd(.22, .6) * (rnd() < .16 ? 2.4 : 1), y0: b.y0, H: Math.max(1, b.H + (o.y ? 0 : 0) - b.s * rnd(-3, 13)), at: Math.min(.79, b.at + rnd(0, .06)), ry: rnd(TAU), ax: rnd(-1.4, 1.4), az: rnd(-1.4, 1.4), ph: rnd(TAU), up: 0, sp: rnd(1, 4) }); }
    this.nb = nb; const gm = this.gm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowMap(), color: o.glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .8 }), nb); gm.frustumCulled = false; gm.renderOrder = 4; gm.visible = false; st.add(gm); if (o.y !== undefined) gm.count = 0;
    if (o.w) { this.w = world(st, o.w[0], o.w[1], { seed: 5.2, sun: [-.6, .45, .6], haze: .16, hazeC: '#4a5a7c', hurt: .2, night: .7 }); this.w0 = V(...o.w[1]); this.w1 = V(...o.w[2]); this.h0 = .2; } const w = o.sky && st[o.sky[0]]; if (w && o.sky[1]) { this.w = w; this.w0 = w.position.clone(); this.w1 = V(...o.sky[1]); this.h0 = w.userData.u?.hurt?.value ?? 0; }
    this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); st.ticks.push(dt => this.tick(dt));
  }
  // the land back where it was and the worlds back where they hang
  off() { const st = this.st; this.dead = 1; for (const q of this.sets) for (const m of q.m) { st.scene.remove(m); m.dispose(); m.geometry.dispose(); } st.scene.remove(this.gm); this.gm.dispose(); this.gm.geometry.dispose(); if (this.w) { if (this.o.w) st.scene.remove(this.w); else { this.w.position.copy(this.w0); if (this.w.userData.u?.hurt) this.w.userData.u.hurt.value = this.h0; } } if (st.grand === this) st.grand = null; }
  tick(dt) {
    const o = this.o, st = this.st, { M, Q, E } = this; if (this.dead) return false; if (st.away) return; this.t += dt; this.k = damp(this.k, this.to, .55, dt); const k = this.k, on = k > .01; if (on !== this.on) { this.on = on; for (const q of this.sets) for (const m of q.m) m.visible = on; this.gm.visible = on && this.gm.count > 0; } if (!on) return; const P = V(), Z = V(); let n = 0;
    for (const L of this.L) {
      const u = clamp((k - L.at * .8) / .24); if (u > 0 && !L.up) { L.up = 1; if (L.big && this.t > 1 && o.y === undefined) { const p = V(L.x, L.y0 + .3, L.z); st.fx.dust(p, 3 + L.s); st.fx.burst(p, { kind: 'shard', n: 10, col: [o.side], speed: 11, up: 11, size: .5, life: 1.7 }); if ((this.q || 0) < this.t) { this.q = this.t + 1.1; rec('land_break', { at: p, vol: .5, rate: rnd(.8, 1.1) }) || S.boom(p, .4); R.shake = Math.max(R.shake, .16); } } }
      const e = u * u * (3 - 2 * u), y = L.y0 - (1 - e) * L.s * 1 + e * (L.H + Math.sin(this.t * .35 + L.ph) * .6); E.set(L.ax * e + Math.sin(this.t * .21 + L.ph) * .05 * e, L.ry + this.t * .03 * (L.sp || 1) * e * (L.ax > 0 ? 1 : -1), L.az * e); Q.setFromEuler(E); P.set(L.x, y, L.z); if (o.orbit) { const w = this.t * o.orbit * (.5 + k) * e, cs = Math.cos(w), sn = Math.sin(w), dx = L.x - o.c[0], dz = L.z - o.c[1]; P.x = o.c[0] + dx * cs - dz * sn; P.z = o.c[1] + dx * sn + dz * cs; } Z.setScalar(u > 0 ? L.s : .0001); M.compose(P, Q, Z); for (const m of L.q.m) m.setMatrixAt(L.i, M);
      if (L.big && o.y === undefined) { P.y = L.y0 + .06; Z.setScalar(L.s * 15 * Math.min(1, e * 3)); M.makeScale(Math.max(.001, Z.x), 1, Math.max(.001, Z.x)).setPosition(P); this.gm.setMatrixAt(n++, M); }
    }
    for (const q of this.sets) for (const m of q.m) m.instanceMatrix.needsUpdate = true; this.gm.instanceMatrix.needsUpdate = true; this.gm.material.opacity = .55 + Math.sin(this.t * 2.2) * .12;
    if (rnd() < dt * 9 * k) { const L = this.L[Math.random() * this.nb | 0]; if (L.up) st.fx.burst(V(L.x + rnd(-4, 4) * L.s, L.y0 + L.H - 4 * L.s, L.z + rnd(-4, 4) * L.s), rnd() < .4 ? { kind: 'smoke', n: 1, col: o.side, speed: .4, up: -2.2, size: 1.6, life: 3 } : { kind: 'shard', n: 2, col: [o.side], speed: .6, up: -1, size: rnd(.12, .4), life: 2.6 }); }
    if (this.w) { const e = smooth(0, 1, k); this.w.position.lerpVectors(this.w0, this.w1, e); if (this.w.userData.u?.hurt) this.w.userData.u.hurt.value = lerp(this.h0, .62, e); }
    // the sky finding the ground
    if (k > .3 && (this.arc -= dt) < 0) { this.arc = rnd(2.4, 5.5) / (.4 + k); const L = this.L[Math.random() * this.nb | 0], p = V(L.x, L.y0 + (L.up ? L.H * .8 : 0), L.z), a = p.clone().add(V(rnd(-14, 14), 62, rnd(-14, 14))); st.fx.bolt(a, p, { w: .3, life: .3, col: o.arc, j: 3.2 }); if (o.y === undefined) st.fx.bolt(p, V(L.x + rnd(-2, 2), L.y0, L.z + rnd(-2, 2)), { w: .16, life: .26, col: o.arc, j: 1.2 }); st.fx.light(p, o.arc, 260, .3, 70); S.thunder(p, .35 + k * .3); R.lift = Math.max(R.lift || 0, .02); }
    loop('grand', { smp: 'sky_strain', sg: 3, noise: 1, type: 'lowpass', f: 180, vol: k * .16, glide: .5 });
  }
}
// how bad it is now, 0 to 1. It only ever gets worse
export const rise = (st, k, now) => { const o = AT[st.key]; if (!o) return null; const g = st.grand ||= new Grand(st, o); g.to = Math.max(g.to, clamp(k)); if (now) g.k = g.to; return g; };
// the whole of it, seen from far enough away to be the size it is, while the fight goes on without anybody watching the clock
export function* wide(st, p0, p1, at, T = 2.6, o = {}) {
  if (G.shot || G.failing || !G.hero || G.hero.dead) return; const h = G.hero, yw = G.cam.yaw, pt = G.cam.pitch, i0 = h.inv; G.ctl = false; h.vel.set(0, 0, 0); let u = 0; let A = V(...p0), B = V(...p1); const C = Array.isArray(at) ? V(...at) : at, y = p => { p.y = Math.max(p.y, st.floor(p.x, p.z) + 1.2); return p; };
  // never from inside a house: if a wall stands between here and what we came to see, walk round to somewhere it does not
  { const c = typeof C === 'function' ? C().clone() : C.clone(), ok = p => { const q = y(p.clone()), d = c.clone().sub(q); return st.blocked(q, q.clone().addScaledVector(d, .8)) >= 1; }; if (!ok(A) || !ok(B)) { let F = null; const go = [A, B].map(p => p.clone().sub(c)); for (const sc of [1, .8, .62, .46]) { for (const an of [0, .3, -.3, .6, -.6, .95, -.95, 1.4, -1.4]) { const t = go.map(q => q.clone().applyAxisAngle(V(0, 1, 0), an).setLength(q.length() * sc).add(c)); if (ok(t[0]) && ok(t[1])) { F = t; break; } } if (F) break; } if (!F) { G.ctl = true; return; } [A, B] = F; } }
  shot(() => y(A.clone().lerp(B, smooth(0, T, u))), C, { fov: o.fov || 58, sway: 1.5, still: 1, keep: 1 }); if (o.snd) rec(o.snd, { vol: o.vol ?? .8 }); R.shake = Math.max(R.shake, .3);
  if (st.grand) st.grand.wide = 1; try {
  while (u < T) { const dt = yield; u += Math.min(dt * 1, .05); h.inv = Math.max(h.inv || 0, .4); } } finally { if (st.grand) st.grand.wide = 0; }
  if (G.hero !== h || G.failing) return; shot(null); G.cam.yaw = yw; G.cam.pitch = pt; h.inv = Math.max(i0 || 0, .7); G.ctl = true;
}
