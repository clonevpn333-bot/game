// HER HEAD, in the sea. Only the head: a horse's skull grown to the size of a cathedral, antlers like dead forests,
// half sunk, jaw hanging open with the sea running into it. Built at much higher detail than her body, because you
// see it from a few metres away, over your shoulder, while it chases you across the water.
import { THREE } from './core.js';
import { sculpt, glowMaterial, fbm, vnoise } from './sculpt.js';
import { photoOn } from './phototex.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function shade(mat, x, y, z) {
  if (mat === 'bone') {   // old wet bone: stained, pitted, darker in the cracks
    const n = fbm(x * 18, y * 18, z * 18), dirt = Math.max(0, fbm(x * 6 + 7, y * 6, z * 6) - 0.4) * 1.9, pit = vnoise(x * 90, y * 90, z * 90), crack = Math.max(0, 1 - Math.abs(fbm(x * 9 + 3, y * 9, z * 9) - 0.5) / 0.012);
    const k = (0.8 + pit * 0.3) * (1 - Math.min(0.8, dirt)) * (1 - crack * 0.7);
    return [(0.3 + n * 0.1) * k, (0.26 + n * 0.08) * k, (0.18 + n * 0.06) * k, crack * crack * 0.8];
  }
  if (mat === 'skin') { const n = fbm(x * 12, y * 12, z * 12); return [0.03 + n * 0.03, 0.026 + n * 0.022, 0.024 + n * 0.016, 0]; }
  if (mat === 'barn') { const n = vnoise(x * 120, y * 120, z * 120); return [0.42 + n * 0.12, 0.4 + n * 0.1, 0.34 + n * 0.08, 0]; }   // barnacles
  if (mat === 'gum') { const n = vnoise(x * 50, y * 50, z * 50); return [0.12 + n * 0.05, 0.03, 0.03, 0.15]; }
  return [0.2, 0.2, 0.2, 0];
}

let GEO = null;
export function makeSeaHead() {
  const R = rng(4242), rr = (a, b) => a + (b - a) * R();
  const root = new THREE.Group(), bones = [], prims = [];
  const bone = (par, x = 0, y = 0, z = 0, rx = 0) => { const b = new THREE.Bone(); b.position.set(x, y, z); b.rotation.x = rx; par.add(b); bones.push(b); return b; };
  const rc = (b, reg, a, c, r1, r2, k = 0.02, mat = 'bone') => prims.push({ b, reg, t: 'rc', a, c, r1, r2, k, mat });
  const el = (b, reg, c, rad, rot = null, k = 0.02, mat = 'bone') => prims.push({ b, reg, t: 'el', c, rad, rot, k, mat });
  const carve = (b, reg, c, rad, rot = null, k = 0.008) => prims.push({ b, reg, t: 'el', c, rad, rot, k, mat: 'bone', sub: true });
  const chain = (b, reg, pts, r0, r1, k, mat) => { for (let i = 0; i < pts.length - 1; i++) rc(b, reg, pts[i], pts[i + 1], r0 + (r1 - r0) * i / (pts.length - 1), r0 + (r1 - r0) * (i + 1) / (pts.length - 1), k, mat); };
  const skull = bone(root, 0, 0, 0), jaw = bone(skull, 0, -0.055, -0.03, 0.35), neck = bone(skull, 0, -0.03, -0.12);
  // ---------- the skull
  el(skull, 'skull', [0, 0.03, -0.05], [0.1, 0.09, 0.12], null, 0.04);                    // cranium
  el(skull, 'skull', [0, 0.095, -0.1], [0.02, 0.055, 0.07], null, 0.025);                   // crest
  for (let i = 0; i < 5; i++) el(skull, 'skull', [0, 0.08 - i * 0.02, -0.16 - i * 0.012], [0.018, 0.014, 0.016], null, 0.012);   // occipital knobs
  rc(skull, 'skull', [0, 0.02, 0.04], [0, -0.025, 0.42], 0.075, 0.037, 0.05);             // the long muzzle
  rc(skull, 'skull', [0, 0.05, 0.06], [0, 0.002, 0.4], 0.052, 0.027, 0.035);              // nasal ridge
  el(skull, 'skull', [0, -0.03, 0.44], [0.048, 0.038, 0.044], null, 0.03);                 // nose end
  for (const s of [-1, 1]) {
    rc(skull, 'skull', [s * 0.088, -0.01, -0.05], [s * 0.072, -0.047, 0.13], 0.023, 0.018, 0.025);   // cheekbone
    el(skull, 'skull', [s * 0.07, 0.078, 0.06], [0.044, 0.023, 0.047], [0, 0, s * 0.3], 0.02);        // brow
    carve(skull, 'skull', [s * 0.072, 0.035, 0.075], [0.038, 0.034, 0.04], null, 0.01);              // eye socket, deep
    carve(skull, 'skull', [s * 0.076, 0.03, 0.06], [0.026, 0.024, 0.03], null, 0.006);
    carve(skull, 'skull', [s * 0.102, 0.05, -0.07], [0.03, 0.04, 0.052], null, 0.016);                // temple hollow
    carve(skull, 'skull', [s * 0.023, -0.02, 0.458], [0.015, 0.013, 0.032], [0, s * 0.3, 0], 0.006);  // nostril
    for (let i = 0; i < 7; i++) carve(skull, 'skull', [s * (0.05 - i * 0.002), -0.018 + i * 0.002, 0.14 + i * 0.042], [0.01, 0.016, 0.022], null, 0.006);   // pits down the muzzle
    for (let i = 0; i < 9; i++) carve(skull, 'skull', [s * 0.012 + Math.sin(i) * 0.006, 0.112 - i * 0.004, -0.02 - i * 0.02], [0.004, 0.006, 0.012], null, 0.003);   // a suture
    for (let i = 0; i < 6; i++) { const z = 0.1 + i * 0.05; carve(skull, 'skull', [s * (0.055 - i * 0.003), 0.03 - i * 0.004, z], [0.004, 0.012, 0.02], [0.4, 0, s * 0.4], 0.003); }   // cracks
  }
  // barnacles crusted over the muzzle and the crown
  for (let i = 0; i < 90; i++) { const z = rr(-0.12, 0.4), w = 0.06 - z * 0.06, a = rr(-1.2, 1.2), y = 0.035 + Math.cos(a) * (0.04 - z * 0.03) - (z > 0.1 ? z * 0.1 : 0);
    el(skull, 'skull', [Math.sin(a) * w, y, z], [rr(0.004, 0.009), rr(0.004, 0.008), rr(0.004, 0.009)], null, 0.004, 'barn'); }
  // ---------- the jaw: long, tusked, hanging half open
  for (const s of [-1, 1]) {
    chain(jaw, 'jaw', [[s * 0.078, 0.01, -0.05], [s * 0.068, -0.047, 0.06], [s * 0.042, -0.037, 0.25], [s * 0.023, -0.027, 0.4]], 0.024, 0.017, 0.025);
    for (let i = 0; i < 5; i++) carve(jaw, 'jaw', [s * (0.07 - i * 0.008), -0.04, 0.05 + i * 0.06], [0.006, 0.012, 0.02], null, 0.004);
  }
  el(jaw, 'jaw', [0, -0.028, 0.4], [0.038, 0.022, 0.042], null, 0.02);
  rc(jaw, 'jaw', [0, -0.012, 0.06], [0, -0.01, 0.38], 0.03, 0.018, 0.02, 'gum');            // the tongue, black-red
  // ---------- the neck going down into the water, spined
  rc(neck, 'neck', [0, 0, 0], [0, -0.3, -0.22], 0.085, 0.15, 0.06, 'skin');
  for (let i = 0; i < 6; i++) { const f = i / 6; el(neck, 'neck', [0, 0.06 - f * 0.25, -0.06 - f * 0.2], [0.026, 0.03, 0.026], null, 0.02); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) carve(neck, 'neck', [s * 0.088, -0.05 - i * 0.04, -0.02 - i * 0.035], [0.008, 0.03, 0.006], [0.6, 0, 0], 0.004);   // gill slits
  root.updateMatrixWorld(true);
  if (!GEO) GEO = sculpt(prims, { skull: { h: 0.0045, amp: 0.0018, freq: 120 }, jaw: { h: 0.0045, amp: 0.0016, freq: 120 }, neck: { h: 0.009, amp: 0.004, freq: 60 } }, bones, shade);
  const mat = glowMaterial({ roughness: 0.42, metalness: 0.04 }); mat.userData.glow.value = 0.06;
  const mesh = new THREE.SkinnedMesh(GEO, mat); mesh.frustumCulled = false; root.add(mesh); mesh.bind(new THREE.Skeleton(bones));
  // ---------- antlers: dead forests growing off her skull, every branch forking again
  const antM = new THREE.MeshStandardMaterial({ color: 0x5a4c3e, roughness: 0.75 }); photoOn(antM, 'fo_bark2', 1, 6, { normal: 2 });
  const ag = [], tips = [];
  const branch = (p, dir, len, r, depth) => {
    const pts = [p.clone()]; let q = p.clone(), d = dir.clone();
    for (let i = 0; i < 6; i++) { d.add(V(rr(-0.25, 0.25), rr(-0.1, 0.2), rr(-0.25, 0.25))).normalize(); q = q.clone().addScaledVector(d, len / 6); pts.push(q); }
    ag.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, r, 6, false));
    if (depth <= 0) { tips.push(q); return; }
    const n = depth > 1 ? 3 : 2;
    for (let k = 0; k < n; k++) { const at = pts[2 + Math.floor(R() * 4)], nd = d.clone().add(V(rr(-0.9, 0.9), rr(0.1, 0.7), rr(-0.9, 0.9))).normalize(); branch(at, nd, len * rr(0.45, 0.65), r * 0.6, depth - 1); }
    branch(q, d.clone().add(V(rr(-0.3, 0.3), 0.3, rr(-0.3, 0.3))).normalize(), len * 0.55, r * 0.65, depth - 1);
  };
  for (const s of [-1, 1]) branch(V(s * 0.06, 0.1, -0.08), V(s * 0.55, 0.75, -0.35).normalize(), 0.5, 0.016, 3);
  const ant = new THREE.Mesh(mergeTubes(ag), antM); skull.add(ant);
  // ---------- teeth: long, uneven, yellow-brown, some broken
  const toothM = new THREE.MeshStandardMaterial({ color: 0x9a8a62, roughness: 0.4 }), tg = [];
  for (let i = 0; i < 15; i++) { const z = 0.07 + i * 0.024, w = 0.054 - i * 0.002; for (const s of [-1, 1]) {
    const a = new THREE.ConeGeometry(0.008, rr(0.03, 0.075) * (R() < 0.15 ? 0.4 : 1), 6); a.rotateX(PI + rr(-0.2, 0.2)); a.rotateZ(s * rr(0, 0.2)); a.translate(s * w, -0.078 - (z - 0.07) * 0.1, z); tg.push(a); } }
  skull.add(new THREE.Mesh(mergeTubes(tg), toothM));
  const bg = [];
  for (let i = 0; i < 14; i++) { const z = 0.08 + i * 0.024, w = 0.05 - i * 0.002; for (const s of [-1, 1]) { const b = new THREE.ConeGeometry(0.007, rr(0.025, 0.06), 6); b.rotateX(rr(-0.2, 0.2)); b.translate(s * w * 0.92, -0.006, z + 0.03); bg.push(b); } }
  for (const s of [-1, 1]) { const cv = new THREE.CatmullRomCurve3([V(s * 0.05, -0.04, 0.08), V(s * 0.1, -0.075, 0.16), V(s * 0.145, -0.05, 0.235), V(s * 0.155, -0.005, 0.27)]), TS = 16, RS = 9, tusk = new THREE.TubeGeometry(cv, TS, 0.017, RS);
    const tp = tusk.attributes.position, c = V(), q = V();   // taper: thick and cracked at the root, a needle at the tip
    for (let i = 0; i < tp.count; i++) { const sg = Math.floor(i / (RS + 1)), u = sg / TS; cv.getPointAt(u, c); q.fromBufferAttribute(tp, i).sub(c).multiplyScalar((1 - u * 0.88) * (1 + 0.12 * Math.sin(i * 1.7))).add(c); tp.setXYZ(i, q.x, q.y, q.z); }
    tusk.computeVertexNormals(); bg.push(tusk); }
  jaw.add(new THREE.Mesh(mergeTubes(bg), toothM));
  // ---------- roots out of the sockets, kelp hanging off everything, dripping
  const rootM = new THREE.MeshStandardMaterial({ color: 0x2a2016, roughness: 0.9 }), kelpM = new THREE.MeshStandardMaterial({ color: 0x1c2a14, roughness: 0.6, side: THREE.DoubleSide });
  const rg = [], kg = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const p0 = V(s * 0.07, 0.035, 0.07), pts = [p0]; let q = p0.clone(); for (let k = 0; k < 6; k++) { q = q.clone().add(V(s * rr(0.005, 0.025), -rr(0.015, 0.04), rr(-0.02, 0.03))); pts.push(q); } rg.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, rr(0.003, 0.007), 5)); }
  for (let i = 0; i < 40; i++) { const t = tips[Math.floor(R() * tips.length)] || V(), at = R() < 0.5 ? t : V(rr(-0.06, 0.06), rr(-0.06, 0.02), rr(0, 0.4)), pts = [at.clone()]; let q = at.clone(); const L = rr(0.04, 0.16);
    for (let k = 0; k < 5; k++) { q = q.clone().add(V(rr(-0.01, 0.01), -L / 5, rr(-0.01, 0.01))); pts.push(q); } kg.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, rr(0.002, 0.005), 4)); }
  skull.add(new THREE.Mesh(mergeTubes(rg), rootM), new THREE.Mesh(mergeTubes(kg), kelpM));
  // ---------- eyes: gold pinpoints deep in the sockets, and the light they throw
  const gold = new THREE.MeshBasicMaterial({ color: 0xffc040, toneMapped: false }), eyes = [];
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), gold); e.position.set(s * 0.07, 0.035, 0.068); skull.add(e); eyes.push(e); }
  // points the water pours off (in skull space): along the upper jaw, the jaw tip, the antler bases
  const drip = [V(0.06, -0.08, 0.1), V(-0.06, -0.08, 0.1), V(0.04, -0.08, 0.3), V(-0.04, -0.08, 0.3), V(0, -0.05, 0.44), V(0.08, 0.08, -0.06), V(-0.08, 0.08, -0.06)];
  return { root, skull, jaw, neck, eyes, tips, drip, mesh };
}
// merge geometries that may or may not be indexed
function mergeTubes(gs) {
  const P = [], N = [];
  for (const g of gs) { const n = g.index ? g.toNonIndexed() : g; if (!n.attributes.normal) n.computeVertexNormals(); P.push(...n.attributes.position.array); N.push(...n.attributes.normal.array); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  // planar uv along the length, so bark textures wrap the antlers
  const uv = new Float32Array(P.length / 3 * 2); for (let i = 0; i < P.length / 3; i++) { uv[i * 2] = (P[i * 3] + P[i * 3 + 2]) * 8; uv[i * 2 + 1] = P[i * 3 + 1] * 8; } out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}
