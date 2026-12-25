// Polygon modelling kit. Everything in the game is built from real triangles here:
// chamfered boxes, lofted hulls, bevelled extrusions. Pure JS so node can bake it.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180;
export const hex = s => { if (Array.isArray(s)) return s; if (s.length === 4) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]; const n = parseInt(s.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const mixc = (a, b, t) => { a = hex(a); b = hex(b); return [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t); };
export const lite = (c, k) => { c = hex(c); return c.map(x => k > 0 ? x + (1 - x) * k : x * (1 + k)); };
export function seeded(s) { let a = (s * 2654435761) >>> 0 || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// detail texture layers (see tools/textures.py); shared by the entire game
export const LAYER = {}; ['flat', 'fabric', 'leather', 'metal', 'planks', 'siding', 'brick', 'stone', 'concrete', 'shingle', 'plaster', 'tile', 'carpet', 'corrugated', 'asphalt', 'bark', 'rock', 'thatch', 'marble', 'crate', 'panel', 'snow', 'dirt', 'grass'].forEach((n, i) => LAYER[n] = i);
['knit', 'fur', 'hair', 'skin', 'denim', 'quilt', 'icing', 'plate'].forEach((n, i) => LAYER[n] = 24 + i); // painter-only looks (tools/paint.py)
export const FACE0 = 32;

export class Kit {
  constructor(name, bones) { this.name = name; this.q = 1; this.bones = bones || null; this.P = []; this.C = []; this.UV = []; this.M = []; this.B = []; this.W = []; this.K = []; this.NO = [];
    this.st = [new THREE.Matrix4()]; this.s = { c: [1, 1, 1], layer: 0, metal: 0, rough: .7, emis: 0, uv: 1, crease: 50, b: null, tint: 0 }; this.mir = false; }
  // ---- state
  set(o) { Object.assign(this.s, o); if (o.c) this.s.c = hex(o.c); return this; }
  mat(c, layer = 'flat', o = {}) { this.s.c = hex(c); this.s.layer = typeof layer === 'number' ? layer : LAYER[layer]; this.s.metal = o.metal || 0; this.s.rough = o.rough ?? .7; this.s.emis = o.emis || 0; this.s.uv = o.uv || 1; this.s.crease = o.crease ?? 50; this.s.tint = o.tint || 0; return this; }
  bone(b) { this.s.b = b; return this; }
  at(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, fn) {
    const sc = typeof s === 'number' ? V(s, s, s) : V(...s);
    const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx * D2R, ry * D2R, rz * D2R, 'YXZ')), sc);
    this.st.push(this.st[this.st.length - 1].clone().multiply(m)); if (fn) { fn(this); this.st.pop(); } return this; }
  basis(o, y, z, fn) { // frame with +Y along y
    y = V(...y).normalize(); z = V(...z); const x = V().crossVectors(y, z).normalize(); z = V().crossVectors(x, y);
    const m = new THREE.Matrix4().makeBasis(x, y, z).setPosition(...o); this.st.push(this.st[this.st.length - 1].clone().multiply(m)); fn(this); this.st.pop(); return this; }
  mirror(fn) { this.mir = true; fn(this); this.mir = false; return this; }
  // ---- raw triangle
  tri(a, b, c, o = {}) {
    const M = this.st[this.st.length - 1], s = this.s, flip = M.determinant() < 0;
    const p = [a, b, c].map(v => V(v[0], v[1], v[2]).applyMatrix4(M)); const e1 = p[1].clone().sub(p[0]), e2 = p[2].clone().sub(p[0]); if (e1.cross(e2).lengthSq() < 1e-16) return;
    let cs = o.cs || [o.c, o.c, o.c].map(c => c || s.c), uv = o.uv; const bs = o.bs || [s.b, s.b, s.b];
    if (s.face) { const m = [0, 1, 2].map(i => (a[i] + b[i] + c[i]) / 3); if (s.face.test(m, [a, b, c])) { o = { ...o, layer: s.face.layer }; cs = [[1, 1, 1], [1, 1, 1], [1, 1, 1]]; uv = [a, b, c].map(s.face.uv); } }
    const emit = (mx) => { const ord = (flip !== mx) ? [0, 2, 1] : [0, 1, 2];
      for (const i of ord) { this.P.push(mx ? -p[i].x : p[i].x, p[i].y, p[i].z); this.C.push(...cs[i]); if (uv) this.UV.push(uv[i][0], uv[i][1]); else this.UV.push(NaN, NaN);
        if (s.sph) { const q = p[i], c = s.sph; let nx = q.x - c[0], ny = (q.y - c[1]) * (c[3] || 1), nz = q.z - c[2]; const l = Math.hypot(nx, ny, nz) || 1; this.NO.push(mx ? -nx / l : nx / l, ny / l, nz / l); } else this.NO.push(NaN, 0, 0);
        let b = bs[i], idx = [0, 0, 0, 0], w = [1, 0, 0, 0];
        if (b && this.bones) { if (typeof b === 'string') b = [[b, 1]]; b.slice(0, 4).forEach(([n, k], j) => { if (mx) n = n.endsWith('L') ? n.slice(0, -1) + 'R' : n; idx[j] = this.bones.indexOf(n); w[j] = k; if (idx[j] < 0) throw Error('bone ' + n); }); }
        this.B.push(...idx); this.W.push(...w); }
      this.M.push(o.layer ?? s.layer, s.metal, o.rough ?? s.rough, o.emis ?? s.emis, s.uv, s.tint); this.K.push(Math.cos((o.crease ?? s.crease) * D2R)); };
    emit(false); if (this.mir) emit(true); }
  quad(a, b, c, d, o = {}) { const p = o.cs, u = o.uv, w = o.bs; const f = (i, j, k) => ({ ...o, cs: p && [p[i], p[j], p[k]], uv: u && [u[i], u[j], u[k]], bs: w && [w[i], w[j], w[k]] });
    const dd = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
    if (dd(a, c) <= dd(b, d)) { this.tri(a, b, c, f(0, 1, 2)); this.tri(a, c, d, f(0, 2, 3)); } else { this.tri(a, b, d, f(0, 1, 3)); this.tri(b, c, d, f(1, 2, 3)); } }
  // ---- chamfered box. top:[sx,sz] tapers +Y, shift moves top along z
  box(w, h, d, bv = .02, o = {}) {
    const X = w / 2, Y = h / 2, Z = d / 2; bv = Math.min(bv, X * .9, Y * .9, Z * .9); if (this.q < .5) bv = 0;
    const [tx, tz] = o.top || [1, 1], sh = o.shift || 0, sx = o.shiftx || 0;
    const T = (x, y, z) => { const f = (y / Y + 1) / 2; return [x * (1 + (tx - 1) * f) + sx * f, y, z * (1 + (tz - 1) * f) + sh * f]; };
    const S = [-1, 1], el = o.edge === undefined ? .16 : o.edge, ec = lite(this.s.c, el), skip = o.skip || '';
    const f = (ax, s) => { const g = (u, v) => ax === 0 ? T(s * X, u * (Y - bv), v * (Z - bv)) : ax === 1 ? T(u * (X - bv), s * Y, v * (Z - bv)) : T(u * (X - bv), v * (Y - bv), s * Z);
      const q = [g(-1, -1), g(1, -1), g(1, 1), g(-1, 1)]; if ((s > 0) !== (ax !== 1)) q.reverse(); const nm = 'xyz'[ax]; if (skip.includes((s > 0 ? '+' : '-') + nm)) return;
      this.quad(...q, o.faces && o.faces[(s > 0 ? '+' : '-') + nm] || {}); };
    for (const s of S) { f(0, s); f(1, s); f(2, s); }
    if (bv > 0) { const e = { c: ec };
      for (const s of S) for (const t of S) {
        const fl = s * t > 0;
        let q = [T(s * X, t * (Y - bv), -(Z - bv)), T(s * (X - bv), t * Y, -(Z - bv)), T(s * (X - bv), t * Y, Z - bv), T(s * X, t * (Y - bv), Z - bv)]; if (!fl) q.reverse(); this.quad(...q, e);
        q = [T(s * X, -(Y - bv), t * (Z - bv)), T(s * X, Y - bv, t * (Z - bv)), T(s * (X - bv), Y - bv, t * Z), T(s * (X - bv), -(Y - bv), t * Z)]; if (!fl) q.reverse(); this.quad(...q, e);
        q = [T(-(X - bv), s * Y, t * (Z - bv)), T(-(X - bv), s * (Y - bv), t * Z), T(X - bv, s * (Y - bv), t * Z), T(X - bv, s * Y, t * (Z - bv))]; if (!fl) q.reverse(); this.quad(...q, e);
        for (const u of S) { q = [T(s * X, t * (Y - bv), u * (Z - bv)), T(s * (X - bv), t * Y, u * (Z - bv)), T(s * (X - bv), t * (Y - bv), u * Z)]; if (s * t * u < 0) q.reverse(); this.tri(...q, e); } } }
    return this; }
  // ---- loft through rings {p:[x,y,z], r:[rx,rz]|r, e:exponent, c, b, t:twist deg, f:front bulge}
  loft(rings, n = 8, o = {}) {
    n = Math.max(o.min || 4, Math.round(n * (this.q < 1 ? (this.q < .5 ? .5 : .75) : 1))); if (o.even && n % 2) n++;
    const R = rings.map(r => ({ ...r, r: Array.isArray(r.r) ? r.r : [r.r, r.r], p: V(...r.p) })), N = R.length;
    const frames = R.map((r, i) => { if (!o.path) return [V(1, 0, 0), V(0, 0, 1), V(0, 1, 0)];
      const d = (i === 0 ? R[1].p.clone().sub(r.p) : i === N - 1 ? r.p.clone().sub(R[i - 1].p) : R[i + 1].p.clone().sub(R[i - 1].p)).normalize(); let z = V(...(o.up || [0, 0, 1])); if (Math.abs(z.dot(d)) > .95) z = V(1, 0, 0); const x = V().crossVectors(d, z).normalize(); z = V().crossVectors(x, d); return [x, z, d]; });
    const ph = o.phase ?? .5, pts = R.map((r, i) => { const [x, z] = frames[i], out = [], tw = (r.t || 0) * D2R; for (let k = 0; k < n; k++) { const a = (k + ph) / n * Math.PI * 2 + tw, ca = Math.cos(a), sa = Math.sin(a), e = r.e || o.e || 2, m = e === 2 ? 1 : 1 / Math.pow(Math.pow(Math.abs(ca), e) + Math.pow(Math.abs(sa), e), 1 / e);
        let u = ca * m * r.r[0], v = sa * m * r.r[1]; if (r.f && sa > 0) v *= r.f; out.push([r.p.x + x.x * u + z.x * v, r.p.y + x.y * u + z.y * v, r.p.z + x.z * u + z.z * v]); } return out; });
    const col = r => r.c ? hex(r.c) : this.s.c, bo = r => r.b ?? this.s.b;
    for (let i = 0; i < N - 1; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n, a = R[i], b = R[i + 1]; const ca = b.hard ? col(b) : col(a);
      this.quad(pts[i][k], pts[i + 1][k], pts[i + 1][j], pts[i][j], { cs: [ca, col(b), col(b), ca], bs: [bo(a), bo(b), bo(b), bo(a)], layer: a.layer === undefined ? undefined : a.layer, crease: b.crease }); }
    const cap = (i, up) => { const c = R[i].p, r = R[i], ctr = [c.x, c.y, c.z]; for (let k = 0; k < n; k++) { const j = (k + 1) % n; const q = up ? [ctr, pts[i][j], pts[i][k]] : [ctr, pts[i][k], pts[i][j]]; this.tri(...q, { cs: [col(r), col(r), col(r)], bs: [bo(r), bo(r), bo(r)] }); } };
    if (o.cap0 !== false) cap(0, false); if (o.cap1 !== false) cap(N - 1, true); return this; }
  // ---- capped cylinder along Y with chamfers
  cyl(r1, r2, h, n = 10, bv = .01, o = {}) { bv = Math.min(bv, h * .45, Math.max(r1, r2) * .6); if (this.q < .5) bv = 0; const H = h / 2, el = lite(this.s.c, o.edge ?? .16);
    const rs = bv > 0 ? [{ p: [0, -H, 0], r: Math.max(.0005, r1 - bv) }, { p: [0, -H + bv, 0], r: r1, c: el }, { p: [0, -H + bv, 0], r: r1 }, { p: [0, H - bv, 0], r: r2 }, { p: [0, H - bv, 0], r: r2, c: el }, { p: [0, H, 0], r: Math.max(.0005, r2 - bv), c: el }] : [{ p: [0, -H, 0], r: r1 }, { p: [0, H, 0], r: r2 }];
    return this.loft(rs, n, { phase: 0, ...o }); }
  // ---- 2D outline [x,y] extruded along z, bevelled front/back
  prism(pts, depth, bv = .01, o = {}) {
    if (this.q < .5) bv = 0; const P = pts.map(p => new THREE.Vector2(p[0], p[1])); if (THREE.ShapeUtils.isClockWise(P)) P.reverse(); const n = P.length, Z = depth / 2; bv = Math.min(bv, Z * .9);
    const inset = P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], d1 = p.clone().sub(a).normalize(), d2 = b.clone().sub(p).normalize(), n1 = new THREE.Vector2(-d1.y, d1.x), n2 = new THREE.Vector2(-d2.y, d2.x), m = n1.add(n2); const l = Math.max(.35, m.length() / 2); m.normalize().multiplyScalar(bv / l); return p.clone().add(m); });
    const F = bv > 0 ? inset : P, tr = THREE.ShapeUtils.triangulateShape(F, []), ec = { c: lite(this.s.c, o.edge ?? .16) };
    for (const [a, b, c] of tr) { this.tri([F[a].x, F[a].y, Z], [F[b].x, F[b].y, Z], [F[c].x, F[c].y, Z]); this.tri([F[c].x, F[c].y, -Z], [F[b].x, F[b].y, -Z], [F[a].x, F[a].y, -Z]); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = P[i], b = P[j], z = Z - bv; this.quad([a.x, a.y, -z], [b.x, b.y, -z], [b.x, b.y, z], [a.x, a.y, z], o.side ? { c: hex(o.side) } : {});
      if (bv > 0) { const c = F[i], d = F[j]; this.quad([a.x, a.y, z], [b.x, b.y, z], [d.x, d.y, Z], [c.x, c.y, Z], ec); this.quad([b.x, b.y, -z], [a.x, a.y, -z], [c.x, c.y, -Z], [d.x, d.y, -Z], ec); } }
    return this; }
  torus(R, r, n = 14, m = 6, o = {}) { if (this.q < 1) { n = Math.max(6, n * .6 | 0); m = 4; } const a0 = (o.from || 0) * D2R, a1 = (o.to ?? 360) * D2R, full = a1 - a0 > 6.28, pt = (i, j) => { const a = a0 + (a1 - a0) * i / n, b = (j + .5) / m * Math.PI * 2; return [Math.cos(a) * (R + r * Math.cos(b)), Math.sin(b) * r * (o.flat || 1), Math.sin(a) * (R + r * Math.cos(b))]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) this.quad(pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j)); return this; }
  ball(rx, ry, rz, n = 10, m = 6, o = {}) { if (this.q < 1) { n = Math.max(5, n * .7 | 0); m = Math.max(3, m * .7 | 0); } const rs = []; for (let i = 0; i <= m; i++) { const a = -Math.PI / 2 + Math.PI * i / m; rs.push({ p: [0, Math.sin(a) * ry, 0], r: [Math.max(1e-4, Math.cos(a) * rx), Math.max(1e-4, Math.cos(a) * rz)] }); } return this.loft(rs, n, { cap0: false, cap1: false, ...o }); }
  // ---- angular tapered clump (hair, spikes, claws): diamond section, sharp crease
  clump(pts, rad, flat = .55, o = {}) { const N = pts.length, c0 = this.s.c, c1 = lite(c0, o.tip ?? .22); return this.loft(pts.map((p, i) => { const t = i / (N - 1); return { p, r: [Math.max(.002, rad * (o.prof ? o.prof[i] : i === N - 1 ? .06 : 1 - t * .45)), Math.max(.002, rad * flat * (o.prof ? o.prof[i] : i === N - 1 ? .06 : 1 - t * .45))], c: mixc(c0, c1, t) }; }), o.n || 5, { path: true, up: o.up || [0, 0, 1], phase: o.phase ?? .25, min: 4, ...o }); }
  tube(pts, r, n = 6, o = {}) { const N = pts.length; return this.loft(pts.map((p, i) => ({ p, r: Array.isArray(r) ? r[i] : r })), n, { path: true, ...o }); }
  // ---- finish: crease normals, box-projected uv, painted gradient, vertex occlusion hook
  finish(o = {}) {
    const n = this.P.length / 3, nt = n / 3, P = this.P, fn = new Float32Array(nt * 3), ar = new Float32Array(nt); const map = new Map(), key = i => Math.round(P[i * 3] * 4000) + ',' + Math.round(P[i * 3 + 1] * 4000) + ',' + Math.round(P[i * 3 + 2] * 4000);
    for (let t = 0; t < nt; t++) { const a = t * 9, ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], vx = P[a + 6] - P[a], vy = P[a + 7] - P[a + 1], vz = P[a + 8] - P[a + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; fn[t * 3] = x / l; fn[t * 3 + 1] = y / l; fn[t * 3 + 2] = z / l; ar[t] = l; for (let k = 0; k < 3; k++) { const kk = key(t * 3 + k); let e = map.get(kk); if (!e) map.set(kk, e = []); e.push(t); } }
    const N = new Float32Array(n * 3), A = { position: [], normal: [], color: [], mat: [], uv: [], bi: [], bw: [] }, idx = [], dedupe = new Map(); let ymin = 1e9, ymax = -1e9; for (let i = 1; i < P.length; i += 3) { ymin = Math.min(ymin, P[i]); ymax = Math.max(ymax, P[i]); }
    for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const i = t * 3 + k; let x = 0, y = 0, z = 0; for (const u of map.get(key(i))) { const d = fn[t * 3] * fn[u * 3] + fn[t * 3 + 1] * fn[u * 3 + 1] + fn[t * 3 + 2] * fn[u * 3 + 2]; if (d >= Math.max(this.K[t], this.K[u]) - 1e-4) { x += fn[u * 3] * ar[u]; y += fn[u * 3 + 1] * ar[u]; z += fn[u * 3 + 2] * ar[u]; } } const l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; if (this.NO[i * 3] === this.NO[i * 3]) { N[i * 3] = this.NO[i * 3]; N[i * 3 + 1] = this.NO[i * 3 + 1]; N[i * 3 + 2] = this.NO[i * 3 + 2]; } }
    for (let t = 0; t < nt; t++) { const mt = this.M.slice(t * 6, t * 6 + 6), ax = Math.abs(fn[t * 3]), ay = Math.abs(fn[t * 3 + 1]), az = Math.abs(fn[t * 3 + 2]);
      for (let k = 0; k < 3; k++) { const i = t * 3 + k, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let u = this.UV[i * 2], v = this.UV[i * 2 + 1]; if (u !== u) { const s = mt[4]; if (ay >= ax && ay >= az) { u = x * s; v = -z * s; } else if (ax > az) { u = -z * Math.sign(fn[t * 3]) * s; v = y * s; } else { u = x * Math.sign(fn[t * 3 + 2]) * s; v = y * s; } }
        const g = o.grad === undefined ? .14 : o.grad, f = mt[3] ? 1 : 1 - g * .75 + g * (y - ymin) / (ymax - ymin + 1e-6), rec = [x, y, z, N[i * 3], N[i * 3 + 1], N[i * 3 + 2], Math.min(1, this.C[i * 3] * f), Math.min(1, this.C[i * 3 + 1] * f), Math.min(1, this.C[i * 3 + 2] * f), mt[3], mt[0], mt[1], mt[2], mt[5], u, v, ...this.B.slice(i * 4, i * 4 + 4), ...this.W.slice(i * 4, i * 4 + 4)];
        const kk = rec.map(q => Math.round(q * 1000)).join(); let id = dedupe.get(kk); if (id === undefined) { id = A.position.length / 3; dedupe.set(kk, id); A.position.push(rec[0], rec[1], rec[2]); A.normal.push(rec[3], rec[4], rec[5]); A.color.push(rec[6], rec[7], rec[8], 1); A.mat.push(rec[10] + 64 * rec[13], rec[11], rec[12], rec[9]); A.uv.push(u, v); A.bi.push(...rec.slice(16, 20)); A.bw.push(...rec.slice(20, 24)); } idx.push(id); } }
    return { name: this.name, attr: A, index: idx, skinned: !!this.bones }; }
}
export function toGeometry(m) { // unbaked preview path
  const g = new THREE.BufferGeometry(), A = m.attr, n = A.position.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(A.position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.normal, 3));
  g.setAttribute('color', new THREE.BufferAttribute(Uint8Array.from(A.color, x => Math.max(0, Math.min(255, x * 255))), 4, true)); const mt = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { mt[i * 4] = A.mat[i * 4]; mt[i * 4 + 1] = A.mat[i * 4 + 1] * 255; mt[i * 4 + 2] = A.mat[i * 4 + 2] * 255; mt[i * 4 + 3] = A.mat[i * 4 + 3] * 255; } g.setAttribute('amat', new THREE.BufferAttribute(mt, 4, false));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(A.uv, 2)); if (m.skinned) { g.setAttribute('bi', new THREE.BufferAttribute(Uint8Array.from(A.bi), 4)); g.setAttribute('bw', new THREE.BufferAttribute(Uint8Array.from(A.bw, x => x * 255), 4, true)); } g.setIndex(m.index); return g; }
