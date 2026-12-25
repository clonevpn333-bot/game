// A level is plain data: surfaces by material, what is solid, lights, water, moving things, checkpoints and the intended route.
import { Geo, xf } from './geo.js'; import { V, TAU, lerp, sat, noise, smooth, clamp, rng } from './math.js';
export class Level {
  constructor() { this.geo = {}; this.lights = []; this.water = []; this.jets = []; this.floats = []; this.cps = []; this.keeps = []; this.slides = []; this.way = []; this.props = []; this.drips = []; this.kill = -1e9; }
  m(name, solid = true) { return this.geo[name + (solid ? '' : '|0')] ||= new Geo(); }
  // Flat panel with a ragged hole through it. O corner, X along, Y up, both unit; faces X x Y. hole(th) -> [a, b] in panel units
  hole(mat, O, X, Y, w, h, hole, depth, o = {}) {
    const N = V.cross(X, Y), P = (a, b, d = 0) => V.add(V.add(O, V.add(V.mul(X, a), V.mul(Y, b))), V.mul(N, d)), c = hole.c, seg = o.seg || 48, rim = th => { const cx = Math.cos(th), sy = Math.sin(th); let t = 1e9; if (cx > 1e-6) t = Math.min(t, (w - c[0]) / cx); if (cx < -1e-6) t = Math.min(t, -c[0] / cx); if (sy > 1e-6) t = Math.min(t, (h - c[1]) / sy); if (sy < -1e-6) t = Math.min(t, -c[1] / sy); return [c[0] + cx * t, c[1] + sy * t]; };
    this.m(mat).grid(seg, 6, (u, v) => { const th = u * TAU, a = hole(th), b = rim(th), x = lerp(a[0], b[0], v), y = lerp(a[1], b[1], v), k = 1 - smooth(0, .5, v); return { p: P(x, y, -.25 * k * (1 + noise(x * 2, y * 2))), uv: [x, y], c: o.c, a: [.3, o.moss?.(x, y) ?? .1, .8, 0] }; }, { flip: true });
    this.m(o.throat || mat).grid(seg, o.rows || 4, (u, v) => { const th = u * TAU, a = hole(th), C = Math.cos(th), S = Math.sin(th), g = o.throat ? 1 + (.10 * noise(C * 2.2 + 4, S * 2.2, v * 3) + .05 * noise(C * 6, S * 6 + 2, v * 8)) * smooth(0, .15, v) * smooth(1, .8, v) - .05 * smooth(0, .3, v) : 1 + .10 * noise(th * 3, v * 3, 5) * (v > .05 ? 1 : 0), f0 = o.floor || 0; const x = c[0] + (a[0] - c[0]) * g, y = a[1] <= f0 + .001 ? f0 : c[1] + (a[1] - c[1]) * g; return { p: P(x, Math.max(f0, y), -.5 - v * depth + .25), uv: [th * 2.4, v * depth], c: o.c && V.mul(o.c, .45 * (1 - v)), a: [.3, .1, .8, 0] }; }, { flip: false });
  }
}
export { Geo, xf };
