// The register of plans: name, how to draw it, the plot it was designed for (width, depth), how far it may be squeezed.
import { Kit } from './kit.js'; import { KIT } from './defs.js'; import { HOMES } from './homes.js'; import { SHOPS } from './shops.js'; import { CIVIC } from './civic.js'; import { TALL } from './tall.js'; import { OLDE } from './olde.js'; import { SHORE } from './shore.js'; import { WORKS } from './works.js';
export const LIST = []; const add = (T, home) => { for (const n in T) { const [f, w, d, o = {}] = T[n]; LIST.push({ n, f, w, d, home, min: o.min ?? .8, max: o.max ?? 1.22, dmin: o.dmin ?? (home ? .74 : .8), h: o.h ?? 6 }); } }; add(HOMES, 1); add(SHOPS, 0); add(CIVIC, 0); add(TALL, 0); add(OLDE, 0); add(SHORE, 0); add(WORKS, 0);
export const ID = Object.fromEntries(LIST.map((a, i) => [a.n, i]));
export const arch = b => LIST[b.kind - KIT];
export function draw(k, b) { const a = arch(b); if (!a) return; k.begin(b); a.home ? a.f(k, b.opt, b.yard) : a.f(k, b.opt, b.nm); }
const NUL = { n: 0, v: () => 0, t() { }, q() { } }, NB = { F: NUL, W: NUL, L: NUL, G: NUL, S: NUL };
// what can be hit on a plot, and what gives light
export function bones(b, N, lights) { const k = new Kit(NB, 3, N); if (lights) k.lts = []; else k.sols = []; draw(k, b); return lights ? k.lts : k.sols; }
