import cdt2d from 'cdt2d';
import { Mesh } from './mesh.js';
import { cast, grad } from './shape.js';
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
// ---- mappings: 3D <-> 2D domains
export const ortho = (axis, sgn = 1) => { const w = axis, u = (w + 1) % 3, v = (w + 2) % 3; return {
  to: p => [p[u], p[v]], lift: (f, a, b) => { const o = [0, 0, 0], d = [0, 0, 0]; o[u] = a; o[v] = b; d[w] = sgn; return cast(f, o, d, 2.6, -.2); } }; };
export const stereo = (C, D) => { D = norm(D); const U = norm(cross(Math.abs(D[1]) > .9 ? [1, 0, 0] : [0, 1, 0], D)), V = cross(D, U); return {
  to: p => { const d = norm(sub(p, C)), s = 1 + dot(d, D); return [2 * dot(d, U) / s, 2 * dot(d, V) / s]; },
  lift: (f, a, b) => { a /= 2; b /= 2; const k = a * a + b * b, d = [0, 1, 2].map(i => ((1 - k) * D[i] + 2 * a * U[i] + 2 * b * V[i]) / (1 + k)); return cast(f, C, d, 2.6, .02); } }; };
// ---- curves: 2D or 3D control points -> points snapped on surface f
export function smoothPts(pts, step = .016, closed = false) { // centripetal catmull-rom; a point with a trailing 'c' flag is a hard corner
  const out = [], n = pts.length, dim = pts[0].filter(v => typeof v === 'number').length, corner = i => pts[i][dim] === 'c';
  const get = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))], segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p1 = get(i), p2 = get(i + 1); let p0 = get(i - 1), p3 = get(i + 2); if (corner((i + n) % n) || (!closed && i === 0)) p0 = p1.map((v, k) => k < dim ? 2 * v - p2[k] : v); if (corner((i + 1) % n) || (!closed && i === n - 2)) p3 = p2.map((v, k) => k < dim ? 2 * v - p1[k] : v);
    let L = 0; for (let k = 0; k < dim; k++) L += (p2[k] - p1[k]) ** 2; L = Math.sqrt(L); const m = Math.max(1, Math.round(L / step));
    for (let s = 0; s < m; s++) { const t = s / m, q = []; for (let k = 0; k < dim; k++) { const a = p0[k], b = p1[k], c = p2[k], d = p3[k]; q.push(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)); } out.push(q); }
  }
  if (!closed) out.push(pts[n - 1].slice(0, dim)); return out;
}
export const snap = (f, mode, pts) => pts.map(p => {
  let r; if (mode === 'x') r = cast(f, [0, p[1], p[0]], [1, 0, 0], 2.6, -.2); else if (mode === 'y') r = cast(f, [p[0], 0, p[1]], [0, 1, 0], 2.6, -.2);
  else if (mode === 'zf') r = cast(f, [p[0], p[1], 0], [0, 0, 1], 3, -.2); else if (mode === 'zr') r = cast(f, [p[0], p[1], 0], [0, 0, -1], 3, -.2);
  else { const C = mode, d = norm(sub(p, C)); r = cast(f, C, d, 2.6, .02); }
  if (!r) throw new Error('curve point misses the surface: ' + mode + ' ' + p); return r; });
export const curve = (f, mode, pts, step) => snap(f, mode, smoothPts(pts, step));
export const line3 = (f, C, a, b, n = 6) => snap(f, C, Array.from({ length: n + 1 }, (_, k) => a.map((v, i) => v + (b[i] - v) * k / n)));
export const join = (...cs) => { const o = []; for (const c of cs) for (const p of c) { const q = o[o.length - 1]; if (!q || Math.hypot(...sub(p, q)) > 1e-4) o.push(p); } if (Math.hypot(...sub(o[0], o[o.length - 1])) < 1e-4) o.pop(); return o; };
export const rev = c => [...c].reverse();
const area2 = l => { let a = 0; for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
const inside = (loops, x, y) => { let c = false; for (const l of loops) for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > y) !== (l[j][1] > y) && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
// inward offset of loops in 3D, tangent to the surface
export function inset(f, loops, g) {
  const L = Array.isArray(loops[0][0]) ? loops : [loops]; const out = L.map(l => { const n = l.length; return l.map((p, i) => {
    const a = l[(i - 1 + n) % n], b = l[(i + 1) % n], N = grad(f, ...p), t1 = norm(sub(p, a)), t2 = norm(sub(b, p)); const o1 = cross(N, t1), o2 = cross(N, t2); let o = norm([o1[0] + o2[0], o1[1] + o2[1], o1[2] + o2[2]]); const c = Math.max(.35, dot(o, norm(o1))); return { p, o, g: g / c }; }); });
  return (sgn, snapF) => out.map(l => l.map(({ p, o, g }) => { let q = [p[0] + o[0] * g * sgn, p[1] + o[1] * g * sgn, p[2] + o[2] * g * sgn]; for (let k = 0; k < 3; k++) { const v = snapF(...q), N = grad(snapF, ...q); q = q.map((c, i) => c - N[i] * v); } return q; }));
}
export const Q = { check: true, sMax: .034, sMin: .0085, ang: 4.5, step: .016 };
/* Build one trimmed panel.
   loops: 3D points on f: [outer, ...holes]; open: predicate for boundary edges with no gap/flange (seam shared with a neighbour patch) */
export function panel(name, mat, { f, map, loops, gap = .0022, flange = .022, roll = .0028, col, sMax = Q.sMax, sMin = Q.sMin, ang = Q.ang, open = null, w = 0, k = 0, seamR = .16, feats = [] }) {
  if (!Array.isArray(loops[0][0])) loops = [loops];
  const m = new Mesh(name, mat); m.col = col;
  let L2 = loops.map(l => l.map(map.to)); const A = area2(L2[0]);
  // which 2D winding faces outward?
  const c0 = loops[0][0], n0 = grad(f, ...c0), e = 1e-3, tp = map.to(c0), uP = map.lift(f, tp[0] + e, tp[1]), vP = map.lift(f, tp[0], tp[1] + e); let hand = 1; if (uP && vP) hand = Math.sign(dot(cross(sub(uP, c0), sub(vP, c0)), n0)) || 1; else { const uM = map.lift(f, tp[0] - e, tp[1]), vM = map.lift(f, tp[0], tp[1] - e); const du = uP ? sub(uP, c0) : sub(c0, uM), dv = vP ? sub(vP, c0) : sub(c0, vM); hand = Math.sign(dot(cross(du, dv), n0)) || 1; }
  // outward oriented loops: outer counter-clockwise seen from outside, holes clockwise
  loops = loops.map((l, i) => { const ccw = area2(L2[i]) * hand > 0; return ccw === (i === 0) ? l : [...l].reverse(); });
  const isOpen = loops.map(l => l.map((p, i) => !!(open && open(p, l[(i + 1) % l.length]))));
  // shrink by gap, except along open edges
  const shr = loops.map((l, li) => { const n = l.length; return l.map((p, i) => {
    const oPrev = isOpen[li][(i - 1 + n) % n], oNext = isOpen[li][i]; if (!gap || (oPrev && oNext)) return p;
    const a = l[(i - 1 + n) % n], b = l[(i + 1) % n], N = grad(f, ...p), i1 = norm(cross(N, norm(sub(p, a)))), i2 = norm(cross(N, norm(sub(b, p))));
    let q; if (oPrev || oNext) { const io = oPrev ? i2 : i1, along = oPrev ? norm(sub(a, p)) : norm(sub(b, p)); const s = dot(along, io); q = p.map((v, k) => v + along[k] * gap / Math.max(.4, s)); }
    else { const o = norm([i1[0] + i2[0], i1[1] + i2[1], i1[2] + i2[2]]), c = Math.max(.4, dot(o, i1)); q = p.map((v, k) => v + o[k] * gap / c); }
    for (let k = 0; k < 2; k++) { const v = f(...q), G = grad(f, ...q); q = q.map((c, j) => c - G[j] * v); } return q; }); });
  L2 = shr.map(l => l.map(map.to));
  // cut away folds the inward offset creates at tight corners
  shr.forEach((l, li) => { const P2 = L2[li], O = isOpen[li]; for (let pass = 0; pass < 60; pass++) { const n = P2.length; let hit = null;
    for (let i = 0; i < n && !hit; i++) for (let g = 2; g < Math.min(n - 1, 60); g++) { const j = (i + g) % n, A = P2[i], B2 = P2[(i + 1) % n], C = P2[j], D = P2[(j + 1) % n]; if ((j + 1) % n === i) continue;
      const den = (B2[0] - A[0]) * (D[1] - C[1]) - (B2[1] - A[1]) * (D[0] - C[0]); if (Math.abs(den) < 1e-16) continue; const t = ((C[0] - A[0]) * (D[1] - C[1]) - (C[1] - A[1]) * (D[0] - C[0])) / den, u = ((C[0] - A[0]) * (B2[1] - A[1]) - (C[1] - A[1]) * (B2[0] - A[0])) / den; if (t > 0 && t < 1 && u > 0 && u < 1) { hit = [i, g, t]; break; } }
    if (!hit) break; const [i, g, t] = hit, a = l[i], b = l[(i + 1) % n]; let q = a.map((v, k) => v + (b[k] - v) * t); const v = f(...q), G = grad(f, ...q); q = q.map((c, k) => c - G[k] * v);
    const keep = [], k2 = [], ko = []; const drop = new Set(); for (let k = 1; k <= g; k++) drop.add((i + k) % n);
    for (let k = 0; k < n; k++) { if (!drop.has(k)) { keep.push(l[k]); k2.push(P2[k]); ko.push(O[k]); } if (k === i) { keep.push(q); k2.push(map.to(q)); ko.push(false); } }
    l.length = 0; l.push(...keep); P2.length = 0; P2.push(...k2); O.length = 0; O.push(...ko); } });
  // boundary verts
  const pts = [], P3 = [], edges = [], B = []; shr.forEach((l, li) => { const s = pts.length; l.forEach((p, i) => { pts.push(L2[li][i]); P3.push(p); edges.push([s + i, s + (i + 1) % l.length]); B.push([li, i]); }); });
  const nb = pts.length;
  if (Q.check) { const X2 = []; edges.forEach(([a, b], i) => { for (let j = i + 1; j < edges.length; j++) { const [c, d] = edges[j]; if (a === c || a === d || b === c || b === d) continue; const A = pts[a], B2 = pts[b], C = pts[c], D = pts[d], o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); if (o(A, B2, C) * o(A, B2, D) < 0 && o(C, D, A) * o(C, D, B2) < 0) X2.push([P3[a], P3[c]]); } });
    if (X2.length) console.log('  !! ' + name + ' outline crosses itself x' + X2.length, X2.slice(0, 4).map(x => x.map(p => p.map(v => v.toFixed(3)).join(',')).join(' ~ ')).join(' | ')); }
  // adaptive interior sampling
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of L2[0]) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  const memo = new Map(), S = (x, y) => { const key = Math.round(x * 1e6) + '_' + Math.round(y * 1e6); let r = memo.get(key); if (r === undefined) { const p = map.lift(f, x, y); r = p ? { p, n: grad(f, ...p) } : null; memo.set(key, r); } return r; };
  const cosA = Math.cos(ang * Math.PI / 180), leaf = new Map();
  const segs = []; L2.forEach(l => l.forEach((p, i) => segs.push([p, l[(i + 1) % l.length]])));
  const rec = (x, y, s, dep) => {
    const cx = x + s / 2, cy = y + s / 2; if (!inside(L2, cx, cy)) { let near = false; for (const [a, b] of segs) if (segD([cx, cy], a, b) < s * .75) { near = true; break; } if (!near) return; }
    const c = [S(x, y), S(x + s, y), S(x + s, y + s), S(x, y + s)]; let split = dep < 2;
    if (!split && dep < 9) for (let i = 0; i < 4 && !split; i++) for (const j of [(i + 1) % 4, (i + 2) % 4]) { if (!c[i] || !c[j]) continue; const d = Math.hypot(...sub(c[i].p, c[j].p)) / (j === (i + 1) % 4 ? 1 : 1.414); if (d > sMax || (d > sMin * 2 && dot(c[i].n, c[j].n) < cosA)) { split = true; break; } }
    if (split) { const h = s / 2; rec(x, y, h, dep + 1); rec(x + h, y, h, dep + 1); rec(x, y + h, h, dep + 1); rec(x + h, y + h, h, dep + 1); return; }
    for (const [a, b] of [[x, y], [x + s, y], [x + s, y + s], [x, y + s], [cx, cy]]) { const key = Math.round(a * 1e6) + '_' + Math.round(b * 1e6); const o = leaf.get(key); if (!o || o[2] > s) leaf.set(key, [a, b, s]); }
  };
  const R = Math.max(x1 - x0, y1 - y0) * 1.001; rec(x0 - R * .003, y0 - R * .003, R * 1.006, 0);
  for (const [a, b, s] of leaf.values()) { if (!inside(L2, a, b)) continue; let d = 1e9; for (const [p, q] of segs) { d = Math.min(d, segD([a, b], p, q)); if (d < s * .3) break; } if (d < s * .3) continue; const r = S(a, b); if (!r) continue; pts.push([a, b]); P3.push(r.p); }
  if (feats.length) { // rows of points that follow a crease so its highlight stays straight
    const keepI = pts.length, F2 = [], links = []; for (const row of feats) { let last = -1; for (const p of row) { const a = map.to(p); let ok = inside(L2, a[0], a[1]); if (ok) { let d = 1e9; for (const [q, r] of segs) d = Math.min(d, segD(a, q, r)); ok = d > .004; } if (!ok) { last = -1; continue; } F2.push([a, p]); if (last >= 0) links.push([last, F2.length - 1]); last = F2.length - 1; } }
    const cell = .02, H = new Map(), kf = p => Math.floor(p[0] / cell) + ',' + Math.floor(p[1] / cell) + ',' + Math.floor(p[2] / cell); for (const [, p] of F2) (H.get(kf(p)) || H.set(kf(p), []).get(kf(p))).push(p);
    const near = p => { const [a, b, c] = p.map(v => Math.floor(v / cell)); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const l = H.get((a + i) + ',' + (b + j) + ',' + (c + k)); if (l) for (const q of l) if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < .0125) return true; } return false; };
    let w2 = nb; for (let i = nb; i < keepI; i++) if (!near(P3[i])) { pts[w2] = pts[i]; P3[w2] = P3[i]; w2++; } pts.length = P3.length = w2; const b0 = pts.length; for (const [a, p] of F2) { pts.push(a); P3.push(p); } const o3 = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    for (const [i, j] of links) { const A = F2[i][0], Z = F2[j][0]; let hit = false; for (const [c, d] of segs) if (o3(A, Z, c) * o3(A, Z, d) <= 0 && o3(c, d, A) * o3(c, d, Z) <= 0) { hit = true; break; } if (!hit) edges.push([b0 + i, b0 + j]); } }
  const tri = cdt2d(pts, edges, { exterior: false });
  // seam distance (3D) to closed (non-open) boundary
  const bnd = []; shr.forEach((l, li) => l.forEach((p, i) => { if (!isOpen[li][i]) bnd.push(p); }));
  const sd = p => { let d = 1e9; for (const q of bnd) { const e = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (e < d) d = e; } return Math.min(1, Math.sqrt(d) / seamR); };
  P3.forEach((p, i) => { const N = grad(f, ...p, .0055); m.v(...p, ...N, p[0], p[2], 1, sd(p), w, k, col); });
  for (const [a, b, c] of tri) { const g = cross(sub(P3[b], P3[a]), sub(P3[c], P3[a])), N = [m.n[a * 3] + m.n[b * 3] + m.n[c * 3], m.n[a * 3 + 1] + m.n[b * 3 + 1] + m.n[c * 3 + 1], m.n[a * 3 + 2] + m.n[b * 3 + 2] + m.n[c * 3 + 2]]; dot(g, N) > 0 ? m.t(a, b, c) : m.t(a, c, b); }
  // rolled edge + flange
  if (flange > 0) { let base = 0; shr.forEach((l, li) => { const n = l.length, r0 = [], r1 = [], r2 = [];
    for (let i = 0; i < n; i++) { const p = l[i], a = l[(i - 1 + n) % n], b = l[(i + 1) % n], N = grad(f, ...p), t = norm(sub(b, a)), o = norm(cross(t, N)); const NS = grad(f, ...p, .0055);
      const h = norm([N[0] + o[0], N[1] + o[1], N[2] + o[2]]); const q = p.map((v, k) => v - N[k] * roll + o[k] * roll * .5), z = p.map((v, k) => v - N[k] * flange + o[k] * roll * .5);
      r0.push(m.v(...p, ...NS, p[0], p[2], 1, 0, w, k, col)); r1.push(m.v(...q, ...h.map((v, k) => v * .5 + o[k]), p[0], p[2], .75, 0, w, k, col)); r2.push(m.v(...z, ...o, p[0], p[2], .12, 0, w, k, col)); }
    for (let i = 0; i < n; i++) { if (isOpen[li][i]) continue; const j = (i + 1) % n; m.q(r0[i], r1[i], r1[j], r0[j]); m.q(r1[i], r2[i], r2[j], r1[j]); } base += n; }); }
  return m;
}
