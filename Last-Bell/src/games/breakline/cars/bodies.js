// The six bodies. Every number is metres: x = left, y = up, z = forward, wheels centred on the origin.
import { M, ringShell, cabinShell, wall, seam, rbox, ellipsoid, lathe, extrudeX, airfoil, ringStrip, torus, sdPoly, sdBox, sdCirc, union, catmullPts } from './kit.js';
import { clamp, lerp, smooth } from '../../../core/math.js';
import { addMods } from './mods.js'; import { tail } from './tail.js';

const hex = h => { const n = parseInt(h.slice(1), 16), f = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return [f(n >> 16), f(n >> 8 & 255), f(n & 255)]; };
// Which surface a part is made of: 1 carbon, 2 moulded plastic, 3 tyre, 4 brushed, 5 cast, 6 cloth, 7 painted, 8 chrome, 9 mesh
const lumOf = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
const surfOf = (col, me, ro, c) => col === '#17181b' ? 1 : col === '#131416' ? 3 : col === '#040405' ? 9 : me > .6 ? (ro <= .18 ? 8 : ro <= .27 ? 5 : 4) : me > .35 && lumOf(c) > .1 ? 5 : ro >= .8 && lumOf(c) > .006 ? 6 : lumOf(c) < .06 ? (ro >= .95 ? 0 : 2) : 7;
export class Bag { // merged vertices with per-vertex colour + (metal, rough, alpha|lamp id) + (surface, contact shade, seat height, shell)
  constructor(shell = 1) { this.p = []; this.n = []; this.c = []; this.m = []; this.i = []; this.s = []; this.shell = shell; this.mat = null; this.hf = null; }
  add(m, col = '#111111', metal = 0, rough = .6, k = 0, both = true) { const c = typeof col === 'string' ? hex(col) : col, sid = this.mat ?? surfOf(col, metal, rough, c), hf = this.hf, add = q => { const b = this.p.length / 3; for (const v of q.p) this.p.push(v); for (const v of q.n) this.n.push(v); for (let i = 0; i < q.nv; i++) { this.c.push(...c); this.m.push(metal, rough, k); this.s.push(sid, 1, hf ? hf(q.p[i * 3], q.p[i * 3 + 1], q.p[i * 3 + 2]) : 1, this.shell); } for (const v of q.i) this.i.push(v + b); }; add(m); if (both) add(m.mirrorX()); return this; }
}
// Contact shade: fill a coarse grid with the whole car, then look around from every vertex
function shade(bag) {
  const C = .035, NX = 76, NY = 64, NZ = 170, V = new Uint8Array(NX * NY * NZ), at = (x, y, z) => { const a = x / C + NX / 2 | 0, b = y / C | 0, c = z / C + NZ / 2 | 0; return a < 0 || b < 0 || c < 0 || a >= NX || b >= NY || c >= NZ ? -1 : (c * NY + b) * NX + a; };
  for (const B of [bag.paint, bag.trim]) { const { p, i } = B; for (let k = 0; k < i.length; k += 3) { const a = i[k] * 3, b = i[k + 1] * 3, c = i[k + 2] * 3, L = Math.max(Math.abs(p[a] - p[b]) + Math.abs(p[a + 1] - p[b + 1]) + Math.abs(p[a + 2] - p[b + 2]), Math.abs(p[a] - p[c]) + Math.abs(p[a + 1] - p[c + 1]) + Math.abs(p[a + 2] - p[c + 2]), Math.abs(p[b] - p[c]) + Math.abs(p[b + 1] - p[c + 1]) + Math.abs(p[b + 2] - p[c + 2])), n = Math.min(40, Math.ceil(L / C)); for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const s = u / n, t = v / n, w = 1 - s - t, q = at(p[a] * w + p[b] * s + p[c] * t, p[a + 1] * w + p[b + 1] * s + p[c + 1] * t, p[a + 2] * w + p[b + 2] * s + p[c + 2] * t); if (q >= 0) V[q] = 1; } } }
  const dirs = [[1, 0, 0], [.62, .78, 0], [.62, -.78, 0], [.62, 0, .78], [.62, 0, -.78], [.64, .54, .54], [.64, -.54, .54], [.64, .54, -.54], [.64, -.54, -.54]];
  for (const B of [bag.paint, bag.trim]) { const { p, n, s } = B; for (let k = 0; k < p.length; k += 3) { const nx = n[k], ny = n[k + 1], nz = n[k + 2]; let tx = Math.abs(ny) < .9 ? -nz : 0, ty = Math.abs(ny) < .9 ? 0 : nz, tz = Math.abs(ny) < .9 ? nx : -ny; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx; let o = 0, W = 0; for (const [a, b, c] of dirs) { const x = nx * a + tx * b + bx * c, y = ny * a + ty * b + by * c, z = nz * a + tz * b + bz * c; W += a; for (let j = 0; j < 4; j++) { const r = .062 + j * .045, q = at(p[k] + nx * .012 + x * r, p[k + 1] + ny * .012 + y * r, p[k + 2] + nz * .012 + z * r); if (q >= 0 && V[q]) { o += a * (1 - j * .22); break; } } } s[k / 3 * 4 + 1] = Math.max(.12, 1 - 1.15 * o / W); } }
}
const BLK = '#0b0c0e', RUB = '#141517', PLA = '#1b1c1f', CHR = '#d8dbe0', CAR = '#17181b';

let MODS = {}, CARID = 'alder';
const stk = k => !MODS[k] || MODS[k] === 'stock';
function buildShell(d, q) {
  d = Object.assign(d, { body: { ...d.body } }); if (MODS.arches === 'wide' || MODS.arches === 'bolt' || MODS.arches === 'race') { const e = { wide: .050, bolt: .012, race: .022 }[MODS.arches]; d.flareF = (d.flareF ?? .02) + e; d.flareR = (d.flareR ?? .02) + e * 1.15; d.wheel.track += { wide: .042, bolt: .045, race: .068 }[MODS.arches]; }
  const bag = { paint: new Bag(), trim: new Bag(), glass: new Bag(), lamp: new Bag() }, A = d.wheel, hq = q > 1, lod = q === 0;
  const flare = [{ z: A.zf, y: A.r, r: A.arch, h: d.flareF ?? .02, w: d.flareW ?? .09 }, { z: A.zr, y: A.r, r: A.archR ?? A.arch, h: d.flareR ?? .02, w: d.flareW ?? .09 }];
  let body = ringShell({ ...d.body, flare, nA: lod ? 56 : hq ? 170 : 104, sub: lod ? 1 : 3, nQ: lod ? 6 : 14 }); const Lr = body.L, S = {};
  const carve = (f, r = hq ? 2 : lod ? 0 : 1) => { const c = body.cut(f, r); body = c.out; return c; };
  // wheel arches, with a rolled lip and a dark well behind
  for (const [z, r] of [[A.zf, A.arch], [A.zr, A.archR ?? A.arch]]) {
    const f = (x, y, zz) => Math.max(Math.hypot(zz - z, y - A.r) - r, .28 - x); const c = carve(f); const side = c.edge.filter(e => e.a[0] > .3 && e.a[1] > .1);
    const lip = wall(side, (p, n) => { const k = Math.hypot(p[2] - z, p[1] - A.r) || 1; return [p[0] - .035, p[1] - (p[1] - A.r) / k * .012, p[2] - (p[2] - z) / k * .012]; }); bag.paint.add(lip, '#ffffff'); 
    bag.trim.add(wall(side, p => [p[0] - .36, p[1], p[2]]), '#08090a', 0, .95); const disc = new M(), cn = disc.v(A.track - .30, A.r, z); const N = 24; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; disc.v(A.track - .30, A.r + Math.sin(a) * (r + .02), z + Math.cos(a) * (r + .02)); } for (let i = 1; i <= N; i++) disc.tri(cn, i + 1, i), disc.tri(cn, i, i + 1); bag.trim.add(disc.normals(), '#050506', 0, 1);
    if (d.archTrim && !lod) { const w = d.archTrim, band = (x, y, zz) => Math.max(Math.hypot(zz - z, y - A.r) - r - w, .3 - x); const b = body.cut(band, 1); body = b.out; const g = b.in.clone().map((x, y, zz, nx, ny, nz) => [x + .022, y, zz]); bag.trim.add(g, PLA, 0, .55); bag.trim.add(wall(b.edge, p => [p[0] + .022, p[1], p[2]], true), PLA, 0, .55); }
  }
  // front/rear features in (arc, height) space. s measured from the nose or tail centre
  const F = (f, rear, minU = 0) => (x, y, z, u, v, nx, ny, nz) => v > 2 ? 1 : f(rear ? Lr - u : u, y);
  const recess = (g, rear, depth, floorCol, metal, rough, wallCol = BLK) => { const c = carve(F(g, rear)); const dz = rear ? depth : -depth, off = p => [Math.max(0, p[0] - (p[0] > .5 ? depth * .5 : 0)), p[1], p[2] + dz]; bag.trim.add(c.in.clone().map((x, y, z) => off([x, y, z])), floorCol, metal, rough); if (!lod) bag.trim.add(wall(c.edge, off), wallCol, 0, .7); return c; };
  S.recess = recess; S.carve = carve; S.F = F; S.body = () => body; S.setBody = b => { body = b; }; S.L = Lr; S.bag = bag; S.lod = lod; S.hq = hq; S.arc = body.arcOf;
  S.lamp = (g, rear, { id = 0, col = '#ffffff', depth = .05, bulbs = [], lens = .09, tint = '#dfe8ee', refl = CHR, rim = .007, flat = false } = {}) => {
    if (rim && !lod) { const c = carve(F((s, y) => g(s, y) - rim, rear)); if (hq) bag.trim.add(wall(c.edge, (p, n) => [p[0] - n[0] * .006, p[1] - n[1] * .006, p[2] - n[2] * .006]), BLK, 0, .5); const k = c.in.cut(F(g, rear), hq ? 1 : 0); bag.trim.add(k.out.clone().push(-.002), BLK, 0, .5); lampIn(k); } else lampIn(carve(F(g, rear)));
    function lampIn(k) {
      if (flat && id === 1 && !lod && k.in.nv > 24) { const c = k.in.cut(F((s, y) => g(s, y) + .013, rear), hq ? 1 : 0), d2 = .034, off = p => [Math.max(0, p[0] - (p[0] > .55 ? d2 * .5 : 0)), p[1], p[2] + (rear ? d2 : -d2)]; bag.lamp.add(c.out.clone().push(.0015), '#ff2a18', 0, .3, 1); if (c.in.nv > 12) { bag.trim.mat = 8; bag.trim.add(wall(c.edge, off), '#b02a26', .8, .2); bag.trim.mat = null; const deep = c.in.cut(F((s, y) => g(s, y) + .030, rear), 0); bag.lamp.add(c.in.clone().map((x, y, z) => off([x, y, z])), '#a81012', 0, .3, 1); if (deep.in.nv > 9) bag.lamp.add(deep.in.clone().map((x, y, z) => { const o = off([x, y, z]); o[2] += rear ? -.012 : .012; return o; }), '#ff3020', 0, .3, 1); bag.glass.add(k.in.clone().push(.003), '#b81a1c', 0, .03, .10); } return; }
      if (flat) { bag.lamp.add(k.in.clone().push(.001), col, 0, .3, id); return; }
      const dz = rear ? depth : -depth, off = p => [p[0] - (p[0] > .6 ? depth * .7 : 0), p[1], p[2] + dz]; bag.trim.add(k.in.clone().map((x, y, z) => off([x, y, z])), refl, .45, .22); if (!lod) bag.trim.add(wall(k.edge, off), refl, .5, .25); bag.glass.add(k.in.clone().push(.002), tint, 0, .03, lens);
      for (const b of bulbs) { const [s, y, r] = b, w = S.at(s, y, rear); if (!w) continue; const zz = w.z + (rear ? 1 : -1) * depth * .55; bag.lamp.add(ellipsoid(w.x - (w.x > .6 ? depth * .35 : 0), y, zz, r, r, r * .5, 1, 14, 8), b[3] || col, 0, .2, b[4] ?? id); if (!lod) bag.trim.add(torus(w.x - (w.x > .6 ? depth * .35 : 0), y, zz, r * 1.12, r * .12, 'z'), CHR, 1, .15); }
    }
  };
  S.at = (s, y, rear) => { const src = S.src, u = rear ? Lr - s : s; let b = null, bd = 1e9; for (let k = 0; k < src.nv; k++) { if (src.t[k * 2 + 1] > 1.9) continue; const e = (src.t[k * 2] - u) ** 2 + (src.p[k * 3 + 1] - y) ** 2; if (e < bd) { bd = e; b = k; } } return b == null ? null : { x: src.p[b * 3], y: src.p[b * 3 + 1], z: src.p[b * 3 + 2], n: [src.n[b * 3], src.n[b * 3 + 1], src.n[b * 3 + 2]] }; };
  S.src = body.clone(); S.src.t = body.t.slice();
  S.sideX = (y, z) => { const src = S.src; let b = .8, bd = 1e9; for (let k = 0; k < src.nv; k++) { if (src.t[k * 2 + 1] > 1.9) continue; const e = (src.p[k * 3 + 1] - y) ** 2 + (src.p[k * 3 + 2] - z) ** 2; if (src.p[k * 3] > .4 && e < bd) { bd = e; b = src.p[k * 3]; } } return b; };
  return { S, bag };
}

function cabin(S, d, q) { // glasshouse with real openings
  const { bag, lod, hq } = S, c = d.cabin; let sh = cabinShell({ ...c, nA: lod ? 44 : hq ? 130 : 84, nT: lod ? 5 : 12, nQ: lod ? 3 : 8 }); const L = sh.L; const tint = c.tint || '#0d1418', al = c.alpha ?? .56;
  const glassIn = (region, inner, inset = .006) => { const o = sh.cut(region, hq ? 1 : 0); sh = o.out; const g = lod ? { in: o.in, out: null, edge: [] } : o.in.cut(inner, hq ? 1 : 0); if (g.out) { bag.trim.add(g.out.clone().push(.0015), RUB, 0, .42); if (hq) bag.trim.add(wall(g.edge, (p, n) => [p[0] - n[0] * inset, p[1] - n[1] * inset, p[2] - n[2] * inset], true), BLK, 0, .5); if (c.trimRing) bag.trim.add(seamFrom(o.edge, c.trimRing), CHR, 1, .14); } bag.glass.add(g.in.clone().push(lod ? 0 : -inset), tint, 0, .02, al); return g.in; };
  const seamFrom = (edge, w) => { const m = new M(); for (const e of edge) { const up = [0, 0, 0]; const P = (p, n, s) => [p[0] + n[0] * .004, p[1] + n[1] * .004 + s * w * .5, p[2] + n[2] * .004]; const t = [e.b[0] - e.a[0], e.b[1] - e.a[1], e.b[2] - e.a[2]], l = Math.hypot(...t) || 1, x = (n) => { const c = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]].map(v => v / l * w / 2); return c; }; const ca = x(e.na), cb = x(e.nb), a = m.v(...e.a.map((v, i) => v + e.na[i] * .004 - ca[i])), b = m.v(...e.b.map((v, i) => v + e.nb[i] * .004 - cb[i])), cc = m.v(...e.b.map((v, i) => v + e.nb[i] * .004 + cb[i])), dd = m.v(...e.a.map((v, i) => v + e.na[i] * .004 + ca[i])); m.quad(a, b, cc, dd); m.quad(b, a, dd, cc); for (let k = 0; k < 4; k++) { const v = [a, b, cc, dd][k], n = k === 0 || k === 3 ? e.na : e.nb; m._n = m._n || []; m._n[v] = n; } } m.n = []; for (let k = 0; k < m.nv; k++) m.n.push(...m._n[k]); return m; };
  const aA = sh.arcOf(c.aPillar), aC = sh.arcOf(c.cPillar);
  const fw = (m, pad, t0 = .07, t1 = .93) => (x, y, z, u, v) => { if (v > 1.2) return 1; const w = lerp(aA, aA * .94, v) - m; return sdBox(0, (t0 + t1) / 2 * .42, w - pad, (t1 - t0) / 2 * .42 - pad, .05)(u, v * .42); };
  glassIn(fw(.045, 0), fw(.045, .016));
  if (!c.noRear) { const t0 = c.rearT?.[0] ?? .10, t1 = c.rearT?.[1] ?? .92, bw = (pad) => (x, y, z, u, v) => { if (v > 1.2) return 1; const w = (L - aC) - (c.rearIn ?? .05); return sdBox(0, (t0 + t1) / 2 * .42, w - pad, (t1 - t0) / 2 * .42 - pad, .05)(L - u, v * .42); }; const rg = glassIn(bw(0), bw(.016)); if (hq && rg) { for (let i = 0; i < 9; i++) { const v0 = lerp(t0 + .10, t1 - .12, i / 8); bag.trim.mat = 0; bag.trim.add(seam(rg, (x, y, z, u, v) => Math.max(v - v0, Math.abs(x) - (c.heat ?? .42)), .0028, .002, 0), '#3a1e12', .2, .5); bag.trim.mat = null; } } }
  const sideOK = (f) => (x, y, z, u, v, nx) => v > 1.2 || nx < .35 ? 1 : f(z, y);
  if (c.dlo) glassIn(sideOK(sdPoly(c.dlo, .02)), sideOK(union(...c.windows.map(w => sdPoly(w, .006)))));
  bag.paint.add(sh, '#ffffff'); S.cab = sh; return sh;
}

function interior(S, d) {
  const { bag, lod } = S, I = d.interior; if (MODS.seat) I.col = I.accent = MODS.seat; if (MODS.helmet) I.helmet = MODS.helmet; if (MODS.suit) I.suit = MODS.suit; if (lod) { bag.trim.add(rbox(0, I.y + .28, I.z, .5, .22, .55, .06), '#0c0d0f', 0, .9, 0, false); return; } const c1 = I.col || '#1d1e22', c2 = I.accent || '#2a2b30';
  const seat = (x, z, w = .23) => { bag.trim.add(rbox(x, I.y + .13, z + .06, w, .075, .25, .05, { rx: -.1 }), c1, 0, .85, 0, false); bag.trim.add(rbox(x, I.y + .42, z - .20, w * .96, .27, .065, .055, { rx: -.24, tx: .84 }), c1, 0, .85, 0, false); bag.trim.add(rbox(x, I.y + .42, z - .185, w * .5, .22, .058, .03, { rx: -.24 }), c2, 0, .85, 0, false); bag.trim.add(rbox(x, I.y + .755, z - .30, w * .52, .075, .045, .04, { rx: -.2 }), c1, 0, .85, 0, false); };
  for (const x of [-.36, .36]) seat(x * (I.w || 1), I.z); if (I.rear) bag.trim.add(rbox(0, I.y + .36, I.rear, .56, .26, .07, .05, { rx: -.25 }), c1, 0, .9, 0, false).add(rbox(0, I.y + .1, I.rear + .25, .56, .08, .24, .05), c1, 0, .9, 0, false);
  bag.trim.add(rbox(0, I.y + .43, I.dash, .64 * (I.w || 1), .11, .20, .06), '#15161a', 0, .8, 0, false); bag.trim.add(rbox(.36 * (I.w || 1), I.y + .54, I.dash - .06, .17, .045, .09, .03), '#101114', 0, .7, 0, false);
  const wh = torus(0, 0, 0, .165, .014, 'z', 28, 8).map((x, y, z) => { const a = -.42; return [x + .36 * (I.w || 1), y * Math.cos(a) - z * Math.sin(a) + I.y + .50, y * Math.sin(a) + z * Math.cos(a) + I.dash - .30]; }).normals(1e-4); bag.trim.add(wh, '#0c0c0e', 0, .6, 0, false); bag.trim.add(rbox(.36 * (I.w || 1), I.y + .50, I.dash - .29, .15, .016, .012, .01, { rx: -.42 }), '#202126', .2, .5, 0, false);
  bag.trim.add(rbox(0, I.y - .02, I.z - .1, .66 * (I.w || 1), .03, 1.05, .02), '#0a0a0c', 0, .95, 0, false); bag.trim.add(rbox(0, I.y + .15, I.z + .12, .07, .10, .40, .03), '#141518', 0, .8, 0, false);
  // driver: helmet, shoulders, arms on the wheel
  if (I.driver !== false) { const x = .36 * (I.w || 1), z = I.z - .10; bag.trim.add(ellipsoid(x, I.y + .77, z, .125, .135, .145, .95, 18, 12), I.helmet || '#efe9da', 0, .22, 0, false); bag.trim.add(rbox(x, I.y + .785, z + .118, .092, .038, .035, .025), '#08090b', .3, .12, 0, false); bag.trim.add(rbox(x, I.y + .46, z - .02, .21, .20, .11, .09, { tx: .82 }), I.suit || '#2b3a55', 0, .8, 0, false); for (const s of [-1, 1]) bag.trim.add(rbox(x + s * .17, I.y + .47, z + .20, .045, .045, .19, .04, { rx: .12, ry: -s * .12 }), I.suit || '#2b3a55', 0, .8, 0, false); }
}
function mirror(S, x, y, z, col, s = 1, o = {}) { const { bag } = S; const P = (col === 'paint' ? bag.paint : bag.trim), c = col === 'paint' ? '#ffffff' : col; P.add(rbox(x + .10 * s, y, z, .095 * s, .062 * s, .055 * s, .045 * s, { ry: -.18 }), c, col === CHR ? 1 : 0, col === CHR ? .12 : .35); bag.trim.add(rbox(x + .10 * s, y, z - .052 * s, .082 * s, .048 * s, .008, .006, { ry: -.18 }), '#aab4be', 1, .04); bag.trim.add(rbox(x + .005, y - .035 * s, z + .01, .05 * s, .018, .03, .012), PLA, 0, .5); }
const pipe = (bag, x, y, z, r, len, both = true, col = CHR) => { bag.trim.add(torus(x, y, z, r, r * .16, 'z', 22, 8), col, 1, .16, 0, both); const m = lathe([[r, 0], [r, len]], 20).map((a, b, c) => [x + c, y + b, z + a]).normals(1e-4); const f = m.clone().flip(); bag.trim.add(m, col, 1, .22, 0, both); bag.trim.add(f, '#101010', .4, .7, 0, both); bag.trim.add(lathe([[0, 0], [r, 0]], 18).map((a, b, c) => [x + c, y + b, z + .05]).normals(), '#020202', 0, 1, 0, both); bag.trim.add(lathe([[0, 0], [r, 0]], 18).map((a, b, c) => [x + c, y + b, z + .051]).normals().flip(), '#020202', 0, 1, 0, both); };
const grid = (S, x0, x1, y0, y1, z, nx, ny, w = .004, col = '#25272b', arcY = 0) => { if (S.lod) return; const m = new M(); for (let i = 0; i <= ny; i++) { const y = lerp(y0, y1, i / ny); m.add(rbox((x0 + x1) / 2, y, z, (x1 - x0) / 2, w, .006, .002, { seg: 1 })); } for (let i = 1; i < nx; i++) { const x = lerp(x0, x1, i / nx); m.add(rbox(x, (y0 + y1) / 2, z, w, (y1 - y0) / 2, .006, .002, { seg: 1 })); } S.bag.trim.add(m, col, .4, .5, 0, false); };
const plate = (S, y, z, rear, txt) => { if (rear) S.plateAt = [y, z]; S.bag.trim.add(rbox(0, y, z, .235, .055, .006, .005), '#ece9df', 0, .5, 0, false); if (!S.lod) for (let i = 0; i < 6; i++) S.bag.trim.add(rbox(-.15 + i * .06, y, z + (rear ? -.0065 : .0065), .018, .028, .001, .001, { seg: 1 }), '#1b2a4a', 0, .6, 0, false); };

// ------------------------------------------------------------------ bodies
const B = {};
B.alder = q => {
  const d = { wheel: { zf: 1.33, zr: -1.29, r: .315, arch: .372, track: .755, w: .215 }, flareF: .022, flareR: .026,
    body: { plan: [[0, 2.17], [.42, 2.15], [.68, 2.06], [.80, 1.88], [.845, 1.52], [.862, .8], [.868, 0], [.866, -.9], [.858, -1.5], [.835, -1.93], [.75, -2.15], [.5, -2.245], [0, -2.28]],
      secs: [
        { at: [0, 2.17], s: [[-.30, .17], [-.01, .165], [.028, .20], [.03, .40], [.022, .475], [-.018, .50], [-.028, .62], [-.075, .70], [-.20, .735]] },
        { at: [.70, 2.04], s: [[-.28, .17], [-.01, .165], [.024, .20], [.026, .40], [.018, .475], [-.018, .50], [-.028, .62], [-.07, .705], [-.17, .748]] },
        { at: [.845, 1.52], s: [[-.26, .17], [-.03, .17], [.004, .21], [0, .38], [.002, .47], [0, .56], [-.006, .68], [-.03, .775], [-.10, .822]] },
        { at: [.865, .72], s: [[-.26, .165], [-.03, .165], [.004, .20], [-.012, .275], [-.008, .46], [0, .54], [-.006, .72], [-.026, .835], [-.085, .885]] },
        { at: [.866, -.9], s: [[-.26, .165], [-.03, .165], [.004, .20], [-.012, .275], [-.008, .46], [0, .54], [-.004, .74], [-.026, .865], [-.09, .925]] },
        { at: [.835, -1.93], s: [[-.26, .20], [-.03, .20], [.004, .25], [.002, .42], [.006, .50], [0, .57], [-.008, .77], [-.03, .885], [-.10, .945]] },
        { at: [0, -2.28], s: [[-.28, .21], [-.02, .205], [.018, .25], [.022, .46], [.012, .515], [-.02, .54], [-.026, .76], [-.045, .90], [-.13, .955]] }],
      centre: [[2.0, .735], [1.9, .752], [1.5, .815], [1.0, .885], [.8, .91], [0, .93], [-1.2, .95], [-1.6, .972], [-2.05, .968], [-2.3, .955]], crown: 2.6, bumps: [{ x: 0, z: 1.35, rx: .30, rz: .55, h: .012 }] },
    cabin: { base: [[0, 1.02], [.42, .95], [.66, .74], [.752, .42], [.768, 0], [.762, -.6], [.735, -1.02], [.63, -1.38], [.4, -1.56], [0, -1.62]], roof: [[0, .22], [.36, .19], [.52, .10], [.572, -.08], [.582, -.3], [.578, -.55], [.555, -.78], [.49, -.92], [.32, -.99], [0, -1.01]],
      yb: .895, yr: [[.22, 1.335], [-.3, 1.36], [-1.01, 1.325]], crownY: [[.22, 1.337], [.05, 1.378], [-.3, 1.402], [-.8, 1.378], [-1.01, 1.327]], bulge: .022, aPillar: [.665, .74], cPillar: [.655, -1.30],
      dlo: [[.60, .955], [.10, 1.275], [-.08, 1.30], [-.72, 1.292], [-.96, 1.20], [-1.12, .985], [-1.05, .955]], windows: [[[.53, .972], [.095, 1.252], [-.06, 1.278], [-.27, 1.281], [-.285, .972]], [[-.355, .972], [-.345, 1.281], [-.70, 1.272], [-.795, 1.235], [-.82, .972]], [[-.865, .972], [-.845, 1.212], [-.935, 1.172], [-1.07, .990], [-1.04, .972]]] },
    interior: { y: .42, z: -.12, dash: .62, rear: -.98, col: '#26272c', accent: '#34353c' } };
  const { S, bag } = buildShell(d, q); const L = S.lamp, z0 = 0;
  // nose: grille, lamps, bumper mouth
  S.recess(sdPoly([[-.40, .535], [.385, .535], [.375, .655], [-.40, .655]], .008), false, .05, '#08090a', .1, .6); for (const y of [.565, .595, .625]) bag.trim.add(rbox(0, y, 2.145, .38, .006, .008, .004), '#20242a', .3, .4, 0, false); bag.trim.add(ellipsoid(0, .598, 2.158, .035, .022, .008), CHR, 1, .15, 0, false);
  L(sdPoly([[.42, .545], [.74, .545], [.755, .655], [.42, .655]], .008), false, { bulbs: [[.50, .60, .042], [.63, .60, .042]], depth: .06 });
  L(sdPoly([[.775, .55], [.915, .555], [.89, .66], [.785, .655]], .008), false, { flat: true, col: '#ff8a1c', id: 2 });
  S.recess(sdPoly([[-.46, .245], [.44, .245], [.46, .405], [-.46, .405]], .015), false, .07, '#0a0b0c', 0, .8); grid(S, -.45, .45, .25, .40, 2.135, 22, 6);
  L(sdPoly([[.55, .385], [.71, .385], [.71, .43], [.55, .43]], .006), false, { flat: true, col: '#ff8a1c', id: 2 }); L(sdPoly([[.55, .27], [.68, .27], [.68, .335], [.55, .335]], .01), false, { bulbs: [[.615, .30, .028]], depth: .04, id: 4 });
  S.recess(sdBox(.74, .30, .035, .05, .01), false, .05, '#0a0b0c', 0, .8);
  // tail: wide rectangular lamps
  const L2 = S.L; L(sdPoly([[.36, .615], [.60, .615], [.60, .775], [.36, .775]], .006), true, { flat: true, col: '#e01818', id: 1, rim: .01 }); L(sdPoly([[.62, .70], [.98, .70], [.965, .775], [.62, .775]], .006), true, { flat: true, col: '#d01212', id: 1 }); L(sdPoly([[.62, .658], [.985, .658], [.982, .69], [.62, .69]], .003), true, { flat: true, col: '#ff7a1a', id: 2 }); L(sdPoly([[.62, .615], [.98, .615], [.985, .648], [.62, .648]], .003), true, { flat: true, col: '#d9dbdf', id: 3 });
  S.recess(sdPoly([[-.27, .575], [.265, .575], [.265, .71], [-.27, .71]], .01), true, .02, '#0b5a5f', .3, .4); plate(S, .635, -2.262, true);
  S.recess(sdPoly([[-.50, .205], [.50, .205], [.46, .30], [-.46, .30]], .01), true, .05, '#0b0c0d', 0, .8);
  L(sdBox(.70, .36, .06, .018, .006), true, { flat: true, col: '#b01010', id: 1, rim: 0 });
  // mouldings and shut lines
  let b = S.body(); if (!S.lod) {
    const side = f => (x, y, z, u, v, nx) => nx < .3 || v > 2 ? .2 : f(z, y); const add = (f, w = .006, col = '#050608') => bag.trim.add(seam(b, f, w, .0015, S.hq ? 1 : 0), col, 0, .8);
    add(side(sdPoly([[.86, .24], [.62, .25], [.70, .90], [-.32, 1.1], [-.33, .24]], .012))); add(side((z, y) => Math.max(sdPoly([[-.33, .24], [-.34, 1.1], [-1.13, 1.1], [-1.10, .80], [-.93, .62], [-.80, .40], [-.80, .24]], .012)(z, y), 0 - z - 1.6)));
    add((x, y, z, u, v) => v < 2.0 ? .2 : Math.max(Math.abs(x) - .70, z - 1.99, .92 - z), .006); 
    const mld = b.cut(side((z, y) => Math.max(Math.abs(y - .50) - .022, Math.abs(z) - 1.0 + .02)), 1); bag.paint.add(mld.in.clone().push(.007), '#ffffff'); bag.trim.add(wall(mld.edge, (p, n) => [p[0] + .007, p[1], p[2]], true), '#0a3336', .3, .5);
    for (const z of [-.20, -.98]) { bag.trim.add(rbox(S.sideX(.80, z) + .002, .80, z, .010, .020, .085, .008), '#0b2e31', .2, .5); bag.paint.add(rbox(S.sideX(.80, z) + .012, .806, z, .010, .012, .07, .008), '#ffffff'); }
  }
  tail(S, { split: .545, arch: -1.70, lid: [.61, .562, -1.63], strip: [.455, .505], pin: '#e8391f', valance: .315, fins: [.25, .045, 4, .38, -2.24], bar: [.742, .26], barCol: '#0a3a3e', badge: .815, text: [['ALDER', .57, .82, .044], ['TI-16', -.36, .82, .040]], sensors: .405, tow: [-.36, .37], fuel: [-1.42, .74] });
  bag.paint.add(b, '#ffffff'); cabin(S, d, q); interior(S, d); mirror(S, .80, .965, .60, 'paint');
  // rear wing on short uprights, as on the poster
  if (stk('wing')) { const w = airfoil(-1.93, 1.150, .25, .052, .10); bag.paint.add(extrudeX(w, -.70, .70, { bow: .014, sweep: .03 }), '#ffffff', 0, 0, 0, false); bag.paint.add(extrudeX([[-1.92, 1.165], [-2.02, 1.195], [-2.20, 1.20], [-2.215, 1.17], [-2.16, 1.085], [-1.97, 1.10]], .692, .712), '#ffffff'); bag.paint.add(rbox(.66, 1.035, -2.03, .030, .095, .10, .026, { rx: -.22, tz: .8 }), '#ffffff'); bag.lamp.add(rbox(0, 1.128, -2.192, .16, .008, .006, .003), '#e01010', 0, .3, 1, false); }
  // side skirts, lip, wipers, antenna, twin pipes
  if (stk('skirts')) { bag.paint.add(rbox(.845, .185, .02, .03, .035, .86, .02), '#ffffff'); } if (stk('front')) { bag.trim.add(ringStrip(d.body.plan, [[-.10, .150], [.050, .150], [.058, .158], [.05, .166], [-.10, .170]], 0, 1.05), PLA, 0, .5); } if (!S.lod) for (const x of [-.32, .22]) bag.trim.add(rbox(x, .955, .97, .27, .006, .008, .004, { rz: .03, ry: -.12 }), BLK, 0, .6, 0, false);
  if (stk('exhaust')) { for (const x of [.50, .615]) pipe(bag, x, .235, -2.30, .040, .20, false); } bag.trim.add(rbox(0, .23, -1.75, .55, .07, .35, .05), '#0c0d0e', 0, .9, 0, false);
  return fin(S, d, { exhaust: [[.50, .235, -2.33], [.615, .235, -2.33]], heads: [[.56, .60, 2.12]], tails: [[.62, .70, -2.25]], livery: 'alder' });
};

B.pip = q => {
  const d = { wheel: { zf: 1.18, zr: -1.18, r: .300, arch: .352, track: .725, w: .205 }, flareF: .030, flareR: .036, flareW: .11,
    body: { plan: [[0, 1.92], [.40, 1.895], [.64, 1.80], [.755, 1.62], [.805, 1.30], [.828, .7], [.834, 0], [.830, -.8], [.815, -1.35], [.76, -1.70], [.62, -1.84], [.35, -1.90], [0, -1.915]],
      secs: [
        { at: [0, 1.92], s: [[-.30, .18], [-.02, .175], [.018, .21], [.026, .40], [.018, .50], [-.02, .535], [-.045, .64], [-.10, .735], [-.24, .79]] },
        { at: [.66, 1.78], s: [[-.28, .18], [-.02, .175], [.018, .21], [.022, .40], [.012, .50], [-.018, .54], [-.045, .66], [-.10, .76], [-.21, .825]] },
        { at: [.805, 1.30], s: [[-.26, .18], [-.03, .18], [.004, .22], [0, .38], [0, .50], [-.004, .60], [-.016, .73], [-.045, .83], [-.12, .885]] },
        { at: [.828, .5], s: [[-.26, .175], [-.03, .175], [.006, .21], [-.014, .29], [-.012, .46], [0, .60], [-.004, .76], [-.024, .875], [-.075, .925]] },
        { at: [.830, -.8], s: [[-.26, .175], [-.03, .175], [.006, .21], [-.010, .29], [-.006, .46], [.004, .62], [.002, .80], [-.020, .92], [-.075, .975]] },
        { at: [.62, -1.84], s: [[-.26, .22], [-.02, .215], [.016, .26], [.018, .42], [.008, .50], [-.012, .56], [-.020, .78], [-.045, .93], [-.10, 1.0]] },
        { at: [0, -1.915], s: [[-.26, .22], [-.02, .215], [.016, .26], [.022, .42], [.010, .50], [-.014, .54], [-.024, .78], [-.05, .93], [-.11, 1.0]] }],
      centre: [[1.72, .79], [1.55, .835], [1.2, .90], [.85, .955], [.6, .97], [0, .98], [-1.4, 1.0], [-1.81, 1.0]], crown: 2.3 },
    cabin: { base: [[0, .92], [.40, .86], [.62, .68], [.722, .36], [.745, 0], [.742, -.6], [.735, -1.10], [.70, -1.50], [.56, -1.70], [.32, -1.765], [0, -1.78]], roof: [[0, .16], [.34, .13], [.50, .05], [.562, -.10], [.580, -.3], [.582, -.75], [.575, -1.12], [.545, -1.32], [.42, -1.40], [.25, -1.42], [0, -1.425]],
      yb: .935, yr: [[.16, 1.352], [-.4, 1.388], [-1.42, 1.335]], crownY: [[.16, 1.354], [-.02, 1.395], [-.4, 1.425], [-1.2, 1.392], [-1.42, 1.337]], bulge: .028, aPillar: [.62, .68], cPillar: [.62, -1.62], rearIn: .035, rearT: [.12, .90],
      dlo: [[.50, .99], [.03, 1.315], [-.10, 1.335], [-1.06, 1.322], [-1.28, 1.02], [-1.20, .985]], windows: [[[.43, 1.005], [.025, 1.292], [-.09, 1.312], [-.47, 1.314], [-.49, 1.005]], [[-.57, 1.005], [-.55, 1.312], [-1.05, 1.300], [-1.235, 1.030], [-1.19, 1.005]]] },
    interior: { y: .46, z: -.16, dash: .52, rear: -1.0, col: '#1d1e22', accent: '#e0b400', w: .95, helmet: '#ffd21c', suit: '#26272c' } };
  const { S, bag } = buildShell(d, q), L = S.lamp;
  S.recess(sdPoly([[-.36, .575], [.345, .575], [.325, .665], [-.36, .665]], .012), false, .04, '#0a0b0c', .1, .7); grid(S, -.33, .33, .58, .66, 1.87, 16, 3); bag.trim.add(ellipsoid(0, .62, 1.888, .032, .024, .008), CHR, 1, .15, 0, false);
  L(sdPoly([[.425, .60], [.60, .555], [.86, .60], [.975, .715], [.80, .745], [.52, .715]], .018), false, { bulbs: [[.60, .645, .055], [.76, .665, .045]], depth: .075 });
  S.recess(sdPoly([[-.42, .235], [.38, .235], [.42, .43], [-.42, .43]], .02), false, .07, '#0a0b0c', 0, .8); grid(S, -.42, .42, .245, .42, 1.865, 24, 7);
  L(sdCirc(.60, .335, .068), false, { bulbs: [[.60, .335, .045]], depth: .05, id: 4 });
  L(sdPoly([[.60, .60], [.735, .60], [.73, 1.0], [.62, 1.0]], .012), true, { flat: true, col: '#e01818', id: 1, rim: .010 }); L(sdPoly([[.615, .565], [.73, .565], [.73, .582], [.615, .582]], .004), true, { flat: true, col: '#ff8a1c', id: 2, rim: 0 });
  S.recess(sdPoly([[-.26, .46], [.255, .46], [.255, .585], [-.26, .585]], .01), true, .02, '#c99f00', .1, .4); plate(S, .523, -1.918, true); S.recess(sdPoly([[-.45, .22], [.45, .22], [.42, .31], [-.42, .31]], .01), true, .05, '#0b0c0d', 0, .8);
  let b = S.body(); if (!S.lod) { const side = f => (x, y, z, u, v, nx) => nx < .3 || v > 2 ? .2 : f(z, y), add = f => bag.trim.add(seam(b, f, .006, .0015, S.hq ? 1 : 0), '#0a0a08', 0, .8); add(side(sdPoly([[.80, .25], [.56, .26], [.62, .94], [.60, 1.2], [-.52, 1.2], [-.54, .30], [-.48, .25]], .012))); add((x, y, z, u, v) => v < 2 ? .2 : Math.max(Math.abs(x) - .64, z - 1.76, .80 - z)); add((x, y, z, u, v, nx, ny, nz) => nz > -.3 || v > 2 ? .2 : Math.max(.44 - y, Math.abs(x) - .575));
    bag.paint.add(rbox(S.sideX(.86, -.36) + .010, .86, -.36, .012, .014, .085, .010), '#ffffff'); bag.trim.add(rbox(S.sideX(.50, .1) + .004, .50, .02, .010, .018, .62, .008), '#e8b900', 0, .35); }
  tail(S, { split: .425, arch: -1.56, strip: [.335, .385], pin: '#e8391f', bar: [.612, .25], barCol: '#17181b', badge: .80, text: [['PIP', .50, .80, .050], ['1.6 S', -.31, .80, .042]], sensors: .30, tow: [-.52, .275], fuel: [-1.40, .82] });
  bag.paint.add(b, '#ffffff'); cabin(S, d, q); interior(S, d); mirror(S, .765, 1.03, .50, 'paint');
  if (stk('wing')) { bag.paint.add(extrudeX(airfoil(-1.36, 1.372, .26, .05, -.05), -.56, .56, { bow: .035, sweep: .03 }), '#ffffff', 0, 0, 0, false); bag.lamp.add(rbox(0, 1.352, -1.612, .10, .008, .006, .003), '#e01010', 0, .3, 1, false); }
  if (stk('front')) { bag.trim.add(ringStrip(d.body.plan, [[-.10, .165], [.04, .165], [.048, .174], [.04, .182], [-.10, .185]], 0, .98), PLA, 0, .5); } if (stk('skirts')) { bag.paint.add(rbox(.812, .19, 0, .026, .032, .74, .02), '#ffffff'); } if (!S.lod) { for (const x of [-.30, .20]) bag.trim.add(rbox(x, .985, .89, .25, .006, .008, .004, { rz: .03, ry: -.12 }), BLK, 0, .6, 0, false); bag.trim.add(rbox(-.22, 1.52, -.02, .004, .13, .004, .003, { rx: -.5 }), BLK, 0, .5, 0, false); }
  if (stk('exhaust')) { pipe(bag, .42, .235, -1.93, .042, .2, false); } return fin(S, d, { exhaust: [[.42, .235, -1.96]] });
};
B.marshal = q => {
  const d = { wheel: { zf: 1.47, zr: -1.39, r: .330, rr: .345, arch: .392, archR: .400, track: .775, w: .225, wr: .285 }, flareF: .020, flareR: .040, flareW: .12,
    body: { rnd: .22, plan: [[0, 2.44], [.45, 2.43], [.76, 2.37], [.865, 2.22], [.90, 1.8], [.912, 1.0], [.905, .2], [.910, -.6], [.935, -1.35], [.915, -1.95], [.85, -2.33], [.70, -2.46], [.40, -2.50], [0, -2.51]],
      secs: [
        { at: [0, 2.44], s: [[-.34, .24], [-.10, .235], [-.06, .28], [-.05, .42], [-.035, .50], [0, .52], [.012, .62], [0, .735], [-.09, .775]] },
        { at: [.76, 2.37], s: [[-.34, .24], [-.10, .235], [-.06, .28], [-.05, .42], [-.035, .50], [0, .52], [.012, .62], [0, .74], [-.08, .785]] },
        { at: [.90, 1.75], s: [[-.28, .20], [-.06, .20], [-.02, .25], [-.01, .40], [-.004, .52], [0, .62], [-.004, .72], [-.022, .805], [-.10, .845]] },
        { at: [.905, .5], s: [[-.28, .19], [-.06, .19], [-.02, .23], [-.020, .32], [-.012, .50], [0, .62], [-.010, .73], [-.040, .835], [-.105, .875]] },
        { at: [.910, -.5], s: [[-.28, .19], [-.06, .19], [-.02, .23], [-.024, .32], [-.012, .50], [0, .62], [-.008, .75], [-.045, .860], [-.120, .905]] },
        { at: [.935, -1.35], s: [[-.28, .20], [-.06, .20], [-.02, .25], [-.02, .38], [-.008, .52], [0, .66], [-.006, .80], [-.045, .905], [-.150, .955]] },
        { at: [.85, -2.33], s: [[-.30, .27], [-.08, .27], [-.05, .31], [-.05, .42], [-.03, .52], [0, .56], [-.004, .74], [-.03, .86], [-.12, .905]] },
        { at: [0, -2.51], s: [[-.30, .28], [-.08, .28], [-.05, .32], [-.05, .42], [-.03, .52], [0, .56], [-.012, .74], [-.03, .86], [-.12, .905]] }],
      centre: [[2.36, .775], [2.1, .80], [1.6, .845], [.9, .905], [.5, .92], [0, .92], [-1.5, .95], [-2.0, .945], [-2.4, .905]], crown: 3.0, bumps: [{ x: .24, z: 1.32, rx: .15, rz: .55, h: .045 }, { x: -.24, z: 1.32, rx: .15, rz: .55, h: .045 }] },
    cabin: { base: [[0, .78], [.44, .73], [.68, .56], [.775, .26], [.785, -.1], [.775, -.7], [.745, -1.20], [.68, -1.62], [.42, -1.86], [0, -1.92]], roof: [[0, .10], [.36, .075], [.52, .0], [.570, -.16], [.578, -.35], [.572, -.62], [.550, -.86], [.500, -1.02], [.32, -1.10], [0, -1.12]],
      yb: .885, yr: [[.1, 1.262], [-.3, 1.292], [-1.12, 1.252]], crownY: [[.1, 1.264], [-.06, 1.300], [-.4, 1.332], [-.9, 1.300], [-1.12, 1.254]], bulge: .030, aPillar: [.68, .56], cPillar: [.66, -1.68], trimRing: .014, rearIn: .06, rearT: [.10, .92],
      dlo: [[.44, .945], [.0, 1.205], [-.12, 1.232], [-.86, 1.222], [-1.16, 1.06], [-1.30, .955], [-1.24, .940]], windows: [[[.37, .955], [-.005, 1.186], [-.12, 1.214], [-.50, 1.218], [-.52, .955]], [[-.58, .955], [-.565, 1.217], [-.85, 1.204], [-1.13, 1.045], [-1.25, .962]]] },
    interior: { y: .40, z: -.26, dash: .38, rear: -1.02, col: '#17171a', accent: '#232327', helmet: '#c9ccd1', suit: '#5b2230' } };
  const { S, bag } = buildShell(d, q), L = S.lamp;
  // full-width blacked-out grille with paired round lamps, chrome wraparound bumpers
  S.recess(sdPoly([[-.95, .545], [.80, .545], [.80, .705], [-.95, .705]], .018), false, .055, '#08080a', .1, .7); if (!S.lod) for (const y of [.565, .59, .615, .64, .665, .69]) bag.trim.add(rbox(0, y, 2.402, .47, .004, .008, .002), '#2c2e33', .6, .4, 0, false); bag.trim.add(rbox(0, .625, 2.41, .018, .08, .006, .004), '#8a8d92', 1, .3, 0, false);
  for (const s of [.60, .755]) { const p = S.at(s, .625), z = p.z - .012; bag.trim.add(torus(p.x, .625, z, .071, .010, 'z'), CHR, 1, .1); bag.trim.add(lathe([[.001, -.05], [.045, -.035], [.066, .0]], 22).map((x, y, zz) => [p.x + zz, .625 + y, z + x]).normals(1e-4).flip(), CHR, .6, .15); bag.trim.add(lathe([[.001, -.05], [.045, -.035], [.066, .0]], 22).map((x, y, zz) => [p.x + zz, .625 + y, z + x]).normals(1e-4), CHR, .6, .15); bag.lamp.add(ellipsoid(p.x, .625, z - .02, .034, .034, .02), '#ffffff', 0, .2, 0); bag.glass.add(ellipsoid(p.x, .625, z + .002, .066, .066, .020), '#e6edf2', 0, .03, .14); }
  const bump = [[-.05, .345], [.045, .350], [.062, .375], [.066, .43], [.055, .485], [.03, .505], [-.05, .505]]; bag.trim.add(ringStrip(d.body.plan, bump, 0, 1.30, { n: 46 }), CHR, 1, .11); bag.trim.add(ringStrip(d.body.plan, bump, 0, 1.30, { n: 46, rear: true, y: .03 }), CHR, 1, .11);
  L(sdBox(1.18, .60, .045, .024, .008), false, { flat: true, col: '#ff8a1c', id: 2 }); L(sdBox(.62, .29, .07, .028, .008), false, { flat: true, col: '#ffb050', id: 4 });
  L(sdPoly([[.12, .60], [.80, .60], [.80, .735], [.12, .735]], .010), true, { flat: true, col: '#d81414', id: 1, rim: .012 }); L(sdPoly([[.02, .62], [.10, .62], [.10, .715], [.02, .715]], .004), true, { flat: true, col: '#d9dbdf', id: 3 }); plate(S, .40, -2.575, true);
  let b = S.body(); if (!S.lod) { const side = f => (x, y, z, u, v, nx) => nx < .3 || v > 2 ? .2 : f(z, y), add = f => bag.trim.add(seam(b, f, .006, .0015, S.hq ? 1 : 0), '#08040a', 0, .8); add(side(sdPoly([[.68, .26], [.55, .27], [.58, 1.2], [-.54, 1.2], [-.56, .30], [-.50, .26]], .012))); add((x, y, z, u, v) => v < 2 ? .2 : Math.max(Math.abs(x) - .74, z - 2.28, .82 - z)); add((x, y, z, u, v) => v < 2 ? .2 : Math.max(Math.abs(x) - .70, -2.33 - z, z + 1.98));
    for (const z of [.80, .88, .96]) bag.trim.add(rbox(S.sideX(.60, z) + .004, .60, z, .006, .075, .014, .005), CHR, 1, .15); bag.trim.add(rbox(S.sideX(.76, -.40) + .012, .76, -.40, .010, .010, .075, .008), CHR, 1, .12);
    for (const x of [.24]) { bag.trim.add(rbox(x, .905, 1.62, .115, .020, .012, .01), '#060607', 0, .9); } }
  tail(S, { lid: [.70, .765, -1.98], lock: [0, .775], badge: .835, text: [['MARSHAL', .60, .84, .042], ['V8', -.46, .84, .050]], fuel: [-1.55, .80] });
  bag.paint.add(b, '#ffffff'); cabin(S, d, q); interior(S, d); mirror(S, .78, .965, .46, CHR); if (stk('skirts')) { bag.trim.add(rbox(.892, .205, .02, .020, .022, .92, .012), CHR, 1, .15); } 
  if (stk('wing')) { bag.paint.add(extrudeX([[-2.24, .930], [-2.33, .955], [-2.42, .985], [-2.44, .975], [-2.40, .905], [-2.30, .900]], -.72, .72, { bow: .02 }), '#ffffff', 0, 0, 0, false); } if (!S.lod) for (const x of [-.32, .24]) bag.trim.add(rbox(x, .935, .74, .27, .006, .008, .004, { rz: .02, ry: -.10 }), CHR, .8, .3, 0, false);
  if (stk('exhaust')) { pipe(bag, .56, .245, -2.52, .044, .25); } return fin(S, d, { exhaust: [[.56, .245, -2.55], [-.56, .245, -2.55]] });
};
B.kestrel = q => {
  const d = { wheel: { zf: 1.32, zr: -1.36, r: .340, arch: .400, track: .775, w: .230 }, flareF: .035, flareR: .040, archTrim: .055,
    body: { plan: [[0, 2.10], [.44, 2.085], [.70, 1.99], [.81, 1.82], [.855, 1.48], [.876, .8], [.880, 0], [.880, -.9], [.872, -1.6], [.835, -2.05], [.70, -2.24], [.4, -2.30], [0, -2.315]],
      secs: [
        { at: [0, 2.10], s: [[-.32, .235], [-.03, .23], [.02, .27], [.034, .44], [.024, .555], [-.02, .585], [-.03, .72], [-.08, .815], [-.20, .85]] },
        { at: [.70, 1.99], s: [[-.32, .235], [-.03, .23], [.02, .27], [.030, .44], [.018, .555], [-.02, .585], [-.03, .73], [-.08, .82], [-.17, .862]] },
        { at: [.855, 1.45], s: [[-.28, .235], [-.03, .235], [.004, .28], [0, .44], [.002, .55], [0, .64], [-.006, .77], [-.03, .875], [-.10, .925]] },
        { at: [.878, .6], s: [[-.28, .225], [-.03, .225], [.006, .26], [-.014, .34], [-.010, .52], [0, .62], [-.004, .81], [-.022, .925], [-.080, .975]] },
        { at: [.880, -1.0], s: [[-.28, .225], [-.03, .225], [.006, .26], [-.014, .34], [-.010, .52], [0, .62], [-.002, .83], [-.020, .945], [-.080, .995]] },
        { at: [.835, -2.05], s: [[-.28, .27], [-.03, .27], [.008, .31], [.012, .46], [.008, .56], [-.006, .62], [-.010, .84], [-.03, .96], [-.09, 1.01]] },
        { at: [0, -2.315], s: [[-.28, .28], [-.03, .275], [.022, .31], [.030, .48], [.016, .57], [-.02, .60], [-.030, .84], [-.045, .96], [-.10, 1.01]] }],
      centre: [[1.90, .85], [1.7, .878], [1.35, .925], [1.0, .975], [.75, 1.0], [0, 1.01], [-1.8, 1.01], [-2.22, 1.01]], crown: 2.8, bumps: [{ x: 0, z: 1.38, rx: .26, rz: .30, h: .028 }] },
    cabin: { base: [[0, .98], [.43, .92], [.66, .74], [.762, .42], [.782, 0], [.782, -.8], [.778, -1.5], [.74, -1.92], [.60, -2.08], [.34, -2.14], [0, -2.15]], roof: [[0, .20], [.36, .17], [.53, .08], [.585, -.10], [.600, -.3], [.604, -.95], [.600, -1.5], [.575, -1.74], [.45, -1.83], [.27, -1.86], [0, -1.865]],
      yb: .965, yr: [[.2, 1.418], [-.4, 1.452], [-1.86, 1.412]], crownY: [[.2, 1.420], [.02, 1.462], [-.4, 1.490], [-1.6, 1.468], [-1.865, 1.414]], bulge: .022, aPillar: [.66, .74], cPillar: [.655, -2.03], rearIn: .035, rearT: [.12, .90],
      dlo: [[.58, 1.025], [.09, 1.360], [-.08, 1.385], [-1.52, 1.378], [-1.72, 1.330], [-1.86, 1.05], [-1.80, 1.020]], windows: [[[.51, 1.040], [.085, 1.336], [-.06, 1.362], [-.28, 1.366], [-.295, 1.040]], [[-.365, 1.040], [-.355, 1.366], [-1.00, 1.362], [-1.045, 1.040]], [[-1.115, 1.040], [-1.07, 1.361], [-1.51, 1.354], [-1.695, 1.312], [-1.825, 1.060], [-1.79, 1.040]]] },
    interior: { y: .49, z: -.12, dash: .62, rear: -1.0, col: '#1d1e22', accent: '#a31f1a', helmet: '#d9250f', suit: '#e9e7e0' } };
  const { S, bag } = buildShell(d, q), L = S.lamp;
  S.recess(sdPoly([[-.36, .635], [.345, .635], [.335, .745], [-.36, .745]], .008), false, .05, '#08090a', .1, .6); for (const y of [.665, .695, .725]) bag.trim.add(rbox(0, y, 2.07, .34, .006, .008, .004), '#22252a', .3, .4, 0, false); bag.trim.add(ellipsoid(0, .69, 2.085, .034, .022, .008), CHR, 1, .15, 0, false);
  L(sdPoly([[.40, .635], [.75, .63], [.90, .655], [.875, .765], [.42, .755]], .010), false, { bulbs: [[.50, .695, .046], [.64, .695, .046], [.80, .70, .034, '#ff8a1c', 2]], depth: .065 });
  S.recess(sdPoly([[-.40, .30], [.38, .30], [.40, .50], [-.40, .50]], .015), false, .07, '#0a0b0c', 0, .8); grid(S, -.38, .38, .305, .495, 2.055, 20, 7);
  L(sdCirc(.60, .425, .090), false, { bulbs: [[.60, .425, .060]], depth: .05, id: 4, rim: .014 });
  L(sdPoly([[.60, .665], [.93, .665], [.92, .985], [.72, .985], [.70, .80], [.60, .80]], .010), true, { flat: true, col: '#e01818', id: 1, rim: .010 }); L(sdPoly([[.42, .665], [.575, .665], [.575, .79], [.42, .79]], .006), true, { flat: true, col: '#d9dbdf', id: 3 }); S.recess(sdPoly([[-.27, .655], [.265, .655], [.265, .79], [-.27, .79]], .01), true, .02, '#b9b7b0', .1, .4); plate(S, .72, -2.292, true);
  let b = S.body(); if (!S.lod) { const side = f => (x, y, z, u, v, nx) => nx < .3 || v > 2 ? .2 : f(z, y), add = f => bag.trim.add(seam(b, f, .006, .0015, S.hq ? 1 : 0), '#15151a', 0, .8); add(side(sdPoly([[.86, .30], [.63, .31], [.70, .98], [.70, 1.3], [-.33, 1.3], [-.34, .30]], .012))); add(side(sdPoly([[-.34, .30], [-.33, 1.3], [-1.09, 1.3], [-1.06, .92], [-.92, .70], [-.84, .30]], .012))); add((x, y, z, u, v) => v < 2 ? .2 : Math.max(Math.abs(x) - .70, z - 1.92, .88 - z)); add((x, y, z, u, v, nx, ny, nz) => nz > -.3 || v > 2 ? .2 : Math.max(.56 - y, Math.abs(x) - .60));
    for (const z of [-.20, -.95]) bag.trim.add(rbox(S.sideX(.88, z) + .010, .88, z, .012, .014, .085, .010), PLA, 0, .5); 
    if (stk('hood')) { for (const x of [.40]) { bag.trim.add(rbox(x, .957, 1.30, .11, .010, .085, .008, { rx: .10 }), '#0a0a0b', 0, .8); for (const o of [-.03, 0, .03]) bag.trim.add(rbox(x, .966, 1.30 + o, .10, .004, .006, .002, { rx: .5 }), '#2a2b2e', 0, .6); } bag.trim.add(rbox(0, .985, 1.36, .20, .014, .10, .012, { rx: .1 }), '#0a0a0b', 0, .8, 0, false); bag.paint.add(rbox(0, 1.006, 1.33, .21, .014, .10, .012, { rx: .07 }), '#ffffff', 0, 0, 0, false); } }
  tail(S, { split: .548, arch: -1.62, strip: [.435, .505], valance: .335, bar: [.815, .27], barCol: '#17181b', badge: .905, text: [['KESTREL', .52, .905, .036, '#1a1b1f'], ['X-R6', -.32, .905, .036, '#c22a1e']], sensors: .395, tow: [-.42, .37], fuel: [-1.52, .86] });
  bag.paint.add(b, '#ffffff'); cabin(S, d, q); interior(S, d); mirror(S, .805, 1.06, .58, PLA, 1.1);
  // roof intake, rails, lip, cladding, mud flaps
  if (stk('roof')) { bag.paint.add(rbox(0, 1.522, -.16, .20, .040, .19, .035, { tx: .86, tz: .7 }), '#ffffff', 0, 0, 0, false); bag.trim.add(rbox(0, 1.518, .022, .155, .020, .012, .01), '#050506', 0, .9, 0, false); if (!S.lod) bag.trim.add(rbox(0, 1.518, .030, .004, .022, .012, .003), PLA, 0, .6, 0, false); }
  if (stk('roof')) { bag.trim.add(rbox(.555, 1.500, -1.08, .016, .013, .66, .012), '#16171a', .2, .4); for (const z of [-.46, -1.08, -1.70]) bag.trim.add(rbox(.555, 1.475, z, .014, .026, .035, .010), '#16171a', .2, .4); }
  if (stk('wing')) { bag.paint.add(extrudeX(airfoil(-1.80, 1.452, .25, .045, -.04), -.58, .58, { bow: .03 }), '#ffffff', 0, 0, 0, false); } const clad = [[-.06, .215], [.030, .220], [.040, .25], [.036, .295], [-.02, .30]]; bag.trim.add(ringStrip(d.body.plan, clad, 0, 1.16, { n: 40 }), PLA, 0, .6); bag.trim.add(ringStrip(d.body.plan, clad, 0, 1.05, { n: 40, rear: true, y: .03 }), PLA, 0, .6); bag.trim.add(rbox(.868, .262, -.02, .030, .050, .90, .02), PLA, 0, .6);
  for (const z of [-1.80]) bag.trim.add(rbox(.795, .225, z, .115, .115, .006, .005), '#101113', 0, .8); bag.trim.add(rbox(.795, .235, .87, .10, .10, .006, .005), '#101113', 0, .8); if (!S.lod) for (const x of [-.32, .22]) bag.trim.add(rbox(x, 1.03, .955, .27, .006, .008, .004, { rz: .03, ry: -.12 }), BLK, 0, .6, 0, false);
  if (stk('exhaust')) { pipe(bag, .54, .315, -2.33, .050, .2, false); } return fin(S, d, { exhaust: [[.54, .315, -2.36]] });
};
B.vela = q => {
  const d = { wheel: { zf: 1.30, zr: -1.30, r: .325, rr: .340, arch: .378, archR: .395, track: .795, w: .225, wr: .275 }, flareF: .018, flareR: .024, flareW: .14,
    body: { rnd: .33, plan: [[0, 2.15], [.36, 2.11], [.64, 1.97], [.82, 1.72], [.895, 1.35], [.900, .85], [.878, .2], [.900, -.45], [.948, -1.15], [.945, -1.62], [.86, -1.98], [.62, -2.13], [.3, -2.18], [0, -2.19]],
      secs: [
        { at: [0, 2.15], s: [[-.36, .135], [-.03, .13], [.01, .155], [.015, .28], [0, .38], [-.04, .46], [-.12, .53], [-.24, .585], [-.42, .635]] },
        { at: [.64, 1.97], s: [[-.34, .135], [-.03, .13], [.01, .155], [.012, .28], [0, .38], [-.04, .47], [-.11, .56], [-.20, .635], [-.31, .690]] },
        { at: [.895, 1.32], s: [[-.30, .14], [-.05, .14], [-.004, .17], [-.004, .34], [0, .46], [-.006, .58], [-.03, .695], [-.09, .785], [-.185, .825]] },
        { at: [.885, .35], s: [[-.30, .135], [-.05, .135], [.012, .165], [.002, .24], [-.022, .40], [-.006, .55], [0, .66], [-.030, .755], [-.10, .800]] },
        { at: [.905, -.55], s: [[-.30, .135], [-.05, .135], [.012, .165], [-.010, .24], [-.03, .40], [-.004, .56], [0, .68], [-.040, .790], [-.125, .840]] },
        { at: [.948, -1.28], s: [[-.30, .15], [-.05, .15], [0, .18], [0, .36], [.002, .50], [-.006, .64], [-.034, .775], [-.11, .875], [-.235, .925]] },
        { at: [.82, -2.02], s: [[-.32, .20], [-.05, .20], [-.01, .23], [-.02, .36], [-.02, .48], [0, .58], [-.01, .72], [-.05, .81], [-.16, .860]] },
        { at: [0, -2.19], s: [[-.32, .22], [-.06, .22], [-.02, .25], [-.03, .36], [-.03, .50], [0, .58], [-.01, .72], [-.04, .81], [-.15, .852]] }],
      centre: [[1.73, .635], [1.5, .665], [1.2, .705], [.95, .75], [.7, .79], [0, .82], [-.8, .87], [-1.5, .86], [-2.04, .852]], crown: 2.0, bumps: [{ x: 0, z: 1.25, rx: .28, rz: .5, h: -.030 }] },
    cabin: { base: [[0, 1.02], [.38, .94], [.60, .74], [.70, .42], [.725, .10], [.715, -.35], [.665, -.78], [.54, -1.18], [.32, -1.42], [0, -1.50]], roof: [[0, .10], [.30, .075], [.455, .0], [.520, -.13], [.532, -.28], [.520, -.42], [.480, -.55], [.38, -.66], [.22, -.71], [0, -.725]],
      yb: .785, yr: [[.1, 1.118], [-.3, 1.146], [-.72, 1.112]], crownY: [[.1, 1.120], [-.06, 1.156], [-.3, 1.172], [-.55, 1.152], [-.725, 1.114]], bulge: .036, aPillar: [.60, .74], cPillar: [.60, -1.02], rearIn: .10, rearT: [.16, .90],
      dlo: [[.52, .835], [.06, 1.055], [-.10, 1.090], [-.34, 1.078], [-.62, .955], [-.76, .840], [-.70, .825]], windows: [[[.45, .847], [.055, 1.036], [-.10, 1.070], [-.335, 1.060], [-.60, .940], [-.715, .847]]] },
    interior: { y: .205, z: -.10, dash: .56, col: '#8a5a32', accent: '#6d4323', helmet: '#eceff2', suit: '#1d1f26', w: .92 } };
  const { S, bag } = buildShell(d, q), L = S.lamp;
  S.recess(sdPoly([[-.30, .20], [.30, .20], [.34, .325], [.20, .345], [-.20, .345]], .012), false, .08, '#090a0b', 0, .8); S.recess(sdPoly([[.40, .195], [.80, .205], [.86, .335], [.42, .325]], .014), false, .08, '#090a0b', 0, .8); grid(S, -.30, .30, .20, .34, 2.085, 26, 8); 
  L(sdPoly([[.44, .372], [.80, .392], [.80, .412], [.44, .396]], .005), false, { flat: true, col: '#ffab2e', id: 2, rim: .004 });
  { const g = sdPoly([[1.62, .44], [1.30, .60], [1.36, .72], [1.70, .74], [1.88, .66], [1.90, .56]], .012); // swept-back lamps on the wing tops, in plan (z,x)
    const pf = pad => (x, y, z, u, v) => y < .45 || z < 1.0 || y < .3 ? 1 : sdPoly([[1.86, .36], [1.52, .50], [1.30, .60], [1.33, .70], [1.56, .72], [1.80, .60]], .012 - pad)(z, x); const c = S.carve(pf(-.008)), k = c.in.cut(pf(0), 1); bag.trim.add(k.out.clone(), BLK, 0, .4); const off = p => [p[0] - .01, p[1] - .055, p[2] - .03]; bag.trim.add(k.in.clone().map((x, y, z) => off([x, y, z])), '#1a1c20', .6, .3); if (!S.lod) bag.trim.add(wall(k.edge, off), '#2a2c30', .6, .3); bag.glass.add(k.in.clone().push(.001), '#cfdbe4', 0, .03, .16); for (const [x, y, z, r] of [[.515, .575, 1.72, .036], [.585, .625, 1.58, .036], [.635, .670, 1.45, .034]]) { bag.lamp.add(ellipsoid(x, y, z, r, r, r * .6), '#ffffff', 0, .2, 0); bag.trim.add(torus(x, y, z, r * 1.15, .005, 'z'), CHR, 1, .15); } }
  L(sdCirc(.42, .665, .066), true, { flat: true, col: '#e01818', id: 1, rim: .010 }); L(sdCirc(.62, .665, .066), true, { flat: true, col: '#e01818', id: 1, rim: .010 }); L(sdCirc(.42, .665, .024), true, { flat: true, col: '#d9dbdf', id: 3, rim: .004 }); S.recess(sdPoly([[-.60, .22], [.60, .22], [.70, .40], [.30, .46], [-.30, .46]], .012), true, .07, '#0a0b0c', 0, .8); plate(S, .40, -2.17, true);
  // side intake behind the door
  { const f = (x, y, z, u, v, nx) => nx < .2 || v > 2 ? 1 : sdPoly([[-.47, .30], [-.40, .46], [-.46, .62], [-.62, .735], [-.74, .70], [-.80, .52], [-.74, .33], [-.62, .27]], .012)(z, y); const c = S.carve(f), off = p => [p[0] - .10, p[1], p[2] + .02]; bag.trim.add(c.in.clone().map((x, y, z) => off([x, y, z])), '#070708', 0, .9); if (!S.lod) { bag.trim.add(wall(c.edge, off), '#101114', 0, .6); for (const y of [.38, .47, .56, .64]) bag.trim.add(rbox(S.sideX(.5, -.6) - .05, y, -.60, .010, .005, .13, .004), '#26282c', .3, .5); } }
  let b = S.body(); if (!S.lod) { const side = f => (x, y, z, u, v, nx) => nx < .25 || v > 2 ? .2 : f(z, y), add = f => bag.trim.add(seam(b, f, .005, .0015, S.hq ? 1 : 0), '#111216', 0, .8); add(side(sdPoly([[.78, .22], [.56, .22], [.60, 1.0], [-.36, 1.0], [-.40, .60], [-.32, .45], [-.38, .22]], .012))); add((x, y, z, u, v) => v < 2 ? .2 : Math.max(Math.abs(x) - lerp(.34, .56, clamp((1.7 - z) / .7, 0, 1)), z - 1.66, 1.05 - z)); add((x, y, z, u, v) => v < 2 ? .2 : Math.max(Math.abs(x) - .60, -1.98 - z, z + .80)); bag.trim.add(rbox(S.sideX(.70, -.28) + .004, .70, -.28, .006, .008, .06, .005), '#2a2c30', .5, .3); }
  tail(S, { split: .485, arch: -1.62, badge: .76, text: [['VELA', .13, .60, .050], ], sensors: .52, tow: [-.66, .40], fuel: [-1.30, .72] });
  bag.paint.add(b, '#ffffff'); cabin(S, d, q); interior(S, d); mirror(S, .765, .90, .56, 'paint', .9);
  if (!S.lod) for (let i = 0; i < 5; i++) bag.trim.add(rbox(0, .925 - i * .012, -1.18 - i * .13, .40 - i * .025, .006, .045, .004, { rx: -.22 }), '#14151a', .3, .5, 0, false);
  const lip = [[-.14, .105], [.045, .105], [.052, .114], [.045, .122], [-.14, .128]]; if (stk('front')) { bag.trim.add(ringStrip(d.body.plan, lip, 0, 1.22, { n: 40 }), CAR, .3, .35); } if (stk('skirts')) { bag.trim.add(rbox(.885, .128, -.02, .055, .014, .86, .012), CAR, .3, .35); } if (stk('rear')) { for (const x of [0, .18, .36, .52]) bag.trim.add(rbox(x, .185, -2.00, .008, .06, .17, .006), CAR, .3, .4, 0, x > 0); }
  if (stk('wing')) { bag.paint.add(extrudeX(airfoil(-2.00, .872, .20, .030, -.22), -.62, .62, { bow: .03, sweep: -.05 }), '#ffffff', 0, 0, 0, false); } if (stk('exhaust')) { for (const x of [.07, .19]) pipe(bag, x, .30, -2.17, .048, .2); } return fin(S, d, { exhaust: [[.13, .30, -2.22], [-.13, .30, -2.22]] });
};
B.comet = q => {
  const d = { wheel: { zf: 1.36, zr: -1.36, r: .335, rr: .350, arch: .388, archR: .405, track: .835, w: .245, wr: .305 }, flareF: .022, flareR: .026, flareW: .13,
    body: { rnd: .27, plan: [[0, 2.28], [.30, 2.23], [.60, 2.08], [.85, 1.86], [.955, 1.45], [.955, .98], [.895, .45], [.900, -.25], [.975, -.95], [1.0, -1.40], [.985, -1.85], [.88, -2.13], [.5, -2.22], [0, -2.24]],
      secs: [
        { at: [0, 2.28], s: [[-.44, .105], [-.10, .10], [-.02, .125], [-.03, .24], [-.03, .33], [.0, .39], [-.06, .45], [-.20, .495], [-.45, .545]] },
        { at: [.60, 2.08], s: [[-.40, .105], [-.08, .10], [-.01, .125], [-.02, .24], [-.03, .33], [0, .40], [-.06, .49], [-.17, .585], [-.29, .650]] },
        { at: [.955, 1.42], s: [[-.32, .11], [-.06, .11], [-.01, .14], [-.01, .30], [0, .42], [-.004, .56], [-.030, .68], [-.10, .775], [-.205, .805]] },
        { at: [.905, .55], s: [[-.32, .105], [-.06, .105], [.03, .135], [.01, .21], [-.09, .38], [-.055, .52], [0, .63], [-.035, .715], [-.13, .745]] },
        { at: [.905, -.30], s: [[-.32, .105], [-.06, .105], [.03, .135], [.01, .21], [-.10, .38], [-.05, .53], [0, .67], [-.045, .765], [-.15, .800]] },
        { at: [1.0, -1.38], s: [[-.34, .12], [-.06, .12], [0, .15], [0, .34], [.002, .50], [-.004, .66], [-.04, .80], [-.13, .885], [-.265, .915]] },
        { at: [.88, -2.13], s: [[-.36, .22], [-.10, .22], [-.05, .25], [-.06, .36], [-.05, .52], [0, .62], [-.01, .76], [-.06, .845], [-.18, .880]] },
        { at: [0, -2.24], s: [[-.36, .24], [-.12, .24], [-.08, .27], [-.08, .38], [-.06, .54], [0, .63], [-.01, .76], [-.05, .835], [-.16, .860]] }],
      centre: [[1.83, .545], [1.6, .575], [1.3, .625], [1.0, .68], [.7, .73], [0, .78], [-.8, .82], [-1.4, .80], [-2.08, .860]], crown: 1.8, bumps: [{ x: 0, z: 1.25, rx: .10, rz: .5, h: .035 }, { x: .40, z: 1.2, rx: .16, rz: .42, h: -.055 }, { x: -.40, z: 1.2, rx: .16, rz: .42, h: -.055 }] },
    cabin: { base: [[0, 1.12], [.34, 1.02], [.55, .78], [.65, .44], [.675, .10], [.655, -.30], [.58, -.72], [.44, -1.12], [.24, -1.45], [0, -1.58]], roof: [[0, .12], [.27, .09], [.41, .0], [.472, -.14], [.480, -.28], [.462, -.42], [.415, -.56], [.32, -.70], [.18, -.78], [0, -.80]],
      yb: .735, yr: [[.12, 1.052], [-.3, 1.082], [-.8, 1.040]], crownY: [[.12, 1.054], [-.06, 1.092], [-.3, 1.112], [-.6, 1.090], [-.80, 1.042]], bulge: .040, aPillar: [.55, .78], cPillar: [.40, -1.18], noRear: true, alpha: .72, tint: '#070a0d',
      dlo: [[.56, .790], [.08, .992], [-.08, 1.030], [-.32, 1.018], [-.56, .910], [-.68, .800], [-.62, .782]], windows: [[[.49, .800], [.075, .974], [-.08, 1.011], [-.315, 1.000], [-.54, .896], [-.64, .800]]] },
    interior: { y: .15, z: -.12, dash: .60, col: '#1b1b1f', accent: '#8c1c14', helmet: '#101114', suit: '#b81f14', w: .82 } };
  const { S, bag } = buildShell(d, q), L = S.lamp;
  S.recess(sdPoly([[-.18, .15], [.16, .15], [.24, .325], [-.24, .325]], .012), false, .10, '#070708', 0, .85); S.recess(sdPoly([[.34, .15], [.92, .165], [1.02, .33], [.80, .365], [.42, .345]], .015), false, .12, '#070708', 0, .85);
  if (!S.lod) for (const s of [.52, .72, .90]) { const p = S.at(s, .25); bag.trim.add(rbox(p.x - .03, .245, p.z - .06, .010, .10, .08, .006, { ry: .4 }), CAR, .3, .35); }
  { const poly = [[1.84, .40], [1.58, .52], [1.34, .66], [1.33, .76], [1.48, .745], [1.78, .52]], pf = pad => (x, y, z, u, v) => y < .40 || z < 1.0 ? 1 : sdPoly(poly, .010 + pad)(z, x); const c = S.carve(pf(.010)), k = c.in.cut(pf(0), 1); bag.trim.add(k.out.clone(), BLK, 0, .4); const off = p => [p[0] - .01, p[1] - .05, p[2] - .03]; bag.trim.add(k.in.clone().map((x, y, z) => off([x, y, z])), '#0c0d10', .6, .3); if (!S.lod) bag.trim.add(wall(k.edge, off), '#1a1b1f', .6, .3); bag.glass.add(k.in.clone().push(.001), '#cfdbe4', 0, .03, .14); for (const [x, y, z] of [[.525, .548, 1.655], [.605, .605, 1.535], [.680, .665, 1.425]]) bag.lamp.add(rbox(x, y, z, .034, .018, .016, .008, { ry: .5, rx: -.3 }), '#ffffff', 0, .2, 0); if (!S.lod) for (let i = 0; i < 6; i++) { const t = i / 5; bag.lamp.add(rbox(lerp(.485, .745, t), lerp(.535, .715, t), lerp(1.76, 1.36, t), .014, .005, .034, .003, { ry: .55, rx: -.35 }), '#e8f2ff', 0, .2, 0); } }
  L(sdPoly([[.34, .655], [1.02, .645], [1.02, .672], [.34, .685]], .004), true, { flat: true, col: '#ff2418', id: 1, rim: .008 }); L(sdPoly([[.40, .585], [.98, .580], [.98, .598], [.40, .603]], .003), true, { flat: true, col: '#ff2418', id: 1, rim: .006 }); S.recess(sdPoly([[-.75, .26], [.75, .26], [.86, .50], [.40, .555], [-.40, .555]], .014), true, .10, '#070708', 0, .85); grid(S, -.6, .6, .40, .53, -2.12, 30, 6); plate(S, .43, -2.20, true); L(sdBox(0, .60, .03, .02, .005), true, { flat: true, col: '#d9dbdf', id: 3 });
  { const f = (x, y, z, u, v, nx) => nx < .1 || v > 2 ? 1 : sdPoly([[-.40, .30], [-.36, .44], [-.44, .62], [-.62, .73], [-.86, .72], [-.92, .52], [-.80, .30], [-.60, .24]], .014)(z, y); const c = S.carve(f), off = p => [p[0] - .16, p[1], p[2] + .03]; bag.trim.add(c.in.clone().map((x, y, z) => off([x, y, z])), '#060607', 0, .9); if (!S.lod) { bag.trim.add(wall(c.edge, off), CAR, .2, .5); for (const y of [.36, .45, .54, .63]) bag.trim.add(rbox(S.sideX(.5, -.7) - .06, y, -.66, .012, .005, .17, .004), '#26282c', .3, .5); } }
  { const f = (x, y, z, u, v) => v < 2 ? 1 : sdPoly([[1.20, .31], [1.04, .34], [1.05, .53], [1.15, .49]], .012)(z, Math.abs(x)); const c = S.carve(f), off = p => [p[0], p[1] - .06, p[2] + .04]; bag.trim.add(c.in.clone().map((x, y, z) => off([x, y, z])), '#060607', 0, .9); if (!S.lod) bag.trim.add(wall(c.edge, off), CAR, .2, .5); }
  let b = S.body(); if (!S.lod) { const side = f => (x, y, z, u, v, nx) => nx < .1 || v > 2 ? .2 : f(z, y), add = f => bag.trim.add(seam(b, f, .005, .0015, S.hq ? 1 : 0), '#160504', 0, .8); add(side(sdPoly([[.86, .20], [.58, .20], [.64, .9], [-.30, .9], [-.32, .60], [-.26, .42], [-.32, .20]], .012))); }
  tail(S, { split: .572, arch: -1.70, badge: .79, text: [['COMET', .145, .735, .044, '#17181b']], tow: [-.70, .42] });
  bag.paint.add(b, '#ffffff'); cabin(S, d, q); interior(S, d); mirror(S, .735, .86, .62, 'paint', .85);
  // flying buttresses, spine fin, wing on swan necks, splitter, blades, diffuser
  const but = new M(); { const A = catmullPts([[.46, 1.045, -.44], [.56, 1.00, -.85], [.66, .945, -1.30], [.74, .90, -1.78]], 8), n = A.length; const g = A.map(([x, y, z], i) => { const w = lerp(.030, .055, i / n), h = lerp(.020, .045, i / n); return [[x - w, y, z], [x - w * .6, y + h * .6, z], [x + w * .6, y + h * .5, z], [x + w, y - h * .3, z], [x + w * .5, y - h, z], [x - w * .7, y - h, z]]; }); for (let i = 0; i < n - 1; i++) for (let j = 0; j < 6; j++) { const k = (j + 1) % 6; but.quad(but.v(...g[i][j]), but.v(...g[i][k]), but.v(...g[i + 1][k]), but.v(...g[i + 1][j])); } but.normals(1e-4); let s = 0; for (let k = 0; k < but.nv; k++) s += but.n[k * 3 + 1] * (but.p[k * 3 + 1] - lerp(1.045, .90, (-.44 - but.p[k * 3 + 2]) / 1.34)); if (s < 0) but.flip(); } bag.paint.add(but, '#ffffff');
  bag.paint.add(extrudeX([[-.62, 1.085], [-1.0, 1.10], [-1.55, 1.24], [-1.86, 1.26], [-1.80, .86], [-1.0, .84]], -.014, .014), '#ffffff', 0, 0, 0, false);
  if (stk('wing')) { bag.trim.add(extrudeX(airfoil(-1.90, 1.275, .34, .042, .14), -.92, .92, { bow: -.05, sweep: .03 }), CAR, .25, .3, 0, false); bag.trim.add(extrudeX([[-1.86, 1.30], [-1.98, 1.345], [-2.27, 1.40], [-2.30, 1.36], [-2.22, 1.17], [-2.0, 1.20]], .915, .932), CAR, .25, .3); for (const x of [.46]) bag.trim.add(rbox(x, 1.09, -1.98, .014, .20, .085, .012, { rx: -.22 }), CAR, .25, .3); }
  const lip = [[-.30, .085], [.085, .085], [.094, .096], [.085, .104], [-.30, .112]]; if (stk('front')) { bag.trim.add(ringStrip(d.body.plan, lip, 0, 1.30, { n: 44 }), CAR, .3, .35); } if (stk('skirts')) { bag.trim.add(rbox(.925, .105, -.05, .070, .013, .82, .011), CAR, .3, .35); } for (const [x, z, y] of [[.935, 1.80, .30], [.962, 1.72, .20]]) bag.trim.add(rbox(x, y, z, .045, .006, .10, .005, { rz: .25, rx: -.25 }), CAR, .3, .35); if (stk('rear')) { for (const x of [0, .2, .4, .6]) bag.trim.add(rbox(x, .195, -2.02, .008, .075, .22, .006), CAR, .3, .4, 0, x > 0); }
  if (!S.lod) for (let i = 0; i < 6; i++) bag.trim.add(rbox(.20, .99 - i * .030, -.92 - i * .10, .15, .006, .040, .004, { rx: -.3 }), CAR, .3, .4);
  if (stk('exhaust')) { pipe(bag, .085, .60, -2.20, .052, .2); } return fin(S, d, { exhaust: [[.085, .60, -2.26], [-.085, .60, -2.26]] });
};

function fin(S, d, meta) { if (meta) meta.plate = S.plateAt; const { bag } = S, A = d.wheel; S.id = CARID; addMods(S, d, MODS, meta); // floor pan keeps daylight out
  bag.trim.add(rbox(0, .24, 0, .60, .06, (S.L ? 1.9 : 1.9), .04), '#060607', 0, 1, 0, false); if (!S.lod) shade(bag); return { bag, wheel: A, meta }; }

// ------------------------------------------------------------------ wheels (one geometry each; instanced per corner)
export function buildWheel(style, r, w, lod) {
  const b = new Bag(0), hw = w / 2, seg = lod ? 20 : 44, rr = r * style.rim; b.hf = (x, y, z) => (Math.hypot(y, z) - rr) / (r - rr); // outside faces +x
  const tyre = [[rr - .004, hw * .86], [rr + .018, hw * .98], [r - .040, hw * 1.02], [r - .014, hw * .93], [r, hw * .74], [r, 0], [r, -hw * .74], [r - .014, -hw * .93], [r - .040, -hw], [rr, -hw * .9]]; b.add(orient(lathe(tyre, seg)), '#131416', 0, .82, 0, false);
  if (!lod) { for (const x of [-.45, 0, .45]) b.add(orient(lathe([[r + .0008, hw * (x + .035)], [r + .0008, hw * (x - .035)]], seg)), '#070708', 0, .95, 0, false); b.add(orient(lathe([[r * .80, hw * 1.022], [r * .795, hw * 1.024]], seg)), '#3a3b3e', 0, .8, 0, false); }
  const col = style.col, mt = style.metal ?? .85, ro = style.rough ?? .28;
  b.add(orient(lathe([[rr - .002, hw * .86], [rr - .006, hw * .97], [rr - .022, hw * .96], [rr - .030, hw * .80], [rr - .036, -hw * .2], [rr - .02, -hw * .9]], seg), true), style.lip || col, mt, ro * .8, 0, false);
  const face = hw * (style.face ?? .62), hub = r * .20, n = style.n, sp = new M();
  const spoke = (a, w0, w1, off0 = 0, off1 = 0, th = .022) => { const N = lod ? 2 : 5, rows = []; for (let k = 0; k <= N; k++) { const t = k / N, q = lerp(hub * .7, rr - .012, t), ww = lerp(w0, w1, t), an = a + lerp(off0, off1, t), dx = face + (style.dish ?? -.02) * (1 - t) ** 1.5 * 1 + (style.conc ?? 0) * Math.sin(Math.PI * t); const c = Math.cos(an), s = Math.sin(an), P = (o, x) => [x, c * q - s * o, s * q + c * o]; rows.push([P(-ww, dx - th * 1.6), P(-ww * .86, dx - .004), P(-ww * .55, dx + .003), P(ww * .55, dx + .003), P(ww * .86, dx - .004), P(ww, dx - th * 1.6)]); } for (let k = 0; k < N; k++) for (let j = 0; j < 5; j++) sp.quad(sp.v(...rows[k][j]), sp.v(...rows[k + 1][j]), sp.v(...rows[k + 1][j + 1]), sp.v(...rows[k][j + 1])); };
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; if (style.type === 'y') { spoke(a, .026, .012, 0, .20); spoke(a, .026, .012, 0, -.20); } else if (style.type === 'swirl') spoke(a, .030, .022, 0, .55); else if (style.type === 'fan') { spoke(a, .055, .040, 0, .22, .012); } else if (style.type === 'disc') { spoke(a, .070, r * .36, 0, 0, .010); } else if (style.type === 'mesh') { spoke(a, .010, .010, 0, .42, .014); spoke(a, .010, .010, 0, -.42, .014); } else if (style.type === 'split') { spoke(a, .012, .010, .055, .055); spoke(a, .012, .010, -.055, -.055); } else if (style.type === 'twin') { spoke(a, .014, .015, .085, .12); spoke(a, .014, .015, -.085, -.12); } else spoke(a, style.w0 ?? .024, style.w1 ?? .020); }
  sp.normals(); if (sp.n[0] + sp.n[3] + sp.n[6] < 0) sp.flip(); let sx = 0; for (let k = 0; k < sp.n.length; k += 3) sx += sp.n[k]; if (sx < 0) sp.flip(); b.add(sp, style.spokeCol || col, mt, ro, 0, false);
  b.add(orient(lathe([[hub, face - .045], [hub, face - .004], [hub * .8, face + .004], [hub * .45, face + .004], [hub * .42, face + .012], [0.001, face + .014]], lod ? 10 : 24)), style.hubCol || col, mt, ro, 0, false);
  if (!lod) for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .3; b.add(orient(lathe([[.0105, 0], [.0105, .012], [.001, .014]], 6)).map((x, y, z) => [x + face + .002, y + Math.cos(a) * hub * .63, z + Math.sin(a) * hub * .63]), '#7d8288', 1, .3, 0, false); }
  // disc + back plate
  b.add(orient(lathe([[r * .60, -.006], [r * .60, .010], [r * .24, .010], [r * .2, .03]], lod ? 14 : 36)).map((x, y, z) => [x - hw * .15, y, z]), '#6d7075', .9, .35, 2, false); b.add(orient(lathe([[rr - .03, -hw * .45], [.02, -hw * .45]], 18)), '#0a0a0b', 0, .95, 0, false);
  return b;
}
function orient(m, inner = false) { let s = 0; for (let k = 0; k < m.p.length; k += 3) s += m.n[k + 1] * m.p[k + 1] + m.n[k + 2] * m.p[k + 2] + (m.n[k]) * .15; const flat = Math.abs(s) < 1e-6; if (flat) { let x = 0; for (let k = 0; k < m.n.length; k += 3) x += m.n[k]; if (x < 0) m.flip(); return m; } if ((s < 0) !== inner && !(inner && s < 0 === false && false)) m.flip(); return m; }
export function buildCaliper(r, col) { const b = new Bag(), m = new M(); const N = 7; for (let k = 0; k <= N; k++) { const a = -.5 + k / N, c = Math.cos(a), s = Math.sin(a); for (const [q, x] of [[r * .38, .035], [r * .66, .035], [r * .66, -.02], [r * .38, -.02]]) m.v(x, s * q, c * q); } for (let k = 0; k < N; k++) for (let j = 0; j < 4; j++) { const a = k * 4 + j, c = k * 4 + (j + 1) % 4; m.quad(a, a + 4, c + 4, c); } const n = m.normals(); let s = 0; for (let k = 0; k < n.nv; k++) if (n.p[k * 3] > 0) s += n.n[k * 3]; if (s < 0) n.flip(); b.add(n, col, .1, .35, 0, false); return b; }

export const WHEEL_STYLE = {
  alder: { n: 8, rim: .735, col: '#8a5a2b', metal: .75, rough: .30, w0: .020, w1: .017, face: .66, dish: -.022, conc: -.006 },
  pip: { n: 6, rim: .72, col: '#efeee9', metal: .1, rough: .30, w0: .026, w1: .020, face: .66, dish: -.02 },
  marshal: { n: 5, rim: .70, col: '#c9ccd1', metal: 1, rough: .14, w0: .034, w1: .030, face: .40, dish: .01, spokeCol: '#8e9197', lip: '#e6e8ec' },
  kestrel: { n: 10, rim: .70, col: '#26272b', metal: .55, rough: .42, w0: .016, w1: .013, face: .66, dish: -.02 },
  vela: { n: 5, rim: .765, col: '#4b4e54', metal: .9, rough: .24, type: 'twin', face: .72, dish: -.028 },
  comet: { n: 7, rim: .775, col: '#1b1c20', metal: .8, rough: .26, type: 'y', face: .72, dish: -.03 }
};
// Aftermarket wheels: any style on any car
Object.assign(WHEEL_STYLE, {
  classic5: { n: 5, rim: .72, col: '#c9ccd1', metal: .95, rough: .18, w0: .040, w1: .030, face: .55, dish: -.01 }, touge6: { n: 6, rim: .74, col: '#efeee9', metal: .1, rough: .3, w0: .028, w1: .018, face: .66, dish: -.03 }, mesh: { n: 10, rim: .73, col: '#d8b24a', metal: .85, rough: .25, type: 'mesh', face: .55, dish: .0 }, deepdish: { n: 5, rim: .75, col: '#d9dce1', metal: 1, rough: .12, w0: .034, w1: .026, face: .12, dish: 0, lip: '#f2f4f8' }, turbofan: { n: 14, rim: .76, col: '#efeee9', metal: .2, rough: .35, type: 'fan', face: .82, dish: -.01 }, swirl: { n: 7, rim: .75, col: '#4b4e54', metal: .9, rough: .24, type: 'swirl', face: .68, dish: -.025 }, disc: { n: 9, rim: .77, col: '#1b1c20', metal: .6, rough: .35, type: 'disc', face: .84, dish: 0 }, split5: { n: 5, rim: .77, col: '#26272b', metal: .8, rough: .25, type: 'split', face: .72, dish: -.03 }, multi: { n: 16, rim: .75, col: '#8a5a2b', metal: .8, rough: .28, w0: .009, w1: .008, face: .68, dish: -.03 }, rally: { n: 8, rim: .66, col: '#f2f0ea', metal: .05, rough: .35, w0: .034, w1: .036, face: .58, dish: .0 }, tri: { n: 3, rim: .74, col: '#e9e7e0', metal: .1, rough: .3, w0: .050, w1: .046, face: .64, dish: -.01 }, yblade: { n: 6, rim: .78, col: '#4b4e54', metal: .9, rough: .22, type: 'y', face: .74, dish: -.035 }
});
export const CALIPER = { alder: '#c8261c', pip: '#c8261c', marshal: '#3a3b3f', kestrel: '#c8261c', vela: '#f0b400', comet: '#e23a1c' };
export const buildBody = (id, q, mods) => { MODS = mods || {}; CARID = id; const r = (B[id] || B.alder)(q); MODS = {}; return r; };
export { hex, torus as ring, B, buildShell, cabin, interior, mirror, pipe, grid, plate, fin, BLK, RUB, PLA, CHR, CAR };
