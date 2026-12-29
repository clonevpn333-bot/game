// Weight. What hangs, swings; what stands, bends; what is dropped, falls. Nothing in here is eased
import { V, clamp, wrap } from './math.js';
const GR = 22;
// Somebody held by the scruff: a chest and a pair of hips on a string, with air going past them
export class Dangle {
  constructor(piv, hip, v, h) { const d = V.sub(hip, piv), n = V.norm(d); this.L = [.27, .27]; this.p = piv.slice(); this.a = V.mad(piv, n, this.L[0]); this.b = V.mad(piv, n, this.L[0] + this.L[1]); this.av = v.slice(); this.bv = v.slice(); this.h = h; this.hv = 0; this.pull = 0; this.dn = n; this.dn2 = n; }
  // piv: where he is held now. o.air: drag. o.load: { p, v, m, l }, something he will not let go of. o.face: which way he would come to rest
  step(piv, dt, o = {}) { if (dt <= 0) return; const N = Math.max(2, Math.ceil(dt * 480)), h = dt / N, p0 = this.p, air = o.air ?? .5, pv = V.mul(V.sub(piv, p0), 1 / dt); let T = 0;
    for (let i = 1; i <= N; i++) { const P = V.lerp(p0, piv, i / N), A0 = this.a, B0 = this.b, f = q => { q[1] -= GR * h; for (let j = 0; j < 3; j++) q[j] -= q[j] * air * h; }; f(this.av); f(this.bv); { const u = V.norm(V.sub(B0, p0))[1] + .30; if (u > 0) { this.bv[1] -= 160 * u * h; this.av[1] -= 90 * u * h; } }
      let a = V.mad(A0, this.av, h), b = V.mad(B0, this.bv, h), W = o.load, w = W && W.p, w0 = w; if (W) { W.v[1] -= GR * h; w = V.mad(w, W.v, h); if (w[1] < W.y) w[1] = W.y; }
      for (let k = 0; k < 6; k++) { a = V.mad(P, V.norm(V.sub(a, P)), this.L[0]); const d = V.sub(b, a), l = V.len(d), e = (l - this.L[1]) / l; a = V.mad(a, d, e * .35); b = V.mad(b, d, -e * .65); if (W) { const q = V.sub(w, a), m = V.len(q); if (m > W.l) { const x = (m - W.l) / m; w = V.mad(w, q, -x * .8); a = V.mad(a, q, x * .10); b = V.mad(b, q, x * .10); } } }
      a = V.mad(P, V.norm(V.sub(a, P)), this.L[0]); const old = this.av; this.av = V.mul(V.sub(a, A0), 1 / h); this.bv = V.mul(V.sub(b, B0), 1 / h); T = Math.max(T, V.len(V.sub(this.av, old)) / h);
      // his own stiffness: the back is not a chain, and it soaks some of it up
      { const c = Math.exp(-h * 2.8); for (let j = 0; j < 3; j++) { const m = (this.av[j] + this.bv[j]) / 2; this.bv[j] = m + (this.bv[j] - m) * Math.exp(-h * 9); this.av[j] = pv[j] + (this.av[j] - pv[j]) * c; this.bv[j] = pv[j] + (this.bv[j] - pv[j]) * c; } }
      this.a = a; this.b = b; if (W) { W.v = V.mul(V.sub(w, w0), 1 / h); W.p = w; } }
    this.p = piv.slice(); this.pull += (clamp((T / GR - 1) * .05, 0, .30) + (o.load ? .16 : 0) - this.pull) * (1 - Math.exp(-dt * 22)); this.dn = V.norm(V.sub(this.b, piv)); this.dn2 = V.norm(V.sub(this.b, this.a)); this.dn1 = V.norm(V.sub(this.a, piv));
    // he turns on it, like anything on a string
    this.hv += (wrap((o.face ?? this.h) - this.h) * 15 - this.hv * 1.7) * dt; this.h = wrap(this.h + this.hv * dt); }
  pose(H, o = {}) { const f = [Math.sin(this.h), 0, Math.cos(this.h)], X = [f[2], 0, -f[0]], c = V.sub(this.dn2, this.dn1 || this.dn2), P = V.mad(this.p, f, o.off || 0); return Object.assign(H, { mode: 'foot', p: V.mad(P, this.dn, .7), h: this.h, fw: f, up: V.mul(this.dn, -1), limp: { p: P, g: this.dn, fold: clamp(.12 + V.dot(c, f) * .9, -.5, .7), bend: clamp(V.dot(c, X) * .9, -.6, .6), kick: o.kick ?? 1, str: this.pull }, on: false, v: 0, vy: 0, r: 0, w: .1, spin: undefined, lean: 0, wob: 0, sit: 0, crouch: 0, landT: 9 }); }
}
// Something heavy on two legs. The body is a weight on springs; it can only go up by pushing, and it can only push with its feet on something
export class Hopper {
  // y: how high the body is over the ground. stand: where it likes to be. full: legs straight
  constructor(o) { Object.assign(this, { y: o.stand, v: 0, z: 0, vz: 0, st: 'stand', t: 0, g: 80, dip: .30, k: 150, ...o }); this.want = this.stand; }
  land(v) { this.v = v; this.st = 'stand'; this.vz = 0; this.t = 0; return this; }
  hop(up, fwd, low) { if (this.st !== 'stand') return; this.st = 'dip'; this.t = 0; this.up = up; this.fwd = fwd; this.low = low ?? this.stand * .70; }
  crouch(y) { this.want = y; }
  step(dt) { const N = Math.max(1, Math.ceil(dt * 240)), h = dt / N; let ev = null; for (let i = 0; i < N; i++) { this.t += h;
      if (this.st === 'air') { this.v -= this.g * h; this.y += this.v * h; this.z += this.vz * h; if (this.v < 0 && this.y <= this.full * .97) { this.st = 'stand'; this.t = 0; this.lv = this.v; this.vz = 0; ev = 'land'; } continue; }
      if (this.st === 'push') { const a = this.up * this.up / (2 * Math.max(.5, this.full - this.y0)); this.v += a * h; this.vz += this.fwd * h * a / this.up; this.y += this.v * h; this.z += this.vz * h; if (this.y >= this.full) { this.st = 'air'; this.t = 0; ev = 'off'; } continue; }
      const w = this.st === 'dip' ? this.low : this.want, k = this.st === 'dip' ? 260 : this.k; this.v += ((w - this.y) * k - this.v * Math.sqrt(k) * (this.st === 'dip' ? 1.8 : 1.05)) * h; this.y = Math.max(this.full * .655, this.y + this.v * h); if (this.st === 'dip' && this.t > this.dip) { this.st = 'push'; this.v = 0; this.y0 = this.y; ev = 'push'; } } return ev; }
}
