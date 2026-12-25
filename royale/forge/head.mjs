import { cap, ell, sph, box, uni, sym, cast, cl, mix, ss, keys, norm, add, sub, mul, mad, cos, sin, abs, min, max, PI, TAU, pow, sqrt, exp, G, grad, spline, hypot, sign, smin, len, lerp } from './lib.mjs';
// Storybook head. Chin at y=0, crown .24, face along +z. Big soft shapes: full cheeks, a round nose, large eyes, a wide mouth.
export const EYE = { c: [.0340, .1150, .0590], r: .0212 }, CEN = [0, .112, -.004];
const L = (a, k = .014) => [sym(a), k];
export function headSDF(o = {}) {
  const e = EYE, sm = o.smile ?? .75, f = uni(
    ell([0, .1500, -.0100], [.0770, .0900, .0960]), [ell([0, .1680, .0270], [.0620, .0560, .0640]), .03],
    [ell([0, .0830, .0160], [.0570, .0840, .0720]), .035],
    L(ell([.0400, .0800 + sm * .003, .0440], [.0230, .0250, .0250]), .030),        // round cheeks
    L(cap([.0560, .085, -.004], [.0455, .040, .004], .0130, .0135), .032), L(cap([.0455, .040, .004], [.0165, .0150, .0640], .0135, .0145), .028),
    [box([0, .0165, .0755], [.0180, .0135, .0160], .0115), .018],                          // small round chin
    [ell([0, .0480, .0640], [.0350, .0300, .0290]), .024],
    [sym(ell([.0345, .1170, .0990], [.0225, .0145, .0215], [0, .30, 0])), .016, -1],
    L(cap([.0100, .1375, .0850], [.0340, .1430, .0790], .0082, .0078), .016), L(cap([.0340, .1430, .0765], [.0540, .1330, .0510], .0075, .0050), .018),
    // nose: soft bridge, round upturned tip
    [cap([0, .1320, .0790], [0, .0980, .0960], .0078, .0078), .018], [ell([0, .0850, .0930], [.0105, .0140, .0150]), .010],
    [ell([0, .0815, .1040], [.0098, .0094, .0102]), .010], L(ell([.0112, .0765, .0940], [.0064, .0068, .0096], [0, -.3, 0]), .007), [cap([0, .0725, .0990], [0, .0640, .0900], .0050, .0045), .008]);
  const lid = sym(sph(e.c, e.r + .0024)), my = .0440, cy = sm * .0045;
  const up = uni(sym(cap([.0050, my + .0046, .0935], [.0270, my + .0010 + cy, .0760], .0043, .0018)), [cap([-.003, my + .0035, .0940], [.003, my + .0035, .0940], .0038), .004]);
  const lo = uni(sym(cap([.0070, my - .0054, .0918], [.0240, my - .0006 + cy, .0765], .0054, .0020)), [cap([-.007, my - .0060, .0920], [.007, my - .0060, .0920], .0054), .004]);
  const phil = cap([0, .0620, .0960], [0, .0520, .0970], .0022, .0030), under = ell([0, .0290, .0925], [.0150, .0040, .0050]), corner = sym(sph([.0300, my + .0012 + cy, .0760], .0035));
  const lidf = sym(cap([.0200, .1300, .0850], [.0490, .1275, .0740], .0010, .0010)), neck = uni(cap([0, -.13, -.034], [0, .070, -.026], .0600, .0530), [sym(cap([.0500, .070, -.020], [.016, -.095, .022], .0120, .0125)), .016]);
  return (x, y, z) => { let d = smin(f(x, y, z), lid(x, y, z), .0055); d += .0014 * (1 - ss(0, .0032, lidf(x, y, z))); d = smin(d, up(x, y, z), .0036); d = smin(d, lo(x, y, z), .0040); d += .0009 * (1 - ss(0, .0032, phil(x, y, z))); d = -smin(-d, under(x, y, z) + .0025, .012); d += (.0003 + .0007 * sm) * (1 - ss(-.002, .0110, corner(x, y, z))); return smin(d, neck(x, y, z), .018); };
}
// op: 1 open, 0 shut. The upper edge comes down to meet the lower one
export const eyeCurve = (s, op = 1, sq = 0) => a => { const c = cos(a * TAU), n = sin(a * TAU), X = c * .0192, k = (c + 1) / 2, tilt = mix(-.0010, .0014, k), up = .0094 * pow(max(0, n), .80) * (1 + .10 * cos(a * TAU + .5)), dn = .0080 * pow(max(0, -n), .90) * (1 + .12 * c) * (1 - sq * .35); const yu = mix(-.0060 * pow(max(0, n), .9), up, op); return [s * (EYE.c[0] + X - (c < 0 ? .0012 * pow(-c, 8) : 0)), EYE.c[1] - .0004 + tilt + (n > 0 ? yu : -dn) - .0012 * pow(max(0, -c), 10)]; };
export const mouthCurve = (op = 0, sm = .5, wd = 1) => a => { const c = cos(a * TAU), n = sin(a * TAU), x = c * .0290 * wd, b = .0438 + sm * .0046 * pow(abs(c), 2.1) - .0008 * G(x, .006) + .0006 * G(abs(x) - .009, .005) + .0011 * sm * c, h = sqrt(max(0, 1 - c * c)); return [x, b + (n > 0 ? (.0003 + op * .004) * h : -(.0003 + op * .014) * h)]; };
const ZE = .080, ZM = .0945, onP = (p, Z) => { const k = (Z - CEN[2]) / (p[2] - CEN[2]); return [CEN[0] + (p[0] - CEN[0]) * k, CEN[1] + (p[1] - CEN[1]) * k]; }, dirOf = (x, y, Z) => norm([x - CEN[0], y - CEN[1], Z - CEN[2]]);
const EO = [.0272, .0200], MO = [.0430, .0240], inE = (q, c, r, k) => hypot((q[0] - c[0]) / r[0], (q[1] - c[1]) / r[1]) < k;
const nostril = p => { const s = sign(p[0]), x = abs(p[0]), a = (x - .0068) / .0038, b = (p[2] - .0965) / .0070, c = (p[1] - .0688) / .0055, k = G(hypot(a + b * .25, b, c * .8), .95); return [p[0], p[1] + .0042 * k, p[2] - .0020 * k]; };
export const HEADAT = [0, 1.533, .012], HS = 1.06; export const faceUV = (u, v, p) => [.5 + (p[0] - HEADAT[0]) / HS / .30, ((p[1] - HEADAT[1]) / HS + .03) / .30];
export function buildHead(M, o = {}, q = 1) {
  const q0 = q, n = k => Math.round(k * q), H = headSDF(o), ec = s => [s * (EYE.c[0] + .0008), EYE.c[1] + .0006], mc = [0, .0440], az = u => { const t = u * 2 - 1; return PI * (t * .42 + .58 * t * t * t); };
  const EL = keys([0, PI / 2], [.12, 1.02], [.24, .56], [.36, .26], [.48, .04], [.60, -.20], [.70, -.44], [.80, -.78], [.87, -.92], [.94, -.5], [1, -.12]), OY = keys([0, CEN[1]], [.80, CEN[1]], [.87, .070], [.94, .010], [1, -.075]), OZ = keys([0, CEN[2]], [.80, CEN[2]], [.90, -.012], [1, -.022]);
  M.rings('head', 'face', n(132), n(130), H, v => [0, OY(v), OZ(v)], (u, v) => { const a = az(u), e = EL(v); return [sin(a) * cos(e), sin(e), cos(a) * cos(e)]; }, { tm: .3, post: nostril, flip: true, uvf: faceUV, weld: 'skin', skip: (a, b, c) => { const p = mul(add(add(a, b), c), 1 / 3), q = M.un(p); if (q[2] < .04 || q[1] < .015) return false; const e = onP(q, ZE); const k = q0 < .7 ? .78 : .90; return inE(e, ec(1), EO, k) || inE(e, ec(-1), EO, k) || inE(onP(q, ZM), mc, MO, k); } });
  const ann = (name, curve, c, r, nn, m, inner, flip, Z) => M.grid(name, 'face', nn, m + 4, (u, v, i, j) => { const e = curve(u); if (j < 4) { const a = j / 4 * PI / 2, s = cast(H, CEN, dirOf(...e, Z), .3); return inner(s, norm(sub(s, CEN)), a); } const t = pow((j - 4) / m, 1.35), a = u * TAU, x = c[0] + cos(a) * r[0] * (c[0] < 0 ? -1 : 1), y = c[1] + sin(a) * r[1]; return cast(H, CEN, dirOf(mix(e[0], x, t), mix(e[1], y, t), Z), .3); }, { closed: true, flip, uvf: faceUV, weld: 'skin' });
  for (const s of [1, -1]) { const C = [s * EYE.c[0], EYE.c[1], EYE.c[2]], B = sph(C, EYE.r - .0006); ann(s > 0 ? 'lidL' : 'lidR', eyeCurve(s, o.open ?? 1, o.sq || 0), ec(s), EO, n(52), n(10), (p, d, a) => lerp(cast(B, C, norm(sub(p, C)), .1), p, sin(a)), s > 0, ZE); }
  ann('lips', mouthCurve(o.mouth || 0, o.smile ?? .75, (o.wide ?? 1) * .90), mc, MO, n(64), n(11), (p, d, a) => mad(p, d, -.014 * (1 - sin(a))), true, ZM);
  for (const s of [1, -1]) { M.grid(s > 0 ? 'eyeL' : 'eyeR', 'eye', 28, 16, (u, v) => { const a = u * TAU, e = v * 1.7, r = EYE.r, p = [sin(e) * cos(a) * r, sin(e) * sin(a) * r, cos(e) * r]; return [s * EYE.c[0] + p[0] + p[2] * s * .05, EYE.c[1] + p[1] - p[2] * .02, EYE.c[2] + p[2]]; }, { closed: true, from: [s * EYE.c[0], EYE.c[1], EYE.c[2] - .02], uvf: (u, v) => [.5 + sin(v * 1.7) * cos(u * TAU) * .5, .5 + sin(v * 1.7) * sin(u * TAU) * .5], bone: 'ey' + (s > 0 ? 'L' : 'R') }); ear(M, s, n); }
  return H;
}
function ear(M, s, n) {
  const O = spline([[.011, .004], [.015, .016], [.011, .029], [-.004, .0345], [-.018, .0295], [-.0225, .015], [-.0195, -.001], [-.0115, -.0150], [-.0035, -.0245], [.0055, -.0250], [.0100, -.0170], [.0100, -.006]], true), dseg = (p, P) => { let m = 9; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = cl(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)); m = min(m, hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t)); } return m; }, sp = P => { const f = spline(P); return Array.from({ length: 17 }, (_, i) => f(i / 16)); };
  const hx = sp([[.0075, .0035], [.0085, .017], [.0055, .0270], [-.0035, .0303], [-.0145, .0262], [-.0186, .0145], [-.0160, 0], [-.0090, -.0125]]), an = sp([[-.0010, .0190], [-.0085, .0145], [-.0112, .0040], [-.0085, -.0065], [-.0015, -.0120]]);
  M.grid(s > 0 ? 'earL' : 'earR', 'skin', n(40), 16, (u, v) => { const o = O(u), k = v < .7 ? pow(v / .7, .9) : 1, c = [-.004, .003], x = mix(c[0], o[0], k), y = mix(c[1], o[1], k), p = [x, y], ed = v > .7 ? (v - .7) / .3 : 0; let h = .0062 + .0056 * G(dseg(p, hx), .0036) + .0034 * G(dseg(p, an), .0040) - .0066 * G(hypot(x - .0008, (y + .0008) * .75), .0064); h = ed ? mix(h, -.006, ss(0, 1, ed)) : h - .0016 * ss(.82, 1, k); const kk = ed ? 1 + .05 * sin(ed * PI) - .22 * ss(.35, 1, ed) : 1, X = c[0] + (x - c[0]) * kk, Y = c[1] + (y - c[1]) * kk, fl = .5, q = [h * cos(fl) - X * sin(fl), Y, X * cos(fl) + h * sin(fl)], ti = -.16; return [s * (.0730 + q[0]), .1000 + q[1] * cos(ti) - q[2] * sin(ti), -.0060 + q[1] * sin(ti) + q[2] * cos(ti)]; }, { closed: true, flip: s < 0 });
}
