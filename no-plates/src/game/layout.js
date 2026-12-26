// NO PLATES, block one. Shared by the bake step, the renderer and the physics. x east, z south, y up. Metres.
export const BOUNDS = { x0: -84, x1: 76, z0: -58, z1: 58 };
export function roundPoly(v, step = .35) { // [x, z, radius]
  const o = [], n = v.length; for (let i = 0; i < n; i++) { const [px, pz] = v[(i + n - 1) % n], [x, z, r = 0] = v[i], [nx, nz] = v[(i + 1) % n]; if (!r) { o.push([x, z]); continue; }
    let ax = px - x, az = pz - z, bx = nx - x, bz = nz - z; const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz); ax /= la; az /= la; bx /= lb; bz /= lb; const ang = Math.acos(Math.max(-1, Math.min(1, ax * bx + az * bz))); const d = Math.min(r / Math.tan(ang / 2), la * .5, lb * .5), R = d * Math.tan(ang / 2);
    const mx = ax + bx, mz = az + bz, ml = Math.hypot(mx, mz), h = R / Math.sin(ang / 2), cx = x + mx / ml * h, cz = z + mz / ml * h; let a0 = Math.atan2(z + az * d - cz, x + ax * d - cx), a1 = Math.atan2(z + bz * d - cz, x + bx * d - cx), da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const k = Math.max(3, Math.ceil(Math.abs(da) * R / step)); for (let j = 0; j <= k; j++) o.push([cx + Math.cos(a0 + da * j / k) * R, cz + Math.sin(a0 + da * j / k) * R]); }
  return o;
}
// ---- curb lines
export const OUTER = roundPoly([[-68, 96], [-68, -28, 8], [-75.5, -37, 7], [-75.5, -50, 6], [-68, -58, 6], [-68, -96], [-56, -96], [-56, -44, 7], [55, -44, 4.5], [55, -96], [65, -96], [65, 44, 26], [-56, 44, 7], [-56, 96]]);
export const WEST = roundPoly([[-56, 23, 5], [-47, 32, 5], [10, 32, 5], [22, 20, 5], [26, 12, 3], [26, -10, .8], [9, -10, .8], [9, -33, 1.6], [-56, -33, 8]]);
export const EAST = roundPoly([[33, 32, 3.2], [34, 21, 3], [34, -33, 3], [55, -33, 3], [55, 32, 13]]);
export const MEDIAN = roundPoly([[-59, 37.3, .5], [-52.5, 37.7, .35], [-52.5, 38.3, .35], [-59, 38.7, .5]], .15);
export const ISLANDS = [WEST, EAST, MEDIAN];
const segs = poly => { const o = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; o.push([a[0], a[1], b[0] - a[0], b[1] - a[1]]); } return o; };
const mk = poly => { const S = segs(poly); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { S, x0, x1, z0, z1 }; };
const PO = mk(OUTER), PI = ISLANDS.map(mk);
export function polySD(P, x, z, cap = 1e9) { // signed distance, negative inside
  let d = cap * cap, c = false; for (const [ax, az, dx, dz] of P.S) { const px = x - ax, pz = z - az; let t = (px * dx + pz * dz) / (dx * dx + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - dx * t, ez = pz - dz * t, q = ex * ex + ez * ez; if (q < d) d = q; if ((az > z) !== (az + dz > z) && x < dx * (z - az) / dz + ax) c = !c; }
  return c ? -Math.sqrt(d) : Math.sqrt(d);
}
// distance to the nearest curb: positive on the road, negative on pavement
export function curbD(x, z) {
  let d = -polySD(PO, x, z); for (const p of PI) { if (d < -.01) break; const bx = Math.max(p.x0 - x, 0, x - p.x1), bz = Math.max(p.z0 - z, 0, z - p.z1); if (bx * bx + bz * bz >= d * d && d > 0) continue; d = Math.min(d, polySD(p, x, z)); } return d;
}
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// ---- low spots that hold water: x, z, rx, rz, depth
export const PUDDLES = [[-27, 42.4, 6.5, 1.3, .022], [-8, 34.4, 5, 1.5, .024], [3, 39.6, 4.2, 1.7, .018], [41, 37, 5.0, 3.0, .024], [47, 41.5, 4, 1.4, .02], [56.2, 14, 1.1, 6, .022], [61.5, -10, 1.8, 5, .020], [62, -40, 3.2, 2.8, .028], [30, -20, 2.2, 5, .024], [17, -22, 4.5, 3, .024], [28, 24.5, 2.2, 1.6, .016], [-20, -41.8, 7, 1.5, .022], [14, -35.2, 5, 1.3, .02], [-46, -38, 5, 2.2, .02], [-69.5, -43, 4.2, 5.2, .034], [-60, -12, 2.4, 6.5, .022], [-66.2, 12, 1.2, 8, .022], [-61, 30, 3.2, 3.4, .024]];
// curb cuts: x, z, half length, axis (0 = curb runs along x)
export const CUTS = [[-23, 32, 3.6, 0], [-39.5, 27.5, 3.8, 2], [-31, 32, 2.6, 0], [-3, 32, 2.2, 0], [-3, -33, 3.2, 0], [43, 32, 2.4, 0], [55, -4, 2.6, 1], [-56, -10, 2.4, 1], [30, 44, 3, 0], [-30, 44, 2.6, 0], [65, -18, 3.4, 1], [20, -44, 3.2, 0], [-56, 10, 1.6, 1], [-68, 6, 1.6, 1]];
export const CURB = .105;
export function curbTop(x, z) { let k = 1; for (const [cx, cz, h, ax] of CUTS) { let u, v; if (ax === 0) { u = Math.abs(x - cx); v = Math.abs(z - cz); } else if (ax === 1) { u = Math.abs(z - cz); v = Math.abs(x - cx); } else { u = Math.abs((x - cx) * .7071 - (z - cz) * .7071 * -1 + 0); u = Math.abs(((x - cx) + (z - cz)) * .7071); v = Math.abs(((x - cx) - (z - cz)) * .7071); } if (v < 3.2) k = Math.min(k, Math.max(ss(h, h + .9, u), ss(1.3, 2.9, v))); } return .018 + (CURB - .018) * k; }
export function roadH(x, z, d) { // d: distance to curb
  let h = .058 * ss(0, 4.6, d) + .006 * Math.sin(x * .31 + z * .17) * Math.sin(z * .23 - x * .11) * ss(.4, 2, d); for (const [px, pz, rx, rz, dp] of PUDDLES) { const a = (x - px) / rx, b = (z - pz) / rz, q = a * a + b * b; if (q < 6) h -= dp * Math.exp(-q * 1.4) * ss(-.1, .5, d); }
  return h;
}
export function heightAt(x, z) { const d = curbD(x, z); if (d >= .0) { if (d < .03) return Math.max(roadH(x, z, d), curbTop(x, z) * (1 - d / .03)); return roadH(x, z, d); } return curbTop(x, z) + Math.min(.05, -d * .012); }
export const puddleAt = (x, z) => { let w = 0; for (const [px, pz, rx, rz] of PUDDLES) { const a = (x - px) / rx, b = (z - pz) / rz, q = a * a + b * b; if (q < 5) w = Math.max(w, Math.exp(-q * 1.5)); } return w; };

// ---- buildings, as solid footprints for collision: [x0, z0, x1, z1]
export const MOTEL = { west: [5, -7, 24.4, 15.5], east: [35.8, -14, 52.2, 22], bridge: [24.4, -6, 35.8, 9.5], deckY: 4.35, top: 7.5, canopy: [12.4, 18.4, 36.6, 46.4], canopyY: 4.7 };
export const GARAGE = { x0: -35, z0: 6, x1: -13, z1: 29, cham: 6.4, h: 5.6 };
export const LAUNDRY = { x0: -15, z0: -29.6, x1: 7, z1: -15, h: 4.7 };
export const SHOP = [-11.5, 7, 3, 28.6];
export const FLATS = [-52.6, -29, -38, 13];
export const FLATS2 = [-36, -29.6, -17, -16];
export const PILLARS = [[14.2, 25.6, .23], [35.4, 29.8, .23], [14.6, 45.3, .23], [35.2, 45.3, .23]];
export const PASSPOSTS = [[25.6, 8.9, .19], [34.6, 8.9, .19], [25.6, -5.4, .19], [34.6, -5.4, .19]];
// outer ring: solid lines the car cannot pass
export const WALLS = [ // box footprints [x0, z0, x1, z1]
  MOTEL.west, MOTEL.east, SHOP, FLATS, FLATS2, [LAUNDRY.x0, LAUNDRY.z0, LAUNDRY.x1, LAUNDRY.z1],
  [-54.6, 47.6, 75, 60], [68.4, -60, 80, 60], [-55, -62, 54, -47.4],
  [-74.0, -27, -73.4, 60], [-80.4, -56, -79.8, -34], [-37, -16, -36, 6], [-38.6, 5, -34.8, 6.4], [-13.2, 6, -11.4, 9], [-17.2, -17, -14.8, -15.6], [2.6, 7, 5.2, 9], [6.4, -16, 9.6, -9.2] ];
export const JERSEY = [ // x, z, half length, yaw (long axis angle from +x)
  ...[-66.2, -63.2, -60.2, -57.4].map(x => [x, 49.6, 1.45, 0]), ...[-66.4, -63.4, -60.4, -57.6].map(x => [x, -62.5, 1.45, .04]), ...[56.4, 59.6, 62.8].map(x => [x, -49.2, 1.5, 0]) ];
// ---- lamps: x, z, arm yaw, kind (0 cool LED cobra, 1 warm sodium), height
export const LAMPS = [
  [-44, 45.6, Math.PI, 1, 8.2], [-12, 45.6, Math.PI, 1, 8.2], [52.5, 47.0, 2.6, 0, 8.2], [67.0, 20, -Math.PI / 2, 1, 8.2], [67.0, -12, -Math.PI / 2, 1, 8.2], [66.9, -44, -1.2, 0, 8.2],
  [40, -45.8, 0, 1, 8.2], [8, -45.8, 0, 1, 8.2], [-24, -45.8, 0, 1, 8.2], [-54, -46.6, -.6, 0, 8.2], [-54.4, -20, -Math.PI / 2, 1, 8.2], [-54.4, 14, -Math.PI / 2, 1, 8.2], [-54.0, 46.8, 2.6, 0, 8.2], [24.6, -31, 1.9, 0, 6.4], [9.7, -17.5, Math.PI / 2, 1, 5.6] ];
export const lampHead = ([x, z, a, , h]) => [x + Math.sin(a) * 2.1, h - .12, z + Math.cos(a) * 2.1];
// ---- breakables
export const BARRIERS = [0, 1, 2, 3, 4].map(i => { const t = (i + .5) / 5; return [20.2 + 9.2 * t, 23.6 + 5.6 * t, Math.atan2(-5.6, 9.2)]; });
export const HYDRANTS = [[51.8, -45.1], [-10.6, 30.9]];
export const FENCES = [ // chain-link sections: x, z, yaw of the run, length
  ...[-13.2, -16.0, -18.8, -21.6, -24.4, -27.2, -30.0].map(z => [26.0, z, Math.PI / 2, 2.8]), ...[22.4, 19.6].map(x => [x, -33.0, 0, 2.8]) ];
export const BINS = [[-46.2, 30.8], [36.4, -31.4], [-19.6, 31.0], [10.4, -31.9], [53.8, 8.2]];
export const CONES = [[24.4, 30.4], [31.4, 30.9], [57.2, -47.0], [60.8, -46.8], [64.0, -47.2], [-65.5, 47.2], [-61.6, 47.0], [-58.0, 47.4]];
export const NEWS = [[-6.8, 30.9], [-5.9, 30.9], [36.9, 31.0]];
export const CRATES = [[11.2, -12.2], [12.3, -12.0], [11.7, -13.2]];
export const PALMS = [[-70.6, 34, 8.6], [-70.4, 20, 9.4], [-70.8, 3, 8.2], [-70.4, -14, 9.8], [-77.6, -36.5, 8.8], [-77.4, -53, 9.4], [-55.6, 38, 5.0], [38.5, 27.8, 7.4], [48.6, 27.0, 8.2], [-51.2, 17.5, 7.6], [-52.0, -29.9, 8.4], [63, 45.6, 8.8], [66.6, 36, 9.2]];
// amber-flashing signals: x, z, arm yaw; timber power poles
export const SIGNALS = [[-54.6, 31.2, -2.5], [54.4, -32.2, .75], [66.3, -45.6, -2.3], [-54.8, -45.2, -.8]];
export const UTIL = [[-34, 45.9], [-2, 45.9], [24, 46.2], [26, -45.9], [-14, -45.9], [-42, -46.0]];
export const POLES = [...SIGNALS.map(s => [s[0], s[1], .12]), ...UTIL.map(u => [u[0], u[1], .16]), [-19.3, 45.1, .06], [-22.7, 45.1, .06], [-12.6, 29.6, .2], [42.4, 31.2, .3], ...LAMPS.map(l => [l[0], l[1], .1]), ...PILLARS, ...PASSPOSTS, ...PALMS.map(p => [p[0], p[1], .17]), [37.6, 31.0, .28], [50.8, -34.4, .07], [-50.8, -31.2, .07], [-45.6, 33.2, .07], [51.6, 25.6, .07]];
export const SPAWN = { x: -49, z: 42.55, yaw: Math.PI / 2 };
// reference lap line for the autopilot and lap timing: x, z, target speed (m/s)
export const LAP = [[-49, 40.7, 14], [-20, 40.5, 19], [8, 40, 20], [36, 39.6, 17], [48, 37, 14], [56, 29, 14], [60, 17, 17], [60.4, -10, 19], [60, -29, 12], [55.5, -37, 8.5], [46, -39, 12], [16, -39, 19], [-14, -38.8, 20], [-40, -38.6, 17], [-56, -38, 11], [-62.2, -30, 10], [-62.6, -12, 17], [-62.4, 14, 17], [-62, 28, 11], [-59.6, 36.8 + 4.4, 8], [-55, 41.4, 10]];
export const GATES = [[41, 32, 41, 44], [55, -6, 65, -6], [0, -44, 0, -33], [-68, 0, -56, 0]]; // lap sectors; the lane may stand in for the first two
export const LANEGATE = [26, 0, 34, 0], START = [-38, 32, -38, 44];

// roof overhead: rain stops, and nothing in the air can see in
export const nearCover = (x, z) => { const [a, b, c, d] = MOTEL.canopy, [e, f, g, h] = MOTEL.bridge, G = GARAGE; return x > a && x < c && z > b && z < d || x > e && x < g && z > f && z < h || x > -26.2 && x < G.x1 && z > G.z1 - 7.5 && z < G.z1; };
// The same ground for the physics, remembered on a half-metre grid as wheels reach it. Next to a kerb the exact shape is used.
const GX = -96, GZ = -96, GN = 352, GM = 384, gh = new Float32Array(GN * GM), gd = new Float32Array(GN * GM).fill(1e6), gw = new Float32Array(GN * GM); const corner = k => { const x = GX + (k % GN) * .5, z = GZ + Math.floor(k / GN) * .5; gd[k] = curbD(x, z); gh[k] = heightAt(x, z); gw[k] = puddleAt(x, z); };
export function fastH(x, z) { const a = (x - GX) * 2, b = (z - GZ) * 2, i = Math.floor(a), j = Math.floor(b); if (!(i >= 0 && j >= 0 && i < GN - 1 && j < GM - 1)) return heightAt(x, z); const k = j * GN + i; for (const q of [k, k + 1, k + GN, k + GN + 1]) if (gd[q] === 1e6) corner(q); if (Math.abs(gd[k]) < .8) return heightAt(x, z); const u = a - i, v = b - j; return (gh[k] * (1 - u) + gh[k + 1] * u) * (1 - v) + (gh[k + GN] * (1 - u) + gh[k + GN + 1] * u) * v; }
export function fastWet(x, z) { const i = Math.round((x - GX) * 2), j = Math.round((z - GZ) * 2); if (i < 0 || j < 0 || i >= GN || j >= GM) return 0; const k = j * GN + i; if (gd[k] === 1e6) corner(k); return gw[k]; }
