// The small one goes first. Somebody rode this whole way on the real physics (tools/trail.mjs) and he runs that ride again, every jump of it, at whatever speed keeps him just out of reach. He never waits far off and he is never gone.
import { V, clamp, sat, lerp, damp, wrap } from './math.js'; import { DT } from './physics.js'; import { TRAIL } from './trail.js';
const N = TRAIL.length, T = TRAIL.map(q => ({ p: q.slice(0, 3), air: !!q[3], i: q[4], m: q[5], l: q[5] >= 0 ? q.slice(6, 9) : null })), S = [0]; for (let k = 1; k < N; k++) S.push(S[k - 1] + V.len(V.sub(T[k].p, T[k - 1].p)));
for (let k = 0, g = 0; k < N; k++) { if (!T[k].air) g = k; T[k].a = g; } for (let k = N - 1, g = k; k >= 0; k--) { if (!T[k].air) g = k; T[k].b = g; } const END = S[N - 1];
export class Lead {
  // q: the Player he is. L: the level
  constructor(q, world, L) { this.q = q; this.world = world; this.gates = []; this.L = L; for (let k = 1; k < N; k++) for (let i = T[k - 1].i; i < T[k].i; i++) { const w = L.way[i], f = w.hold || w.ride; if (f) this.gates.push({ s: S[T[Math.max(0, k - 1)].a], f }); } this.me = 0; }
  // where a bit of the ride is now: some of it hangs from the ceiling
  shift(k) { const t = T[k]; if (t.m < 0) return [0, 0, 0]; const m = this.world.mov[t.m].b.translation(); return [m.x + t.l[0] - t.p[0], m.y + t.l[1] - t.p[1], m.z + t.l[2] - t.p[2]]; }
  at(k) { const t = T[k]; if (!t.air) return V.add(t.p, this.shift(k)); return V.add(t.p, V.lerp(this.shift(t.a), this.shift(t.b), (k - t.a) / Math.max(1, t.b - t.a))); }
  spot(k, f) { return k >= N - 1 ? this.at(N - 1) : V.lerp(this.at(k), this.at(k + 1), f); }
  near(p, a = 0, b = N) { let d = 1e9, r = a; for (let k = Math.max(0, a); k < Math.min(N, b); k++) { const q = T[k].p, e = (q[0] - p[0]) ** 2 + (q[2] - p[2]) ** 2 + 2 * (q[1] - p[1]) ** 2; if (e < d) { d = e; r = k; } } this.nd = d; return r; }
  // p: the big one. s: put him here instead of just ahead
  start(p, s) { const q = this.q; this.me = this.near(p); s ??= S[this.me] + 6; this.k = 0; while (this.k < N - 2 && S[this.k + 1] < s) this.k++; while (T[this.k].air) this.k++; this.f = 0; this.v = 0; this.idle = true; this.hy = this.hv = 0; this.turn = 1; this.vp = 0; this.sp = S[this.me]; this.ht = .4; const a = this.at(this.k), b = this.at(Math.min(N - 1, this.k + 3)); q.place('mini', a, Math.atan2(b[0] - a[0], b[2] - a[2])); q.run = this; q.r.b.setTranslation({ x: 0, y: -60, z: -90 }, true); q.r.b.setLinvel({ x: 0, y: 0, z: 0 }, true); q.r.pos = V.add(a, [0, q.r.k.r, 0]); q.r.prev = { p: q.r.pos.slice(), h: q.r.h, spin: 0, face: 1 }; q.r.face = 1; this.done = false; }
  get s() { return this.k >= N - 1 ? END : lerp(S[this.k], S[this.k + 1], this.f); }
  get gap() { return this.s - this.sp; }
  // how near the big one is, along the way and not through the walls
  watch(p, dt) { this.by = V.len(V.sub(p, this.q.r.pos)); let k = this.near(p, this.me - 24, this.me + 40); if (this.nd > 30) k = this.near(p); this.me = k; const o = this.sp; this.sp = S[k]; this.vp = damp(this.vp, clamp((this.sp - o) / Math.max(dt, .004), -4, 16), 5, dt); }
  step() {
    const q = this.q, r = q.r, s = this.s, was = T[this.k], air = was.air || T[Math.min(N - 1, this.k + 1)].air, gap = this.gap; r.prev = { p: r.pos.slice(), h: r.h, spin: r.spin, face: r.face };
    // through a gate he goes on ahead, and is waiting on the other side being unbearable about it
    let want = 5.6, stop = false; const late = END - s < 56, tight = this.by < 4; for (const g of this.gates) { if (g.s > s - 3 && g.s < s + 9) want = 10.5; if (Math.abs(g.s - s) < .3 && gap > (late ? 22 : 5) && !tight && !air && !g.f(this.L.now)) stop = true; } if (late) want = 36; if (tight) want = Math.max(want, gap + 5);
    if (gap < want) this.idle = false; else if (gap > want + 1.6) this.idle = true; let rate = 1;
    if (air) { rate = clamp(1.12 + (want - gap) * .11, 1.05, 1.6); this.f += DT / .05 * rate; }
    else { const V1 = stop ? 0 : this.idle ? (this.v > 2 ? 0 : 0) : clamp(Math.max(5.5, this.vp * 1.05) + (want - gap) * 2.6, 5.5, 21); this.v += clamp(V1 - this.v, -34 * DT, 30 * DT); const l = Math.max(.02, S[Math.min(N - 1, this.k + 1)] - S[this.k]); this.f += this.v * DT / l; }
    while (this.f >= 1 && this.k < N - 1) { const l0 = S[this.k + 1] - S[this.k]; this.f = (this.f - 1) * (T[this.k + 1].air ? 1 : l0 / Math.max(.02, (S[this.k + 2] ?? S[this.k + 1] + l0) - S[this.k + 1])); this.k++; } if (this.k >= N - 1) { this.k = N - 1; this.f = 0; this.done = true; }
    const p = this.spot(this.k, this.f), on = !(T[this.k].air || T[Math.min(N - 1, this.k + 1)].air), o = r.prev.p, vy = (p[1] + r.k.r + this.hy - o[1]) / DT, hz = Math.hypot(p[0] - o[0], p[2] - o[2]) / DT;
    if (!on && r.on && !this.hy) { r.sqV += 5; q.hear?.({ t: 'jump' }); } if (on && !r.on && !this.hy) this.thud(Math.max(2, -this.vy || 0)); if (!on) this.v = Math.max(this.v, Math.min(hz, 13)); this.vy = vy;
    // up on his toes, bouncing, because come ON
    if (on && this.v < .4) { this.ht -= DT; if (this.ht < 0 && !this.hy) { this.ht = .55 + Math.random() * .9; this.hv = 4.4 + Math.random() * 2; r.sqV += 5; q.hear?.({ t: 'jump' }); } } if (this.hv || this.hy) { this.hy += this.hv * DT; this.hv -= 24 * DT; if (this.hy <= 0) { const v = -this.hv; this.hy = this.hv = 0; this.thud(v); } }
    // he looks where he is going a little before he goes there
    let j = this.k, d = 0; while (j < N - 1 && d < 1.5) { d += S[j + 1] - S[j]; j++; } const a = this.at(j), dx = a[0] - p[0], dz = a[2] - p[2], h0 = r.h; if (Math.hypot(dx, dz) > .2) r.h += wrap(Math.atan2(dx, dz) - r.h) * (1 - Math.exp(-13 * DT)); r.yr = damp(r.yr || 0, (r.h - h0) / DT, 12, DT);
    const back = this.v < .6 && on ? 1 : 0; r.face = clamp(r.face + (back ? 1 : -1) * DT / .30, 0, 1); r.faceS = 1; r.about = 0;
    r.pos = [p[0], p[1] + r.k.r + this.hy, p[2]]; r.vel = [Math.sin(r.h) * hz, vy, Math.cos(r.h) * hz]; r.v = on ? this.v : hz; r.on = on && !this.hy; r.air = r.on ? 0 : r.air + DT; r.landT += DT; r.jT += DT; r.spin += r.v * DT / r.k.r; r.lean = damp(r.lean, on ? clamp(Math.atan(r.v * r.yr / 22) * .9, -.7, .7) : 0, 9, DT); r.steer = clamp(-r.yr * .4, -1, 1); r.thr = this.v > .5 ? 1 : 0; r.pitch = damp(r.pitch, on ? 0 : clamp(-vy * .02, -.25, .25), 9, DT); r.n = [0, 1, 0]; r.sqV += (-r.sq * 260 - r.sqV * 17) * DT; r.sq = clamp(r.sq + r.sqV * DT, -.55, .3);
  }
  thud(v) { const r = this.q.r; r.landT = 0; r.sqV -= clamp(v * 1.05, 0, 14); this.q.hear?.({ t: 'land', v }); }
}
