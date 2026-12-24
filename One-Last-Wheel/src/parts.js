// Building blocks for broken, worn things: chipped masonry, split boards, bolts. All shapes come out of these functions.
import { V, TAU, lerp, sat, noise, smooth, clamp, rng } from './math.js';
const AX = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
// Random corner and edge damage for a w x h x d block: planes that shave material off
export function chips(w, h, d, seed, k = 6, depth = .16) {
  const r = rng(seed * 17 + 3), H = [w / 2, h / 2, d / 2], out = []; r(); for (let i = 0; i < k; i++) { const s = [0, 1, 2].map(() => r() < .5 ? -1 : 1), e = Math.floor(r() * 4), n = V.norm(s.map((x, a) => x * (a === e ? r() * .15 : r.r(.35, 1)))), D = depth * r.r(.35, 1.2); out.push({ n, d: H[0] * Math.abs(n[0]) + H[1] * Math.abs(n[1]) + H[2] * Math.abs(n[2]) - D - (e < 3 ? 0 : D * .5), k: r.r(.05, .10) }); } return out;
}
// A block with rounded edges, planes broken off it and a rough skin; normals follow the damage
export function hunk(g, w, h, d, f = p => p, o = {}) {
  const S = [w / 2, h / 2, d / 2], r = Math.min(o.r ?? .06, ...S), N = Array.isArray(o.n) ? o.n : [o.n || 6, o.n || 6, o.n || 6], sd = o.seed || 0, fine = o.fine ?? .012, big = o.big ?? .03, cuts = o.cuts || [];
  const map = (t, H, n) => { const m = n + 2, x = clamp(t, 0, 1) * m, e = x < 1 ? -H + r * x * .9 : x > m - 1 ? H - r * (m - x) * .9 : lerp(-H + r * .9, H - r * .9, (x - 1) / (m - 2)); return e + (t < 0 ? t : t > 1 ? t - 1 : 0) * H; };
  const form = q => { const c = q.map((x, e) => clamp(x, -S[e] + r, S[e] - r)), dv = V.sub(q, c), l = V.len(dv) || 1; let p = V.mad(c, dv, r / l), cut = 0; p = p.map((x, e) => x + big * noise(q[0] * .9 + e * 9 + sd, q[1] * .9, q[2] * .9 + sd)); for (const k of cuts) { const t = V.dot(p, k.n) - k.d - k.k * (noise(p[0] * 2.1 + sd, p[1] * 2.1, p[2] * 2.1) + .4 * noise(p[0] * 5, p[1] * 5 + sd, p[2] * 5)); if (t > 0) { p = V.mad(p, k.n, -t); cut = Math.max(cut, sat(t * 14)); } } if (fine) { const a = fine * (1 + cut * 1.6) * noise(p[0] * 5.5 + sd, p[1] * 5.5, p[2] * 5.5); p = V.mad(p, dv, a / l); } return o.shape ? [o.shape(p, q), cut] : [p, cut]; };
  for (const [i, j, k] of AX) for (const s of [-1, 1]) g.grid(N[j] + 2, N[k] + 2, (u, v, only) => { const q = [0, 0, 0]; q[i] = s * S[i]; q[j] = map(u, S[j], N[j]); q[k] = map(v, S[k], N[k]); const [p, cut] = form(q), t = sd * 1.37; if (only) return { p: f(p) }; return { p: f(p), uv: o.uv ? o.uv(p, i, s) : [p[j] + t, p[k] + t * .7], c: o.col ? o.col(p, cut, i, s) : o.c, a: o.aux ? o.aux(p, cut) : o.a }; }, { flip: s < 0, eps: o.eps || .012 });
  return g;
}
// A sawn board, long side along z: grain runs along it, ends are ragged, it cups, twists and splits
export function board(g, w, t, l, f = p => p, o = {}) {
  const sd = o.seed || 0, r = rng(sd * 31 + 7); r(); const twist = r.r(-1, 1) * .02 * (o.warp ?? 1), cup = r.r(-.03, .05) * (o.warp ?? 1), bow = r.r(-1, 1) * .05 * (o.warp ?? 1), x0 = r.r(-.3, .3) * w, e = r() < .5 ? -1 : 1, rag = o.rag ?? .10, col = o.c || [1, 1, 1], tone = r.r(.82, 1.12), off = [r() * 7, r() * 7];
  return hunk(g, w, t, l, f, { r: Math.min(.045, t * .3), n: o.n || [Math.max(3, Math.round(w * 4)), 1, Math.max(4, Math.round(l * 1.1))], seed: sd, big: 0, fine: .006, cuts: o.cuts || chips(w, t, l, sd + 2, 3, .07),
    shape: (p, q) => { const z = p[2] / l * 2, x = p[0], end = smooth(.86, 1, Math.abs(z)), spl = Math.exp(-(((x - x0) / .055) ** 2)) * smooth(.35, 1, z * e); return [x + (x > x0 ? 1 : -1) * .012 * spl, p[1] + twist * z * x * 4 + cup * (x / w * 2) ** 2 + bow * (z * z - .4) - .05 * spl * Math.sign(p[1]), p[2] - Math.sign(z) * end * rag * (.5 + .5 * noise(x * 7 + sd, sd)) - Math.sign(z) * end * rag * .7 * (.5 + .5 * noise(x * 19, sd))]; },
    uv: (p, i) => i === 2 ? [p[0] + off[0], p[1] * .4 + off[1]] : i === 1 ? [p[0] + off[0], p[2] + off[1]] : [p[1] + off[0] + w, p[2] + off[1]],
    col: (p, cut, i) => { const k = tone * (i === 2 ? .72 : 1) * (1 + .5 * cut) * (1 - .25 * smooth(l / 2 - .5, l / 2, Math.abs(p[2]))); return [col[0] * k, col[1] * k, col[2] * k]; }, a: o.a || [.1, 0, .7, 0] });
}
export const nail = (g, f, x, y, z, s = .045, up = 1) => g('metal', false).lathe([[s, 0], [s * .95, s * .30], [s * .55, s * .48], [0, s * .52]], 10, { at: p => f([x + p[0], y + p[1] * up, z + p[2]]), c: [.42, .36, .33], a: [0, 0, .6, .7] });
export const hexbolt = (g, f, x, r, h, c, rot = 0) => { const p = (a, y, R) => f([x[0] + Math.cos(a) * R, x[1] + y, x[2] + Math.sin(a) * R]), m = g('metal', false), e = { c, a: [0, 0, .5, .8], flip: false }; for (let i = 0; i < 6; i++) { const a = rot + i / 6 * TAU, b = rot + (i + 1) / 6 * TAU; m.quad(p(b, 0, r), p(a, 0, r), p(a, h * .84, r), p(b, h * .84, r), e); m.quad(p(b, h * .84, r), p(a, h * .84, r), p(a, h, r * .82), p(b, h, r * .82), e); m.quad(p(b, h, r * .82), p(a, h, r * .82), p(a, h, .001), p(b, h, .001), e); } };
// Fired brick: rounded arrises, chips that show fresh clay, a shallow frog, old mortar still stuck on
const CLAY = [1, 1, 1], FRESH = [1.35, 1.7, 1.7], LIME = [1.25, 3.3, 4.6];
export function brick(g, f, sd, o = {}) {
  const L = o.l || 4.1, fineN = !o.n, r = rng(sd * 7 + 1); r(); const cuts = chips(1.9, 1.25, L, sd, o.k ?? (fineN ? 11 : 7), .17), t = r.r(.70, 1.12), side = Math.floor(r() * 3), sg = r() < .5 ? -1 : 1; for (const c of cuts) c.k = .035; if (o.l && o.l < 3.6) cuts.push({ n: V.norm([r.r(-.35, .35), r.r(-.3, .3), 1]), d: L / 2 - .25, k: fineN ? .2 : .12 }); const H = [.95, .625, L / 2];
  return hunk(g('brickbit'), 1.9, 1.25, L, f, { r: .055, n: o.n || [11, 7, 20], seed: sd, cuts, big: .014, fine: fineN ? .012 : .006,
    col: (p, cut) => { const m = smooth(.10, .30, noise(p[0] * 1.6 + sd, p[1] * 1.6, p[2] * 1.6 + sd * 2) + .35 * noise(p[0] * 6, p[1] * 6 + sd, p[2] * 6) - .02) * smooth(.80, .97, sg * p[side] / H[side]) * (1 - cut), k = t * (.80 + .42 * noise(p[0] * 1.7 + sd, p[1] * 1.7, p[2] * 1.7) + .16 * noise(p[0] * 9, p[1] * 9 + sd, p[2] * 9)), b = CLAY.map((x, e) => k * lerp(x, FRESH[e], cut * .75)); return V.lerp(b, LIME.map(x => x * (.8 + .3 * noise(p[0] * 8, p[1] * 8, p[2] * 8 + sd))), m * .9); }, aux: () => [.12, .0, .85, 0] });
}
// Lump of broken concrete
export function lump(g, f, s, sd, o = {}) { const r = rng(sd * 11 + 5); r(); const w = s * r.r(1.5, 2.3), h = s * r.r(.8, 1.35), d = s * r.r(1.3, 2.1), cuts = []; for (let i = 0; i < 9; i++) { const n = V.norm([r.r(-1, 1), r.r(-.8, 1), r.r(-1, 1)]); cuts.push({ n, d: (Math.abs(n[0]) * w + Math.abs(n[1]) * h + Math.abs(n[2]) * d) / 2 * r.r(.60, .82), k: .07 }); } return hunk(g(o.mat || 'conc'), w, h, d, f, { r: .1, n: o.n || 6, seed: sd, cuts, big: .08 * s, fine: .025, col: (p, c) => { const k = lerp(.78, 1.12, c) * (o.k || 1); return [k, k, k]; }, a: [.35, .25, .85, 0] }); }
