import { THREE, M4, V3, v3, rng } from './core.js';
/* Everything in the game is modelled here from boxes, lofts and triangles.
   Per-vertex data drives the painted look: aM = pattern, roughness, metal, glow. aF = face position and size in metres. */
const cc = new Map();
export function hex(c) { if (Array.isArray(c)) return c; let r = cc.get(c); if (!r) { const k = new THREE.Color(c); r = [k.r, k.g, k.b]; cc.set(c, r); } return r; }
export const shade = (c, k) => { c = hex(c); return [c[0] * k, c[1] * k, c[2] * k]; };
export const mixc = (a, b, t) => { a = hex(a); b = hex(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export const P = { plain: 0, brick: 1, slab: 2, road: 3, wood: 4, checker: 5, rust: 6, rib: 7, stone: 8, rug: 9, awning: 10, tile: 11, window: 12, fur: 13, water: 14, books: 15, goods: 16, leaf: 17, dash: 18, paper: 19, weave: 20, plaster: 21, clock: 22, tread: 23, cloth: 24, leather: 25, face: 26, facade: 27, curtain: 28, grass: 29, sand: 30, water2: 31, sprig: 32 };
const a = v3(), b = v3(), c = v3(), n = v3(), e1 = v3(), e2 = v3(), o = v3();
export class Geo {
  constructor() { this.P = []; this.N = []; this.C = []; this.M = []; this.F = []; this.SI = []; this.SW = []; this.mx = new M4(); this.st = []; this.skin = null; this.o = {}; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    this.st.push(this.mx.clone());
    const m = new M4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? v3(...s) : v3(s, s, s));
    this.mx.multiply(m); return this;
  }
  pop() { this.mx = this.st.pop(); return this; }
  /* one triangle, always turned to face away from `ins` */
  tri(p0, p1, p2, col, ins, opt = {}, uv = null, size = null, w = null, ns = null) {
    a.fromArray(p0).applyMatrix4(this.mx); b.fromArray(p1).applyMatrix4(this.mx); c.fromArray(p2).applyMatrix4(this.mx);
    e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2); const l = n.length(); if (l < 1e-10) return; n.divideScalar(l);
    let flip = false;
    if (ins) { o.fromArray(ins).applyMatrix4(this.mx); if ((a.x + b.x + c.x) / 3 * n.x + (a.y + b.y + c.y) / 3 * n.y + (a.z + b.z + c.z) / 3 * n.z - o.dot(n) < 0) { flip = true; n.negate(); } }
    const cs = Array.isArray(col[0]) ? col : null, M = [opt.p || 0, opt.r ?? .82, opt.m || 0, opt.e || 0];
    const idx = flip ? [0, 2, 1] : [0, 1, 2], pts = [a, b, c];
    for (const i of idx) {
      const q = pts[i]; this.P.push(q.x, q.y, q.z);
      if (ns) { o.fromArray(ns[i]).transformDirection(this.mx); this.N.push(o.x, o.y, o.z); } else this.N.push(n.x, n.y, n.z);
      const k = cs ? cs[i] : col; this.C.push(k[0], k[1], k[2]); this.M.push(...M);
      if (uv) this.F.push(uv[i][0], uv[i][1], size ? size[0] : 0, size ? size[1] : 0); else this.F.push(p0[0] + i * .1, p0[1], 0, 0);
      const sk = (w ? w[i] : null) || this.skin || [[0, 1]];
      const t = (sk[0]?.[1] || 0) + (sk[1]?.[1] || 0) || 1;
      this.SI.push(sk[0][0], sk[1] ? sk[1][0] : 0, 0, 0); this.SW.push(sk[0][1] / t, sk[1] ? sk[1][1] / t : 0, 0, 0);
    }
  }
  quad(p0, p1, p2, p3, col, ins, opt, w, h) {
    col = hex(col); w = w ?? Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); h = h ?? Math.hypot(p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]);
    this.tri(p0, p1, p2, col, ins, opt, [[0, 0], [w, 0], [w, h]], [w, h]); this.tri(p0, p2, p3, col, ins, opt, [[0, 0], [w, h], [0, h]], [w, h]);
  }
  /* box by centre+size. opt.b = chamfer. opt.f = faces to keep, any of 'tbnsew' */
  box(x, y, z, w, h, d, col, opt = {}) {
    col = hex(col); const hx = w / 2, hy = h / 2, hz = d / 2, B = Math.min(opt.b || 0, hx * .9, hy * .9, hz * .9), F = opt.f, C = [x, y, z];
    const ok = k => !F || F.includes(k), cof = opt.c || {};
    const q = (k, sw, sh, ...p) => ok(k) && this.quad(...p.map(v => [x + v[0], y + v[1], z + v[2]]), cof[k] ? hex(cof[k]) : col, C, opt.pp?.[k] !== undefined ? { ...opt, p: opt.pp[k] } : opt, sw, sh);
    const X = hx - B, Y = hy - B, Z = hz - B;
    q('t', w, d, [-X, hy, Z], [X, hy, Z], [X, hy, -Z], [-X, hy, -Z]); q('b', w, d, [-X, -hy, -Z], [X, -hy, -Z], [X, -hy, Z], [-X, -hy, Z]);
    q('s', w, h, [-X, -Y, hz], [X, -Y, hz], [X, Y, hz], [-X, Y, hz]); q('n', w, h, [X, -Y, -hz], [-X, -Y, -hz], [-X, Y, -hz], [X, Y, -hz]);
    q('e', d, h, [hx, -Y, Z], [hx, -Y, -Z], [hx, Y, -Z], [hx, Y, Z]); q('w', d, h, [-hx, -Y, -Z], [-hx, -Y, Z], [-hx, Y, Z], [-hx, Y, -Z]);
    if (B > 0) {
      const ec = opt.ec ? hex(opt.ec) : mixc(shade(col, 1.25), [1, .9, .75], .06), eo = { ...opt, p: opt.p === P.rust ? P.rust : 0 };
      const Q = (...p) => this.quad(...p.map(v => [x + v[0], y + v[1], z + v[2]]), ec, C, eo, 0, 0);
      for (const s of [-1, 1]) for (const t of [-1, 1]) {
        Q([-X, s * hy, t * Z], [X, s * hy, t * Z], [X, s * Y, t * hz], [-X, s * Y, t * hz]);
        Q([s * hx, t * Y, -Z], [s * hx, t * Y, Z], [s * X, t * hy, Z], [s * X, t * hy, -Z]);
        Q([s * hx, -Y, t * Z], [s * hx, Y, t * Z], [s * X, Y, t * hz], [s * X, -Y, t * hz]);
        for (const u of [-1, 1]) this.tri([x + s * hx, y + t * Y, z + u * Z], [x + s * X, y + t * hy, z + u * Z], [x + s * X, y + t * Y, z + u * hz], ec, C, eo);
      }
    }
    return this;
  }
  /* box by min/max corners */
  bx(x0, y0, z0, x1, y1, z1, col, opt) { return this.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, col, opt); }
  /* rings along a path. ring: {c, r:[a,b], col, w, n:roundness power, rot} */
  loft(rings, seg = 8, opt = {}) {
    const ref = v3(...(opt.ref || [0, 0, 1])), R = [], N = rings.length, t = v3(), u = v3(), w = v3();
    for (let i = 0; i < N; i++) {
      const g = rings[i], p = rings[Math.max(0, i - 1)].c, q = rings[Math.min(N - 1, i + 1)].c;
      if (g.t) t.fromArray(g.t); else { t.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); for (let j = 2; t.lengthSq() < 1e-10 && j < N; j++) { const a = rings[Math.max(0, i - j)].c, b = rings[Math.min(N - 1, i + j)].c; t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); } } t.normalize();
      w.copy(ref).addScaledVector(t, -ref.dot(t)); if (w.lengthSq() < 1e-6) w.set(1, 0, 0).addScaledVector(t, -t.x); w.normalize(); u.crossVectors(w, t);
      const pts = [], rx = Array.isArray(g.r) ? g.r[0] : g.r, ry = Array.isArray(g.r) ? g.r[1] : g.r, pw = 2 / (g.n || opt.n || 2);
      for (let k = 0; k < seg; k++) {
        const an = (k + (opt.ph || 0)) / seg * Math.PI * 2 + (g.rot || 0), ca = Math.cos(an), sa = Math.sin(an);
        const cx = Math.sign(ca) * Math.pow(Math.abs(ca), pw) * rx, cy = Math.sign(sa) * Math.pow(Math.abs(sa), pw) * (sa < 0 && g.rb !== undefined ? g.rb : ry), dd = g.d ? g.d(an, k) : 0;
        const f = 1 + dd; pts.push([g.c[0] + (u.x * cx + w.x * cy) * f, g.c[1] + (u.y * cx + w.y * cy) * f, g.c[2] + (u.z * cx + w.z * cy) * f]);
      }
      R.push(pts);
    }
    const colAt = (g, p, i, k) => { const f = g.col || opt.col; return typeof f === 'function' ? hex(f(p, i, k)) : hex(f); };
    let L = 0;
    for (let i = 0; i < N - 1; i++) {
      const A = R[i], Bq = R[i + 1], g = rings[i], h = rings[i + 1], ins = [(g.c[0] + h.c[0]) / 2, (g.c[1] + h.c[1]) / 2, (g.c[2] + h.c[2]) / 2];
      const len = Math.hypot(g.c[0] - h.c[0], g.c[1] - h.c[1], g.c[2] - h.c[2]);
      for (let k = 0; k < seg; k++) {
        const k2 = (k + 1) % seg, p = [A[k], A[k2], Bq[k2], Bq[k]], ww = [g.w, g.w, h.w, h.w];
        const cen = s => [(p[s[0]][0] + p[s[1]][0] + p[s[2]][0]) / 3, (p[s[0]][1] + p[s[1]][1] + p[s[2]][1]) / 3, (p[s[0]][2] + p[s[1]][2] + p[s[2]][2]) / 3];
        const nm = opt.smooth ? p.map((q, j) => { const cc = j < 2 ? g.c : h.c; return [q[0] - cc[0], q[1] - cc[1], q[2] - cc[2]]; }) : null;
        const per = opt.per || .1, uv = [[k * per, L], [(k + 1) * per, L], [(k + 1) * per, L + len], [k * per, L + len]];
        for (const s of (opt.alt && (i + k) % 2 ? [[0, 1, 3], [1, 2, 3]] : [[0, 1, 2], [0, 2, 3]]))
          this.tri(p[s[0]], p[s[1]], p[s[2]], colAt(g, cen(s), i, k), ins, opt, s.map(j => uv[j]), null, g.w ? s.map(j => ww[j]) : null, nm && s.map(j => nm[j]));
      }
      L += len;
    }
    if (opt.cap !== 0) for (const e of [0, N - 1]) {
      const g = rings[e], g2 = rings[e ? N - 2 : 1], pts = R[e]; if ((Array.isArray(g.r) ? g.r[0] : g.r) < .002) continue;
      const cf = opt.capc ? hex(opt.capc) : null;
      for (let k = 0; k < seg; k++) { const k2 = (k + 1) % seg; this.tri(g.c, pts[k], pts[k2], cf || colAt(g, g.c, e, k), g2.c, opt.capo || opt, null, null, g.w ? [g.w, g.w, g.w] : null); }
    }
    return this;
  }
  /* cylinder / cone on an axis: 'x','y','z' */
  cyl(x, y, z, r0, r1, h, col, opt = {}) {
    const ax = opt.ax || 'y', d = ax === 'x' ? [1, 0, 0] : ax === 'y' ? [0, 1, 0] : [0, 0, 1], s = opt.s || 10, B = opt.b || 0, H = h / 2;
    const at = (k, r) => ({ c: [x + d[0] * k, y + d[1] * k, z + d[2] * k], r, t: d });
    const rg = B ? [at(-H, r0 - B), at(-H + B, r0), at(H - B, r1), at(H, r1 - B)] : [at(-H, r0), at(H, r1)];
    return this.loft(rg, s, { ...opt, col, ref: ax === 'y' ? [0, 0, 1] : [0, 1, 0], ph: opt.ph ?? .5, per: opt.per || 2 * Math.PI * r0 / s });
  }
  ring(x, y, z, rad, r, col, opt = {}) { /* torus, or an arc of one */
    const ax = opt.ax || 'y', N = opt.s || 16, a0 = opt.a0 || 0, a1 = opt.a1 ?? Math.PI * 2, rg = [];
    for (let i = 0; i <= N; i++) { const t = a0 + (a1 - a0) * i / N, C = Math.cos(t) * rad, S = Math.sin(t) * rad; rg.push({ c: ax === 'y' ? [x + C, y, z + S] : ax === 'x' ? [x, y + C, z + S] : [x + C, y + S, z], r }); }
    if (a1 - a0 > 6.2) { const t = ax === 'y' ? [0, 0, 1] : ax === 'x' ? [0, 0, 1] : [0, 1, 0]; rg[0].t = t; rg[N].t = t; }
    return this.loft(rg, opt.k || 5, { ...opt, col, ref: ax === 'y' ? [0, 1, 0] : ax === 'x' ? [1, 0, 0] : [0, 0, 1], cap: opt.cap ?? (a1 - a0 > 6.2 ? 0 : 1) });
  }
  tube(pts, r, col, opt = {}) { return this.loft(pts.map((p, i) => ({ c: p, r: Array.isArray(r) ? r[i] : r })), opt.s || 5, { ...opt, col, ref: opt.ref || [.13, .31, .94] }); }
  ball(x, y, z, r, col, opt = {}) {
    const rs = Array.isArray(r) ? r : [r, r, r], N = opt.n2 || 5, rg = [];
    for (let i = 0; i <= N; i++) { const t = -Math.PI / 2 + Math.PI * i / N; rg.push({ c: [x, y + Math.sin(t) * rs[1], z], r: [Math.max(.0004, Math.cos(t) * rs[0]), Math.max(.0004, Math.cos(t) * rs[2])], t: [0, 1, 0] }); }
    if (opt.smooth) { const P0 = this.N.length; this.loft(rg, opt.s || 8, { ...opt, col, smooth: false, cap: 0 }); this.sphN(P0, x, y, z); return this; }
    return this.loft(rg, opt.s || 8, { ...opt, col, cap: 0 });
  }
  sphN(P0, x, y, z) { o.set(x, y, z).applyMatrix4(this.mx); const p = o.clone(); for (let i = P0; i < this.N.length; i += 3) { n.set(this.P[i] - p.x, this.P[i + 1] - p.y, this.P[i + 2] - p.z).normalize(); this.N[i] = n.x; this.N[i + 1] = n.y; this.N[i + 2] = n.z; } }
  /* extrude a 2D outline. axis 'x': outline is (z,y); 'z': (x,y); 'y': (x,z). opt.holes = outlines */
  slab(out, d0, d1, col, opt = {}) {
    const ax = opt.ax || 'z', to = (p, d) => ax === 'z' ? [p[0], p[1], d] : ax === 'x' ? [d, p[1], p[0]] : [p[0], d, p[1]], cl = hex(col), sc = hex(opt.side || col);
    const S = out.map(p => new THREE.Vector2(p[0], p[1])), H = (opt.holes || []).map(h => h.map(p => new THREE.Vector2(p[0], p[1])));
    const T = THREE.ShapeUtils.triangulateShape(S, H), all = [...out, ...(opt.holes || []).flat()], mid = (d0 + d1) / 2;
    for (const t of T) for (const [d, far] of [[d0, d1], [d1, d0]]) { const q = t.map(i => all[i]), i3 = to([(q[0][0] + q[1][0] + q[2][0]) / 3, (q[0][1] + q[1][1] + q[2][1]) / 3], far); this.tri(to(q[0], d), to(q[1], d), to(q[2], d), cl, i3, opt, q.map(v => [v[0] + 50, v[1] + 50])); }
    const cw = THREE.ShapeUtils.area(S) > 0;
    const edge = (L, hole) => { const pos = THREE.ShapeUtils.area(L.map(p => new THREE.Vector2(p[0], p[1]))) > 0; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length], dx = q[0] - p[0], dy = q[1] - p[1], s = (pos ? 1 : -1) * (hole ? -1 : 1), l = Math.hypot(dx, dy) || 1; const iq = to([(p[0] + q[0]) / 2 - dy / l * .01 * s, (p[1] + q[1]) / 2 + dx / l * .01 * s], mid); this.quad(to(p, d0), to(q, d0), to(q, d1), to(p, d1), sc, iq, { ...opt, p: opt.sp ?? opt.p }, 0, 0); } };
    edge(out, false); for (const h of opt.holes || []) edge(h, true); return this;
  }
  /* melt neighbouring facets together where the angle is shallow, so cloth and fur bend instead of folding like card. i0 = first index in P */
  soften(i0 = 0, k = .8, maxA = 1.0) { const M = new Map(), P = this.P, N = this.N, cs = Math.cos(maxA), key = i => Math.round(P[i] * 8000) + ',' + Math.round(P[i + 1] * 8000) + ',' + Math.round(P[i + 2] * 8000); for (let i = i0; i < P.length; i += 3) { const q = key(i); let l = M.get(q); if (!l) M.set(q, l = []); l.push(i); } const out = new Float32Array(N.length - i0); for (const l of M.values()) for (const i of l) { let x = 0, y = 0, z = 0; for (const j of l) if (N[i] * N[j] + N[i + 1] * N[j + 1] + N[i + 2] * N[j + 2] > cs) { x += N[j]; y += N[j + 1]; z += N[j + 2]; } const L = Math.hypot(x, y, z) || 1; x = N[i] + (x / L - N[i]) * k; y = N[i + 1] + (y / L - N[i + 1]) * k; z = N[i + 2] + (z / L - N[i + 2]) * k; const Q = Math.hypot(x, y, z) || 1; out[i - i0] = x / Q; out[i - i0 + 1] = y / Q; out[i - i0 + 2] = z / Q; } for (let i = 0; i < out.length; i++) N[i0 + i] = out[i]; return this; }
  add(g, m) { /* merge another Geo through the current matrix */
    const mm = m ? this.mx.clone().multiply(m) : this.mx, nm = new THREE.Matrix3().getNormalMatrix(mm);
    for (let i = 0; i < g.P.length; i += 3) { a.set(g.P[i], g.P[i + 1], g.P[i + 2]).applyMatrix4(mm); this.P.push(a.x, a.y, a.z); n.set(g.N[i], g.N[i + 1], g.N[i + 2]).applyMatrix3(nm).normalize(); this.N.push(n.x, n.y, n.z); }
    for (const k of ['C', 'M', 'F', 'SI', 'SW']) { const s = g[k], d = this[k]; for (let i = 0; i < s.length; i++) d.push(s[i]); } return this;
  }
  /* compact arrays for the big city: 40 bytes a vertex instead of 68, and ready to hand over between threads */
  pack() { const n = this.P.length / 3, H = THREE.DataUtils.toHalfFloat, hc = new Map(), h = x => { let r = hc.get(x); if (r === undefined) hc.set(x, r = H(x)); return r; }, p = new Float32Array(this.P), nn = new Int8Array(n * 4), c = new Uint16Array(n * 4), m = new Uint16Array(n * 4), f = new Uint16Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { nn[i * 4 + k] = Math.round(this.N[i * 3 + k] * 127); c[i * 4 + k] = Math.min(65535, Math.max(0, this.C[i * 3 + k]) * 65535); } c[i * 4 + 3] = 65535; for (let k = 0; k < 4; k++) { m[i * 4 + k] = h(this.M[i * 4 + k]); f[i * 4 + k] = H(this.F[i * 4 + k]); } } return { p, n: nn, c, m, f }; }
  build(skinned = false) {
    const g = new THREE.BufferGeometry(), A = (T, k, n, nz) => new THREE.BufferAttribute(T.from(k), n, nz);
    g.setAttribute('position', A(Float32Array, this.P, 3)); g.setAttribute('normal', A(Float32Array, this.N, 3)); g.setAttribute('color', A(Float32Array, this.C, 3));
    g.setAttribute('aM', A(Float32Array, this.M, 4)); g.setAttribute('aF', A(Float32Array, this.F, 4));
    if (skinned) { g.setAttribute('skinIndex', A(Uint16Array, this.SI, 4)); g.setAttribute('skinWeight', A(Float32Array, this.SW, 4)); }
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

export function unpack(a) { const g = new THREE.BufferGeometry(), H = x => new THREE.BufferAttribute(typeof Float16Array !== 'undefined' ? new Float16Array(x.buffer) : Float32Array.from(x, THREE.DataUtils.fromHalfFloat), 4); g.setAttribute('position', new THREE.BufferAttribute(a.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(a.n, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(a.c, 4, true)); g.setAttribute('aM', H(a.m)); g.setAttribute('aF', H(a.f)); g.computeBoundingSphere(); g.computeBoundingBox(); for (const k in g.attributes) g.attributes[k].onUpload(function () { this.array = null; }); return g; }
