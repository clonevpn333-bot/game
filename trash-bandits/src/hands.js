import { THREE, Q4, v3, clamp, lerp, damp, Spring } from './core.js';
import { Geo, P, hex, shade } from './geo.js';
import { uberSkin } from './mat.js';
import { solve } from './chars.js';
/* First-person arms. Arm points down -z, palm faces -y. Right thumb sits on -x. */
const SH = [0, 0, 0], EL = [0, 0, -.285], WR = [0, 0, -.545];
const FN = [[-.0305, -.004, -.092, .040, .029, .024, .13], [-.0105, 0, -.098, .044, .032, .025, .03], [.0098, -.001, -.094, .041, .030, .024, -.05], [.0285, -.006, -.085, .033, .024, .021, -.17]];
const geos = {};
function build(side, sleeve) { // side: +1 right, -1 left
  const key = side + sleeve; if (geos[key]) return geos[key]; const g = new Geo(), s = side, pos = [SH, EL, WR], par = [-1, 0, 1], w = (a, x = 1, b, y) => b === undefined ? [[a, x]] : [[a, x], [b, y]], c0 = '#44383d', c1 = '#392e34', c2 = '#51434a';
  const hsh = (i, k) => { const q = Math.sin(i * 57.3 + k * 91.7) * 4375.5; return q - Math.floor(q); }, skin = (p, i, k) => { const h = hsh(i, k); return h < .3 ? hex(c1) : h > .78 ? hex(c2) : hex(c0); };
  // sleeve
  const sl = (p, i, k) => { const h = hsh(i + 3, k); return h < .28 ? shade(sleeve, .78) : h > .8 ? shade(sleeve, 1.16) : hex(sleeve); };
  g.loft([{ c: [0, .0, .05], r: .078, w: w(0) }, { c: [0, 0, -.06], r: .072, w: w(0) }, { c: [0, -.004, -.16], r: .064, w: w(0) }, { c: [0, 0, -.24], r: .061, w: w(0, .7, 1, .3) }, { c: [0, 0, -.285], r: .060, w: w(0, .5, 1, .5) }, { c: [0, 0, -.33], r: .055, w: w(0, .2, 1, .8) }, { c: [0, .002, -.375], r: .057, w: w(1) }, { c: [0, 0, -.382], r: .062, w: w(1) }, { c: [0, 0, -.425], r: .060, w: w(1) }, { c: [0, 0, -.430], r: .050, w: w(1) }, { c: [0, 0, -.415], r: .036, w: w(1) }], 11, { col: sl, r: .9, ref: [0, 1, 0], cap: 0 });
  // forearm into a dark hand, broken into pointed colour changes
  g.loft([{ c: [0, 0, -.40], r: [.036, .033], w: w(1) }, { c: [0, 0, -.45], r: [.034, .030], w: w(1) }, { c: [0, 0, -.49], r: [.030, .026], w: w(1) }, { c: [0, 0, -.525], r: [.028, .0225], w: w(1, .7, 2, .3) }, { c: [0, 0, -.548], r: [.029, .0215], w: w(1, .3, 2, .7) }], 10, { p: P.fur, r: .84, ref: [0, 1, 0], cap: 0, col: (p, i, k) => i + (k % 2) < 1 ? hex('#7a6156') : i + (k % 3 ? 0 : 1) < 2 ? hex('#5c4a47') : skin(p, i, k) });
  if (s < 0) { g.skin = w(1); g.push(0, 0, -.488, 0, 0, 0, [1, .92, 1]); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; g.push(Math.cos(a) * .0325, Math.sin(a) * .0325, 0, 0, 0, a); g.box(0, 0, 0, .006, .0145, .020, i % 2 ? '#c9ccd0' : '#aeb1b7', { m: 1, r: .32, b: .0018 }); g.pop(); } g.push(0, .036, 0); g.cyl(0, 0, 0, .0205, .0195, .012, '#d5d8dc', { m: 1, r: .26, s: 14, b: .002 }); g.cyl(0, .0068, 0, .0162, .0162, .002, '#efe5cb', { s: 14, r: .2 }); g.box(.003, .0085, 0, .009, .001, .0018, '#1b1518'); g.box(0, .0085, -.005, .0018, .001, .011, '#1b1518'); g.pop(); g.pop(); }
  // palm: a trapezoid with a heavy thumb root
  const Z = -.545, pw = w(2); g.loft([{ c: [0, 0, Z + .004], r: [.0285, .0205], w: pw }, { c: [-s * .002, 0, Z - .03], r: [.036, .0205], w: pw }, { c: [-s * .001, .001, Z - .065], r: [.0415, .0175], w: pw }, { c: [0, .001, Z - .092], r: [.0415, .0135], w: pw }, { c: [0, 0, Z - .104], r: [.036, .008], w: pw }], 12, { col: skin, r: .84, ref: [0, 1, 0], n: 2.35 });
  g.loft([{ c: [-s * .018, -.008, Z - .012], r: [.016, .015], w: pw }, { c: [-s * .032, -.012, Z - .034], r: [.0175, .0165], w: pw }, { c: [-s * .042, -.013, Z - .054], r: [.013, .013], w: pw }], 8, { col: skin, r: .84, ref: [0, 1, 0] });
  // fingers: three real joints each
  FN.forEach((f, i) => { const [x, y, z, a, b, c, sp] = f, b0 = pos.length; const j0 = [s * x, y, Z + z + .004], d = [Math.sin(sp) * -s, 0, -Math.cos(sp)], at = l => [j0[0] + d[0] * l, j0[1], j0[2] + d[2] * l]; pos.push(j0, at(a), at(a + b)); par.push(2, b0, b0 + 1); const r = i === 3 ? .0088 : .0102, L = a + b + c;
    g.loft([{ c: at(-.012), r: [r * 1.05, r * 1.1], w: w(2, .5, b0, .5) }, { c: at(.006), r: [r * 1.12, r * 1.12], w: w(b0) }, { c: at(a * .55), r: r * .98, w: w(b0) }, { c: at(a - .003), r: r * 1.1, w: w(b0, .5, b0 + 1, .5) }, { c: at(a + b * .5), r: r * .90, w: w(b0 + 1) }, { c: at(a + b), r: r * .98, w: w(b0 + 1, .5, b0 + 2, .5) }, { c: at(a + b + c * .55), r: [r * .84, r * .78], w: w(b0 + 2) }, { c: at(L), r: [r * .42, r * .4], w: w(b0 + 2) }], 7, { col: skin, r: .84, ref: [0, 1, 0] });
    const n0 = at(a + b + c * .34), n1 = at(L - .002), n2 = at(L + .012); g.loft([{ c: [n0[0], n0[1] + r * .72, n0[2]], r: [r * .62, .0016], w: w(b0 + 2) }, { c: [n1[0], n1[1] + r * .46, n1[2]], r: [r * .56, .0022], w: w(b0 + 2) }, { c: [n2[0], n2[1] - r * .1, n2[2]], r: [.0012, .0010], w: w(b0 + 2) }], 5, { col: (p, i) => i ? hex('#241d24') : hex('#5d505a'), r: .45, ref: [0, 1, 0] }); });
  { const b0 = pos.length, j = [-s * .042, -.013, Z - .050], d = [-s * .52, -.10, -.848], at = l => j.map((v, i) => v + d[i] * l); pos.push(j, at(.036)); par.push(2, b0); g.loft([{ c: at(-.010), r: .0125, w: w(2, .5, b0, .5) }, { c: at(.012), r: .0125, w: w(b0) }, { c: at(.034), r: .0118, w: w(b0, .5, b0 + 1, .5) }, { c: at(.052), r: [.0106, .010], w: w(b0 + 1) }, { c: at(.070), r: .005, w: w(b0 + 1) }], 7, { col: skin, r: .84, ref: [0, 1, 0] }); const n0 = at(.052), n1 = at(.070), n2 = at(.081); g.loft([{ c: [n0[0], n0[1] + .0085, n0[2]], r: [.0065, .0016], w: w(b0 + 1) }, { c: [n1[0], n1[1] + .0045, n1[2]], r: [.0058, .002], w: w(b0 + 1) }, { c: n2, r: .001, w: w(b0 + 1) }], 5, { col: (p, i) => i ? '#241d24' : '#5d505a', r: .45, ref: [0, 1, 0] }); }
  return geos[key] = { geo: g.build(true), pos, par };
}
/* curls: four fingers [knuckle, middle, tip], thumb [in, bend], spread */
export const POSE = {
  rest: { f: [[.35, .5, .35], [.42, .55, .4], [.48, .6, .42], [.52, .62, .45]], t: [.12, .25], sp: 1 }, open: { f: [[.02, .22, .18], [-.04, .16, .14], [.04, .2, .16], [.12, .28, .22]], t: [-.42, .06], sp: 2.4 },
  grip: { f: [[.62, .75, .35], [1.22, 1.35, .8], [1.26, 1.35, .8], [1.3, 1.35, .8]], t: [.35, .55], sp: .5 }, trig: { f: [[.78, 1.0, .55], [1.22, 1.35, .8], [1.26, 1.35, .8], [1.3, 1.35, .8]], t: [.35, .55], sp: .5 },
  wrap: { f: [[.82, 1.0, .62], [.86, 1.02, .62], [.9, 1.02, .62], [.92, 1.0, .6]], t: [.10, .35], sp: .5 }, side: { f: [[.12, .5, .5], [.12, .5, .5], [.14, .52, .5], [.18, .55, .5]], t: [-.15, .15], sp: 1.5 }, ball: { f: [[.42, .62, .4], [.44, .62, .42], [.46, .62, .42], [.52, .66, .42]], t: [-.32, .42], sp: 1.9 }, pinch: { f: [[.85, .75, .4], [.9, .85, .5], [1.0, 1.0, .6], [1.05, 1.1, .6]], t: [.42, .3], sp: .6 }, fist: { f: [[1.3, 1.5, 1], [1.35, 1.5, 1], [1.35, 1.5, 1], [1.4, 1.5, 1]], t: [.6, .8], sp: .2 },
};
const RP = v3(0, -1, 0), q = new Q4(), e = new THREE.Euler();
export class Arm {
  constructor(side, sleeve, layer) { const D = build(side, sleeve); this.s = side; this.b = D.pos.map(() => new THREE.Bone()); D.pos.forEach((p, i) => { const a = D.par[i]; if (a >= 0) { const r = D.pos[a]; this.b[i].position.set(p[0] - r[0], p[1] - r[1], p[2] - r[2]); this.b[a].add(this.b[i]); } }); this.mat = uberSkin(); this.mesh = new THREE.SkinnedMesh(D.geo, this.mat); this.root = new THREE.Group(); this.root.add(this.b[0], this.mesh); this.root.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton(this.b)); this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.layers.set(layer); this.cur = JSON.parse(JSON.stringify(POSE.rest)); this.pos = v3(side * .2, -.5, -.2); this.q = new Q4(); this.k = 1; this.has = false; }
  /* everything in camera space; the camera's own matrix carries it */
  update(dt, tgt, tq, pose, stiff = 24) {
    const T = POSE[pose] || POSE.rest, k = 1 - Math.exp(-(pose === 'open' ? 16 : 26) * dt), c = this.cur; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) c.f[i][j] += (T.f[i][j] - c.f[i][j]) * clamp(k * (1.25 - i * .1), 0, 1); c.t[0] += (T.t[0] - c.t[0]) * k; c.t[1] += (T.t[1] - c.t[1]) * k; c.sp += (T.sp - c.sp) * k;
    const kk = stiff > 500 ? 1 : 1 - Math.exp(-stiff * dt); this.pos.lerp(tgt, kk); this.q.slerp(tq, kk);
    const s = this.s; for (let i = 0; i < 4; i++) { const b = 3 + i * 3; this.b[b].quaternion.setFromEuler(e.set(-c.f[i][0], -s * [-.10, -.03, .05, .13][i] * (c.sp - 1), 0, 'YXZ')); this.b[b + 1].quaternion.setFromEuler(e.set(-c.f[i][1], 0, 0)); this.b[b + 2].quaternion.setFromEuler(e.set(-c.f[i][2], 0, 0)); } this.b[15].quaternion.setFromEuler(e.set(-c.t[0] * .8, -s * c.t[0] * .9, 0, 'YXZ')); this.b[16].quaternion.setFromEuler(e.set(-c.t[1] * .5, -s * c.t[1], 0, 'YXZ'));
    this.b[0].position.set(s * .205, -.305 + Math.min(0, this.pos.y + .1) * .25, .13); this.root.updateMatrixWorld(true); const w = this.root.localToWorld(this.pos.clone()), pq = q.setFromRotationMatrix(this.root.matrixWorld).clone(); const pole = v3(s * .75, -.8, .1).applyQuaternion(pq); solve(this.b[0], this.b[1], this.b[2], w, pole, RP, pq.multiply(this.q));
  }
  dispose() { this.root.removeFromParent(); this.mat.dispose(); }
}
