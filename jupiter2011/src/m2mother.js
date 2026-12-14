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
  // BULK: her body is heavy, all knotted muscle over the ribs; the skull and claws stay lean
  const BK = (reg, mat) => (reg === 'body' && mat === 'skin' ? 1.45 : reg === 'body' ? 1.2 : reg.startsWith('xa') ? 1.3 : 1);
  const rc = (b, reg, a, c, r1, r2, k = 0.03, mat = 'skin') => { const q = BK(reg, mat); prims.push({ b, reg, t: 'rc', a, c, r1: r1 * q, r2: r2 * q, k: k * q, mat }); };
  const el = (b, reg, c, rad, rot = null, k = 0.03, mat = 'skin') => { const q = BK(reg, mat); prims.push({ b, reg, t: 'el', c, rad: rad.map((v) => v * q), rot, k: k * q, mat }); };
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
  for (const s of [-1, 1]) for (const [y, L] of [[0.3, 0.5], [0.14, 0.42]]) { const r = 'xa' + (xi++); mo.extra.push(Object.assign(arm(r, r, s * 0.17, y, 0.13, -0.4, s * 1.1, L * 1.35, 0.03, 3, 0.08, 0.7), { s })); }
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
  // ================= attack: rear up, arms flung wide, jaw unhinged; then whip forward =================
  mo.evT = 2; mo.ev = null; mo.hy = 0; mo.hr = 0; mo.locked = 0; mo.lookAt = null; mo.lunge0 = null;
  mo.lunge = (p) => new Promise((res) => {
    mo.lunge0 = mo.t; mo.target = null; mo.sweep.on = false;
    if (p) root.rotation.y = Math.atan2(p.x - root.position.x, p.z - root.position.z);
    const from = root.position.clone(), dir = V(Math.sin(root.rotation.y), 0, Math.cos(root.rotation.y)), S0 = mo.size;
    let t = 0; const step = (dt) => { t += dt; if (t > 0.45 && t < 0.62) root.position.copy(from).addScaledVector(dir, 1.3 * S0 * (t - 0.45) / 0.17); if (t >= 0.95) { G.updaters.splice(G.updaters.indexOf(step), 1); mo.lunge0 = null; res(); } };
    G.updaters.push(step);
  });
  const hw = V(), tgt = V(), glow = m.body.userData.glow;
  const cv = V();
  // turn a joint, a little at a time, whichever way raises the probe, until it clears minY
  const lift = (b, ax, y, minY) => { let cur = y(); if (cur >= minY) return; let dir = 0;
    for (let it = 0; it < 8 && cur < minY; it++) {
      if (!dir) { b.rotation[ax] += 0.06; b.updateMatrixWorld(true); const up = y(); b.rotation[ax] -= 0.06; b.updateMatrixWorld(true); dir = up > cur ? 1 : -1; }
      b.rotation[ax] += dir * 0.06; b.updateMatrixWorld(true); const n = y(); if (n <= cur) { b.rotation[ax] -= dir * 0.06; b.updateMatrixWorld(true); break; } cur = n; } };
  // ================= scripted moves: mo.play('unfold' | 'sniff' | 'upside' | 'ripple' | 'faces' | 'reach', seconds) =================
  const backOut = (x) => { x = clamp(x, 0, 1); const c = 2.4; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
  mo.act = null; mo.stutter = 0; mo.sk = 0; mo.skHold = -1;
  mo.play = (k, dur = 2) => new Promise((res) => {
    if (mo.act) { const o = mo.act; mo.act = null; if (o.end) o.end(); o.res(); }
    const a = { k, t: 0, dur, res };
    if (k === 'unfold') a.arm = (i, rx, rz, ex) => { const f = a.fold ? a.fold(i) : 1; return [rx + (0.5 - rx) * f, rz, ex + (-2.5 - ex) * f]; };
    if (k === 'impale' || k === 'snatch') a.arm = (i, rx, rz, ex) => { const q = a.ap && a.ap[i]; if (!q) return [rx, rz, ex]; const w = a.aw ?? 1; return [rx + (q[0] - rx) * w, rz + (q[1] - rz) * w, ex + (q[2] - ex) * w]; };
    if (k === 'reach') a.arm = (i, rx, rz, ex, s) => { if (i !== 1) return [rx, rz, ex]; const k2 = a.reachK || 0; return [rx + (-1.6 - rx) * k2, rz + (s * 0.05 - rz) * k2, ex + (-0.12 - ex) * k2]; };
    mo.act = a;
  });
  mo.update = (dt) => {
    mo.t += dt; const t = mo.t, S = mo.size, LA = mo.lookTarget || mo.lookAt;   // stealth() sets lookTarget when she starts to notice you
    if (mo.target) {
      const P = root.position, dx = mo.target.x - P.x, dz = mo.target.z - P.z, d = Math.hypot(dx, dz);
      const want = Math.atan2(dx, dz); let dy = want - root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); root.rotation.y += dy * Math.min(1, dt * 8);
      const style0 = mo.gait || (mo.speed / (2.2 * S) > 0.55 ? 'gallop' : mo.walk || 'gecko');
      const burst = style0 === 'gecko' ? (Math.sin(mo.t * 2.7) + Math.sin(mo.t * 4.3) * 0.5 > -0.3 ? 1.7 : 0.04) : 1;   // a gecko darts, freezes, darts
      const st = Math.min(d, mo.speed * burst * dt); P.x += dx / (d || 1) * st; P.z += dz / (d || 1) * st;
      if (d < 0.15 * S + 0.05) mo.stop();
    }
    const run = clamp(mo.target ? mo.speed / (2.2 * S) : 0, 0, 1);
    mo.g += ((mo.target ? 1 : 0) - mo.g) * Math.min(1, dt * 6);
    mo.ph += dt * (mo.target ? mo.speed / (0.55 * S) : 0);
    const g = mo.g, ph = mo.ph;
    // stop-motion: her idle body only moves in held frames, ~11 a second, so she never looks like she's breathing right
    const tq = Math.floor(t * 11) / 11, br = Math.sin(tq * 1.3) + Math.sin(tq * 3.1) * 0.25;
    const style = mo.gait || (run > 0.55 ? 'gallop' : mo.walk || 'gecko');
    const stalk = mo.target && run < 0.55 && style !== 'prowl' ? 1 : 0;           // slow on all fours: the long arms plant ahead like front legs
    const prowl = mo.target && run < 0.55 && style === 'prowl' ? 1 : 0;          // slow on two: upright, heavy, arms hanging
    const gal = clamp((run - 0.45) * 2.2, 0, 1);                                 // fast: a horse's gallop, legs paired, spine folding and opening
    const phs = stalk ? Math.floor(ph * 5) / 5 : ph;                                // and the stalk jerks, limb by limb
    // ---- fits: every few seconds something in her goes wrong
    if ((mo.evT -= dt) <= 0 && mo.mode === 'idle') { mo.evT = rand(1.2, 3.6) / (0.5 + mo.wake); mo.ev = { k: ['snap', 'shudder', 'crack', 'claws', 'snap', 'still'][Math.floor(rand(0, 6))], t: 0, a: rand(-1, 1) > 0 ? 1 : -1, b: rand(0.6, 1.2) }; }
    const ev = mo.ev; if (ev) { ev.t += dt; if (ev.t > (ev.k === 'still' ? 2.2 : 1.1)) mo.ev = null; }
    const evk = (k) => (ev && ev.k === k ? ev : null);
    const ramp = (e, a, h, r) => (e.t < a ? e.t / a : e.t < a + h ? 1 : Math.max(0, 1 - (e.t - a - h) / r));   // snap in, hold, ease out
    const shud = evk('shudder') ? Math.sin(t * 61) * 0.06 * (1 - evk('shudder').t / 1.1) : 0;
    const still = evk('still') || (LA && mo.locked > 0.9) ? 0 : 1;          // the worst thing she does is stop moving
    // ---- lunge / scream overrides
    const L = mo.lunge0 != null ? t - mo.lunge0 : -1, rear = L < 0 ? 0 : L < 0.45 ? L / 0.45 : L < 0.62 ? 1 - (L - 0.45) / 0.17 : 0, strike = L < 0.45 ? 0 : clamp((L - 0.45) / 0.15, 0, 1);
    const scream = mo.mode === 'scream' ? 1 : 0, wide = Math.max(scream, rear);
    // stutter: whole frames of her go missing, like the tape is skipping. She jumps from pose to pose.
    if (mo.stutter > 0) { mo.stutter -= dt; mo.sk -= dt; if (mo.sk <= 0) mo.sk = rand(0.06, 0.24); }
    pose: {
    if (mo.stutter > 0 && mo.sk < mo.skHold) break pose;
    mo.skHold = mo.stutter > 0 ? rand(0, 0.12) : -1;
    // posture: hunched, breathing; drops onto all fours to run; rears up to strike
    hips.position.y = mo.hipY - run * 0.34 - stalk * 0.12 + Math.abs(Math.sin(phs)) * 0.05 * g + rear * 0.08;
    waist.rotation.x = 0.75 + run * 0.55 + stalk * 0.25 + br * 0.03 * still - rear * 0.55 + strike * 0.35 * (1 - rear) + shud;
    chest.rotation.x = 0.45 + run * 0.15 + stalk * 0.15 + br * 0.04 * still - rear * 0.55 - scream * 0.25 + shud * 0.7;
    chest.rotation.z = shud * 0.6 + (evk('crack') ? evk('crack').a * 0.12 * ramp(evk('crack'), 0.05, 0.4, 0.5) : 0);
    chest.scale.set(1 + br * 0.025 * still, 1, 1 + br * 0.04 * still);
    legs.forEach((Lg, i) => { const p = phs + i * (PI * (1 - gal) + 0.3 * gal); Lg.th.rotation.x = Lg.b[0] + Math.sin(p) * 0.55 * g - run * 0.25 - rear * 0.3; Lg.sh.rotation.x = Lg.b[1] + Math.max(0, Math.sin(p + 1.2)) * 0.7 * g + run * 0.3 + stalk * 0.25; Lg.mt.rotation.x = Lg.b[2] - Math.max(0, Math.sin(p + 0.4)) * 0.4 * g; });
    mo.arms.forEach((a, i) => {
      const p = phs + (i ? 0 : PI * (1 - gal) + 0.3 * gal) + 0.6 + PI * gal, s = a.s;
      let rx = a.b[0] - run * 0.9 + Math.sin(p) * 0.7 * g * (0.4 + run) + Math.sin(tq * 0.7 + a.ph) * 0.06 * still, rz = a.b[1] + Math.sin(tq * 0.5 + a.ph) * 0.05 * still, ex = a.b[2] - Math.max(0, Math.sin(p + 1)) * 0.6 * g;
      if (stalk) { rx = a.b[0] - 0.85 + Math.sin(p) * 0.75; ex = -0.15 - Math.max(0, Math.cos(p)) * 0.9; rz = a.b[1] + s * 0.25; }   // reach, plant, drag
      if (evk('claws') && (i === (evk('claws').a > 0 ? 1 : 0))) { const e = ramp(evk('claws'), 0.06, 0.5, 0.4); rx -= 1.3 * e; ex -= 0.9 * e; }
      if (mo.act && mo.act.arm) [rx, rz, ex] = mo.act.arm(i, rx, rz, ex, s);
      // spread wide (scream, rearing), then sweep in (strike)
      rx = rx * (1 - wide) + -2.75 * wide; rz = rz * (1 - wide) + s * 0.95 * wide; ex = ex * (1 - wide) - 1.05 * wide;   // claws up and hooked toward you
      rx = rx * (1 - strike) + -0.35 * strike * (1 - rear); rz = rz * (1 - strike) + s * 0.15 * strike;
      a.sh.rotation.x += (rx - a.sh.rotation.x) * Math.min(1, dt * (wide || strike ? 22 : 12)); a.sh.rotation.z += (rz - a.sh.rotation.z) * Math.min(1, dt * 14); a.el.rotation.x += (ex - a.el.rotation.x) * Math.min(1, dt * 14);
      const spaz = evk('claws') ? Math.sin(t * 47 + i) * 0.35 : 0;
      a.fj.forEach((f, k) => { f[0].rotation.z = (k - 1.5) * 0.13 * (1 + wide * 2.2); f.forEach((j, n) => { if (n) j.rotation.x = wide ? -0.25 + Math.sin(t * 38 + k) * 0.08 : 0.3 + Math.sin(tq * 2 + k + a.ph) * 0.12 * still + spaz; }); });
    });
    mo.extra.forEach((a, i) => { const tw = Math.sin(t * (3 + i) + a.ph) > 0.8 ? Math.sin(t * 44 + i) * 0.35 : 0; a.sh.rotation.x = a.b[0] + Math.sin(tq * 0.9 + a.ph) * 0.2 * still + tw - wide * 1.2; a.sh.rotation.z = a.b[1] + wide * a.s * 0.5; a.el.rotation.x = -1.6 + Math.sin(tq * 1.3 + a.ph) * 0.25 * still + wide * 1.3 + tw; });
    tail.forEach((s, i) => { s.rotation.y = Math.sin(t * (1.7 + g * 3) - i * 0.45) * (0.08 + g * 0.08 + rear * 0.1) * (still || 0.15); if (i) s.rotation.x = 0.06 - run * 0.04 + Math.sin(tq * 0.9 - i * 0.3) * 0.03 + rear * 0.04; });
    // ---- head: locks onto you, snaps, twists like an owl; the jaw sings, screams, unhinges
    let ly = 0, lp = 0;
    if (LA) { head.getWorldPosition(hw); const dx = LA.x - hw.x, dz = LA.z - hw.z; let a = Math.atan2(dx, dz) - root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); ly = clamp(a, -1.35, 1.35); lp = clamp(Math.atan2((LA.y ?? 1.6) - hw.y, Math.hypot(dx, dz)), -0.9, 0.9); }
    mo.locked += ((LA ? 1 : 0) - mo.locked) * Math.min(1, dt * 4);
    const snap = evk('snap') ? ramp(evk('snap'), 0.05, 0.55, 0.6) : 0;
    const wantY = LA ? ly : Math.sin(tq * 0.31) * 0.25 * still + snap * (evk('snap')?.a || 0) * 1.5 * (evk('snap')?.b || 0);
    const wantR = LA ? 0.35 * Math.sign(ly || 1) : Math.sin(tq * 0.43) * 0.12 * still + snap * (evk('snap')?.a || 0) * 0.9;   // the head tilts, curious
    mo.hy += (wantY - mo.hy) * Math.min(1, dt * (LA || snap ? 26 : 5)); mo.hr += (wantR - mo.hr) * Math.min(1, dt * (LA || snap ? 20 : 4));
    const tw = Math.sin(t * 0.73) > 0.92 ? Math.sin(t * 31) * 0.12 : 0;
    head.rotation.set(HEAD_BASE - run * 0.55 - stalk * 0.2 - lp + tw * 0.5 * still - rear * 0.5 - scream * 0.75, mo.hy + tw * still, mo.hr);
    neck.forEach((n, i) => { n.rotation.y = mo.hy * 0.12; n.rotation.z = (evk('crack') ? evk('crack').a * 0.35 * ramp(evk('crack'), 0.04, 0.4, 0.5) : 0) * (i === 1 ? 1 : 0.4); });
    jaw.rotation.x = wide ? 1.05 + Math.sin(t * 43) * 0.06 : LA && mo.locked > 0.9 ? 0.5 + Math.sin(t * 29) * 0.03 : 0.04 + (0.5 + Math.sin(tq * 2.4) * 0.5) * 0.24 * mo.sing;
    for (const e of mo.eyes) e.scale.setScalar(0.6 + mo.wake * 0.9 + Math.sin(t * 6) * 0.08);
    glow.value = 0.04 + mo.wake * 0.22 + Math.max(0, Math.sin(t * 1.4)) * 0.08;
    for (const c of mo.cords) c.k.update(dt, 0.2);
    for (const f of mo.faces) { f.t += dt; const mm = f.VH.mouth; if (mm) mm.scale.y = mm.userData.base.y * (1 + (0.5 + Math.sin(f.t * 2.4) * 0.5) * 3 * mo.sing); if (f.VH.eyes) f.VH.eyes.scale.y = Math.sin(f.t * 0.5) > 0.97 ? 0.1 : 1; f.head.position.z += (-f.scale * 0.25 * (1 - f.out) - f.head.position.z) * Math.min(1, dt * 0.6); }
    // ================= PERFORMANCE: scripted moves, layered over the base pose =================
    const act = mo.act;
    if (act) {
      if (!act.hold) act.t += dt; const T = act.t, D = act.dur, env = Math.min(1, T / 0.25, Math.max(0, (D - T) / 0.35));
      const seg = (st, d) => backOut((T - st) / d);
      if (act.k === 'unfold') {   // a crumpled heap on the floor, then joint by joint, each one landing with a snap
        const fH = 1 - seg(0.1, 0.7), fW = 1 - seg(0.6, 0.6), fC = 1 - seg(0.95, 0.55), fN = 1 - seg(1.3, 0.45), fHd = 1 - seg(1.6, 0.3), fT = 1 - seg(2.2, 0.9);
        hips.position.y -= 0.52 * fH;
        legs.forEach((Lg) => { Lg.th.rotation.x -= 1.1 * fH; Lg.sh.rotation.x += 1.5 * fH; Lg.mt.rotation.x -= 0.7 * fH; });
        waist.rotation.x += 0.95 * fW; chest.rotation.x += 0.85 * fC;
        neck.forEach((n) => { n.rotation.x += 0.65 * fN; }); head.rotation.x += 1.2 * fHd; head.rotation.z += 0.8 * fHd;
        tail.forEach((sg, i) => { sg.rotation.y += 0.32 * fT * (i < 12 ? 1 : 0.5); });
        mo.extra.forEach((a, i) => { const f = 1 - seg(2.6 + i * 0.12, 0.25); a.sh.rotation.x += 1.2 * f; a.el.rotation.x -= 1.0 * f; });
        act.fold = (i) => 1 - seg(1.9 + i * 0.4, 0.45);
      } else if (act.k === 'sniff') {   // neck out, the skull jerking in tiny held steps, tasting the air
        if ((act.jT = (act.jT || 0) - dt) <= 0) { act.jT = rand(0.05, 0.11); act.j = [rand(-0.14, 0.14), rand(-0.22, 0.22), rand(-0.12, 0.12)]; }
        neck.forEach((n) => { n.rotation.x -= 0.28 * env; }); chest.rotation.x += 0.15 * env;
        head.rotation.x += (act.j[0] - 0.2) * env; head.rotation.y += act.j[1] * env; head.rotation.z += act.j[2] * env;
        jaw.rotation.x += (Math.sin(T * 31) > 0.2 ? 0.1 : 0.02) * env;
      } else if (act.k === 'upside') {   // the skull turns over, all the way, and stays upside down while the rest of her keeps coming
        const k = clamp(backOut(T / 0.7), 0, 1.2) * Math.min(1, Math.max(0, (D - T) / 0.5));
        head.rotation.z += PI * 0.97 * k; neck[2].rotation.z += 0.3 * k;
      } else if (act.k === 'ripple') {   // a wave runs up her from the tail barb to the skull, like something moving under the skin
        const ch = [...tail].reverse().concat([waist, chest, ...neck, head]);
        ch.forEach((b, i) => { const w = Math.sin(T * 15 - i * 0.55) * 0.13 * env; b.rotation.x += w; b.rotation.z += w * 0.6; });
        hips.position.y += Math.sin(T * 15) * 0.02 * env; chest.scale.x *= 1 + Math.max(0, Math.sin(T * 15 - 18 * 0.55)) * 0.08 * env;
      } else if (act.k === 'faces') {   // the faces push out against the skin and scream, each in its own rhythm
        mo.faces.forEach((f, i) => { f.out = 1 + 1.3 * env; f.holder.scale.setScalar(1 + 0.55 * env + Math.sin(T * 41 + i) * 0.05 * env);
          const mm = f.VH.mouth; if (mm) mm.scale.y = mm.userData.base.y * (1 + 5 * env + Math.sin(T * 47 + i * 3) * 1.2 * env);
          f.head.rotation.z = Math.sin(T * 23 + i * 2) * 0.28 * env; f.head.rotation.y = Math.sin(T * 17 + i) * 0.32 * env; });
        chest.scale.x *= 1 + 0.07 * env; chest.scale.z *= 1 + 0.1 * env; chest.rotation.x -= 0.25 * env; head.rotation.x -= 0.3 * env;
        act.end = () => mo.faces.forEach((f) => { f.out = 1; f.holder.scale.setScalar(1); f.head.rotation.set(0, 0, 0); });
      } else if (act.k === 'impale') {   // one motion: the left hand takes you by the chest and lifts; the right draws back and goes through;
        // the skull comes down and the jaw closes; the left arm flings what's left away. Times are seconds into the move.
        const sg = (a0, b0) => clamp((T - a0) / (b0 - a0), 0, 1), sm = (x) => x * x * (3 - 2 * x);
        const grab = sm(sg(0, 0.4)), lift = sm(sg(0.55, 1.35)), cock = sm(sg(1.5, 1.95)), stab = sg(1.95, 2.07), pull = sm(sg(3.6, 4.0));
        const bite = sm(sg(2.65, 3.0)), chomp = sg(3.05, 3.12), fling = sm(sg(4.0, 4.35)), done = sm(sg(4.5, 5.2));
        const hold = (1 - fling);
        waist.rotation.x += (-0.3 * lift + 0.3 * stab * (1 - pull)) * (1 - done); chest.rotation.x += (-0.25 * lift + 0.22 * stab * (1 - pull) + 0.3 * bite * hold) * (1 - done);
        chest.rotation.y += (-0.35 * cock * (1 - stab) + 0.25 * stab * (1 - pull) + 0.6 * fling) * (1 - done);
        if (T > 2.07 && T < 2.9) { chest.rotation.z += Math.sin(T * 63) * 0.035; hips.position.y += Math.sin(T * 41) * 0.01; }   // the shudder as it goes in
        neck.forEach((n) => { n.rotation.x += 0.24 * bite * hold * (1 - done); });
        head.rotation.x += (0.4 * bite * hold - 0.25 * lift * (1 - bite)) * (1 - done); head.rotation.z += 0.35 * bite * hold * (1 - done);
        jaw.rotation.x += (1.05 * bite * (1 - chomp) + 0.12 * chomp * hold + Math.sin(T * 38) * 0.04 * chomp * hold) * (1 - done);
        // the arms: [shoulder x, shoulder z, elbow x]
        const L0 = [-1.45, -0.05, -0.2], L1 = [-2.05, 0.05, -1.0], L2 = [-0.5, -1.35, -0.25];
        const R0 = [0.35, 0.25, -2.3], R1 = [-1.5, -0.05, -0.15];
        const mix = (a0, b0, k2) => a0.map((v, n) => v + (b0[n] - v) * k2);
        let la = mix(L0, L1, lift); la = mix(la, L2, fling);
        let ra = mix([-0.4, 0.1, -0.6], R0, cock); ra = mix(ra, R1, stab); ra = mix(ra, [-0.4, 0.1, -0.6], pull);
        act.ap = [la, ra]; act.aw = Math.min(grab * 1.2, 1) * (1 - done);
        mo.grip = T > 0.35 && T < 4.12;   // the script hangs the victim off her left hand while this is true
        mo.stabbed = T > 2.02; mo.bitten = T > 3.08; mo.flung = T > 4.12;
      } else if (act.k === 'snatch') {   // the left hand shoots out, closes, and goes up: whoever it has is lifted off the floor, into the dark
        const sg = (a0, b0) => clamp((T - a0) / (b0 - a0), 0, 1), sm = (x) => x * x * (3 - 2 * x);
        const grab = sm(sg(0, 0.3)), up = sm(sg(0.45, 1.1));
        waist.rotation.x -= 0.45 * up * env; chest.rotation.x -= 0.3 * up * env; head.rotation.x -= 0.2 * up * env; jaw.rotation.x += 0.5 * up * env + Math.sin(T * 30) * 0.05 * up;
        act.ap = [[-1.5 + (-1.3) * up, -0.05, -0.2 - 0.15 * up], null]; act.aw = Math.min(1, grab * 1.2) * env;
        mo.grip = T > 0.25;
      } else if (act.k === 'reach') {   // one long arm comes up toward you, slow; the fingers spread, then curl shut one at a time
        const k = clamp(T / (D * 0.55), 0, 1), kk = k * k * (3 - 2 * k), a = mo.arms[1];
        chest.rotation.x += 0.18 * env; head.rotation.z += 0.45 * env; head.rotation.x += 0.15 * env;
        a.fj.forEach((f, n) => { const curl = clamp((T - D * 0.6 - n * 0.22) / 0.3, 0, 1) * env, sp = kk * env * (1 - curl);
          f[0].rotation.z = (n - 1.5) * (0.13 + 0.3 * sp); f.forEach((j, q) => { if (q) j.rotation.x = 0.1 - 0.25 * sp + 1.25 * curl + Math.sin(t * 29 + n) * 0.04; }); });
        act.reachK = kk * env;
      }
      if (T >= D) { mo.act = null; if (act.end) act.end(); act.res(); }
    }
    // ---- gaits on top of the base pose
    if (stalk && style === 'gecko') {   // low and splayed, the spine swinging side to side, the skull held dead still
      const w = Math.sin(phs), k = g;
      hips.position.y -= 0.1 * k; waist.rotation.y += w * 0.38 * k; chest.rotation.y -= w * 0.3 * k; waist.rotation.z += w * 0.12 * k;
      head.rotation.y -= (w * 0.38 - w * 0.3) * k; tail.forEach((sg, i) => { sg.rotation.y += Math.sin(phs - i * 0.5) * 0.12 * k; });
    }
    if (prowl) {   // up on two: tall, shoulders rolling, arms long and loose, the head low and forward
      const k = g; waist.rotation.x -= 0.42 * k; chest.rotation.x -= 0.2 * k; chest.rotation.y += Math.sin(ph) * 0.16 * k; head.rotation.x += 0.35 * k; hips.position.y += 0.06 * k;
      mo.arms.forEach((a, i) => { a.sh.rotation.x = a.sh.rotation.x * (1 - k * 0.7) + (0.2 + Math.sin(ph + (i ? PI : 0)) * 0.35) * k * 0.7; });
    }
    if (gal) {   // the gallop: back folds as the legs gather, opens as they push; the whole body bounds
      waist.rotation.x += Math.sin(phs) * 0.32 * gal; chest.rotation.x -= Math.sin(phs + 0.6) * 0.22 * gal; hips.position.y += Math.abs(Math.sin(phs)) * 0.12 * gal; head.rotation.x += Math.sin(phs + 0.6) * 0.15 * gal;
    }
    // the tail lags behind every turn she makes, then whips back past it
    { let yv = (root.rotation.y - (mo.lastY ?? root.rotation.y)); yv = Math.atan2(Math.sin(yv), Math.cos(yv)) / Math.max(dt, 1e-3); mo.lastY = root.rotation.y;
      mo.tlv = (mo.tlv || 0) + ((-yv * 0.12) - (mo.tl || 0)) * dt * 38; mo.tlv *= Math.exp(-dt * 4.5); mo.tl = clamp((mo.tl || 0) + mo.tlv * dt, -0.6, 0.6);
      tail.forEach((sg, i) => { sg.rotation.y += mo.tl * (0.4 + i / 10); }); }
    // ---- contact: the feet carry her weight on the floor, and nothing of her goes through it
    if (!mo.noGround) {
      const gy = root.position.y, probe = (o) => o.getWorldPosition(cv).y;
      root.updateMatrixWorld(true);
      let minF = 1e9; for (const Lg of legs) minF = Math.min(minF, probe(Lg.ft));
      const want = gy + 0.075 * S, dy = want - minF;
      if (dy > 0 || gal < 0.3) { hips.position.y += dy / S * (dy > 0 ? 1 : 0.6); root.updateMatrixWorld(true); }
      lift(chest, 'x', () => probe(head), gy + 0.32 * S); lift(neck[0], 'x', () => probe(head), gy + 0.3 * S);
      mo.arms.forEach((a) => lift(a.el, 'x', () => probe(a.wr), gy + 0.05 * S));
      lift(tail[2], 'x', () => probe(tail[tail.length - 1]), gy + 0.04 * S);
    }
    }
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
