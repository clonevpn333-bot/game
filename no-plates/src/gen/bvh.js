// Flat BVH over triangles with closest-hit and any-hit queries (bake time only).
export class BVH {
  constructor(tris, mats) { // tris Float32Array 9/tri, mats Uint16Array/tri
    const n = tris.length / 9; this.n = n; const cen = new Float32Array(n * 3), bb = new Float32Array(n * 6), idx = new Uint32Array(n);
    for (let i = 0; i < n; i++) { idx[i] = i; for (let k = 0; k < 3; k++) { const a = tris[i * 9 + k], b = tris[i * 9 + 3 + k], c = tris[i * 9 + 6 + k]; bb[i * 6 + k] = Math.min(a, b, c); bb[i * 6 + 3 + k] = Math.max(a, b, c); cen[i * 3 + k] = (bb[i * 6 + k] + bb[i * 6 + 3 + k]) / 2; } }
    this.nb = new Float32Array(n * 2 * 6 + 12); this.nc = new Int32Array(n * 2 * 2 + 4); let nn = 1; const st = [[0, 0, n]];
    while (st.length) { const [node, s, e] = st.pop(); const B = [1e30, 1e30, 1e30, -1e30, -1e30, -1e30], C = [1e30, 1e30, 1e30, -1e30, -1e30, -1e30];
      for (let i = s; i < e; i++) { const t = idx[i]; for (let k = 0; k < 3; k++) { B[k] = Math.min(B[k], bb[t * 6 + k]); B[k + 3] = Math.max(B[k + 3], bb[t * 6 + 3 + k]); C[k] = Math.min(C[k], cen[t * 3 + k]); C[k + 3] = Math.max(C[k + 3], cen[t * 3 + k]); } }
      this.nb.set(B, node * 6); if (e - s <= 4) { this.nc[node * 2] = s; this.nc[node * 2 + 1] = -(e - s); continue; }
      let best = 1e30, bk = -1, bp = 0; const NB = 12, area = b => { const x = b[3] - b[0], y = b[4] - b[1], z = b[5] - b[2]; return x < 0 ? 0 : x * y + y * z + z * x; };
      for (let k = 0; k < 3; k++) { const w = C[k + 3] - C[k]; if (w < 1e-7) continue; const cnt = new Uint32Array(NB), bx = Array.from({ length: NB }, () => [1e30, 1e30, 1e30, -1e30, -1e30, -1e30]);
        for (let i = s; i < e; i++) { const t = idx[i], q = Math.min(NB - 1, (cen[t * 3 + k] - C[k]) / w * NB | 0); cnt[q]++; const b = bx[q]; for (let j = 0; j < 3; j++) { b[j] = Math.min(b[j], bb[t * 6 + j]); b[j + 3] = Math.max(b[j + 3], bb[t * 6 + 3 + j]); } }
        const mg = (a, b) => { for (let j = 0; j < 3; j++) { a[j] = Math.min(a[j], b[j]); a[j + 3] = Math.max(a[j + 3], b[j + 3]); } }; const R = new Float64Array(NB), rc = new Uint32Array(NB); let a = [1e30, 1e30, 1e30, -1e30, -1e30, -1e30], c = 0; for (let q = NB - 1; q > 0; q--) { mg(a, bx[q]); c += cnt[q]; R[q] = area(a); rc[q] = c; }
        a = [1e30, 1e30, 1e30, -1e30, -1e30, -1e30]; c = 0; for (let q = 0; q < NB - 1; q++) { mg(a, bx[q]); c += cnt[q]; const cost = area(a) * c + R[q + 1] * rc[q + 1]; if (c && rc[q + 1] && cost < best) { best = cost; bk = k; bp = C[k] + w * (q + 1) / NB; } } }
      let m; if (bk < 0) m = (s + e) >> 1; else { let i = s, j = e - 1; while (i <= j) { if (cen[idx[i] * 3 + bk] < bp) i++; else { const t = idx[i]; idx[i] = idx[j]; idx[j] = t; j--; } } m = i; if (m === s || m === e) m = (s + e) >> 1; }
      const l = nn; nn += 2; this.nc[node * 2] = l; this.nc[node * 2 + 1] = 0; st.push([l, s, m], [l + 1, m, e]); }
    this.t = new Float32Array(n * 9); this.id = new Uint32Array(n); for (let i = 0; i < n; i++) { const t = idx[i]; this.id[i] = t; for (let k = 0; k < 3; k++) { this.t[i * 9 + k] = tris[t * 9 + k]; this.t[i * 9 + 3 + k] = tris[t * 9 + 3 + k] - tris[t * 9 + k]; this.t[i * 9 + 6 + k] = tris[t * 9 + 6 + k] - tris[t * 9 + k]; } }
    this.mat = mats || null; this.st = new Int32Array(128); this.hit = -1; this.u = this.v = 0;
  }
  // returns distance to the closest hit (or tmax); any=true stops at first hit
  ray(ox, oy, oz, dx, dy, dz, tmax, any = false) {
    const nb = this.nb, nc = this.nc, T = this.t, st = this.st, ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let sp = 0, best = tmax; this.hit = -1; st[sp++] = 0;
    while (sp) { const nd = st[--sp], c = nc[nd * 2], k = nc[nd * 2 + 1];
      if (k < 0) { for (let i = c, e = c - k; i < e; i++) { const o = i * 9, e1x = T[o + 3], e1y = T[o + 4], e1z = T[o + 5], e2x = T[o + 6], e2y = T[o + 7], e2z = T[o + 8], px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det > -1e-12 && det < 1e-12) continue; const inv = 1 / det, tx = ox - T[o], ty = oy - T[o + 1], tz = oz - T[o + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue; const t = (e2x * qx + e2y * qy + e2z * qz) * inv; if (t > 1e-5 && t < best) { best = t; this.hit = i; this.back = det < 0; if (any) return t; } } continue; }
      let d0, d1; for (let q = 0; q < 2; q++) { const b = (c + q) * 6; let a = (nb[b] - ox) * ix, z = (nb[b + 3] - ox) * ix, lo = a < z ? a : z, hi = a < z ? z : a; a = (nb[b + 1] - oy) * iy; z = (nb[b + 4] - oy) * iy; if (a > z) { const t = a; a = z; z = t; } if (a > lo) lo = a; if (z < hi) hi = z; a = (nb[b + 2] - oz) * iz; z = (nb[b + 5] - oz) * iz; if (a > z) { const t = a; a = z; z = t; } if (a > lo) lo = a; if (z < hi) hi = z; const d = hi >= lo && hi > 0 && lo < best ? lo : 1e30; q ? d1 = d : d0 = d; }
      if (d0 < d1) { if (d1 < 1e30) st[sp++] = c + 1; st[sp++] = c; } else { if (d0 < 1e30) st[sp++] = c; if (d1 < 1e30) st[sp++] = c + 1; } }
    return best;
  }
}
export function trisOf(meshes) { let n = 0; for (const m of meshes) n += m.i.length; const T = new Float32Array(n * 3), M = new Uint16Array(n / 3); let o = 0; meshes.forEach((m, mi) => { for (let k = 0; k < m.i.length; k++) { const v = m.i[k] * 3; T[o * 3] = m.p[v]; T[o * 3 + 1] = m.p[v + 1]; T[o * 3 + 2] = m.p[v + 2]; if (k % 3 === 0) M[o / 3] = mi; o++; } }); return [T, M]; }
// cosine hemisphere sample set, stratified
export function hemi(n) { const o = []; for (let i = 0; i < n; i++) { const u = (i + .5) / n, a = i * 2.399963, r = Math.sqrt(u); o.push([r * Math.cos(a), Math.sqrt(1 - u), r * Math.sin(a)]); } return o; }
export function frame(nx, ny, nz) { const s = nz >= 0 ? 1 : -1, a = -1 / (s + nz), b = nx * ny * a; return [1 + s * nx * nx * a, s * b, -s * nx, b, s + ny * ny * a, -ny]; }
export function bakeAO(meshes, bvh, { rays = 48, dist = .7, bias = .003, ground = true, floor = .05 } = {}) {
  const H = hemi(rays); let seed = 1; const cache = new Map();
  for (const m of meshes) for (let i = 0; i < m.count; i++) {
    const nx = m.n[i * 3], ny = m.n[i * 3 + 1], nz = m.n[i * 3 + 2], ox = m.p[i * 3] + nx * bias, oy = m.p[i * 3 + 1] + ny * bias, oz = m.p[i * 3 + 2] + nz * bias; const F = frame(nx, ny, nz); seed = (seed * 16807) % 2147483647; const a = seed / 2147483647 * 6.28318, ca = Math.cos(a), sa = Math.sin(a); let sum = 0;
    for (const h of H) { const hx = h[0] * ca - h[2] * sa, hy = h[0] * sa + h[2] * ca, hz = h[1], dx = F[0] * hx + F[3] * hy + nx * hz, dy = F[1] * hx + F[4] * hy + ny * hz, dz = F[2] * hx + F[5] * hy + nz * hz; let t = bvh.ray(ox, oy, oz, dx, dy, dz, dist); if (ground && dy < 0) t = Math.min(t, Math.max(.0, oy / -dy) + dist * .25); sum += Math.min(1, t / dist) ** .8; }
    m.a[i * 4] *= Math.max(floor, sum / rays);
  }
}
