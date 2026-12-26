// Static world vs car, resolved as impulses with lever arm. Convex shapes in plan, with a height range.
import * as L from './layout.js';
const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const obox = (x, z, hx, hz, a) => { const c = Math.cos(a), s = Math.sin(a); return [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]); };
export function staticShapes(joined) { // joined: the streets run on into the city, so the closed-road barriers are gone
  const o = [], add = (poly, mat = 'wall', extra = {}) => { let x = 0, z = 0; for (const p of poly) { x += p[0] / poly.length; z += p[1] / poly.length; } const r = Math.max(...poly.map(p => Math.hypot(p[0] - x, p[1] - z))); o.push({ poly, x, z, r, mat, ...extra }); };
  for (const [a, b, c, d] of L.WALLS) { const w = c - a, h = d - b; if (Math.max(w, h) > 26) { const n = Math.ceil(Math.max(w, h) / 18); for (let i = 0; i < n; i++) w > h ? add(box(a + w * i / n, b, a + w * (i + 1) / n, d)) : add(box(a, b + h * i / n, c, b + h * (i + 1) / n)); } else add(box(a, b, c, d)); }
  const G = L.GARAGE; add([[G.x0 + G.cham, G.z1], [G.x0, G.z1 - G.cham], [G.x0, G.z0], [G.x1, G.z0], [G.x1, G.z1 - 7.5], [-19, G.z1 - 7.5]], 'wall'); add(box(G.x1 - 1.4, G.z1 - 8, G.x1, G.z1)); add([[G.x0 + G.cham, G.z1], [G.x0 + G.cham, G.z1 - 1.2], [-26.2, G.z1 - 1.2], [-26.2, G.z1]]); add([[-26.2, G.z1], [-26.2, G.z1 - 9], [-27, G.z1 - 9], [-27, G.z1]]);
  for (const [x, z, r] of L.POLES) add(Array.from({ length: 8 }, (_, i) => [x + Math.cos(i / 8 * 6.2832) * r, z + Math.sin(i / 8 * 6.2832) * r]), 'pole');
  if (!joined) for (const [x, z, h, a] of L.JERSEY) add(obox(x, z, h, .30, a), 'concrete');
  add(obox(66.4, 41.2, .5, 7.5, .62), 'concrete'); add(obox(59.5, 46.9, 7.5, .5, -.18), 'concrete');
  add(box(-80, -58, -68, -57.0), 'concrete'); add(box(-76, -28.5, -72.6, -27), 'concrete');
  return o;
}
// Separating axis with contact clipping. Returns {nx, nz (from B toward A), depth, pts}
export function polyHit(A, B) {
  let best = 1e9, bn = null, ref = 0, bi = 0; for (let k = 0; k < 2; k++) { const P = k ? B : A, Q = k ? A : B; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; let nx = b[1] - a[1], nz = a[0] - b[0]; const l = Math.hypot(nx, nz); if (l < 1e-6) continue; nx /= l; nz /= l; let far = 1e9; let own = 0; for (const p of P) own += (p[0] - a[0]) * nx + (p[1] - a[1]) * nz; if (own > 0) { nx = -nx; nz = -nz; } for (const q of Q) far = Math.min(far, (q[0] - a[0]) * nx + (q[1] - a[1]) * nz); if (far > 0) return null; if (-far < best - (k ? .002 : 0)) { best = -far; bn = [nx, nz]; ref = k; bi = i; } } }
  let nx = bn[0], nz = bn[1]; if (ref === 0) { nx = -nx; nz = -nz; } // now points from B to A
  const P = ref ? B : A, Q = ref ? A : B, a = P[bi], b = P[(bi + 1) % P.length], ox = ref ? nx : -nx, oz = ref ? nz : -nz; // outward normal of the reference face
  let bd = 1e9, ei = 0; for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length]; const d = ((p[0] + q[0]) / 2 - a[0]) * ox + ((p[1] + q[1]) / 2 - a[1]) * oz; const en = Math.abs((q[0] - p[0]) * ox + (q[1] - p[1]) * oz) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1); if (d + en * .15 < bd) { bd = d + en * .15; ei = i; } }
  let s = [Q[ei], Q[(ei + 1) % Q.length]].map(p => [...p]); let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz); tx /= tl; tz /= tl;
  for (const [sx, sz, d] of [[tx, tz, -(a[0] * tx + a[1] * tz)], [-tx, -tz, b[0] * tx + b[1] * tz]]) { const d0 = s[0][0] * sx + s[0][1] * sz + d, d1 = s[1][0] * sx + s[1][1] * sz + d; if (d0 < 0 && d1 < 0) break; if (d0 * d1 < 0) { const t = d0 / (d0 - d1), m = [s[0][0] + (s[1][0] - s[0][0]) * t, s[0][1] + (s[1][1] - s[0][1]) * t]; if (d0 < 0) s[0] = m; else s[1] = m; } }
  const pts = []; for (const p of s) { const d = (p[0] - a[0]) * ox + (p[1] - a[1]) * oz; if (d < .02) pts.push([p[0], p[1], -d]); } if (!pts.length) pts.push([s[0][0], s[0][1], best]);
  return { nx, nz, depth: best, pts };
}
export function footprint(car, grow = 0) { return car.foot.map(([x, z]) => { const p = car.world(x + Math.sign(x) * grow, .45, z + Math.sign(z) * grow); return [p[0], p[2]]; }); }
// Push the car out of a fixed shape. Returns the hit with closing speed and impulse.
export function solveStatic(car, foot, sh, dt, e = .16, mu = .34) {
  const dx = car.p[0] - sh.x, dz = car.p[2] - sh.z, R = sh.r + car.s.reach; if (dx * dx + dz * dz > R * R) return null; const h = polyHit(foot, sh.poly); if (!h) return null;
  const n = h.pts.length; let J = 0, vn0 = 0, vt0 = 0, cx = 0, cz = 0; const m = car.s.m, y = car.p[1] - .10;
  for (const [x, z] of h.pts) { cx += x / n; cz += z / n; }
  for (let it = 0; it < 3; it++) for (const [x, z] of h.pts) { const v = car.velAt(x, y, z), vn = v[0] * h.nx + v[2] * h.nz, tx = -h.nz, tz = h.nx, vt = v[0] * tx + v[2] * tz; if (it === 0) { vn0 = Math.min(vn0, vn); vt0 = Math.abs(vt) > Math.abs(vt0) ? vt : vt0; } if (vn >= 0) continue; const rx = x - car.p[0], rz = z - car.p[2], ryn = rx * h.nz - rz * h.nx, ryt = rx * tz - rz * tx, Iy = car.s.I[1]; const kn = 1 / m + ryn * ryn / Iy, kt = 1 / m + ryt * ryt / Iy; const rest = it === 0 && vn < -1.2 ? e * Math.min(1, 6 / -vn) : 0; let jn = -(1 + rest) * vn / kn * (n > 1 ? .62 : 1), jt = Math.max(-mu * jn, Math.min(mu * jn, -vt / kt)); car.impulse(h.nx * jn + tx * jt, jn * .04, h.nz * jn + tz * jt, x, y, z); J += jn; }
  const push = Math.min(h.depth, sh.y1 === undefined ? .25 : .7) * .8; car.p[0] += h.nx * push; car.p[2] += h.nz * push; for (const p of foot) { p[0] += h.nx * push; p[1] += h.nz * push; }
  return { x: cx, z: cz, y: .45, nx: h.nx, nz: h.nz, vn: -vn0, vt: vt0, J, mat: sh.mat, shape: sh };
}

// Two cars, plan polygons, impulses shared by mass. Returns the hit seen from A.
export function solveCars(a, fa, b, fb, e = .18, mu = .30) {
  const dx = a.p[0] - b.p[0], dz = a.p[2] - b.p[2], R = a.s.reach + b.s.reach; if (dx * dx + dz * dz > R * R || Math.abs(a.p[1] - b.p[1]) > 1.6) return null; const h = polyHit(fa, fb); if (!h) return null;
  const n = h.pts.length, ya = a.p[1] - .06, yb = b.p[1] - .06, ma = 1 / a.s.m, mb = 1 / b.s.m, tx = -h.nz, tz = h.nx; let J = 0, vn0 = 0, vt0 = 0, cx = 0, cz = 0; for (const [x, z] of h.pts) { cx += x / n; cz += z / n; }
  for (let it = 0; it < 3; it++) for (const [x, z] of h.pts) { const va = a.velAt(x, ya, z), vb = b.velAt(x, yb, z), rx = va[0] - vb[0], rz = va[2] - vb[2], vn = rx * h.nx + rz * h.nz, vt = rx * tx + rz * tz; if (it === 0) { vn0 = Math.min(vn0, vn); if (Math.abs(vt) > Math.abs(vt0)) vt0 = vt; } if (vn >= 0) continue; const k = (nx, nz) => { const p = (x - a.p[0]) * nz - (z - a.p[2]) * nx, q = (x - b.p[0]) * nz - (z - b.p[2]) * nx; return ma + mb + p * p / a.s.I[1] + q * q / b.s.I[1]; }; const jn = -(1 + (it === 0 && vn < -1.2 ? e * Math.min(1, 6 / -vn) : 0)) * vn / k(h.nx, h.nz) * (n > 1 ? .62 : 1), jt = Math.max(-mu * jn, Math.min(mu * jn, -vt / k(tx, tz))), X = h.nx * jn + tx * jt, Z = h.nz * jn + tz * jt; a.impulse(X, 0, Z, x, ya, z); b.impulse(-X, 0, -Z, x, yb, z); J += jn; }
  const push = Math.min(h.depth, .3) * .8, wa = ma / (ma + mb), wb = 1 - wa; a.p[0] += h.nx * push * wa; a.p[2] += h.nz * push * wa; b.p[0] -= h.nx * push * wb; b.p[2] -= h.nz * push * wb; for (const p of fa) { p[0] += h.nx * push * wa; p[1] += h.nz * push * wa; } for (const p of fb) { p[0] -= h.nx * push * wb; p[1] -= h.nz * push * wb; }
  return { x: cx, z: cz, y: .5, nx: h.nx, nz: h.nz, vn: -vn0, vt: vt0, J };
}
// is anything solid between two points in plan? (height ignored: walls are tall, kerbs are not shapes)
export function blocked(shapes, ax, az, bx, bz, skip) { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, y = shapes.y, hit = s => { if (s === skip || s.low || s.fence || s.mat === 'pole' && s.r < .4 || s.mat === 'concrete' || s.y1 !== undefined && (s.y1 < y || s.y0 > y)) return false; const t = Math.max(0, Math.min(1, ((s.x - ax) * dx + (s.z - az) * dz) / L2)), ex = ax + dx * t - s.x, ez = az + dz * t - s.z; if (ex * ex + ez * ez > s.r * s.r) return false; const P = s.poly; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], ux = q[0] - p[0], uz = q[1] - p[1], k = dx * uz - dz * ux; if (Math.abs(k) < 1e-9) continue; const u = ((p[0] - ax) * uz - (p[1] - az) * ux) / k, w = ((p[0] - ax) * dz - (p[1] - az) * dx) / k; if (u > 0 && u < 1 && w >= 0 && w <= 1) return true; } return false; };
  if (!shapes.world) { for (const s of shapes) if (hit(s)) return true; return false; } let r = false; shapes.world.along(ax, az, bx, bz, s => { if (hit(s)) { r = true; return false; } }); if (!r) for (let i = shapes.fixed; i < shapes.length; i++) if (hit(shapes[i])) return true; return r; }
