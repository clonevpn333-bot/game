// Lanes for traffic, a small graph for pursuit, and the places the game uses. Plain data, no rendering.
import * as L from './layout.js';
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// closed lane: points every ~2 m, heading, and a speed the bend allows
function lane(poly, vmax) { const q = L.roundPoly(poly, .5), P = []; q.push(q[0]); let left = 0; for (let i = 0; i + 1 < q.length; i++) { const [ax, az] = q[i], [bx, bz] = q[i + 1], l = Math.hypot(bx - ax, bz - az); let t = left; for (; t < l; t += 2) P.push([ax + (bx - ax) * t / l, az + (bz - az) * t / l]); left = t - l; } const n = P.length, V = new Float32Array(n); for (let i = 0; i < n; i++) { const a = P[(i + n - 2) % n], b = P[i], c = P[(i + 2) % n], d = Math.abs(wrap(Math.atan2(c[0] - b[0], c[1] - b[1]) - Math.atan2(b[0] - a[0], b[1] - a[1]))); V[i] = Math.min(vmax, Math.sqrt(3.4 * 4 / Math.max(.02, d))); } for (let r = 0; r < 2; r++) for (let i = n - 1; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[(i + 1) % n] ** 2 + 2 * 2.6 * 2)); return { P, V, n }; }
export const OUT = lane([[-64.4, 40.6, 5], [62.4, 40.6, 23], [62.4, -40.6, 5], [-64.4, -40.6, 9]], 11.5), IN = lane([[57.4, 35.2, 13], [-59, 35.2, 6], [-59, -36.2, 8], [58.0, -36.9, 5]], 11);
// pursuit graph: the ring, the lane under the motel, the lot, the beach
const N = [], E = []; const add = (x, z) => { N.push([x, z]); E.push([]); return N.length - 1; }, link = (a, b) => { const d = Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]); E[a].push([b, d]); E[b].push([a, d]); };
{ const r = lane([[-62, 38, 6], [60, 38, 18], [60, -38.4, 6], [-62, -38.4, 8]], 20); let p = -1, f = 0; for (let i = 0; i < r.n; i += 3) { const k = add(...r.P[i]); if (p >= 0) link(p, k); else f = k; p = k; } link(p, f); }
export const near = (x, z) => { let b = 0, d = 1e9; for (let i = 0; i < N.length; i++) { const e = (N[i][0] - x) ** 2 + (N[i][1] - z) ** 2; if (e < d) { d = e; b = i; } } return b; };
const chain = pts => { let p = near(...pts[0]); for (const q of pts) { const k = add(...q); link(p, k); p = k; } return p; };
{ const ids = []; let p = near(30, 38); for (let z = 32; z >= -33; z -= 6) { const k = add(30, z); link(p, k); p = k; ids.push(k); } const e = add(30, -36); link(p, e); let b = 0, d = 1e9; for (let i = 0; i < 90 && i < N.length; i++) { const q = Math.hypot(N[i][0] - 30, N[i][1] + 38.4); if (q < d) { d = q; b = i; } } link(e, b); }
chain([[13, -34], [13, -27], [18, -20]]); chain([[-67, -42], [-71, -43]]); chain([[-23, 33.5], [-22.7, 27]]);
export const NODES = N;
// distance from every node to one node: every unit reads the same field
export function field(x, z, out) { const s = near(x, z), D = out || new Float32Array(N.length); D.fill(1e9); D[s] = 0; const open = [s]; while (open.length) { let m = 0; for (let i = 1; i < open.length; i++) if (D[open[i]] < D[open[m]]) m = i; const a = open.splice(m, 1)[0]; for (const [b, d] of E[a]) if (D[a] + d < D[b] - 1e-4) { D[b] = D[a] + d; if (!open.includes(b)) open.push(b); } } return D; }
export const next = (i, D) => { let b = i, d = D[i]; for (const [k] of E[i]) if (D[k] < d) { d = D[k]; b = k; } return b; };
export const nbr = i => E[i];
// kerbside places: x, z, heading, what usually stands there
export const PARK = [[-36, 43.0, Math.PI / 2, 'mule'], [36, 42.6, Math.PI / 2, 'vela'], [-40, 33.05, -Math.PI / 2, 'regent'], [-4, -43.0, -Math.PI / 2, 'tern'], [-67.0, -13, 0, 'vela'], [-67.0, 17, 0, 'regent'], [44, -34.0, Math.PI / 2, 'mule']];
export const KEEP = [[-7.5, 33.05, -Math.PI / 2], [-14.2, 33.05, -Math.PI / 2], [47.5, 33.3, -Math.PI / 2]], HOME = [2.2, 33.05, -Math.PI / 2], DOOR = [6.6, 30.9, 0], PRIZE = [16.6, -21, -1.9], GUARD = [12.6, -31.2, Math.PI / 2];
export const inBay = (x, z) => x > -26.4 && x < -18.8 && z > 21.3 && z < 28.6, inBeach = (x, z) => x < -66.8 && x > -76 && z < -36.5 && z > -50.5;
// roadblock spots: centre, across-road axis, where the strip goes on either side
export const BLOCKS = [[-14, 38, 0], [44, 38.2, 0], [60, -12, 1], [18, -38.4, 0], [-26, -38.4, 0], [-62, -2, 1]];
export const BOARD = { x: -33, z: -45.35, w: 9.2, h: 8.3, leg: [-28.9, -44.35] };
