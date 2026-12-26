// Vela S3 body as one implicit surface. z forward, y up, x left. Ground y=0, origin midway between axles.
export const DIM = { wb: 2.45, zf: 1.225, zr: -1.225, axleY: 0.295, tyreR: 0.295, tyreW: 0.195, track: 0.722, archR: 0.352 };
const P = 3;
export const smax = (a, b, r) => { const u = a + r, v = b + r; if (u <= 0 || v <= 0) return Math.max(a, b); return Math.pow(Math.pow(u, P) + Math.pow(v, P), 1 / P) - r; };
export const smin = (a, b, r) => -smax(-a, -b, r);
const sat = x => x < 0 ? 0 : x > 1 ? 1 : x, ss = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const softplus = (x, k) => { const t = x / k; return t > 30 ? x : t < -30 ? 0 : k * Math.log(1 + Math.exp(t)); };
// natural cubic spline
export function spline(pts) {
  pts = [...pts].sort((a, b) => a[0] - b[0]); const n = pts.length, x = pts.map(p => p[0]), y = pts.map(p => p[1]), a = [], b = [], c = [], d = [], m = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) { a[i] = x[i] - x[i - 1]; b[i] = 2 * (x[i + 1] - x[i - 1]); c[i] = x[i + 1] - x[i]; d[i] = 6 * ((y[i + 1] - y[i]) / (x[i + 1] - x[i]) - (y[i] - y[i - 1]) / (x[i] - x[i - 1])); }
  for (let i = 2; i < n - 1; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; d[i] -= w * d[i - 1]; }
  for (let i = n - 2; i > 0; i--) m[i] = (d[i] - (i < n - 2 ? c[i] * m[i + 1] : 0)) / b[i];
  return q => {
    if (q <= x[0]) { const h = x[1] - x[0], s = (y[1] - y[0]) / h - h * m[1] / 6; return y[0] + (q - x[0]) * s; }
    if (q >= x[n - 1]) { const h = x[n - 1] - x[n - 2], s = (y[n - 1] - y[n - 2]) / h + h * m[n - 2] / 6; return y[n - 1] + (q - x[n - 1]) * s; }
    let i = 0; while (q > x[i + 1]) i++; const h = x[i + 1] - x[i], A = (x[i + 1] - q) / h, B = 1 - A;
    return A * y[i] + B * y[i + 1] + ((A ** 3 - A) * m[i] + (B ** 3 - B) * m[i + 1]) * h * h / 6;
  };
}
const hood = spline([[2.02, .618], [1.9, .668], [1.7, .735], [1.4, .803], [1.05, .862], [.72, .908], [.45, .918], [0, .908], [-.8, .908], [-1.4, .915], [-1.8, .915], [-1.95, .914]]);
const roofZ = spline([[.3, 1.243], [.08, 1.289], [-.2, 1.319], [-.6, 1.336], [-1.0, 1.329], [-1.3, 1.306], [-1.55, 1.27]]);
export const shoulderY = z => .782 + .022 * ss(1.6, -1.2, z);
export function halfW(y, z) {
  let w = .838;
  const f = Math.max(0, z - .75), r = Math.max(0, -.85 - z); w -= .052 * f * f / 1.44 + .035 * r * r;          // plan taper
  w -= .010 * ((y - .54) / .25) ** 2 * (y < .8 ? 1 : 1);                                                       // gentle barrel
  w -= softplus(y - shoulderY(z), .010) * .62;                                                                  // shoulder break
  w -= softplus(.335 - y, .012) * .34;                                                                          // sill undercut
  w -= .0055 * Math.exp(-(((y - (shoulderY(z) - .045)) / .022) ** 2));                                           // light-catching scallop under the shoulder
  for (const zc of [DIM.zf, DIM.zr]) { const d = Math.hypot(z - zc, y - .295) - DIM.archR; if (d < .3) w += .0135 * Math.exp(-((Math.max(d, 0) / .052) ** 2)) * ss(.16, .3, y) ; }
  return w;
}
const nose = (x, y) => 1.957 - .105 * (x / .7) ** 2 - softplus(y - .60, .02) * .55 - .02 * ((y - .5) / .2) ** 2;
const tail = (x, y) => -1.853 + .052 * (x / .7) ** 2 + (y - .55) * .10 + .02 * softplus(.5 - y, .02);
export function fLower(x, y, z) {
  const ax = Math.abs(x), side = ax - halfW(y, z);
  let f = side;
  if (z > 0) f = smax(side, z - nose(ax, y), .20); else f = smax(side, tail(ax, y) - z, .15);
  const top = (y - (hood(z) - .040 * (ax / .75) ** 2 * ss(.2, .9, z) - .012 * (ax / .75) ** 2)) * .985;
  f = smax(f, top, .055);
  return smax(f, .165 - y, .05);
}
export const halfG = (y, z) => { const f = Math.max(0, z + .1), r = Math.max(0, -.6 - z); return .768 - (y - .9) * .40 - .16 * (y - .9) ** 2 - .035 * f * f - .022 * r * r; };
export const wsZ = (x, y) => .705 - (y - .93) * 1.86 - .11 * (x / .65) ** 2 + .10 * (y - .93) * (y - 1.29);
export const htZ = (x, y) => -1.802 + (y - .9) * .93 + .065 * (x / .6) ** 2 - .12 * (y - .9) * (y - 1.29);
export function fCabin(x, y, z) {
  const ax = Math.abs(x); const y0 = y; y = Math.max(y, .895); let f = ax - halfG(y, z); // below the belt the cabin is a plain prism hidden inside the lower body
  if (z > -.4) f = smax(f, (z - wsZ(ax, y)) * .474, .062);
  if (z < -.4) f = smax(f, (htZ(ax, y) - z) * .732, .085);
  return smax(f, (y - (roofZ(z) - .030 * (ax / .55) ** 2)) * .99, .075);
}
export const fBody = (x, y, z) => smin(fLower(x, y, z), fCabin(x, y, z), z < -.4 ? .055 + .03 * ss(-.4, -1.1, z) : .055);
export const off = (f, d) => (x, y, z) => f(x, y, z) - d;
export function fBumpF(x, y, z) {
  const ax = Math.abs(x), side = ax - (halfW(Math.max(y, .34), z) + .010 - .02 * softplus(.27 - y, .02) / .1) + .0065 * Math.exp(-(((y - .458) / .0055) ** 4));
  const zf = 2.005 - .105 * (ax / .7) ** 2 - .035 * Math.abs((y - .375) / .15) ** 3.2 - softplus(.27 - y, .012) * .35 - .0065 * Math.exp(-(((y - .458) / .0055) ** 4));
  let f = smax(side, z - zf, .20); f = smax(f, y - .512, .022); return smax(f, .165 - y, .03);
}
export function fBumpR(x, y, z) {
  const ax = Math.abs(x), side = ax - (halfW(Math.max(y, .36), z) + .011 - .018 * softplus(.29 - y, .02) / .1) + .0065 * Math.exp(-(((y - .508) / .0055) ** 4));
  const zr = -1.895 + .055 * (ax / .7) ** 2 + .030 * Math.abs((y - .42) / .16) ** 3.2 + softplus(.29 - y, .012) * .30 + .0065 * Math.exp(-(((y - .508) / .0055) ** 4));
  let f = smax(side, zr - z, .16); f = smax(f, y - .570, .022); return smax(f, .20 - y, .03);
}
export function grad(f, x, y, z, h = 6e-4) {
  const a = f(x + h, y, z) - f(x - h, y, z), b = f(x, y + h, z) - f(x, y - h, z), c = f(x, y, z + h) - f(x, y, z - h), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l];
}
// March a ray from outside toward the surface
export function cast(f, o, d, t0, t1) { // o + d*t, t from t0 (outside) toward t1
  const s = Math.sign(t1 - t0); let t = t0, v = f(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t), pt = t;
  if (v < 0) return null;
  for (let k = 0; k < 160; k++) {
    if (v < 2e-6) break; pt = t; t += s * Math.max(v * .8, 1e-6); if ((t - t1) * s > 0) return null;
    v = f(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t);
    if (v < 0) { let a = pt, b = t; for (let q = 0; q < 40; q++) { const m = (a + b) / 2; f(o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m) > 0 ? a = m : b = m; } t = (a + b) / 2; break; }
  }
  return [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
}
