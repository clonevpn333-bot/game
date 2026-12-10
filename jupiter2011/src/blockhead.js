// Block heads, in the style of the MARCHLIGHT characters: a rounded box head, a block nose and ears,
// layered block eyes (white, iris, pupil, glint) that squash to blink, block brows, a block mouth
// with lips, and hair and beards built from a few chunky pieces. The static parts are merged into
// one mesh per head (one draw call); eyes and mouth stay separate so they can animate.
import { THREE } from './core.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintFace, setFaceFrame, faceShell } from './facepaint.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const BOXES = new Map();
export function rbox(w, h, d, r = 0.2) {
  const rr = Math.min(w, h, d) * r, key = [w, h, d, rr].map((v) => v.toFixed(4)).join();
  if (BOXES.has(key)) return BOXES.get(key);
  const g = new THREE.BoxGeometry(w, h, d, 2, 2, 2);
  const P = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), inner = V(w / 2 - rr, h / 2 - rr, d / 2 - rr);
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    c.set(Math.max(-inner.x, Math.min(inner.x, v.x)), Math.max(-inner.y, Math.min(inner.y, v.y)), Math.max(-inner.z, Math.min(inner.z, v.z)));
    const off = v.clone().sub(c); if (off.lengthSq() > 0) off.setLength(rr);
    P.setXYZ(i, c.x + off.x, c.y + off.y, c.z + off.z);
  }
  g.computeVertexNormals();
  BOXES.set(key, g); return g;
}
// a rounded box that narrows toward the bottom (tb: bottom width, td: bottom depth, as fractions):
// smooth backs of skulls and hair shells, so a head reads as one shape and not a stack of slabs
const TBOX = new Map();
export function tbox(w, h, d, r, tb = 1, td = 1) {
  const key = [w, h, d, r, tb, td].map((v) => v.toFixed(4)).join();
  if (TBOX.has(key)) return TBOX.get(key);
  const g = rbox(w, h, d, r).clone(), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const t = (P.getY(i) + h / 2) / h;
    P.setX(i, P.getX(i) * (tb + (1 - tb) * t)); P.setZ(i, P.getZ(i) * (td + (1 - td) * t));
  }
  g.computeVertexNormals(); TBOX.set(key, g); return g;
}
// hair and beards get a strand texture: streaks along the length, clumps, darker roots (multiplies the vertex colour)
let STRANDS = null;
function strandTex() {
  if (STRANDS) return STRANDS;
  const n = 64, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data;
  const col = Array.from({ length: n }, () => 0.86 + Math.random() * 0.2), ph = Array.from({ length: n }, () => Math.random() * 6.28);
  for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) {
    const clump = 0.94 + 0.06 * Math.sin(i * 0.55 + Math.sin(y * 0.09) * 2), wave = 0.97 + 0.03 * Math.sin(y * 0.4 + ph[i]);
    const v = Math.min(1, col[i] * clump * wave * (0.95 + Math.random() * 0.06)) * 255;
    const k = (y * n + i) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  STRANDS = new THREE.CanvasTexture(c); STRANDS.colorSpace = THREE.SRGBColorSpace; STRANDS.magFilter = THREE.NearestFilter; STRANDS.wrapS = STRANDS.wrapT = THREE.RepeatWrapping;
  return STRANDS;
}
// collects coloured, placed boxes and merges them
export function blockBuilder() {
  const parts = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  return {
    add(geo, x, y, z, color, rx = 0, ry = 0, rz = 0, s = 1, color2 = null) {   // color2: the colour at the bottom (a fade)
      const g = geo.clone();
      const c = new THREE.Color(color), c2 = color2 != null ? new THREE.Color(color2) : null, n = g.attributes.position.count, a = new Float32Array(n * 3);
      g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yh = g.boundingBox.max.y - y0 || 1, k = new THREE.Color();
      for (let i = 0; i < n; i++) {
        k.copy(c); if (c2) k.lerp(c2, Math.pow(1 - (g.attributes.position.getY(i) - y0) / yh, 1.5));
        a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b;
      }
      q.setFromEuler(e.set(rx, ry, rz)); m4.compose(V(x, y, z), q, V(s, s, s)); g.applyMatrix4(m4);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g);
    },
    build() { return parts.length ? mergeGeometries(parts) : null; },
  };
}

// per-face shape: head size, nose, jaw. Units are MARCHLIGHT head units (head ~0.2 wide), scaled up below.
const SHAPE = {
  default: { w: 0.2, h: 0.22, d: 0.2, nose: [0.032, 0.042, 0.03], jaw: 1, lids: 0 },
  case: { w: 0.212, h: 0.22, d: 0.205, nose: [0.036, 0.04, 0.032], jaw: 1.06, lids: 0 },
  darren: { w: 0.194, h: 0.228, d: 0.2, nose: [0.04, 0.036, 0.03], jaw: 0.97, lids: 0.05, jawW: 0.82, cheek: 0.98, faceL: 0.012, chin: 0.4, smile: 0.6, mouthW: 1.2 },   // slim, long, all grin
  forest: { w: 0.19, h: 0.226, d: 0.198, nose: [0.03, 0.046, 0.032], jaw: 0.96, lids: 0 },
  algo: { w: 0.272, h: 0.206, d: 0.222, nose: [0.052, 0.04, 0.038], jaw: 1.16, lids: 0.4, round: 0.34, chub: 1 },   // wide oval face, chubby
  joe: { w: 0.2, h: 0.23, d: 0.202, nose: [0.034, 0.048, 0.032], jaw: 1.06, lids: 0.2, jawW: 0.96, cheek: 0.98, faceL: 0.014, chin: 0.5, smile: -0.45, eyeS: [0.95, 0.78], browTilt: 0.15 },   // square jaw, a flat scowl
  nick: { w: 0.204, h: 0.226, d: 0.202, nose: [0.04, 0.046, 0.034], jaw: 1.0, lids: 0.1, round: 0.3, jawW: 0.9, cheek: 1.04, faceL: 0.006, chin: 0.3, smile: 1, mouthW: 1.34, eyeS: [1.0, 0.8], browTilt: -0.04, ears: 1.35 },   // round face, ears out, a huge toothy grin
  rakai: { w: 0.196, h: 0.218, d: 0.198, nose: [0.042, 0.036, 0.03], jaw: 0.95, lids: 0, round: 0.22 },   // young, rounder
  kai: { w: 0.19, h: 0.238, d: 0.2, nose: [0.044, 0.04, 0.032], jaw: 1, lids: 0, jawW: 0.82, cheek: 0.98, faceL: 0.016, chin: 0.5, mouthW: 1.14, eyeS: [1, 0.92] },
  lacy: { w: 0.2, h: 0.226, d: 0.2, nose: [0.036, 0.044, 0.034], jaw: 1.0, lids: 0.12, jawW: 0.88, cheek: 0.97, faceL: 0.006, browTilt: 0.0, eyeS: [0.95, 0.82], eyeY: 0.112 },
  pollos: { w: 0.206, h: 0.226, d: 0.202, nose: [0.036, 0.046, 0.034], jaw: 1.0, lids: 0.15, round: 0.3, jawW: 0.92, cheek: 1.0, faceL: 0.006, chin: 0.2, eyeS: [0.95, 0.82], browTilt: 0.02 },
  nickeh: { w: 0.196, h: 0.232, d: 0.2, nose: [0.036, 0.048, 0.032], jaw: 1.0, lids: 0.1, round: 0.18, jawW: 0.86, cheek: 1.0, faceL: 0.014, chin: 0.4, smile: 1, mouthW: 1.28, eyeS: [1.0, 0.82], browTilt: -0.02, ears: 1.15 },   // longer face, a big open smile
  dax: { w: 0.194, h: 0.228, d: 0.2, nose: [0.042, 0.042, 0.032], jaw: 1.0, lids: 0.16, jawW: 0.84, cheek: 1.0, faceL: 0.012, chin: 0.4, smile: -0.1, eyeS: [1.0, 0.78], browTilt: 0.04 },   // slim, high cheekbones, a level stare
  myron: { w: 0.198, h: 0.244, d: 0.204, nose: [0.044, 0.042, 0.034], jaw: 1.04, lids: 0.06, jawW: 0.96, cheek: 0.98, faceL: 0.022, chin: 0.4, mouthW: 1.06, browTilt: 0.02 },
  ron: { w: 0.2, h: 0.222, d: 0.2, nose: [0.032, 0.04, 0.03], jaw: 0.96, lids: 0.28, round: 0.3, jawW: 0.84, cheek: 1.02, faceL: 0.004, chin: 0.2, smile: 0.35, eyeS: [1, 0.85] },
  ohne: { smile: -0.35, w: 0.206, h: 0.226, d: 0.204, nose: [0.036, 0.044, 0.034], jaw: 1.0, lids: 0.12, round: 0.28, jawW: 0.88, cheek: 0.98, faceL: 0.012, chin: 0.2, eyeS: [0.82, 0.8], browTilt: -0.02 },
  jason: { w: 0.206, h: 0.218, d: 0.2, nose: [0.036, 0.036, 0.03], jaw: 0.95, lids: 0, round: 0.3, jawW: 0.8, cheek: 1.1, faceL: 0.0, chin: 0.25, chinW: 0.55, smile: 1, mouthW: 1.32, eyeS: [1.12, 0.66], eyeY: 0.117, browTilt: -0.04 },
  mercer: { w: 0.208, h: 0.228, d: 0.206, nose: [0.036, 0.046, 0.034], jaw: 1.08, lids: 0.1, jawW: 1.04, cheek: 1.0, faceL: 0.012, chin: 0.5, eyeS: [0.9, 0.8], browTilt: 0.12 },
  donut: { w: 0.2, h: 0.222, d: 0.202, nose: [0.034, 0.04, 0.03], jaw: 0.98, lids: 0.12, round: 0.2, jawW: 0.84, cheek: 1.0, faceL: 0.004, chin: 0.25, smile: 0.1, eyeS: [1.02, 0.86] },   // young, narrow chin, a half-squint
  fair: { w: 0.19, h: 0.226, d: 0.196, nose: [0.03, 0.036, 0.028], jaw: 0.94, lids: 0, round: 0.36, jawW: 0.8, cheek: 1.0, faceL: 0.01, eyeX: 0.038, eyeY: 0.122, eyeS: [1.5, 1.75], browTilt: -0.1 },
  hollis: { w: 0.206, h: 0.232, d: 0.206, nose: [0.036, 0.05, 0.036], jaw: 1.06, lids: 0.22, jawW: 1.0, cheek: 0.98, faceL: 0.014, chin: 0.5, eyeS: [0.9, 0.85], browTilt: 0.04 },
  pratt: { w: 0.19, h: 0.226, d: 0.196, nose: [0.028, 0.044, 0.03], jaw: 0.92, lids: 0, jawW: 0.74, cheek: 0.98, faceL: 0.012, chin: 0.3, chinW: 0.6, eyeS: [1.05, 1.0] },
  vance: { w: 0.188, h: 0.234, d: 0.196, nose: [0.032, 0.048, 0.032], jaw: 0.96, lids: 0.3, jawW: 0.78, cheek: 0.92, faceL: 0.02, chin: 0.4, eyeS: [0.95, 0.9] },
};
const FACE = { eye: [0.044, 0.115], brow: [0.044, 0.153], mouthY: 0.05 };

// paint: the face is a painted portrait on the head (eyes, nose, mouth, brows), and only beards, hair and ears are blocks
export function blockHead(o, head, pupilM, S = 1.15, Y0 = 0.012, paint = false) {
  const sh = { ...SHAPE.default, ...(SHAPE[o.face] || {}) };
  const C = (c) => new THREE.Color(c);
  const skin = C(o.skin ?? 0xd29a72), skinD = skin.clone().multiplyScalar(0.86), skinL = skin.clone().multiplyScalar(1.04);
  const hair = C(o.hairColor ?? 0x2a1d14), dark = hair.clone().multiplyScalar(0.8);
  const browC = o.browColor != null ? C(o.browColor) : hair.clone().multiplyScalar(0.75);
  const lip = skin.clone().lerp(C(0xa03a3c), 0.42);
  const fz = sh.d / 2 + 0.005;                         // front of the face
  const B = blockBuilder();
  const at = (x, y, z) => [x * S, Y0 + y * S, z * S];
  const add = (w, h, d, r, x, y, z, col, rx = 0, ry = 0, rz = 0) => B.add(rbox(w * S, h * S, d * S, r), ...at(x, y, z), col, rx, ry, rz);
  const HB = blockBuilder();   // hair and beard, on their own strand-textured mesh
  const hatTop = o.bucket || o.cap ? 0.108 + sh.h / 2 + 0.008 : 9;   // under a hat, nothing of the hair sticks up through it
  const addH = (w, h, d, r, x, y, z, col, rx = 0, ry = 0, rz = 0) => y > hatTop ? null : HB.add(rbox(w * S, h * S, d * S, r), ...at(x, y, z), col, rx, ry, rz);
  const addTH = (w, h, d, r, tb, td, x, y, z, col, col2 = null) => HB.add(tbox(w * S, h * S, d * S, r, tb, td), ...at(x, y, z), col, 0, 0, 0, 1, col2);
  const FB = paint ? blockBuilder() : null;   // the skin pieces again, for the painted face to sit on
  const addS = (w, h, d, r, x, y, z, col, rx = 0, ry = 0, rz = 0, col2 = null) => { B.add(rbox(w * S, h * S, d * S, r), ...at(x, y, z), col, rx, ry, rz, 1, col2); if (FB) FB.add(rbox(w * S, h * S, d * S, r), ...at(x, y, z), col, rx, ry, rz); };
  // tapered, optionally fading to col2 at the bottom
  const addT = (w, h, d, r, tb, td, x, y, z, col, col2 = null) => B.add(tbox(w * S, h * S, d * S, r, tb, td), ...at(x, y, z), col, 0, 0, 0, 1, col2);
  // ---- head, jaw, nose, ears
  // v2 faces (jawW set) are built from a cranium, cheeks, a jaw and a chin, so every face can have its own shape:
  // a V-taper, a wide square jaw, round full cheeks, a long face, a strong chin
  const v2 = sh.jawW != null, cheekW = sh.cheek ?? 1, jawW = v2 ? sh.jawW : 0.96 * sh.jaw, fl = sh.faceL || 0, r0 = sh.round || 0.16;
  const crown = o.hair === 'buzz' ? hair.clone().lerp(skin, 0.12) : null;   // a buzz cut isn't geometry: the scalp itself is tinted, fading out down the sides
  if (!v2) addS(sh.w, sh.h, sh.d, r0, 0, 0.108, 0.005, crown || skin, 0, 0, 0, crown && skin);
  else {
    addS(sh.w, sh.h * 0.74, sh.d, r0, 0, 0.108 + sh.h * 0.13, 0.005, crown || skin, 0, 0, 0, crown && skin);   // cranium and brow
    addS(sh.w * cheekW, 0.075, sh.d * 0.96, Math.max(r0, 0.3), 0, 0.074, 0.008, skin);                         // cheeks
    addS(sh.w * (cheekW + jawW) / 2, 0.05, sh.d * 0.92, 0.35, 0, 0.044 - fl * 0.3, 0.01, skin);                // lower cheeks
    addS(sh.w * jawW, 0.05 + fl, sh.d * 0.84, 0.35, 0, 0.024 - fl / 2, 0.016, skin);                           // jaw
    if (!paint) add(Math.max(0.04, sh.w * jawW * (sh.chinW ?? 0.5)), 0.03, 0.05, 0.4, 0, 0.006 - fl, sh.d / 2 - 0.02 + (sh.chin || 0) * 0.014, skin);   // chin
  }
  {                                                      // one smooth back of the skull, tapering into the jaw and neck, so the
    const top = 0.108 + sh.h / 2, yb = 0.004 - fl, H = top - 0.012 - yb, Dd = sh.d * 0.62;   // layers don't show from behind
    addT(sh.w * 0.995, H, Dd, 0.42, Math.max(0.6, jawW * 0.92), 0.62, 0, yb + H / 2, 0.005 - sh.d / 2 + Dd / 2 - 0.001, crown || skin, crown && skin);
  }
  if (sh.chub) {                                         // big cheeks and a double chin
    for (const s2 of [1, -1]) addS(0.075, 0.06, 0.05, 0.45, s2 * (sh.w / 2 - 0.045), 0.07, sh.d / 2 - 0.012, skin);
    addS(sh.w * 0.62, 0.035, 0.08, 0.45, 0, -0.004, sh.d / 2 - 0.045, skin);
    add(sh.w * 0.5, 0.03, 0.07, 0.45, 0, -0.03, sh.d / 2 - 0.07, skinD);
  }
  if (!v2) addS(sh.w * 0.96 * sh.jaw, 0.07, sh.d * 0.92, 0.25, 0, 0.03, 0.012, skin);                 // jaw block, a touch wider on some
  const [nw, nh, nd] = sh.nose;
  if (!paint) {   // painted faces paint the nose
  add(nw, nh, nd, 0.25, 0, 0.086, fz + 0.008, skinD);
  add(nw * 0.7, 0.012, nd * 0.6, 0.3, 0, 0.068, fz + 0.012, skinD.clone().multiplyScalar(0.92));   // nostrils
  }
  const ek = sh.ears || 1;   // ear size (a few stick out)
  for (const s of [1, -1]) add(0.02 * ek, 0.045 * ek, 0.032, 0.3, s * (sh.w / 2 + 0.004 + 0.006 * (ek - 1)), 0.108, 0, skinD, 0, s * 0.25 * (ek - 1));
  for (const s of [1, -1]) add(0.006, 0.026 * ek, 0.016, 0.3, s * (sh.w / 2 + 0.015 * ek), 0.108, 0.002, skinD.clone().multiplyScalar(0.78));   // inner ear
  const my = FACE.mouthY - fl * 0.4, mw = sh.mouthW ?? 1, smile = sh.smile || 0;
  if (!paint) {
  // ---- sculpting: the planes that make a block face read as a person (all merged, so free to draw)
  const shade = skin.clone().lerp(skinD, 0.55);
  add(sh.w * 0.84, 0.02, 0.02, 0.45, 0, FACE.brow[1] - 0.014, fz - 0.007, skin);                 // brow ridge
  add(nw * 0.55, 0.032, 0.012, 0.35, 0, 0.114, fz + 0.001, skin);                                // nose bridge
  add(nw * 0.86, 0.018, 0.014, 0.45, 0, 0.074, fz + nd / 2 + 0.006, skinL);                       // nose tip
  for (const s of [1, -1]) {
    add(0.012, 0.016, 0.018, 0.45, s * nw * 0.56, 0.071, fz + 0.01, skinD);                       // nostril wings
    if (!sh.chub) add(0.05, 0.026, 0.02, 0.45, s * 0.064, 0.083, fz - 0.007, skinL);              // cheekbones
    add(0.005, 0.022, 0.005, 0.3, s * 0.036, 0.064, fz - 0.0015, shade, 0, 0, s * 0.32);          // faint smile lines
    add(0.03, 0.05, 0.012, 0.4, s * (sh.w * (v2 ? Math.min(cheekW, jawW + 0.1) : 1) / 2 - 0.02), 0.062, fz - 0.014, skinD);   // jaw-side shadow plane
  }
  add(0.01, 0.012, 0.004, 0.3, 0, FACE.mouthY + 0.016, fz + 0.001, skinD);                       // philtrum
  if (!v2 && !(o.beardStyle === 'full' || o.beard >= 0.1)) add(0.048, 0.022, 0.012, 0.45, 0, 0.014, fz - 0.003, skinL);   // chin
  // ---- lips (the dark slot is separate so it can open)
  add(0.04 * mw, 0.0105, 0.012, 0.25, 0, my + 0.0052, fz + 0.002, lip);
  add(0.036 * mw, 0.0105, 0.012, 0.25, 0, my - 0.0062 - smile * 0.006, fz + 0.002, lip.clone().multiplyScalar(0.86));
  if (smile) for (const s of [1, -1]) add(0.014, 0.009, 0.012, 0.3, s * 0.022 * mw, my + 0.006 + smile * 0.004, fz + 0.002, lip, 0, 0, s * 0.5);   // corners turned up
  }
  // ---- beard
  const bc = (o.beardColor != null ? C(o.beardColor) : hair.clone()).multiplyScalar(0.92);
  const bs = o.beardStyle || (o.beard >= 0.1 ? 'full' : o.beard ? 'stubble' : null);
  if (bs === 'full') {
    addH(sh.w * (v2 ? Math.max(jawW, 0.8) : 1) * 1.02, 0.07 + fl, 0.085, 0.3, 0, 0.018 - fl / 2 - (paint ? 0.016 : 0), 0.068, bc);              // jaw and chin (below the lips on a painted face)
    addH(0.07, 0.04, 0.03, 0.3, 0, -0.012, fz - 0.01, bc);                                      // chin point
    addH(0.064, 0.016, 0.018, 0.3, 0, my + 0.018, fz + 0.005, bc);                              // moustache
    for (const s of [1, -1]) addH(0.026, paint ? 0.09 : 0.11, 0.1, 0.3, s * (sh.w / 2 - 0.003), paint ? 0.066 : 0.08, 0.035, bc);   // sideburns into cheeks
    if (paint) for (const s of [1, -1]) addH(0.016, 0.034, 0.016, 0.35, s * 0.031 * mw, my - 0.004, fz - 0.001, bc);   // round the corners of the mouth
  } else if (bs === 'bushy') {                                                                 // a big beard: full cheeks, long under the chin, a heavy moustache
    const lo = bc.clone().multiplyScalar(0.85);
    const bt = my - 0.006, bh = 0.11 + fl;                                                          // up to just under the lip
    addH(sh.w * Math.max(jawW, 0.85) * 1.08, bh, 0.1, 0.4, 0, bt - bh / 2, 0.06, bc);
    for (const s of [1, -1]) {
      addH(0.055, 0.07, 0.06, 0.45, s * (sh.w / 2 - 0.028), my + 0.004, sh.d / 2 - 0.022, bc);   // full cheeks
      const x0 = 0.026 * mw, x1 = sh.w * 0.5; addH(x1 - x0, 0.034, 0.03, 0.45, s * (x0 + x1) / 2, my + 0.002, fz - 0.006, bc);   // beard right up to the corners of the mouth
    }
    addH(sh.w * 0.82, 0.08, 0.095, 0.45, 0, -0.05 - fl, 0.058, bc);                               // long under the chin
    addH(sh.w * 0.55, 0.05, 0.075, 0.5, 0, -0.095 - fl, 0.062, lo);                               // the end of it
    addH(0.078, 0.024, 0.026, 0.4, 0, my + 0.016, fz + 0.006, bc);                                // moustache over the lip
    for (const s of [1, -1]) addH(0.03, 0.1, 0.11, 0.35, s * (sh.w / 2 - 0.002), 0.07, 0.03, bc);
  } else if (bs === 'chin') {                                                                    // just a little beard on the chin
    addTH(0.03, 0.026, 0.014, 0.45, 0.6, 1, 0, 0.02 - fl * 0.5, fz - 0.004, bc);
  } else if (bs === 'goatee') {
    addTH(0.052, 0.045, 0.026, 0.4, 0.55, 1, 0, 0.006 - fl * 0.5, fz - 0.004, bc);               // chin beard, tapering to a point
    addH(0.05, 0.008, 0.012, 0.4, 0, my + 0.017, fz + 0.005, bc);                                 // thin moustache
    for (const s of [1, -1]) addH(0.008, 0.03, 0.01, 0.4, s * 0.029 * mw, my - 0.006, fz - 0.001, bc);   // down the sides of the mouth
  } else if (bs === 'mustache') {                                                               // a thin line of moustache, nothing else
    addH(0.05, 0.008, 0.01, 0.4, 0, my + 0.017, fz + 0.004, bc);
    addH(0.012, 0.012, 0.008, 0.4, 0, 0.004, fz - 0.002, skin.clone().lerp(bc, 0.5));               // a dot of chin hair
  } else if (bs === 'stubble' && !paint) {   // (a painted face paints its stubble)
    const st = skin.clone().lerp(bc, 0.38);
    add(sh.w * (v2 ? Math.max(jawW, 0.8) : 1) * 0.98, 0.05 + fl, 0.08, 0.2, 0, 0.022 - fl / 2, 0.065, st);
    add(0.05, 0.034, 0.02, 0.3, 0, 0.012, fz - 0.004, skin.clone().lerp(bc, 0.6));
    add(0.05, 0.012, 0.012, 0.3, 0, my + 0.018, fz + 0.003, st);
  }
  if (o.earrings) for (const s of [1, -1]) add(0.01, 0.014, 0.01, 0.3, s * (sh.w / 2 + 0.005), 0.075, 0.004, 0xd8d8d8);
  // ---- hair
  hairBlocks(o.hair === 'bald' ? add : addH, o, sh, hair, dark, skin, o.hair === 'bald' ? addT : addTH);
  // ---- static merge
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
  const mesh = new THREE.Mesh(B.build(), mat); mesh.castShadow = true; mesh.receiveShadow = true; head.add(mesh);
  const hg = HB.build();
  if (hg) { const hm = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ vertexColors: true, map: strandTex(), roughness: 0.7, metalness: 0 })); hm.castShadow = true; hm.receiveShadow = true; head.add(hm); }
  let faceTex = null;
  if (paint) {
    faceTex = paintFace({ face: o.face, w: sh.w * cheekW, EX: sh.eyeX ?? FACE.eye[0], EY: sh.eyeY ?? FACE.eye[1], my: FACE.mouthY - fl * 0.4, mw: sh.mouthW ?? 1, smile: sh.smile || 0,
      nw: sh.nose[0], lids: sh.lids || 0, esx: (sh.eyeS || [1, 1])[0], esy: (sh.eyeS || [1, 1])[1], tilt: sh.browTilt ?? 0.08, browY: sh.browY || 0, thick: !!o.thickBrows,
      buzz: crown && crown.getHex(THREE.SRGBColorSpace), top: 0.108 + sh.h / 2,
      thin: jawW < 0.85, stub: bs === 'stubble' || bs === 'chin' ? bc.getHex(THREE.SRGBColorSpace) : null, skin: skin.getHex(THREE.SRGBColorSpace), brow: browC.getHex(THREE.SRGBColorSpace), iris: o.iris ?? 0x4a3424, seed: [...(o.face || 'x')].reduce((h, ch) => h * 31 + ch.charCodeAt(0), 3) % 9973 });
    setFaceFrame(faceTex, false, false);
    const fm = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3 });
    const shell = new THREE.Mesh(faceShell(FB.build(), S, Y0), fm); shell.receiveShadow = true; head.add(shell);
  }
  // ---- eyes: white, iris, pupil, glint, on a group that squashes to blink
  const eyes = new THREE.Group(); head.add(eyes);
  const white = new THREE.MeshStandardMaterial({ color: 0xf2ede4, roughness: 0.4, emissive: 0x1a1a1a });
  const irisM = new THREE.MeshStandardMaterial({ color: o.iris ?? 0x4a3424, roughness: 0.35 });
  const glint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lidM = new THREE.MeshStandardMaterial({ color: skinD, roughness: 0.7 });
  const browM = new THREE.MeshStandardMaterial({ color: browC, roughness: 0.9 });
  const lashM = new THREE.MeshStandardMaterial({ color: browC.clone().multiplyScalar(0.55), roughness: 0.9 });
  const brows = [], EX = sh.eyeX ?? FACE.eye[0], EY = sh.eyeY ?? FACE.eye[1], [esx, esy] = sh.eyeS || [1, 1];
  for (const s of [1, -1]) {
    const eg = new THREE.Group(); eg.position.set(...at(s * EX, EY, fz)); eg.scale.set(esx, esy, 1); eg.userData.sy = esy; eyes.add(eg);
    const m = (geo, mt, x, y, z) => { const me = new THREE.Mesh(geo, mt); me.position.set(x * S, y * S, z * S); eg.add(me); return me; };
    m(rbox(0.034 * S, 0.03 * S, 0.01 * S, 0.3), white, 0, 0, 0);
    m(rbox(0.018 * S, 0.022 * S, 0.006 * S, 0.3), irisM, -s * 0.002, -0.002, 0.005);
    m(rbox(0.009 * S, 0.012 * S, 0.004 * S, 0.3), pupilM, -s * 0.002, -0.002, 0.008);
    m(rbox(0.005 * S, 0.005 * S, 0.002 * S, 0.2), glint, -s * 0.002 + 0.004, 0.004, 0.0105);
    m(rbox(0.038 * S, 0.0045 * S, 0.006 * S, 0.3), lashM, 0, 0.0145, 0.004);                     // upper lash line
    m(rbox(0.032 * S, 0.003 * S, 0.004 * S, 0.3), lidM, 0, -0.0145, 0.004);                      // lower lid
    if (sh.lids) m(rbox(0.038 * S, 0.03 * S * sh.lids, 0.014 * S, 0.3), lidM, 0, 0.015 - 0.015 * sh.lids, 0.004);  // heavy upper lid
    const br = new THREE.Mesh(rbox(0.048 * S, (o.thickBrows ? 0.017 : 0.013) * S, 0.012 * S, 0.3), browM);
    br.position.set(...at(s * EX, EY + 0.038 + (sh.browY || 0), fz + 0.004)); br.rotation.z = -s * (sh.browTilt ?? 0.08); head.add(br); brows.push(br);
  }
  // mouth: a dark slot that opens when talking (lips sit over it)
  const mouth = new THREE.Mesh(rbox(0.046 * S * mw, 0.022 * S, 0.012 * S, 0.2), new THREE.MeshStandardMaterial({ color: 0x2a1012, roughness: 0.6 }));
  mouth.position.set(...at(0, my - 0.002, fz - 0.004)); mouth.scale.set(1, 0.3 + (smile > 0.8 ? 0.35 : 0), 1); head.add(mouth);
  if (smile > 0.8) { const teeth = new THREE.Mesh(rbox(0.036 * S * mw, 0.007 * S, 0.004 * S, 0.3), new THREE.MeshStandardMaterial({ color: 0xf4f0e6, roughness: 0.4 })); teeth.position.set(0, 0.0045 * S, 0.0065 * S); mouth.add(teeth); }   // a big grin shows teeth
  mouth.userData.base = mouth.scale.clone();
  if (paint) { eyes.visible = false; mouth.visible = false; brows.forEach((b) => { b.visible = false; }); }
  return { mesh, eyes, mouth, brows, fz, S, Y0, paint, faceTex, setFrame: (shut, open) => faceTex && setFaceFrame(faceTex, shut, open), eyeY: Y0 + EY * S, eyeX: EX * S, front: fz * S };
}

// Hair as blocks: a cap over the crown and back of the head, plus a piece for the style.
function hairBlocks(add, o, sh, hc, dark, skin, addT) {
  const style = o.hair || 'short';
  if (style === 'bald') { add(sh.w * 0.9, 0.06, sh.d * 0.5, 0.3, 0, 0.2, -0.02, skin.clone().multiplyScalar(1.03)); return; }
  const W = sh.w + 0.016, D = sh.d + 0.018, top = 0.108 + sh.h / 2;
  if (style === 'durag') {                  // a tall black durag: smooth crown, a band across the brow, a seam, tails
    const sat = hc.clone().lerp(new THREE.Color(0x3a3a48), 0.18), hi = hc.clone().lerp(new THREE.Color(0x8a8aa0), 0.22);
    add(sh.w + 0.02, 0.13, sh.d + 0.02, 0.4, 0, top + 0.012, -0.006, sat);                     // the wrap over the crown
    add(sh.w * 1.0, 0.12, sh.d * 0.96, 0.5, 0, top + 0.075, -0.012, sat, -0.12);                 // pulled up, puffy
    add(sh.w * 0.86, 0.07, sh.d * 0.82, 0.5, 0, top + 0.13, -0.025, sat, -0.16);                  // the crown, bunched
    add(sh.w * 0.46, 0.025, sh.d * 0.34, 0.5, -0.02, top + 0.155, 0.02, hi, -0.16);               // satin catching the light
    add(sh.w + 0.026, 0.026, 0.03, 0.35, 0, top - 0.03, sh.d / 2 - 0.004, sat);               // band across the brow
    add(0.012, 0.15, 0.012, 0.4, 0, top + 0.07, sh.d / 2 - 0.012, hi, -0.5);                     // centre seam
    add(sh.w * 0.96, 0.1, 0.03, 0.3, 0, top - 0.08, -sh.d / 2 - 0.008, sat);                   // the back
    for (const s2 of [1, -1]) add(0.02, 0.07, sh.d * 0.7, 0.3, s2 * (sh.w / 2 + 0.008), top - 0.04, -0.02, sat);   // over the temples
    for (const s2 of [1, -1]) add(0.05, 0.12, 0.016, 0.4, s2 * 0.028, top - 0.19, -sh.d / 2 - 0.02, sat, 0.15, 0, s2 * 0.12);   // tails down the neck
    return;
  }
  if (style === 'locs' || style === 'twists') {   // short sides, twists springing out of the top (locs are longer and wilder)
    const long = style === 'locs', sc = hc.clone().lerp(skin, 0.4);
    addT(W - 0.006, 0.15, D - 0.006, 0.42, 0.86, 0.8, 0, top - 0.07, -0.004, sc, skin);         // faded sides and back
    add(W - 0.02, 0.03, D - 0.03, 0.3, 0, top + 0.002, 0.0, hc);                                // scalp
    const n = long ? 46 : 26, len = (long ? 0.12 : 0.04) * (o.hairH ?? 1), th = long ? 0.03 : 0.034;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, rr = Math.sqrt((i + 0.5) / n) * (sh.w * 0.5);                         // sunflower spread over the crown
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr * 0.95 + 0.004, tilt = rr / (sh.w * 0.5);
      const l = len * (0.8 + ((i * 7) % 5) * 0.08);
      add(th, l, th, long ? 0.45 : 0.5, x + Math.cos(a) * l * 0.25 * tilt, top + 0.01 + l * 0.42 * (1 - tilt * 0.45), z + Math.sin(a) * l * 0.25 * tilt, i % 4 ? hc : dark,
        Math.sin(a) * tilt * (long ? 1.25 : 0.5), 0, -Math.cos(a) * tilt * (long ? 1.25 : 0.5));
    }
    if (long) for (const s2 of [1, -1]) for (let j = 0; j < 4; j++) add(0.028, 0.11, 0.028, 0.45, s2 * (sh.w / 2 + 0.012), top - 0.035, 0.045 - j * 0.042, j % 2 ? dark : hc, 0, 0, s2 * 0.4);
    if (long) for (let j = 0; j < 5; j++) add(0.028, 0.1, 0.028, 0.45, -0.07 + j * 0.035, top - 0.04, -sh.d / 2 - 0.012, j % 2 ? dark : hc, -0.35, 0, 0);   // and at the back   // hanging by the ears
    return;
  }
  if (style === 'spiky') {                   // short, black, every spike standing straight up
    add(W - 0.008, 0.05, D - 0.008, 0.3, 0, top - 0.008, 0.004, hc);
    add(W - 0.008, 0.1, 0.02, 0.3, 0, top - 0.05, -sh.d / 2 - 0.002, hc);
    for (const s2 of [1, -1]) add(0.014, 0.06, sh.d * 0.7, 0.3, s2 * (sh.w / 2 + 0.002), top - 0.04, -0.015, hc);
    for (let i = 0; i < 44; i++) { const a = i * 2.39996, rr = Math.sqrt((i + 0.5) / 44) * sh.w * 0.5; const x = Math.cos(a) * rr, z = Math.sin(a) * rr * 0.92, tl = rr / (sh.w * 0.5);
      const l = 0.034 + ((i * 7) % 4) * 0.006; add(0.018, l, 0.018, 0.15, x + Math.cos(a) * l * 0.3 * tl, top + 0.012 + l * 0.45, z + Math.sin(a) * l * 0.3 * tl, i % 3 ? hc : dark, Math.sin(a) * tl * 0.75, 0, -Math.cos(a) * tl * 0.75); }
    return;
  }
  if (style === 'fringe') {                  // fluffy, a heavy fringe down over the forehead, over the ears
    add(W + 0.01, 0.055, D + 0.006, 0.4, 0, top + 0.008, -0.004, hc);
    addT(W + 0.006, 0.18, D * 0.62, 0.45, 0.82, 0.7, 0, top - 0.075, -D * 0.19 - 0.006, dark);
    for (const s2 of [1, -1]) add(0.032, 0.12, sh.d * 0.8, 0.35, s2 * (sh.w / 2 + 0.008), top - 0.05, -0.01, hc);
    add(W - 0.01, 0.06, 0.05, 0.4, 0.01, top - 0.035, sh.d / 2 + 0.002, hc, 0.2, 0, -0.06);       // the fringe, swept a touch to one side
    add(0.08, 0.05, 0.05, 0.4, -0.05, top - 0.02, sh.d / 2 + 0.008, dark, 0.25, 0, 0.1);
    add(0.1, 0.03, 0.1, 0.45, 0.02, top + 0.03, 0.02, hc, -0.2, 0, 0.12);                       // volume on top
    return;
  }
  if (style === 'textured') {               // a messy textured crop: faded sides, choppy tufts on top, pieces falling over the forehead
    const sc = hc.clone().lerp(skin, 0.5), root = hc.clone().multiplyScalar(0.62);
    addT(W - 0.006, 0.15, D - 0.006, 0.42, 0.86, 0.8, 0, top - 0.068, -0.004, hc.clone().lerp(sc, 0.4), skin);   // faded sides and back, skin showing low down
    add(W - 0.012, 0.04, D - 0.016, 0.35, 0, top + 0.004, 0.0, root);                             // darker roots
    // a big soft mop on top: overlapping rounded clumps, swept forward, lighter at the tips
    add(W + 0.012, 0.06, D - 0.004, 0.5, 0, top + 0.02, 0.004, hc);
    const tip = hc.clone().lerp(new THREE.Color(0xf4ead0), 0.25);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.39996, rr = Math.sqrt((i + 0.5) / 26) * sh.w * 0.55, x = Math.cos(a) * rr, z = Math.sin(a) * rr * 0.9;
      add(0.07, 0.05, 0.07, 0.5, x, top + 0.04 + ((i * 7) % 3) * 0.008, z + 0.01, i % 4 === 0 ? root.clone().lerp(hc, 0.5) : i % 3 ? hc : tip, 0.35 + Math.sin(i) * 0.2, i, Math.sin(i * 3) * 0.25);
    }
    for (let j = 0; j < 6; j++) add(0.042, 0.075, 0.03, 0.5, -0.075 + j * 0.03, top - 0.035 - (j % 2) * 0.012, sh.d / 2 + 0.014, j % 2 ? tip : hc, 0.45, 0, (j - 2.5) * 0.14);   // fringe falling onto the forehead
    for (const s2 of [1, -1]) add(0.03, 0.08, 0.06, 0.5, s2 * (sh.w / 2 + 0.006), top - 0.01, sh.d / 2 - 0.05, hc, 0.3, 0, s2 * 0.3);   // tufts over the temples
    return;
  }
  if (style === 'fluffy') {                 // big soft fluffy hair, a messy fringe down to the brows, over the ears
    const lo = hc.clone().multiplyScalar(0.8);
    add(W + 0.012, 0.07, D + 0.008, 0.45, 0, top + 0.014, -0.004, hc);
    addT(W + 0.008, 0.17, D * 0.62, 0.45, 0.82, 0.7, 0, top - 0.07, -D * 0.19 - 0.006, lo);   // the back, rounded over the skull
    for (const s2 of [1, -1]) add(0.034, 0.11, sh.d * 0.78, 0.45, s2 * (sh.w / 2 + 0.01), top - 0.045, -0.006, hc);
    for (let i = 0; i < 22; i++) { const a = i * 2.39996, rr = Math.sqrt((i + 0.5) / 22) * sh.w * 0.5; add(0.06, 0.045, 0.06, 0.5, Math.cos(a) * rr, top + 0.04 + (i % 3) * 0.008, Math.sin(a) * rr * 0.9, i % 4 ? hc : lo, 0, i, 0); }
    for (let j = 0; j < 5; j++) add(0.055, 0.06, 0.03, 0.5, -0.07 + j * 0.034, top - 0.024 - j * 0.009, sh.d / 2 + 0.008, j % 2 ? lo : hc, 0.4, 0, 0.42);   // fringe, swept across to one side
    add(0.07, 0.07, 0.04, 0.5, 0.06, top - 0.06, sh.d / 2 + 0.004, hc, 0.3, 0, 0.5);   // and falling past the brow
    return;
  }
  if (style === 'afro') {                    // a rounded crown of tight curls, short at the sides, one dyed streak
    const lo = hc.clone().multiplyScalar(0.8), dye = new THREE.Color(0xc8803a);
    addT(W - 0.004, 0.14, D - 0.004, 0.42, 0.88, 0.8, 0, top - 0.06, -0.004, hc);
    add(W + 0.03, 0.1, D + 0.02, 0.5, 0, top + 0.03, -0.006, hc);
    for (let i = 0; i < 40; i++) {
      const a = i * 2.39996, rr = Math.sqrt((i + 0.5) / 40) * (sh.w * 0.62), x = Math.cos(a) * rr, z = Math.sin(a) * rr * 0.95 - 0.004;
      const streak = x > 0.03 && x < 0.08 && z > -0.02;
      add(0.04, 0.038, 0.04, 0.5, x, top + 0.07 - (rr / (sh.w * 0.62)) ** 2 * 0.05, z, streak ? dye : i % 3 ? hc : lo, 0, i, 0);
    }
    for (let j = 0; j < 5; j++) add(0.04, 0.04, 0.03, 0.5, -0.07 + j * 0.035, top - 0.012, sh.d / 2 + 0.004 - (j % 2) * 0.006, j === 4 ? dye : hc, 0, j, 0);   // curls at the hairline
    return;
  }
  if (style === 'sweep') {                   // a long fringe swept across, right over one eye
    const lo = hc.clone().multiplyScalar(0.82), hi = hc.clone().lerp(new THREE.Color(0xf0c070), 0.3);
    addT(W + 0.004, 0.17, D + 0.004, 0.45, 0.86, 0.78, 0, top - 0.07, -0.006, lo);
    add(W + 0.016, 0.06, D + 0.01, 0.5, 0, top + 0.014, -0.004, hc);
    add(W * 0.82, 0.1, 0.045, 0.5, -0.022, top - 0.055, sh.d / 2 + 0.018, hc, 0.2, 0, 0.32);      // the fringe, down across the eye
    add(W * 0.5, 0.07, 0.04, 0.5, -0.05, top - 0.1, sh.d / 2 + 0.02, hi, 0.15, 0, 0.5);           // its tip, over the eye
    add(W * 0.6, 0.05, 0.06, 0.5, 0.03, top + 0.02, sh.d / 2 - 0.02, hi, -0.3, 0, 0.2);            // volume where it parts
    for (const s2 of [1, -1]) add(0.03, 0.12, sh.d * 0.7, 0.45, s2 * (sh.w / 2 + 0.01), top - 0.06, -0.01, hc);
    return;
  }
  if (style === 'swept') {                  // short at the sides, the top pushed up and back, a bit messy
    const sc = hc.clone().lerp(skin, 0.25), hi = hc.clone().lerp(new THREE.Color(0xc89a6a), hc.r + hc.g + hc.b < 0.3 ? 0.06 : 0.3);   // dark hair barely catches the light
    addT(W - 0.004, 0.15, D - 0.004, 0.42, 0.86, 0.8, 0, top - 0.068, -0.004, hc, sc);
    add(W - 0.01, 0.05, D - 0.02, 0.45, 0, top + 0.012, -0.004, hc);
    add(W - 0.03, 0.06, 0.07, 0.5, 0.005, top + 0.03, sh.d / 2 - 0.035, hi, -0.55, 0, 0.06);   // the front, swept up
    for (let i = 0; i < 9; i++) add(0.05, 0.035, 0.06, 0.5, -0.06 + (i % 5) * 0.03, top + 0.035 + (i % 2) * 0.006, 0.03 - Math.floor(i / 5) * 0.06, i % 2 ? hi : hc, -0.5, 0, (i - 4) * 0.08);
    return;
  }
  if (style === 'waves') {                  // short sides, a tall messy mop of waves pushed up, a few curls falling at the front
    const sc = hc.clone().lerp(skin, 0.3), hi = hc.clone().lerp(new THREE.Color(0xd0a878), hc.r + hc.g + hc.b < 0.3 ? 0.06 : 0.22), lo = hc.clone().multiplyScalar(0.72);
    addT(W - 0.004, 0.15, D - 0.004, 0.42, 0.86, 0.8, 0, top - 0.068, -0.004, hc, sc);
    const k = o.hairH ?? 1;                                                                       // how much volume on top (short hair: well under 1)
    add(W - 0.016, 0.07 * k, D - 0.03, 0.5, 0, top + 0.002 + 0.02 * k, -0.008, lo);              // the volume underneath
    for (let i = 0; i < 14; i++) {                                                                // clumps of waves, taller at the front
      const col = i % 5, row = Math.floor(i / 5), x = -0.072 + col * 0.036 + (row % 2) * 0.018, z = 0.05 - row * 0.055;
      add(0.056, (0.05 + (2 - row) * 0.008) * k, 0.062, 0.55, x, top + 0.004 + (0.046 + (2 - row) * 0.008 + (i % 3) * 0.006) * k, z, i % 3 === 1 ? hi : hc, -0.35 - (i % 2) * 0.2, 0, (col - 2) * 0.16);
    }
    for (let i = 0; i < 3; i++) add(0.026, 0.04, 0.022, 0.6, -0.03 + i * 0.028, top + 0.012 - (i % 2) * 0.006, sh.d / 2 + 0.002, i === 1 ? lo : hc, 0.3, 0, (i - 1) * 0.35);   // pieces over the forehead
    return;
  }
  if (style === 'buzz') return;   // painted on the scalp itself (see `crown`)
  if (style === 'fade') {                    // short sides, a block of tight curls on top
    const sc = hc.clone().lerp(skin, 0.45);
    addT(W - 0.006, 0.15, D - 0.006, 0.42, 0.86, 0.8, 0, top - 0.068, -0.004, sc, skin);
    for (let i = 0; i < 16; i++) { const a = (i * 2.4) % (Math.PI * 2), rr = 0.02 + (i % 4) * 0.022; add(0.05, 0.045, 0.05, 0.38, Math.cos(a) * rr, top + 0.022 + (i % 3) * 0.004, Math.sin(a) * rr * 0.9 + 0.012, i % 3 ? hc : dark); }
    add(W - 0.03, 0.04, 0.03, 0.35, 0, top + 0.005, sh.d / 2 - 0.006, hc);           // squared-off front
    return;
  }
  const capH = style === 'curly' ? 0.05 : style === 'short' ? 0.035 : 0.045;
  add(W, capH, D, 0.25, 0, top + capH / 2 - 0.012, 0.002, hc);
  addT(W, 0.16, D * 0.6, 0.42, 0.84, 0.72, 0, top - 0.064, -D * 0.2, dark);       // back, rounded over the skull
  for (const s of [1, -1]) add(0.02, 0.07, sh.d * 0.75, 0.25, s * (sh.w / 2 + 0.004), top - 0.045, -0.02, dark); // sides
  add(W - 0.006, 0.03, 0.03, 0.3, 0, top - 0.008, sh.d / 2 - 0.005, hc);         // fringe line
  if (style === 'short') add(0.12, 0.03, 0.08, 0.3, 0, top + 0.022, 0.04, hc);
  if (style === 'wavy' || style === 'curlyRed') {
    add(0.17, 0.055, 0.1, 0.3, 0.015, top + 0.025, 0.045, hc, -0.35, 0, 0.12);    // swept top
    add(0.06, 0.04, 0.06, 0.35, -0.07, top + 0.012, 0.03, dark);
    add(W, 0.06, 0.05, 0.3, 0, top - 0.13, -sh.d / 2 - 0.004, dark);              // longer at the back
  }
  if (style === 'curly') {
    for (let i = 0; i < 18; i++) { const a = (i * 2.4) % (Math.PI * 2), rr = 0.02 + (i % 4) * 0.025; add(0.06, 0.05, 0.06, 0.35, Math.cos(a) * rr, top + 0.03 + (i % 3) * 0.006, Math.sin(a) * rr - 0.01, i % 3 ? hc : dark); }
  }
  if (style === 'shaggy') {
    add(W, 0.2, 0.05, 0.25, 0, top - 0.12, -sh.d / 2 - 0.008, dark);              // long at the back
    for (const s of [1, -1]) add(0.03, 0.15, 0.08, 0.3, s * (sh.w / 2 + 0.008), top - 0.08, 0.035, hc);   // over the ears
    add(0.13, 0.05, 0.04, 0.3, 0.025, top - 0.032, sh.d / 2 + 0.006, hc, 0, 0, -0.18); // fringe falling across
    add(0.16, 0.05, 0.12, 0.3, 0, top + 0.02, 0.0, hc);
  }
}
