// Procedural bodywork. A car is a continuous ring-shaped shell (nose -> flank -> tail) that is genuinely cut
// for arches, glass, lamps and grilles, so edges are real edges and highlights run unbroken over the panels.
import { clamp, lerp, sat, smooth } from '../../../core/math.js';

// ---------- 2D helpers
export const catmullPts = (pts, nPer = 16) => {
  const N = pts.length, out = [], D = pts[0].length, d = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(...a.map((v, i) => v - b[i])))), ext = (a, b) => a.map((v, i) => 2 * v - b[i]);
  for (let i = 0; i < N - 1; i++) {
    const p1 = pts[i], p2 = pts[i + 1], p0 = i ? pts[i - 1] : ext(p1, p2), p3 = i < N - 2 ? pts[i + 2] : ext(p2, p1), t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
    for (let k = 0; k < nPer; k++) { const t = lerp(t1, t2, k / nPer), L = (a, b, x, y) => a.map((v, q) => ((y - t) * v + (t - x) * b[q]) / (y - x)); const A1 = L(p0, p1, 0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3), B1 = L(A1, A2, 0, t2), B2 = L(A2, A3, t1, t3); const c = L(B1, B2, t1, t2); c.k = i + k / nPer; out.push(c); }
  }
  const l = pts[N - 1].slice(); l.k = N - 1; out.push(l); return out;
};
export const curve1 = pts => { // monotone cubic y(x), pts sorted by x descending or ascending
  const p = pts.slice().sort((a, b) => a[0] - b[0]), n = p.length, m = [], dl = []; for (let i = 0; i < n - 1; i++) dl.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? dl[0] : i === n - 1 ? dl[n - 2] : dl[i - 1] * dl[i] <= 0 ? 0 : 2 / (1 / dl[i - 1] + 1 / dl[i]));
  return x => { if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (p[i + 1][0] < x) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * p[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
};
export const sdPoly = (pts, r = 0) => (x, y) => {
  let d = 1e9, s = 1; const n = pts.length; for (let i = 0, j = n - 1; i < n; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j], ex = xj - xi, ey = yj - yi, wx = x - xi, wy = y - yi, t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1), 0, 1), bx = wx - ex * t, by = wy - ey * t; d = Math.min(d, bx * bx + by * by); const c1 = y >= yi, c2 = y < yj, c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s; }
  return s * Math.sqrt(d) - r;
};
export const sdBox = (cx, cy, hx, hy, r = .01) => (x, y) => { const qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r; return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r; };
export const sdCirc = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) - r;
export const union = (...f) => (x, y) => { let d = 1e9; for (const g of f) d = Math.min(d, g(x, y)); return d; };

// ---------- indexed mesh with parametric coords
export class M {
  constructor() { this.p = []; this.n = []; this.t = []; this.i = []; }
  v(x, y, z, u = 0, w = 0, nx = 0, ny = 0, nz = 0) { this.p.push(x, y, z); this.t.push(u, w); this.n.push(nx, ny, nz); return this.p.length / 3 - 1; }
  get nv() { return this.p.length / 3; }
  tri(a, b, c) { this.i.push(a, b, c); }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  normals(weldEps = 0) {
    const { p, n, i } = this; n.length = p.length; n.fill(0);
    for (let k = 0; k < i.length; k += 3) { const a = i[k] * 3, b = i[k + 1] * 3, c = i[k + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const q of [a, b, c]) { n[q] += nx; n[q + 1] += ny; n[q + 2] += nz; } }
    if (weldEps) { const map = new Map(); const key = q => Math.round(p[q] / weldEps) + ',' + Math.round(p[q + 1] / weldEps) + ',' + Math.round(p[q + 2] / weldEps); for (let q = 0; q < p.length; q += 3) { const k = key(q), m = map.get(k); if (m) { m[0] += n[q]; m[1] += n[q + 1]; m[2] += n[q + 2]; } else map.set(k, [n[q], n[q + 1], n[q + 2]]); } for (let q = 0; q < p.length; q += 3) { const m = map.get(key(q)); n[q] = m[0]; n[q + 1] = m[1]; n[q + 2] = m[2]; } }
    for (let q = 0; q < n.length; q += 3) { const l = Math.hypot(n[q], n[q + 1], n[q + 2]) || 1; n[q] /= l; n[q + 1] /= l; n[q + 2] /= l; }
    return this;
  }
  clone() { const m = new M(); m.p = this.p.slice(); m.n = this.n.slice(); m.t = this.t.slice(); m.i = this.i.slice(); return m; }
  flip() { for (let k = 0; k < this.i.length; k += 3) { const a = this.i[k]; this.i[k] = this.i[k + 1]; this.i[k + 1] = a; } for (let k = 0; k < this.n.length; k++) this.n[k] = -this.n[k]; return this; }
  map(f) { for (let q = 0, k = 0; q < this.p.length; q += 3, k++) { const r = f(this.p[q], this.p[q + 1], this.p[q + 2], this.n[q], this.n[q + 1], this.n[q + 2], k); this.p[q] = r[0]; this.p[q + 1] = r[1]; this.p[q + 2] = r[2]; } return this; }
  push(d) { return this.map((x, y, z, a, b, c) => [x + a * d, y + b * d, z + c * d]); }
  mirrorX() { const m = this.clone(); for (let q = 0; q < m.p.length; q += 3) { m.p[q] = -m.p[q]; m.n[q] = -m.n[q]; } for (let k = 0; k < m.i.length; k += 3) { const a = m.i[k]; m.i[k] = m.i[k + 1]; m.i[k + 1] = a; } return m; }
  add(o) { const b = this.nv; for (const v of o.p) this.p.push(v); for (const v of o.n) this.n.push(v); for (const v of o.t) this.t.push(v); for (const v of o.i) this.i.push(v + b); return this; }
  // Split triangles that straddle a contour so cut corners stay crisp
  refine(f, levels = 1, minE = .014) {
    for (let L = 0; L < levels; L++) {
      const { p, t, i } = this, V = new Float32Array(this.nv); for (let k = 0; k < V.length; k++) V[k] = f(p[k * 3], p[k * 3 + 1], p[k * 3 + 2], t[k * 2], t[k * 2 + 1], this.n[k * 3], this.n[k * 3 + 1], this.n[k * 3 + 2]);
      const out = [], mid = new Map(), md = (a, b) => { const key = a < b ? a * 1e6 + b : b * 1e6 + a; let m = mid.get(key); if (m == null) { m = this.lerpV(a, b, .5); mid.set(key, m); } return m; };
      for (let k = 0; k < i.length; k += 3) { const a = i[k], b = i[k + 1], c = i[k + 2], e = Math.max(Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]), Math.hypot(p[c * 3] - p[b * 3], p[c * 3 + 1] - p[b * 3 + 1], p[c * 3 + 2] - p[b * 3 + 2])), mn = Math.min(Math.abs(V[a]), Math.abs(V[b]), Math.abs(V[c])); if (mn > e * .9 || e < minE) { out.push(a, b, c); continue; } const x = md(a, b), y = md(b, c), z = md(c, a); out.push(a, x, z, x, b, y, z, y, c, x, y, z); }
      this.i = out;
    } return this;
  }
  lerpV(a, b, s) { const { p, n, t } = this, L = (A, i, j) => A[i] + (A[j] - A[i]) * s; let nx = L(n, a * 3, b * 3), ny = L(n, a * 3 + 1, b * 3 + 1), nz = L(n, a * 3 + 2, b * 3 + 2); const l = Math.hypot(nx, ny, nz) || 1; return this.v(L(p, a * 3, b * 3), L(p, a * 3 + 1, b * 3 + 1), L(p, a * 3 + 2, b * 3 + 2), L(t, a * 2, b * 2), L(t, a * 2 + 1, b * 2 + 1), nx / l, ny / l, nz / l); }
  // Cut along f=0. Returns {in, out, edge:[[a,b],...] indices into `in`}
  cut(f, refine = 1) {
    const S = this.clone(); if (refine) S.refine(f, refine, refine > 1 ? .009 : .022);
    const F = k => f(S.p[k * 3], S.p[k * 3 + 1], S.p[k * 3 + 2], S.t[k * 2], S.t[k * 2 + 1], S.n[k * 3], S.n[k * 3 + 1], S.n[k * 3 + 2]); const n0 = S.nv, V = []; for (let k = 0; k < n0; k++) { const v = F(k); V.push(Math.abs(v) < 1e-6 ? 1e-6 : v); }
    const cache = new Map(), x = (a, b) => { const key = a < b ? a * 1e6 + b : b * 1e6 + a; let m = cache.get(key); if (m == null) { let s = V[a] / (V[a] - V[b]); m = S.lerpV(a, b, s); const e = F(m); const e0 = V[a], e1 = V[b]; if (Math.abs(e) > 1e-4) { const s2 = e0 * e < 0 ? s * e0 / (e0 - e) : s + (1 - s) * e / (e - e1); const L = (A, i, j) => A[i] + (A[j] - A[i]) * s2; for (let q = 0; q < 3; q++) S.p[m * 3 + q] = L(S.p, a * 3 + q, b * 3 + q); S.t[m * 2] = L(S.t, a * 2, b * 2); S.t[m * 2 + 1] = L(S.t, a * 2 + 1, b * 2 + 1); } cache.set(key, m); V[m] = 0; } return m; };
    const I = [], O = [], E = [];
    for (let k = 0; k < S.i.length; k += 3) {
      let a = S.i[k], b = S.i[k + 1], c = S.i[k + 2]; const na = V[a] < 0, nb = V[b] < 0, nc = V[c] < 0, cnt = na + nb + nc; if (cnt === 3) { I.push(a, b, c); continue; } if (!cnt) { O.push(a, b, c); continue; }
      const lone = cnt === 1; if ((lone ? nb : !nb)) [a, b, c] = [b, c, a]; else if ((lone ? nc : !nc)) [a, b, c] = [c, a, b]; const p = x(a, b), q = x(a, c); (lone ? I : O).push(a, p, q); (lone ? O : I).push(p, b, c, p, c, q); E.push(lone ? [p, q] : [q, p]);
    }
    const pack = idx => { const m = new M(), mp = new Map(); m.i = idx.map(v => { let w = mp.get(v); if (w == null) { w = m.v(S.p[v * 3], S.p[v * 3 + 1], S.p[v * 3 + 2], S.t[v * 2], S.t[v * 2 + 1], S.n[v * 3], S.n[v * 3 + 1], S.n[v * 3 + 2]); mp.set(v, w); } return w; }); m._mp = mp; return m; };
    const inn = pack(I), out = pack(O); const g = m => k => { const w = m._mp.get(k); return w == null ? null : w; }; const gi = g(inn);
    const edge = E.map(([a, b]) => ({ a: S.p.slice(a * 3, a * 3 + 3), b: S.p.slice(b * 3, b * 3 + 3), na: S.n.slice(a * 3, a * 3 + 3), nb: S.n.slice(b * 3, b * 3 + 3), ta: S.t.slice(a * 2, a * 2 + 2), tb: S.t.slice(b * 2, b * 2 + 2) }));
    return { in: inn, out, edge };
  }
}
// Wall from a cut edge back into the body: bucket sides, arch returns, window reveals
export function wall(edge, off, flip = false) {
  const m = new M(); for (const e of edge) { const A = off(e.a, e.na), B = off(e.b, e.nb), a = m.v(...e.a), b = m.v(...e.b), c = m.v(...B), d = m.v(...A); m.quad(b, a, d, c); } m.normals(1e-4); const k = m.clone().flip(); return m.add(k);
}
// Thin raised line along a contour: shut lines, mouldings
export function seam(mesh, f, w = .005, lift = .0015, ref = 1) {
  const { edge } = mesh.cut(f, ref), m = new M(); for (const e of edge) { const g = (p, t, n) => { const h = .004, c = f(...p, ...t, ...n); let gx = f(p[0] + h, p[1], p[2], t[0], t[1], ...n) - c, gy = f(p[0], p[1] + h, p[2], t[0], t[1] + h, ...n) - c, gz = f(p[0], p[1], p[2] + h, t[0], t[1], ...n) - c; const d = gx * n[0] + gy * n[1] + gz * n[2]; gx -= d * n[0]; gy -= d * n[1]; gz -= d * n[2]; const l = Math.hypot(gx, gy, gz) || 1; return [gx / l, gy / l, gz / l]; }; const ga = g(e.a, e.ta, e.na), gb = g(e.b, e.tb, e.nb); const P = (p, n, q, s) => m.v(p[0] + n[0] * lift + q[0] * s, p[1] + n[1] * lift + q[1] * s, p[2] + n[2] * lift + q[2] * s, 0, 0, ...n); const a = P(e.a, e.na, ga, -w / 2), b = P(e.b, e.nb, gb, -w / 2), c = P(e.b, e.nb, gb, w / 2), d = P(e.a, e.na, ga, w / 2); const ux = e.b[0] - e.a[0], uy = e.b[1] - e.a[1], uz = e.b[2] - e.a[2], cx = uy * ga[2] - uz * ga[1], cy = uz * ga[0] - ux * ga[2], cz = ux * ga[1] - uy * ga[0]; if (cx * e.na[0] + cy * e.na[1] + cz * e.na[2] > 0) m.quad(a, b, c, d); else m.quad(b, a, d, c); } return m;
}

// ---------- the ring shell (left half, x>0). Mirror it for the other side.
// plan: [[x,z],...] nose centre -> tail centre. secs: [{at:[x,z], s:[[d,y],...]}] sections blended along the ring
export function ringShell({ plan, secs, centre, crown = 2.4, flare = [], bumps = [], nA = 150, nQ = 14, sub = 3, rnd = .27 }) {
  const raw = catmullPts(plan, 40); let L = 0; const acc = [0]; for (let i = 1; i < raw.length; i++) acc.push(L += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const at = s => { let i = 1; while (i < acc.length - 1 && acc[i] < s) i++; const t = (s - acc[i - 1]) / (acc[i] - acc[i - 1]), a = raw[i - 1], b = raw[i]; let tx = b[0] - a[0], tz = b[1] - a[1]; return { x: lerp(a[0], b[0], t), z: lerp(a[1], b[1], t) }; };
  // density: more columns round the corners and arches
  const W = []; let sum = 0; const N = 600; const poseAt = s => { const p = at(s), a = at(clamp(s - .03, 0, L)), b = at(clamp(s + .03, 0, L)); let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz); tx /= l; tz /= l; p.nx = -tz; p.nz = tx; return p; };
  const nrm = p => { if (p.x < .01 && p.z > 0) { p.nx = 0; p.nz = 1; } if (p.x < .01 && p.z < 0) { p.nx = 0; p.nz = -1; } return p; };
  for (let i = 0; i <= N; i++) { const s = i / N * L, p = poseAt(s), q = poseAt(Math.min(L, s + .02)); let d = 1 + 10 * Math.hypot(p.nx - q.nx, p.nz - q.nz); for (const f of flare) d += 1.2 * Math.exp(-(((Math.abs(p.z - f.z) - f.r) / .10) ** 2)); W.push(sum += d); }
  const S = []; for (let i = 0; i <= nA; i++) { const t = i / nA * sum; let k = 0; while (k < N && W[k] < t) k++; S.push(i === 0 ? 0 : i === nA ? L : k / N * L); }
  const arcOf = ([x, z]) => { let b = 0, bd = 1e9; for (let i = 0; i < raw.length; i++) { const d = Math.hypot(raw[i][0] - x, raw[i][1] - z); if (d < bd) { bd = d; b = acc[i]; } } return b; };
  const K = secs.map(q => ({ a: arcOf(q.at), s: q.s, r: q.r })).sort((a, b) => a.a - b.a); const nc = K[0].s.length;
  const sec = s => { let i = 0; while (i < K.length - 2 && K[i + 1].a < s) i++; const A = K[i], B = K[Math.min(i + 1, K.length - 1)], t = smooth(A.a, B.a, s); return A.s.map((p, k) => [lerp(p[0], B.s[k][0], t), lerp(p[1], B.s[k][1], t)]); };
  // round the section polyline with fixed sample counts
  const round = c => { const o = [c[0]]; for (let k = 1; k < nc - 1; k++) { const a = c[k - 1], b = c[k], d = c[k + 1], f = rnd; const p = [lerp(b[0], a[0], f), lerp(b[1], a[1], f)], q = [lerp(b[0], d[0], f), lerp(b[1], d[1], f)]; for (let j = 0; j <= sub; j++) { const t = j / sub, u = 1 - t; o.push([u * u * p[0] + 2 * u * t * b[0] + t * t * q[0], u * u * p[1] + 2 * u * t * b[1] + t * t * q[1]]); } } o.push(c[nc - 1]); return o; };
  const yc = curve1(centre), m = new M(), cols = [];
  const bump = (x, y, z) => { let h = 0; for (const b of bumps) h += b.h * Math.exp(-(((x - b.x) / b.rx) ** 2) * (b.px || 1) - ((z - b.z) / b.rz) ** 2); return h; };
  for (const s of S) {
    const p = nrm(poseAt(s)), c = round(sec(s)), col = []; let xs = 0, zs = 0, ys = 0;
    c.forEach(([d, y], k) => {
      let x = p.x + p.nx * d, z = p.z + p.nz * d; for (const f of flare) { const r = Math.hypot(z - f.z, y - f.y); if (p.nx > .4) { const q = (r - f.r) / f.w, up = y > f.y - .1 ? 1 : smooth(f.y - .3, f.y - .1, y); x += f.h * Math.exp(-q * q * (q < 0 ? .5 : 1)) * up * smooth(f.r + f.w * 3, f.r + f.w, r); } }
      if (s === 0 || s === L) x = 0; if (x < 0) x = 0; col.push(m.v(x, y, z, s, y)); xs = x; ys = y; zs = z;
    });
    const cy = yc(zs); for (let q = 1; q <= nQ; q++) { const t = q / nQ, e = 1 - (1 - t) ** 1.25, x = xs * (1 - e), y = lerp(ys, cy, 1 - (1 - e) ** crown); col.push(m.v(x, y + (bumps.length ? bump(x, y, zs) * smooth(0, .16, e) : 0), zs, s, 2 + t)); }
    cols.push(col);
  }
  for (let i = 0; i < cols.length - 1; i++) for (let j = 0; j < cols[0].length - 1; j++) m.quad(cols[i][j], cols[i + 1][j], cols[i + 1][j + 1], cols[i][j + 1]);
  m.normals(); m.L = L; m.arcOf = arcOf; for (const c of [cols[0], cols[cols.length - 1]]) for (const k of c) { m.n[k * 3] = 0; const l = Math.hypot(m.n[k * 3 + 1], m.n[k * 3 + 2]) || 1; m.n[k * 3 + 1] /= l; m.n[k * 3 + 2] /= l; }
  for (const col of cols) { const k = col[col.length - 1]; m.n[k * 3] = 0; const l = Math.hypot(m.n[k * 3 + 1], m.n[k * 3 + 2]) || 1; m.n[k * 3 + 1] /= l; m.n[k * 3 + 2] /= l; }
  return m;
}
// Cabin: base ring -> roof ring with bulge, then the crowned roof. Param t = (arc metres, height fraction)
export function cabinShell({ base, roof, yb, yr, crownY, bulge = .02, nA = 110, nT = 12, nQ = 8, roundK = .16 }) {
  const B = catmullPts(base, 40), R = catmullPts(roof, 40), n = B.length, m = new M(), cols = []; let L = 0; const acc = [0]; for (let i = 1; i < n; i++) acc.push(L += Math.hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1]));
  const ybf = Array.isArray(yb) ? curve1(yb) : () => yb, yrf = Array.isArray(yr) ? curve1(yr) : () => yr, ycf = curve1(crownY);
  for (let i = 0; i <= nA; i++) {
    const s = i / nA * L; let k = 1; while (k < n - 1 && acc[k] < s) k++; const f = (s - acc[k - 1]) / (acc[k] - acc[k - 1]), b = [0, 1].map(q => lerp(B[k - 1][q], B[k][q], f)), r = [0, 1].map(q => lerp(R[k - 1][q], R[k][q], f)); const k2 = Math.min(n - 1, k + 1), k1 = Math.max(0, k - 2); let tx = B[k2][0] - B[k1][0], tz = B[k2][1] - B[k1][1]; const l = Math.hypot(tx, tz) || 1; let nx = -tz / l, nz = tx / l; if (i === 0) { nx = 0; nz = 1; } if (i === nA) { nx = 0; nz = -1; }
    const col = [], y0 = ybf(b[1]), y1 = yrf(r[1]);
    for (let j = 0; j <= nT; j++) { const t = j / nT, t2 = t < 1 - roundK ? t : t, bl = bulge * Math.sin(Math.PI * Math.min(1, t * .96)), rr = smooth(1 - roundK, 1, t) * .016; col.push(m.v(i === 0 || i === nA ? 0 : Math.max(0, lerp(b[0], r[0], t2) + nx * bl - nx * rr), lerp(y0, y1, t2) - rr * .25, lerp(b[1], r[1], t2) + nz * bl - nz * rr, s, t)); }
    const lv = col[nT] * 3, xs = m.p[lv], ys = m.p[lv + 1], zs = m.p[lv + 2], cy = lerp(ys, ycf(zs), smooth(0, .42, xs)); for (let q = 1; q <= nQ; q++) { const t = q / nQ, e = 1 - (1 - t) ** 1.3; col.push(m.v(xs * (1 - e), lerp(ys, cy, 1 - (1 - e) ** 2.2), zs, s, 1 + t)); } cols.push(col);
  }
  for (let i = 0; i < cols.length - 1; i++) for (let j = 0; j < cols[0].length - 1; j++) m.quad(cols[i][j], cols[i + 1][j], cols[i + 1][j + 1], cols[i][j + 1]);
  m.normals(); m.L = L; m.arcOf = ([x, z]) => { let b = 0, bd = 1e9; for (let i = 0; i < n; i++) { const d = Math.hypot(B[i][0] - x, B[i][1] - z); if (d < bd) { bd = d; b = acc[i]; } } return b; };
  for (const col of cols) { const k = col[col.length - 1]; m.n[k * 3] = 0; } for (const c of [cols[0], cols[cols.length - 1]]) for (const k of c) m.n[k * 3] = 0; for (let k = 0; k < m.n.length; k += 3) { const l = Math.hypot(m.n[k], m.n[k + 1], m.n[k + 2]) || 1; m.n[k] /= l; m.n[k + 1] /= l; m.n[k + 2] /= l; }
  return m;
}

// ---------- solid helpers
export function rbox(cx, cy, cz, hx, hy, hz, r = .02, { rx = 0, ry = 0, rz = 0, tx = 1, tz = 1, seg = 2 } = {}) { // bevelled box; tx/tz taper the top
  const m = new M(), n = seg + 1; r = Math.min(r, hx, hy, hz);
  const face = (ax, s) => { const g = []; const u = [], st = [-1, 1]; for (const q of st) for (let k = 0; k <= seg; k++) u.push([q, k / seg]); const val = (e, h) => { const a = Math.PI / 4 * (e[0] < 0 ? 1 - e[1] : e[1]); return e[0] * (h - r) + e[0] * r * Math.tan(a); }; const U = u.map(e => e); const h = [hx, hy, hz], i1 = (ax + 1) % 3, i2 = (ax + 2) % 3; for (const a of U) { const row = []; for (const b of U) { const p = [0, 0, 0]; p[ax] = s * h[ax]; p[i1] = val(a, h[i1]); p[i2] = val(b, h[i2]); const q = p.map((v, k) => clamp(v, -(h[k] - r), h[k] - r)), d = p.map((v, k) => v - q[k]), l = Math.hypot(...d) || 1, nn = d.map(v => v / l), pp = q.map((v, k) => v + nn[k] * r); row.push(m.v(...pp, 0, 0, ...nn)); } g.push(row); } for (let i = 0; i < g.length - 1; i++) for (let j = 0; j < g.length - 1; j++) s > 0 ? m.quad(g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]) : m.quad(g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]); };
  for (let a = 0; a < 3; a++) { face(a, 1); face(a, -1); }
  const cX = Math.cos(rx), sX = Math.sin(rx), cY = Math.cos(ry), sY = Math.sin(ry), cZ = Math.cos(rz), sZ = Math.sin(rz), R = (x, y, z) => { [y, z] = [y * cX - z * sX, y * sX + z * cX];[x, z] = [x * cY + z * sY, -x * sY + z * cY];[x, y] = [x * cZ - y * sZ, x * sZ + y * cZ]; return [x, y, z]; };
  for (let q = 0; q < m.p.length; q += 3) { const t = (m.p[q + 1] / hy + 1) / 2; const a = R(m.p[q] * lerp(1, tx, t), m.p[q + 1], m.p[q + 2] * lerp(1, tz, t)), b = R(m.n[q], m.n[q + 1], m.n[q + 2]); m.p[q] = a[0] + cx; m.p[q + 1] = a[1] + cy; m.p[q + 2] = a[2] + cz; m.n[q] = b[0]; m.n[q + 1] = b[1]; m.n[q + 2] = b[2]; }
  return m;
}
export function ellipsoid(cx, cy, cz, rx, ry, rz, e = 1, nu = 18, nv = 10) { const m = new M(), g = [], pw = v => Math.sign(v) * Math.abs(v) ** e; for (let i = 0; i <= nv; i++) { const a = -Math.PI / 2 + Math.PI * i / nv, row = []; for (let j = 0; j <= nu; j++) { const b = Math.PI * 2 * j / nu; row.push(m.v(cx + rx * pw(Math.cos(a)) * pw(Math.cos(b)), cy + ry * pw(Math.sin(a)), cz + rz * pw(Math.cos(a)) * pw(Math.sin(b)))); } g.push(row); } for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) m.quad(g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]); return m.normals(1e-4); }
// axis 'x' lathe: prof [[r, x],...]
export function lathe(prof, seg = 40, smoothN = true) { const m = new M(), g = []; for (const [r, x] of prof) { const row = []; for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2; row.push(m.v(x, Math.cos(a) * r, Math.sin(a) * r)); } g.push(row); } for (let i = 0; i < g.length - 1; i++) for (let j = 0; j < seg; j++) m.quad(g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]); return m.normals(smoothN ? 1e-4 : 0); }
export function tube(cx, cy, cz, r, len, axis = 'z', r2 = r * .82, seg = 20) { // open pipe
  const m = lathe([[r2, -len / 2 + .002], [r2, len / 2], [r, len / 2], [r, -len / 2], [r2, -len / 2]], seg); return m.map((x, y, z) => axis === 'z' ? [cx + z, cy + y, cz + x] : axis === 'y' ? [cx + y, cy + x, cz + z] : [cx + x, cy + y, cz + z]).normals(1e-4).fixOut(cx, cy, cz, axis, (r + r2) / 2);
}
M.prototype.fixOut = function () { return this; };
// Extrude a closed 2D polygon (z,y) along x between x0 and x1
export function extrudeX(poly, x0, x1, { bow = 0, sweep = 0 } = {}) { const m = new M(), n = poly.length, N = 8; let A = 0; for (let i = 0; i < n; i++) { const [a, b] = poly[i], [c, d] = poly[(i + 1) % n]; A += a * d - c * b; } if (A > 0) poly = poly.slice().reverse(); const st = []; for (let k = 0; k <= N; k++) { const t = k / N, x = lerp(x0, x1, t), c = (2 * t - 1) ** 2; st.push(poly.map(([z, y]) => [x, y - bow * c, z - sweep * c])); } for (let k = 0; k < N; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = st[k][i], b = st[k][j], c = st[k + 1][j], d = st[k + 1][i]; m.quad(m.v(...a), m.v(...b), m.v(...c), m.v(...d)); } const cap = (s, f) => { const c = [0, 1, 2].map(q => s.reduce((v, p) => v + p[q], 0) / n); for (let i = 0; i < n; i++) { const a = m.v(...s[i]), b = m.v(...s[(i + 1) % n]), o = m.v(...c); f ? m.tri(b, a, o) : m.tri(a, b, o); } }; cap(st[0], true); cap(st[N], false); m.normals(); const mm = m; if (x1 < x0) mm.flip(); return mm; }
export const airfoil = (z, y, chord, th, tilt = 0, n = 10) => { const p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push([-t, .6 * th * Math.sin(Math.PI * Math.sqrt(t)) * (1 - t * .3)]); } for (let i = n - 1; i > 0; i--) { const t = i / n; p.push([-t, -.4 * th * Math.sin(Math.PI * Math.sqrt(t))]); } return p.map(([a, b]) => { a *= chord; const c = Math.cos(tilt), s = Math.sin(tilt); return [z + a * c + b * s, y - a * s + b * c]; }); };

// Solid strip that follows the plan outline: lips, skirts, chrome bumpers, splitters. prof: closed [[d,y],...]
export function ringStrip(plan, prof, s0, s1, { rear = false, n = 40, y = 0, taper = 0 } = {}) {
  const raw = catmullPts(plan, 40), acc = [0]; let L = 0; for (let i = 1; i < raw.length; i++) acc.push(L += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  if (rear) [s0, s1] = [L - s1, L - s0]; const at = s => { let i = 1; while (i < acc.length - 1 && acc[i] < s) i++; const t = (s - acc[i - 1]) / (acc[i] - acc[i - 1]); return [lerp(raw[i - 1][0], raw[i][0], t), lerp(raw[i - 1][1], raw[i][1], t)]; };
  const m = new M(), g = [], np = prof.length; for (let i = 0; i <= n; i++) { const u = i / n, s = lerp(s0, s1, u), p = at(s), a = at(clamp(s - .03, 0, L)), b = at(clamp(s + .03, 0, L)); let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; let nx = -tz / l, nz = tx / l; if (p[0] < .004) { nx = 0; nz = Math.sign(p[1]); } const e = taper ? smooth(0, taper, rear ? u : 1 - u) : 1; g.push(prof.map(([d, h]) => [Math.max(0, p[0] + nx * d * (d > 0 ? e : 1)), h + y, p[1] + nz * d * (d > 0 ? e : 1)])); }
  for (let i = 0; i < n; i++) for (let j = 0; j < np; j++) { const k = (j + 1) % np; m.quad(m.v(...g[i][j]), m.v(...g[i][k]), m.v(...g[i + 1][k]), m.v(...g[i + 1][j])); }
  for (const e of [g[0], g[n]]) { if (e[0][0] < .01) continue; for (let j = 1; j < np - 1; j++) { m.tri(m.v(...e[0]), m.v(...e[j]), m.v(...e[j + 1])); m.tri(m.v(...e[0]), m.v(...e[j + 1]), m.v(...e[j])); } }
  // orient outward
  let A = 0; for (let j = 0; j < np; j++) { const [a, b] = prof[j], [c, d] = prof[(j + 1) % np]; A += a * d - c * b; } if (A > 0) for (let k = 0; k < n * np * 6; k += 3) { const t = m.i[k]; m.i[k] = m.i[k + 1]; m.i[k + 1] = t; }
  m.normals(); return m;
}

export function torus(cx, cy, cz, R, r, axis = 'x', nu = 28, nv = 8) { const m = new M(), g = []; for (let i = 0; i <= nu; i++) { const a = i / nu * Math.PI * 2, row = []; for (let j = 0; j <= nv; j++) { const b = j / nv * Math.PI * 2, q = R + r * Math.cos(b), h = r * Math.sin(b), c = Math.cos(a) * q, s = Math.sin(a) * q; row.push(axis === 'x' ? m.v(cx + h, cy + c, cz + s) : axis === 'z' ? m.v(cx + c, cy + s, cz + h) : m.v(cx + s, cy + h, cz + c)); } g.push(row); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) m.quad(g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]); m.normals(1e-4); const k = 0, ox = m.p[0] - cx, oy = m.p[1] - cy, oz = m.p[2] - cz; if ((m.n[0] * (axis === 'x' ? 0 : ox) + m.n[1] * oy + m.n[2] * (axis === 'z' ? 0 : oz)) < 0) m.flip(); return m; }
