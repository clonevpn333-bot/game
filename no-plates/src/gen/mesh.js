// Minimal indexed mesh builder shared by the car and world generators (runs in node at bake time).
export class Mesh {
  constructor(name, mat) { this.name = name; this.mat = mat; this.p = []; this.n = []; this.uv = []; this.a = []; this.c = []; this.i = []; }
  get count() { return this.p.length / 3; }
  v(x, y, z, nx, ny, nz, u = 0, v = 0, ao = 1, seam = 1, w = 0, k = 0, col = null) {
    this.p.push(x, y, z); const l = Math.hypot(nx, ny, nz) || 1; this.n.push(nx / l, ny / l, nz / l);
    this.uv.push(u, v); this.a.push(ao, seam, w, k); const c = col || this.col || [1, 1, 1]; this.c.push(c[0], c[1], c[2]);
    return this.p.length / 3 - 1;
  }
  t(a, b, c) { this.i.push(a, b, c); }
  q(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  add(o, m) { // append mesh with optional transform {r:[9], t:[3], flip}
    const base = this.count, r = m && m.r, t = m && m.t;
    for (let k = 0; k < o.count; k++) {
      let [x, y, z] = [o.p[k * 3], o.p[k * 3 + 1], o.p[k * 3 + 2]], [a, b, c] = [o.n[k * 3], o.n[k * 3 + 1], o.n[k * 3 + 2]];
      if (r) { [x, y, z] = [r[0] * x + r[1] * y + r[2] * z, r[3] * x + r[4] * y + r[5] * z, r[6] * x + r[7] * y + r[8] * z];
        [a, b, c] = [r[0] * a + r[1] * b + r[2] * c, r[3] * a + r[4] * b + r[5] * c, r[6] * a + r[7] * b + r[8] * c]; }
      if (t) { x += t[0]; y += t[1]; z += t[2]; }
      this.p.push(x, y, z); this.n.push(a, b, c); this.uv.push(o.uv[k * 2], o.uv[k * 2 + 1]);
      for (let j = 0; j < 4; j++) this.a.push(o.a[k * 4 + j]); for (let j = 0; j < 3; j++) this.c.push(o.c[k * 3 + j]);
    }
    const flip = m && m.flip;
    for (let k = 0; k < o.i.length; k += 3) flip ? this.i.push(base + o.i[k], base + o.i[k + 2], base + o.i[k + 1]) : this.i.push(base + o.i[k], base + o.i[k + 1], base + o.i[k + 2]);
    return this;
  }
  mirrored(name = this.name) { const o = new Mesh(name, this.mat); o.add(this, { r: [-1, 0, 0, 0, 1, 0, 0, 0, 1], flip: true }); return o; }
  // Give flat facets: every triangle gets its own vertices and a geometric normal.
  smoothNormals(angle = 35) {
    const cos = Math.cos(angle * Math.PI / 180), P = this.p, I = this.i, nt = I.length / 3, fn = new Float64Array(nt * 3), map = new Map();
    for (let t = 0; t < nt; t++) {
      const [a, b, c] = [I[t * 3] * 3, I[t * 3 + 1] * 3, I[t * 3 + 2] * 3];
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      fn[t * 3] = uy * vz - uz * vy; fn[t * 3 + 1] = uz * vx - ux * vz; fn[t * 3 + 2] = ux * vy - uy * vx;
      for (let k = 0; k < 3; k++) { const j = I[t * 3 + k] * 3, key = Math.round(P[j] * 1e4) + ',' + Math.round(P[j + 1] * 1e4) + ',' + Math.round(P[j + 2] * 1e4); (map.get(key) || map.set(key, []).get(key)).push(t); }
    }
    const o = new Mesh(this.name, this.mat), cache = new Map();
    for (let t = 0; t < nt; t++) {
      const f = [fn[t * 3], fn[t * 3 + 1], fn[t * 3 + 2]], fl = Math.hypot(...f); if (fl < 1e-14) continue; const out = [];
      for (let k = 0; k < 3; k++) {
        const vi = I[t * 3 + k], j = vi * 3, key = Math.round(P[j] * 1e4) + ',' + Math.round(P[j + 1] * 1e4) + ',' + Math.round(P[j + 2] * 1e4);
        let x = 0, y = 0, z = 0;
        for (const s of map.get(key)) { const g = [fn[s * 3], fn[s * 3 + 1], fn[s * 3 + 2]], gl = Math.hypot(...g); if (gl > 1e-14 && (g[0] * f[0] + g[1] * f[1] + g[2] * f[2]) / (gl * fl) >= cos) { x += g[0]; y += g[1]; z += g[2]; } }
        const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
        const ck = vi + ':' + Math.round(x * 50) + ',' + Math.round(y * 50) + ',' + Math.round(z * 50); let id = cache.get(ck);
        if (id === undefined) { id = o.v(P[j], P[j + 1], P[j + 2], x, y, z, this.uv[vi * 2], this.uv[vi * 2 + 1], this.a[vi * 4], this.a[vi * 4 + 1], this.a[vi * 4 + 2], this.a[vi * 4 + 3], [this.c[j], this.c[j + 1], this.c[j + 2]]); cache.set(ck, id); }
        out.push(id);
      }
      o.t(...out);
    }
    this.p = o.p; this.n = o.n; this.uv = o.uv; this.a = o.a; this.c = o.c; this.i = o.i; return this;
  }
}
export const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
export const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
export const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
export const mul = (a, b) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]); return o; };

// Rounded box: size, bevel radius, bevel steps
export function rbox(m, cx, cy, cz, sx, sy, sz, r = 0.01, steps = 2, xf = null) {
  const t = new Mesh('t', m.mat); t.col = m.col; const h = [sx / 2, sy / 2, sz / 2]; r = Math.min(r, h[0], h[1], h[2]);
  const n = steps * 2 + 2, grid = []; for (let k = 0; k <= steps; k++) grid.push(-1 + 0 * k);
  const ax = []; for (let k = 0; k <= steps; k++) ax.push([-1, k / steps]); for (let k = 0; k <= steps; k++) ax.push([1, 1 - k / steps]);
  // each face: grid over the cube mapped to inner box + normalized offset
  const faces = [[0, 1, 2], [0, 2, 1, -1], [1, 2, 0], [1, 0, 2, -1], [2, 0, 1], [2, 1, 0, -1]];
  const seq = [[0, 1], [0, 2], [1, 2]];
  for (let f = 0; f < 6; f++) {
    const w = f >> 1, u = (w + 1) % 3, v = (w + 2) % 3, sgn = f & 1 ? -1 : 1, ids = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const du = i <= steps ? -1 : 1, tu = i <= steps ? 1 - i / steps : (i - steps - 1) / steps;
      const dv = j <= steps ? -1 : 1, tv = j <= steps ? 1 - j / steps : (j - steps - 1) / steps;
      const N = [0, 0, 0]; N[w] = sgn; N[u] = du * Math.tan(tu * Math.PI / 4); N[v] = dv * Math.tan(tv * Math.PI / 4); const l = Math.hypot(...N); N[0] /= l; N[1] /= l; N[2] /= l;
      const P = [0, 0, 0]; P[w] = sgn * (h[w] - r) + N[w] * r; P[u] = du * (h[u] - r) + N[u] * r; P[v] = dv * (h[v] - r) + N[v] * r;
      ids.push(t.v(P[0], P[1], P[2], N[0], N[1], N[2], P[u], P[v]));
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = ids[j * n + i], b = ids[j * n + i + 1], c = ids[(j + 1) * n + i + 1], d = ids[(j + 1) * n + i]; sgn > 0 ? t.q(a, b, c, d) : t.q(a, d, c, b); }
  }
  let r9 = xf; m.add(t, { r: r9 || undefined, t: [cx, cy, cz] }); return m;
}
// Lathe around X axis: profile [[x, r], ...], normals smooth unless angle breaks
export function lathe(m, prof, seg = 48, { crease = 35, mod = null, uvScale = 1, a0 = 0, a1 = Math.PI * 2 } = {}) {
  const N = prof.length, cos = Math.cos(crease * Math.PI / 180), en = [];
  for (let k = 0; k < N - 1; k++) { const dx = prof[k + 1][0] - prof[k][0], dr = prof[k + 1][1] - prof[k][1], l = Math.hypot(dx, dr) || 1; en.push([-dr / l, dx / l]); }
  const rows = []; let len = 0; // each segment's two end normals
  for (let k = 0; k < N - 1; k++) {
    const avg = (a, b) => { if (!a) return b; if (!b) return a; const d = a[0] * b[0] + a[1] * b[1]; if (d < cos) return null; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
    const n0 = avg(en[k - 1], en[k]) || en[k], n1 = avg(en[k], en[k + 1]) || en[k]; const L = Math.hypot(prof[k + 1][0] - prof[k][0], prof[k + 1][1] - prof[k][1]);
    rows.push([prof[k], n0, len], [prof[k + 1], n1, len + L]); len += L;
  }
  for (let k = 0; k < rows.length; k += 2) {
    const ids = [[], []];
    for (let e = 0; e < 2; e++) for (let s = 0; s <= seg; s++) {
      const th = a0 + (a1 - a0) * s / seg, c = Math.cos(th), si = Math.sin(th), [pt, nn, l] = rows[k + e]; let r = pt[1], x = pt[0]; if (mod) { const q = mod(x, r, th); x = q[0]; r = q[1]; }
      ids[e].push(m.v(x, r * c, r * si, nn[0], nn[1] * c, nn[1] * si, l * uvScale, th * pt[1] * uvScale, 1, 1, 0, pt[2] || 0));
    }
    for (let s = 0; s < seg; s++) m.q(ids[0][s], ids[0][s + 1], ids[1][s + 1], ids[1][s]);
  }
  return m;
}
// Sweep a closed 2D section along a 3D path with fixed up reference
export function tube(m, path, rad, seg = 10, caps = true) {
  const R = typeof rad === 'function' ? rad : () => rad; let prev = null; const rings = [];
  let up = [0, 1, 0];
  for (let k = 0; k < path.length; k++) {
    const a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)]; let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; let l = Math.hypot(...d); d = d.map(v => v / l);
    if (Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > .95) up = Math.abs(d[0]) < .9 ? [1, 0, 0] : [0, 0, 1];
    let s = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]; l = Math.hypot(...s); s = s.map(v => v / l);
    const u = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]]; up = u; const r = R(k / (path.length - 1)), ring = [];
    for (let j = 0; j <= seg; j++) { const t = j / seg * Math.PI * 2, c = Math.cos(t), q = Math.sin(t), n = [s[0] * c + u[0] * q, s[1] * c + u[1] * q, s[2] * c + u[2] * q]; ring.push(m.v(path[k][0] + n[0] * r, path[k][1] + n[1] * r, path[k][2] + n[2] * r, ...n, j / seg, k)); }
    rings.push([ring, d, path[k], r]);
  }
  for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < seg; j++) m.q(rings[k][0][j], rings[k][0][j + 1], rings[k + 1][0][j + 1], rings[k + 1][0][j]);
  if (caps) for (const e of [0, rings.length - 1]) { const [ring, d, c] = rings[e], sg = e ? 1 : -1, o = m.v(...c, d[0] * sg, d[1] * sg, d[2] * sg), ids = ring.map(i => m.v(m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2], d[0] * sg, d[1] * sg, d[2] * sg)); for (let j = 0; j < seg; j++) e ? m.t(o, ids[j], ids[j + 1]) : m.t(o, ids[j + 1], ids[j]); }
  return m;
}
