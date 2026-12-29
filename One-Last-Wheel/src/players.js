// Whoever is on stage still has to obey the floor. A player is a rider with somebody else's hands on the stick: he is told where to go, never where he is.
import { V, clamp, sat, lerp, damp, wrap, smooth } from './math.js'; import { DT } from './physics.js'; import { Actor } from './acting.js';
const MOOD = ['happy', 'scare', 'sad', 'squint', 'crouch', 'chew', 'handK', 'charge', 'shakeK', 'dizzy', 'sit', 'wide'], UP = { scare: 14, crouch: 13, handK: 9, charge: 9 }, DN = { scare: 3.5, crouch: 8, handK: 8, charge: 16 };
export class Player {
  // r: the rider. k: his size next to the big one. hear(e): what the floor heard
  constructor(r, k = 1, hear = null) { this.r = r; this.k = k; this.hear = hear; this.actor = new Actor(); this.path = []; this.h = null; this.v = 5; this.m = {}; this.want = {}; this.jt = 0; this.busy = 0; this.on = true; this.stuck = 0; }
  // roll there, by way of these: [x, z, how long to hold a jump on getting there]
  go(path, v = 5, h = null) { this.path = (Array.isArray(path[0]) ? path : [path]).map(q => q.slice()); this.v = v; this.h = h; this.rev = 0; this.stuck = 0; return this; }
  back(q, v = 2, h = null) { this.go(q, v, h); this.rev = 1; return this; }
  face(h) { this.h = h; return this; } at(p) { const q = this.r.pos; return this.face(Math.atan2(p[0] - q[0], p[2] - q[2])); }
  jump(t = .06) { this.jt = t; return this; } halt() { this.path = []; return this; }
  get still() { return !this.path.length && Math.abs(this.r.v) < .6; }
  get pos() { return this.r.pos; }
  // how he feels, which takes a moment to arrive and longer to go
  feel(o) { this.want = o; return this; }
  hold(hands) { this.hands = hands; return this; }
  step() {
    if (!this.on) return; const r = this.r, p = r.pos, k = r.k; let thr = 0, st = 0; const q = this.path[0], ws = (want, g) => { const e = wrap(want - r.h); return clamp(-(e * g - (r.yr || 0) * .20), -1, 1); };
    if (q) { const dx = q[0] - p[0], dz = q[1] - p[2], d = Math.hypot(dx, dz), last = this.path.length < 2, near = last && !q[2] ? .30 * this.k + .1 : .9 * this.k + r.v * .02, e = wrap(Math.atan2(dx, dz) - r.h + (this.rev ? Math.PI : 0)); this.stuck = r.on && Math.abs(r.v) < .3 ? this.stuck + DT : 0;
      const by = this.pd !== undefined && d > this.pd && d < 1.3 * this.k + Math.abs(r.v) * .05; this.pd = d; const lip = q[2] && r.on && d < 2.4 && dx * Math.sin(r.h) + dz * Math.cos(r.h) < .12 + r.v * .012; if (q[2] ? lip : d < near || by) { if (q[2]) this.jt = q[2]; this.path.shift(); this.pd = undefined; }
      else { const v = last && !q[2] ? Math.min(this.v, 1.0 + 1.45 * Math.max(0, d - .5 * this.k)) : this.v, s = Math.abs(r.v), c = Math.abs(e) > 1.15 && s < 2.6 ? 0 : lerp(.35, 1, sat(Math.cos(e))); thr = s > v + 2.2 && last && r.on ? -.7 : v / k.max * c * (this.rev ? -1 / .36 : 1); if (this.rev) thr = Math.max(-1, thr); st = clamp(-(e * 2.5 - (r.yr || 0) * .22), -1, 1) * (this.rev ? -.6 : 1); if (k.foot) st = clamp(-e * 2.2, -1, 1); } }
    else { this.pd = undefined; if (this.h !== null) { const e = wrap(this.h - r.h); if (Math.abs(e) > .05 && Math.abs(r.v) < 2) st = k.foot ? clamp(-e * 1.5, -.8, .8) : ws(this.h, 2.3); } if (r.v > 2.6 && this.h !== null) thr = -.6; }
    if (!r.on) { thr = Math.max(thr, .5 * +!!this.path.length); st = 0; }
    if (thr < 0) r.dr = 0; r.step({ throttle: thr, steer: st, jump: this.jt > 0, slide: !!this.sl }); this.jt -= DT; for (const e of r.ev) this.hear?.(e); if (this.hear) r.ev.length = 0;
  }
  // between two steps, for the big one: his own code has already read the rider
  mood(dt, H) { for (const n of MOOD) { const w = this.want[n] || 0, v = this.m[n] = damp(this.m[n] || 0, w, (w > (this.m[n] || 0) ? UP[n] : DN[n]) || 6, dt); if (v > .004 || H[n]) H[n] = n === 'scare' ? Math.max(H.scare || 0, v) : v; } if (this.hands) H.hands = this.hands; if (!this.hands) H.handK = 0; }
  // for a small one: fills S the way the game does for the big one. a: how far between steps
  pose(dt, S, a, wheel) { const r = this.r, foot = r.k.foot, k = this.k, i = 1 / k, pr = r.prev, p = [0, 1, 2].map(n => lerp(pr.p[n], r.pos[n], a)), h = pr.h + wrap(r.h - pr.h) * a; const P = foot ? [p[0], p[1] - r.k.r, p[2]] : V.mul(p, i);
    Object.assign(S, { mode: foot ? 'foot' : 'wheel', kind: foot ? S.kind : 'cap', r: foot ? 0 : r.k.r * i, w: r.k.w * i, s: foot ? k : 1, p: P, h, v: r.v * (foot ? 1 : i * .8), steer: r.steer, drive: foot || r.brk || r.halt > 0 ? 0 : r.v < -.2 ? sat(-r.thr * 1.3) : r.about ? 0 : sat(r.thr * 1.3), steep: r.steep || 0, steepS: r.steepS || 1, lean: foot ? 0 : r.lean, pitch: r.pitch, sq: r.sq, wob: foot ? 0 : r.wob, charge: 0, on: r.on || r.air < .06, landT: r.landT, vy: r.vel[1] * (foot ? 1 : i * .75), up: foot ? null : V.norm(V.lerp([0, 1, 0], r.n, .45)), floor: r.on ? (r.pos[1] - r.k.r) * (foot ? 1 : i) : undefined, hands: null, sit: 0, limp: null, happy: 0, sad: 0, squint: 0, chew: 0 });
    if (foot) Object.assign(S, { spin: undefined, fw: null, loft: 0, flip: false, scare: 0, dizzy: 0, grump: 0, brake: 0, joy: 0, look3: 0, shakeK: 0, crouch: 0 }); else this.actor.dress(S, r, { p: P, h, face: lerp(pr.face ?? r.face, r.face, a), spin: lerp(pr.spin, r.spin, a), t: 0 }, wheel, () => null); this.mood(dt, S); }
}
