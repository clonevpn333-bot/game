// Mission 2 worlds: the Cradle (a slow, homely ring ship), LOCKSMITH (the black glass planet),
// the cavern where the Mother lives, Case's basement, and the quarantine facility back on Earth.
import { THREE, G, rand, clamp } from './core.js';
import * as M from './models.js';
import * as TX from './textures.js';
import { Level } from './level.js';
import { blockHead } from './blockhead.js';
import { P } from './clutter.js';
import { makeMother } from './m2mother.js';
import { A } from './audio.js';
import { shipRot } from './shiprot.js';
import * as F from './furniture.js';
export { makeMother };
import { grime, photoOn, photoImg, photoTex } from './phototex.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
function ctex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h, c); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.canvas = c; return t; }
function rep(t, x, y) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; }
function box(set, w, h, d, mat, x, y, z, ry = 0, shadow = true) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = shadow; o.receiveShadow = true; set.add(o); return o; }
function track(fn) { G.updaters.push(fn); return () => { const i = G.updaters.indexOf(fn); if (i >= 0) G.updaters.splice(i, 1); }; }

// ---------------------------------------------------------------------
// A shell for any 'void' level: floors, ceilings and walls straight from the grid,
// merged into one mesh per material so a Chromebook only pays a few draw calls.
// zone(cx, cz) picks the material set for a cell: { floor, wall, ceil } indexes into mats.
// ---------------------------------------------------------------------
export function shell(L, mats, zone = () => ({ floor: 0, wall: 1, ceil: 2 }), { ceil = true, walls = true, lift = 0 } = {}) {
  const S = L.S, H = L.H, buckets = new Map();
  const put = (mi, g) => { if (!buckets.has(mi)) buckets.set(mi, []); buckets.get(mi).push(g); };
  const open = (cx, cz) => { const t = L.type(cx, cz); return t === '.' || t === 'd'; };
  for (let cz = 0; cz < L.D; cz++) for (let cx = 0; cx < L.W; cx++) {
    if (!open(cx, cz)) continue;
    const z = zone(cx, cz), x0 = cx * S, z0 = cz * S;
    if (z.floor != null) { const f = new THREE.PlaneGeometry(S, S); f.rotateX(-PI / 2); f.translate(x0 + S / 2, lift, z0 + S / 2); put(z.floor, f); }
    if (ceil && z.ceil != null) { const c = new THREE.PlaneGeometry(S, S); c.rotateX(PI / 2); c.translate(x0 + S / 2, H, z0 + S / 2); put(z.ceil, c); }
    for (const [dx, dz, ry, ox, oz] of [[0, -1, 0, S / 2, 0], [0, 1, PI, S / 2, S], [-1, 0, PI / 2, 0, S / 2], [1, 0, -PI / 2, S, S / 2]]) {
      if (!walls || open(cx + dx, cz + dz)) continue;
      const w = new THREE.PlaneGeometry(S, H); w.rotateY(ry); w.translate(x0 + ox, H / 2, z0 + oz); put(z.wall, w);
    }
  }
  const root = new THREE.Group();
  for (const [mi, gs] of buckets) { const m = new THREE.Mesh(mergeGeometries(gs), mats[mi]); m.receiveShadow = true; root.add(m); gs.forEach((g) => g.dispose()); }
  L.root.add(root);
  return root;
}

// a strip of a circle, seen from inside: the ring's floor and ceiling where they curve up out of sight
function arcStrip(cx, cy, r, th0, th1, z0, z1, n, mat, flip = false) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const th = th0 + (th1 - th0) * (i / n), x = cx + Math.cos(th) * r, y = cy + Math.sin(th) * r;
    pos.push(x, y, z0, x, y, z1); uv.push(i / n * Math.abs(th1 - th0) * r / 4, 0, i / n * Math.abs(th1 - th0) * r / 4, 1);
    if (i < n) { const a = i * 2; if (flip) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

// ---------------------------------------------------------------------
// screens: Earth on the walls, the big TV in the Den
// ---------------------------------------------------------------------
function earthScreenTex(seed = 0) {
  const sun = photoImg('sunset');   // Nanny's sunset: the same one, on every wall, every day
  if (sun) return ctex(512, 256, (x, w, h) => {
    const sh = w * sun.height / sun.width; x.drawImage(sun, 0, (h - sh) * 0.5, w, sh);
    x.fillStyle = 'rgba(0,0,0,0.08)'; for (let y = 0; y < h; y += 3) x.fillRect(0, y, w, 1);
  });
  return ctex(512, 256, (x, w, h) => {
    const sky = x.createLinearGradient(0, 0, 0, h * 0.62); sky.addColorStop(0, '#5f8fd0'); sky.addColorStop(0.7, '#f2b67a'); sky.addColorStop(1, '#ffd9a0'); x.fillStyle = sky; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,240,200,0.95)'; x.beginPath(); x.arc(w * 0.62 + seed * 40, h * 0.58, 26, 0, 7); x.fill();
    for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.ellipse((i * 97 + seed * 53) % w, 30 + (i * 37) % 60, 60, 12, 0, 0, 7); x.fill(); }
    const hill = (y0, col, amp, f) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 8) x.lineTo(i, y0 + Math.sin(i * f + seed) * amp + Math.sin(i * f * 2.7) * amp * 0.4); x.lineTo(w, h); x.fill(); };
    hill(h * 0.62, '#6a8a4a', 10, 0.012); hill(h * 0.72, '#4f7a38', 14, 0.02); hill(h * 0.84, '#3b6a2c', 8, 0.03);
    x.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 0; y < h; y += 3) x.fillRect(0, y, w, 1);
  });
}
// a TV you can draw on every frame: tv.draw = (ctx, w, h, t) => {}
export function makeTV(set, w, h, pos, ry = 0, { bezel = 0x101012, light = 0x9ab0ff, res = [256, 144], power = 3 } = {}) {
  const c = document.createElement('canvas'); c.width = res[0]; c.height = res[1];
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = ry; set.add(g);
  box(g, w + 0.12, h + 0.12, 0.08, std(bezel, { roughness: 0.4 }), 0, 0, -0.04, 0, false);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.z = 0.002; g.add(scr);
  const L = new THREE.PointLight(light, power, Math.max(6, w * 3), 1.6); L.position.set(0, 0, 0.8); g.add(L);
  const tv = { g, scr, tex, c, x: c.getContext('2d'), light: L, t: 0, draw: null, every: 1 / 15, acc: 0 };
  track((dt) => { tv.t += dt; tv.acc += dt; if (tv.acc < tv.every) return; tv.acc = 0; if (tv.draw) { tv.draw(tv.x, c.width, c.height, tv.t); tex.needsUpdate = true; } });
  return tv;
}
export function staticFrame(x, w, h) { const im = x.createImageData(w, h); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 200; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); }

// ---------------------------------------------------------------------
// THE CRADLE. A long-haul prototype built to keep people sane, not to be fast.
// One flat stretch of the ring you can walk; through the glass at both ends the floor keeps going,
// curving up and over your head. Rooms off both sides. Earth plays on the walls.
//   north: Den · Galley · Cryo · Med        south: Bridge · Drill bay · Bunks · Stores/freezer
// ---------------------------------------------------------------------
const CR_ROWS = [
  '#www#www#########',
  '#...#...#...#...#',
  '#...#...#...#...#',
  '##.###.###.###.##',
  '#...............#',
  '##.###.###.###.##',
  '#...#...#...#...#',
  '#...#...#...#...#',
  '#www#############',
];
export const CR = {
  den: V(10, 0, 8), galley: V(26, 0, 8), cryo: V(42, 0, 8), med: V(58, 0, 8),
  bridge: V(10, 0, 28), drill: V(26, 0, 28), bunks: V(42, 0, 28), stores: V(58, 0, 28),
  ring: (x) => V(x, 0, 18), tv: V(10, 1.75, 4.1), freezer: V(62.4, 0, 28),
};
export function cradleWorld({ rot = 0 } = {}) {
  rot = G.forceRot ?? rot;   // test hook
  G.cradleNow = true;
  const ref = { screens: [], lamps: [], rot }; const RM = [];
  G.scene.background = new THREE.Color(0x05060a); G.scene.fog = new THREE.Fog(0x0e0b08, 16, 70);
  const L = new Level({ rows: CR_ROWS, style: 'ship', S: 4, H: 7.5 }); G.level = L; G.world.add(L.root);   // tall: a long-haul ship built to feel roomy
  // the same modelled panels, rails and strip lights as the Odyssey, but warm: cream enamel, brass, amber light
  { const wm = L.mats.wallMat.clone(); wm.color.setHex(0xf4e4c8); wm.metalness = 0.25; wm.envMapIntensity = 0.35;
    const cm = L.mats.ceilMat.clone(); cm.color.setHex(0xf2e8d6); cm.metalness = 0.2;
    const fm = L.mats.floorMat.clone(); fm.color.setHex(0xc8b49a); fm.metalness = 0.45;
    grime(wm, 'cr_wall', { scale: 1 / 2.2, amt: 0.8 });   // yellowed enamel, rust drips, chipped paint
    if (photoOn(cm, 'cr_ceiling', 2, 2, { normal: 1.4 })) cm.metalness = 0;   // quilted vinyl
    if (photoOn(fm, 'cr_floor', 1.5, 1.5, { normal: 1 })) { fm.metalness = 0; fm.roughness = 0.62; }   // wood-look vinyl planks
    RM.push(wm, cm, fm);
    L.root.traverse((o) => { if (!o.material) return; if (o.material === L.mats.wallMat) o.material = wm; else if (o.material === L.mats.ceilMat) o.material = cm; else if (o.material === L.mats.floorMat) o.material = fm; });
    L.stripMat.emissive.setHex(0xffc27a); L.stripMat.emissiveIntensity = 1.6; if (L.guideMat) L.guideMat.emissive.setHex(0xffa040); }
  const set = new THREE.Group(); G.world.add(set); ref.set = set;
  // soft, homely materials: warm panels, carpet in the rooms, a wood-look floor in the ring
  const panel = ctex(256, 256, (x, w, h) => { x.fillStyle = '#d9d2c4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b9b0a0'; x.lineWidth = 3; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#c8bfae'; x.fillRect(0, h * 0.78, w, h * 0.22); x.fillStyle = '#e8b878'; x.fillRect(0, h * 0.76, w, 4); });
  const carpet = ctex(128, 128, (x, w, h) => { x.fillStyle = '#5a4a42'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${rand(60, 120) | 0},${rand(50, 90) | 0},${rand(40, 80) | 0},0.35)`; x.fillRect(rand(0, w), rand(0, h), 2, 2); } });
  const wood = ctex(256, 64, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = `rgb(${150 + (i * 13) % 30},${110 + (i * 7) % 20},${78 + (i * 5) % 14})`; x.fillRect(0, i * 8, w, 8); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect((i * 67) % w, i * 8, 2, 8); } });
  const ceilT = ctex(128, 128, (x, w, h) => { x.fillStyle = '#efe9dc'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff6e0'; x.fillRect(w * 0.3, h * 0.3, w * 0.4, h * 0.4); });
  const tile = ctex(128, 128, (x, w, h) => { x.fillStyle = '#e8ecee'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c4ccd0'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, h); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.stroke(); } });
  const mats = [
    std(0xffffff, { map: rep(wood, 2, 1) }),                       // 0 ring floor
    std(0xffffff, { map: rep(panel, 1, 1), side: THREE.DoubleSide }), // 1 walls
    std(0xffffff, { map: rep(ceilT, 1, 1), emissive: 0x2a2418 }),  // 2 ceiling
    std(0xffffff, { map: rep(carpet, 2, 2) }),                     // 3 carpet
    std(0xffffff, { map: rep(tile, 2, 2), roughness: 0.4 }),       // 4 clinical tile
    std(0xb8c0c8, { roughness: 0.5, metalness: 0.3 }),             // 5 bridge deck
  ];
  photoOn(mats[0], 'cr_floor', 2, 1); photoOn(mats[2], 'cr_ceiling', 2, 2, { normal: 1.4 }); photoOn(mats[3], 'cr_carpet', 2, 2, { normal: 1.2 }); photoOn(mats[4], 'med_tile', 2, 2, { normal: 1.2 });
  ref.mats = mats; RM.push(...mats);
  // floors laid over the deck plates: carpet where people live, tile where it's clinical, bare deck in the ring, bridge and stores
  shell(L, mats, (cx, cz) => {
    if (cz === 4 || cz === 3 || cz === 5) return { floor: null };
    if (cz < 3 && (cx > 8 && cx < 16)) return { floor: 4 };   // cryo + med
    if (cz > 5 && cx < 4) return { floor: null };              // bridge
    if (cz > 5 && cx > 12) return { floor: null };             // stores
    return { floor: 3 };
  }, { ceil: false, walls: false, lift: 0.004 });
  // ---- the ring keeps going: past the glass at each end the floor curves up and over
  const R = 34, z0 = 16, z1 = 20, H = L.H;
  const ringFloor = std(0xffffff, { map: rep(wood.clone(), 1, 1), side: THREE.DoubleSide }); ringFloor.map.repeat.set(1, 1); photoOn(ringFloor, 'cr_floor', 1, 1);
  for (const [xe, th0, th1] of [[4, PI * 1.5, PI * 0.95], [64, PI * 1.5, PI * 2.05]]) {
    set.add(arcStrip(xe, R, R, th0, th1, z0, z1, 40, ringFloor, xe > 30));
    set.add(arcStrip(xe, R, R - H, th0, th1, z0, z1, 40, ref.arcCeil || (ref.arcCeil = Object.assign(mats[2].clone(), { side: THREE.DoubleSide })), xe < 30));
    for (const zz of [z0, z1]) {
      const rg = new THREE.RingGeometry(R - H, R, 40, 1, Math.min(th0, th1), Math.abs(th1 - th0)); const m = new THREE.Mesh(rg, mats[1]); m.position.set(xe, R, zz); set.add(m);
      // a strip of Earth-screen along the curve
      const er = new THREE.RingGeometry(R - H * 0.75, R - H * 0.3, 40, 1, Math.min(th0, th1), Math.abs(th1 - th0)); const em = new THREE.Mesh(er, new THREE.MeshBasicMaterial({ map: earthScreenTex(xe * 0.1 + zz), side: THREE.DoubleSide })); em.position.set(xe, R, zz + (zz === z0 ? 0.02 : -0.02)); set.add(em);
    }
    // the glass bulkhead you can't pass (the ring beyond is shut for the trip: "SECTION SEALED · SAVE POWER")
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(4, H), new THREE.MeshStandardMaterial({ color: 0x9fc8e0, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false })); gl.position.set(xe, H / 2, 18); gl.rotation.y = PI / 2; set.add(gl);
    const fr = std(0x8a8478, { roughness: 0.5, metalness: 0.4 });
    box(set, 0.2, H, 0.2, fr, xe, H / 2, 16.1); box(set, 0.2, H, 0.2, fr, xe, H / 2, 19.9); box(set, 0.2, 0.2, 4, fr, xe, H - 0.1, 18);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.3), new THREE.MeshBasicMaterial({ map: TX.signTex('SECTION SEALED', '#e8b878'), transparent: true })); sg.position.set(xe + (xe < 30 ? 0.05 : -0.05), 2.5, 18); sg.rotation.y = xe < 30 ? PI / 2 : -PI / 2; set.add(sg);
    // lights along the curve, so you can see it go up
    for (let i = 1; i < 9; i++) { const th = th0 + (th1 - th0) * (i / 9), lx = xe + Math.cos(th) * (R - H + 0.05), ly = R + Math.sin(th) * (R - H + 0.05); const lm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 1.6), new THREE.MeshBasicMaterial({ color: 0xffe8c0 })); lm.position.set(lx, ly, 18); lm.rotation.z = th + PI / 2; set.add(lm); }
  }
  // ---- Earth on the walls of the ring: long curved screens
  for (let i = 0; i < 7; i++) {
    const x = 8 + i * 8.5; if (x > 60) break;
    for (const [zz, ry] of [[16.03, 0], [19.97, PI]]) {
      const cell = L.type(L.cellX(x), zz < 18 ? 3 : 5); if (cell === '.') continue;
      const t = earthScreenTex(i + (zz > 18 ? 3 : 0));
      const s = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.4), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); s.position.set(x + (i % 2 ? 0 : 0.2), 1.75, zz); s.rotation.y = ry; set.add(s); ref.screens.push(s);
    }
  }
  // ---- ring lights: a soft warm strip, a few real lights
  // ---- lamps hang low on long cables: warm pools on the floor, and the tall walls and ceiling fall away into the dark
  const cableM = std(0x1a1816, { roughness: 0.6 }), shadeM = std(0x2a2620, { roughness: 0.5, metalness: 0.5, side: THREE.DoubleSide });
  const pendant = (x, z, col, I, y = 3.3) => {
    const g = new THREE.Group(); g.position.set(x, y, z); set.add(g);
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, L.H - y, 4), cableM); cab.position.y = (L.H - y) / 2; g.add(cab);
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.34, 16, 1, true), shadeM); sh.position.y = 0.12; g.add(sh);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: col })); bulb.position.y = -0.02; g.add(bulb);
    const p = new THREE.PointLight(col, I, 16, 2); p.position.y = -0.12; g.add(p); ref.lamps.push(p);
    return g;
  };
  for (let x = 8; x <= 60; x += 13) pendant(x, 18, 0xffd9a8, 26, 3.5);
  for (const c of [CR.den, CR.galley, CR.cryo, CR.med, CR.bridge, CR.drill, CR.bunks, CR.stores]) {
    const cold = c === CR.cryo || c === CR.med || c === CR.stores;
    pendant(c.x, c.z, cold ? 0xd8ecff : 0xffcf94, cold ? 24 : 30, 3.2);
  }
  // two lamps on their way out: they buzz, stutter, drop out and catch again. The factor is applied on top of
  // whatever the story has set (red alert, dimming), so it never fights it
  const dying = [ref.lamps[2], ref.lamps[ref.lamps.length - 1]].map((l) => (l.userData.dying = true, { l, bulb: l.parent.children[2], k: 1, t: 0, next: rand(2, 6), burst: 0 }));
  track((dt) => {
    for (const f of dying) {
      f.t += dt;
      if (f.t > f.next) { f.t = 0; f.burst = Math.random() < 0.5 ? rand(0.15, 0.7) : 0; f.next = f.burst ? f.burst : rand(3, 9); }
      const k = f.burst && f.t < f.burst ? (Math.random() < 0.45 ? 0.05 : 0.7 + Math.random() * 0.3) : 0.94 + Math.sin(f.t * 120) * 0.03;
      f.l.intensity = (f.l.intensity / f.k) * k; f.k = k;
      if (f.bulb && f.bulb.material) f.bulb.visible = k > 0.2;
    }
  });
  set.add(new THREE.HemisphereLight(0xffe8cc, 0x1a140e, 0.16));
  G.scene.environmentIntensity = 0.14;
  // ---- the DEN: two couches, a rug, a TV the size of a wall
  const fab = F.fabricMat(0x8a6450, rot), fab2 = F.fabricMat(0x56687a, rot);
  const couch = (x, z, ry, m) => { const g = F.couch(m, { rot, pillow: F.fabricMat(0xc89a48, rot) }); g.position.set(x, 0, z); g.rotation.y = ry + PI; set.add(g); L.colliderFor(g, 2.8, 1.1, 0.9); return g; };
  couch(10, 10.4, 0, fab); couch(5.4, 8, -PI / 2, fab2); couch(14.6, 8, PI / 2, fab2);
  // real seat spots: 3 per couch, facing the way the couch faces (back 0-2, left 3-5, right 6-8)
  ref.seats = [];
  for (const [cx, cz, ry] of [[10, 10.4, 0], [5.4, 8, -PI / 2], [14.6, 8, PI / 2]]) {
    const th = ry + PI, cs = Math.cos(th), sn = Math.sin(th);
    for (const lx of [-0.7, 0, 0.7]) { const v = V(cx + lx * cs + 0.08 * sn, 0, cz - lx * sn + 0.08 * cs); v.ry = th; ref.seats.push(v); }
  }
  { const rug = new THREE.Mesh(new THREE.CircleGeometry(2, 32), std(0x8a3a2a, { roughness: 1 })); rug.rotation.x = -PI / 2; rug.position.set(10, 0.01, 8.2); set.add(rug); }
  { const t = F.table(1.2, 0.6, 0.42); t.position.set(10, 0, 8.2); set.add(t); } L.addCollider(9.4, 10.6, 7.9, 8.5, 0.4);
  ref.tv = makeTV(set, 6.2, 2.6, CR.tv, 0, { res: [320, 136], power: 5, light: 0xbfd0ff });
  ref.tv.draw = (x, w, h, t) => { x.drawImage(earthScreenTex.cache || (earthScreenTex.cache = earthScreenTex(7).userData.canvas), 0, 0, w, h); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, h - 22, w, 22); x.fillStyle = '#fff'; x.font = 'bold 12px monospace'; x.fillText('NANNY · EARTH, LIVE(ISH) · ' + (100 + (t | 0) % 60) + ' DAYS OF SUNSETS', 8, h - 8); };
  // ---- the GALLEY: counters, a stove, a table for nine
  const steel = std(0xc8ccd0, { roughness: 0.35, metalness: 0.6 }), wd = std(0x8a6444);
  box(set, 7.4, 0.95, 0.8, steel, 26, 0.48, 4.5); L.addCollider(22.3, 29.7, 4, 5, 1);
  box(set, 1.2, 0.08, 0.7, std(0x1a1a1a), 24, 0.98, 4.5);
  ref.pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.25, 16), steel); ref.pot.position.set(24, 1.13, 4.5); set.add(ref.pot);
  { const t = F.table(3.4, 1.2, 0.78, { legs: 'steel' }); t.position.set(26, 0, 8.6); set.add(t); } L.addCollider(24.3, 27.7, 8, 9.2, 0.8);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const c = F.chair([0xd86a3a, 0x3a8ad8, 0xe8c040, 0x48a868][(i + (s > 0 ? 2 : 0)) % 4]); c.position.set(24.6 + i * 0.95, 0, 8.6 + s * 0.85); c.rotation.y = s > 0 ? PI : 0; c.rotation.y += (rot > 0.5 ? rand(-0.5, 0.5) : rand(-0.08, 0.08)); set.add(c); const v = c.position.clone(); v.ry = c.rotation.y; v.side = s; (ref.chairs || (ref.chairs = [])).push(v); }
  ref.stove = V(24, 0, 5.6);
  // ---- CRYO: six pods along the wall. They hope to never use them.
  ref.pods = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(); g.position.set(38.8 + i * 1.3, 0, 4.6); set.add(g);
    box(g, 0.95, 2.1, 0.8, std(0xe8ecef, { roughness: 0.4, metalness: 0.3 }), 0, 1.05, -0.2);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.5, 0.04), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.35, roughness: 0.1, emissive: 0x1a3a5a })); gl.position.set(0, 1.15, 0.22); g.add(gl);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: 0x40ff80 })); led.position.set(0, 2.0, 0.22); g.add(led);
    ref.pods.push({ g, gl, led });
  }
  L.addCollider(38, 46, 3.9, 5.1, 2.2);
  // ---- MED: a bed, a cabinet
  box(set, 2, 0.6, 0.9, std(0xf0f0f0), 58, 0.3, 4.6); L.addCollider(57, 59, 4.1, 5.1, 0.7);
  box(set, 0.5, 1.8, 0.8, std(0xdfe6ea), 63.6, 0.9, 8); L.addCollider(63.2, 64, 7.5, 8.5, 1.9);
  // ---- BRIDGE: a wide window on the dark, two seats, consoles
  // ---- OUTSIDE: real space past the full-height windows (bridge, den, galley). The stars wheel past as the ring spins.
  { const out = new THREE.Group(); G.world.add(out); ref.outside = out;
    const stars = TX.starField(G.quality === 'low' ? 1600 : 3200, 700); out.add(stars);
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glowTex('rgba(255,250,235,1)', 'rgba(255,210,150,0)'), fog: false, depthWrite: false, transparent: true }));
    sun.scale.setScalar(90); sun.position.set(-420, 160, 380); out.add(sun);
    // Earth: big on day one, a dot later, gone by the time they're out past Neptune
    const ec = document.createElement('canvas'); ec.width = 256; ec.height = 128; const ex = ec.getContext('2d');
    ex.fillStyle = '#1d4f8a'; ex.fillRect(0, 0, 256, 128);
    for (let k = 0; k < 26; k++) { ex.fillStyle = k % 3 ? '#3f7a3a' : '#8a7a4a'; ex.beginPath(); ex.ellipse(rand(0, 256), rand(20, 108), rand(8, 30), rand(6, 18), rand(0, 3), 0, 7); ex.fill(); }
    ex.fillStyle = 'rgba(255,255,255,0.7)'; for (let k = 0; k < 40; k++) { ex.beginPath(); ex.ellipse(rand(0, 256), rand(0, 128), rand(6, 26), rand(2, 5), 0, 0, 7); ex.fill(); }
    ex.fillStyle = '#f4f6f8'; ex.fillRect(0, 0, 256, 7); ex.fillRect(0, 121, 256, 7);
    const et = new THREE.CanvasTexture(ec); et.colorSpace = THREE.SRGBColorSpace;
    const earthR = rot < 0.2 ? 26 : rot < 0.5 ? 6 : 0;
    if (earthR) { const earth = new THREE.Mesh(new THREE.SphereGeometry(earthR, 32, 20), new THREE.MeshBasicMaterial({ map: et, fog: false }));   // unlit: a light out here would brighten the whole ship
      earth.position.set(150, -40, 420); out.add(earth);
      track((dt) => { earth.rotation.y += dt * 0.01; }); }
    // the ring turns about its axis (along z, through the hub above the deck), so the whole sky wheels past the glass
    out.position.set(34, 34, 18); out.children.forEach((c) => { c.position.x -= 34; c.position.y -= 34; c.position.z -= 18; });
    track((dt) => { out.rotation.z += dt * 0.012; });
  }

  const con = M.makeConsole(['CRADLE · LONG HAUL', 'RING  0.92 g  NOMINAL', 'DAY 001 / 418', 'EARTH  2.1M KM', 'LOCKSMITH  ▮▯▯▯▯▯▯▯'], '#e8b878', 'HELM'); con.position.set(10, 0, 30.6); con.rotation.y = PI; set.add(con); L.addCollider(8.8, 11.2, 30.2, 31.2, 1.2); ref.helm = con;
  ref.seat = M.makeSeat(); ref.seat.position.set(10, 0, 29.4); ref.seat.rotation.y = PI; set.add(ref.seat);
  // ---- DRILL BAY: the core drill on its sled, rock samples, a whiteboard
  { const dr = new THREE.Group(); dr.position.set(26, 0, 30.2); set.add(dr); ref.drillRig = dr;
    const ylw = std(0xe8b020, { roughness: 0.5, metalness: 0.3 }), dk = std(0x2a2a2e, { metalness: 0.6, roughness: 0.4 });
    box(dr, 2.6, 0.3, 1.4, dk, 0, 0.15, 0); box(dr, 0.5, 2.8, 0.5, ylw, -0.6, 1.6, 0); box(dr, 1.6, 0.5, 0.6, ylw, 0, 2.8, 0);
    const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 12), std(0xc0c0c0, { metalness: 0.8, roughness: 0.3 })); bit.position.set(0.4, 1.4, 0); dr.add(bit); ref.drillBit = bit;
    L.addCollider(24.6, 27.4, 29.3, 31.1, 3);
    const wb = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ map: ctex(256, 128, (x, w, h) => { x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, w, h); x.fillStyle = '#c01818'; x.font = 'bold 20px sans-serif'; x.fillText('DIG PLAN', 10, 26); x.fillStyle = '#1838a8'; x.font = '15px sans-serif'; x.fillText('LOCKSMITH crust: ??? glass', 10, 52); x.fillText('target depth: 40 m', 10, 72); x.fillText('"such a digger bro" -me', 10, 96); x.strokeStyle = '#1838a8'; x.beginPath(); x.moveTo(190, 30); x.lineTo(200, 110); x.stroke(); }) })); wb.position.set(31.95, 1.6, 27); wb.rotation.y = -PI / 2; set.add(wb); }
  // ---- BUNKS
  for (let i = 0; i < 3; i++) { const b = M.makeBunk(); b.position.set(38.5 + i * 3, 0, 31.2); b.rotation.y = PI; set.add(b); L.addCollider(37.5 + i * 3, 39.5 + i * 3, 30.4, 32, 1.6); }
  // ---- STORES: shelves, and the walk-in freezer door
  for (let i = 0; i < 3; i++) { box(set, 0.6, 2.2, 3, std(0x9aa0a6, { metalness: 0.5, roughness: 0.5 }), 53.6 + i * 2.6, 1.1, 30.2); L.addCollider(53.2 + i * 2.6, 54 + i * 2.6, 28.6, 31.8, 2.3); }
  { const fm2 = std(0xdfe8ef, { metalness: 0.6, roughness: 0.25 }); if (photoOn(fm2, 'frost', 1, 1.5, { normal: 1.5 })) { fm2.metalness = 0.3; fm2.roughness = 0.5; }   // frost thick on the steel
    ref.freezer = box(set, 0.2, 2.4, 1.6, fm2, 63.9, 1.2, 26.4, 0); }
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshBasicMaterial({ map: TX.signTex('FREEZER  -18°C', '#9fd8ff'), transparent: true })); fl.position.set(63.78, 2.2, 26.4); fl.rotation.y = -PI / 2; set.add(fl);
  // signs over the doorways
  const sign = (t, x, z, ry) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.28), new THREE.MeshBasicMaterial({ map: TX.signTex(t, '#e8b878'), transparent: true })); s.position.set(x, 3.08, z); s.rotation.y = ry; set.add(s); };
  sign('THE DEN', 10, 16.02, 0); sign('GALLEY', 26, 16.02, 0); sign('CRYO', 42, 16.02, 0); sign('MED', 58, 16.02, 0);
  sign('BRIDGE', 10, 19.98, PI); sign('DRILL BAY', 26, 19.98, PI); sign('BUNKS', 42, 19.98, PI); sign('STORES', 58, 19.98, PI);
  dressCradle(ref, L, set);
  shipRot(L, set, rot, ref, RM, track);
  ref.shelves = storeShelves(set, rot <= 0.3 ? 1 : rot < 0.6 ? 0.16 : 0.05);
  livedIn(L, set, rot, ref);
  return ref;
}

// THE STORES. Steel shelving on the back and west walls, stacked with ration packs. fill: how many are still there.
// Returns the packs (an InstancedMesh) so a scene can rip them off the shelves one by one.
export function storeShelves(set, fill = 1) {
  const steel = new THREE.MeshStandardMaterial({ color: 0x8a8c90, metalness: 0.6, roughness: 0.5 }), fr = [];
  const levels = [0.3, 0.9, 1.5, 2.1, 2.7], spots = [];
  const run = (x0, x1, z, alongX) => {
    const len = Math.abs(x1 - x0), mid = (x0 + x1) / 2;
    for (const y of levels) { const g = new THREE.BoxGeometry(alongX ? len : 0.55, 0.04, alongX ? 0.55 : len); g.translate(alongX ? mid : z, y - 0.02, alongX ? z : mid); fr.push(g); }
    for (let t = 0; t <= len + 0.01; t += len / 4) { const g = new THREE.BoxGeometry(0.05, 3.0, 0.05); g.translate(alongX ? Math.min(x0, x1) + t : z, 1.5, alongX ? z : Math.min(x0, x1) + t); fr.push(g); }
    for (const y of levels) for (let t = 0.2; t < len - 0.1; t += 0.36) for (const dd of [-0.12, 0.12]) spots.push(alongX ? V(Math.min(x0, x1) + t, y + 0.06, z + dd) : V(z + dd, y + 0.06, Math.min(x0, x1) + t));
  };
  run(52.6, 57.0, 31.6, true); run(59.0, 63.2, 31.6, true); run(24.6, 31.0, 52.4, false);
  set.add(new THREE.Mesh(mergeGeometries(fr), steel));
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.11, 0.2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0.2 }), spots.length);
  const d = new THREE.Object3D(), cols = [0xd8c8a0, 0xc8a070, 0x9aa890, 0xb8bcc0, 0xd89048].map((c) => new THREE.Color(c));
  const packs = spots.map((p, i) => { const on = Math.random() < fill; d.position.copy(p); d.rotation.set(0, rand(-0.15, 0.15), 0); d.scale.setScalar(on ? 1 : 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, cols[i % cols.length]); return { p: p.clone(), on, i }; });
  im.instanceMatrix.needsUpdate = true; set.add(im);
  return { im, packs };
}

// LIVED IN. Nine people, months in a tin can, then the food goes. You see it on the walls: day counts scratched by the
// bunks, the rules taped up in the galley, the ration board with its numbers crossed out, notes nobody signs, tape over
// every speaker once Fair's notes go round, and mattresses dragged into the den so nobody sleeps alone.
function livedIn(L, set, rot, ref) {
  if (rot < 0.05) return;
  const S = L.S;
  // a spot on the wall nearest (x, z), in the room that holds it: {p, ry} with the face looking into the room
  const wall = (x, z, prefer) => {
    const cx = Math.floor(x / S), cz = Math.floor(z / S); let best = null;
    for (const [dx, dz, ry] of [[1, 0, -PI / 2], [-1, 0, PI / 2], [0, 1, PI], [0, -1, 0]]) {
      if (L.type(cx + dx, cz + dz) !== '#') continue;
      const wx = dx ? (cx + (dx > 0 ? 1 : 0)) * S - dx * 0.03 : x, wz = dz ? (cz + (dz > 0 ? 1 : 0)) * S - dz * 0.03 : z;
      const dd = Math.hypot(wx - x, wz - z) + (prefer && (prefer[0] !== dx || prefer[1] !== dz) ? 100 : 0);
      if (!best || dd < best.d) best = { d: dd, p: V(wx, 0, wz), ry };
    }
    return best;
  };
  const paper = (w, h, draw, tape = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
    if (tape) { x.fillStyle = 'rgba(220,210,170,0.8)'; x.save(); x.translate(18, 10); x.rotate(-0.5); x.fillRect(-16, -6, 32, 12); x.restore(); x.save(); x.translate(w - 18, 10); x.rotate(0.5); x.fillRect(-16, -6, 32, 12); x.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const note = (lines, { bg = '#efe9d8', ink = '#1a1a24', font = 'bold 26px "Comic Sans MS", cursive', w = 256, h = 180 } = {}) => paper(w, h, (x) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,0.06)'; for (let i = 0; i < 6; i++) x.fillRect(0, 30 + i * 26, w, 1);
    x.fillStyle = ink; x.font = font; lines.forEach((l, i) => { x.save(); x.translate(14, 40 + i * 32); x.rotate(rand(-0.03, 0.03)); x.fillText(l, 0, 0); x.restore(); });
  });
  const stick = (tex, x, z, y, w, h, prefer) => { const s = wall(x, z, prefer); if (!s) return; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.set(s.p.x, y, s.p.z); m.rotation.set(0, s.ry, rand(-0.06, 0.06)); set.add(m); return m; };
  const day = Math.round(rot * 216);
  // the day count, scratched into the wall by the bunks: groups of five, hundreds of them by the end
  const tally = paper(512, 256, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(30,26,20,0.85)'; x.lineWidth = 3; x.lineCap = 'round';
    for (let g = 0; g < Math.ceil(day / 5); g++) { const gx = 10 + (g % 14) * 35, gy = 14 + Math.floor(g / 14) * 52, n = Math.min(5, day - g * 5);
      for (let k = 0; k < Math.min(4, n); k++) { x.beginPath(); x.moveTo(gx + k * 6 + rand(-1, 1), gy); x.lineTo(gx + k * 6 + rand(-2, 2), gy + 38); x.stroke(); }
      if (n === 5) { x.beginPath(); x.moveTo(gx - 3, gy + 32); x.lineTo(gx + 24, gy + 6); x.stroke(); } } }, false);
  stick(tally, 38, 31.5, 1.5, 2.6, 1.3); stick(tally, 6.5, 8, 1.4, 2.6, 1.3);
  // after the strike: the rules, the board, the locked stores
  if (rot >= 0.3) {
    stick(note(['HALF RATIONS', '1 PACK A DAY', 'NO EXCEPTIONS', '        - Nick']), 23, 4.1, 1.7, 0.9, 0.64);
    const steps = [[320, 0], [160, 0.3], [138, 0.5], [106, 0.62], [89, 0.75], [46, 0.85]].filter(([, r]) => rot >= r);
    stick(paper(256, 300, (x, w, h) => { x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, w, h); x.fillStyle = '#c01818'; x.font = 'bold 28px sans-serif'; x.fillText('FOOD (DAYS)', 14, 36);
      steps.forEach(([n], i) => { const y = 82 + i * 38; x.fillStyle = '#1838a8'; x.font = 'bold 30px "Comic Sans MS", cursive'; x.fillText(String(n), 30, y); if (i < steps.length - 1) { x.strokeStyle = '#c01818'; x.lineWidth = 4; x.beginPath(); x.moveTo(22, y - 10); x.lineTo(110, y - 12); x.stroke(); } });
      if (rot >= 0.85) { x.fillStyle = '#1838a8'; x.font = 'bold 22px "Comic Sans MS", cursive'; x.fillText('ENOUGH??', 130, 270); } }), 29, 4.1, 1.6, 0.8, 0.95);
    stick(note(['STORES LOCKED', 'ask Nick', 'DO NOT TOUCH'], { bg: '#f8e070' }), 56.2, 21, 1.8, 0.8, 0.56, [0, -1]);
  }
  if (rot >= 0.5) {
    stick(note(['WHO TOOK', 'MY PACK??', 'i know it was', 'one of you']), 44.5, 31.5, 1.5, 0.8, 0.56);
    stick(note(['VANCE IS', 'NOT WELL', 'someone sit', 'with him'], { bg: '#e8f0f8' }), 44.6, 4.1, 1.6, 0.8, 0.56);
  }
  if (rot >= 0.62) {
    // Fair's notes are everywhere now, and the speakers are taped over
    for (const [x, z] of [[10, 4.1], [26, 11.9], [42, 24.1], [58, 4.1], [12, 31.9]]) stick(note(["DON'T TALK", 'NEAR THE', 'SPEAKERS'], { bg: '#fff', font: 'bold 28px monospace' }), x, z, 2.3, 0.6, 0.42);
    const tapeX = paper(128, 128, (x) => { x.fillStyle = '#2a2a2e'; x.fillRect(14, 14, 100, 100); x.fillStyle = '#111'; for (let i = 0; i < 9; i++) x.fillRect(24, 22 + i * 10, 80, 4);
      x.strokeStyle = 'rgba(200,190,160,0.95)'; x.lineWidth = 18; x.beginPath(); x.moveTo(6, 6); x.lineTo(122, 122); x.moveTo(122, 6); x.lineTo(6, 122); x.stroke(); }, false);
    for (const [x, z] of [[8, 4.1], [24, 4.1], [40, 4.1], [56, 4.1], [8, 31.9], [24, 31.9], [40, 31.9]]) stick(tapeX, x, z, 3.4, 0.4, 0.4);
    stick(note(['DO NOT', 'OPEN', 'THE FREEZER'], { bg: '#ffd0c8', ink: '#801010' }), 63.9, 26, 1.9, 0.7, 0.5, [1, 0]);
  }
  if (rot >= 0.75) {
    stick(note(['46'], { bg: 'rgba(0,0,0,0)', ink: '#5a1010', font: 'bold 120px sans-serif', w: 256, h: 160 }), 63.9, 29.6, 1.2, 1.0, 0.62, [1, 0]);
    stick(note(["IT'S NOT", 'A ROCK', '-O'], { bg: '#f4f4f0' }), 52.1, 26, 1.5, 0.7, 0.5, [-1, 0]);
  }
  // mattresses dragged into the den: nobody sleeps alone any more
  if (rot >= 0.5) for (let i = 0; i < 2 + Math.round(rot * 4); i++) { const m = F.mattress(0.8, 1.9, [0x3060a0, 0xa04030, 0x408050, 0x6a5a8a, 0xc08a40][i % 5], rot); m.position.set(6.6 + (i % 3) * 1.1, 0.02, 9.6 + Math.floor(i / 3) * 2.1); m.rotation.y = rand(-0.2, 0.2); set.add(m); }
}

// ---------------------------------------------------------------------
// Dressing: nine people live here for fourteen months. It should look like it.
// ---------------------------------------------------------------------
function dressCradle(ref, L, set) {
  const R = new THREE.Group(); set.add(R);
  const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; R.add(o); return o; };
  const brass = std(0xb8904a, { roughness: 0.35, metalness: 0.8 }), pipeM = std(0xa09684, { roughness: 0.5, metalness: 0.3 }), wd = std(0x7a5636, { roughness: 0.7 });
  // ---- the ring: pipes and a brass handrail the length of the walk, planters, benches, Kai's stream corner
  const pg = [];
  for (const z of [16.35, 19.65]) for (const [y, r] of [[3.38, 0.09], [3.22, 0.05]]) { const g = new THREE.CylinderGeometry(r, r, 60, 8); g.rotateZ(PI / 2); g.translate(34, y, z + (y > 3.3 ? 0 : (z < 18 ? 0.12 : -0.12))); pg.push(g); }
  // the pipes hang from the ceiling on rods, joined with flanged couplings every few metres, a valve wheel here and there
  for (const z of [16.35, 19.65]) for (const [y, r] of [[3.38, 0.09], [3.22, 0.05]]) {
    const zz = z + (y > 3.3 ? 0 : (z < 18 ? 0.12 : -0.12));
    for (let x = 5; x < 64; x += 3) {
      pg.push(new THREE.CylinderGeometry(r * 1.35, r * 1.35, 0.07, 8).rotateZ(PI / 2).translate(x, y, zz));                  // clamp
      if (y > 3.3) pg.push(new THREE.CylinderGeometry(0.012, 0.012, L.H - y, 4).translate(x, y + (L.H - y) / 2, zz));            // hanger rod to the ceiling
      else pg.push(new THREE.BoxGeometry(0.02, 0.16, 0.02).translate(x, y + 0.08, zz));                                       // strapped to the big pipe
    }
    for (let x = 6.5; x < 64; x += 6) for (const dx of [-0.05, 0.05]) pg.push(new THREE.CylinderGeometry(r * 1.6, r * 1.6, 0.03, 10).rotateZ(PI / 2).translate(x + dx, y, zz));   // flanges
  }
  set.add(new THREE.Mesh(mergeGeometries(pg), pipeM));
  grime(pipeM, 'bb_wall', { scale: 1 / 1.6, amt: 0.9 });
  { // colour bands (yellow: water, green: air) and valve wheels, so the pipes say what they carry
    const bands = [], wheels = [], yel = std(0xc8a030, { roughness: 0.6 }), grn = std(0x3e7a4a, { roughness: 0.6 }), red = std(0x9a2a22, { roughness: 0.5, metalness: 0.3 });
    for (const z of [16.35, 19.65]) for (let x = 8; x < 64; x += 9) bands.push(new THREE.CylinderGeometry(0.094, 0.094, 0.12, 10).rotateZ(PI / 2).translate(x, 3.38, z));
    set.add(new THREE.Mesh(mergeGeometries(bands), yel));
    const gb = [];
    for (const z of [16.35, 19.65]) for (let x = 11; x < 64; x += 9) gb.push(new THREE.CylinderGeometry(0.054, 0.054, 0.1, 8).rotateZ(PI / 2).translate(x, 3.22, z + (z < 18 ? 0.12 : -0.12)));
    set.add(new THREE.Mesh(mergeGeometries(gb), grn));
    for (const z of [16.35, 19.65]) for (let x = 14; x < 64; x += 18) {
      wheels.push(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 6).translate(x, 3.38 - 0.17, z));                                  // stem
      wheels.push(new THREE.TorusGeometry(0.1, 0.014, 5, 14).rotateX(PI / 2).translate(x, 3.38 - 0.26, z));                         // the wheel
      wheels.push(new THREE.BoxGeometry(0.2, 0.012, 0.012).translate(x, 3.38 - 0.26, z), new THREE.BoxGeometry(0.012, 0.012, 0.2).translate(x, 3.38 - 0.26, z));
    }
    set.add(new THREE.Mesh(mergeGeometries(wheels.map((g) => g.index ? g.toNonIndexed() : g)), red));
  }
  const rg = [];
  for (const z of [16.12, 19.88]) { const g = new THREE.CylinderGeometry(0.03, 0.03, 60, 8); g.rotateZ(PI / 2); g.translate(34, 1.0, z); rg.push(g); for (let x = 5; x < 64; x += 3) { const b = new THREE.CylinderGeometry(0.015, 0.015, 0.1, 6); b.rotateX(PI / 2); b.translate(x, 1.0, z + (z < 18 ? -0.05 : 0.05)); rg.push(b); } }
  set.add(new THREE.Mesh(mergeGeometries(rg), brass));
  const leafM = std(0x3f7a3a, { roughness: 0.8 }), potM = std(0xa65a3a, { roughness: 0.9 });
  const plant = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); R.add(g); const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.5, 10), potM); pot.position.y = 0.25; g.add(pot);
    for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(rand(0.18, 0.3), 7, 5), leafM); l.position.set(rand(-0.2, 0.2), 0.6 + rand(0, 0.6), rand(-0.2, 0.2)); g.add(l); } return g; };
  for (const x of [6.5, 19, 33.5, 47.5, 62]) { plant(x, 16.6); plant(x + 0.6, 19.4); }
  const bench = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; R.add(g); box(g, 1.6, 0.08, 0.45, wd, 0, 0.45, 0); for (const sx of [-0.7, 0.7]) box(g, 0.06, 0.45, 0.4, brass, sx, 0.22, 0); };
  bench(14, 16.5, 0); bench(38, 16.5, 0); bench(52, 19.5, PI);
  put(P.ringLight(1.6), 31.6, 0, 17.0, -2.2); put(P.tripod(1.4), 28.6, 0, 17.2, 2.2);   // Kai's stream corner
  { const lm = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.22), new THREE.MeshBasicMaterial({ map: TX.signTex('KAI · LIVE ●', '#ff4060'), transparent: true })); lm.position.set(30, 2.6, 16.04); set.add(lm); }
  // ---- the DEN: a lived-in living room
  put(P.controller(), 9.8, 0.41, 8.2, 0.3); put(P.controller(), 10.3, 0.41, 8.1, -0.4); put(P.mug(), 10.5, 0.41, 8.35);
  put(P.ball(), 13.2, 0, 5.4); put(P.laundry(), 5.6, 0.46, 9.4, 1);
  for (const [x, z, ry] of [[4.05, 6.5, PI / 2], [4.05, 10.2, PI / 2], [15.95, 6.2, -PI / 2]]) put(P.poster(), x, 1.7, z, ry);
  { const sh = new THREE.Group(); sh.position.set(15.6, 0, 11.2); set.add(sh); box(sh, 0.5, 1.8, 1.4, wd, 0, 0.9, 0); for (let i = 0; i < 4; i++) box(sh, 0.4, 0.3, 1.2, std([0xa04030, 0x3060a0, 0xd0a040, 0x408050][i]), -0.02, 0.35 + i * 0.42, 0); L.addCollider(15.3, 16, 10.5, 11.9, 1.8); }
  { const fl = new THREE.Group(); fl.position.set(4.7, 0, 4.7); set.add(fl); box(fl, 0.04, 1.7, 0.04, brass, 0, 0.85, 0); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.32, 14, 1, true), std(0xf0dcb0, { side: THREE.DoubleSide, emissive: 0x6a4a20 })); sh.position.y = 1.75; fl.add(sh); const pl = new THREE.PointLight(0xffc888, 5, 7, 1.6); pl.position.y = 1.6; fl.add(pl); }
  // ---- the GALLEY: herbs under grow lights, mugs, a whiteboard with the rota
  for (let i = 0; i < 3; i++) put(P.growBox(), 20.7, 0, 6 + i * 1.6, PI / 2);
  L.addCollider(20, 21.4, 5.2, 10.4, 1);
  for (let i = 0; i < 5; i++) put(P.mug(), 24.8 + i * 0.6, 0.8, 8.4 + (i % 2) * 0.35, i);
  put(P.pouch(), 27.2, 0.8, 8.9, 0.4); put(P.drink(), 25.6, 0.8, 8.9);
  put(P.trashBag(), 31.2, 0, 11.2);
  { const b = put(P.board(), 26, 1.85, 4.05); b.scale.setScalar(1.2);
    const n = ['POLLOS COOKS', 'DONUT DISHES', 'NICK: vibes', 'KAI: NOTHING', 'no microwaving fish', '👌'];
    n.forEach((t, i) => put(P.note(t, ['#f7e463', '#9fe0ff', '#ffb0c8'][i % 3]), 24.8 + (i % 3) * 0.85, 2.05 - Math.floor(i / 3) * 0.32, 4.08)); }
  // ---- CRYO + MED: clinical, cables, a vitals board
  put(P.board(), 47.95, 1.7, 8, -PI / 2); put(P.tablet(), 57.6, 0.62, 4.6, 0.3); put(P.toolbox(), 62.6, 0, 11, 0.5);
  { const cg = []; for (let i = 0; i < 6; i++) { const g = new THREE.CylinderGeometry(0.025, 0.025, 2.4, 6); g.translate(38.8 + i * 1.3, 3.2, 4.3); cg.push(g); } set.add(new THREE.Mesh(mergeGeometries(cg), std(0x1a1a1c))); }
  // ---- BRIDGE: coffee, notes, headsets
  put(P.mug(), 9.2, 1.02, 30.8); put(P.headphones(), 11.1, 1.02, 30.8, 0.5); put(P.laptop('blocks'), 6, 0.76, 26.8, PI / 2);
  box(set, 1.2, 0.06, 0.7, wd, 6, 0.73, 26.8); L.addCollider(5.4, 6.6, 26.4, 27.2, 0.8);
  for (let i = 0; i < 4; i++) put(P.note(['LOCKSMITH ETA: lol', 'IT\'S A BUS', 'fuel ok', 'stop touching the helm KAI'][i], '#f7e463'), 8.6 + i * 0.9, 1.9, 31.9, PI);
  // ---- DRILL BAY: tools, sample cores, cable spools
  put(P.toolbox(), 22.4, 0, 30.6, 0.2); put(P.wrench(), 23.1, 0.02, 29.6, 1); put(P.spool(), 30.4, 0, 26.2); put(P.pallet(), 30.2, 0, 30.4);
  for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 8), std(0x3a3a40, { roughness: 0.3, metalness: 0.4 })); c.rotation.z = PI / 2; c.position.set(30.2, 0.2 + i * 0.15, 30.4 + (i % 2) * 0.2); R.add(c); }
  // ---- BUNKS: sleeping bags, laundry, photos from home
  [0x3060a0, 0xa04030, 0x408050].forEach((c, i) => { for (const [y, hx] of [[0.42, c], [1.34, [0x6a5a8a, 0xc08a40, 0x2a2a2e][i]]]) { const m = F.mattress(0.8, 1.3, hx, ref.rot || 0); m.position.set(38.2 + i * 3, y, 31.2); m.rotation.y = PI / 2; set.add(m); } });
  put(P.laundry(), 40, 0, 26.4); put(P.laundry(), 46.4, 0, 25.6, 2); put(P.laptop('edit'), 45.8, 0.02, 27.6, -1);
  for (let i = 0; i < 4; i++) put(P.photo(i + 3), 37 + i * 3, 1.6, 31.95, PI);
  // ---- STORES: pallets, crates, nets
  for (let i = 0; i < 3; i++) { const c = M.makeCrate(1, 1, 1, 'CRADLE'); c.position.set(61.2, 0, 30.6 - i * 1.15); c.rotation.y = rand(-0.1, 0.1); R.add(c); }
  L.addCollider(60.6, 61.8, 27.8, 31.2, 1.1);
  put(P.cargoNet(), 52.05, 1.4, 25.5, PI / 2); put(P.trashBag(), 55, 0, 25.2);
  return R;
}


// giant alien trees (merged: two meshes for the whole forest) and ferns. clear(x,z) skips a spot, collide(x,z) gives it a collider.
// smooth value noise and a few octaves of it, for hills
const nh = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), w = fz * fz * (3 - 2 * fz);
  const a = nh(ix, iz), b = nh(ix + 1, iz), c = nh(ix, iz + 1), d = nh(ix + 1, iz + 1); return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w; }
export function fbm(x, z, oct = 4) { let v = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { v += a * vnoise(x * f, z * f); f *= 2.03; a *= 0.5; } return v / (1 - Math.pow(0.5, oct)); }
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// a heightmapped ground: w x d metres centred on (cx, cz), y = h(x, z). UVs are in metres / tile, so textures keep
// their size on slopes. Vertex colour darkens the valleys and lightens the crests a little.
export function terrain(set, mat, { cx, cz, w, d, seg = 96, h, tile = 6.6 }) {
  const sx = seg, sz = Math.max(8, Math.round(seg * d / w));
  const g = new THREE.PlaneGeometry(w, d, sx, sz); g.rotateX(-PI / 2); g.translate(cx, 0, cz);
  const p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = h(x, z); p.setY(i, y); uv.setXY(i, x / tile, -z / tile);
    const k = 0.72 + 0.28 * fbm(x * 0.05 + 9, z * 0.05 - 3, 2); col[i * 3] = k; col[i * 3 + 1] = k; col[i * 3 + 2] = k; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  mat.vertexColors = true; mat.needsUpdate = true;
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; set.add(m); return m;
}
export { sstep };
// the forest floor from the photo set: moss everywhere, with drifts of needles, mud and gold-root mats blended in by
// world-space noise (so no two stretches look the same) and rock showing on the steep slopes. roots: 0..1, how much
// of the root mat. Returns false if the photos aren't there.
export function forestGround(mat, { roots = 1, beachZ = -1e9 } = {}) {
  const T = ['fo_floor', 'fo_needles_floor', 'fo_mud', 'fo_roots', 'fo_rock', 'fo_sand', 'fo_stones'].map((k) => photoTex(k));
  if (!T[0]) return false;
  for (let i = 1; i < 7; i++) T[i] = T[i] || T[0];
  mat.map = T[0]; mat.color.setHex(0xffffff);
  // relief: every ground photo carries its height in alpha (twigs, stones and clumps high, mud and gaps low).
  // Parallax occlusion marches the view ray into that height so things stand up out of the ground when you look
  // across it; bumps come from the same blended height, and the low parts are shaded dark like real crevices.
  mat.normalMap = null; mat.bumpMap = T[0]; mat.bumpScale = 1;
  const lo = G.quality === 'low';
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { fT1: { value: T[1] }, fT2: { value: T[2] }, fT3: { value: T[3] }, fT4: { value: T[4] }, fT5: { value: T[5] }, fT6: { value: T[6] },
      fRoots: { value: roots }, fBeachZ: { value: beachZ }, fPom: { value: 0.07 }, fSteps: { value: lo ? 7 : 14 }, fBump: { value: 2.6 } });
    sh.vertexShader = 'varying vec3 vFW; varying vec3 vFN;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vFW = (modelMatrix * vec4(transformed, 1.0)).xyz; vFN = normalize(mat3(modelMatrix) * objectNormal);`);
    sh.fragmentShader = `varying vec3 vFW; varying vec3 vFN; uniform sampler2D fT1, fT2, fT3, fT4, fT5, fT6; uniform float fRoots, fBeachZ, fPom, fBump; uniform int fSteps;
      float fhh = 0.5;
      float fH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float fN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(fH(i), fH(i + vec2(1.0, 0.0)), f.x), mix(fH(i + vec2(0.0, 1.0)), fH(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fB(vec2 p) { return fN(p) * 0.65 + fN(p * 2.7 + 3.1) * 0.35; }
      ` + sh.fragmentShader.replace('#include <map_pars_fragment>', `#include <map_pars_fragment>
      // height blending: where layers meet, the taller one wins (stones poke through sand, needles lie on moss)
      vec4 fHB(vec4 a, vec4 b, float w) { float ha = a.a * (1.0 - w), hb = b.a * w + w * 0.6 - 0.3 * (1.0 - w); float k = smoothstep(-0.12, 0.12, hb - ha); return mix(a, b, k * step(0.001, w)); }
      vec2 fGx, fGy;   // UV gradients, taken once outside the parallax loop
      vec4 fGround(vec2 u, vec3 w) {
        vec4 c = textureGrad(map, u, fGx, fGy);
        c = fHB(c, textureGrad(fT1, u * 0.93 + 0.37, fGx * 0.93, fGy * 0.93), w.x);
        c = fHB(c, textureGrad(fT2, u * 1.07 + 0.61, fGx * 1.07, fGy * 1.07), w.y);
        c = fHB(c, textureGrad(fT3, u * 0.88 + 0.19, fGx * 0.88, fGy * 0.88), w.z);
        return c;
      }`).replace('#include <map_fragment>', `
      vec3 fw = vec3(smoothstep(0.48, 0.7, fB(vFW.xz * 0.045)), smoothstep(0.56, 0.76, fB(vFW.xz * 0.055 + 13.1)), smoothstep(0.6, 0.78, fB(vFW.xz * 0.03 + 41.0)) * fRoots);
      float slope = smoothstep(0.22, 0.42, 1.0 - vFN.y);
      vec2 fUV = vMapUv; fGx = dFdx(vMapUv); fGy = dFdy(vMapUv);
      float pk = fPom * (1.0 - smoothstep(9.0, 26.0, distance(cameraPosition, vFW))) * (1.0 - slope);
      if (pk > 0.002) {
        vec3 Vw = normalize(cameraPosition - vFW); vec3 Vt = vec3(Vw.x, -Vw.z, max(Vw.y, 0.18));
        float n = float(fSteps), st = 1.0 / n; vec2 dUV = Vt.xy / Vt.z * pk * st;
        float ld = 0.0, cd = 1.0 - fGround(fUV, fw).a;
        for (int i = 0; i < 16; i++) { if (i >= fSteps || ld >= cd) break; fUV -= dUV; cd = 1.0 - fGround(fUV, fw).a; ld += st; }
        vec2 pUV = fUV + dUV; float af = cd - ld, bf = (1.0 - fGround(pUV, fw).a) - ld + st; fUV = mix(fUV, pUV, clamp(af / (af - bf + 1e-4), 0.0, 1.0));
      }
      vec4 g = fGround(fUV, fw);
      vec3 fc = g.rgb; fhh = g.a;
      vec4 rk = texture2D(fT4, vec2(vFW.x + vFW.z, vFW.y) / 5.0);
      fc = mix(fc, rk.rgb, slope); fhh = mix(fhh, rk.a, slope);
      fc *= vec3(1.35, 1.75, 1.15);   // the photos are dark and muted: lift them, push the green
      // the black beach down by the sea: sand, and wet stones at the waterline
      float bch = (1.0 - smoothstep(-0.8, 1.6, vFW.y)) * (1.0 - smoothstep(fBeachZ - 6.0, fBeachZ + 6.0, vFW.z));
      if (bch > 0.001) { vec4 sa = fHB(texture2D(fT5, fUV * 0.8), texture2D(fT6, fUV * 0.7 + 0.3), smoothstep(0.45, 0.65, fB(vFW.xz * 0.08 + 7.0)) * (1.0 - smoothstep(-1.2, 0.4, vFW.y)));
        fc = mix(fc, sa.rgb * 1.5, bch); fhh = mix(fhh, sa.a, bch); }
      fc *= mix(0.38, 1.22, smoothstep(0.0, 0.85, fhh));   // crevices dark, tops lit
      diffuseColor.rgb *= fc;`).replace('perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection )', 'perturbNormalArb( - vViewPosition, normal, vec2(dFdx(fhh), dFdy(fhh)) * fBump, faceDirection )');
  };
  mat.customProgramCacheKey = () => 'fground';
  mat.needsUpdate = true;
  return true;
}
// forest litter in real 3D, instanced: rocks (lumpy, two kinds), fallen logs, sticks, pine cones, stumps.
// keep(x, z) -> false to leave a spot bare (paths, the clearing's busy spots). big: allow logs and stumps.
export function litter(set, { x0, x1, z0, z1, n = 200, hgt = () => 0, keep = () => true, big = () => true }) {
  const lo = G.quality === 'low', k = lo ? 0.6 : 1, d = new THREE.Object3D();
  const mat = (key, col, fb) => { const m = new THREE.MeshStandardMaterial({ color: fb, roughness: 0.95 }); if (photoOn(m, key, 1, 1, { normal: 2.2 })) m.color.setHex(col); return m; };
  const rockG = (() => { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), f = 0.72 + fbm(v.x * 1.7 + 3, v.z * 1.7 + v.y * 1.3, 3) * 0.55; p.setXYZ(i, v.x * f, v.y * f * 0.7, v.z * f); } g.computeVertexNormals(); return g; })();
  const logG = new THREE.CylinderGeometry(0.34, 0.4, 1, 10, 1); logG.rotateZ(PI / 2);
  const stickG = new THREE.CylinderGeometry(0.025, 0.045, 1, 5, 1); stickG.rotateZ(PI / 2);
  const coneG = (() => { const g = new THREE.ConeGeometry(0.05, 0.12, 7, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 + Math.sin(y * 90) * 0.35)); p.setZ(i, p.getZ(i) * (1 + Math.cos(y * 90) * 0.35)); } g.rotateZ(PI / 2); g.computeVertexNormals(); return g; })();
  const stumpG = new THREE.CylinderGeometry(0.5, 0.75, 1, 10, 1, false); stumpG.translate(0, 0.5, 0);
  const kinds = [
    { g: rockG, m: mat('fo_rock', 0x9a9a92, 0x4a4a48), n: n * 0.8, s: () => rand(0.12, 1) ** 2 * 2.2 + 0.1, sink: 0.35, big: false, ry: true },
    { g: rockG, m: mat('fo_rock2', 0x9a9a92, 0x3a3a38), n: n * 0.35, s: () => rand(0.2, 1.4), sink: 0.4, big: false, ry: true },
    { g: logG, m: mat('fo_bark', 0xa09080, 0x3a2a1a), n: n * 0.08, s: () => 1, len: () => rand(4, 10), sink: 0.15, big: true },
    { g: stickG, m: mat('fo_bark', 0x9a8a78, 0x3a2a1a), n: n * 2.2, s: () => 1, len: () => rand(0.4, 2.2), sink: -0.03, big: false },
    { g: coneG, m: mat('fo_bark', 0xb09070, 0x4a3020), n: n * 1.6, s: () => rand(0.8, 1.6), sink: -0.04, big: false },
    { g: stumpG, m: mat('fo_bark', 0xa09080, 0x3a2a1a), n: n * 0.06, s: () => rand(0.6, 1.3), sink: 0.1, big: true, up: true },
  ];
  for (const t of kinds) {
    const cnt = Math.round(t.n * k), im = new THREE.InstancedMesh(t.g, t.m, cnt); let c = 0;
    for (let i = 0; i < cnt * 3 && c < cnt; i++) {
      const x = rand(x0, x1), z = rand(z0, z1); if (!keep(x, z) || (t.big && !big(x, z))) continue;
      const sc = t.s(), y = hgt(x, z) - t.sink * sc;
      d.position.set(x, t.up ? hgt(x, z) - 0.15 : y + (t.len ? 0.35 * (t.g === logG ? 1 : 0.1) : 0), z);
      d.rotation.set(t.up ? 0 : rand(-0.15, 0.15), rand(0, PI * 2), t.ry ? rand(-0.3, 0.3) : rand(-0.06, 0.06));
      if (t.len) d.scale.set(t.len(), sc, sc); else if (t.up) d.scale.set(sc, rand(0.5, 1.3), sc); else d.scale.set(sc * rand(0.8, 1.3), sc, sc * rand(0.8, 1.3));
      d.updateMatrix(); im.setMatrixAt(c++, d.matrix);
    }
    im.count = c; im.instanceMatrix.needsUpdate = true; set.add(im);
  }
}
// forest textures, drawn once: bark, a needle branch spray and a fern frond (both cut out with alpha)
let FT = null;
function forestTex() {
  if (FT) return FT;
  const mk = (w, h, draw, wrap) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const bark = mk(128, 256, (x, w, h) => {
    x.fillStyle = '#2b2118'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {   // deep vertical furrows and raised plates
      const cx = rand(0, w), d = rand(0, 1); x.strokeStyle = d < 0.55 ? `rgba(10,7,5,${rand(0.5, 0.9)})` : `rgba(${80 + rand(0, 30) | 0},${62 + rand(0, 22) | 0},${46 + rand(0, 16) | 0},${rand(0.3, 0.6)})`;
      x.lineWidth = d < 0.55 ? rand(1.5, 4) : rand(2, 6); x.beginPath(); let px = cx, py = rand(-40, h); x.moveTo(px, py);
      const len = rand(40, 180); for (let k = 0; k < len; k += 8) { px += rand(-1.6, 1.6); py += 8; x.lineTo(px, py); } x.stroke();
    }
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${50 + rand(0, 30) | 0},${80 + rand(0, 40) | 0},${30 + rand(0, 20) | 0},${rand(0.15, 0.45)})`; x.beginPath(); x.ellipse(rand(0, w), rand(h * 0.55, h), rand(3, 12), rand(6, 22), 0, 0, 6.3); x.fill(); }   // moss low on the trunk
  }, true);
  const needles = mk(256, 128, (x, w, h) => {   // one drooping branch: a stem left to right, needle sprays, thinner at the tip
    x.clearRect(0, 0, w, h); x.lineCap = 'round';
    const stem = (y0, x0, x1, sc) => {
      // a solid ragged silhouette first, so the branch still reads as a full bough from far away
      x.fillStyle = '#123022'; x.beginPath(); x.moveTo(x0, y0);
      for (let t = 0; t <= 1.001; t += 0.05) x.lineTo(x0 + (x1 - x0) * t, y0 - (1 - t * 0.8) * 28 * sc * rand(0.75, 1));
      for (let t = 1; t >= -0.001; t -= 0.05) x.lineTo(x0 + (x1 - x0) * t, y0 + 6 * sc * t * t + (1 - t * 0.8) * 28 * sc * rand(0.75, 1));
      x.closePath(); x.fill();
      x.strokeStyle = '#2a2016'; x.lineWidth = 3 * sc; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo((x0 + x1) / 2, y0 - 4 * sc, x1, y0 + 6 * sc); x.stroke();
      for (let t = 0; t < 1; t += 0.012) {
        const px = x0 + (x1 - x0) * t, py = y0 - 4 * sc * 4 * t * (1 - t) + 6 * sc * t * t, reach = (1 - t * 0.75) * 34 * sc;
        for (const sd of [-1, 1]) {
          const g = rand(0, 1); x.strokeStyle = g < 0.25 ? '#0e241a' : g < 0.7 ? '#1d4430' : g < 0.93 ? '#2e6040' : '#4c7d4e';
          x.lineWidth = rand(1.6, 3.2); x.beginPath(); x.moveTo(px, py); x.lineTo(px + rand(4, 14), py + sd * reach * rand(0.6, 1.05)); x.stroke();
        }
      }
    };
    stem(64, 4, 250, 1); for (let i = 0; i < 4; i++) { const sx = rand(40, 170); stem(64 + rand(-14, 14), sx, sx + rand(40, 80), 0.5); }
  });
  const fern = mk(256, 128, (x, w, h) => {   // one frond: stem left to right, leaflets widest in the middle
    x.clearRect(0, 0, w, h); x.lineCap = 'round';
    x.strokeStyle = '#2a4a22'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 64); x.quadraticCurveTo(130, 58, 250, 70); x.stroke();
    for (let t = 0.04; t < 0.97; t += 0.03) { const px = t * 248, py = 64 + Math.sin(t * 3) * 3, r = Math.sin(t * PI) * 54 + 5;
      for (const sd of [-1, 1]) { x.fillStyle = Math.random() < 0.5 ? '#2c5a2a' : '#3e7034'; x.beginPath(); x.ellipse(px + r * 0.12, py + sd * r / 2, 3.2, r / 2, sd * 0.25, 0, 6.3); x.fill(); }
    }
  });
  FT = { bark, needles, fern };
  return FT;
}
// a card: a plane lying along +x from the origin, bent down along its length, with a shade fading toward the stem
function card(len, wid, roll, shade, segs = 3, sag = 0) {
  const g = new THREE.PlaneGeometry(len, wid, segs, 1); g.translate(len / 2, 0, 0);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const u = pos.getX(i) / len, k = shade * (0.45 + 0.55 * u); col[i * 3] = k; col[i * 3 + 1] = k; col[i * 3 + 2] = k; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.rotateX(PI / 2 - roll);   // roll about the stem: near PI/2 lies flat, near 0 stands up
  if (sag) { const p = g.attributes.position; for (let v = 0; v < p.count; v++) { const u = p.getX(v) / len; p.setY(v, p.getY(v) - u * u * len * sag); } }
  return g;
}
const solidCol = (g, k) => { const n = g.attributes.position.count, c = new Float32Array(n * 3).fill(k); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
// a forest: tall spruces (bark trunks, drooping needle branches cut from alpha cards), fallen-light ferns under them.
// One draw call each for trunks, needles and ferns. `path(x,z)` keeps a lane clear; `collide` gives a tree a collider.
export function forest(set, L, { x0, x1, z0, z1, n, fill = 0, young = 0, clear = () => false, collide = () => false, path = null, hgt = () => 0 }) {
  const tx = forestTex(), lo = G.quality === 'low';
  const trunks = [], trunks2 = [], leaves = [], ferns = [], grass = [], hang = [], nv = V(0, 0, 0), photo = !!photoTex('fo_branch');
  // one spruce. q: 1 = full detail (the trees you walk between), 0.5 = background (fewer, single cards), 0.3 = a young one
  const tree = (i, x, z, h, r, q) => {
    const lean = V(rand(-0.4, 0.4) * q, 0, rand(-0.4, 0.4) * q), segs = q > 0.6 ? 9 : 6;
    // trunk: tapered, a little crooked, bark repeats every 4m
    const t = new THREE.CylinderGeometry(r * 0.12, r, h, segs, q > 0.6 ? 6 : 2, true); t.translate(0, h / 2, 0);
    { const p = t.attributes.position, uv = t.attributes.uv; for (let j = 0; j < p.count; j++) { const y = p.getY(j), f = y / h; p.setX(j, p.getX(j) + lean.x * f * f * 3 + Math.sin(y * 0.4 + i) * 0.12 * q); p.setZ(j, p.getZ(j) + lean.z * f * f * 3); uv.setXY(j, uv.getX(j) * 2, uv.getY(j) * h / 4); } }
    const gy = hgt(x, z) - 0.25, pale = photo && Math.random() < 0.25, TR = pale ? trunks2 : trunks; t.translate(x, gy, z); TR.push(solidCol(t, 1));
    if (q > 0.6) for (let j = 0; j < 4; j++) { const a = j * PI / 2 + rand(-0.4, 0.4), root = new THREE.CylinderGeometry(0.08, r * 0.55, 2.6, 6, 1, true); root.rotateZ(1.2); root.translate(1.0, 0.45, 0); root.rotateY(a); root.translate(x, gy, z); TR.push(solidCol(root, 0.8)); }
    // branches: whorls from low on the trunk to the top, longer at the bottom
    const base = h * (q < 0.4 ? rand(0.05, 0.15) : rand(0.22, 0.35)), tiers = q > 0.6 ? (lo ? 8 : 12) : q > 0.4 ? 6 : 5, per = q > 0.6 ? (lo ? 5 : 7) : 4;
    for (let tI = 0; tI < tiers; tI++) {
      const f = tI / (tiers - 1), y = gy + base + (h - base) * f, len = ((1 - f) * rand(5.5, 7.5) * (0.6 + r * 0.5) + 1.2) * (q < 0.4 ? h / 22 : 1), cards = q > 0.6 && !lo ? 2 : 1;
      const cx = x + lean.x * f * f * 3, cz = z + lean.z * f * f * 3, shade = (0.55 + f * 0.5) * (q < 0.6 ? 0.85 : 1);
      for (let b = 0; b < per; b++) {
        const az = (b / per) * PI * 2 + tI * 1.3 + rand(-0.3, 0.3), droop = rand(0.25, 0.55);
        for (let c = 0; c < cards; c++) {
          // one card lies nearly flat, its twin is rolled up across it; both sag toward the tip
          const g = card(len, len * (q > 0.6 ? 0.5 : 0.7), c ? 1.2 : rand(0.2, 0.45) + (q > 0.6 ? 0 : 0.5), shade * rand(0.85, 1.1), q > 0.6 ? 3 : 2, 0.28);
          g.rotateZ(-droop); g.rotateY(az); g.translate(cx, y, cz);
          // soft foliage light: normals mostly up, a little outward
          const nn = g.attributes.normal; nv.set(Math.cos(az) * 0.6, 1, -Math.sin(az) * 0.6).normalize(); for (let v = 0; v < nn.count; v++) nn.setXYZ(v, nv.x, nv.y, nv.z);
          leaves.push(g);
        }
        // grey-green moss hanging off the lower boughs
        if (photo && q > 0.6 && f < 0.45 && Math.random() < 0.22) { const hl = rand(1.6, 3.2), m = new THREE.PlaneGeometry(hl * 0.7, hl); m.translate(0, -hl / 2, 0); solidCol(m, rand(0.7, 1));
          const d = len * rand(0.35, 0.7); m.rotateY(rand(0, PI)); m.translate(cx + Math.cos(az) * d, y - d * Math.sin(droop) - 0.2, cz - Math.sin(az) * d); hang.push(m); }
      }
    }
    { const tl = q < 0.4 ? h * 0.18 : 3.2, tip = card(tl, tl * 0.45, PI / 2, 1.05, 1); tip.rotateZ(PI / 2); tip.translate(x + lean.x * 3, gy + h - tl * 0.4, z + lean.z * 3); leaves.push(tip); const t2 = tip.clone(); t2.translate(-(x + lean.x * 3), 0, -(z + lean.z * 3)); t2.rotateY(PI / 2); t2.translate(x + lean.x * 3, 0, z + lean.z * 3); leaves.push(t2); }
    if (L && q > 0.25 && collide(x, z)) L.addCollider(x - r, x + r, z - r, z + r, h);
  };
  const spot = () => { let x, z, k = 0; do { x = rand(x0, x1); z = rand(z0, z1); k++; } while (k < 20 && (clear(x, z) || (path && path(x, z)))); return k >= 20 ? null : [x, z]; };
  for (let i = 0; i < n; i++) { const p = spot(); if (p) tree(i, p[0], p[1], rand(18, 34), rand(0.45, 0.95), 1); }
  // the forest behind the forest: more trunks, simpler crowns, filling every gap the fog doesn't
  for (let i = 0; i < (lo ? fill * 0.6 : fill); i++) { const p = spot(); if (p) tree(n + i, p[0], p[1], rand(16, 30), rand(0.35, 0.8), 0.5); }
  // young spruces and saplings: the understory, chest high to twice your height
  for (let i = 0; i < (lo ? young * 0.6 : young); i++) { const p = spot(); if (p) tree(n + fill + i, p[0], p[1], rand(1.6, 6.5), rand(0.06, 0.16), 0.3); }
  // ferns: a few crossed fronds in a rosette
  for (let i = 0; i < n * (lo ? 1.5 : 3); i++) {
    const x = rand(x0, x1), z = rand(z0, z1); if (path && path(x, z)) continue; const sc = rand(0.7, 1.6), az0 = rand(0, 6.3);
    for (let j = 0; j < 5; j++) { const g = card(1.6 * sc, 0.8 * sc, rand(0.9, 1.4), rand(0.7, 1.1), 2, 0.2); g.rotateZ(rand(0.5, 0.95)); g.rotateY(az0 + j * 1.26); g.translate(x, hgt(x, z) + 0.05, z); ferns.push(g); }
  }
  // tall grass clumps: two crossed upright cards
  if (photo) for (let i = 0; i < n * (lo ? 1.2 : 2.5); i++) {
    const x = rand(x0, x1), z = rand(z0, z1); if (path && path(x, z)) continue; const hh = rand(0.8, 1.7), y = hgt(x, z) - 0.05, a = rand(0, PI);
    for (let j = 0; j < 2; j++) { const g = new THREE.PlaneGeometry(hh * 1.1, hh); g.translate(0, hh / 2, 0); g.rotateY(a + j * PI / 2); g.translate(x, y, z); grass.push(solidCol(g, rand(0.75, 1.05))); }
  }
  const leafM = (map) => new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9, emissive: 0x081a12, emissiveIntensity: 0.6 });
  const barkM = (k) => { const m = new THREE.MeshStandardMaterial({ map: tx.bark, vertexColors: true, roughness: 0.95 }); photoOn(m, k, 1, 1, { normal: 1.6 }); if (k === 'fo_bark2') m.color.setHex(0x8a8a80); return m; };
  const tm = new THREE.Mesh(mergeGeometries(trunks), barkM('fo_bark')); set.add(tm);
  if (trunks2.length) set.add(new THREE.Mesh(mergeGeometries(trunks2), barkM('fo_bark2')));
  const cm = new THREE.Mesh(mergeGeometries(leaves), leafM(photoTex('fo_branch') || tx.needles)); set.add(cm);
  if (grass.length) set.add(new THREE.Mesh(mergeGeometries(grass), leafM(photoTex('fo_grass'))));
  if (hang.length) set.add(new THREE.Mesh(mergeGeometries(hang), leafM(photoTex('fo_hangmoss'))));
  if (ferns.length) set.add(new THREE.Mesh(mergeGeometries(ferns), leafM(photoTex('fo_fern') || tx.fern)));
  return { tm, cm };
}
// a big slow sea: a plane with a scrolling wave texture
export function sea(set, at, w, d) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#0a1820'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(120,170,180,${rand(0.08, 0.25)})`; x.lineWidth = rand(1, 2); x.beginPath(); const y = rand(0, 128); x.moveTo(0, y); for (let k = 0; k <= 128; k += 16) x.lineTo(k, y + Math.sin(k * 0.1 + i) * 3); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 10, d / 10); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t, color: 0x8aa8b0, roughness: 0.15, metalness: 0.4, transparent: true, opacity: 0.94 });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d, 40, 16), m); p.rotation.x = -PI / 2; p.position.copy(at); set.add(p);
  const pos = p.geometry.attributes.position, base = pos.array.slice();
  let tt = 0;
  track((dt) => { tt += dt; t.offset.y = tt * 0.02; t.offset.x = Math.sin(tt * 0.2) * 0.02; for (let i = 0; i < pos.count; i++) pos.setZ(i, base[i * 3 + 2] + Math.sin(base[i * 3] * 0.08 + tt * 1.1) * 0.35 + Math.cos(base[i * 3 + 1] * 0.06 + tt * 0.8) * 0.3); pos.needsUpdate = true; });
  return p;
}

// ---------------------------------------------------------------------
// LOCKSMITH. A dark forest planet under a green dusk, a black sea to the north. Gold runs through the roots.
// The gold is asleep.
// ---------------------------------------------------------------------
const LS_ROWS = (() => {
  const W = 26, D = 26, rows = [];
  for (let z = 0; z < D; z++) { let r = ''; for (let x = 0; x < W; x++) r += x === 0 || z === 0 || x === W - 1 || z === D - 1 ? '#' : '.'; rows.push(r); }
  return rows;
})();
export const LS = { lander: V(40, 0, 88), dig: V(56, 0, 64), pod: V(76, 0, 30), hole: V(66, 0, 46) };
export function planetWorld() {
  G.outside = true;
  const ref = { veins: 0 };
  G.scene.background = new THREE.Color(0x0a1612); G.scene.fog = new THREE.FogExp2(0x0c1a14, 0.019);   // green dusk, forest haze: the trees fade into it
  const L = new Level({ rows: LS_ROWS, style: 'void', S: 4, H: 30 }); G.level = L; G.world.add(L.root);
  const set = new THREE.Group(); G.world.add(set); ref.set = set;
  const stars = TX.starField(2200, 700); G.world.add(stars);
  // the ground: moss and black soil, and roots that glow gold when the planet wakes up
  const veinC = document.createElement('canvas'); veinC.width = veinC.height = 512; const vx = veinC.getContext('2d');
  vx.fillStyle = '#000'; vx.fillRect(0, 0, 512, 512);
  const crack = (x, y, a, len, w) => { vx.lineWidth = w; vx.beginPath(); vx.moveTo(x, y); for (let i = 0; i < len; i++) { a += rand(-0.5, 0.5); x += Math.cos(a) * 9; y += Math.sin(a) * 9; vx.lineTo(x, y); if (w > 1.2 && Math.random() < 0.08) crack(x, y, a + rand(-1.2, 1.2), len * 0.5, w * 0.6); } vx.stroke(); };
  vx.strokeStyle = '#ffc040'; vx.shadowColor = '#ffb020'; vx.shadowBlur = 6;
  for (let i = 0; i < 14; i++) crack(rand(0, 512), rand(0, 512), rand(0, 6.3), 40, rand(1.5, 3.2));
  const veinT = new THREE.CanvasTexture(veinC); veinT.wrapS = veinT.wrapT = THREE.RepeatWrapping; veinT.repeat.set(5, 5); veinT.colorSpace = THREE.SRGBColorSpace;
  const mossC = document.createElement('canvas'); mossC.width = mossC.height = 256; { const m = mossC.getContext('2d'); m.fillStyle = '#1c2a16'; m.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const g = rand(0, 1); m.fillStyle = g < 0.5 ? `rgba(${40 + rand(0, 30) | 0},${70 + rand(0, 50) | 0},${30 + rand(0, 20) | 0},0.5)` : `rgba(${20 + rand(0, 20) | 0},${22 + rand(0, 16) | 0},${14 + rand(0, 10) | 0},0.6)`; m.fillRect(rand(0, 256), rand(0, 256), rand(1, 4), rand(1, 4)); } }
  const mossT = new THREE.CanvasTexture(mossC); mossT.wrapS = mossT.wrapT = THREE.RepeatWrapping; mossT.repeat.set(60, 60); mossT.colorSpace = THREE.SRGBColorSpace;
  const groundM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: mossT, roughness: 0.95, metalness: 0, emissive: 0xffb030, emissiveMap: veinT, emissiveIntensity: 0.25 });
  ref.groundM = groundM;
  mossT.repeat.set(1, 1); veinT.repeat.set(6.6 / 80, 6.6 / 80);   // the terrain's UVs are in tiles of 6.6 m
  // the clearing you walk in stays flat; outside it the ground climbs into wooded hills and ridges,
  // and to the north it falls away into the sea
  const out = (x, z) => Math.hypot(Math.max(0, -2 - x, x - 106), Math.max(0, -2 - z, z - 106));
  const hgt = (x, z) => { const o = out(x, z), hill = (fbm(x * 0.014, z * 0.014) * 34 + Math.abs(fbm(x * 0.04 + 5, z * 0.04) - 0.5) * 16) * sstep(0, 45, o);
    const bump = fbm(x * 0.3, z * 0.3, 2) * 0.12 * (1 - sstep(0, 6, o)) - 0.06; return hill + bump - sstep(-30, -95, z) * (hill + 4); };
  ref.hgt = hgt;
  forestGround(groundM, { beachZ: -40 });
  const ground = terrain(set, groundM, { cx: 52, cz: 52, w: 420, d: 420, seg: G.quality === 'low' ? 90 : 140, h: hgt });
  // the forest: huge dark trees with blue-green crowns, ferns underneath. The clearing is where the pod came down.
  { // dense: a tree every few metres. Only the landing spots and the walks between them stay open.
    const keyP = [LS.lander, LS.dig, LS.hole, LS.pod], lanes = [[LS.lander, LS.dig], [LS.dig, LS.hole], [LS.hole, LS.pod], [LS.dig, LS.pod]];
    const segD = (x, z, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a.x - dx * t, z - a.z - dz * t); };
    const open = (x, z) => keyP.some((p) => Math.hypot(p.x - x, p.z - z) < 13) || lanes.some(([a, b]) => segD(x, z, a, b) < 4.5);
    const inside = (x, z) => x > 6 && x < 98 && z > 6 && z < 98;
    forest(set, L, { x0: -80, x1: 185, z0: -60, z1: 185, n: 230, fill: 650, young: 450, hgt, clear: (x, z) => open(x, z) || (inside(x, z) && Math.random() < 0.3), collide: (x, z) => x > 4 && x < 100 && z > 4 && z < 100 }); }
  { const busy = (x, z) => [LS.lander, LS.dig, LS.pod, LS.hole].some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 100);
    const inside = (x, z) => x > 2 && x < 102 && z > 2 && z < 102;
    litter(set, { x0: -60, x1: 170, z0: -45, z1: 170, n: 260, hgt, keep: (x, z) => !busy(x, z), big: (x, z) => !inside(x, z) }); }
  // the sea, past the trees to the north: black water, slow swell
  ref.sea = sea(set, V(52, -0.4, -150), 400, 160);
  // the sky: no sun. One far star brighter than the rest, and the Cradle, a slow light crossing over.
  const sun = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff2e0 })); sun.position.set(-300, 220, -400); set.add(sun);
  ref.cradleDot = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd090 })); ref.cradleDot.position.set(200, 260, -300); set.add(ref.cradleDot);
  set.add(new THREE.HemisphereLight(0x5a8a7a, 0x10140a, 0.6));
  const moon = new THREE.DirectionalLight(0xa0c0b0, 0.6); moon.position.set(-60, 80, -40); set.add(moon);
  // the lander, floodlights on
  { const g = new THREE.Group(); g.position.copy(LS.lander); set.add(g); ref.lander = g;
    const hull = std(0xd8d8d0, { roughness: 0.5, metalness: 0.3 }), dk = std(0x2a2a2e, { metalness: 0.6 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3, 3.2, 12), hull); body.position.y = 3.4; body.castShadow = true; g.add(body);
    const top = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.8, 12), hull); top.position.y = 5.9; g.add(top);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.6, 6), dk); leg.position.set(Math.cos(a) * 3, 1.4, Math.sin(a) * 3); leg.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); g.add(leg); const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.15, 10), dk); pad.position.set(Math.cos(a) * 3.8, 0.08, Math.sin(a) * 3.8); g.add(pad); }
    box(g, 1.2, 0.12, 2.4, dk, 0, 0.9, 3.4).rotation.x = -0.4;   // ramp
    const fl = new THREE.SpotLight(0xfff0d8, 900, 60, 0.9, 0.5, 1.4); fl.position.set(0, 5.5, -2); fl.target.position.set(10, 0, -20); g.add(fl, fl.target);
    L.addCollider(LS.lander.x - 3.2, LS.lander.x + 3.2, LS.lander.z - 3.2, LS.lander.z + 3, 6); }
  // the dig site: Donut's drill rig and a ring of lamps
  { const g = new THREE.Group(); g.position.copy(LS.dig); set.add(g); ref.dig = g;
    const ylw = std(0xe8b020, { roughness: 0.5, metalness: 0.3 }), dk = std(0x2a2a2e, { metalness: 0.6, roughness: 0.4 });
    box(g, 3, 0.3, 2, dk, 0, 0.15, 0); box(g, 0.5, 4.4, 0.5, ylw, -0.8, 2.4, 0); box(g, 2.2, 0.6, 0.7, ylw, 0, 4.4, 0);
    ref.bit = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.6, 12), std(0xc0c0c0, { metalness: 0.8, roughness: 0.3 })); ref.bit.position.set(0.5, 2.2, 0); g.add(ref.bit);
    L.addCollider(LS.dig.x - 1.6, LS.dig.x + 1.6, LS.dig.z - 1.1, LS.dig.z + 1.1, 4.5);
    const lamp = new THREE.PointLight(0xfff0d0, 40, 22, 1.4); lamp.position.set(0, 5, 2); g.add(lamp); }
  // pod two: crashed sixteen years ago, half under the glass. Its beacon still blinking.
  { const pod = M.makeEscapePod().root; pod.position.set(LS.pod.x, -0.6, LS.pod.z); pod.rotation.set(0.25, -0.7, 0.35); pod.scale.setScalar(1.15); set.add(pod); ref.pod = pod;
    const bl = new THREE.PointLight(0xff3020, 0, 18, 1.4); bl.position.set(LS.pod.x, 3, LS.pod.z); set.add(bl); ref.beacon = bl;
    let t = 0; track((dt) => { t += dt; bl.intensity = (t % 1.6) < 0.2 ? 30 : 0; });
    L.addCollider(LS.pod.x - 2.2, LS.pod.x + 2.2, LS.pod.z - 2.2, LS.pod.z + 2.2, 3);
    // furrow it dug coming in
    const fur = new THREE.Mesh(new THREE.PlaneGeometry(4, 40), new THREE.MeshStandardMaterial({ color: 0x15100a, roughness: 1 })); fur.rotation.set(-PI / 2, 0, 0.7); fur.position.set(LS.pod.x + 12, 0.02, LS.pod.z + 14); set.add(fur); }
  // the gold veins breathe: ref.veins (0 asleep .. 1 awake)
  let vt = 0;
  track((dt) => { vt += dt; const w = ref.veins; groundM.emissiveIntensity = 0.22 + w * 1.4 + Math.sin(vt * (0.6 + w * 5)) * (0.06 + w * 0.4); });
  return ref;
}

// ---------------------------------------------------------------------
// THE CAVERN. Black glass vault under the dig site. At the far end: the Mother.
// Pillars ('#' cells) block her line of sight, so you go pillar to pillar.
// ---------------------------------------------------------------------
const CV_ROWS = [
  '##################',
  '##################',
  '#.....#..........#',
  '#................#',
  '#...#....#...#...#',
  '#................#',
  '#.#....#.....#...#',
  '#................#',
  '#.....#....#.....#',
  '#................#',
  '#..#....#.....#..#',
  '#................#',
  '#................#',
  '##################',
];
export const CV = { start: V(36, 0, 50), exit: V(66, 0, 10), mother: V(30, 0, -14), winch: V(10, 0, 46), shaft: V(66, 0, 10) };
export function cavernWorld() {
  G.outside = true;
  const ref = {};
  G.scene.background = new THREE.Color(0x030203); G.scene.fog = new THREE.FogExp2(0x0a0604, 0.015);
  const L = new Level({ rows: CV_ROWS, style: 'void', S: 4, H: 22 }); G.level = L; G.world.add(L.root);
  const set = new THREE.Group(); G.world.add(set); ref.set = set;
  // ===== A CAVE UNDER THE FOREST: limestone, dripping, the forest's roots coming down through the roof =====
  G.scene.background = new THREE.Color(0x050706); G.scene.fog = new THREE.FogExp2(0x0b100d, 0.021);
  const lo = G.quality === 'low';
  const rockM = new THREE.MeshStandardMaterial({ color: 0x4a443c, roughness: 0.6, metalness: 0.05 });
  if (photoOn(rockM, 'fo_rock2', 1, 1, { normal: 2.4 })) rockM.color.setHex(0x8a7e70);
  const rockM2 = rockM.clone(); if (photoOn(rockM2, 'fo_rock', 1, 1, { normal: 2.4 })) rockM2.color.setHex(0x8a8276);
  const barkM = new THREE.MeshStandardMaterial({ color: 0x3a2c20, roughness: 0.9 }); if (photoOn(barkM, 'fo_bark', 1, 1, { normal: 1.8 })) barkM.color.setHex(0x6a5a4a);
  const lump = (g, amt, f = 0.9) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = fbm(x * f + 7, z * f + y * 0.7, 3) - 0.5; const r = Math.hypot(x, z) || 1; p.setX(i, x + x / r * n * amt); p.setZ(i, z + z / r * n * amt); } g.computeVertexNormals(); return g; };
  const wuv = (g, tile) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) / tile, p.getY(i) / tile); return g; };
  // the floor: wet mud and grit, uneven
  const floorM = new THREE.MeshStandardMaterial({ color: 0x3a3028, roughness: 0.75 });
  if (photoOn(floorM, 'fo_mud', 1, 1, { normal: 2 })) floorM.color.setHex(0x7a6a5a);
  terrain(set, floorM, { cx: 36, cz: 20, w: 160, d: 160, seg: lo ? 60 : 96, h: (x, z) => (fbm(x * 0.22, z * 0.22, 3) - 0.5) * 0.3, tile: 5 });
  // the roof: a low lumpy vault of rock, folded and bulging, nothing smooth about it
  const domeY = (x, z) => -4 + 0.42 * Math.sqrt(Math.max(0, 70 * 70 - (x - 36) ** 2 - (z - 10) ** 2));
  { const g = new THREE.SphereGeometry(70, lo ? 48 : 72, lo ? 18 : 26, 0, PI * 2, 0, PI / 2), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), n = fbm(v.x * 0.06 + 3, v.z * 0.06 + v.y * 0.05, 4), rid = Math.abs(fbm(v.x * 0.15, v.z * 0.15 + 9, 2) - 0.5); v.multiplyScalar(1 - (n - 0.5) * 0.16 - rid * 0.06); p.setXYZ(i, v.x, v.y, v.z); uv.setXY(i, (v.x + v.z) / 9, v.y / 9); }
    g.computeVertexNormals(); const dome = new THREE.Mesh(g, rockM.clone()); dome.material.side = THREE.BackSide; dome.position.set(36, -4, 10); dome.scale.set(1, 0.42, 1); set.add(dome); }
  // columns: where the grid says so. Flowstone, thick at the floor and the roof, some of them strangled by tree roots
  const pg = [], pg2 = [], wrap = [], cols = [];
  for (let cz = 0; cz < L.D; cz++) for (let cx = 0; cx < L.W; cx++) {
    if (L.type(cx, cz) !== '#' || cz < 2 || cz >= L.D - 1 || cx === 0 || cx === L.W - 1) continue;
    const x = (cx + 0.5) * 4, z = (cz + 0.5) * 4, top = domeY(x, z) + 2, r = rand(1.1, 1.5);
    const g = new THREE.CylinderGeometry(r, r, top, lo ? 10 : 14, lo ? 10 : 16, true); g.translate(0, top / 2, 0);
    { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), f = y / top, flare = 1 + 1.3 * Math.max(0, 1 - f * 6) ** 2 + 1.6 * Math.max(0, f * 3 - 2) ** 2; p.setX(i, p.getX(i) * flare); p.setZ(i, p.getZ(i) * flare); } }
    lump(g, 1.4, 0.7); wuv(g, 5); g.translate(x, 0, z); (Math.random() < 0.5 ? pg : pg2).push(g); cols.push([x, z, r]);
    if (Math.random() < 0.55) for (let k = 0; k < 4; k++) {   // roots from the trees above, spiralling down the rock and splaying over the floor
      const a0 = rand(0, PI * 2), turns = rand(0.4, 1.1), R = r * 1.05, pts = [];
      for (let q = 0; q <= 16; q++) { const f = q / 16, y = top * (1 - f), a = a0 + f * turns * PI * 2, fl = 1 + 1.3 * Math.max(0, 1 - (1 - f) * 6) ** 2; pts.push(V(x + Math.cos(a) * R * fl, y, z + Math.sin(a) * R * fl)); }
      const end = pts[pts.length - 1]; pts.push(V(end.x + Math.cos(a0) * 2.5, 0.05, end.z + Math.sin(a0) * 2.5));
      const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), lo ? 20 : 36, rand(0.08, 0.2), 5); wrap.push(t);
    }
  }
  if (pg.length) set.add(new THREE.Mesh(mergeGeometries(pg), rockM)); if (pg2.length) set.add(new THREE.Mesh(mergeGeometries(pg2), rockM2));
  // stalactites from the roof, stalagmites up from the floor near the walls and the columns
  { const sg = [], mg = [];
    for (let i = 0; i < (lo ? 160 : 280); i++) {
      const x = rand(-20, 92), z = rand(-40, 60); if ((x - 36) ** 2 + (z - 10) ** 2 > 64 * 64) continue;
      const len = rand(1, 2) * (Math.random() < 0.2 ? 4 : 1.6), r = len * rand(0.1, 0.2), g = new THREE.ConeGeometry(r, len, 7, 4); g.rotateX(PI); lump(g, r * 0.5, 2.5);
      g.translate(x, domeY(x, z) - len / 2 + 0.6, z); sg.push(g);
    }
    const nearCol = (x, z) => cols.some(([cx, cz]) => Math.hypot(cx - x, cz - z) < 6);
    for (let i = 0; i < (lo ? 70 : 130); i++) {
      const x = rand(0, 72), z = rand(4, 56), edge = x < 6 || x > 66 || z < 8 || z > 52; if (!edge && !nearCol(x, z)) continue;
      const h = rand(0.4, 2.6), g = new THREE.ConeGeometry(h * rand(0.25, 0.4), h, 7, 3); lump(g, h * 0.12, 2); g.translate(x, h / 2 - 0.05, z); mg.push(g);
    }
    for (const gs of [sg, mg]) if (gs.length) { gs.forEach((g) => wuv(g, 4)); set.add(new THREE.Mesh(mergeGeometries(gs), rockM)); } }
  // roots hanging down through the roof, thin and long, swaying a little
  { const hg = [];
    for (let i = 0; i < (lo ? 110 : 200); i++) {
      const x = rand(-6, 78), z = rand(-20, 58); if ((x - 36) ** 2 + (z - 10) ** 2 > 60 * 60) continue;
      const top = domeY(x, z) + 0.5, len = rand(2, Math.min(top - 1.5, Math.random() < 0.3 ? 16 : 7)), pts = [];
      for (let q = 0; q <= 6; q++) { const f = q / 6; pts.push(V(x + Math.sin(f * 3 + i) * 0.4 * f, top - len * f, z + Math.cos(f * 2.3 + i) * 0.4 * f)); }
      hg.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, rand(0.02, 0.09), 4));
    }
    const rootsM = barkM.clone(); rootsM.color.multiplyScalar(0.7);
    set.add(new THREE.Mesh(mergeGeometries(hg.concat(wrap)), rootsM)); }
  // the sinkholes: where the forest floor fell in. Grey daylight comes down in shafts, with dust and needles drifting in it
  ref.holes = [V(22, 0, 38), V(50, 0, 30), V(34, 0, 16)];
  { const beamM = new THREE.MeshBasicMaterial({ color: 0xa8c0b0, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const skyM = new THREE.MeshBasicMaterial({ color: 0x4a5a50, fog: false });
    const moundM = new THREE.MeshStandardMaterial({ color: 0x3a3a24, roughness: 0.95 }); if (photoOn(moundM, 'fo_needles_floor', 3, 3, { normal: 1.6 })) moundM.color.setHex(0x8a8a6a);
    const dust = [];
    for (const h of ref.holes) {
      const y = domeY(h.x, h.z), rad = rand(3, 4.2);
      const sky = new THREE.Mesh(new THREE.CircleGeometry(rad * 0.8, 16), skyM); sky.rotation.x = PI / 2; sky.position.set(h.x, y - 0.4, h.z); set.add(sky);
      const sl = new THREE.SpotLight(0xb8d0c0, 520, y + 8, Math.atan(rad * 1.6 / y), 0.6, 1.2); sl.position.set(h.x, y, h.z); sl.target.position.set(h.x, 0, h.z); set.add(sl, sl.target);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.9, rad * 1.8, y, 20, 1, true), beamM); beam.position.set(h.x, y / 2, h.z); set.add(beam);
      const mound = new THREE.Mesh(new THREE.SphereGeometry(rad * 1.3, 18, 8, 0, PI * 2, 0, PI / 2), moundM); mound.scale.y = 0.22; mound.position.set(h.x, -0.1, h.z); set.add(mound);
      for (let i = 0; i < 70; i++) dust.push(h.x + rand(-rad, rad), rand(0, y), h.z + rand(-rad, rad));
    }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dust, 3));
    const pts = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xd8e0d0, size: 0.06, transparent: true, opacity: 0.7, depthWrite: false }));
    set.add(pts);
    track((dt) => { const p = dg.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * (0.25 + (i % 5) * 0.08); if (y < 0) y = 18; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(G.time * 0.6 + i) * dt * 0.05); } p.needsUpdate = true; }); }
  // what fell in with the floor: boulders, branches, logs, cones
  { const lane = (x, z) => Math.abs(x - 50) < 2.5 && z > 20 && z < 52;
    litter(set, { x0: 2, x1: 70, z0: 4, z1: 56, n: lo ? 90 : 150, keep: (x, z) => !lane(x, z) && Math.hypot(x - CV.start.x, z - CV.start.z) > 3, big: (x, z) => x < 8 || x > 64 || z < 8 || ref.holes.some((h) => Math.hypot(h.x - x, h.z - z) < 6) }); }
  // the back wall fades into the Mother; bones and old suits in the drifts
  const boneM = std(0xd8ccb0, { roughness: 0.7 });
  const bg = []; for (let i = 0; i < 60; i++) { const g = new THREE.CapsuleGeometry(0.05, rand(0.3, 0.9), 3, 6); g.rotateZ(PI / 2); g.rotateY(rand(0, 6)); g.translate(rand(6, 66), 0.06, rand(10, 52)); bg.push(g); }
  set.add(new THREE.Mesh(mergeGeometries(bg), boneM));
  // the shaft up and out (where the rope hangs)
  { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 22, 5), std(0xc8a060)); r.position.set(CV.exit.x, 11, CV.exit.z); set.add(r);
    const shaftL = new THREE.SpotLight(0xd0d8ff, 300, 30, 0.35, 0.6, 1.2); shaftL.position.set(CV.exit.x, 22, CV.exit.z); shaftL.target.position.set(CV.exit.x, 0, CV.exit.z); set.add(shaftL, shaftL.target); ref.shaftL = shaftL; }
  set.add(new THREE.HemisphereLight(0x3a4a44, 0x0a0806, 0.32));
  // the Mother
  const mo = makeMother(); mo.root.position.set(CV.mother.x, 0, CV.mother.z - 2); mo.size = 14; mo.root.scale.setScalar(14); set.add(mo.root); ref.mother = mo;   // leviathan: she fills the back of the cavern
  { const rim = new THREE.SpotLight(0xb8c8ff, 260, 90, 0.7, 0.8, 1.1); rim.position.set(CV.mother.x + 10, 40, CV.mother.z + 30); rim.target = mo.root; set.add(rim); }
  mo.gazeMinZ = 8.6; set.add(mo.gaze.root); G.caveRef = ref;
  // whenever she's near, you hear her: the wet rumble swells and the death song comes in
  track((dt) => { mo.update(dt); const P = G.player.pos, h = mo.root.position, S = mo.size, d = Math.hypot(P.x - h.x, P.z - h.z); A.monsterNear(clamp(1 - (d - 2.5 * S) / (5 * S + 8), 0, 1)); });
  return ref;
}

// ---------------------------------------------------------------------
// THE MOTHER. What makes the kies. Built for this game: a cathedral-sized mass of pale flesh that breathes,
// a keyhole for a mouth ringed in teeth with gold light down its throat, too many thin arms holding her
// children, human eyes all over her that follow you, and the faces of everyone she ever copied
// pushing out through her skin. Cords from the roof, kies hanging off them like fruit.
// ---------------------------------------------------------------------
function noise3(x, y, z) {   // cheap smooth-ish noise from sines (no tables, deterministic)
  return Math.sin(x * 1.7 + Math.sin(z * 1.3)) * 0.5 + Math.sin(y * 2.3 + Math.cos(x * 1.1)) * 0.35 + Math.sin(z * 2.9 + y * 1.4) * 0.25 + Math.sin((x + y + z) * 4.1) * 0.1;
}
// ---------------------------------------------------------------------
// CASE'S BASEMENT, 2026/2027. Three monitors, a ring light, red string on the wall.
// ---------------------------------------------------------------------
const BS_ROWS = ['#######', '#.....#', '#.....#', '#######'];
export function basementWorld() {
  const ref = {};
  G.scene.background = new THREE.Color(0x020203); G.scene.fog = new THREE.FogExp2(0x060508, 0.04);
  const L = new Level({ rows: BS_ROWS, style: 'void', S: 4, H: 2.5 }); G.level = L; G.world.add(L.root);
  const set = new THREE.Group(); G.world.add(set); ref.set = set;
  const brick = ctex(256, 128, (x, w, h) => { x.fillStyle = '#4a4440'; x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let i = 0; i < 5; i++) { x.fillStyle = `rgb(${86 + (r * i * 7) % 20},${70 + (i * 5) % 14},${62})`; x.fillRect(i * 52 + (r % 2) * 26, r * 16 + 1, 50, 14); } });
  const conc = ctex(128, 128, (x, w, h) => { x.fillStyle = '#3e3c3a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(0,0,0,${rand(0.05, 0.2)})`; x.fillRect(rand(0, w), rand(0, h), 3, 3); } });
  { const bw = std(0xffffff, { map: rep(brick, 1, 1), side: THREE.DoubleSide }); photoOn(bw, 'basement_wall', 1.6, 1, { normal: 1.3 });
    shell(L, [std(0xffffff, { map: rep(conc, 3, 3) }), bw, std(0x2a2826)], () => ({ floor: 0, wall: 1, ceil: 2 })); }
  // the desk and the rig
  const dk = std(0x1a1a1c, { roughness: 0.5 });
  box(set, 2.6, 0.06, 0.9, dk, 14, 0.76, 5); for (const dx of [-1.2, 1.2]) box(set, 0.06, 0.74, 0.8, dk, 14 + dx, 0.37, 5);
  L.addCollider(12.6, 15.4, 4.4, 5.6, 0.9);
  ref.mons = [-0.85, 0, 0.85].map((dx, i) => makeTV(set, 0.78, 0.46, V(14 + dx, 1.12, 4.62), dx * -0.35, { res: [192, 112], power: 1.4, light: i === 1 ? 0xb48cff : 0x8ab0ff }));
  ref.mons.forEach((m) => { m.draw = (x, w, h) => staticFrame(x, w, h); });
  // the chair
  const ch = M.makeSeat(); ch.position.set(14, 0, 6.2); ch.rotation.y = PI; ch.scale.setScalar(0.85); set.add(ch);
  // ring light
  { const r = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 24), new THREE.MeshBasicMaterial({ color: 0xfff6e8 })); r.position.set(15.6, 1.55, 5.2); r.rotation.y = -0.6; set.add(r); const rl = new THREE.PointLight(0xfff0e0, 3, 6, 1.6); rl.position.copy(r.position); set.add(rl); }
  // the wall: red string, photos, "THE KIES ARE REAL"
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.6), new THREE.MeshBasicMaterial({ map: ctex(512, 228, (x, w, h) => {
    x.fillStyle = '#b89a6a'; x.fillRect(0, 0, w, h);
    const pins = []; for (let i = 0; i < 14; i++) { const px = 20 + (i * 97) % (w - 80), py = 20 + (i * 53) % (h - 70); pins.push([px + 30, py + 20]); x.fillStyle = i % 3 ? '#f4f0e8' : '#e8e0a0'; x.fillRect(px, py, 60, 44); x.fillStyle = '#222'; x.font = '9px monospace'; x.fillText(['POD 2', 'MATEO', 'O-9', 'DARREN', 'BEACON', '08:41', 'J.B.?', 'KIES', 'NASA?', '1987?', 'EUROPA', 'HELLO?', 'LOCKSMITH', 'FORREST'][i], px + 4, py + 30); }
    x.strokeStyle = '#c01010'; x.lineWidth = 2; x.beginPath(); pins.forEach(([px, py], i) => { if (i) x.lineTo(px, py); else x.moveTo(px, py); }); x.lineTo(pins[3][0], pins[3][1]); x.lineTo(pins[9][0], pins[9][1]); x.stroke();
    x.fillStyle = '#c01010'; x.font = 'bold 26px sans-serif'; x.fillText('THE KIES ARE REAL', w * 0.28, h - 14);
  }) })); board.position.set(10, 1.45, 4.03); set.add(board);
  // a bed, a mini fridge, empty bottles
  box(set, 1.1, 0.45, 2.1, std(0x3a3a5a, { roughness: 1 }), 5.2, 0.23, 9.6); L.addCollider(4.6, 5.8, 8.5, 10.7, 0.5);
  box(set, 0.6, 0.85, 0.6, std(0xe8e8e8), 22.8, 0.43, 4.8); L.addCollider(22.4, 23.2, 4.4, 5.2, 0.9);
  const bulb = new THREE.PointLight(0xffc890, 4, 9, 1.6); bulb.position.set(10, 2.2, 8); set.add(bulb); ref.bulb = bulb;
  set.add(new THREE.HemisphereLight(0x404860, 0x100c08, 0.2));
  ref.phone = V(13.2, 0.82, 4.8); ref.desk = V(14, 0, 6.3);
  return ref;
}

// ---------------------------------------------------------------------
// GROOM LAKE-ish. The quarantine facility, November 2027. White corridors, glass rooms, a lab.
//   enter at the loading dock (south-west), sneak through the corridors, the observation room looks into
//   three glass cells (Nick, Kai, Fair), the lab is east.
// ---------------------------------------------------------------------
const QF_ROWS = [
  '####################',
  '#....#....#....#...#',
  '#....#....#....#...#',
  '#....#....#....##.##',
  '#..................#',
  '#.######..######.###',
  '#.#....#..#....#...#',
  '#.#....#..#....#...#',
  '#.###.##..###.##...#',
  '#..................#',
  '####################',
];
export const QF = { dock: V(6, 0, 38), cellN: V(12, 0, 8), cellK: V(32, 0, 8), cellF: V(52, 0, 8), obs: V(32, 0, 14), labDoor: V(70, 0, 14), lab: V(70, 0, 8), tray: V(70.4, 0.93, 6), office: V(20, 0, 28), officeDoor: V(22, 0, 34), mid: V(36, 0, 28), store: V(70, 0, 30) };
export function facilityWorld() {
  const ref = {};
  G.scene.background = new THREE.Color(0x020203); G.scene.fog = new THREE.Fog(0x0a0c0e, 20, 70);
  const L = new Level({ rows: QF_ROWS, style: 'void', S: 4, H: 3 }); G.level = L; G.world.add(L.root);
  const set = new THREE.Group(); G.world.add(set); ref.set = set;
  const tile = ctex(128, 128, (x, w, h) => { x.fillStyle = '#dfe3e5'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b8c0c4'; x.lineWidth = 2; x.strokeRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,0.04)'; for (let i = 0; i < 80; i++) x.fillRect(rand(0, w), rand(0, h), 4, 4); });
  const wall = ctex(128, 128, (x, w, h) => { x.fillStyle = '#e8ecee'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a6a9a'; x.fillRect(0, h * 0.62, w, 6); x.fillStyle = '#c8d0d4'; x.fillRect(0, h * 0.9, w, h * 0.1); });
  shell(L, [std(0xffffff, { map: rep(tile, 2, 2), roughness: 0.35 }), std(0xffffff, { map: rep(wall, 1, 1), side: THREE.DoubleSide }), std(0xd8dcde, { emissive: 0x181a1c })], () => ({ floor: 0, wall: 1, ceil: 2 }));
  // glass fronts on the three cells, and the people behind them
  const glassM = new THREE.MeshStandardMaterial({ color: 0xbfe0f0, transparent: true, opacity: 0.18, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false });
  for (const x of [12, 32, 52]) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(16, 3), glassM); g.position.set(x, 1.5, 12); set.add(g); L.addCollider(x - 8, x + 8, 11.85, 12.15, 3);
    box(set, 16, 0.12, 0.12, std(0x8a9298, { metalness: 0.6 }), x, 2.94, 12, 0, false); box(set, 16, 0.5, 0.14, std(0xc8d0d4), x, 0.25, 12, 0, false);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.28), new THREE.MeshBasicMaterial({ map: TX.signTex(x === 12 ? 'Q-1 · N. EH 30' : x === 32 ? 'Q-2 · K. CENAT' : 'Q-3 · "FAIR"', '#2a6a9a'), transparent: true })); sg.position.set(x, 2.6, 12.1); set.add(sg);
    box(set, 2, 0.5, 0.9, std(0xf0f0f0), x - 4, 0.25, 6); L.addCollider(x - 5, x - 3, 5.5, 6.5, 0.6);   // a cot
  }
  // the lab: benches, a tray under a lamp, and on the tray the one key that never changed
  const steel = std(0xc8ccd0, { metalness: 0.6, roughness: 0.3 });
  box(set, 3.2, 0.9, 1, steel, 70, 0.45, 6); L.addCollider(68.4, 71.6, 5.5, 6.5, 1);
  box(set, 3.2, 0.9, 1, steel, 70, 0.45, 10); L.addCollider(68.4, 71.6, 9.5, 10.5, 1);
  box(set, 0.5, 0.02, 0.35, std(0xe8e8e8, { metalness: 0.4 }), 70.4, 0.91, 6, 0, false);
  ref.plainKey = plainKey(); ref.plainKey.position.copy(QF.tray); set.add(ref.plainKey);
  { const lp = new THREE.SpotLight(0xffffff, 120, 8, 0.5, 0.4, 1.2); lp.position.set(70.4, 2.9, 6); lp.target.position.set(70.4, 0, 6); set.add(lp, lp.target); }
  // the office: monitors, the PA, Kai's stream on a wall screen
  box(set, 2.4, 0.06, 0.8, std(0x2a2a2e), 20, 0.76, 25.4); L.addCollider(18.8, 21.2, 25, 25.8, 0.9);
  ref.wallTV = makeTV(set, 3.2, 1.8, V(20, 1.75, 24.06), 0, { res: [256, 144], power: 3 });
  ref.wallTV.draw = (x, w, h) => staticFrame(x, w, h);
  for (const [x, z] of [[12, 18], [32, 18], [52, 18], [12, 8], [32, 8], [52, 8], [70, 8], [20, 28], [52, 28], [36, 28], [70, 30], [10, 38], [36, 38], [62, 38]]) { const p = new THREE.PointLight(0xe8f4ff, 8, 12, 1.5); p.position.set(x, 2.8, z); set.add(p); }
  set.add(new THREE.HemisphereLight(0xe0e8f0, 0x202428, 0.35));
  return ref;
}
// the one key that never changed: plain brass, no face, no teeth that move. A house key.
export function plainKey() {
  const m = std(0xb8904a, { metalness: 0.85, roughness: 0.3 });
  const g = new THREE.Group();
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.014, 8, 20), m); bow.rotation.x = PI / 2; g.add(bow);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.006, 0.12), m); blade.position.z = 0.09; g.add(blade);
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.012), m); t.position.set(0.012 + (i % 2) * 0.004, 0, 0.06 + i * 0.024); g.add(t); }
  g.scale.setScalar(1.6);
  return g;
}
