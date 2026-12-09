// THE MOTHER. What makes the kies. Built for this game.
// Gaunt and hunched, digitigrade, starved: skin shrink-wrapped over a barrel of ribs, shoulder blades jutting, a waist you
// could close a hand around. A crest of spines down her back and a long whip of a tail. Arms long enough to drag their
// claws, and four more, smaller ones folded against her ribs. Her head is a horse's skull that has been dead a long
// time and then grown: dead-wood antlers, roots out of the eye sockets, gold pinpoints deep inside, tusks off the jaw.
// The faces of everyone she ever copied push out of her chest. She folds down to the size of a person and runs on all
// fours, or unfolds until she fills a cavern.
//
// The body is one sculpted, skinned mesh (see sculpt.js), built once and shared.
import { THREE, G, rand, clamp } from './core.js';
import * as M from './models.js';
import { blockHead } from './blockhead.js';
import { sculpt, glowMaterial, fbm, vnoise } from './sculpt.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
// deterministic: the shared geometry has to match every rig built
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

let GEO = null, MATS = null;
function mats() {
  if (MATS) return MATS;
  MATS = {
    body: glowMaterial({ roughness: 0.5, metalness: 0.06 }),
    tooth: new THREE.MeshStandardMaterial({ color: 0x9a8a62, roughness: 0.45 }),
    gold: new THREE.MeshBasicMaterial({ color: 0xffc040, toneMapped: false }),
    root: new THREE.MeshStandardMaterial({ color: 0x2e2418, roughness: 0.95 }),
    membrane: new THREE.MeshStandardMaterial({ color: 0x2a201c, roughness: 0.4, transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
  };
  return MATS;
}
// colour of each material at a point: [r, g, b, glow], linear
function shade(mat, x, y, z) {
  if (mat === 'skin') {
    const n = fbm(x * 9, y * 9, z * 9), n2 = vnoise(x * 34, y * 34, z * 34);
    const crack = Math.max(0, 1 - Math.abs(fbm(x * 7 + 3, y * 7, z * 7) - 0.5) / 0.018);
    const k = 0.7 + n2 * 0.6;
    return [(0.022 + n * 0.03) * k, (0.02 + n * 0.024) * k, (0.019 + n * 0.016) * k, crack * crack * crack];
  }
  if (mat === 'bone') {
    const n = fbm(x * 14, y * 14, z * 14), dirt = Math.max(0, fbm(x * 5 + 7, y * 5, z * 5) - 0.42) * 1.8, n2 = vnoise(x * 60, y * 60, z * 60);
    const k = (0.85 + n2 * 0.25) * (1 - Math.min(0.75, dirt));
    return [(0.3 + n * 0.1) * k, (0.255 + n * 0.08) * k, (0.17 + n * 0.06) * k, 0];
  }
  if (mat === 'dark') { const n = vnoise(x * 30, y * 30, z * 30); return [0.02 + n * 0.02, 0.016 + n * 0.015, 0.012 + n * 0.01, 0]; }   // claws, spurs
  return [0.2, 0.2, 0.2, 0];
}

export function makeMother({ faces = ['rakai', 'darren', 'forest', 'joe'] } = {}) {
  const m = mats(), R = rng(1337), rr = (a, b) => a + (b - a) * R();
  const root = new THREE.Group();
  const mo = { root, t: 0, faces: [], arms: [], extra: [], wake: 0.4, sing: 1, mode: 'idle', ph: 0, g: 0, speed: 0, target: null, gazeYaw: 0, eyes: [], cords: [] };
  const bones = [], prims = [];
  const bone = (par, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const b = new THREE.Bone(); b.position.set(x, y, z); b.rotation.set(rx, ry, rz); par.add(b); bones.push(b); return b; };
  // round cone between two local points; ellipsoid; carve (subtract)
  const rc = (b, reg, a, c, r1, r2, k = 0.03, mat = 'skin') => prims.push({ b, reg, t: 'rc', a, c, r1, r2, k, mat });
  const el = (b, reg, c, rad, rot = null, k = 0.03, mat = 'skin') => prims.push({ b, reg, t: 'el', c, rad, rot, k, mat });
  const carve = (b, reg, c, rad, rot = null, k = 0.01) => prims.push({ b, reg, t: 'el', c, rad, rot, k, mat: 'skin', sub: true });
  const chain = (b, reg, pts, r0, r1, k, mat) => { for (let i = 0; i < pts.length - 1; i++) rc(b, reg, pts[i], pts[i + 1], r0 + (r1 - r0) * i / (pts.length - 1), r0 + (r1 - r0) * (i + 1) / (pts.length - 1), k, mat); };
  // a curved spike: out from the base, bending along `back`
  const spike = (b, reg, base, out, back, len, r, mat = 'bone', k = 0.02) => {
    const p = (t) => [base[0] + out[0] * len * t + back[0] * len * t * t, base[1] + out[1] * len * t + back[1] * len * t * t, base[2] + out[2] * len * t + back[2] * len * t * t];
    chain(b, reg, [base, p(0.35), p(0.7), p(1)], r, 0.0015, k, mat);
  };

  // ================= skeleton + flesh =================
  const hips = bone(root, 0, 1.0, 0);
  el(hips, 'body', [0, 0, -0.03], [0.14, 0.1, 0.13], null, 0.06);                        // pelvis
  for (const s of [-1, 1]) el(hips, 'body', [s * 0.11, 0.05, 0.02], [0.03, 0.035, 0.08], [0.3, 0, s * 0.3], 0.03, 'bone');   // hip bones jutting
  for (let i = 0; i < 3; i++) el(hips, 'body', [0, 0.02 - i * 0.04, -0.13 - i * 0.012], [0.025, 0.02, 0.022], null, 0.02, 'bone');   // sacrum knobs
  // waist: pinched to nothing, spine standing out
  const waist = bone(hips, 0, 0.02, 0, 0.75);
  rc(waist, 'body', [0, 0, 0.005], [0, 0.17, 0.01], 0.105, 0.062, 0.06);
  rc(waist, 'body', [0, 0.17, 0.01], [0, 0.36, 0], 0.062, 0.115, 0.06);
  for (let i = 0; i < 5; i++) el(waist, 'body', [0, 0.03 + i * 0.07, -0.062], [0.022, 0.026, 0.02], null, 0.025, 'bone');
  for (let i = 0; i < 3; i++) spike(waist, 'body', [0, 0.06 + i * 0.1, -0.07], [0, 0, -1], [0, -0.5, 0], 0.08 + i * 0.02, 0.018);
  // chest: a barrel of ribs under shrink-wrapped skin. local +y runs along the spine to the neck, +z is her belly
  const chest = bone(waist, 0, 0.36, 0, 0.45);
  el(chest, 'body', [0, 0.28, 0.02], [0.17, 0.29, 0.145], null, 0.08);
  for (let i = 0; i < 8; i++) {   // ribs
    const y = 0.07 + i * 0.058, f = Math.sqrt(Math.max(0.05, 1 - ((y - 0.28) / 0.31) ** 2)), RX = 0.185 * f + 0.02, RZ = 0.16 * f + 0.015;
    for (const s of [-1, 1]) { const pts = []; for (let q = 0; q <= 5; q++) { const a = -1.45 + q * (2.6 / 5); pts.push([s * RX * Math.cos(a), y - q * 0.01, 0.02 + RZ * Math.sin(a)]); } chain(chest, 'body', pts, 0.016, 0.011, 0.022); }
  }
  rc(chest, 'body', [0, 0.06, 0.16], [0, 0.46, 0.15], 0.022, 0.026, 0.03, 'bone');           // sternum keel
  for (const s of [-1, 1]) el(chest, 'body', [s * 0.12, 0.4, -0.13], [0.075, 0.12, 0.022], [0.3, 0, s * 0.35], 0.03);   // shoulder blades
  rc(chest, 'body', [-0.21, 0.5, 0.01], [0.21, 0.5, 0.01], 0.06, 0.06, 0.08);               // shoulder yoke
  for (const s of [-1, 1]) rc(chest, 'body', [s * 0.03, 0.58, 0.1], [s * 0.2, 0.5, 0.06], 0.02, 0.018, 0.03, 'bone');   // collarbones
  for (let i = 0; i < 7; i++) { el(chest, 'body', [0, 0.04 + i * 0.08, -0.155], [0.024, 0.03, 0.024], null, 0.025, 'bone'); spike(chest, 'body', [0, 0.06 + i * 0.075, -0.16], [0, 0.1, -1], [0, -0.55, -0.1], 0.13 + i * 0.022 - Math.max(0, i - 4) * 0.03, 0.03); }
  // neck: long, thin, every vertebra showing, spined
  const neck = []; let np = chest; const nr = [0.5, 0.2, 0.2], nY = [0.58, 0.15, 0.15];
  for (let i = 0; i < 3; i++) {
    const nb = bone(np, 0, nY[i], i ? 0 : 0.05, nr[i]);
    rc(nb, 'body', [0, 0, 0], [0, 0.15, 0], 0.052 - i * 0.004, 0.046 - i * 0.004, 0.05);
    for (const s of [-1, 1]) rc(nb, 'body', [s * 0.03, 0, 0.02], [s * 0.022, 0.15, 0.02], 0.018, 0.016, 0.03);   // cords
    el(nb, 'body', [0, 0.075, -0.042], [0.026, 0.045, 0.026], null, 0.02, 'bone');
    spike(nb, 'body', [0, 0.06, -0.05], [0, 0.15, -1], [0, -0.6, 0], 0.13 - i * 0.015, 0.024);
    neck.push(nb); np = nb;
  }
  // ================= the skull =================
  const HEAD_BASE = -(0.75 + 0.45 + 0.9) + 0.32;   // undo the hunch: the skull looks ahead and a little down
  const head = bone(np, 0, 0.15, 0, HEAD_BASE); mo.head = head;
  rc(head, 'body', [0, -0.03, -0.1], [0, 0, -0.02], 0.045, 0.045, 0.04);                    // neck into the skull
  el(head, 'head', [0, 0.03, -0.05], [0.095, 0.085, 0.115], null, 0.04, 'bone');           // cranium
  el(head, 'head', [0, 0.085, -0.1], [0.018, 0.05, 0.06], null, 0.03, 'bone');              // crest
  rc(head, 'head', [0, 0.02, 0.04], [0, -0.025, 0.42], 0.072, 0.036, 0.05, 'bone');        // the long muzzle
  rc(head, 'head', [0, 0.045, 0.06], [0, 0.0, 0.4], 0.05, 0.026, 0.04, 'bone');            // nasal ridge
  el(head, 'head', [0, -0.03, 0.44], [0.046, 0.036, 0.042], null, 0.03, 'bone');            // nose end
  for (const s of [-1, 1]) {
    rc(head, 'head', [s * 0.085, -0.01, -0.05], [s * 0.07, -0.045, 0.13], 0.022, 0.017, 0.03, 'bone');   // cheekbone
    el(head, 'head', [s * 0.068, 0.075, 0.06], [0.042, 0.022, 0.045], [0, 0, s * 0.3], 0.025, 'bone');   // brow
    carve(head, 'head', [s * 0.07, 0.035, 0.075], [0.036, 0.032, 0.038], null, 0.012);                     // eye socket
    carve(head, 'head', [s * 0.1, 0.05, -0.07], [0.028, 0.038, 0.05], null, 0.02);                          // temple hollow
    carve(head, 'head', [s * 0.022, -0.02, 0.455], [0.014, 0.012, 0.03], [0, s * 0.3, 0], 0.008);          // nostril
    carve(head, 'head', [s * 0.05, -0.02, 0.24], [0.012, 0.02, 0.07], null, 0.01);                          // pits down the muzzle
    // dead-wood antlers: forked, crooked, up and back
    const a0 = [s * 0.06, 0.1, -0.08], a1 = [s * 0.13, 0.2, -0.13], a2 = [s * 0.2, 0.33, -0.17], a3 = [s * 0.32, 0.42, -0.16], a4 = [s * 0.36, 0.55, -0.22];
    chain(head, 'head', [a0, a1, a2, a3, a4], 0.022, 0.004, 0.02, 'bone');
    chain(head, 'head', [a2, [s * 0.15, 0.42, -0.08], [s * 0.17, 0.5, -0.02]], 0.011, 0.003, 0.012, 'bone');
    chain(head, 'head', [a1, [s * 0.22, 0.2, -0.04], [s * 0.3, 0.24, 0.02]], 0.01, 0.003, 0.012, 'bone');
    chain(head, 'head', [a3, [s * 0.42, 0.44, -0.1], [s * 0.47, 0.5, -0.12]], 0.008, 0.002, 0.01, 'bone');
  }
  // gold pinpoints, deep in the sockets
  for (const s of [-1, 1]) { const pin = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 5), m.gold); pin.position.set(s * 0.066, 0.035, 0.065); head.add(pin); mo.eyes.push(pin); }
  // roots growing out of the sockets and down over the skull
  const tube = (par, pts, r) => { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), 14, r, 5), m.root); o.castShadow = true; par.add(o); return o; };
  for (const s of [-1, 1]) {
    tube(head, [[s * 0.07, 0.035, 0.07], [s * 0.1, 0.06, 0.1], [s * 0.13, 0.03, 0.14], [s * 0.15, -0.04, 0.12], [s * 0.16, -0.12, 0.1]], 0.006);
    tube(head, [[s * 0.065, 0.03, 0.08], [s * 0.06, -0.01, 0.13], [s * 0.075, -0.06, 0.2], [s * 0.06, -0.14, 0.24]], 0.004);
    tube(head, [[s * 0.07, 0.05, 0.07], [s * 0.08, 0.1, 0.04], [s * 0.1, 0.12, -0.04], [s * 0.12, 0.08, -0.12], [s * 0.14, -0.02, -0.15]], 0.005);
  }
  // jaw: long, with tusks curving off the sides like mandibles
  const jaw = bone(head, 0, -0.055, -0.03); mo.jaw = jaw;
  for (const s of [-1, 1]) {
    chain(jaw, 'head', [[s * 0.075, 0.01, -0.05], [s * 0.065, -0.045, 0.06], [s * 0.04, -0.035, 0.25], [s * 0.022, -0.025, 0.4]], 0.022, 0.016, 0.03, 'bone');
    spike(jaw, 'head', [s * 0.06, -0.045, 0.06], [s * 0.55, -0.2, 0.8], [s * 0.1, -0.8, 0.1], 0.3, 0.02);
  }
  el(jaw, 'head', [0, -0.026, 0.4], [0.036, 0.02, 0.04], null, 0.025, 'bone');
  // teeth: long, uneven, yellow
  { const tg = [], bg = [];
    for (let i = 0; i < 11; i++) { const z = 0.08 + i * 0.033, w = 0.052 - i * 0.0028; for (const s of [-1, 1]) {
      const a = new THREE.ConeGeometry(0.0075, rr(0.03, 0.06), 5); a.rotateX(PI + rr(-0.15, 0.15)); a.translate(s * w, -0.075 - (z - 0.08) * 0.11, z); tg.push(a);
      const b = new THREE.ConeGeometry(0.0065, rr(0.025, 0.05), 5); b.rotateX(rr(-0.15, 0.15)); b.translate(s * w * 0.92, -0.008, z + 0.035); bg.push(b);
    } }
    const merge = (gs) => { const out = new THREE.BufferGeometry(), P = []; gs.forEach((g) => { const ng = g.toNonIndexed(); P.push(...ng.attributes.position.array); }); out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.computeVertexNormals(); return out; };
    head.add(new THREE.Mesh(merge(tg), m.tooth)); jaw.add(new THREE.Mesh(merge(bg), m.tooth)); }
  // ================= legs: digitigrade, long, wrong =================
  const legs = [];
  for (const s of [-1, 1]) {
    const reg = 'body', freg = s < 0 ? 'footL' : 'footR';
    const th = bone(hips, s * 0.12, -0.02, 0, -0.55, 0, s * 0.06);
    rc(th, reg, [0, 0, 0], [0, -0.48, 0], 0.08, 0.045, 0.05);
    el(th, reg, [0, -0.17, 0.035], [0.06, 0.17, 0.055], null, 0.05);       // quad
    el(th, reg, [0, -0.2, -0.035], [0.05, 0.16, 0.045], null, 0.05);       // hamstring
    const sh = bone(th, 0, -0.48, 0, 1.35);
    el(sh, reg, [0, 0, 0.025], [0.042, 0.045, 0.04], null, 0.03, 'bone');  // knee
    rc(sh, reg, [0, 0, 0], [0, -0.5, 0], 0.044, 0.026, 0.04);
    el(sh, reg, [0, -0.12, -0.03], [0.036, 0.12, 0.036], null, 0.04);      // calf
    const mt = bone(sh, 0, -0.5, 0, -1.0);
    rc(mt, reg, [0, 0, 0], [0, -0.34, 0], 0.03, 0.024, 0.03);
    el(mt, reg, [0, 0, 0], [0.034, 0.036, 0.034], null, 0.025, 'bone');    // hock
    spike(mt, reg, [0, 0.0, -0.025], [0, 0.4, -1], [0, 0.3, 0], 0.13, 0.02, 'dark');   // heel spur
    const ft = bone(mt, 0, -0.34, 0, 0.2);
    el(ft, freg, [0, 0, 0.01], [0.034, 0.028, 0.04], null, 0.02);
    for (let f = 0; f < 3; f++) {
      const dx = (f - 1) * 0.03, ax = (f - 1) * 0.35;
      const p1 = [dx + Math.sin(ax) * 0.07, -0.02, 0.03 + Math.cos(ax) * 0.07], p2 = [dx + Math.sin(ax) * 0.15, -0.045, 0.03 + Math.cos(ax) * 0.15];
      chain(ft, freg, [[dx, 0, 0.02], p1, p2], 0.019, 0.013, 0.015);
      el(ft, freg, p1, [0.016, 0.016, 0.016], null, 0.01, 'bone');
      chain(ft, freg, [p2, [p2[0] + Math.sin(ax) * 0.04, -0.06, p2[2] + Math.cos(ax) * 0.045], [p2[0] + Math.sin(ax) * 0.07, -0.085, p2[2] + Math.cos(ax) * 0.06]], 0.012, 0.0015, 0.008, 'dark');
    }
    legs.push({ th, sh, mt, ft, s, b: [th.rotation.x, sh.rotation.x, mt.rotation.x] });
  }
  // ================= arms =================
  // a clawed hand: palm, n long fingers of three joints, hooked black claws
  const hand = (wr, reg, n, fl, sc) => {
    el(wr, reg, [0, -0.06 * sc, 0], [0.042 * sc, 0.075 * sc, 0.02 * sc], null, 0.02 * sc);
    const fingers = [];
    for (let f = 0; f < n; f++) {
      const c = f - (n - 1) / 2;
      let p = bone(wr, c * 0.026 * sc, -0.12 * sc, 0, 0.2, 0, c * 0.13); const fj = [p];
      for (let k = 0; k < 3; k++) {
        const L = fl * (1 - k * 0.2), r0 = (0.013 - k * 0.002) * sc;
        el(p, reg, [0, 0, 0], [r0 * 1.25, r0 * 1.2, r0 * 1.25], null, 0.008 * sc, 'skin');
        rc(p, reg, [0, 0, 0], [0, -L, 0], r0, r0 * 0.82, 0.01 * sc);
        const nx = bone(p, 0, -L, 0, 0.35); fj.push(nx); p = nx;
      }
      chain(p, reg, [[0, 0.004 * sc, 0], [0, -0.04 * sc, 0.006 * sc], [0, -0.08 * sc, 0.024 * sc], [0, -0.105 * sc, 0.045 * sc]], 0.0095 * sc, 0.0012, 0.006 * sc, 'dark');
      fingers.push(fj);
    }
    return fingers;
  };
  const arm = (reg, hreg, x, y, z, rx, rz, L, r, n, fl, sc) => {
    const sh = bone(chest, x, y, z, rx, 0, rz);
    el(sh, reg, [0, -0.02 * sc, 0], [r * 1.35, r * 1.5, r * 1.35], null, 0.05 * sc);                 // shoulder
    rc(sh, reg, [0, 0, 0], [0, -L * 0.48, 0], r, r * 0.68, 0.04 * sc);
    el(sh, reg, [0, -L * 0.2, r * 0.35], [r * 0.85, L * 0.15, r * 0.8], null, 0.04 * sc);           // biceps
    const elb = bone(sh, 0, -L * 0.48, 0, -0.5);
    el(elb, reg, [0, 0, -r * 0.2], [r * 0.8, r * 0.85, r * 0.8], null, 0.02 * sc, 'bone');           // elbow knob
    spike(elb, reg, [0, 0, -r * 0.5], [0, 0.35, -1], [0, 0.6, 0], 0.14 * sc, r * 0.45, 'dark');      // elbow spur
    rc(elb, reg, [0, 0, 0], [0, -L * 0.52, 0], r * 0.74, r * 0.42, 0.03 * sc);
    el(elb, reg, [0, -L * 0.14, r * 0.1], [r * 0.75, L * 0.14, r * 0.65], null, 0.03 * sc);         // forearm
    const wr = bone(elb, 0, -L * 0.52, 0, 0.2);
    rc(wr, hreg, [0, 0.03 * sc, 0], [0, -0.04 * sc, 0], r * 0.36, r * 0.4, 0.02 * sc);              // wrist, buried in the forearm
    const fj = hand(wr, hreg, n, fl, sc);
    return { sh, el: elb, wr, fj, b: [rx, rz, -0.5], ph: rand(0, 6) };
  };
  for (const s of [-1, 1]) mo.arms.push(Object.assign(arm('body', s < 0 ? 'handL' : 'handR', s * 0.25, 0.5, 0.02, -1.0, s * 0.25, 1.15, 0.05, 4, 0.11, 1), { s }));
  let xi = 0;
  for (const s of [-1, 1]) for (const [y, L] of [[0.3, 0.5], [0.14, 0.42]]) { const r = 'xa' + (xi++); mo.extra.push(Object.assign(arm(r, r, s * 0.15, y, 0.12, -0.4, s * 1.1, L, 0.026, 3, 0.06, 0.55), { s })); }
  // ================= tail: a long spined whip =================
  const tail = []; let tp = bone(hips, 0, -0.02, -0.12, 1.15);
  for (let i = 0; i < 16; i++) {
    const L = 0.14, r = 0.062 * (1 - i / 17) + 0.014;
    rc(tp, 'body', [0, 0, 0], [0, -L, 0], r, r * 0.93, 0.04);
    el(tp, 'body', [0, -L * 0.5, -r * 0.85], [r * 0.35, r * 0.5, r * 0.3], null, 0.015, 'bone');
    if (i % 2 === 0 && i < 15) spike(tp, 'body', [0, -L * 0.4, -r * 0.9], [0, -0.3, -1], [0, -0.6, 0], r * 1.6 + 0.02, r * 0.4 + 0.004);
    tail.push(tp); tp = bone(tp, 0, -L, 0, 0.06);
  }
  spike(tp, 'body', [0, 0, 0], [0, -1, 0], [0, 0, -0.3], 0.14, 0.022, 'dark');   // the barb
  // stand her on her toes
  root.updateMatrixWorld(true);
  { const f = V(); legs[0].ft.getWorldPosition(f); hips.position.y += 0.075 - f.y; root.updateMatrixWorld(true); }
  mo.hipY = hips.position.y;
  // ================= bake the flesh =================
  if (!GEO) {
    const t0 = performance.now();
    GEO = sculpt(prims, {
      body: { h: 0.018, amp: 0.006, freq: 34 }, head: { h: 0.0085, amp: 0.003, freq: 60 },
      handL: { h: 0.0065, amp: 0.0015, freq: 80 }, handR: { h: 0.0065, amp: 0.0015, freq: 80 },
      footL: { h: 0.008, amp: 0.0015, freq: 70 }, footR: { h: 0.008, amp: 0.0015, freq: 70 },
      xa0: { h: 0.0062 }, xa1: { h: 0.0062 }, xa2: { h: 0.0062 }, xa3: { h: 0.0062 },
    }, bones, shade);
    G.motherBake = { ms: Math.round(performance.now() - t0), verts: GEO.attributes.position.count, tris: GEO.index.count / 3 };
  }
  const body = new THREE.SkinnedMesh(GEO, m.body); body.castShadow = true; body.frustumCulled = false;
  root.add(body); body.bind(new THREE.Skeleton(bones)); mo.body = body;
  // kies nesting between the spines
  for (let i = 0; i < 3; i++) { const k = M.makeKey('key'); k.group.scale.setScalar(0.05); k.group.position.set(rr(-0.06, 0.06), 0.18 + i * 0.14, -0.2); k.group.rotation.set(rr(-1, 1), rr(0, 6), rr(-1, 1)); chest.add(k.group); k.glow = 0.4; mo.cords.push({ k }); }
  // ================= stolen faces pushing out through her chest =================
  mo.addFace = (key, dir, { scale = 0.3, emerge = 0 } = {}) => {
    const d = dir.clone().normalize(); const p = V(d.x * 0.19, 0.28 + d.y * 0.3, 0.02 + d.z * 0.16);
    const holder = new THREE.Group(); holder.position.copy(p); chest.add(holder);
    holder.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d));
    const hd = new THREE.Group(); hd.scale.setScalar(scale); holder.add(hd);
    const VH = blockHead({ ...M.CREW[key] }, hd, new THREE.MeshBasicMaterial({ color: 0x050505 }));
    hd.traverse((o) => { if (o.isMesh && o.material && o.material.color) { o.material = o.material.clone(); o.material.color.lerp(new THREE.Color(0x6a625c), 0.5); } });   // drained grey
    const ring = new THREE.Mesh(new THREE.TorusGeometry(scale * 0.17, scale * 0.06, 6, 16), m.membrane); ring.position.z = -scale * 0.02; holder.add(ring);
    const f = { key, holder, head: hd, VH, out: emerge, t: rand(0, 5), scale };
    hd.position.z = -scale * 0.25 * (1 - emerge); mo.faces.push(f); return f;
  };
  mo.spots = [V(0.35, 0.3, 1), V(-0.35, 0.25, 1), V(0, -0.15, 1), V(0.55, -0.25, 0.8), V(-0.55, -0.3, 0.8), V(0.15, 0.6, 0.9), V(-0.2, 0.62, 0.85), V(0.8, 0.1, 0.4)];
  mo.nextSpot = 0;
  faces.forEach((k) => mo.addFace(k, mo.spots[mo.nextSpot++], { emerge: 1 }));
  // ================= the gaze: gold light out of the sockets when she's big. stealth() reads mo.gaze =================
  const gazeL = new THREE.SpotLight(0xffc860, 0, 90, 0.22, 0.5, 1.2); root.add(gazeL, gazeL.target); mo.gazeL = gazeL;
  const beam = new THREE.Mesh(new THREE.ConeGeometry(7, 1, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd080, transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); G.world.add(beam); mo.beam = beam;
  mo.gaze = { root: new THREE.Object3D(), state: 'idle', name: 'THE MOTHER', update() {} };
  mo.sweep = { center: 0, amp: 0.7, period: 9, on: true };
  // ================= size: a person (1) .. leviathan (12+) =================
  mo.size = 1;
  mo.setSize = (s, dur = 2.5) => new Promise((res) => { const s0 = mo.size; let t = 0; const step = (dt) => { t += dt; const k = Math.min(1, t / dur), e = k * k * (3 - 2 * k); mo.size = s0 + (s - s0) * e; root.scale.setScalar(mo.size); if (k >= 1) { G.updaters.splice(G.updaters.indexOf(step), 1); res(); } }; G.updaters.push(step); });
  // ================= moving: walk, or run on all fours =================
  mo.moveTo = (p, speed = 5) => new Promise((res) => { mo.target = p.clone(); mo.speed = speed; mo.sweep.on = false; mo._res = res; });
  mo.stop = () => { mo.target = null; mo.speed = 0; if (mo._res) { const r = mo._res; mo._res = null; r(); } };
  const hw = V(), tgt = V(), glow = m.body.userData.glow;
  mo.update = (dt) => {
    mo.t += dt; const t = mo.t, S = mo.size;
    if (mo.target) {
      const P = root.position, dx = mo.target.x - P.x, dz = mo.target.z - P.z, d = Math.hypot(dx, dz);
      const want = Math.atan2(dx, dz); let dy = want - root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); root.rotation.y += dy * Math.min(1, dt * 8);
      const st = Math.min(d, mo.speed * dt); P.x += dx / (d || 1) * st; P.z += dz / (d || 1) * st;
      if (d < 0.15 * S + 0.05) mo.stop();
    }
    const run = clamp(mo.target ? mo.speed / (2.2 * S) : 0, 0, 1);
    mo.g += ((mo.target ? 1 : 0) - mo.g) * Math.min(1, dt * 6);
    mo.ph += dt * (mo.target ? mo.speed / (0.55 * S) : 0);
    const g = mo.g, ph = mo.ph, br = Math.sin(t * 1.3);
    // posture: hunched, breathing; drops onto all fours to run
    hips.position.y = mo.hipY - run * 0.34 + Math.abs(Math.sin(ph)) * 0.05 * g;
    waist.rotation.x = 0.75 + run * 0.55 + br * 0.03;
    chest.rotation.x = 0.45 + run * 0.15 + br * 0.04;
    chest.scale.set(1 + br * 0.025, 1, 1 + br * 0.04);
    legs.forEach((L, i) => { const p = ph + i * PI; L.th.rotation.x = L.b[0] + Math.sin(p) * 0.55 * g - run * 0.25; L.sh.rotation.x = L.b[1] + Math.max(0, Math.sin(p + 1.2)) * 0.7 * g + run * 0.3; L.mt.rotation.x = L.b[2] - Math.max(0, Math.sin(p + 0.4)) * 0.4 * g; });
    mo.arms.forEach((a, i) => {
      const p = ph + (i ? 0 : PI) + 0.6;
      if (mo.mode === 'scream') { a.sh.rotation.x += (-1.9 - a.sh.rotation.x) * Math.min(1, dt * 8); a.sh.rotation.z += (a.s * 1.0 - a.sh.rotation.z) * Math.min(1, dt * 8); a.el.rotation.x = -0.2; }
      else { a.sh.rotation.x = a.b[0] - run * 0.9 + Math.sin(p) * 0.7 * g * (0.4 + run) + Math.sin(t * 0.7 + a.ph) * 0.06; a.sh.rotation.z = a.b[1] + Math.sin(t * 0.5 + a.ph) * 0.05; a.el.rotation.x = a.b[2] - Math.max(0, Math.sin(p + 1)) * 0.6 * g; }
      a.fj.forEach((f, k) => f.forEach((j, n) => { if (n) j.rotation.x = 0.3 + (mo.mode === 'scream' ? -0.2 : Math.sin(t * 2 + k + a.ph) * 0.12); }));
    });
    mo.extra.forEach((a, i) => { const tw = Math.sin(t * (3 + i) + a.ph) > 0.85 ? Math.sin(t * 40) * 0.25 : 0; a.sh.rotation.x = a.b[0] + Math.sin(t * 0.9 + a.ph) * 0.2 + tw; a.el.rotation.x = -1.6 + Math.sin(t * 1.3 + a.ph) * 0.25; });
    tail.forEach((s, i) => { s.rotation.y = Math.sin(t * 1.7 - i * 0.45) * (0.08 + g * 0.06); if (i) s.rotation.x = 0.06 - run * 0.04 + Math.sin(t * 0.9 - i * 0.3) * 0.03; });
    // head twitches; the jaw sings or screams
    const tw = Math.sin(t * 0.73) > 0.92 ? Math.sin(t * 31) * 0.12 : 0;
    head.rotation.set(HEAD_BASE - run * 0.55 + tw * 0.5, Math.sin(t * 0.31) * 0.25 + tw, Math.sin(t * 0.43) * 0.12);
    jaw.rotation.x = mo.mode === 'scream' ? 0.7 + Math.sin(t * 40) * 0.05 : 0.04 + (0.5 + Math.sin(t * 2.4) * 0.5) * 0.24 * mo.sing;
    for (const e of mo.eyes) e.scale.setScalar(0.6 + mo.wake * 0.9 + Math.sin(t * 6) * 0.08);
    glow.value = 0.04 + mo.wake * 0.22 + Math.max(0, Math.sin(t * 1.4)) * 0.08;
    for (const c of mo.cords) c.k.update(dt, 0.2);
    for (const f of mo.faces) { f.t += dt; const mm = f.VH.mouth; if (mm) mm.scale.y = mm.userData.base.y * (1 + (0.5 + Math.sin(f.t * 2.4) * 0.5) * 3 * mo.sing); if (f.VH.eyes) f.VH.eyes.scale.y = Math.sin(f.t * 0.5) > 0.97 ? 0.1 : 1; f.head.position.z += (-f.scale * 0.25 * (1 - f.out) - f.head.position.z) * Math.min(1, dt * 0.6); }
    // gaze: big and standing still, she turns her whole body to look; small, she looks where she goes
    const sw = mo.sweep;
    if (!mo.target && sw.on) { mo.gazeYaw = sw.target != null ? sw.target : sw.center + Math.sin(t * PI * 2 / sw.period) * sw.amp; root.rotation.y += (mo.gazeYaw - root.rotation.y) * Math.min(1, dt * 1.5); }
    head.getWorldPosition(hw);
    const yaw = root.rotation.y + head.rotation.y;
    mo.gaze.root.position.set(hw.x, 0, Math.max(hw.z, mo.gazeMinZ ?? -1e9)); mo.gaze.root.rotation.y = yaw;
    const big = S > 3;
    gazeL.intensity = big ? 900 + mo.wake * 600 : 0; beam.visible = big;
    if (big) {
      tgt.set(hw.x + Math.sin(yaw) * 70, 0, hw.z + Math.cos(yaw) * 70);
      root.worldToLocal(gazeL.position.copy(hw)); root.worldToLocal(gazeL.target.position.copy(tgt));
      beam.position.copy(hw).add(tgt).multiplyScalar(0.5); beam.lookAt(tgt); beam.rotateX(-PI / 2); beam.scale.set(1, hw.distanceTo(tgt), 1);
    }
  };
  return mo;
}
