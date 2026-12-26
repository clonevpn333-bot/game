// Vela S3: panels cut from the implicit body along shared seam curves.
import { Mesh } from './mesh.js';
import { DIM, shoulderY, fBody, fCabin, fBumpF, fBumpR, off, grad } from './shape.js';
import { panel, ortho, stereo, curve, snap, smoothPts, join, rev, inset, line3, norm } from './panel.js';

export const RED = [.300, .0125, .0155], GREY = [.235, .245, .245], BLK = [.018, .018, .019];
const { zf, zr, axleY, archR: R } = DIM;
export function buildBody(q = 1) {
  const out = [], sM = .034 * q, sm = .0085 * Math.sqrt(q), S = { sMax: sM, sMin: sm, ang: 5.5 * Math.sqrt(q) }, st = .016 * Math.sqrt(q);
  const both = m => { out.push(m); const r = m.mirrored(m.name.replace(/_L$/, '_R')); out.push(r); return [m, r]; };
  const F = fBody, X = (p, s = st) => curve(F, 'x', p, s), Y = (p, s = st) => curve(F, 'y', p, s), ZF = (p, s = st) => curve(F, 'zf', p, s), ZR = (p, s = st) => curve(F, 'zr', p, s);
  const arc = (zc, r, a0, a1, f = F, step = st) => { const n = Math.ceil(Math.abs(a1 - a0) * r / step), o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([zc + Math.cos(a) * r, axleY + Math.sin(a) * r]); } return snap(f, 'x', o); };
  const yS = .285, yBF = .508, yBR = .566, aS = Math.asin((yS - axleY) / R), aBF = Math.asin((yBF - axleY) / R), aBR = Math.asin((yBR - axleY) / R);

  // ---- shared seams (left side)
  const belt = .936;
  const doorF = X([[.60, yS], [.622, .45], [.628, .65], [.612, .82], [.585, belt]]), doorR = X([[-.53, yS], [-.545, .5], [-.55, .75], [-.545, belt]]);
  const CF = [0, .38, 1.12], CD = [-.55, .55, .05], CQ = [0, .62, -1.0], CR = [0, .80, .1];
  const hoodSide = Y([[.708, .672], [.722, .95], [.712, 1.3], [.690, 1.6], [.652, 1.80]]), hoodCorner = hoodSide[hoodSide.length - 1];
  const hoodFrontHalf = Y([[.652, 1.80, 'c'], [.58, 1.838], [.36, 1.884], [0, 1.908]].map(p => p.slice(0, 2)));
  const hoodRearHalf = Y([[0, .800], [.40, .762], [.708, .672]]);
  const mir = c => c.map(p => [-p[0], p[1], p[2]]);
  out.push(panel('hood', 'paint', { ...S, f: F, map: ortho(1), loops: join(hoodSide, hoodFrontHalf, rev(mir(hoodFrontHalf)), rev(mir(hoodSide)), rev(mir(hoodRearHalf)), hoodRearHalf), col: RED }));

  // rows of sample points along the shoulder break and the sill break
  const feat = (z0, z1) => { const n = Math.max(2, Math.round(Math.abs(z1 - z0) / (.022 * q))), rows = []; const row = yf => { const o = []; for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n; o.push([z, yf(z)]); } try { rows.push(snap(F, 'x', o)); } catch (e) {} };
    for (const d of [-.075, -.058, -.045, -.032, -.020, -.010, 0, .010, .022, .036]) row(z => shoulderY(z) + d); for (const d of [-.030, -.015, 0, .015, .030]) row(() => .335 + d); return rows; };
  // fender
  const fendFront = snap(F, CF, smoothPts([[...hoodCorner], [.72, .64, 1.79], [.745, .56, 1.785], [.752, yBF + .004, 1.782]], st));
  const ffEnd = fendFront[fendFront.length - 1], bfTop = snap(F, 'x', smoothPts([[ffEnd[2], ffEnd[1]], [zf + Math.cos(aBF) * R, yBF]], st));
  const cowlSide = snap(F, [0, .55, .62], smoothPts([[...doorF[doorF.length - 1]], [.742, .925, .63], [...hoodSide[0]]], st));
  const archF = arc(zf, R, aBF, Math.PI - aS);
  both(panel('fender_L', 'paint', { ...S, f: F, map: stereo(CF, [1, .25, .1]), loops: join(rev(doorF).reverse(), cowlSide, hoodSide, fendFront, bfTop, archF, X([[zf - R * Math.cos(aS), yS], [.60, yS]])), col: RED, feats: feat(1.70, .5) }));

  // door skin with a recessed handle opening
  const doorBot = X([[-.53, yS], [.60, yS]]), doorTop = X([[.585, belt], [0, belt], [-.545, belt]]);
  const hole = (z0, z1, y0, y1, r) => { const p = []; for (const [cz, cy, a] of [[z1 - r, y1 - r, 0], [z0 + r, y1 - r, 1], [z0 + r, y0 + r, 2], [z1 - r, y0 + r, 3]]) for (let k = 0; k <= 3; k++) { const t = (a + k / 3) * Math.PI / 2; p.push([cz + Math.cos(t) * r, cy + Math.sin(t) * r]); } return snap(F, 'x', p); };
  const handle = hole(-.445, -.300, .742, .796, .014);
  const doorLoop = join(doorF, doorTop, rev(doorR), doorBot);
  const door = panel('door_L', 'paint', { ...S, f: F, map: stereo(CD, [1, 0, 0]), loops: [doorLoop, handle], col: GREY, feats: feat(.68, -.6) }), doorRm = panel('door_R', 'paint', { ...S, f: F, map: stereo(CD, [1, 0, 0]), loops: [doorLoop, handle], col: RED, feats: feat(.68, -.6) }).mirrored('door_R');
  out.push(door, doorRm);

  // cabin side opening: door glass + B pillar + quarter glass
  const aPillar = [[.548, belt + .010], [.30, 1.092], [.045, 1.230]];
  const winTopD = [[.045, 1.230], [-.15, 1.250], [-.545, 1.262]], winTopQ = [[-.545, 1.262], [-.85, 1.256], [-1.10, 1.232]];
  const qRear = [[-1.10, 1.232], [-1.175, 1.200], [-1.262, 1.05], [-1.292, .990], [-1.262, .950], [-1.20, belt + .006]];
  const cA = X(aPillar), cTD = X(winTopD), cTQ = X(winTopQ), cQR = X(qRear), cBQ = X([[-1.20, belt + .006], [-.545, belt]]);
  // windshield + roof seams
  const roofFrontHalf = Y([[0, .040], [.30, .022], [.522, -.030]]), roofSide = Y([[.522, -.030], [.532, -.5], [.528, -1.0], [.505, -1.405]]), roofRearHalf = Y([[0, -1.452], [.30, -1.438], [.505, -1.405]]);
  const wsBase = [.690, .948, .60], wsSide = snap(F, [0, .85, .1], smoothPts([wsBase, [.615, 1.10, .30], [...roofFrontHalf[roofFrontHalf.length - 1]]], st));
  const wsBotHalf = ZF([[0, .948], [.35, .946], [.690, .944]]);
  // rail: A pillar + cantrail (front part), continues seamlessly into the quarter
  const splitZ = -.545, iS = roofSide.findIndex(p => p[2] <= splitZ), roofS1 = [...roofSide.slice(0, iS), ...snap(F, 'y', [[roofSide[iS][0], splitZ]])], roofS2 = [roofS1[roofS1.length - 1], ...roofSide.slice(iS + 1)];
  const cut = snap(F, CR, Array.from({ length: 4 }, (_, k) => { const a = cTD[cTD.length - 1], b = roofS1[roofS1.length - 1]; return a.map((v, i) => v + (b[i] - v) * k / 3); }));
  const atCut = (a, b) => Math.abs(a[2] - splitZ) < 2e-3 && Math.abs(b[2] - splitZ) < 2e-3 && a[1] > 1.2;
  const railFoot = snap(F, [0, .80, .45], smoothPts([[...wsSide[0]], [.735, .940, .585], [...cA[0]]], st));
  both(panel('rail_L', 'paint', { ...S, f: F, map: stereo(CR, [.9, .8, .05]), loops: join(rev(wsSide), railFoot, cA, cTD, cut, rev(roofS1)), col: RED, open: atCut, w: .4 }));
  out.push(panel('roof', 'paint', { ...S, f: F, map: ortho(1), loops: join(roofFrontHalf, roofSide, rev(roofRearHalf), mir(roofRearHalf), rev(mir(roofSide)), rev(mir(roofFrontHalf))), col: RED, w: 1 }));

  // hatch seam (rear projection), lamp notch
  const htTop = roofSide[roofSide.length - 1];
  const hatchSide = snap(F, [0, .85, -1.1], smoothPts([[...htTop], [.560, 1.15, -1.56], [.612, .985, -1.72], [.622, .912, -1.79], [.600, .868, -1.82], [.530, .842, -1.83], [.480, .822, -1.835], [.468, .800, -1.84, 'c']], st));
  const lampTop = snap(F, [.2, .73, -1.15], smoothPts([[.468, .800, -1.84, 'c'], [.62, .800, -1.82], [.74, .799, -1.75], [.80, .797, -1.63], [.812, .785, -1.585, 'c']], st));
  const lampOut = snap(F, [.2, .73, -1.15], smoothPts([[.812, .785, -1.585, 'c'], [.818, .73, -1.592], [.815, .672, -1.61, 'c']], st));
  const lampBot = snap(F, [.2, .73, -1.15], smoothPts([[.815, .672, -1.61, 'c'], [.80, .662, -1.68], [.74, .660, -1.76], [.62, .660, -1.83], [.466, .660, -1.855, 'c']], st));
  const hatchLow = ZR([[.466, .660], [.462, .60], [.452, yBR + .004]]);
  const hatchIn = snap(F, [.2, .73, -1.15], smoothPts([[.468, .800, -1.84], [.467, .73, -1.85], [.466, .660, -1.855]], st));
  const bEnd = hatchLow[hatchLow.length - 1];
  const bumpTopR = snap(F, [0, yBR, -1.25], smoothPts([[...bEnd], [.60, yBR, -1.80], [.74, yBR, -1.73], [.80, yBR, -1.60], [.83, yBR, zr - Math.cos(aBR) * R]], st)).map(p => p);
  const archRr = arc(zr, R, Math.PI - aBR, aS);
  bumpTopR[bumpTopR.length - 1] = archRr[0];
  both(panel('quarter_L', 'paint', { ...S, f: F, map: stereo(CQ, [.85, .15, -.5]), loops: join(doorR, rev(cBQ), rev(cQR), rev(cTQ), cut, roofS2, hatchSide, lampTop, lampOut, lampBot, hatchLow, bumpTopR, archRr, X([[zr + R * Math.cos(aS), yS], [-.53, yS]])), col: RED, open: atCut, feats: feat(-.5, -1.62) }));
  // sill
  const sy = .178, aL = Math.asin((sy - axleY) / R), sill = join(X([[zf - R * Math.cos(aS), yS], [.60, yS], [-.53, yS], [zr + R * Math.cos(aS), yS]]), arc(zr, R, aS, aL), X([[zr + R * Math.cos(aL), sy], [zf - R * Math.cos(aL), sy]]), arc(zf, R, Math.PI - aL, Math.PI - aS));
  both(panel('sill_L', 'paint', { ...S, f: F, map: stereo([0, .3, 0], [1, -.1, 0]), loops: sill, col: RED, gap: .0012 }));

  // hatch: lower skin, black upper frame, glass
  const hU = hatchSide.filter(p => p[1] > .905), hL = hatchSide.filter(p => p[1] <= .905), hSplit = snap(F, 'zr', [[hU[hU.length - 1][0] + .001, .905]])[0];
  const hatchMid = ZR([[0, .905], [.3, .905], [hSplit[0], .905]]);
  const recess = (() => { const l = []; for (const [x0, y0] of []) l.push([x0, y0]); return l; })();
  const lowHalf = join([hSplit], hL, hatchIn, hatchLow), lowBot = ZR([[0, yBR + .004], [.452, yBR + .004]]);
  out.push(panel('hatch', 'paint', { ...S, f: F, map: ortho(2, -1), loops: join(hatchMid, lowHalf, rev(lowBot), mir(lowBot), rev(mir(lowHalf)), rev(mir(hatchMid))), col: RED }));
  const upHalf = join(hU, [hSplit]), hatchUp = join(roofRearHalf, upHalf, rev(hatchMid), mir(hatchMid), rev(mir(upHalf)), rev(mir(roofRearHalf)));
  const hgO = inset(F, hatchUp, .034)(1, F), hgI = inset(F, hatchUp, .034)(1, off(F, -.004));
  out.push(panel('hatchframe', 'trim', { ...S, f: F, map: ortho(2, -1), loops: [hatchUp, hgO[0]], col: BLK, flange: .012 }));
  out.push(panel('hatchglass', 'glass', { ...S, f: off(F, -.004), map: ortho(2, -1), loops: hgI[0], gap: .0008, flange: .004, w: 1, seamR: .10 }));
  // windshield: rubber then glass
  const wsLoop = join(wsBotHalf, wsSide, rev(roofFrontHalf), mir(roofFrontHalf), rev(mir(wsSide)), rev(mir(wsBotHalf)));
  const wsM = stereo([0, .75, -.4], [0, .5, 1]);
  out.push(panel('wsseal', 'rubber', { ...S, f: off(F, -.002), map: wsM, loops: [inset(F, wsLoop, 0)(1, off(F, -.002))[0], inset(F, wsLoop, .014)(1, off(F, -.002))[0]], gap: .0004, flange: .01, col: BLK }));
  out.push(panel('windshield', 'glass', { ...S, f: off(F, -.005), map: wsM, loops: inset(F, wsLoop, .014)(1, off(F, -.005))[0], gap: .0004, flange: .004, w: 1, seamR: .10 }));
  // side glazing: seal ring around the whole opening, black B pillar, two panes
  const sideM = stereo([-.6, .95, -.4], [1, .1, 0]);
  const dG = join(X([[.548, belt + .010], [-.50, belt + .002]]), X([[-.50, belt + .002], [-.505, 1.262]]), rev(X([[.045, 1.230], [-.15, 1.250], [-.505, 1.262]])), rev(cA));
  const qG = join(X([[-.600, belt + .001], [-1.20, belt + .006]]), rev(cQR), rev(X([[-.590, 1.262], [-.85, 1.256], [-1.10, 1.232]])), rev(X([[-.600, belt + .001], [-.590, 1.262]])));
  for (const [nm, lp] of [['doorglass_L', dG], ['quarterglass_L', qG]]) {
    const I = inset(F, lp, .017), fS = off(F, -.0025), fG = off(F, -.0075);
    both(panel(nm.replace('glass', 'seal'), 'rubber', { ...S, f: fS, map: sideM, loops: [inset(F, lp, .001)(1, fS)[0], I(1, fS)[0]], gap: .0004, flange: .010, col: BLK }));
    both(panel(nm, 'glass', { ...S, f: fG, map: sideM, loops: I(1, fG)[0], gap: .0002, flange: .004, w: .6, seamR: .10 }));
  }
  const bp = join(X([[-.50, belt + .001], [-.600, belt + .001]]), X([[-.600, belt + .001], [-.590, 1.262]]), X([[-.590, 1.262], [-.505, 1.262]]), X([[-.505, 1.262], [-.50, belt + .002]]));
  both(panel('bpillar_L', 'trim', { ...S, f: off(F, -.0015), map: sideM, loops: inset(F, bp, 0)(1, off(F, -.0015))[0], gap: .0008, flange: .012, col: BLK }));

  // bumpers: separate shells with deep returns
  const wrap = (f, zc, sgn, pts) => { const c = snap(f, 'x', pts); return c; };
  const bF = fBumpF, bR = fBumpR, aF0 = Math.asin((.505 - axleY) / R), aF1 = Math.asin((.182 - axleY) / (R + .004)), aR0 = Math.asin((.562 - axleY) / R), aR1 = Math.asin((.216 - axleY) / (R + .004));
  const fe = arc(zf, R + .004, aF0, aF1, bF), re = arc(zr, R + .004, Math.PI - aR0, Math.PI - aR1, bR);
  const ring = (f, a, b, y, zc, s) => { const n = Math.ceil(2.6 / (st * 1.4)), o = []; const A = Math.atan2(a[0], (a[2] - zc) * s); for (let i = 0; i <= n; i++) { const t = A - 2 * A * i / n; o.push([Math.sin(t), y(t / A), zc + s * Math.cos(t)]); } return o.map(p => snap(f, [0, p[1], zc], [p])[0]); };
  const fTop = ring(bF, fe[0], 0, () => .505, 1.42, 1), fBot = ring(bF, fe[fe.length - 1], 0, t => .182 + .002 * Math.sin(t * 40) * (Math.abs(t) > .62 && t > 0 ? 1.6 : .3), 1.42, 1);
  const rTop = ring(bR, re[0], 0, () => .562, -1.42, -1), rBot = ring(bR, re[re.length - 1], 0, () => .216, -1.42, -1);
  fTop[0] = fe[0]; fBot[0] = fe[fe.length - 1]; rTop[0] = re[0]; rBot[0] = re[re.length - 1]; const m1 = p => [-p[0], p[1], p[2]]; for (const [c, e] of [[fTop, fe[0]], [fBot, fe[fe.length - 1]], [rTop, re[0]], [rBot, re[re.length - 1]]]) c[c.length - 1] = m1(e);
  const rr = (f, mode, x0, x1, y0, y1, r) => { const p = []; for (const [cx, cy, a] of [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2], [x1 - r, y0 + r, 3]]) for (let k = 0; k <= 4; k++) { const t = (a + k / 4) * Math.PI / 2; p.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .03)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return snap(f, mode, o); };
  const rows = (f, zc, sg, yc, zMin) => [-.030, -.016, -.0085, -.0055, -.003, 0, .003, .0055, .0085, .016, .030].map(d => { const o = []; for (let i = 0; i <= 150 / Math.sqrt(q); i++) { const a = -1.62 + 3.24 * i / (150 / Math.sqrt(q)); const p = snap(f, [0, yc + d, zc], [[Math.sin(a), yc + d, zc + sg * Math.cos(a)]])[0]; if (sg > 0 ? p[2] > zMin : p[2] < zMin) o.push(p); } return o; });
  const intake = rr(bF, 'zf', -.40, .40, .238, .322, .018), sigL = rr(bF, 'zf', .505, .655, .392, .452, .012), towF = rr(bF, 'zf', -.565, -.505, .262, .312, .010);
  out.push(panel('bumper_F', 'plastic', { ...S, f: bF, map: stereo([0, .34, 1.0], [0, 0, 1]), loops: [join(fTop, rev(mir(fe)).reverse(), rev(fBot), rev(fe)), intake, sigL, mir(sigL)], col: BLK, gap: 0, flange: .075, feats: rows(bF, 1.42, 1, .458, 1.50) }));
  const plate = rr(bR, 'zr', -.262, .262, .318, .452, .014);
  out.push(panel('bumper_R', 'plastic', { ...S, f: bR, map: stereo([0, .38, -1.0], [0, 0, -1]), loops: [join(rTop, mir(re), rev(rBot), rev(re)), plate], col: BLK, gap: 0, flange: .075, feats: rows(bR, -1.42, -1, .508, -1.50) }));

  // nose panel between the lamps, lamp openings
  const nzTop = hoodFrontHalf.filter(p => p[0] < .355), hz = Y([[.355, 1.8855]])[0];
  const nTopHalf = [hz, ...nzTop];
  const nIn = snap(F, 'zf', Array.from({ length: 8 }, (_, k) => [.355, hz[1] + (yBF + .006 - hz[1]) * k / 7])); nIn[0] = hz;
  const nBot = ZF([[0, yBF + .006], [.355, yBF + .006]]);
  const slot = rr(F, 'zf', -.330, .330, .545, .598, .012);
  out.push(panel('nose', 'paint', { ...S, f: F, map: ortho(2), loops: [join(rev(nTopHalf), nIn, rev(nBot), mir(nBot), rev(mir(nIn)), mir(nTopHalf)), slot], col: RED }));
  const hoodF2 = hoodFrontHalf.filter(p => p[0] > .3555), lampLoopF = join(hoodF2, [hz], nIn, snap(F, [.2, yBF + .006, 1.3], smoothPts([[...nIn[nIn.length - 1]], [.55, yBF + .006, 1.9], [.70, yBF + .005, 1.83], [...ffEnd]], st)), rev(fendFront));
  const lampLoopR = join(lampTop, lampOut, lampBot, rev(hatchIn));
  return { out, both, F, X, Y, ZF, ZR, S, st, lampLoopF, lampLoopR, arc, slot, intake, sigL, plate, handle, rr, bF, bR, hatchSide, roofSide, inset, mir, handleHole: hole, wsLoop, hatchUp, belt };
}
