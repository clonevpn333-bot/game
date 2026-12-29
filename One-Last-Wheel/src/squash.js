// Rubber. He and his wheel are one lump of it: they sink before a jump, stretch along the way they are thrown and flatten when they land.
// It bends the finished picture only, in world space, so the paws stay on the rim and the physics never knows.
import * as THREE from 'three'; import { V, clamp, sat, lerp, damp } from './math.js';
const A = new THREE.Matrix4(), B = new THREE.Matrix4();
export class Squash {
  constructor() { this.x = 0; this.v = 0; this.ax = [0, 1, 0]; this.smear = 0; this.sd = [0, 1, 0]; this.t = 0; }
  // k: how far off full size the wheel is allowed to go. A bottle cap is stiffer than a doughnut
  static give = { cap: .85, cog: .8, yoyo: 1, donut: 1.35, cheese: 1.4 };
  hit(e, r) { const g = Squash.give[r.id] ?? 1; if (e.t === 'land') { const q = sat((e.v - 2.5) / 13); if (q > 0) { this.x = Math.min(this.x, -.10 - .30 * q * g); this.v = -3 * q; this.ax = r.n.slice(); if (q > .45) this.smear = 0; } } if (e.t === 'jump') { this.v += (2 + 5.5 * e.c) * g; this.x = Math.max(this.x, .05 + .12 * e.c * g); if (e.c > .3) { this.smear = .075 + .035 * e.c; this.sk = .12 + .30 * e.c * g; this.sd = V.norm(r.vel); } } if (e.t === 'boost' || e.t === 'spin' || e.t === 'flat') { this.smear = .08; this.sk = .42; this.sd = V.norm(r.vel); } if (e.t === 'bump') { this.x = Math.min(this.x, -.12 - .02 * Math.min(8, e.v)); this.ax = [Math.sin(r.h), 0, Math.cos(r.h)]; } }
  step(dt, r, calm) { this.t += dt; const g = Squash.give[r.id] ?? 1, sp = V.len(r.vel), c = r.charge || 0, air = !r.on && r.air > .05 && !r.rope; let to = 0; if (c > 0 && r.on) { to = -.21 * g * (1 - (1 - c) ** 2) - (c >= 1 ? .014 * Math.sin(this.t * 52) : 0); this.ax = r.n.slice(); } else if (air) to = clamp((Math.abs(r.vel[1]) - 5) / 26, 0, .26) * g;
    if (air && this.x > -.02 && sp > 3) this.ax = V.norm(V.lerp(this.ax, V.dot(this.ax, r.vel) < 0 ? V.mul(r.vel, -1 / sp) : V.mul(r.vel, 1 / sp), 1 - Math.exp(-14 * dt))); const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, w = c > 0 ? 17 : 24, z = c > 0 ? .8 : .30; for (let i = 0; i < n; i++) { this.v += ((to - this.x) * w * w - 2 * z * w * this.v) * h; this.x = clamp(this.x + this.v * h, -.46, .42); } this.smear = Math.max(0, this.smear - dt); this.k = calm ? .45 : 1; }
  // one stretch along a line through o: s times as long, and as much thinner as it is longer
  bend(d, s, o) { const t = 1 / Math.sqrt(s), k = s - t, [x, y, z] = d; A.set(t + k * x * x, k * x * y, k * x * z, 0, k * x * y, t + k * y * y, k * y * z, 0, k * x * z, k * y * z, t + k * z * z, 0, 0, 0, 0, 1); const e = A.elements; e[12] = o[0] - (e[0] * o[0] + e[4] * o[1] + e[8] * o[2]); e[13] = o[1] - (e[1] * o[0] + e[5] * o[1] + e[9] * o[2]); e[14] = o[2] - (e[2] * o[0] + e[6] * o[1] + e[10] * o[2]); return A; }
  free(...list) { for (const o of list) if (o) o.matrixAutoUpdate = true; }
  apply(r, p, list) { const x = this.x * this.k, on = Math.abs(x) > .004, sm = this.smear > 0; if (!on && !sm) return; B.identity(); if (on) { const foot = x < 0 || r.jT < .22 ? V.mad(p, this.ax, -r.k.r) : p; B.multiply(this.bend(this.ax, 1 + x, foot)); }
    // a few frames of smear: the back has not left yet and the front is already there
    if (sm) B.premultiply(this.bend(this.sd, 1 + this.sk * this.k * Math.min(1, this.smear / .05), V.mad(p, this.sd, -r.k.r * .9))); for (const o of list) { if (!o) continue; o.updateMatrix(); o.matrix.premultiply(B); o.matrixAutoUpdate = false; o.matrixWorldNeedsUpdate = true; o.updateMatrixWorld(true); } }
}
