import { G, rr, v3 } from './core.js'; import { ROADS } from './town.js'; import { curve, H } from './terrain.js';
/* Every street on the map as one graph. Traffic, police, the route line on the map and where people walk all read from here. */
export const NODE = [], EDGE = [];
const HALF = { d: 6 };
export function initRoads() {
  if (NODE.length) return; const S = [...ROADS.map(r => [...r]), ['x', 37, -68, 70], ['x', -37, -68, 70], ['z', -68, -37, 37]], X = S.filter(s => s[0] === 'x'), Z = S.filter(s => s[0] === 'z'), key = new Map();
  const nd = (x, z) => { const k = x + ',' + z; if (!key.has(k)) { key.set(k, NODE.length); NODE.push({ i: NODE.length, x, z, y: H(x, z), nb: [] }); } return key.get(k); };
  for (const s of S) { const o = s[0] === 'x' ? Z : X, cut = new Set([s[2], s[3]]); for (const t of o) if (t[1] >= s[2] && t[1] <= s[3] && s[1] >= t[2] && s[1] <= t[3]) cut.add(t[1]); const c = [...cut].sort((a, b) => a - b); for (let i = 1; i < c.length; i++) { const a = s[0] === 'x' ? nd(c[i - 1], s[1]) : nd(s[1], c[i - 1]), b = s[0] === 'x' ? nd(c[i], s[1]) : nd(s[1], c[i]); if (!NODE[a].nb.includes(b)) { NODE[a].nb.push(b); NODE[b].nb.push(a); EDGE.push([a, b]); } } }
  for (const c of curve) { const n = c.p.length - 1, st = Math.max(1, Math.round(n / Math.round(n / 4.2))); let a = nd(...c.p[0]); for (let i = st; ; i += st) { if (n - i < st * .6) i = n; const b = nd(...c.p[i]); NODE[a].nb.push(b); NODE[b].nb.push(a); const e = [a, b]; e.lane = 1; EDGE.push(e); a = b; if (i === n) break; } }
}
export const at = i => v3(NODE[i].x, NODE[i].y, NODE[i].z), len = (a, b) => Math.hypot(NODE[a].x - NODE[b].x, NODE[a].z - NODE[b].z);
export const nearNode = p => { let b = 0, d = 1e9; for (const n of NODE) { const l = (n.x - p.x) ** 2 + (n.z - p.z) ** 2; if (l < d) { d = l; b = n.i; } } return b; };
/* the closest point on any street, and which street */
export function nearEdge(p) { let best = null, bd = 1e9; for (const e of EDGE) { const a = NODE[e[0]], b = NODE[e[1]], dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz, u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / L)), x = a.x + dx * u, z = a.z + dz * u, d = (x - p.x) ** 2 + (z - p.z) ** 2; if (d < bd) { bd = d; best = { e, u, x, z }; } } best.d = Math.sqrt(bd); return best; }
export function route(a, b) { const n = NODE.length, D = new Float32Array(n).fill(1e9), F = new Int16Array(n).fill(-1), V = new Uint8Array(n); D[a] = 0; for (; ;) { let c = -1, m = 1e9; for (let i = 0; i < n; i++) if (!V[i] && D[i] < m) { m = D[i]; c = i; } if (c < 0) break; if (c === b) break; V[c] = 1; for (const q of NODE[c].nb) { const l = m + len(c, q); if (l < D[q]) { D[q] = l; F[q] = c; } } } const o = [b]; while (F[o[0]] >= 0) o.unshift(F[o[0]]); return o[0] === a ? o : [a]; }
/* pavement points people stroll between */
export function initWalks() { G.walk = []; for (const e of EDGE) { if (e.lane) continue; const [a, b] = e; const A = NODE[a], B = NODE[b], L = len(a, b), dx = (B.x - A.x) / L, dz = (B.z - A.z) / L; for (let u = 11; u < L - 10; u += 7) for (const s of [-7.9, 7.9]) { const x = A.x + dx * u - dz * s, z = A.z + dz * u + dx * s; if (G.nav.free(...G.nav.cell(x, z))) G.walk.push([x, z]); } } }
export const walkNear = (p, r0, r1, f) => { const o = G.walk.filter(q => { const d = Math.hypot(q[0] - p.x, q[1] - p.z); return d > r0 && d < r1 && (!f || f(q)); }); return o[Math.floor(Math.random() * o.length)]; };
export const edgeNear = (p, r0, r1) => { const o = EDGE.filter(([a, b]) => { const m = v3((NODE[a].x + NODE[b].x) / 2, 0, (NODE[a].z + NODE[b].z) / 2), d = Math.hypot(m.x - p.x, m.z - p.z); return d > r0 && d < r1; }); const e = o[Math.floor(Math.random() * o.length)]; return e && (Math.random() < .5 ? [...e] : [e[1], e[0]]); };
