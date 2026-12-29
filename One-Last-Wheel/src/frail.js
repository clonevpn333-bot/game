// How it feels when he is running out. Nothing on the screen says so; it is in the wheel, and in how long it takes to get anywhere.
import { smooth, lerp, noise, sat } from './math.js';
// how far gone he is, by how much of the way is behind him
export const frail = u => .10 + .90 * smooth(.10, .92, u);
// lends the rider a weaker body. push: somebody behind him
export const tired = () => { let base = null, mine = null, t = 0, gap = 5, low = 0; const o = { low: 0 }; const go = (r, f, dt, u, push = 0) => { if (r.k !== mine) base = r.k; t += dt; gap -= dt; if (gap < 0 && f > .3) { low = 1.5; gap = 7 - 2.5 * f; o.n = (o.n || 0) + 1; } low = Math.max(0, low - dt); const L = push ? 0 : smooth(0, .3, low) * smooth(1.5, 1.2, low), top = lerp(lerp(9.2, 4.3, f) * (1 - .45 * L), 5.0, push * .8); o.low = L;
  r.k = mine = { ...base, max: top, acc: lerp(base.acc, 8, f), brake: base.brake * lerp(1, .6, f), jump: [base.jump[0] * lerp(1, .72, f), base.jump[1] * lerp(1, .66, f)], hop: base.hop * .8, turn: [base.turn[0] * lerp(1, .8, f), base.turn[1] * lerp(1, .9, f)], tippy: 0 };
  if (r.on && Math.abs(r.v) > .5) r.wobV += (noise(t * 2.3, 4) * 16 + noise(t * 9, 7) * 10) * f * (1 + L) * (1 - .6 * push) * dt; }; go.o = o; return go; };
