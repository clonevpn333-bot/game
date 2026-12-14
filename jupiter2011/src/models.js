import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { THREE, G, rand, damp, clamp } from './core.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as TX from './textures.js';
import { blockHead, blockBuilder, rbox } from './blockhead.js';
import { photoOn } from './phototex.js';

const PI = Math.PI;
const V3 = THREE.Vector3;
const std = (color, roughness = 0.7, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

// the suit's canvas, lived in: off-white gone cream, grime worked into it, darker down the seams
function dirtySuitTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#d4c9b2'; x.fillRect(0, 0, 128, 128);
  const im = x.getImageData(0, 0, 128, 128), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 16; d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.8; }
  x.putImageData(im, 0, 0);
  for (let i = 0; i < 22; i++) {
    const cx = Math.random() * 128, cy = Math.random() * 128, r = 4 + Math.random() * 16, g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(${90 + Math.random() * 30},${68 + Math.random() * 20},${40},${0.12 + Math.random() * 0.16})`); g.addColorStop(1, 'rgba(90,70,45,0)');
    x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  x.fillStyle = 'rgba(70,56,40,0.35)'; for (const u of [31, 95]) x.fillRect(u, 0, 2, 128);   // seams down the sides
  x.fillStyle = 'rgba(70,56,40,0.18)'; for (let y = 0; y < 128; y += 32) x.fillRect(0, y, 128, 1);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export const MAT = {
  suit: new THREE.MeshStandardMaterial({ color: 0xffffff, map: dirtySuitTex(), bumpMap: TX.fabricTex(), bumpScale: 1.2, roughness: 0.92 }),
  band: new THREE.MeshStandardMaterial({ color: 0x8e2b25, roughness: 0.8 }),   // the crew's red: collar, shoulders, waist, knees
  suitDark: std(0x6f747b, 0.6, 0.3),
  joint: new THREE.MeshStandardMaterial({ color: 0xffffff, map: TX.rubberTex('#8e9399'), bumpMap: TX.rubberTex('#8e9399'), bumpScale: 2, roughness: 0.55, metalness: 0.5 }),
  glove: new THREE.MeshStandardMaterial({ color: 0x5a4232, map: TX.fabricTex(), roughness: 0.85 }),
  boot: new THREE.MeshStandardMaterial({ color: 0x4a3628, map: TX.rubberTex('#c9c6bf'), bumpMap: TX.rubberTex('#c9c6bf'), bumpScale: 2, roughness: 0.8 }),
  metal: std(0xa7adb3, 0.35, 0.85),
  darkMetal: std(0x2e3238, 0.45, 0.7),
  black: std(0x111214, 0.6),
  mouth: std(0x8a3c33, 0.5),
  iris: std(0x4a2e1a, 0.3),
  eyeWhite: new THREE.MeshStandardMaterial({ color: 0xf6f1e8, roughness: 0.18, emissive: 0x2a2724 }),
  catch: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  pupil: std(0x1b130e, 0.3),
  gunDark: std(0x24272c, 0.45, 0.6),
  gunMid: std(0x3b4048, 0.5, 0.5),
  gunPoly: std(0x2a2d31, 0.8, 0.1),
  orange: std(0xff6a1a, 0.5, 0.1),
  redDot: new THREE.MeshBasicMaterial({ color: 0xff2020 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x9fc4ff, roughness: 0.05, metalness: 0.9, transparent: true, opacity: 0.22, depthWrite: false }),
  visor: new THREE.MeshStandardMaterial({ color: 0xd9a54a, roughness: 0.08, metalness: 1, transparent: true, opacity: 0.6 }),
  white: std(0xf1f1ee, 0.55),
  etOrange: std(0xb8622a, 0.85),
  rust: std(0x8a3a22, 0.7, 0.3),
  concrete: std(0x6a6a68, 0.95),
  ice: new THREE.MeshStandardMaterial({ color: 0x9cb8cc, roughness: 0.3, metalness: 0.05, flatShading: true }),
  iceDark: new THREE.MeshStandardMaterial({ color: 0x6f93ab, roughness: 0.25, metalness: 0.1, flatShading: true }),
  foil: std(0xc99a3a, 0.45, 1),
  seam: std(0x8d8a82, 0.9),
  redStripe: std(0xc0281e, 0.8),
};
// tattoo sleeves: the arm's own skin with ink worked into it (scripts, crowns, roses, numbers)
const INK = new Map();
function inkSkin(skin) {
  if (INK.has(skin)) return INK.get(skin);
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const sc = new THREE.Color(skin), ink = sc.clone().multiplyScalar(0.32);
  x.fillStyle = '#' + sc.getHexString(); x.fillRect(0, 0, 128, 128);
  x.strokeStyle = x.fillStyle = '#' + ink.getHexString(); x.lineWidth = 2; x.globalAlpha = 0.85;
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 22; i++) {
    const px = rnd() * 128, py = rnd() * 128, k = (rnd() * 5) | 0;
    if (k === 0) { x.font = 'italic bold 11px serif'; x.fillText(['life', 'faith', 'EXIST', '1994', 'king'][i % 5], px - 14, py); }
    else if (k === 1) { x.beginPath(); x.moveTo(px - 7, py); x.lineTo(px - 7, py - 7); x.lineTo(px - 3, py - 3); x.lineTo(px, py - 9); x.lineTo(px + 3, py - 3); x.lineTo(px + 7, py - 7); x.lineTo(px + 7, py); x.closePath(); x.stroke(); }   // crown
    else if (k === 2) { for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(px + Math.cos(j * 1.6) * 3, py + Math.sin(j * 1.6) * 3, 5, 0, 6.3); x.stroke(); } }   // rose
    else if (k === 3) { x.beginPath(); x.moveTo(px - 10, py); for (let j = 0; j < 6; j++) x.quadraticCurveTo(px - 8 + j * 4, py - 6 + (j % 2) * 12, px - 6 + j * 4, py); x.stroke(); }   // linework
    else { x.globalAlpha = 0.35; x.fillRect(px - 8, py - 8, 16, 16); x.globalAlpha = 0.85; }   // shading
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 }); INK.set(skin, m); return m;
}
const O2M = std(0xb9b4a6, 0.5, 0.45), O2L = std(0x2a6a3a, 0.7);   // tank paint, green O2 label
const VISOR = new THREE.MeshStandardMaterial({ color: 0x1c140e, roughness: 0.1, metalness: 0.75, transparent: true, opacity: 0.78, depthWrite: false });
export const HAIR = { black: 0x15110f, brown: 0x4b2e1c, blonde: 0xd6b25e, ginger: 0xa9582a, grey: 0x5b5f66 };
export const SKIN = { light: 0xf0c4a2, fair: 0xf3cfb3, tan: 0xd39a70, brown: 0x9a6440, dark: 0x5c3a25 };

function mk(geo, mat, x = 0, y = 0, z = 0, parent, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  if (o.sx || o.sy || o.sz) m.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
  m.castShadow = o.shadow !== false; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
const Sph = (r, w = 16, h = 12, ...a) => new THREE.SphereGeometry(r, w, h, ...a);
const Cap = (r, l, c = 6, s = 12) => new THREE.CapsuleGeometry(r, l, c, s);
const Box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const RBox = (x, y, z) => new RoundedBoxGeometry(x, y, z, 2, Math.min(x, y, z) * 0.24);
const Cyl = (a, b, h, s = 16) => new THREE.CylinderGeometry(a, b, h, s);
const Tor = (r, t, a = 8, b = 20, arc = PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc);
// ---- anatomy: lathed profiles [radius, y] so a body has a chest, a waist, shoulders that slope,
// arms and legs that bulge and taper like real ones. Built once, shared by everyone.
const ANAT = {};
function lathe(key, pts, seg = 12) {
  if (ANAT[key]) return ANAT[key];
  const v = pts.slice().sort((a, b) => a[1] - b[1]).map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(v, seg); g.computeVertexNormals(); return (ANAT[key] = g);
}
const BODY = {
  torso: () => lathe('torso', [[0, -0.07], [0.13, -0.06], [0.165, 0.0], [0.17, 0.08], [0.156, 0.19], [0.148, 0.28], [0.16, 0.38], [0.178, 0.47], [0.188, 0.55], [0.182, 0.62], [0.158, 0.68], [0.11, 0.725], [0.065, 0.755], [0, 0.765]], 16),
  pelvis: () => lathe('pelvis', [[0, -0.13], [0.11, -0.115], [0.165, -0.05], [0.172, 0.02], [0.15, 0.07], [0, 0.085]], 14),
  upper: () => lathe('upper', [[0, 0.03], [0.068, 0.016], [0.086, -0.035], [0.081, -0.11], [0.077, -0.19], [0.066, -0.29], [0.057, -0.35], [0, -0.37]]),
  fore: () => lathe('fore', [[0, 0.02], [0.056, 0.006], [0.066, -0.055], [0.061, -0.13], [0.048, -0.23], [0.039, -0.3], [0, -0.31]]),
  thigh: () => lathe('thigh', [[0, 0.04], [0.098, 0.022], [0.118, -0.05], [0.112, -0.18], [0.096, -0.33], [0.08, -0.45], [0, -0.48]]),
  shin: () => lathe('shin', [[0, 0.03], [0.076, 0.012], [0.088, -0.09], [0.077, -0.2], [0.058, -0.33], [0.05, -0.4], [0, -0.42]]),
  finger: () => ANAT.finger || (ANAT.finger = new THREE.CapsuleGeometry(1, 1, 2, 6)),
};
function xf(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));
  return geo.applyMatrix4(m);
}
function limb(p0, p1, r, mat, parent) {
  const d = new V3().subVectors(p1, p0), len = d.length();
  const m = mk(Cap(r, Math.max(0.01, len - r * 2), 4, 10), mat, 0, 0, 0, parent);
  m.position.copy(p0).add(p1).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize());
  return m;
}

// =====================================================================
// ASTRONAUT – fully rigged procedural crew member
// =====================================================================
const clampG = (k) => Math.max(0.45, Math.min(1.6, k));
export function makeAstronaut(o = {}) {
  // clothes instead of the suit: pass `fit` (CREW keeps each one's own look as `offDuty`, e.g. fit: CREW.darren.offDuty)
  if (G.outside && o.helmet == null && !o.civ) o = { ...o, helmet: true, eva: true };   // nobody steps off the ship without a helmet and air
  const fit = o.fit && !o.suitColor && !o.eva ? o.fit : null;
  if (fit) o = { ...o, civ: true, suitColor: fit.top };
  const bulk = o.bulk || 1, belly = !!o.belly;
  const root = new THREE.Group();
  const rig = new THREE.Group(); rig.scale.setScalar(o.height || 1); root.add(rig);
  const hips = new THREE.Group(); hips.position.y = 0.98; rig.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const pupilM = MAT.pupil.clone();
  const S = o.suitColor ? new THREE.MeshStandardMaterial({ color: o.suitColor, roughness: fit && fit.shine ? 0.42 : 0.88, metalness: 0 }) : MAT.suit;   // civ: a jacket / hoodie instead of a suit
  const PANTS = fit ? new THREE.MeshStandardMaterial({ color: fit.pants ?? 0x23262c, roughness: 0.9 }) : S;
  const TRIM = fit && fit.trim != null ? new THREE.MeshStandardMaterial({ color: fit.trim, roughness: 0.7 }) : null;
  const HAND = fit ? new THREE.MeshStandardMaterial({ color: o.skin ?? SKIN.light, roughness: 0.75 }) : MAT.glove;
  const SHOE = fit ? new THREE.MeshStandardMaterial({ color: fit.shoes ?? 0xe8e6e0, roughness: 0.7 }) : MAT.boot;
  if (!MAT.suit.userData.weave) { MAT.suit.userData.weave = true; photoOn(MAT.suit, 'coverall', 5, 5, { normal: 0.7, map: false }); photoOn(MAT.glove, 'coverall', 3, 3, { normal: 0.5, map: false }); }   // the suit's canvas weave
  // cloth you can feel: the coverall wears its painted canvas; everything else gets the weave as bumps only
  if (fit) for (const m of new Set([S, PANTS])) photoOn(m, fit.tex || 'coverall', 3, 3, { normal: 0.9, map: !!fit.tex });
  if (fit && fit.jeans) photoOn(PANTS, 'denim', 2, 3, { normal: 0.8 });   // real denim (Mission One, the last day on Earth)
  if (fit && fit.flannel) photoOn(S, 'flannel', 2, 2, { normal: 0.6 });
  // a flight suit: the photographed nylon twill, tinted to each one's colour (the photo is mid-grey, so lift the tint to match)
  if (o.suitColor && !fit && photoOn(S, 'suit_fabric', 2.5, 2.5, { normal: 0.8, keepColor: true })) S.color.multiplyScalar(2.2);

  let pack = null;
  const puff = fit ? 1 : 1.13, tz = 0.8 * (belly ? 1.18 : 1);   // a pressure suit is puffier than a jacket
  mk(BODY.pelvis(), PANTS, 0, 0.02, 0, hips, { sx: bulk * 1.12 * puff, sz: 0.82 * puff });
  const front = 0.188 * tz * puff + 0.01;
  mk(BODY.torso(), S, 0, 0, 0, torso, { sx: bulk * 1.26 * puff, sz: tz * puff });
  if (belly) mk(Sph(0.25), S, 0, 0.22, 0.05, torso, { sx: bulk * 0.95, sy: 0.85, sz: 0.95 });
  const BAND = o.suitColor ? MAT.joint : MAT.band;
  if (!fit) mk(Tor(0.15, 0.05, 8, 20), BAND, 0, 0.7, 0, torso, { rx: PI / 2 });   // collar
  else {
    mk(Tor(0.13, 0.04, 8, 20), fit.hood ? S : (TRIM || S), 0, 0.7, 0, torso, { rx: PI / 2 });                         // collar
    if (fit.hood) mk(Sph(0.16), S, 0, 0.66, -0.12, torso, { sx: 1.2 * bulk, sy: 0.6, sz: 0.8 });                      // hood bunched at the back
    if (fit.zip) mk(Box(0.014, 0.5, 0.01), TRIM || MAT.joint, 0, 0.38, 0.205 * (belly ? 1.18 : 1) * 1.0, torso, { shadow: false });   // zip
    if (fit.hood) for (const sd of [-1, 1]) mk(Cyl(0.006, 0.006, 0.16, 5), MAT.joint, sd * 0.05, 0.56, 0.2, torso, { shadow: false });   // drawstrings
    if (fit.chain) mk(Tor(0.12, 0.007, 5, 22), new THREE.MeshStandardMaterial({ color: 0xd8a83a, roughness: 0.3, metalness: 0.9 }), 0, 0.66, 0.035, torso, { rx: PI / 2 + 0.45, shadow: false });   // a gold chain
  }
  if (!o.civ) {
  // chest control unit
  mk(Box(0.26, 0.15, 0.07), MAT.suitDark, 0, 0.42, front, torso);
  [[0xff3b2f, -0.07], [0x3b8bff, 0], [0xffd23b, 0.07]].forEach(([c, x]) => mk(Box(0.035, 0.035, 0.02), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6 }), x, 0.44, front + 0.04, torso, { shadow: false }));
  // mission patch + name tape
  const patch = mk(new THREE.CircleGeometry(0.055, 24), new THREE.MeshStandardMaterial({ map: TX.patchTex(), roughness: 0.7 }), 0.12 * bulk, 0.55, front - 0.012, torso, { shadow: false });
  patch.rotation.y = 0.25;
  mk(Box(0.12, 0.03, 0.01), MAT.suitDark, -0.12 * bulk, 0.56, front - 0.01, torso, { ry: -0.25, shadow: false });
  // waist bearing + hoses from the chest unit round to the pack
  mk(Tor(0.2 * bulk, 0.034, 8, 24), BAND, 0, 0.06, 0, torso, { rx: PI / 2, sz: 1, sy: 0.82 * (belly ? 1.18 : 1) });   // waist band
  for (const sd of [-1, 1]) mk(Cyl(0.03, 0.03, 0.04, 10), MAT.darkMetal, sd * 0.1, 0.4, front + 0.035, torso, { rx: PI / 2, shadow: false });
  // EVA kit, only worn off the ship (setHelmet puts it on with the helmet): the pack, two O2 tanks, hoses
  pack = new THREE.Group(); torso.add(pack); pack.visible = !!o.helmet;
  for (const sd of [-1, 1]) mk(Tor(0.16, 0.016, 6, 14, PI * 0.9), MAT.joint, sd * 0.2 * bulk, 0.4, front * 0.4, pack, { ry: sd * PI / 2, rz: 0.2, shadow: false });
  mk(RBox(0.44, 0.56, 0.2), S, 0, 0.4, -0.26, pack);
  mk(RBox(0.38, 0.1, 0.2), MAT.suitDark, 0, 0.72, -0.26, pack);
  mk(Box(0.46, 0.04, 0.21), MAT.band, 0, 0.18, -0.26, pack, { shadow: false });
  for (const sd of [-1, 1]) {   // the O2 tanks: painted cylinders, domed, a red valve on top, a hose round to the collar
    mk(Cyl(0.065, 0.065, 0.44, 12), O2M, sd * 0.11, 0.42, -0.42, pack);
    mk(Sph(0.065, 12, 6, 0, PI * 2, 0, PI / 2), O2M, sd * 0.11, 0.64, -0.42, pack);
    mk(Sph(0.065, 12, 6, 0, PI * 2, PI / 2, PI / 2), O2M, sd * 0.11, 0.2, -0.42, pack);
    mk(Cyl(0.022, 0.022, 0.05, 8), MAT.band, sd * 0.11, 0.72, -0.42, pack);
    mk(Box(0.1, 0.04, 0.004), O2L, sd * 0.11, 0.46, -0.487, pack, { shadow: false });
    mk(Tor(0.12, 0.014, 6, 12, PI * 0.8), MAT.joint, sd * 0.11, 0.73, -0.3, pack, { ry: PI / 2, rz: PI * 0.1, shadow: false });
  }

  }
  // head
  const head = new THREE.Group(); head.position.y = 0.78; head.scale.setScalar(1.26); torso.add(head);   // nearer real proportions
  const neckM = new THREE.MeshStandardMaterial({ color: new THREE.Color(o.skin || SKIN.light).multiplyScalar(0.85), roughness: 0.8 });
  mk(Cyl(0.064, 0.074, 0.15, 12), neckM, 0, 0.025, -0.012, head);
  // block head in the MARCHLIGHT style (see blockhead.js)
  const VH = blockHead(o, head, pupilM, undefined, undefined, true);
  const eyes = VH.eyes, mouth = VH.mouth;
  if (o.headset) { // gaming headset over the top
    const hm = MAT.black;
    mk(Tor(0.15, 0.01, 6, 24, PI), hm, 0, 0.17, -0.01, head, { sx: 0.95 });
    for (const s of [-1, 1]) { mk(Cyl(0.04, 0.04, 0.028, 16), hm, s * 0.142, 0.13, -0.01, head, { rz: PI / 2 }); mk(Cyl(0.03, 0.03, 0.03, 12), MAT.joint, s * 0.152, 0.13, -0.01, head, { rz: PI / 2 }); }
    mk(Cap(0.005, 0.07, 3, 6), hm, -0.14, 0.085, 0.05, head, { rx: 1.2, rz: 0.2 });
  }
  if (o.glasses === 'round') { // thin round wire frames
    const gm = new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.4, metalness: 0.6 }), gz = VH.front + 0.014, ey = VH.eyeY, ex = VH.eyeX;
    for (const sd of [1, -1]) {
      mk(Tor(0.03, 0.0035, 6, 20), gm, sd * ex, ey, gz, head, { shadow: false });
      mk(Box(0.004, 0.004, 0.12), gm, sd * 0.118, ey + 0.008, gz - 0.06, head, { shadow: false });
    }
    mk(Box(0.026, 0.004, 0.004), gm, 0, ey + 0.008, gz, head, { shadow: false });
  } else if (o.glasses) { // block frames
    const gm = MAT.black, gz = VH.front + 0.016, ey = VH.eyeY, ex = VH.eyeX, am = o.glassArms != null ? std(o.glassArms, 0.5) : gm;   // arms can be a colour
    for (const sd of [1, -1]) {
      mk(Box(0.05, 0.008, 0.008), gm, sd * ex, ey + 0.026, gz, head, { shadow: false }); mk(Box(0.05, 0.008, 0.008), gm, sd * ex, ey - 0.024, gz, head, { shadow: false });
      for (const t of [-1, 1]) mk(Box(0.008, 0.05, 0.008), gm, sd * ex + t * 0.025, ey, gz, head, { shadow: false });
      mk(Box(0.008, 0.008, 0.13), am, sd * 0.122, ey + 0.012, gz - 0.065, head, { shadow: false });
    }
    mk(Box(0.022, 0.008, 0.008), gm, 0, ey + 0.016, gz, head, { shadow: false });
  }

  if (o.mask) { // a cloth mask over the mouth and nose, tied at the back
    const mm = new THREE.MeshStandardMaterial({ color: o.mask, roughness: 0.95 }), fz = VH.front;
    mk(RBox(0.205, 0.1, 0.05), mm, 0, VH.eyeY - 0.07, fz + 0.006, head, { shadow: false });
    mk(RBox(0.07, 0.05, 0.03), mm, 0, VH.eyeY - 0.052, fz + 0.03, head, { shadow: false });   // over the nose
    for (const yy of [-0.06, -0.085]) mk(Box(0.17, 0.003, 0.004), new THREE.MeshStandardMaterial({ color: 0x34343a, roughness: 0.9 }), 0, VH.eyeY + yy, fz + 0.032, head, { shadow: false });   // pleats
    for (const sd of [-1, 1]) mk(Box(0.006, 0.012, 0.12), mm, sd * 0.104, VH.eyeY - 0.035, fz - 0.07, head, { rx: 0.35, shadow: false });   // ear loops
    mouth.visible = false;
  }
  if (o.bucket) { // a bucket hat, sunglasses pushed up on the brim
    const bm = new THREE.MeshStandardMaterial({ color: o.bucket, roughness: 0.95 });
    mk(Cyl(0.15, 0.172, 0.1, 18), bm, 0, 0.285, -0.004, head, { sz: 1.06 });
    mk(Cyl(0.152, 0.152, 0.01, 18), bm, 0, 0.336, -0.004, head, { sz: 1.06 });
    mk(Cyl(0.176, 0.176, 0.03, 18, 1, true), new THREE.MeshStandardMaterial({ color: new THREE.Color(o.bucket).multiplyScalar(0.7), roughness: 0.9 }), 0, 0.245, -0.004, head, { sz: 1.06 });   // band
    mk(Cyl(0.172, 0.228, 0.05, 20), new THREE.MeshStandardMaterial({ color: o.bucket, roughness: 0.95 }), 0, 0.218, -0.004, head, { sz: 1.06 });   // the floppy brim
    if (o.shades) {
      const sm = new THREE.MeshStandardMaterial({ color: 0xc86a1a, roughness: 0.15, metalness: 0.6 });
      mk(Box(0.21, 0.04, 0.02), sm, 0, 0.27, 0.168, head, { rx: -0.25, shadow: false });
      mk(Box(0.22, 0.008, 0.024), MAT.black, 0, 0.292, 0.166, head, { rx: -0.25, shadow: false });
    }
  }
  if (o.cap) { // a cap, brim forward
    const cm = new THREE.MeshStandardMaterial({ color: o.cap, roughness: 0.85 });
    mk(Sph(0.14, 16, 10, 0, PI * 2, 0, PI / 2), cm, 0, 0.225, -0.008, head, { sx: 1.25, sy: 0.85, sz: 1.3 });
    mk(Cyl(0.175, 0.175, 0.03, 18), cm, 0, 0.235, -0.008, head, { sz: 1.04 });
    mk(Box(0.22, 0.014, 0.13), cm, 0, 0.24, VH.front + 0.05, head, { rx: -0.12 });
  }
  // helmet (Europa)
  // helmet: a white shell with the crew's red stripe over the top, a dark visor you can just see a face through
  const helmet = new THREE.Group(); helmet.position.y = 0.13; head.add(helmet);
  const HS = o.suitColor ? MAT.white : MAT.suit, vo = PI * 0.4, fr = PI / 2;   // the visor opening: +-0.4 pi around the front
  mk(new THREE.SphereGeometry(0.25, 20, 14, fr + vo, PI * 2 - vo * 2), HS, 0, 0.03, 0.01, helmet);
  mk(new THREE.SphereGeometry(0.25, 12, 4, fr - vo, vo * 2, 0, PI * 0.2), HS, 0, 0.03, 0.01, helmet);            // brow of the shell
  mk(new THREE.SphereGeometry(0.25, 12, 5, fr - vo, vo * 2, PI * 0.68, PI * 0.32), HS, 0, 0.03, 0.01, helmet);   // chin of the shell
  mk(new THREE.SphereGeometry(0.248, 16, 8, fr - vo, vo * 2, PI * 0.2, PI * 0.48), VISOR, 0, 0.03, 0.01, helmet, { shadow: false });
  { const g = Tor(0.252, 0.017, 5, 20, PI * 0.83).rotateZ(-PI * 0.15).rotateY(PI / 2); mk(g, MAT.band, 0, 0.03, 0.01, helmet, { shadow: false }); }   // red stripe, back of the neck to the top of the visor
  mk(Tor(0.24, 0.012, 5, 18, vo * 2.1), MAT.suitDark, 0, 0.03, 0.01, helmet, { rx: PI / 2, rz: fr - vo * 1.05, shadow: false });   // visor seal
  mk(Box(0.05, 0.03, 0.05), MAT.suitDark, 0.2, 0.12, 0.08, helmet, { shadow: false });   // helmet lamp
  mk(Tor(0.19, 0.04, 8, 24), MAT.band, 0, -0.16, 0, helmet, { rx: PI / 2 });          // neck ring
  helmet.visible = !!o.helmet;

  // arms
  function arm(side) {
    const sh = new THREE.Group(); sh.position.set(side * (0.29 * bulk + 0.02), 0.58, 0); torso.add(sh);
    const lw = puff * (bulk > 1.15 ? 1.15 : 1);
    const ARM = fit && o.tattoo ? inkSkin(o.skin ?? SKIN.light) : HAND;   // bare arms (sleeved in ink on some)
    const UA = fit && fit.tank ? ARM : S;   // a tank top leaves the whole arm bare
    mk(Sph(0.088, 12, 8), !fit && !o.suitColor ? MAT.band : UA, 0, 0.005, 0, sh, { sx: lw, sy: 0.9, sz: lw });   // the deltoid, rounding the shoulder off (red on a crew suit)
    mk(BODY.upper(), UA, 0, 0, 0, sh, { sx: lw * (UA === ARM ? 0.92 : 1), sz: lw * 0.94 });
    if (!fit && !o.suitColor && o.accent) {   // their colours on the suit: a band on each upper arm
      mk(Cyl(0.09, 0.09, 0.07, 18, 1, true), new THREE.MeshStandardMaterial({ color: o.accent[0], roughness: 0.6 }), 0, -0.1, 0, sh, { shadow: false });
      mk(Cyl(0.091, 0.091, 0.016, 18, 1, true), new THREE.MeshStandardMaterial({ color: o.accent[1], roughness: 0.6 }), 0, -0.1, 0, sh, { shadow: false });
    }
    if (TRIM && fit.stripes) for (const yy of [-0.1, -0.16]) mk(Tor(0.085, 0.012, 6, 16), TRIM, 0, yy, 0, sh, { rx: PI / 2, shadow: false });   // jacket sleeve stripes
    if (side < 0 && !fit) { const f = mk(new THREE.PlaneGeometry(0.1, 0.055), new THREE.MeshStandardMaterial({ map: TX.flagTex(), roughness: 0.8, side: THREE.DoubleSide }), side * 0.088, -0.08, 0, sh, { ry: -PI / 2, shadow: false }); f.rotation.y = side * PI / 2; }
    const el = new THREE.Group(); el.position.y = -0.35; sh.add(el);
    if (!fit) mk(Tor(0.074, 0.024), MAT.joint, 0, 0, 0, el, { rx: PI / 2 });
    mk(BODY.fore(), fit && fit.short ? ARM : S, 0, 0, 0, el, { sx: (fit && fit.short ? 0.92 : lw), sz: (fit && fit.short ? 0.85 : lw * 0.9) });   // a tee shows the forearms
    if (!(fit && fit.short)) mk(Tor(0.07, 0.026), fit ? (TRIM || S) : MAT.joint, 0, -0.27, 0, el, { rx: PI / 2 });
    const hand = new THREE.Group(); hand.position.y = -0.33; el.add(hand);
    // a real hand: palm, four fingers (the middle one longest), a thumb across the front
    const gs = fit ? 1 : 1.22;
    if (!fit) mk(Cyl(0.072, 0.064, 0.05, 14), HAND, 0, 0.03, 0, hand); // gauntlet cuff
    mk(RBox(0.078 * gs, 0.085, 0.032 * gs), HAND, 0, -0.045, 0, hand);
    [0.042, 0.05, 0.047, 0.036].forEach((fl, i) => mk(BODY.finger(), HAND, (-0.027 + i * 0.018) * gs * side, -0.1 - fl * 0.35, 0.004, hand, { sx: 0.0085 * gs, sy: fl * 0.5, sz: 0.0085 * gs, rx: 0.28, shadow: false }));
    mk(BODY.finger(), HAND, -side * 0.044 * gs, -0.05, 0.016, hand, { sx: 0.0105 * gs, sy: 0.02, sz: 0.0105 * gs, rz: side * 0.75, rx: -0.35, shadow: false });
    return { sh, el, hand };
  }
  function leg(side) {
    const hp = new THREE.Group(); hp.position.set(side * 0.12 * bulk, 0, 0); hips.add(hp);
    mk(BODY.thigh(), PANTS, 0, 0, 0, hp, { sx: bulk * puff, sz: Math.min(1.2, bulk) * puff * 0.95 });
    const kn = new THREE.Group(); kn.position.y = -0.46; hp.add(kn);
    if (!fit) mk(Tor(0.097, 0.03), o.suitColor ? MAT.joint : MAT.band, 0, 0, 0, kn, { rx: PI / 2 });   // knee band
    mk(BODY.shin(), PANTS, 0, 0, 0, kn, { sx: puff, sz: puff });
    if (!fit) for (const yy of [-0.12, -0.3]) mk(Tor(0.1, 0.008, 6, 20), MAT.seam, 0, yy, 0, kn, { rx: PI / 2, shadow: false });
    if (o.stripes) mk(Cyl(0.108, 0.108, 0.08, 20, 1, true), MAT.redStripe, 0, -0.06, 0, hp, { shadow: false });
    mk(RBox(fit ? 0.15 : 0.18, fit ? 0.12 : 0.16, 0.31), SHOE, 0, fit ? -0.45 : -0.43, 0.04, kn);
    mk(RBox(fit ? 0.16 : 0.19, 0.045, 0.33), fit ? MAT.glove : MAT.darkMetal, 0, -0.495, 0.045, kn);
    if (!fit) mk(Tor(0.092, 0.022, 6, 18), MAT.joint, 0, -0.35, 0, kn, { rx: PI / 2 });
    if (!fit) mk(RBox(0.12, 0.12, 0.05), MAT.suitDark, 0, 0.0, 0.09, kn, { shadow: false }); // knee pad
    return { hp, kn };
  }
  const L = arm(1), R = arm(-1), LL = leg(1), RL = leg(-1);
  // the 👌: thumb and finger make a ring, three fingers up. Only shown while doing the fair sign.
  const ok = new THREE.Group(); ok.visible = false; R.hand.add(ok);
  { const hm = fit ? HAND : MAT.glove; mk(Tor(0.03, 0.012, 6, 12), hm, 0.0, -0.1, 0.05, ok, { ry: PI / 2, shadow: false }); for (let i = 0; i < 3; i++) mk(Cap(0.013, 0.07, 3, 6), hm, -0.028 + i * 0.024, -0.16, 0.0, ok, { rz: (i - 1) * 0.12, shadow: false }); }

  root.traverse((m) => { if (m.isMesh) m.userData.astro = true; });

  const J = ['hipY', 'hipRX', 'tX', 'tY', 'tZ', 'hX', 'hY', 'hZ', 'lsX', 'lsZ', 'lsY', 'lE', 'rsX', 'rsZ', 'rsY', 'rE', 'lhX', 'rhX', 'lhZ', 'rhZ', 'lK', 'rK', 'lwX', 'rwX', 'rwZ'];
  const cur = {}, tg = {};
  J.forEach((k) => { cur[k] = 0; tg[k] = 0; }); cur.hipY = tg.hipY = 0.98;

  const a = {
    root, rig, head, torso, hips, helmet, mouth, eyes, pupilM, L, R, LL, RL,
    idleStyle: o.idle || ['relaxed', 'crossed', 'behind', 'clasped'][[...(o.face || o.name || '')].reduce((h, c) => h * 31 + c.charCodeAt(0), 7) % 4],
    state: o.state || 'idle', phase: 0, t: rand(0, 10), lookTarget: null, talk: 0, blink: rand(1, 4),
    stiffness: 10, name: o.name || '',
    setHelmet(v) { helmet.visible = v; if (pack) pack.visible = v; },
    hands: { L: L.hand, R: R.hand },
    hold(side, obj) { const h = side === 'L' ? L.hand : R.hand; if (h.userData.held) h.userData.held.removeFromParent(); h.userData.held = obj; if (obj) { h.add(obj); obj.position.set(0, -0.08, 0.02); } return obj; },
    setGlowEyes(on) {
      pupilM.emissive.set(on ? 0xffb000 : 0x000000); pupilM.emissiveIntensity = on ? 6 : 0;
      if (VH.paint) eyes.visible = on;   // painted eyes: the glowing ones push through
    },
    update(dt) {
      a.t += dt; const t = a.t;
      { const rp = root.position; if (a._lp && dt > 0) { const sp = Math.hypot(rp.x - a._lp.x, rp.z - a._lp.z) / dt; a.vel = (a.vel || 0) + (Math.min(sp, 8) - (a.vel || 0)) * Math.min(1, dt * 8); } else a._lp = new THREE.Vector3(); a._lp.copy(rp); }
      J.forEach((k) => { tg[k] = 0; }); tg.hipY = 0.98;
      const st = a.state;
      const breath = Math.sin(t * 1.7) * 0.025;
      tg.tX = breath; tg.lsZ = 0.12; tg.rsZ = -0.12; tg.lE = -0.25; tg.rE = -0.25;
      tg.lsX = Math.sin(t * 0.9) * 0.04; tg.rsX = -Math.sin(t * 0.9) * 0.04; tg.hX = Math.sin(t * 0.6) * 0.04;
      if (st === 'walk' || st === 'run') {
        const run = st === 'run';
        // stride locked to how fast the body really travels: each step covers the ground the feet cover, so nobody skates or hovers
        const stepLen = run ? 1.19 : 0.73, v = a.vel || 0;
        a.phase += dt * (v > 0.25 ? Math.min(v, run ? 6 : 3) / stepLen * Math.PI : (run ? 11 : 8.2) * clampG(a.gaitK || 1));
        const p = a.phase, amp = run ? 0.72 : 0.42;
        tg.lhX = -Math.sin(p) * amp; tg.rhX = Math.sin(p) * amp;
        tg.lK = 0.12 + Math.max(0, Math.cos(p)) * (run ? 1.4 : 0.85);
        tg.rK = 0.12 + Math.max(0, -Math.cos(p)) * (run ? 1.4 : 0.85);
        tg.lsX = Math.sin(p) * (run ? 0.9 : 0.42); tg.rsX = -Math.sin(p) * (run ? 0.9 : 0.42);
        tg.lE = run ? -1.3 : -0.35; tg.rE = run ? -1.3 : -0.35;
        tg.hipY = (run ? 0.95 : 0.975) - Math.abs(Math.sin(p)) * (run ? 0.06 : 0.04);   // low when the legs are spread, high over the planted foot
        tg.tX = run ? 0.2 : 0.07; tg.tY = Math.sin(p) * 0.09; tg.hX = run ? -0.12 : -0.04;
        tg.tZ = Math.sin(p) * (run ? 0.025 : 0.04); tg.hZ = -tg.tZ * 0.8; tg.hY = -tg.tY * 0.7;   // weight over the planted foot, head steady
        if (!run) { tg.lE -= Math.max(0, -Math.sin(p)) * 0.3; tg.rE -= Math.max(0, Math.sin(p)) * 0.3; }   // the forward arm bends a little more
      } else if (st === 'pilot' || st === 'sit' || st === 'sitfilm') {
        tg.hipY = 0.56; tg.lhX = -1.5; tg.rhX = -1.5; tg.lK = 1.45; tg.rK = 1.45; tg.tX = -0.08 + breath;
        if (st === 'sit') {   // hands resting on the thighs, and a person shifts now and then
          tg.lsX = -0.62; tg.rsX = -0.62; tg.lE = -0.7; tg.rE = -0.7; tg.lsZ = 0.16; tg.rsZ = -0.16;
          tg.tZ = Math.sin(t * 0.31) * 0.025; tg.hY += Math.sin(t * 0.21) * 0.15; tg.lK += Math.sin(t * 0.43) * 0.05;
        }
        if (st === 'sitfilm') {   // sitting, the camcorder held up in front, eye to the viewfinder
          tg.rsX = -1.25 + Math.sin(t * 0.7) * 0.05; tg.rsZ = -0.2; tg.rE = -1.15; tg.lsX = -1.05; tg.lsZ = 0.3; tg.lE = -1.3; tg.hX = 0.06; tg.tX = 0.05;
        }
        if (st === 'pilot') { tg.lsX = -0.75; tg.rsX = -0.75; tg.lE = -0.7; tg.rE = -0.7; tg.lsZ = 0.15; tg.rsZ = -0.15; tg.rsX += Math.sin(t * 2.1) * 0.05; }
      } else if (st === 'thumbs') {
        tg.rsX = -0.85; tg.rsZ = -0.25; tg.rE = -1.6; tg.rwZ = 0; tg.hY = 0.1;
      } else if (st === 'pose' || st === 'poseL' || st === 'poseR') {
        tg.lsZ = 1.15; tg.lsX = 0.3; tg.lE = -0.35; tg.rsZ = -1.15; tg.rsX = 0.3; tg.rE = -0.35;
        if (st === 'poseL') { tg.lsZ = 0.15; tg.lsX = -0.85; tg.lE = -1.6; } // left end: thumbs up with left hand
        if (st === 'poseR') { tg.rsZ = -0.15; tg.rsX = -0.85; tg.rE = -1.6; }
        tg.hX = -0.05 + Math.sin(t * 2.2) * 0.02; tg.tX = Math.sin(t * 3) * 0.01;
      } else if (st === 'talk') {   // cycles through gestures so nobody loops the same wave
        const g = Math.floor(t / 2.6) % 4, w = Math.sin(t * 2.6);
        if (g === 0) { tg.rsX = -0.45 + w * 0.25; tg.rE = -1.1 + Math.sin(t * 2.1) * 0.35; tg.rsZ = -0.2; tg.lsX = -0.1; tg.lE = -0.5; }   // explaining with one hand
        else if (g === 1) { tg.lsX = -0.5; tg.rsX = -0.5; tg.lE = -1.2 + w * 0.15; tg.rE = -1.2 - w * 0.15; tg.lsZ = 0.35; tg.rsZ = -0.35; tg.rwZ = 0.4; }   // both palms open
        else if (g === 2) { const sh = Math.max(0, Math.sin(t * 1.2)); tg.lsZ = 0.2 + sh * 0.25; tg.rsZ = -0.2 - sh * 0.25; tg.lE = -0.9; tg.rE = -0.9; tg.lsX = -0.2; tg.rsX = -0.2; tg.tX = -0.03 * sh; }   // a shrug
        else { tg.rsX = -0.95; tg.rsZ = -0.1; tg.rE = -0.5 + w * 0.1; tg.lsX = 0.05; tg.lE = -0.3; }   // pointing it out
        tg.hX = Math.sin(t * 4.5) * 0.05 + Math.max(0, Math.sin(t * 2.2)) * 0.06; tg.hZ = Math.sin(t * 1.3) * 0.05; tg.tY = Math.sin(t * 0.9) * 0.06;
      } else if (st === 'panic') {
        tg.lsX = -2.6 + Math.sin(t * 9) * 0.3; tg.rsX = -2.6 + Math.cos(t * 8) * 0.3; tg.lE = -0.6; tg.rE = -0.6;
        tg.lsZ = 0.4; tg.rsZ = -0.4; tg.tX = -0.15 + Math.sin(t * 13) * 0.05; tg.hX = -0.3;
      } else if (st === 'kneel') {
        tg.hipY = 0.6; tg.lhX = -1.45; tg.lK = 1.55; tg.rhX = 0.15; tg.rK = 1.85; tg.tX = 0.25;
        tg.lsX = -0.6; tg.lE = -0.9; tg.rsX = -0.2; tg.rE = -0.4; tg.hX = -0.25;
      } else if (st === 'wave') {
        tg.rsZ = -2.4; tg.rE = -0.4 - Math.abs(Math.sin(t * 6)) * 0.6; tg.rsX = -0.2;
      } else if (st === 'float') {
        tg.lsZ = 0.5 + Math.sin(t) * 0.2; tg.rsZ = -0.5 - Math.sin(t * 1.1) * 0.2; tg.lhX = -0.3 + Math.sin(t * 0.8) * 0.2; tg.rhX = 0.2; tg.lK = 0.5; tg.rK = 0.3;
      } else if (st === 'eat') { // spoon from the pudding cup to the mouth
        const c = (Math.sin(t * 1.6) + 1) / 2;
        tg.lsX = -0.7; tg.lE = -1.25; tg.lsZ = 0.25;
        tg.rsX = -0.55 - c * 0.55; tg.rE = -1.0 - c * 1.25; tg.rsZ = -0.35 + c * 0.2;
        tg.hX = 0.12 - c * 0.12; tg.tX = 0.05;
      } else if (st === 'fix') { // leaning into a panel, wrench working
        tg.tX = 0.32; tg.hX = 0.15;
        tg.lsX = -1.35; tg.lE = -0.35; tg.lsZ = 0.2;
        tg.rsX = -1.15 + Math.sin(t * 5.5) * 0.12; tg.rE = -0.6 + Math.sin(t * 5.5 + 1) * 0.25; tg.rsZ = -0.15;
        tg.lK = 0.25; tg.rK = 0.25; tg.lhX = -0.2; tg.rhX = -0.2;
      } else if (st === 'film') { // selfie vlog: arm out, camera pointing back at the face
        tg.rsX = -1.25 + Math.sin(t * 0.7) * 0.06; tg.rsZ = -0.35; tg.rE = -0.35; tg.rwX = -0.4;
        tg.lsX = -0.3 + Math.sin(t * 2.6) * 0.3; tg.lE = -0.9 + Math.sin(t * 2.1) * 0.3; tg.lsZ = 0.25;
        tg.hY = -0.25; tg.hX = Math.sin(t * 4) * 0.05; tg.tY = -0.1;
      } else if (st === 'type') {
        tg.hipY = 0.56; tg.lhX = -1.5; tg.rhX = -1.5; tg.lK = 1.45; tg.rK = 1.45; tg.tX = 0.1; tg.hX = 0.2;
        tg.lsX = -0.95 + Math.sin(t * 11) * 0.03; tg.rsX = -0.95 + Math.cos(t * 13) * 0.03; tg.lE = -1.0; tg.rE = -1.0; tg.lsZ = 0.12; tg.rsZ = -0.12;
      } else if (st === 'bike') { // exercise bike
        a.phase += dt * 5; const p = a.phase;
        tg.hipY = 0.82; tg.tX = 0.35; tg.hX = -0.2;
        tg.lhX = -1.25 + Math.sin(p) * 0.4; tg.rhX = -1.25 - Math.sin(p) * 0.4;
        tg.lK = 1.3 + Math.cos(p) * 0.45; tg.rK = 1.3 - Math.cos(p) * 0.45;
        tg.lsX = -1.1; tg.rsX = -1.1; tg.lE = -0.4; tg.rE = -0.4; tg.lsZ = 0.15; tg.rsZ = -0.15;
      } else if (st === 'dragged') { // pulled up by the arms, kicking
        tg.lsZ = 2.75; tg.rsZ = -2.75; tg.lsX = -0.2; tg.rsX = -0.2; tg.lE = -0.2; tg.rE = -0.2;
        tg.lhX = Math.sin(t * 9) * 0.7; tg.rhX = -Math.sin(t * 9) * 0.7; tg.lK = 0.4 + Math.sin(t * 7) * 0.4; tg.rK = 0.4 - Math.sin(t * 7) * 0.4;
        tg.hX = -0.45 + Math.sin(t * 11) * 0.12; tg.tZ = Math.sin(t * 6) * 0.15;
      } else if (st === 'beg') { // on the floor with no legs, hands together, sobbing up at you
        tg.hipY = 0.2; tg.tX = 0.3 + Math.sin(t * 5.5) * 0.07; tg.tZ = Math.sin(t * 2.3) * 0.06;
        tg.lsX = -1.35 + Math.sin(t * 6) * 0.08; tg.rsX = -1.35 + Math.sin(t * 6) * 0.08; tg.lsZ = -0.3; tg.rsZ = 0.3; tg.lE = -1.25; tg.rE = -1.25;
        tg.hX = -0.4 + Math.sin(t * 7.5) * 0.06;
      } else if (st === 'crouch') { // sneaking: low, fast little steps, shotgun held across the body
        a.phase += dt * 8.5; const p = a.phase;
        tg.hipY = 0.64 + Math.abs(Math.sin(p)) * 0.03; tg.tX = 0.55; tg.hX = -0.42;
        tg.lhX = -1.05 - Math.sin(p) * 0.45; tg.rhX = -1.05 + Math.sin(p) * 0.45;
        tg.lK = 1.55 + Math.max(0, Math.cos(p)) * 0.4; tg.rK = 1.55 + Math.max(0, -Math.cos(p)) * 0.4;
        tg.rsX = -0.75; tg.rE = -0.9; tg.rsZ = -0.1; tg.lsX = -0.95; tg.lE = -1.1; tg.lsZ = 0.35;
      } else if (st === 'huddle') { // sat on the floor, knees up, arms round them, shaking (fits in a duct)
        const sh = Math.sin(t * 31) * 0.012 + Math.sin(t * 17) * 0.01;
        tg.hipY = 0.24; tg.lhX = -1.35; tg.rhX = -1.25; tg.lK = 2.1; tg.rK = 2.0;
        tg.tX = 0.32 + sh; tg.tZ = sh; tg.hX = 0.12 + sh * 2;
        tg.lsX = -1.1; tg.rsX = -1.1; tg.lsZ = -0.25; tg.rsZ = 0.25; tg.lE = -1.3; tg.rE = -1.3;
      } else if (st === 'peek') { // squatting behind cover, leaning out just far enough to look
        tg.hipY = 0.58; tg.lhX = -1.35; tg.rhX = -0.75; tg.lK = 1.75; tg.rK = 1.3;
        tg.tX = 0.38; tg.tZ = (a.peekSide || 1) * 0.42; tg.hZ = -(a.peekSide || 1) * 0.25; tg.hX = -0.25;
        tg.rsX = -0.7; tg.rE = -1.0; tg.lsX = -0.5; tg.lE = -1.2; tg.lsZ = 0.3;
      } else if (st === 'aim') { // shouldering a rifle, small recoil kicks
        const r = a.recoil = Math.max(0, (a.recoil || 0) - dt * 6);
        tg.rsX = -1.45 - r * 0.3; tg.rsZ = -0.12; tg.rE = -0.3 + r * 0.2; tg.lsX = -1.4 - r * 0.3; tg.lsZ = 0.5; tg.lE = -0.75;
        tg.tY = -0.12; tg.tX = 0.1 - r * 0.08; tg.hX = 0.05; tg.hY = 0.1; tg.lhX = -0.2; tg.lK = 0.3; tg.rhX = 0.25; tg.rK = 0.2;
      } else if (st === 'fair') { // the fair sign: 👌 held up by the face, palm out. He never says it.
        tg.rsX = -0.55; tg.rsZ = -0.55; tg.rE = -2.1; tg.rwX = 0.15; tg.rwZ = 0.25 + Math.sin(t * 1.6) * 0.04;
        tg.lsX = -0.05; tg.lE = -0.25; tg.hZ = 0.08 + Math.sin(t * 1.3) * 0.03; tg.hX = 0.04; tg.hY = 0.12;
      } else if (st === 'stream') { // talking at a phone on a stick: big hands, leaning into it
        tg.rsX = -1.2 + Math.sin(t * 0.8) * 0.05; tg.rsZ = -0.3; tg.rE = -0.5; tg.rwX = -0.4;
        tg.lsX = -0.6 + Math.sin(t * 3.4) * 0.45; tg.lE = -1.1 + Math.sin(t * 2.7) * 0.4; tg.lsZ = 0.4 + Math.sin(t * 1.9) * 0.2;
        tg.hY = -0.2; tg.hX = Math.sin(t * 5) * 0.06; tg.tX = 0.08;
      } else if (st === 'dig') { // leaning on the drill, both hands down, shaking with it
        const sh = Math.sin(t * 40) * 0.02;
        tg.tX = 0.45 + sh; tg.hX = 0.2; tg.lsX = -1.0 + sh; tg.rsX = -1.0 - sh; tg.lE = -0.5; tg.rE = -0.5; tg.lsZ = 0.15; tg.rsZ = -0.15;
        tg.lhX = -0.4; tg.lK = 0.5; tg.rhX = 0.2; tg.rK = 0.3;
      } else if (st === 'limp') {
        tg.tX = 0.5; tg.hX = 0.6; tg.lsZ = 0.3; tg.rsZ = -0.3; tg.lK = 0.6; tg.rK = 0.4; tg.lhX = -0.4;
      }
      if (st === 'idle') {   // everyone stands their own way, and shifts their weight now and then
        const s = a.idleStyle;
        if (s === 'crossed') { tg.lsX = -0.55; tg.lsZ = 0.3; tg.lE = -2.0; tg.rsX = -0.48; tg.rsZ = -0.3; tg.rE = -2.05; }
        else if (s === 'behind') { tg.lsX = 0.38; tg.lsZ = 0.1; tg.lE = -0.7; tg.rsX = 0.38; tg.rsZ = -0.1; tg.rE = -0.7; }
        else if (s === 'clasped') { tg.lsX = -0.3; tg.lsZ = -0.1; tg.lE = -0.9; tg.rsX = -0.3; tg.rsZ = 0.1; tg.rE = -0.92; }
        tg.tZ += Math.sin(t * 0.37) * 0.03; tg.hZ += Math.sin(t * 0.37 + 0.8) * 0.03; tg.hY += Math.sin(t * 0.23) * 0.12;
      }
      // people talk with their bodies: a nod on the beats, one hand working (seated or standing still)
      if (a.talk > 0 && (st === 'idle' || st === 'sit' || st === 'pilot')) {
        const g = Math.floor(t / 2.2 + (a.name.length || 1)) % 3, w = Math.sin(t * 2.4);
        tg.hX += Math.max(0, Math.sin(t * 5.2)) * 0.07 - 0.02; tg.hZ += Math.sin(t * 1.4) * 0.04; tg.tY += Math.sin(t * 0.9) * 0.05;
        if (st !== 'pilot') {
          if (g === 0) { tg.rsX = -0.55 + w * 0.15; tg.rE = -1.25 + Math.sin(t * 2.0) * 0.3; tg.rsZ = -0.22; tg.rwZ = 0.3; }
          else if (g === 1) { tg.lsX = -0.55 + w * 0.12; tg.lE = -1.2 + Math.sin(t * 1.8) * 0.3; tg.lsZ = 0.25; }
          else { tg.lsX = -0.5; tg.rsX = -0.5; tg.lE = -1.15 + w * 0.12; tg.rE = -1.15 - w * 0.12; tg.lsZ = 0.3; tg.rsZ = -0.3; tg.rwZ = 0.35; }
        }
      }
      ok.visible = st === 'fair';
      // head look
      if (a.lookTarget && st !== 'limp') {
        const lp = root.worldToLocal(a.lookTarget.clone());
        const yaw = clamp(Math.atan2(lp.x, lp.z), -1.1, 1.1);
        const pit = clamp(-Math.atan2(lp.y - 1.6, Math.hypot(lp.x, lp.z)), -0.5, 0.5);
        tg.hY += yaw * 0.75; tg.tY += yaw * 0.25; tg.hX += pit * 0.7;
      }
      const k = 1 - Math.exp(-a.stiffness * dt);
      J.forEach((kk) => { cur[kk] += (tg[kk] - cur[kk]) * k; });
      hips.position.y = cur.hipY; hips.rotation.x = cur.hipRX;
      torso.rotation.set(cur.tX, cur.tY, cur.tZ);
      head.rotation.set(cur.hX, cur.hY, cur.hZ, 'YXZ');
      L.sh.rotation.set(cur.lsX, cur.lsY, cur.lsZ); L.el.rotation.x = cur.lE; L.hand.rotation.x = cur.lwX;
      R.sh.rotation.set(cur.rsX, cur.rsY, cur.rsZ); R.el.rotation.x = cur.rE; R.hand.rotation.set(cur.rwX, 0, cur.rwZ);
      LL.hp.rotation.x = cur.lhX; RL.hp.rotation.x = cur.rhX; LL.kn.rotation.x = cur.lK; RL.kn.rotation.x = cur.rK;
      // the dead: eyes shut, and the damage shows
      if (st === 'limp' && !a.wounded) { a.wounded = true; a.eyesShut = true; addWounds(a); }
      // blink + talk
      a.blink -= dt; if (a.uncanny) a.blink = 9;   // a copy: the upper face never moves (Tinwell 2010)
      eyes.children.forEach((e) => { e.scale.y = (e.userData.sy || 1) * (a.eyesShut ? 0.05 : a.blink < 0.12 ? 0.12 : 1); });
      if (VH.paint) VH.setFrame(a.eyesShut || a.blink < 0.12, a.talk > 0 && Math.sin(t * 17) > -0.2);
      if (a.blink < 0) a.blink = rand(2, 5);
      const mb = mouth.userData.base;
      if (a.talk > 0) { a.talk -= dt; mouth.scale.set(mb.x * (1 - Math.abs(Math.sin(t * 9)) * 0.25), mb.y * (1 + Math.abs(Math.sin(t * 17)) * 2.6), mb.z); }
      else mouth.scale.copy(mb);
    },
  };
  a._wf = front; a._bulk = bulk; a._hf = VH.front; a._ey = VH.eyeY;
  a.update(0.016);
  return a;
}
// blood-soaked tears in the suit, a gash on the face, a dark trickle from the hairline
const WOUND = { geo: null, m: null, m2: null };
function addWounds(a) {
  if (!WOUND.geo) {
    WOUND.geo = new THREE.SphereGeometry(1, 10, 8);
    WOUND.m = new THREE.MeshStandardMaterial({ color: 0x4a0202, roughness: 0.25, metalness: 0.05, emissive: 0x120000 });
    WOUND.m2 = new THREE.MeshStandardMaterial({ color: 0x8a0a06, roughness: 0.35 });
  }
  const add = (par, x, y, z, sx, sy, sz, m, rz = 0) => { const w = new THREE.Mesh(WOUND.geo, m); w.position.set(x, y, z); w.scale.set(sx, sy, sz); w.rotation.z = rz; par.add(w); return w; };
  const b = a._bulk || 1, f = a._wf || 0.2;
  for (let i = 0; i < 4; i++) {          // torn, soaked patches on the chest and belly
    const x = rand(-0.14, 0.14) * b, y = rand(0.15, 0.6);
    add(a.torso, x, y, f * 0.93, rand(0.05, 0.09), rand(0.04, 0.1), 0.03, WOUND.m2, rand(-1, 1));
    add(a.torso, x + rand(-0.015, 0.015), y, f * 0.95, rand(0.02, 0.035), rand(0.015, 0.03), 0.025, WOUND.m, rand(-1, 1));
  }
  add(a.torso, rand(-0.1, 0.1), 0.35, -f * 0.95, 0.09, 0.12, 0.03, WOUND.m2);   // exit wound on the back
  const hf = a._hf || 0.2, ey = a._ey || 0.1;
  add(a.head, 0.06, ey + 0.09, hf + 0.004, 0.045, 0.012, 0.012, WOUND.m, 0.5);   // gash over the brow
  add(a.head, 0.075, ey - 0.02, hf + 0.002, 0.008, 0.07, 0.008, WOUND.m2);       // blood running down the face
  add(a.head, -0.04, ey - 0.12, hf + 0.006, 0.03, 0.012, 0.01, WOUND.m2);        // from the mouth
  for (const s of [a.L, a.R]) add(s.el, 0, -0.12, 0.07, 0.05, 0.06, 0.02, WOUND.m2);
}

export const CREW = {
  // Odyssey 9
  case: { face: 'case', name: 'Case', stripes: true, iris: 0x3b6b8a, hair: 'wavy', hairColor: 0xa4502a, browColor: 0x9a5a34, beard: 0.16, beardStyle: 'bushy', beardColor: 0xa4502a, skin: SKIN.fair, bulk: 1.38, belly: true, height: 1.04 },
  // Speed: twists, a thin moustache, studs, the red jacket with white stripes
  darren: { face: 'darren', name: 'Darren', hair: 'afro', hairColor: 0x16100c, earrings: true, skin: 0x6e4430, iris: 0x2a1a10, bulk: 1.0, height: 0.99, accent: [0xc8201c, 0xf2f0ea],
    offDuty: { top: 0xc8201c, trim: 0xf2f0ea, stripes: true, zip: true, shine: true, pants: 0x1c1d22, shoes: 0xf0eee8 } },
  // Forrest: a long ginger-blonde fringe swept over one eye, black frames, headphones, the red hoodie
  forest: { face: 'forest', name: 'Forrest', iris: 0x5a8ab0, hair: 'sweep', hairColor: 0xd0883a, browColor: 0x9a6a3a, glasses: true, headset: true, skin: 0xf2cdb4, bulk: 0.94, height: 1.02,
    offDuty: { top: 0xc0302a, hood: true, pants: 0x2a2e36, shoes: 0x1a1a1e } },
  matteo: { face: 'algo', name: 'Mateo', hair: 'bald', skin: SKIN.tan, bulk: 1.55, belly: true, height: 0.95 },
  // Rakai: the tall black durag, young, clean-shaven, studs, a plain white tee
  rakai: { face: 'rakai', name: 'Rakai', hair: 'durag', hairColor: 0x0e0e12, skin: 0x4e3020, iris: 0x24160e, earrings: true, bulk: 0.96, height: 0.97, accent: [0xf4f2ee, 0x1a1a1e],
    offDuty: { top: 0xf2f0ea, short: true, pants: 0x2a2e38, shoes: 0x16161a } },
  // Houston
  // Joe: messy dirty-blonde waves pushed up, stubble along the jaw, heavy brows in a scowl; a grey tank and a gold chain off duty
  joe: { face: 'joe', name: 'Joe', hair: 'waves', hairH: 0.5, hairColor: 0x9a7648, browColor: 0x6a4a2c, beard: true, beardStyle: 'stubble', beardColor: 0x8a6a44, thickBrows: true, iris: 0x5a4a34, skin: 0xf0c4a8, bulk: 1.04, height: 1.01,
    offDuty: { top: 0x8a8c8e, short: true, tank: true, chain: true, pants: 0x2a2e36, shoes: 0xf0eee8 } },
  // Odyssey 10
  // Nick (Jynxzi): a light-brown buzz cut, ears that stick out, a round face and a huge toothy grin
  nick: { face: 'nick', name: 'Nick', hair: 'buzz', headset: true, hairColor: 0x9a7a58, browColor: 0x7a5a3c, iris: 0x6a7a80, skin: 0xf0c4ac, bulk: 1.04, height: 1.0,
    offDuty: { top: 0x26282c, short: true, pants: 0x2a2e36, shoes: 0xf0eee8 } },
  // Kai: short twists on top, goatee and moustache, a stud, the light-blue hoodie
  kai: { face: 'kai', name: 'Kai', hair: 'twists', hairColor: HAIR.black, beard: true, beardStyle: 'goatee', earrings: true, skin: 0x5e3a26, iris: 0x2a1a10, bulk: 1.0, height: 1.0, accent: [0x9cc4ea, 0xf2f0ea],
    offDuty: { top: 0x9cc4ea, hood: true, pants: 0x30343c, shoes: 0xf0eee8 } },
  // Lacy: a short textured crop, heavy straight brows, a little chin beard, a stud
  lacy: { face: 'lacy', name: 'Lacy', hair: 'fade', hairColor: 0x3a2618, beard: true, beardStyle: 'chin', beardColor: 0x5a3a26, browColor: 0x24160e, thickBrows: true, earrings: true, iris: 0x6a7448, skin: 0xf0c8a8, bulk: 1.0, height: 1.01 },
  // Mission 2 · the Cradle (2027). Looks are stylized: hair, colours, one thing each you'd know them by.
  // Nickeh30: short dark hair spiked up on top with faded sides, thin black glasses with green arms, a wide happy smile
  nickeh: { face: 'nickeh', name: 'Nick', hair: 'waves', hairH: 0.32, hairColor: 0x1e1612, browColor: 0x1a120e, glasses: true, glassArms: 0x3ac040, iris: 0x3a2618, skin: 0xeec0a0, bulk: 1.0, height: 1.0, accent: [0xd8261e, 0xffffff],
    offDuty: { top: 0x9ac0dc, short: true, pants: 0x30343c, shoes: 0xf0eee8 } },
  // Dr Donut: young, thick brown hair with the fringe swept down, black over-ear headphones, clean-shaven, a pale blue tee
  donut: { face: 'donut', name: 'Dr Donut', hair: 'fringe', hairColor: 0x4e3220, browColor: 0x3e281a, iris: 0x4a3a2a, headset: true, skin: 0xf2cab4, bulk: 0.98, height: 1.0, accent: [0xf07aa8, 0x8a5a30],
    offDuty: { top: 0xbcd6ea, short: true, pants: 0x3a3a40, shoes: 0xf0eee8 } },
  // Fair: spiky black hair, a black mask he never takes off, and the 👌 (the fair sign). Never says a word.
  fair: { face: 'fair', name: 'Fair', hair: 'spiky', hairColor: 0x121214, mask: 0x202024, iris: 0x1a1210, skin: 0xf0c4a8, bulk: 0.9, height: 0.92, accent: [0x7ad05a, 0x1a1a1e],
    offDuty: { top: 0x3e6a44, trim: 0xf0ece0, tex: 'coverall', pants: 0x5a5448, shoes: 0x3a2a20 } },   // a green knit vest over a white shirt
  case27: { face: 'case', name: 'Case', stripes: true, iris: 0x3b6b8a, hair: 'wavy', hairColor: 0xa4502a, browColor: 0x9a5a34, beard: 0.2, beardStyle: 'bushy', beardColor: 0xa4502a, skin: SKIN.fair, bulk: 1.42, belly: true, height: 1.04, bucket: 0xb4a684, shades: true,
    offDuty: { top: 0x3a3e2a, hood: true, pants: 0x23262c, shoes: 0x2a2a2a } },
  hollis: { face: 'hollis', name: 'Hollis', hair: 'short', hairColor: HAIR.grey, beard: true, beardStyle: 'stubble', iris: 0x5a6a7a, skin: SKIN.light, bulk: 1.05, height: 1.03 },
  pratt: { face: 'pratt', name: 'Dr. Pratt', hair: 'curly', hairColor: 0x6a4a2a, iris: 0x4a6a5a, glasses: true, skin: SKIN.fair, bulk: 0.9, height: 0.96 },
  vance: { face: 'vance', name: 'Vance', hair: 'buzz', hairColor: HAIR.blonde, iris: 0x5a7a9a, skin: SKIN.light, bulk: 0.95, height: 1.0 },
  tech: { face: 'tech', name: 'Lab Tech', hair: 'short', hairColor: HAIR.brown, glasses: true, mask: 0xd8e4ea, iris: 0x4a3424, skin: SKIN.tan, bulk: 1.0, height: 0.98, suitColor: 0xe8ecef },
  guard: { face: 'guard', name: 'Guard', hair: 'buzz', hairColor: HAIR.black, iris: 0x3a2a1a, skin: SKIN.brown, bulk: 1.15, height: 1.03, suitColor: 0x2a3038 },
  // Ron: fluffy brown hair, young, the yellow hoodie
  ron: { face: 'ron', name: 'Ron', hair: 'fluffy', hairColor: 0x4a2c1a, browColor: 0x2a1810, iris: 0x3a2618, skin: 0xe4bc98, headset: true, bulk: 0.94, height: 1.0, accent: [0xf2c230, 0x1a1a1e],
    offDuty: { top: 0x1c1c20, short: true, pants: 0x2a2e36, shoes: 0xf0eee8 } },
  // Ohne: the beard, the headset, appraising everything
  ohne: { face: 'ohne', name: 'Ohne', hair: 'swept', hairColor: 0x6a4830, browColor: 0x7a5236, beard: true, beardStyle: 'stubble', beardColor: 0xa8683a, glasses: 'round', iris: 0x6a7468, skin: 0xf0c8b4, bulk: 1.06, height: 1.02, headset: true, accent: [0xe8a020, 0x1a1a1e],
    offDuty: { top: 0x1e1e22, short: true, pants: 0x2a2e36, shoes: 0x1a1a1e } },
  // Jason: a bleached, fluffy mop, dark brows, a grin that shuts his eyes
  jason: { face: 'jason', name: 'Jason', hair: 'textured', hairColor: 0xd9c39a, browColor: 0x4a3626, iris: 0x24160e, skin: 0xeec39c, bulk: 0.92, height: 0.97, accent: [0x6ad0ff, 0x1a1a1e],
    offDuty: { top: 0x1a1a1e, short: true, pants: 0x1c1c20, shoes: 0xf0eee8 } },
  // Lt. Dana Mercer: ship security. Nobody remembers voting for ship security.
  mercer: { face: 'mercer', name: 'Mercer', hair: 'buzz', hairColor: HAIR.brown, iris: 0x3a4a5a, skin: SKIN.tan, bulk: 1.12, height: 1.04, suitColor: 0x2a3038 },
  // Myron: WNX NEWS's loudest reporter. Short black fade, full black beard, the black hoodie, never not talking
  myron: { face: 'myron', name: 'Myron', hair: 'buzz', hairColor: 0x0c0a0a, beard: true, beardStyle: 'full', beardColor: 0x1e1814, browColor: 0x0c0a0a, thickBrows: true, iris: 0x24160e, skin: 0x74462e, bulk: 1.04, height: 1.02,
    fit: { top: 0x161618, hood: true, pants: 0x1c1c20, shoes: 0x16161a }, offDuty: { top: 0x161618, hood: true, pants: 0x1c1c20, shoes: 0x16161a } },
  // Dax: Myron's co-host and camera, the calm one. High-top locs, a thin moustache and chin beard, a white tank, both arms sleeved in tattoos
  dax: { face: 'dax', name: 'Dax', hair: 'twists', hairH: 1.9, hairColor: 0x100c0a, beard: true, beardStyle: 'goatee', beardColor: 0x14100c, browColor: 0x100c0a, iris: 0x1e120c, skin: 0x5e3826, tattoo: true, bulk: 0.98, height: 1.01,
    fit: { top: 0xf2f0ea, short: true, tank: true, pants: 0x1a1a1e, shoes: 0xf0eee8 }, offDuty: { top: 0xf2f0ea, short: true, tank: true, pants: 0x1a1a1e, shoes: 0xf0eee8 } },
  // Pollos: a short black crew cut, a trimmed ginger-brown beard, heavy dark brows, a stud, a big frame
  pollos: { face: 'pollos', name: 'Pollos', hair: 'buzz', hairColor: 0x18120e, beard: true, beardStyle: 'full', beardColor: 0x8a5634, browColor: 0x18100c, thickBrows: true, earrings: true, iris: 0x4a3424, skin: 0xf0c6ae, bulk: 1.15, height: 0.99 },
};

// =====================================================================
// THE KEYS – golden keys with faces
// =====================================================================
let KEYGEO = null;
const white = (g) => { g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
const KFS = new V3(0.5, 0.52, 0.4);
const KEYBOX = { white: new THREE.BoxGeometry(0.12, 0.07, 0.04), pupil: new THREE.BoxGeometry(0.04, 0.045, 0.03), lid: new THREE.BoxGeometry(0.14, 0.04, 0.06) };
function keyGeometry() {
  if (KEYGEO) return KEYGEO;
  // block face in the MARCHLIGHT style: heavy brow, big nose, thick lips (vertex colour darkens the gold)
  const KF = 0.21, FB = blockBuilder(), kb = (w, h, d, x, y, z, c, rz = 0) => FB.add(rbox(w, h, d, 0.25), x, y, z, new THREE.Color(c, c, c), 0, 0, rz);
  // the key's face IS Mateo's face, cast in gold: wide oval, fat cheeks, small close eyes, double chin
  const kr = (w, h, d, r, x, y, z, c) => FB.add(rbox(w, h, d, r), x, y, z, new THREE.Color(c, c, c), 0, 0, 0);
  { const ov = new THREE.SphereGeometry(0.5, 20, 14); ov.scale(0.82, 0.68, 0.3); FB.add(ov, 0, -0.04, KF - 0.1, new THREE.Color(0.9, 0.9, 0.9), 0, 0, 0); }   // wide oval face
  kr(0.62, 0.2, 0.2, 0.45, 0, 0.21, KF - 0.15, 0.93);                      // shaved dome
  for (const sd of [1, -1]) kr(0.2, 0.17, 0.1, 0.45, sd * 0.25, -0.1, KF - 0.01, 1);   // fat cheeks
  for (const sd of [1, -1]) kr(0.13, 0.03, 0.04, 0.3, sd * 0.12, 0.165, KF + 0.01, 0.78);  // flat brows
  kr(0.15, 0.13, 0.1, 0.35, 0, -0.04, KF + 0.04, 1);                       // broad nose
  kr(0.2, 0.07, 0.11, 0.4, 0, -0.1, KF + 0.055, 1);                        // nose bulb
  kr(0.3, 0.04, 0.06, 0.4, 0, -0.2, KF + 0.035, 0.85);                      // wide upper lip
  kr(0.26, 0.045, 0.06, 0.4, 0, -0.25, KF + 0.03, 0.85);                    // lower lip
  kr(0.42, 0.1, 0.16, 0.45, 0, -0.33, KF - 0.04, 0.95);                     // chin
  kr(0.34, 0.08, 0.14, 0.45, 0, -0.4, KF - 0.08, 0.88);                     // double chin
  const face = FB.build(); face.scale(1.22, 1.22, 1);
  const body = [
    xf(Cyl(0.55, 0.55, 0.18, 48), 0, 0, 0, PI / 2),
    xf(Tor(0.55, 0.075, 12, 48), 0, 0, 0),
    xf(new THREE.SphereGeometry(1, 48, 12, 0, PI * 2, 0, 0.52), 0, 0, 0.78, -PI / 2),
    xf(Tor(0.17, 0.075, 12, 32), 0, 0.68, 0),
  ].map(white);
  const blade = [
    xf(Box(0.44, 0.12, 0.17), 0, -0.6, 0),
    xf(Box(0.32, 0.08, 0.15), 0, -0.69, 0),
    xf(Box(0.24, 1.15, 0.12), 0, -1.3, 0),
    xf(Box(0.07, 1.1, 0.16), 0, -1.32, 0),
    xf(Box(0.17, 0.17, 0.12), 0, -1.86, 0, 0, 0, PI / 4),
    xf(Box(0.07, 0.08, 0.12), -0.14, -1.05, 0),
    xf(Box(0.07, 0.08, 0.12), -0.14, -1.45, 0),
  ];
  [0.16, 0.1, 0.19, 0.12, 0.15].forEach((w, i) => {
    const y = -0.95 - i * 0.2;
    blade.push(xf(Box(w, 0.1, 0.12), 0.12 + w / 2 - 0.02, y, 0));
    blade.push(xf(Box(w * 0.75, 0.07, 0.12), 0.12 + w * 0.35, y - 0.08, 0, 0, 0, 0.6));
  });
  const dark = [xf(Box(0.025, 1.0, 0.166), 0.055, -1.32, 0), xf(Box(0.025, 1.0, 0.166), -0.055, -1.32, 0)];
  KEYGEO = {
    body: mergeGeometries(body), face, blade: mergeGeometries(blade.map(white)), dark: mergeGeometries(dark),
    eyes: [new V3(-0.146, 0.092, KF + 0.005), new V3(0.146, 0.092, KF + 0.005)], eyeR: 0.07,
    mouth: new V3(0, -0.275, KF + 0.04),
  };
  return KEYGEO;
}
const KEYMAT = {
  key: { color: 0xe6b04a, rough: 0.26 },
  deadbolt: { color: 0xa06d36, rough: 0.4 },
  master: { color: 0xf4c85a, rough: 0.18 },
  holo: { color: 0x40e0ff, rough: 0.3 },
};
// A crew member's head, rebuilt in gold on the key's bow. Hollow eye sockets with a pinprick of light,
// and the mouth hangs open far too wide. Built once per face, then shared between keys.
const STOLEN = {}, PINPRICK = new THREE.MeshBasicMaterial({ color: 0xffa83a }), TEETH = new THREE.MeshStandardMaterial({ color: 0xe9dcbc, roughness: 0.35 });
function stolenFace(fk, faceM) {
  if (!STOLEN[fk]) {
    const head = new THREE.Group();
    const VH = blockHead({ ...CREW[fk], skin: 0xf4f0e8, beardColor: CREW[fk].beardColor ?? CREW[fk].hairColor }, head, MAT.black);
    const role = new Map(); role.set(VH.mesh, 'skin'); role.set(VH.mouth, 'mouth');
    VH.brows.forEach((b) => role.set(b, 'skin'));
    VH.eyes.children.forEach((eg) => eg.children.forEach((m, i) => role.set(m, ['hollow', 'glow', 'glow', 'hide', 'skin'][i] || 'skin')));
    head.traverse((o) => { if (o.isMesh && !o.userData.role) o.userData.role = role.get(o) || 'skin'; });
    // fit it to the bow: face forward, flattened a bit so it doesn't poke out the back
    VH.brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * 0.38; b.position.y -= 0.006; });   // knitted down: angry
    // two rows of small square teeth, set in the gaping mouth
    const tb = [], S0 = VH.S, tw = 0.0068 * S0;
    for (let i = 0; i < 8; i++) { const g = new THREE.BoxGeometry(tw, 0.009 * S0, 0.008 * S0); g.translate((i - 3.5) * tw * 1.25, 0, 0); tb.push(g); }
    const tg = mergeGeometries(tb);
    const up = new THREE.Mesh(tg, TEETH), lo = new THREE.Mesh(tg, TEETH);
    for (const t of [up, lo]) { t.position.set(0, VH.mouth.position.y, VH.mouth.position.z + 0.008 * S0); head.add(t); }
    up.userData.role = 'teethU'; lo.userData.role = 'teethL';
    const S = 3.5; head.scale.set(S, S * 1.08, S * 0.42); head.position.set(0, -(VH.Y0 + 0.108 * VH.S) * S * 1.08 + 0.02, 0.03);
    STOLEN[fk] = { head, S0, my: VH.mouth.position.y };
  }
  const g = STOLEN[fk].head.clone(true);
  let mouth = null, tu = null, tl = null; const eyes = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    const r = o.userData.role;
    o.castShadow = false; o.receiveShadow = false;
    if (r === 'skin') o.material = faceM;
    else if (r === 'hollow') { o.material = MAT.black; o.scale.set(1.55, 1.8, 1.2); }
    else if (r === 'teethU') tu = o;
    else if (r === 'teethL') tl = o;
    else if (r === 'glow') { o.material = PINPRICK; o.scale.setScalar(0.5); o.position.z += 0.006; }
    else if (r === 'hide') o.visible = false;
    else if (r === 'mouth') { o.material = MAT.black; o.scale.set(1.9, 1.6, 1.4); mouth = o; }
  });
  return { g, eyes, mouth, mouthBase: 1.6, tu, tl, S0: STOLEN[fk].S0, my: STOLEN[fk].my };
}
export function makeKey(variant = 'key') {
  const kg = keyGeometry();
  const spec = KEYMAT[variant];
  const holo = variant === 'holo';
  const gold = holo
    ? new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: 0.45, depthWrite: false })
    : new THREE.MeshStandardMaterial({ color: spec.color, metalness: 1, roughness: spec.rough, emissive: 0x000000, vertexColors: true });
  const irisM = holo ? gold : new THREE.MeshStandardMaterial({ color: 0x2a1a0e, roughness: 0.2, emissive: 0x000000 });
  const group = new THREE.Group();
  const body = new THREE.Group(); group.add(body);
  const add = (geo, m, p) => { const me = new THREE.Mesh(geo, m); me.castShadow = !holo; me.receiveShadow = !holo; (p || body).add(me); return me; };
  const bow = new THREE.Group(); body.add(bow);
  add(kg.body, gold, bow);
  const faceM = holo ? gold : new THREE.MeshStandardMaterial({ color: spec.color, metalness: 0.45, roughness: 0.55, vertexColors: true, emissive: 0x000000 });
  // the face it was born with (Mateo's, cast in gold) lives in its own group so a stolen one can replace it
  const faceG = new THREE.Group(); bow.add(faceG);
  add(kg.face, faceM, faceG);
  const eyes = kg.eyes.map((c) => {
    const eg = new THREE.Group(); eg.position.copy(c); faceG.add(eg);
    // blocky eye: white slab, small square pupil, heavy gold lid block
    add(KEYBOX.white, holo ? gold : MAT.eyeWhite, eg).position.z = 0.02;
    const ir = add(KEYBOX.pupil, irisM, eg); ir.position.z = 0.045;
    const lid = add(KEYBOX.lid, gold, eg); lid.position.set(0, variant === 'master' ? 0.04 : 0.05, 0.03);
    return eg;
  });
  const mouth = add(new THREE.BoxGeometry(0.2, 0.2, 0.05), holo ? gold : MAT.black, faceG);
  mouth.position.copy(kg.mouth); mouth.position.z += 0.01; mouth.scale.set(1, 0.12, 1);
  const blade = new THREE.Group(); body.add(blade);
  add(kg.blade, gold, blade);
  add(kg.dark, holo ? gold : MAT.black, blade);
  const k = {
    group, body, bow, blade, eyes, mouth, mat: gold, irisM,
    blinkT: rand(1, 4), open: 0, flash: 0, glow: 0, faceKey: 'matteo', faces: { matteo: { g: faceG, eyes, mouth } },
    // wear someone else's face: whoever it killed, or whoever it's about to
    setFace(fk) {
      if (holo || !fk || fk === k.faceKey) return;
      if (!k.faces[fk]) { if (!CREW[fk]) return; k.faces[fk] = stolenFace(fk, faceM); bow.add(k.faces[fk].g); }
      for (const f in k.faces) k.faces[f].g.visible = f === fk;
      k.faceKey = fk; k.eyes = k.faces[fk].eyes; k.mouth = k.faces[fk].mouth; k.flash = Math.max(k.flash, 0.8);
    },
    update(dt, mouthOpen = 0) {
      k.blinkT -= dt;
      const blinking = k.blinkT < 0.12;
      if (k.blinkT < 0) k.blinkT = rand(1.5, 5);
      k.open = damp(k.open, mouthOpen, 14, dt);
      if (k.faceKey === 'matteo') {
        eyes.forEach((e) => { e.scale.y = damp(e.scale.y, blinking ? 0.1 : 1, 30, dt); });
        mouth.scale.y = 0.05 + k.open * 0.55; mouth.position.y = kg.mouth.y - k.open * 0.03;
      } else {
        // a stolen face never blinks. The mouth just keeps stretching.
        const f = k.faces[k.faceKey], sy = f.mouthBase * (1 + k.open * 2.2 + Math.sin(G.time * 13) * 0.08), hh = 0.011 * f.S0 * sy - 0.0045 * f.S0;
        f.mouth.scale.y = sy; f.tu.position.y = f.my + hh; f.tl.position.y = f.my - hh;
      }
      if (!holo) {
        k.flash = Math.max(0, k.flash - dt * 6);
        gold.emissive.setRGB(k.flash * 1.4 + k.glow * 0.35, k.flash * 0.5 + k.glow * 0.18, k.flash * 0.3); if (faceM !== gold) faceM.emissive.copy(gold.emissive);
        irisM.emissive.setRGB(k.glow * 4, k.glow * 2.2, 0);
      }
    },
  };
  return k;
}

// =====================================================================
// WEAPON VIEWMODELS (first person, built in camera space, barrel along -z)
// =====================================================================
function gloveHand(parent, pos, rot, sleeveTo) {
  const g = new THREE.Group(); g.position.copy(pos); g.rotation.set(...rot); parent.add(g);
  mk(Box(0.07, 0.085, 0.1), MAT.glove, 0, 0, 0, g);
  for (let i = 0; i < 4; i++) mk(Cap(0.014, 0.04, 3, 6), MAT.glove, -0.026 + i * 0.017, -0.045, -0.035, g, { rx: 0.6 });
  mk(Cap(0.017, 0.05, 3, 6), MAT.glove, 0.045, 0.02, -0.03, g, { rz: 0.5, rx: -0.6 });
  mk(Cyl(0.05, 0.055, 0.06, 12), MAT.joint, 0, 0, 0.07, g, { rx: PI / 2 });
  if (sleeveTo) limb(new V3(pos.x, pos.y, pos.z + 0.09), sleeveTo, 0.065, MAT.suit, parent);
  return g;
}
export function makeRifle() {
  const g = new THREE.Group();
  const gun = new THREE.Group(); g.add(gun);
  mk(RBox(0.07, 0.09, 0.42), MAT.gunDark, 0, 0, -0.05, gun);
  mk(RBox(0.052, 0.022, 0.4), MAT.gunMid, 0, 0.056, -0.06, gun);
  for (let i = 0; i < 9; i++) mk(RBox(0.056, 0.008, 0.018), MAT.gunDark, 0, 0.069, -0.22 + i * 0.04, gun);
  mk(Cyl(0.014, 0.014, 0.36, 12), MAT.gunMid, 0, 0.01, -0.43, gun, { rx: PI / 2 });
  mk(RBox(0.078, 0.072, 0.26), MAT.gunPoly, 0, 0.0, -0.37, gun);
  for (let i = 0; i < 4; i++) mk(RBox(0.08, 0.018, 0.03), MAT.black, 0, 0.0, -0.29 - i * 0.055, gun);
  mk(Cyl(0.024, 0.02, 0.07, 12), MAT.gunDark, 0, 0.01, -0.63, gun, { rx: PI / 2 });
  mk(RBox(0.073, 0.012, 0.2), MAT.orange, 0, 0.03, -0.06, gun);
  const mag = new THREE.Group(); mag.position.set(0, -0.06, -0.09); gun.add(mag);
  mk(RBox(0.045, 0.17, 0.085), MAT.gunMid, 0, -0.08, 0, mag, { rx: 0.18 });
  mk(RBox(0.05, 0.02, 0.09), MAT.orange, 0, -0.165, 0.015, mag, { rx: 0.18 });
  mk(RBox(0.046, 0.12, 0.055), MAT.gunPoly, 0, -0.1, 0.1, gun, { rx: -0.3 });
  mk(RBox(0.05, 0.075, 0.24), MAT.gunPoly, 0, -0.012, 0.28, gun);
  mk(RBox(0.058, 0.11, 0.03), MAT.black, 0, -0.03, 0.41, gun);
  // optic
  mk(RBox(0.045, 0.045, 0.09), MAT.gunDark, 0, 0.095, -0.03, gun);
  mk(Cyl(0.024, 0.024, 0.02, 14), MAT.glass, 0, 0.1, -0.08, gun, { rx: PI / 2, shadow: false });
  mk(Sph(0.004, 6, 6), MAT.redDot, 0, 0.1, -0.07, gun, { shadow: false });
  const bolt = mk(RBox(0.02, 0.02, 0.05), MAT.metal, 0.04, 0.02, 0.05, gun);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.01, -0.69); gun.add(muzzle);
  const rh = gloveHand(gun, new V3(0, -0.1, 0.11), [0.2, 0, 0], new V3(0.15, -0.38, 0.55));
  const lhG = new THREE.Group(); gun.add(lhG);
  gloveHand(lhG, new V3(-0.02, -0.055, -0.36), [0, 0, -0.4], new V3(-0.22, -0.4, 0.15));
  return { root: g, gun, mag, muzzle, bolt, leftHand: lhG, adsY: -0.1, name: 'M-11 PULSE RIFLE' };
}
export function makeShotgun() {
  const g = new THREE.Group();
  const gun = new THREE.Group(); g.add(gun);
  mk(RBox(0.075, 0.1, 0.3), MAT.gunDark, 0, 0, 0, gun);
  mk(Cyl(0.022, 0.022, 0.6, 14), MAT.gunMid, 0, 0.025, -0.42, gun, { rx: PI / 2 });
  mk(Cyl(0.019, 0.019, 0.5, 12), MAT.gunDark, 0, -0.025, -0.37, gun, { rx: PI / 2 });
  mk(Cyl(0.03, 0.026, 0.05, 14), MAT.black, 0, 0.025, -0.72, gun, { rx: PI / 2 });
  const pump = new THREE.Group(); pump.position.set(0, -0.028, -0.36); gun.add(pump);
  mk(RBox(0.062, 0.058, 0.17), MAT.gunPoly, 0, 0, 0, pump);
  for (let i = 0; i < 5; i++) mk(RBox(0.066, 0.008, 0.012), MAT.black, 0, 0, -0.06 + i * 0.03, pump);
  mk(RBox(0.077, 0.014, 0.25), MAT.orange, 0, 0.044, 0.0, gun);
  mk(RBox(0.05, 0.12, 0.055), MAT.gunPoly, 0, -0.1, 0.13, gun, { rx: -0.35 });
  mk(RBox(0.055, 0.085, 0.26), MAT.gunPoly, 0, -0.02, 0.3, gun);
  mk(RBox(0.06, 0.12, 0.03), MAT.black, 0, -0.04, 0.44, gun);
  mk(RBox(0.012, 0.02, 0.012), MAT.redDot, 0, 0.055, -0.68, gun, { shadow: false });
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.025, -0.76); gun.add(muzzle);
  gloveHand(gun, new V3(0, -0.11, 0.13), [0.25, 0, 0], new V3(0.15, -0.38, 0.55));
  gloveHand(pump, new V3(-0.01, -0.03, 0), [0, 0, -0.4], new V3(-0.24, -0.4, 0.4));
  return { root: g, gun, pump, muzzle, adsY: -0.085, name: 'BREACHER SHOTGUN' };
}

// =====================================================================
// LAUNCH PAD – shuttle stack, tower, floodlights
// =====================================================================
export function makeShuttleStack() {
  const g = new THREE.Group();
  const base = 8;
  mk(Cyl(4.2, 4.2, 47, 40), MAT.etOrange, 0, base + 23.5, 0, g);
  mk(Sph(4.2, 32, 16), MAT.etOrange, 0, base + 47, 0, g, { sy: 2.3 });
  mk(Cyl(0.3, 0.05, 3, 8), MAT.metal, 0, base + 57.8, 0, g);
  for (const s of [-1, 1]) {
    mk(Cyl(1.9, 1.9, 45, 28), MAT.white, s * 6.3, base + 22.5, 0, g);
    mk(new THREE.ConeGeometry(1.9, 5.5, 28), MAT.white, s * 6.3, base + 47.75, 0, g);
    mk(Cyl(1.5, 2.3, 3.2, 20), MAT.darkMetal, s * 6.3, base - 1.2, 0, g);
    for (let k = 0; k < 4; k++) mk(Cyl(1.95, 1.95, 0.3, 28), MAT.joint, s * 6.3, base + 6 + k * 10, 0, g);
    mk(Box(2.2, 0.8, 1.2), MAT.white, s * 3.5, base + 40, 0, g);
  }
  const orb = new THREE.Group(); orb.position.set(0, base + 4, 6.6); g.add(orb);
  mk(Cyl(2.6, 2.6, 28, 32), MAT.white, 0, 14, 0, orb, { sz: 0.85 });
  mk(Sph(2.6, 32, 16), MAT.white, 0, 28, 0, orb, { sy: 2.0, sz: 0.85 });
  mk(Sph(1.25, 20, 10), MAT.black, 0, 32.4, 0, orb, { sy: 1.4, sz: 0.85 });
  for (let i = 0; i < 6; i++) mk(Box(0.55, 0.5, 0.1), MAT.black, -1.4 + i * 0.56, 29.3, 1.6, orb, { rx: -0.6, shadow: false });
  const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.lineTo(12, 0); wing.lineTo(11.5, 3); wing.lineTo(3.2, 15); wing.lineTo(2.2, 21); wing.lineTo(0, 21);
  const wg = new THREE.ExtrudeGeometry(wing, { depth: 0.7, bevelEnabled: false });
  for (const s of [-1, 1]) { const w = mk(wg, MAT.white, 0, 1, -0.8, orb); w.scale.x = s; }
  const fin = new THREE.Shape(); fin.moveTo(0, 0); fin.lineTo(7.5, 0); fin.lineTo(5.5, 7.5); fin.lineTo(3.2, 7.5); fin.lineTo(0, 1);
  const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.5, bevelEnabled: false });
  const finM = mk(fg, MAT.white, -0.25, 0.5, 2.0, orb);
  finM.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(0, 1, 0), new V3(0, 0, 1), new V3(1, 0, 0)));
  for (const [x, y] of [[0, 0], [-1.2, 0.6], [1.2, 0.6]]) mk(Cyl(0.5, 0.9, 1.8, 16), MAT.darkMetal, x, -0.6 + y * 0.2, 1.2 - y, orb);
  // name lettering on ET
  const label = mk(new THREE.PlaneGeometry(2.2, 11), new THREE.MeshStandardMaterial({ map: vertTextTex('THE BLACK BOX'), transparent: true, roughness: 0.8 }), 0, base + 25, 4.22, g, { shadow: false });
  label.position.set(-4.1, base + 25, 0.6); label.rotation.y = -PI / 2 + 0.15;
  const flames = new THREE.Group(); g.add(flames);
  const fmat = new THREE.MeshBasicMaterial({ color: 0xffd8a0, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const fmat2 = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const s of [-1, 1]) {
    mk(new THREE.ConeGeometry(2.0, 16, 16, 1, true), fmat, s * 6.3, base - 10, 0, flames, { rx: PI, shadow: false });
    mk(new THREE.ConeGeometry(3.2, 26, 16, 1, true), fmat2, s * 6.3, base - 15, 0, flames, { rx: PI, shadow: false });
  }
  for (const [x, y] of [[0, 0], [-1.2, 0.6], [1.2, 0.6]]) mk(new THREE.ConeGeometry(0.8, 7, 12, 1, true), fmat, x, base + 0.2 - 4, 6.6 + 1.2 - y, flames, { rx: PI, shadow: false });
  flames.visible = false;
  return { root: g, flames };
}
function vertTextTex(text) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 640; const x = c.getContext('2d');
  x.fillStyle = '#1b1b1b'; x.font = 'bold 92px Arial'; x.textAlign = 'center';
  [...text].forEach((ch, i) => x.fillText(ch, 64, 80 + i * 66));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function makeTower() {
  const g = new THREE.Group();
  const H = 78;
  for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) mk(Box(0.6, H, 0.6), MAT.rust, x, H / 2, z, g);
  for (let y = 4; y < H; y += 5) {
    mk(Box(6.6, 0.4, 0.4), MAT.rust, 0, y, -3, g); mk(Box(6.6, 0.4, 0.4), MAT.rust, 0, y, 3, g);
    mk(Box(0.4, 0.4, 6.6), MAT.rust, -3, y, 0, g); mk(Box(0.4, 0.4, 6.6), MAT.rust, 3, y, 0, g);
    mk(Box(0.25, 7.6, 0.25), MAT.rust, 0, y + 2.5, -3, g, { rz: 0.72 });
    mk(Box(0.25, 7.6, 0.25), MAT.rust, 0, y + 2.5, 3, g, { rz: -0.72 });
    mk(Box(6, 0.2, 6), MAT.darkMetal, 0, y - 0.3, 0, g, { shadow: false }).visible = y % 15 === 4;
  }
  mk(Box(14, 1.5, 2), MAT.rust, 9, 44, 0, g);
  mk(Box(3, 3, 3), MAT.white, 15.5, 44, 0, g);
  mk(Box(1, 6, 1), MAT.metal, 0, H + 3, 0, g);
  const beacon = mk(Sph(0.4), new THREE.MeshBasicMaterial({ color: 0xff2020 }), 0, H + 6.2, 0, g, { shadow: false });
  return { root: g, beacon };
}
export function makeFloodlight(h = 26) {
  const g = new THREE.Group();
  mk(Cyl(0.3, 0.45, h, 10), MAT.metal, 0, h / 2, 0, g);
  const head = new THREE.Group(); head.position.y = h; g.add(head);
  mk(Box(4.2, 2.8, 0.6), MAT.darkMetal, 0, 0, 0, head);
  const lm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e0, emissiveIntensity: 9 });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) mk(new THREE.CircleGeometry(0.38, 16), lm, -1.5 + i, -0.9 + j * 0.9, 0.31, head, { shadow: false });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glowTex(), color: 0xfff0d0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.set(16, 16, 1); glow.position.z = 0.6; head.add(glow);
  return { root: g, head };
}

// =====================================================================
// SPACE: Jupiter, Europa, the Odyssey 9 exterior
// =====================================================================
export function makeJupiter(r = 180, lit = false) {
  const m = lit ? new THREE.MeshLambertMaterial({ map: TX.jupiterTex(), fog: false }) : new THREE.MeshBasicMaterial({ map: TX.jupiterTex(), fog: false });
  const j = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 32), m);
  j.rotation.z = 0.05;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glowTex('rgba(255,190,140,0.32)', 'rgba(255,140,60,0)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  halo.scale.setScalar(r * 2.9); halo.renderOrder = -1; j.add(halo);
  // limb haze: brightens the lit edge of the disc
  const limb = new THREE.Mesh(new THREE.SphereGeometry(r * 1.004, 48, 24), new THREE.ShaderMaterial({
    side: THREE.FrontSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false,
    uniforms: { sun: { value: new THREE.Vector3(1, 0.18, 0.35).normalize() } },
    vertexShader: 'uniform vec3 sun; varying float vF; varying float vL; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vec3 n = normalize(normalMatrix * normal); vF = 1.0 - max(0.0, dot(n, normalize(-mv.xyz))); vL = max(0.0, dot(normalize(mat3(modelMatrix) * normal), sun)); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float vF; varying float vL; void main(){ gl_FragColor = vec4(vec3(1.0,0.8,0.6) * pow(vF, 2.5) * (0.04 + 0.5 * vL), 1.0); }',
  }));
  j.add(limb);
  return j;
}
export function makeEuropa(r = 40) {
  return new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), new THREE.MeshLambertMaterial({ map: TX.europaTex(), fog: false }));
}
export function makeShipExterior() {
  const g = new THREE.Group();
  mk(Cyl(1.2, 1.2, 40, 20), MAT.white, 0, 0, 0, g, { rx: PI / 2 });
  mk(Tor(7, 1.1, 12, 48), MAT.white, 0, 0, 6, g);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; mk(Cyl(0.3, 0.3, 7, 8), MAT.metal, Math.cos(a) * 3.5, Math.sin(a) * 3.5, 6, g, { rz: a + PI / 2 }); }
  mk(Cyl(2.4, 2.4, 8, 24), MAT.foil, 0, 0, -6, g, { rx: PI / 2 });
  mk(Sph(2.6, 24, 16), MAT.white, 0, 0, 18, g, { sz: 1.4 });
  for (let i = 0; i < 6; i++) mk(Box(0.7, 0.5, 0.05), new THREE.MeshStandardMaterial({ color: 0x223344, emissive: 0x88bbff, emissiveIntensity: 1.2 }), -1.5 + (i % 3) * 1.5, 1.2 + Math.floor(i / 3) * 0.6, 20.7, g, { rx: -0.6, shadow: false });
  mk(Cyl(1.0, 3.4, 5, 24), MAT.darkMetal, 0, 0, -22.5, g, { rx: -PI / 2 });
  for (const s of [-1, 1]) {
    const p = mk(Box(16, 0.1, 5), new THREE.MeshStandardMaterial({ color: 0x1a2a55, metalness: 0.6, roughness: 0.3, emissive: 0x050a20 }), s * 10, 0, -12, g);
    p.rotation.z = s * 0.2;
    mk(Box(4, 0.2, 0.2), MAT.metal, s * 2.5, 0, -12, g);
  }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glowTex('rgba(150,210,255,1)', 'rgba(60,120,255,0)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.set(12, 12, 1); glow.position.set(0, 0, -25.5); g.add(glow);
  const blink = mk(Sph(0.25), new THREE.MeshBasicMaterial({ color: 0xff3030 }), 7, 0, 6, g, { shadow: false });
  return { root: g, blink, glow };
}

// =====================================================================
// SHIP INTERIOR PROPS
// =====================================================================
export function makeCrate(w = 1.2, h = 1.2, d = 1.2, label) {
  const m = new THREE.MeshStandardMaterial({ map: TX.crateTex(label), roughness: 0.75 });
  return mk(Box(w, h, d), m, 0, h / 2, 0);
}
export function makeConsole(lines, col = '#59ff9c', title = 'NAV') {
  const g = new THREE.Group();
  mk(Box(1.6, 0.9, 0.7), MAT.gunMid, 0, 0.45, 0, g);
  mk(Box(1.6, 0.1, 0.8), MAT.darkMetal, 0, 0.92, 0.05, g, { rx: -0.25 });
  const screenMat = new THREE.MeshStandardMaterial({ map: TX.screenTex(lines, col, '#03110a', title), emissive: 0xffffff, emissiveMap: TX.screenTex(lines, col, '#03110a', title), emissiveIntensity: 1.3, roughness: 0.3 });
  const scr = mk(new THREE.PlaneGeometry(1.2, 0.72), screenMat, 0, 1.38, -0.15, g, { rx: -0.25, shadow: false });
  mk(Box(1.3, 0.82, 0.08), MAT.darkMetal, 0, 1.38, -0.2, g, { rx: -0.25 });
  for (let i = 0; i < 8; i++) mk(Box(0.08, 0.03, 0.08), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: [0xff3020, 0x30ff60, 0xffc020, 0x3080ff][i % 4], emissiveIntensity: 1.5 }), -0.55 + i * 0.15, 0.99, 0.2, g, { rx: -0.25, shadow: false });
  g.userData.screen = scr;
  return g;
}
export function setScreen(con, lines, col, title) {
  const t = TX.screenTex(lines, col, '#03110a', title);
  con.userData.screen.material.map = t; con.userData.screen.material.emissiveMap = t; con.userData.screen.material.needsUpdate = true;
}
export function makeSeat() {
  const g = new THREE.Group();
  mk(Cyl(0.08, 0.12, 0.4, 10), MAT.metal, 0, 0.2, 0, g);
  mk(Box(0.6, 0.12, 0.6), MAT.suitDark, 0, 0.45, 0, g);
  mk(Box(0.6, 0.8, 0.12), MAT.suitDark, 0, 0.9, -0.28, g, { rx: -0.12 });
  mk(Box(0.5, 0.25, 0.1), MAT.suitDark, 0, 1.42, -0.34, g, { rx: -0.12 });
  for (const s of [-1, 1]) mk(Box(0.08, 0.08, 0.5), MAT.metal, s * 0.33, 0.65, -0.02, g);
  return g;
}
export function makeBunk() {
  const g = new THREE.Group();
  for (const y of [0.45, 1.65]) {
    mk(Box(2.1, 0.15, 0.95), MAT.darkMetal, 0, y, 0, g);
    mk(Box(2.0, 0.14, 0.88), std(0x2f4f7a, 0.95), 0, y + 0.14, 0, g);
    mk(Box(0.45, 0.1, 0.7), MAT.white, -0.75, y + 0.26, 0, g);
  }
  for (const x of [-1.05, 1.05]) for (const z of [-0.45, 0.45]) mk(Box(0.06, 2.4, 0.06), MAT.metal, x, 1.2, z, g);
  return g;
}
export function makeTable() {
  const g = new THREE.Group();
  mk(Box(3, 0.1, 1.4), MAT.metal, 0, 0.9, 0, g);
  mk(Cyl(0.15, 0.25, 0.9, 12), MAT.darkMetal, 0, 0.45, 0, g);
  for (const x of [-1.1, 0, 1.1]) for (const z of [-1, 1]) { mk(Cyl(0.22, 0.22, 0.08, 14), MAT.suitDark, x, 0.55, z, g); mk(Cyl(0.05, 0.05, 0.55, 8), MAT.metal, x, 0.27, z, g); }
  // snack + pudding cups (Case's)
  for (let i = 0; i < 4; i++) mk(Cyl(0.05, 0.04, 0.08, 10), std([0xe7c27a, 0x6b3b1d, 0xf2e6c9, 0xd94f2a][i], 0.6), -0.9 + i * 0.25, 1.0, 0.2, g);
  return g;
}
export function makeReactor() {
  const g = new THREE.Group();
  mk(Cyl(2.2, 2.4, 0.4, 32), MAT.darkMetal, 0, 0.2, 0, g);
  mk(Cyl(1.6, 1.6, 0.3, 32), MAT.metal, 0, 3.45, 0, g);
  const coreM = new THREE.MeshStandardMaterial({ color: 0x113344, emissive: 0x3fe0ff, emissiveIntensity: 3, transparent: true, opacity: 0.9 });
  const core = mk(Cyl(0.7, 0.7, 3.0, 24), coreM, 0, 1.9, 0, g, { shadow: false });
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; mk(Box(0.2, 3.2, 0.2), MAT.metal, Math.cos(a) * 1.25, 1.8, Math.sin(a) * 1.25, g); }
  const rings = [];
  for (let i = 0; i < 3; i++) { const r = mk(Tor(1.0, 0.07, 8, 32), MAT.metal, 0, 1.0 + i * 0.9, 0, g, { rx: PI / 2 }); rings.push(r); }
  const light = new THREE.PointLight(0x3fe0ff, 30, 14, 1.6); light.position.y = 2; g.add(light);
  return { root: g, core, coreM, rings, light };
}
export function makeBreaker() {
  const g = new THREE.Group();
  mk(Box(0.9, 1.2, 0.25), MAT.gunMid, 0, 1.4, 0, g);
  mk(Box(0.8, 0.2, 0.05), new THREE.MeshStandardMaterial({ map: TX.signTex('BREAKER'), roughness: 0.6 }), 0, 2.15, 0.1, g, { shadow: false });
  const lever = new THREE.Group(); lever.position.set(0, 1.4, 0.15); g.add(lever);
  mk(Box(0.08, 0.5, 0.08), MAT.metal, 0, 0.2, 0, lever);
  mk(Cyl(0.06, 0.06, 0.3, 10), MAT.orange, 0, 0.45, 0, lever, { rz: PI / 2 });
  lever.rotation.x = 0.9;
  const lampM = new THREE.MeshStandardMaterial({ color: 0x220000, emissive: 0xff2010, emissiveIntensity: 3 });
  mk(Sph(0.06), lampM, 0.3, 1.85, 0.13, g, { shadow: false });
  return { root: g, lever, lampM };
}
export function makeLocker(open = false) {
  const g = new THREE.Group();
  mk(Box(1.4, 2.3, 0.6), MAT.gunMid, 0, 1.15, 0, g);
  mk(Box(1.3, 2.2, 0.05), MAT.black, 0, 1.15, 0.28, g);
  const door = new THREE.Group(); door.position.set(-0.65, 0, 0.31); g.add(door);
  mk(Box(1.3, 2.2, 0.05), MAT.suitDark, 0.65, 1.15, 0, door);
  mk(Box(1.0, 0.18, 0.02), new THREE.MeshStandardMaterial({ map: TX.signTex('ARMORY', '#ff5a2a'), roughness: 0.6 }), 0.65, 1.9, 0.03, door, { shadow: false });
  if (open) door.rotation.y = -1.9;
  return { root: g, door };
}
export function makeContainment() {
  const g = new THREE.Group();
  mk(Cyl(0.7, 0.8, 0.5, 24), MAT.darkMetal, 0, 0.25, 0, g);
  mk(Cyl(0.6, 0.6, 1.6, 24, 1, true), MAT.glass, 0, 1.3, 0, g, { shadow: false });
  mk(Cyl(0.7, 0.7, 0.25, 24), MAT.darkMetal, 0, 2.2, 0, g);
  mk(Box(0.9, 0.15, 0.02), new THREE.MeshStandardMaterial({ map: TX.signTex('DO NOT OPEN', '#ff3b2f'), roughness: 0.6 }), 0, 0.3, 0.79, g, { shadow: false });
  const key = makeKey('key'); key.group.scale.setScalar(0.28); key.group.position.y = 1.45; g.add(key.group);
  const l = new THREE.PointLight(0xffc050, 6, 4, 2); l.position.y = 1.4; g.add(l);
  return { root: g, key };
}
export function makeVent() {
  const g = new THREE.Group();
  mk(Box(1.3, 0.06, 1.3), MAT.darkMetal, 0, 0, 0, g);
  for (let i = 0; i < 6; i++) mk(Box(1.1, 0.07, 0.06), MAT.metal, 0, -0.02, -0.5 + i * 0.2, g);
  return g;
}
export function makeHelmetProp() {
  const g = new THREE.Group();
  mk(Sph(0.23, 24, 16), MAT.glass, 0, 0.23, 0, g, { shadow: false });
  mk(new THREE.SphereGeometry(0.235, 24, 16, -PI * 0.38, PI * 0.76, PI * 0.15, PI * 0.42), MAT.visor, 0, 0.23, 0, g);
  mk(Tor(0.17, 0.04, 8, 24), MAT.joint, 0, 0.03, 0, g, { rx: PI / 2 });
  // gold scratch marks
  for (let i = 0; i < 3; i++) mk(Box(0.015, 0.2, 0.01), new THREE.MeshStandardMaterial({ color: 0xffc040, emissive: 0x804000, metalness: 1, roughness: 0.3 }), -0.05 + i * 0.05, 0.28, 0.23, g, { rz: 0.4, shadow: false });
  return g;
}
export function makeSign(text, col) {
  return mk(new THREE.PlaneGeometry(2.2, 0.48), new THREE.MeshStandardMaterial({ map: TX.signTex(text, col), roughness: 0.6, emissive: 0xffffff, emissiveMap: TX.signTex(text, col), emissiveIntensity: 0.25 }), 0, 0, 0, null, { shadow: false });
}
export function makePipeRun(len = 4) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) mk(Cyl(0.08 + i * 0.02, 0.08 + i * 0.02, len, 10), [MAT.metal, MAT.suitDark, MAT.orange][i], 0, 0.35 + i * 0.25, 0, g, { rz: PI / 2 });
  return g;
}
export function makeHoloTarget() {
  const k = makeKey('holo');
  k.group.scale.setScalar(0.4);
  return k;
}

// =====================================================================
// EUROPA SET PIECES
// =====================================================================
export function makeWreck() {
  const g = new THREE.Group();
  const hullM = std(0xcfcdc6, 0.75, 0.2);
  const burnt = std(0x2a2522, 0.9, 0.2);
  const main = new THREE.Group(); main.rotation.set(0.08, 0, 0.12); g.add(main);
  mk(Cyl(2.4, 2.4, 18, 24, 1, true), hullM, 0, 2, 0, main, { rx: PI / 2 });
  mk(Cyl(2.35, 2.35, 18, 24, 1, true), burnt, 0, 2, 0, main, { rx: PI / 2 }).material.side = THREE.BackSide;
  for (let i = 0; i < 6; i++) mk(Tor(2.45, 0.12, 6, 24), MAT.metal, 0, 2, -8 + i * 3.2, main);
  mk(Box(4.8, 0.2, 7), MAT.foil, 0, 4.4, -3, main, { rx: 0.05 });
  // torn end
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; mk(Box(0.6, 0.1, rand(1, 2.5)), burnt, Math.cos(a) * 2.3, 2 + Math.sin(a) * 2.3, 9.4, main, { rz: a, rx: rand(-0.4, 0.4) }); }
  // big solar panel bent into the ice
  const p = mk(Box(10, 0.12, 3.5), new THREE.MeshStandardMaterial({ color: 0x1a2a55, metalness: 0.6, roughness: 0.35 }), -7, 1.2, 2, g);
  p.rotation.set(0.1, 0.4, 0.35);
  // the cockpit, crushed
  const ck = new THREE.Group(); ck.position.set(3, 0.5, -13); ck.rotation.set(0.3, 0.6, -0.4); g.add(ck);
  mk(Sph(2.6, 20, 14), hullM, 0, 1.6, 0, ck, { sz: 1.4 });
  mk(Sph(2.62, 20, 14), burnt, 0, 1.6, 0.3, ck, { sz: 1.3, sy: 0.6 });
  return g;
}
export function makeEscapePod() {
  const g = new THREE.Group();
  mk(Cyl(1.25, 1.9, 2.6, 32), MAT.white, 0, 1.6, 0, g);
  mk(Cyl(1.92, 1.92, 0.3, 32), MAT.darkMetal, 0, 0.3, 0, g);
  mk(Cyl(0.4, 1.25, 0.6, 24), MAT.white, 0, 3.2, 0, g);
  mk(Cyl(0.3, 0.3, 0.5, 12), MAT.metal, 0, 3.7, 0, g);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; mk(Box(0.15, 1.2, 0.15), MAT.metal, Math.cos(a) * 1.9, 0.4, Math.sin(a) * 1.9, g, { rz: Math.cos(a) * 0.4, rx: -Math.sin(a) * 0.4 }); }
  const win = mk(Cyl(0.45, 0.45, 0.1, 24), new THREE.MeshStandardMaterial({ color: 0x113355, emissive: 0x77bbff, emissiveIntensity: 1.5 }), 0, 1.9, 1.62, g, { rx: PI / 2 - 0.26, shadow: false });
  mk(new THREE.PlaneGeometry(1.4, 0.3), new THREE.MeshStandardMaterial({ map: TX.signTex('ESCAPE POD 1', '#ff5a2a'), roughness: 0.6 }), 0, 1.1, 1.78, g, { rx: -0.25, shadow: false });
  const beaconM = new THREE.MeshBasicMaterial({ color: 0xff3020 });
  const beacon = mk(Sph(0.18), beaconM, 0, 4.05, 0, g, { shadow: false });
  const light = new THREE.PointLight(0xff4020, 10, 18, 1.5); light.position.y = 4.2; g.add(light);
  const flames = mk(new THREE.ConeGeometry(1.3, 6, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc080, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }), 0, -3, 0, g, { rx: PI, shadow: false });
  flames.visible = false;
  const slots = [];
  for (let i = 0; i < 3; i++) { const s = mk(Box(0.25, 0.4, 0.1), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xff3020, emissiveIntensity: 2 }), -0.45 + i * 0.45, 0.85, 1.86, g, { rx: -0.25, shadow: false }); slots.push(s); }
  return { root: g, beacon, light, flames, slots, win };
}
export function makeLockMonolith() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0x1b2433, roughness: 0.35, metalness: 0.4, flatShading: true });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(14, 22, 3.5, 4, 6, 1), m);
  const pos = slab.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) { if (Math.abs(pos.getY(i)) < 10.9) { pos.setX(i, pos.getX(i) + rand(-0.4, 0.4)); pos.setZ(i, pos.getZ(i) + rand(-0.3, 0.3)); } }
  slab.geometry.computeVertexNormals();
  slab.position.y = 11; slab.castShadow = true; slab.receiveShadow = true; g.add(slab);
  const kh = new THREE.Shape();
  kh.absarc(0, 3, 2.2, -0.45, PI + 0.45, false); kh.lineTo(-1.6, -5); kh.lineTo(1.6, -5); kh.closePath();
  const glowM = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffb43a, emissiveIntensity: 4, side: THREE.DoubleSide });
  const hole = new THREE.Mesh(new THREE.ShapeGeometry(kh, 24), glowM); hole.position.set(0, 11, 1.8); g.add(hole);
  const hole2 = hole.clone(); hole2.position.z = -1.8; g.add(hole2);
  // runes
  const runeM = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x66d0ff, emissiveIntensity: 2 });
  for (let i = 0; i < 16; i++) { const r = new THREE.Mesh(Box(rand(0.2, 0.9), rand(0.15, 0.5), 0.1), runeM); r.position.set(rand(-6, 6), rand(2, 20), 1.8); if (Math.abs(r.position.x) > 3 || r.position.y > 16 || r.position.y < 4) g.add(r); }
  const light = new THREE.PointLight(0xffa030, 60, 40, 1.4); light.position.set(0, 10, 5); g.add(light);
  return { root: g, glowM, runeM, light };
}
export function makePowerCell() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  mk(Cyl(0.18, 0.18, 0.7, 16), MAT.darkMetal, 0, 0, 0, body);
  mk(Cyl(0.14, 0.14, 0.5, 16), new THREE.MeshStandardMaterial({ color: 0x002233, emissive: 0x30ffcf, emissiveIntensity: 3 }), 0, 0, 0, body, { shadow: false });
  for (const y of [-0.3, 0.3]) mk(Cyl(0.2, 0.2, 0.08, 16), MAT.metal, 0, y, 0, body);
  const l = new THREE.PointLight(0x30ffcf, 6, 6, 2); g.add(l);
  return { root: g, body };
}
export function makeIceRockGeometries() {
  const out = [];
  for (let k = 0; k < 3; k++) {
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const p = geo.attributes.position;
    const seen = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
      let s = seen.get(key); if (s === undefined) { s = rand(0.75, 1.25); seen.set(key, s); }
      p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * (p.getY(i) > 0 ? 1.15 : 0.8), p.getZ(i) * s);
    }
    geo.computeVertexNormals();
    out.push(geo);
  }
  return out;
}
