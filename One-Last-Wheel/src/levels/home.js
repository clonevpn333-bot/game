// The way home: the same street and the same drain as before, the other way round, at the end of the night. Nothing is built again; only what is loose, what is lit and where he is going.
import { flood, slab0, wy, WP } from './flood.js'; import { sewer } from './sewer.js'; import { planks, DYN } from '../props.js'; import { xf } from '../level.js'; import { V, Curve, smooth } from '../math.js';
export function gutter() {
  const L = flood(); L.map = 'flood'; L.name = 'gutter'; L.next = 'home'; L.finds = []; const calm = L.cps.find(c => c.name === 'calm'); L.cps.length = 0;
  L.cps.push({ name: 'nest', x: -127, y: WP - .6, z: 1392, h: -.1, r: 0 }, { ...calm }); L.start = L.cps[0]; L.way = L.way.filter(q => q.p[2] > 1400); L.places = { nest: ['Marlow Street', 'later, in the dark'] }; L.goals = [{ at: () => L.tinAt || [-120, 0, 1500] }];
  L.end = { p: [-128, wy(-128, 1948), 1948], r: 15 }; L.sun = { ...L.sun, c: [.62, .78, 1.15], hz: [[.10, .13, .20], [.30, .34, .44]], air: { up: [.08, .11, .18], rim: [.16, .20, .28], sun: [.34, .40, .55], k: .9, down: [.03, .035, .05] }, k: .22 }; L.fog = { d: .0006, c: [.085, .11, .16], g: .05 }; L.ex = 1.6; L.night = 1; L.pave = z => slab0(z); L.more = ['card', 'pasta', 'meat', 'paste', 'bread', 'crumb']; L.title = { ...L.title };
  return L; }
// from the upper pipe, down to the big hall, along Tin alley, over the planks, home
export const BOARD = [-9.6, -.02, 64.2], SPOT = [-21.9, .1, 19.4];
export function home() {
  const L = sewer(); L.map = 'sewer'; L.name = 'home'; L.next = null; L.wheel = L.ride = 'cog'; L.jets = []; L.capAt = [0, -90, 0]; L.finds = []; L.keeps = []; delete L.exit; L.end = { p: [0, -999, 0], r: 0 }; L.movers = [];
  // daylight has gone out of the shafts; what comes down them now is the end of the night
  for (const l of L.lights) if (l.kind === 'spot' && l.c[0] === 1 && l.c[1] > .7) { l.c = [.42, .60, 1]; l.i *= .42; }
  // at home: a stub of candle, and one crack in the roof that has always let something in
  L.more = ['bark', 'card']; for (const l of L.lights) if (l.nest) { l.c = [1, .66, .36]; l.i = 105; l.pri = 14; } L.lights.push({ kind: 'spot', p: [-26.3, 5.0, 21.9], d: [4.1, -5.0, -2.5], c: [.46, .66, 1], i: 300, r: 17, a: .50, moon: 1, pri: 24 }, { kind: 'point', nest: 1, p: [-32.15, 2.75, 13.4], c: [1, .60, .26], i: 30, r: 15, pri: 24 });
  // and under the hall, whatever comes off all those small lights
  L.lights.push({ kind: 'spot', p: [12, 21, 138], d: [0, -1, .02], c: [.12, .80, .74], i: 300, r: 44, a: 1.0 });
  const mv = (pose, len, w, sd) => L.movers.push({ st: {}, surf: 'wood', make: g => planks(g, len, w, xf(0, 0, -len / 2, 0), 2, sd), col: [{ box: [w / 2, .15, len / 2], at: [0, -.14, -len / 2] }], pose });
  L.clear = p => p[0] < -6.5 && p[0] > -13.5 && p[2] > 60 && p[2] < 73; L.props = L.props.filter(q => !(DYN[q.kind] && L.clear([q.x, q.y, q.z])));
  // one board stands on its end in a crack at the edge of the long gap, waiting for somebody to want it
  L.board = { a: 1.42, v: 0, go: 0 }; const X = a => ({ x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) }); mv((t, st, dt) => { const b = L.board; if (b.go && dt) { b.v += -(1.2 + 9 * Math.cos(b.a)) * dt; b.a += b.v * dt; if (b.a < .0) { b.hit = Math.max(b.hit || 0, -b.v); b.a = 0; b.v *= -.22; if (Math.abs(b.v) < .3) b.v = 0; } } return { p: [BOARD[0], BOARD[1] + .12, BOARD[2]], q: X(b.a) }; }, 7.4, 3.2, 3);
  mv(() => ({ p: [-9.6, .10, 48.6], q: X(0) }), 6.0, 3.0, 8);
  L.cps.length = 0; const cp = (name, x, y, z, h) => L.cps.push({ name, x, y, z, h, r: 7 }); cp('nest', -28.6, 9, 213.6, Math.PI); cp('heap', -33.2, 4.4, 157.5, Math.PI); cp('vault', 14, 0, 150, 2.6); cp('right', 11, 0, 97, Math.PI); cp('plank', -9.6, 0, 71.6, Math.PI); L.start = L.cps[0];
  L.way.length = 0; for (const p of [[-28.6, 9, 213], [-28.2, 9, 204], [-29, 9, 192], [-29.4, 9, 180], [-29.6, 9, 174], [-31.8, 7.7, 169.4], [-33.2, 7.7, 166], [-33.2, 4.4, 157], [-29.5, 4.4, 154.4], [-17, 0, 154.4], [-8, 0, 154.4], [8, 0, 155], [18, 0, 150], [20, 0, 138], [21, 0, 118], [14, 0, 101], [9.6, 0, 93], [11, 0, 87.4], [8.6, 0, 82], [10.2, 0, 77.6], [8.6, 0, 74], [6, 0, 73.4], [0, 0, 73.4], [-7, 0, 73.4], [-9.6, 0, 71], [-9.6, 0, 64], [-9.6, 0, 58], [-9.6, 0, 49], [-9.6, 0, 43], [-10.8, 0, 38], [-9.4, 0, 34], [-11, 0, 28], [-10.8, 0, 22], [-11.4, 0, 17.6], [-14.4, 0, 16.3]]) L.way.push({ p }); L.line = new Curve(L.way.map(q => q.p), 700);
  L.places = { nest: ['The upper pipe', 'the long way home'], vault: ['The big hall', 'where all the pipes meet'] }; L.goals = [{ at: [-24, 0, 16] }]; L.title = null; return L; }
