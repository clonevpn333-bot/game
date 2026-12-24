// The few shapes everything built is put together from
import { V } from './math.js';
export const lin = h => { const n = parseInt(h.slice(1), 16), f = v => Math.pow(v / 255, 2.2); return [f(n >> 16), f(n >> 8 & 255), f(n & 255)]; }, P = (r, m = 0) => [0, 0, r, m];
export const FH = 72, GH = 88, UP = [0, 1, 0];
// a standing plane: O its foot on the left as you look at it, N towards you
export const plane = (O, N) => { const X = V.cross(UP, N); return { O, N, X, at: (a, y, d = 0) => [O[0] + X[0] * a + N[0] * d, O[1] + y, O[2] + X[2] * a + N[2] * d] }; };
export const push = (g, A, B, C, D, n, uv, c, a) => { const b = g.count; for (const q of [A, B, C, D]) { g.p.push(...q); g.n.push(...n); g.c.push(...(c || [1, 1, 1])); g.a.push(...(a || P(.8))); } g.u.push(...uv); g.i.push(b, b + 1, b + 2, b, b + 2, b + 3); };
// a flat piece of the front
export const panel = (g, F, a0, a1, y0, y1, d, o = {}) => { if (a1 - a0 < .01 || y1 - y0 < .01) return; push(g, F.at(a0, y0, d), F.at(a1, y0, d), F.at(a1, y1, d), F.at(a0, y1, d), F.N, o.uv || [a0 + (o.s || 0), y0, a1 + (o.s || 0), y0, a1 + (o.s || 0), y1, a0 + (o.s || 0), y1], o.c, o.a); };
// something standing out from the front: five faces, no back
export const slab = (g, F, a0, a1, y0, y1, d0, d1, o = {}) => { panel(g, F, a0, a1, y0, y1, d1, o); const X = F.X, m = [-X[0], 0, -X[2]], q = (A, B, C, D, n, w, h) => push(g, A, B, C, D, n, [0, 0, w, 0, w, h, 0, h], o.c, o.a), h = y1 - y0, w = a1 - a0, t = d1 - d0; q(F.at(a1, y0, d1), F.at(a1, y0, d0), F.at(a1, y1, d0), F.at(a1, y1, d1), X, t, h); q(F.at(a0, y0, d0), F.at(a0, y0, d1), F.at(a0, y1, d1), F.at(a0, y1, d0), m, t, h); q(F.at(a0, y1, d1), F.at(a1, y1, d1), F.at(a1, y1, d0), F.at(a0, y1, d0), UP, w, t); if (!o.noUnder) q(F.at(a0, y0, d0), F.at(a1, y0, d0), F.at(a1, y0, d1), F.at(a0, y0, d1), [0, -1, 0], w, t); };
