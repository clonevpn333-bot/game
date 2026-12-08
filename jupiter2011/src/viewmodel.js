// First-person weapons and arms: realistic suited arms, EVA gloves that wrap the
// grip, a worn carbine and a pump shotgun. Everything is procedural.
import { THREE } from './core.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as TX from './textures.js';

const PI = Math.PI, V3 = THREE.Vector3;

// ---------- textures ----------
function canvas(s) { const c = document.createElement('canvas'); c.width = c.height = s; return c; }
function tex(c, srgb = true, rep = 1) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function noiseFill(x, s, base, amp, n) {
  x.fillStyle = base; x.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { const v = Math.random(); x.fillStyle = v > 0.5 ? `rgba(255,255,255,${amp * Math.random()})` : `rgba(0,0,0,${amp * Math.random()})`; const r = Math.random() * 2 + 0.5; x.fillRect(Math.random() * s, Math.random() * s, r, r); }
}
// worn black metal: speckle, scuffs and bright scratches where paint is gone
function wornMetal(base) {
  const s = 256, c = canvas(s), x = c.getContext('2d');
  noiseFill(x, s, base, 0.08, 5000);
  for (let i = 0; i < 26; i++) {
    x.strokeStyle = `rgba(190,195,200,${0.08 + Math.random() * 0.22})`; x.lineWidth = Math.random() < 0.8 ? 0.6 : 1.4;
    x.beginPath(); const px = Math.random() * s, py = Math.random() * s, a = Math.random() * PI, l = 4 + Math.random() * 26;
    x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  for (let i = 0; i < 14; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); const px = Math.random() * s, py = Math.random() * s, r = 8 + Math.random() * 30; x.save(); x.translate(px, py); x.scale(r, r * 0.4); g.addColorStop(0, 'rgba(120,120,118,0.18)'); g.addColorStop(1, 'rgba(120,120,118,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, PI * 2); x.fill(); x.restore(); }
  return tex(c);
}
function roughNoise(lo, hi) {
  const s = 128, c = canvas(s), x = c.getContext('2d');
  const img = x.createImageData(s, s);
  for (let i = 0; i < s * s; i++) { const v = (lo + Math.random() * (hi - lo)) * 255; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  x.putImageData(img, 0, 0); return tex(c, false, 2);
}
// stippled polymer
function polymer(base) {
  const s = 256, c = canvas(s), x = c.getContext('2d');
  noiseFill(x, s, base, 0.16, 14000);
  for (let i = 0; i < 10; i++) { x.fillStyle = `rgba(255,255,255,${0.02 + Math.random() * 0.04})`; x.fillRect(Math.random() * s, Math.random() * s, 20 + Math.random() * 60, 1 + Math.random() * 2); }
  return tex(c);
}
function stipple() { const s = 128, c = canvas(s), x = c.getContext('2d'); noiseFill(x, s, '#808080', 0.9, 9000); return tex(c, false, 2); }
// glove fabric: woven, dusty, with darker rubber grip dots
function gloveTex(base) {
  const s = 256, c = canvas(s), x = c.getContext('2d');
  noiseFill(x, s, base, 0.07, 6000);
  x.globalAlpha = 0.12; x.strokeStyle = '#000';
  for (let i = 0; i < s; i += 3) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, s); x.stroke(); }
  x.globalAlpha = 0.07; for (let i = 0; i < s; i += 3) { x.beginPath(); x.moveTo(0, i); x.lineTo(s, i); x.stroke(); }
  x.globalAlpha = 1;
  for (let i = 0; i < 40; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); x.save(); x.translate(Math.random() * s, Math.random() * s); x.scale(10 + Math.random() * 30, 6 + Math.random() * 20); g.addColorStop(0, 'rgba(110,100,85,0.16)'); g.addColorStop(1, 'rgba(110,100,85,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, PI * 2); x.fill(); x.restore(); }
  return tex(c);
}

let M = null;
function mats() {
  if (M) return M;
  const rn = roughNoise(0.35, 0.75), st = stipple();
  M = {
    metal: new THREE.MeshStandardMaterial({ map: wornMetal('#1c1e21'), roughnessMap: rn, roughness: 0.9, metalness: 0.7 }),
    metal2: new THREE.MeshStandardMaterial({ map: wornMetal('#2a2d31'), roughnessMap: rn, roughness: 0.8, metalness: 0.75 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x8c9096, roughnessMap: rn, roughness: 0.6, metalness: 0.95 }),
    fde: new THREE.MeshStandardMaterial({ map: polymer('#7d6a4f'), bumpMap: st, bumpScale: 0.6, roughness: 0.88, metalness: 0 }),
    poly: new THREE.MeshStandardMaterial({ map: polymer('#202123'), bumpMap: st, bumpScale: 0.6, roughness: 0.82, metalness: 0.05 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.95 }),
    slot: new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 1 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x9ab8c8, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.28, depthWrite: false }),
    reticle: new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }),
    lens: new THREE.MeshStandardMaterial({ color: 0xdfe8ff, emissive: 0x8090a0, emissiveIntensity: 0.4, roughness: 0.1, metalness: 0.5 }),
    shell: new THREE.MeshStandardMaterial({ color: 0x9a1d16, roughness: 0.55 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc49a4a, roughness: 0.3, metalness: 1 }),
    wood: new THREE.MeshStandardMaterial({ map: polymer('#3a2a1e'), roughness: 0.7 }),
    // EVA suit pieces
    sleeve: new THREE.MeshStandardMaterial({ color: 0xf2efe8, map: TX.fabricTex(), bumpMap: TX.fabricTex(), bumpScale: 1.4, roughness: 0.95 }),
    glove: new THREE.MeshStandardMaterial({ map: gloveTex('#b9bcbf'), roughness: 0.92, bumpMap: st, bumpScale: 0.25 }),
    gloveDark: new THREE.MeshStandardMaterial({ map: gloveTex('#5b6066'), roughness: 0.75 }),
    gauntlet: new THREE.MeshStandardMaterial({ map: gloveTex('#e8e4dc'), roughness: 0.9 }),
    ring: new THREE.MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.3, metalness: 1 }),
    ringBlue: new THREE.MeshStandardMaterial({ color: 0x2f5fa8, roughness: 0.35, metalness: 0.8 }),
    ringRed: new THREE.MeshStandardMaterial({ color: 0xa8322f, roughness: 0.35, metalness: 0.8 }),
  };
  return M;
}

// ---------- geometry helpers ----------
const RB = (x, y, z, r) => new RoundedBoxGeometry(x, y, z, 2, r ?? Math.min(x, y, z) * 0.22);
const CY = (a, b, h, s = 16) => new THREE.CylinderGeometry(a, b, h, s);
function put(geo, mat, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m;
}
// merge many small parts with one material into a single mesh (cheap draw calls)
class Batch {
  constructor() { this.list = []; this.o = new THREE.Object3D(); }
  add(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { this.o.position.set(x, y, z); this.o.rotation.set(rx, ry, rz); this.o.updateMatrix(); const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(this.o.matrix); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); this.list.push(g); return this; }
  mesh(mat, parent) { const m = new THREE.Mesh(mergeGeometries(this.list), mat); parent.add(m); return m; }
}
// along-z cylinder
const zc = (b, r1, r2, len, z, y = 0, x = 0, s = 16) => b.add(CY(r1, r2, len, s), x, y, z, PI / 2);

// ---------- arms ----------
// Sleeve from wrist (a) to shoulder side (b): a lathe with soft folds.
function sleeve(parent, a, b, r0, r1) {
  const d = new V3().subVectors(b, a), len = d.length();
  const pts = [];
  const N = 22;
  for (let i = 0; i <= N; i++) {
    const t = i / N, r = r0 + (r1 - r0) * t;
    const fold = 1 + 0.07 * Math.sin(t * 17 + 0.6) * (0.4 + t) + 0.03 * Math.sin(t * 41);
    pts.push(new THREE.Vector2(r * fold, t * len));
  }
  pts.unshift(new THREE.Vector2(0.001, 0)); pts.push(new THREE.Vector2(0.001, len));
  const g = new THREE.LatheGeometry(pts, 18);
  const m = put(g, mats().sleeve, parent);
  m.position.copy(a); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize());
  // a few fold creases as thin tori around the sleeve
  return m;
}
// Wrist assembly: glove gauntlet + disconnect ring + bearing; local axis +y points up the arm
function wrist(parent, pos, dir, side) {
  const g = new THREE.Group(); g.position.copy(pos); g.quaternion.setFromUnitVectors(new V3(0, 1, 0), dir.clone().normalize()); parent.add(g);
  const mt = mats();
  put(CY(0.043, 0.05, 0.07, 18), mt.gauntlet, g, 0, 0.02, 0);
  put(new THREE.TorusGeometry(0.052, 0.008, 8, 24), mt.ring, g, 0, 0.058, 0, PI / 2);
  put(CY(0.056, 0.056, 0.022, 24), side === 'R' ? mt.ringRed : mt.ringBlue, g, 0, 0.074, 0);
  put(new THREE.TorusGeometry(0.056, 0.006, 8, 24), mt.ring, g, 0, 0.088, 0, PI / 2);
  return g;
}
// A gloved hand wrapped around a cylinder of radius R. Local frame: the cylinder
// axis is +y; angle t places a point at (cos t, y, -sin t). Fingers start at
// t0 (knuckles) and curl toward increasing t; the back of the hand covers
// [b0, b1]; the thumb sits at angle tt.
function wrapHand(parent, R, o) {
  const mt = mats(), g = new THREE.Group(); parent.add(g);
  const fr = 0.0118, n = 4, sp = o.spacing || 0.0235;
  const fingers = new Batch(), knuck = new Batch(), pads = new Batch();
  const lens = [0.074, 0.082, 0.078, 0.064]; // finger lengths in metres (index..pinky)
  const rr = R + fr * 0.9, span = sp * n + 0.006;
  for (let i = 0; i < n; i++) {
    const y = (o.y0 || 0) + ((n - 1) / 2 - i) * sp;
    const arc = (lens[i] / rr) * (o.wrap || 1);
    const segs = [0.42, 0.33, 0.25]; let a = o.t0;
    segs.forEach((f, k) => {
      const geo = new THREE.TorusGeometry(rr, fr * (1 - k * 0.09), 7, 8, arc * f - 0.04).rotateX(-PI / 2);
      fingers.add(geo, 0, y, 0, 0, a, 0);
      knuck.add(new THREE.SphereGeometry(fr * (k === 0 ? 1.3 : 1.1), 8, 6), Math.cos(a) * rr, y, -Math.sin(a) * rr);
      a += arc * f;
    });
    pads.add(new THREE.SphereGeometry(fr * 0.95, 8, 6), Math.cos(a) * rr, y, -Math.sin(a) * rr);
  }
  fingers.mesh(mt.glove, g); knuck.mesh(mt.glove, g); pads.mesh(mt.gloveDark, g);
  // back of the hand: a thick curved shell (sector of a cylinder; its inner fill hides inside the grip)
  const ro = R + 0.024, b0 = o.b0, b1 = o.b1;
  const back = put(new THREE.CylinderGeometry(ro, ro, span, 12, 1, false, b0 + PI / 2, b1 - b0), mt.glove, g, 0, o.y0 || 0, 0);
  // rubber knuckle guard across the knuckles
  put(new THREE.CylinderGeometry(ro + 0.004, ro + 0.004, span * 0.9, 6, 1, true, o.t0 + PI / 2 - 0.35, 0.4), mt.gloveDark, g, 0, o.y0 || 0, 0).material.side = THREE.DoubleSide;
  // palm heel / web of the hand between back and thumb
  const tr = R + 0.012;
  const th = new THREE.Group(); th.position.set(Math.cos(o.tt) * tr, o.ty, -Math.sin(o.tt) * tr); th.rotation.set(o.thumbRot[0], o.thumbRot[1], o.thumbRot[2]); g.add(th);
  put(new THREE.CapsuleGeometry(0.0155, 0.03, 4, 8), mt.glove, th, 0, -0.018, 0);
  put(new THREE.CapsuleGeometry(0.014, 0.026, 4, 8), mt.glove, th, 0, 0.022, 0);
  put(new THREE.SphereGeometry(0.0128, 8, 6), mt.gloveDark, th, 0, 0.043, 0);
  return g;
}
// frame helper: basis vectors -> group (det may be -1 for a mirrored left hand)
function frame(parent, pos, x, y, z) {
  const f = new THREE.Group(); f.matrixAutoUpdate = false;
  f.matrix.makeBasis(x, y, z).setPosition(pos); parent.add(f); return f;
}
const D = (deg) => deg * PI / 180;

// ---------- weapons ----------
function rail(b, len, y, z0, x = 0, rz = 0) {
  b.add(RB(0.022, 0.008, len, 0.002), x, y, z0 - len / 2, 0, 0, rz);
  const n = Math.floor(len / 0.0105);
  for (let i = 0; i < n; i++) b.add(new THREE.BoxGeometry(0.024, 0.006, 0.0055), x, y + 0.006, z0 - 0.005 - i * 0.0105, 0, 0, rz);
}

// right hand on a grip at gp, grip axis tilted back by tilt (about x)
function rightHand(parent, gp, tilt, R) {
  const f = new THREE.Group(); f.position.copy(gp); f.rotation.x = tilt; parent.add(f);
  wrapHand(f, R, { t0: D(35), wrap: 1, b0: D(-95), b1: D(35), tt: D(168), ty: 0.052, y0: -0.006, thumbRot: [-1.15, 0, 0.25] });
  // wrist behind and below the grip, then the sleeve to the shoulder
  f.updateMatrix();
  const w = new V3(0.022, -0.07, 0.05).applyMatrix4(f.matrix);
  wrist(parent, w, new V3(0.45, -0.5, 0.75), 'R');
  sleeve(parent, w.clone().add(new V3(0.035, -0.04, 0.06)), new V3(0.21, -0.43, 0.6), 0.054, 0.08);
}
// left hand supporting a horizontal (z-axis) handguard from below; mirrored frame
function leftHand(parent, hp, R) {
  const f = frame(parent, hp, new V3(-1, 0, 0), new V3(0, 0, -1), new V3(0, 1, 0));
  wrapHand(f, R, { t0: D(72), wrap: 1, b0: D(-25), b1: D(72), tt: D(-85), ty: 0.004, y0: 0, thumbRot: [0.05, 0, -0.35] });
  const w = hp.clone().add(new V3(-0.075, -0.035, 0.06));
  wrist(parent, w, new V3(-0.7, -0.5, 0.5), 'L');
  sleeve(parent, w.clone().add(new V3(-0.045, -0.035, 0.035)), hp.clone().add(new V3(-0.34, -0.4, 0.42)), 0.054, 0.078);
}

export function makeRifle() {
  const mt = mats();
  const g = new THREE.Group(), gun = new THREE.Group(); g.add(gun);
  const blk = new Batch(), blk2 = new Batch(), dark = new Batch(), fde = new Batch(), stl = new Batch();
  // upper / lower receiver
  blk.add(RB(0.056, 0.058, 0.3, 0.008), 0, 0.034, -0.02);
  blk.add(RB(0.052, 0.05, 0.25, 0.008), 0, -0.018, 0.0);
  blk.add(RB(0.054, 0.062, 0.085, 0.006), 0, -0.066, -0.085); // magwell
  blk.add(RB(0.03, 0.02, 0.04, 0.005), 0, -0.048, -0.035); // flare
  // ejection port & dust cover (right side), forward assist
  dark.add(new THREE.BoxGeometry(0.004, 0.024, 0.075), 0.029, 0.03, -0.015);
  blk2.add(RB(0.006, 0.03, 0.08, 0.002), 0.03, 0.03, -0.015);
  blk2.add(CY(0.009, 0.009, 0.03, 12), 0.033, 0.042, 0.06, 0, 0, PI / 2 + 0.3);
  // trigger guard + trigger
  blk.add(RB(0.012, 0.007, 0.075, 0.003), 0, -0.064, 0.035);
  blk.add(RB(0.012, 0.025, 0.007, 0.003), 0, -0.052, 0.072);
  stl.add(RB(0.006, 0.026, 0.008, 0.002), 0, -0.05, 0.03, 0.35);
  // mag release + bolt catch
  blk2.add(CY(0.006, 0.006, 0.01, 10), 0.03, -0.03, -0.04, 0, 0, PI / 2);
  blk2.add(RB(0.006, 0.02, 0.012, 0.002), -0.03, -0.02, -0.06);
  // top rail on receiver
  rail(blk, 0.27, 0.067, 0.11);
  // handguard (octagonal, free-floated) with M-LOK slots
  zc(blk, 0.037, 0.037, 0.37, -0.355, 0.028, 0, 8);
  rail(blk, 0.36, 0.067, -0.17);
  for (let i = 0; i < 4; i++) {
    for (const s of [-1, 1]) dark.add(RB(0.004, 0.012, 0.034, 0.003), s * 0.0345, 0.022, -0.23 - i * 0.07);
    dark.add(RB(0.012, 0.004, 0.034, 0.003), 0, -0.007, -0.23 - i * 0.07);
  }
  // barrel, gas block, muzzle brake
  zc(stl, 0.011, 0.011, 0.13, -0.6, 0.028);
  zc(blk, 0.019, 0.019, 0.07, -0.68, 0.028, 0, 14);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) dark.add(new THREE.BoxGeometry(0.006, 0.01, 0.009), s * 0.017, 0.028, -0.66 - i * 0.016);
  // charging handle (animated as "bolt" below), buffer tube
  zc(blk, 0.0165, 0.0165, 0.17, 0.215, 0.028, 0, 14);
  // stock
  fde.add(RB(0.044, 0.085, 0.15, 0.012), 0, 0.005, 0.33);
  fde.add(RB(0.046, 0.025, 0.12, 0.01), 0, 0.045, 0.33);
  dark.add(RB(0.048, 0.1, 0.022, 0.01), 0, 0.002, 0.41);
  // pistol grip
  fde.add(RB(0.033, 0.12, 0.046, 0.012), 0, -0.095, 0.11, -0.3);
  fde.add(RB(0.036, 0.01, 0.05, 0.004), 0, -0.155, 0.128, -0.3);
  // holographic sight
  blk.add(RB(0.04, 0.014, 0.085, 0.004), 0, 0.08, -0.015);
  blk.add(RB(0.044, 0.026, 0.05, 0.006), 0, 0.095, 0.01); // battery housing
  for (const s of [-1, 1]) blk.add(RB(0.006, 0.05, 0.06, 0.003), s * 0.023, 0.115, -0.03);
  blk.add(RB(0.052, 0.008, 0.066, 0.004), 0, 0.142, -0.03);
  blk2.add(CY(0.007, 0.007, 0.014, 10), 0.028, 0.1, 0.012, 0, 0, PI / 2);
  // weapon light on the right side
  zc(blk, 0.014, 0.014, 0.08, -0.45, 0.03, 0.05, 14);
  zc(blk, 0.018, 0.015, 0.022, -0.5, 0.03, 0.05, 14);
  blk.add(RB(0.016, 0.012, 0.03, 0.004), 0.04, 0.03, -0.45);
  const blkM = blk.mesh(mt.metal, gun), blk2M = blk2.mesh(mt.metal2, gun), darkM = dark.mesh(mt.slot, gun), fdeM = fde.mesh(mt.fde, gun), stlM = stl.mesh(mt.steel, gun);
  put(new THREE.CircleGeometry(0.016, 16), mt.lens, gun, 0.05, 0.03, -0.512, 0, PI, 0);
  // sight glass and reticle
  put(new THREE.PlaneGeometry(0.04, 0.042), mt.glass, gun, 0, 0.117, -0.035);
  const ret = put(new THREE.RingGeometry(0.006, 0.0072, 24), mt.reticle, gun, 0, 0.118, -0.034);
  put(new THREE.CircleGeometry(0.0013, 8), mt.reticle, ret, 0, 0, 0.0005);
  // charging handle (moves when chambering)
  const bolt = new THREE.Mesh(RB(0.05, 0.012, 0.024, 0.004), mt.metal2); bolt.position.set(0, 0.06, 0.128); gun.add(bolt);
  // curved polymer magazine
  const mag = new THREE.Group(); mag.position.set(0, -0.06, -0.09); gun.add(mag);
  const mb = new Batch();
  for (let i = 0; i < 4; i++) { const a = 0.06 + i * 0.07; mb.add(RB(0.046, 0.05, 0.082 - i * 0.002, 0.008), 0, -0.035 - i * 0.042, -i * i * 0.0035 - i * 0.004, a); }
  for (let i = 0; i < 3; i++) mb.add(RB(0.048, 0.006, 0.07, 0.002), 0, -0.07 - i * 0.04, -0.012 - i * 0.008, 0.12 + i * 0.06);
  mb.add(RB(0.05, 0.016, 0.09, 0.006), 0, -0.196, -0.052, 0.3);
  mb.mesh(mt.poly, mag);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.028, -0.72); gun.add(muzzle);
  // ---- hands ----
  rightHand(gun, new V3(0, -0.098, 0.112), -0.3, 0.022);
  const lhG = new THREE.Group(); gun.add(lhG);
  leftHand(lhG, new V3(0, 0.028, -0.37), 0.037);
  return { root: g, gun, mag, muzzle, bolt, leftHand: lhG, adsY: -0.118, name: 'M-11 CARBINE' };
}

export function makeShotgun() {
  const mt = mats();
  const g = new THREE.Group(), gun = new THREE.Group(); g.add(gun);
  const blk = new Batch(), dark = new Batch(), stl = new Batch(), poly = new Batch();
  // receiver
  blk.add(RB(0.054, 0.075, 0.23, 0.01), 0, 0.005, 0.0);
  blk.add(RB(0.05, 0.02, 0.2, 0.006), 0, 0.048, -0.005);
  dark.add(new THREE.BoxGeometry(0.004, 0.028, 0.09), 0.0275, 0.012, -0.02); // ejection port
  stl.add(RB(0.004, 0.02, 0.06, 0.002), 0.029, 0.016, -0.02); // bolt face visible
  // barrel + magazine tube + clamp
  zc(blk, 0.0175, 0.0175, 0.62, -0.42, 0.03, 0, 18);
  zc(blk, 0.0165, 0.0165, 0.5, -0.36, -0.016, 0, 16);
  zc(blk, 0.019, 0.019, 0.025, -0.63, -0.016, 0, 16);
  blk.add(RB(0.03, 0.06, 0.02, 0.006), 0, 0.008, -0.6);
  stl.add(new THREE.SphereGeometry(0.0045, 10, 8), 0, 0.05, -0.72);
  // vent rib
  blk.add(RB(0.012, 0.006, 0.58, 0.002), 0, 0.05, -0.42);
  for (let i = 0; i < 14; i++) blk.add(new THREE.BoxGeometry(0.008, 0.006, 0.006), 0, 0.045, -0.14 - i * 0.04);
  // trigger guard + trigger + safety
  blk.add(RB(0.012, 0.007, 0.08, 0.003), 0, -0.058, 0.06);
  blk.add(RB(0.012, 0.025, 0.007, 0.003), 0, -0.046, 0.1);
  stl.add(RB(0.006, 0.026, 0.008, 0.002), 0, -0.042, 0.055, 0.35);
  // stock (synthetic) with pistol-grip wrist
  poly.add(RB(0.042, 0.07, 0.11, 0.014), 0, -0.03, 0.16, -0.25);
  poly.add(RB(0.045, 0.1, 0.2, 0.016), 0, -0.035, 0.3, -0.06);
  dark.add(RB(0.048, 0.112, 0.024, 0.012), 0, -0.04, 0.41, -0.06);
  // side saddle with shells (left side)
  poly.add(RB(0.008, 0.04, 0.09, 0.003), -0.03, 0.005, -0.02);
  const shells = new Batch(), brass = new Batch();
  for (let i = 0; i < 4; i++) { shells.add(CY(0.009, 0.009, 0.05, 12), -0.042, 0.005 + 0.012, -0.055 + i * 0.022, 0, 0, 0); brass.add(CY(0.0096, 0.0096, 0.012, 12), -0.042, -0.025 + 0.012, -0.055 + i * 0.022); }
  blk.mesh(mt.metal, gun); dark.mesh(mt.slot, gun); stl.mesh(mt.steel, gun); poly.mesh(mt.poly, gun);
  shells.mesh(mt.shell, gun); brass.mesh(mt.brass, gun);
  // pump (animated)
  const pump = new THREE.Group(); pump.position.set(0, -0.028, -0.36); gun.add(pump);
  const pb = new Batch();
  pb.add(RB(0.052, 0.05, 0.18, 0.016), 0, 0, 0);
  pb.mesh(mt.poly, pump);
  const gb = new Batch();
  for (let i = 0; i < 7; i++) gb.add(RB(0.054, 0.052, 0.006, 0.004), 0, 0, -0.06 + i * 0.02);
  gb.mesh(mt.slot, pump);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.03, -0.74); gun.add(muzzle);
  rightHand(gun, new V3(0, -0.036, 0.16), -0.25 + 0.55, 0.025);
  leftHand(pump, new V3(0, 0, 0), 0.03);
  return { root: g, gun, pump, muzzle, adsY: -0.056, name: 'BREACHER 12G' };
}

// two gloved hands, gun holstered, fists balled in somebody's collar: what you see while hauling a body
export function makeDragHands() {
  const mt = mats(), g = new THREE.Group();
  const fab = new THREE.MeshStandardMaterial({ color: 0xd9dcd6, roughness: 0.95 });
  const blood = new THREE.MeshStandardMaterial({ color: 0x5a0404, roughness: 0.3 });
  for (const sd of [-1, 1]) {
    const h = new THREE.Group(); h.position.set(sd * 0.09, -0.2, -0.36); h.rotation.set(-0.5, sd * 0.25, sd * 0.35); g.add(h);
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), mt.glove); fist.scale.set(1.15, 0.85, 1.25); h.add(fist);
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0125, 0.03, 4, 8), mt.glove); f.position.set(-0.03 + i * 0.02, -0.02, -0.035); f.rotation.x = 1.3; h.add(f); }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.03, 4, 8), mt.glove); thumb.position.set(-sd * 0.045, 0.01, -0.02); thumb.rotation.set(0.5, 0, sd * 1.1); h.add(thumb);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.07, 14), mt.gloveDark || mt.glove); cuff.position.set(0, 0.0, 0.07); cuff.rotation.x = Math.PI / 2; h.add(cuff);
    const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.42, 14), fab); sl.position.set(sd * 0.04, -0.04, 0.3); sl.rotation.set(Math.PI / 2 - 0.25, 0, -sd * 0.18); h.add(sl);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), blood); b.position.set(sd * 0.01, 0.03, 0.01); b.scale.set(1.3, 0.4, 1); h.add(b);
  }
  // the collar bunched in between the fists
  const col = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.025, 8, 18, Math.PI), fab); col.position.set(0, -0.23, -0.43); col.rotation.set(-1.1, 0, Math.PI); g.add(col);
  g.visible = false;
  return g;
}

// in the dream your gloves are Joe's: black
export function gloveTint(hex) { const m = mats(); for (const k of ['glove', 'gloveDark', 'gauntlet', 'sleeve']) if (m[k]) { m[k].userData.c0 = m[k].userData.c0 || m[k].color.getHex(); m[k].color.setHex(hex == null ? m[k].userData.c0 : (k === 'sleeve' ? 0x1a1c22 : hex)); } }

// the M134: six barrels on a motor, a belt into a big ammo can. Case built it out of a crate.
export function makeGatling() {
  const mt = mats();
  const g = new THREE.Group(), gun = new THREE.Group(); g.add(gun);
  const box = (w, h, d, m, x, y, z, par = gun) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); par.add(o); return o; };
  box(0.12, 0.12, 0.22, mt.metal, 0, 0, 0.02);                 // motor housing
  box(0.04, 0.09, 0.05, mt.poly, 0, -0.1, 0.07);               // grip
  box(0.14, 0.11, 0.13, mt.fde, 0.1, -0.07, 0.04);             // ammo can
  box(0.02, 0.02, 0.12, mt.steel, 0.05, -0.01, -0.02);         // belt chute
  const barrels = new THREE.Group(); barrels.position.set(0, 0, -0.09); gun.add(barrels);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * PI * 2, b = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.46, 8).rotateX(PI / 2), mt.steel);
    b.position.set(Math.cos(a) * 0.028, Math.sin(a) * 0.028, -0.23); barrels.add(b);
  }
  for (const z of [-0.06, -0.3, -0.44]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 12).rotateX(PI / 2), mt.metal2); c.position.z = z; barrels.add(c); }
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0, -0.56); gun.add(muzzle);
  rightHand(gun, new V3(0, -0.13, 0.08), -0.2, 0.024);
  const lh = new THREE.Group(); gun.add(lh); leftHand(lh, new V3(-0.075, 0.03, -0.06), 0.036);
  g.position.y = -0.02;
  return { root: g, gun, barrels, muzzle, adsY: -0.13, name: 'M134 · "THE GUN"' };
}
