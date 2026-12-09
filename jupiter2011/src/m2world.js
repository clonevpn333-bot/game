// Mission 2 worlds: the Cradle (a slow, homely ring ship), LOCKSMITH (the black glass planet),
// the cavern where the Mother lives, Case's basement, and the quarantine facility back on Earth.
import { THREE, G, rand, clamp } from './core.js';
import * as M from './models.js';
import * as TX from './textures.js';
import { Level } from './level.js';
import { blockHead } from './blockhead.js';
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
export function shell(L, mats, zone = () => ({ floor: 0, wall: 1, ceil: 2 }), { ceil = true } = {}) {
  const S = L.S, H = L.H, buckets = new Map();
  const put = (mi, g) => { if (!buckets.has(mi)) buckets.set(mi, []); buckets.get(mi).push(g); };
  const open = (cx, cz) => { const t = L.type(cx, cz); return t === '.' || t === 'd'; };
  for (let cz = 0; cz < L.D; cz++) for (let cx = 0; cx < L.W; cx++) {
    if (!open(cx, cz)) continue;
    const z = zone(cx, cz), x0 = cx * S, z0 = cz * S;
    const f = new THREE.PlaneGeometry(S, S); f.rotateX(-PI / 2); f.translate(x0 + S / 2, 0, z0 + S / 2); put(z.floor, f);
    if (ceil && z.ceil != null) { const c = new THREE.PlaneGeometry(S, S); c.rotateX(PI / 2); c.translate(x0 + S / 2, H, z0 + S / 2); put(z.ceil, c); }
    for (const [dx, dz, ry, ox, oz] of [[0, -1, 0, S / 2, 0], [0, 1, PI, S / 2, S], [-1, 0, PI / 2, 0, S / 2], [1, 0, -PI / 2, S, S / 2]]) {
      if (open(cx + dx, cz + dz)) continue;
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
  '#################',
  '#...#...#...#...#',
  '#...#...#...#...#',
  '##.###.###.###.##',
  '#...............#',
  '##.###.###.###.##',
  '#...#...#...#...#',
  '#...#...#...#...#',
  '#################',
];
export const CR = {
  den: V(10, 0, 8), galley: V(26, 0, 8), cryo: V(42, 0, 8), med: V(58, 0, 8),
  bridge: V(10, 0, 28), drill: V(26, 0, 28), bunks: V(42, 0, 28), stores: V(58, 0, 28),
  ring: (x) => V(x, 0, 18), tv: V(10, 1.75, 4.1), freezer: V(62.4, 0, 28),
};
export function cradleWorld() {
  const ref = { screens: [], lamps: [] };
  G.scene.background = new THREE.Color(0x05060a); G.scene.fog = new THREE.Fog(0x1a1612, 30, 120);
  const L = new Level({ rows: CR_ROWS, style: 'void', S: 4, H: 3.2 }); G.level = L; G.world.add(L.root);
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
  ref.mats = mats;
  shell(L, mats, (cx, cz) => {
    if (cz === 4 || cz === 3 || cz === 5) return { floor: 0, wall: 1, ceil: 2 };
    if (cz < 3 && (cx > 8 && cx < 16)) return { floor: 4, wall: 1, ceil: 2 };   // cryo + med
    if (cz > 5 && cx < 4) return { floor: 5, wall: 1, ceil: 2 };                 // bridge
    if (cz > 5 && cx > 12) return { floor: 4, wall: 1, ceil: 2 };                // stores
    return { floor: 3, wall: 1, ceil: 2 };
  });
  // ---- the ring keeps going: past the glass at each end the floor curves up and over
  const R = 34, z0 = 16, z1 = 20, H = 3.2;
  const ringFloor = std(0xffffff, { map: rep(wood.clone(), 1, 1), side: THREE.DoubleSide }); ringFloor.map.repeat.set(1, 1);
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
  for (let x = 8; x <= 60; x += 13) { const p = new THREE.PointLight(0xffe2b8, 14, 16, 1.4); p.position.set(x, 2.9, 18); set.add(p); ref.lamps.push(p); }
  for (const c of [CR.den, CR.galley, CR.cryo, CR.med, CR.bridge, CR.drill, CR.bunks, CR.stores]) { const p = new THREE.PointLight(c === CR.cryo || c === CR.med || c === CR.stores ? 0xdff0ff : 0xffd6a0, 11, 13, 1.4); p.position.set(c.x, 2.8, c.z); set.add(p); ref.lamps.push(p); }
  set.add(new THREE.HemisphereLight(0xfff0dc, 0x2a2018, 0.55));
  // ---- the DEN: two couches, a rug, a TV the size of a wall
  const fab = std(0x7a5a48, { roughness: 0.95 }), fab2 = std(0x5a6a7a, { roughness: 0.95 });
  const couch = (x, z, ry, m) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; set.add(g); box(g, 2.6, 0.45, 0.95, m, 0, 0.25, 0); box(g, 2.6, 0.55, 0.25, m, 0, 0.72, 0.42); box(g, 0.25, 0.35, 0.95, m, -1.3, 0.55, 0); box(g, 0.25, 0.35, 0.95, m, 1.3, 0.55, 0); L.colliderFor(g, 2.8, 1.1, 0.9); return g; };
  couch(10, 10.4, 0, fab); couch(5.4, 8, -PI / 2, fab2); couch(14.6, 8, PI / 2, fab2);
  ref.seats = [V(9.2, 0, 10.2), V(10.8, 0, 10.2), V(5.6, 0, 7.4), V(5.6, 0, 8.8), V(14.4, 0, 8)];
  { const rug = new THREE.Mesh(new THREE.CircleGeometry(2, 32), std(0x8a3a2a, { roughness: 1 })); rug.rotation.x = -PI / 2; rug.position.set(10, 0.01, 8.2); set.add(rug); }
  box(set, 1.2, 0.4, 0.6, std(0x6a4a30), 10, 0.2, 8.2); L.addCollider(9.4, 10.6, 7.9, 8.5, 0.4);
  ref.tv = makeTV(set, 6.2, 2.6, CR.tv, 0, { res: [320, 136], power: 5, light: 0xbfd0ff });
  ref.tv.draw = (x, w, h, t) => { x.drawImage(earthScreenTex.cache || (earthScreenTex.cache = earthScreenTex(7).userData.canvas), 0, 0, w, h); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, h - 22, w, 22); x.fillStyle = '#fff'; x.font = 'bold 12px monospace'; x.fillText('NANNY · EARTH, LIVE(ISH) · ' + (100 + (t | 0) % 60) + ' DAYS OF SUNSETS', 8, h - 8); };
  // ---- the GALLEY: counters, a stove, a table for nine
  const steel = std(0xc8ccd0, { roughness: 0.35, metalness: 0.6 }), wd = std(0x8a6444);
  box(set, 7.4, 0.95, 0.8, steel, 26, 0.48, 4.5); L.addCollider(22.3, 29.7, 4, 5, 1);
  box(set, 1.2, 0.08, 0.7, std(0x1a1a1a), 24, 0.98, 4.5);
  ref.pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.25, 16), steel); ref.pot.position.set(24, 1.13, 4.5); set.add(ref.pot);
  box(set, 3.4, 0.08, 1.2, wd, 26, 0.76, 8.6); L.addCollider(24.3, 27.7, 8, 9.2, 0.8);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) box(set, 0.4, 0.45, 0.4, wd, 24.6 + i * 0.95, 0.23, 8.6 + s * 0.9);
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
  { const win = new THREE.Mesh(new THREE.PlaneGeometry(10, 2), new THREE.MeshBasicMaterial({ color: 0x000004 })); win.position.set(10, 1.6, 31.96); win.rotation.y = PI; set.add(win);
    const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 600 }, (_, i) => (i % 3 === 0 ? rand(-5, 5) : i % 3 === 1 ? rand(-1, 1) : 0)), 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 0.03 })); stars.position.set(10, 1.6, 31.9); set.add(stars); ref.bridgeStars = stars; }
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
  ref.freezer = box(set, 0.2, 2.4, 1.6, std(0xdfe8ef, { metalness: 0.6, roughness: 0.25 }), 63.9, 1.2, 26.4, 0);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshBasicMaterial({ map: TX.signTex('FREEZER  -18°C', '#9fd8ff'), transparent: true })); fl.position.set(63.78, 2.2, 26.4); fl.rotation.y = -PI / 2; set.add(fl);
  // signs over the doorways
  const sign = (t, x, z, ry) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.28), new THREE.MeshBasicMaterial({ map: TX.signTex(t, '#e8b878'), transparent: true })); s.position.set(x, 2.85, z); s.rotation.y = ry; set.add(s); };
  sign('THE DEN', 10, 16.02, 0); sign('GALLEY', 26, 16.02, 0); sign('CRYO', 42, 16.02, 0); sign('MED', 58, 16.02, 0);
  sign('BRIDGE', 10, 19.98, PI); sign('DRILL BAY', 26, 19.98, PI); sign('BUNKS', 42, 19.98, PI); sign('STORES', 58, 19.98, PI);
  return ref;
}

// ---------------------------------------------------------------------
// LOCKSMITH. A rogue planet, no sun, black glass to the horizon with gold running through it.
// The gold is asleep.
// ---------------------------------------------------------------------
const LS_ROWS = (() => {
  const W = 26, D = 26, rows = [];
  for (let z = 0; z < D; z++) { let r = ''; for (let x = 0; x < W; x++) r += x === 0 || z === 0 || x === W - 1 || z === D - 1 ? '#' : '.'; rows.push(r); }
  return rows;
})();
export const LS = { lander: V(40, 0, 88), dig: V(56, 0, 64), pod: V(76, 0, 30), hole: V(66, 0, 46) };
export function planetWorld() {
  const ref = { veins: 0 };
  G.scene.background = new THREE.Color(0x020205); G.scene.fog = new THREE.FogExp2(0x05040a, 0.014);
  const L = new Level({ rows: LS_ROWS, style: 'void', S: 4, H: 30 }); G.level = L; G.world.add(L.root);
  const set = new THREE.Group(); G.world.add(set); ref.set = set;
  const stars = TX.starField(2200, 700); G.world.add(stars);
  // the ground: black glass, cracked, gold in the cracks
  const veinC = document.createElement('canvas'); veinC.width = veinC.height = 512; const vx = veinC.getContext('2d');
  vx.fillStyle = '#000'; vx.fillRect(0, 0, 512, 512);
  const crack = (x, y, a, len, w) => { vx.lineWidth = w; vx.beginPath(); vx.moveTo(x, y); for (let i = 0; i < len; i++) { a += rand(-0.5, 0.5); x += Math.cos(a) * 9; y += Math.sin(a) * 9; vx.lineTo(x, y); if (w > 1.2 && Math.random() < 0.08) crack(x, y, a + rand(-1.2, 1.2), len * 0.5, w * 0.6); } vx.stroke(); };
  vx.strokeStyle = '#ffc040'; vx.shadowColor = '#ffb020'; vx.shadowBlur = 6;
  for (let i = 0; i < 14; i++) crack(rand(0, 512), rand(0, 512), rand(0, 6.3), 40, rand(1.5, 3.2));
  const veinT = new THREE.CanvasTexture(veinC); veinT.wrapS = veinT.wrapT = THREE.RepeatWrapping; veinT.repeat.set(5, 5); veinT.colorSpace = THREE.SRGBColorSpace;
  const groundM = new THREE.MeshStandardMaterial({ color: 0x0b0b10, roughness: 0.12, metalness: 0.55, emissive: 0xffb030, emissiveMap: veinT, emissiveIntensity: 0.25 });
  ref.groundM = groundM;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 1, 1), groundM); ground.rotation.x = -PI / 2; ground.position.set(52, 0, 52); ground.receiveShadow = true; set.add(ground);
  // glass shards: black, sharp, everywhere
  const shardG = []; const shardM = new THREE.MeshStandardMaterial({ color: 0x08080c, roughness: 0.08, metalness: 0.7 });
  for (let i = 0; i < 90; i++) {
    const g = new THREE.OctahedronGeometry(1, 0); const sx = rand(0.4, 1.4), sy = rand(1, 5), sz = rand(0.4, 1.2); g.scale(sx, sy, sz); g.rotateZ(rand(-0.5, 0.5)); g.rotateX(rand(-0.4, 0.4)); g.rotateY(rand(0, 6));
    let x, z; do { x = rand(-60, 160); z = rand(-60, 160); } while (x > 2 && x < 102 && z > 2 && z < 102 && (Math.random() < 0.85));
    g.translate(x, sy * 0.4, z); shardG.push(g);
    if (x > 4 && x < 100 && z > 4 && z < 100) { const r = Math.max(sx, sz) * 0.7; L.addCollider(x - r, x + r, z - r, z + r, sy); }
  }
  const shards = new THREE.Mesh(mergeGeometries(shardG), shardM); shards.castShadow = true; set.add(shards);
  // the sky: no sun. One far star brighter than the rest, and the Cradle, a slow light crossing over.
  const sun = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff2e0 })); sun.position.set(-300, 220, -400); set.add(sun);
  ref.cradleDot = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd090 })); ref.cradleDot.position.set(200, 260, -300); set.add(ref.cradleDot);
  set.add(new THREE.HemisphereLight(0x3a3a60, 0x100806, 0.5));
  const moon = new THREE.DirectionalLight(0x8090c0, 0.55); moon.position.set(-60, 80, -40); set.add(moon);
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
  const ref = {};
  G.scene.background = new THREE.Color(0x030203); G.scene.fog = new THREE.FogExp2(0x0a0604, 0.015);
  const L = new Level({ rows: CV_ROWS, style: 'void', S: 4, H: 22 }); G.level = L; G.world.add(L.root);
  const set = new THREE.Group(); G.world.add(set); ref.set = set;
  const glass = new THREE.MeshStandardMaterial({ color: 0x0a080a, roughness: 0.15, metalness: 0.6 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ color: 0x0c0a0a, roughness: 0.35, metalness: 0.4 })); floor.rotation.x = -PI / 2; floor.position.set(36, 0, 20); floor.receiveShadow = true; set.add(floor);
  // the vault: a lumpy dome of glass and gristle
  const dome = new THREE.Mesh(new THREE.SphereGeometry(70, 24, 14, 0, PI * 2, 0, PI / 2), new THREE.MeshStandardMaterial({ color: 0x120c0a, roughness: 0.6, side: THREE.BackSide })); dome.position.set(36, -4, 10); dome.scale.set(1, 0.42, 1); set.add(dome);
  // pillars: glass columns where the grid says so, swelling where they meet the roof
  const pg = [];
  for (let cz = 0; cz < L.D; cz++) for (let cx = 0; cx < L.W; cx++) {
    if (L.type(cx, cz) !== '#' || cz < 2 || cz >= L.D - 1 || cx === 0 || cx === L.W - 1) continue;
    const g = new THREE.CylinderGeometry(rand(1.2, 1.6), rand(1.6, 2.2), 26, 7); g.translate((cx + 0.5) * 4, 13, (cz + 0.5) * 4); pg.push(g);
  }
  if (pg.length) { const pm = new THREE.Mesh(mergeGeometries(pg), glass); pm.castShadow = true; set.add(pm); }
  // the back wall fades into the Mother; bones and old suits in the drifts
  const boneM = std(0xd8ccb0, { roughness: 0.7 });
  const bg = []; for (let i = 0; i < 60; i++) { const g = new THREE.CapsuleGeometry(0.05, rand(0.3, 0.9), 3, 6); g.rotateZ(PI / 2); g.rotateY(rand(0, 6)); g.translate(rand(6, 66), 0.06, rand(10, 52)); bg.push(g); }
  set.add(new THREE.Mesh(mergeGeometries(bg), boneM));
  // the shaft up and out (where the rope hangs)
  { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 22, 5), std(0xc8a060)); r.position.set(CV.exit.x, 11, CV.exit.z); set.add(r);
    const shaftL = new THREE.SpotLight(0xd0d8ff, 300, 30, 0.35, 0.6, 1.2); shaftL.position.set(CV.exit.x, 22, CV.exit.z); shaftL.target.position.set(CV.exit.x, 0, CV.exit.z); set.add(shaftL, shaftL.target); ref.shaftL = shaftL; }
  set.add(new THREE.HemisphereLight(0x302030, 0x080404, 0.35));
  // the Mother
  const mo = makeMother(); mo.root.position.set(CV.mother.x, 0, CV.mother.z - 4); mo.root.scale.setScalar(1.7); set.add(mo.root); ref.mother = mo;   // cathedral-sized
  { const rim = new THREE.SpotLight(0xffc8a8, 480, 90, 0.7, 0.8, 1.1); rim.position.set(CV.mother.x + 10, 40, CV.mother.z + 30); rim.target = mo.root; set.add(rim); }
  mo.gazeMinZ = 8.6; set.add(mo.gaze.root); track((dt) => mo.update(dt));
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
export function makeMother({ faces = ['rakai', 'darren', 'forest', 'joe'] } = {}) {
  const root = new THREE.Group();
  const mo = { root, t: 0, eyes: [], arms: [], faces: [], cords: [], wake: 0.4, gazeYaw: 0, sing: 1 };
  // ---- the body: a displaced blob, vertex coloured, breathing in the vertex shader
  let g = new THREE.IcosahedronGeometry(1, 18); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
  const P = g.attributes.position, col = new Float32Array(P.count * 3), v = new THREE.Vector3(), c = new THREE.Color();
  const flesh = new THREE.Color(0xd8b8a4), fold = new THREE.Color(0x5a2a26), vein = new THREE.Color(0xffc050), bruise = new THREE.Color(0x8a5a6a);
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    const n = noise3(v.x * 2.2, v.y * 2.2, v.z * 2.2), n2 = noise3(v.x * 6 + 3, v.y * 6, v.z * 6 - 1);
    const lump = 1 + n * 0.16 + n2 * 0.05 + (v.y < -0.3 ? (v.y + 0.3) * 0.6 : 0);
    v.multiplyScalar(lump); v.y = Math.max(v.y, -0.55);                 // sags onto the floor
    P.setXYZ(i, v.x, v.y, v.z);
    const k = clamp(0.5 + n * 0.8, 0, 1);
    c.copy(fold).lerp(flesh, k);
    if (Math.abs(n2) < 0.045) c.lerp(vein, 0.85);                        // gold running under the skin
    else if (n2 > 0.55) c.lerp(bruise, 0.4);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const bodyM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.0, emissive: 0x200806 });
  const uT = { value: 0 }, uW = { value: 0.4 };
  bodyM.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uT; sh.uniforms.uW = uW;
    sh.vertexShader = 'uniform float uT; uniform float uW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float br = sin(uT * 1.1 + position.y * 3.0) * 0.025 + sin(uT * 3.7 + position.x * 9.0 + position.z * 7.0) * 0.008 * uW;\n transformed += normal * br;');
  };
  const SX = 11, SY = 9, SZ = 9;
  const body = new THREE.Mesh(g, bodyM); body.scale.set(SX, SY, SZ); body.position.y = 4.5; body.castShadow = true; root.add(body); mo.body = body;
  // where things sit on the skin: a point on the blob facing direction d
  const surf = (d) => { const dir = d.clone().normalize(); const n = noise3(dir.x * 2.2, dir.y * 2.2, dir.z * 2.2); const r = 1 + n * 0.16; return V(dir.x * r * SX, 4.5 + Math.max(dir.y * r, -0.55) * SY, dir.z * r * SZ); };
  mo.surf = surf;
  // ---- the keyhole maw, front and low, ringed in teeth. Gold light down the throat.
  const kh = new THREE.Shape(); kh.absarc(0, 0.9, 1.5, -PI * 0.28, PI * 1.28, false); kh.lineTo(-1.6, -2.4); kh.lineTo(1.6, -2.4); kh.closePath();
  const maw = new THREE.Group(); const mp = surf(V(0, -0.05, 1)); maw.position.set(0, mp.y + 0.4, mp.z - 0.6); root.add(maw); mo.maw = maw;
  const throat = new THREE.Mesh(new THREE.ExtrudeGeometry(kh, { depth: 4, bevelEnabled: false, curveSegments: 18 }), new THREE.MeshStandardMaterial({ color: 0x2a0606, roughness: 0.4, side: THREE.BackSide, emissive: 0x3a0a04 })); throat.position.z = -3.2; maw.add(throat);
  const lip = new THREE.Mesh(new THREE.ExtrudeGeometry(kh, { depth: 0.6, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 2, curveSegments: 18 }), new THREE.MeshStandardMaterial({ color: 0x8a3a36, roughness: 0.5, side: THREE.BackSide })); lip.position.z = 0.4; lip.scale.set(1.18, 1.12, 1); maw.add(lip);
  const glowM = new THREE.MeshBasicMaterial({ color: 0xffc040, toneMapped: false });
  const glow = new THREE.Mesh(new THREE.ShapeGeometry(kh, 18), glowM); glow.position.z = -3.1; glow.scale.setScalar(0.55); maw.add(glow); mo.glowM = glowM;
  const throatL = new THREE.PointLight(0xffb030, 160, 40, 1.4); throatL.position.set(0, 0, 1.5); maw.add(throatL); mo.throatL = throatL;
  { const tg = []; const pts = kh.getSpacedPoints(34);
    for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; const t = new THREE.ConeGeometry(rand(0.09, 0.16), rand(0.4, 0.8), 5); const cx = (p.x + q.x) / 2, cy = (p.y + q.y) / 2, ang = Math.atan2(cy - 0.2, cx); t.rotateZ(ang + PI / 2); t.rotateX(rand(-0.4, 0.2)); t.translate(cx * 0.97, cy * 0.97, 0.3); tg.push(t); }
    const teeth = new THREE.Mesh(mergeGeometries(tg), std(0xeee2c8, { roughness: 0.35 })); maw.add(teeth); }
  maw.lookAt(V(0, mp.y + 0.4, mp.z + 20));
  // ---- human eyes all over her, every one of them on you
  const white = new THREE.MeshStandardMaterial({ color: 0xf0eadc, roughness: 0.25, emissive: 0x181410 }), red = new THREE.MeshStandardMaterial({ color: 0x8a2a24, roughness: 0.5 }), pup = new THREE.MeshBasicMaterial({ color: 0x050505 });
  const irises = [0x4a6a8a, 0x3b6b8a, 0x2a1a10, 0x4f7a5a, 0x5a4632, 0x7a9ab4, 0x24160e].map((cc) => new THREE.MeshStandardMaterial({ color: cc, roughness: 0.3 }));
  const eyeG = new THREE.SphereGeometry(1, 14, 10), irisG = new THREE.CircleGeometry(0.48, 14), lidG = new THREE.TorusGeometry(1.02, 0.28, 6, 14);
  const addEye = (dir, s) => {
    const p = surf(dir); const e = new THREE.Group(); e.position.copy(p); e.scale.setScalar(s); root.add(e);
    const ball = new THREE.Group(); e.add(ball);
    ball.add(new THREE.Mesh(eyeG, white));
    const ir = new THREE.Mesh(irisG, irises[(Math.random() * irises.length) | 0]); ir.position.z = 0.9; ball.add(ir);
    const pu = new THREE.Mesh(new THREE.CircleGeometry(0.22, 10), pup); pu.position.z = 0.92; ball.add(pu);
    const lid = new THREE.Mesh(lidG, red); lid.lookAt(dir.clone().multiplyScalar(100).add(p)); e.add(lid);
    mo.eyes.push({ e, ball, pu, blink: rand(1, 6), s });
  };
  for (let i = 0; i < 30; i++) { const a = rand(-PI * 0.7, PI * 0.7), y = rand(-0.15, 0.85); addEye(V(Math.sin(a), y, Math.cos(a)), rand(0.25, 0.7)); }
  // the big one, over the maw: this is the one that hunts
  addEye(V(0, 0.42, 1), 1.5); mo.bigEye = mo.eyes[mo.eyes.length - 1];
  // ---- stolen faces pushing out through the skin
  const ringM = new THREE.MeshStandardMaterial({ color: 0xb89080, roughness: 0.6 });
  mo.addFace = (key, dir, { scale = 4.2, emerge = 0 } = {}) => {
    const p = surf(dir); const holder = new THREE.Group(); holder.position.copy(p); root.add(holder);
    holder.lookAt(p.clone().add(dir.clone().normalize().multiplyScalar(10)));
    const head = new THREE.Group(); head.scale.setScalar(scale); holder.add(head);
    const pm = new THREE.MeshBasicMaterial({ color: 0x050505 });
    const VH = blockHead({ ...M.CREW[key] }, head, pm);
    head.traverse((o) => { if (o.isMesh && o.material && o.material.color) { o.material = o.material.clone(); o.material.color.lerp(new THREE.Color(0xe8d0c0), 0.35); } });   // gone pale, like her
    const ring = new THREE.Mesh(new THREE.TorusGeometry(scale * 0.17, scale * 0.06, 8, 18), ringM); ring.position.z = -scale * 0.02; holder.add(ring);
    const f = { key, holder, head, VH, out: emerge, t: rand(0, 5), scale };
    head.position.z = -scale * 0.25 * (1 - emerge);
    mo.faces.push(f); return f;
  };
  const spots = [V(-0.75, 0.35, 0.6), V(0.75, 0.4, 0.55), V(-0.45, 0.75, 0.45), V(0.5, 0.15, 0.85), V(-0.9, 0.05, 0.35), V(0.9, 0.6, 0.2), V(-0.25, 0.9, 0.3), V(0.25, 0.65, 0.7)];
  mo.spots = spots; mo.nextSpot = 0;
  faces.forEach((k) => mo.addFace(k, spots[mo.nextSpot++], { emerge: 1 }));
  // ---- arms: too many, too thin, too many joints. Some of them hold kies like babies.
  const armM = new THREE.MeshStandardMaterial({ color: 0xc8a898, roughness: 0.6 });
  const segG = new THREE.CylinderGeometry(0.16, 0.22, 1, 6); segG.translate(0, -0.5, 0);
  const jG = new THREE.SphereGeometry(0.3, 8, 6), fG = new THREE.CylinderGeometry(0.04, 0.07, 1, 5); fG.translate(0, -0.5, 0);
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1, a = side * (0.6 + (i >> 1) * 0.28);
    const base = surf(V(Math.sin(a), 0.35 + (i >> 1) * 0.12, Math.cos(a) * 0.7));
    const sh = new THREE.Group(); sh.position.copy(base); root.add(sh);
    const segs = []; let par = sh;
    for (let k = 0; k < 4; k++) {
      const j = new THREE.Group(); if (k) j.position.y = -segs[k - 1].len; par.add(j);
      const len = [4.5, 4, 3.4, 2.4][k] * rand(0.85, 1.1);
      const m = new THREE.Mesh(segG, armM); m.scale.set(1 - k * 0.2, len, 1 - k * 0.2); j.add(m); m.castShadow = true;
      j.add(new THREE.Mesh(jG, armM)).scale.setScalar(1 - k * 0.2);
      segs.push({ j, len, ph: rand(0, 6) }); par = j;
    }
    const hand = new THREE.Group(); hand.position.y = -segs[3].len; par.add(hand);
    for (let f = 0; f < 4; f++) { const fm = new THREE.Mesh(fG, armM); fm.scale.set(1, rand(0.9, 1.5), 1); fm.rotation.set(rand(-0.4, 0.4), 0, (f - 1.5) * 0.35); hand.add(fm); }
    if (i % 3 === 0) { const k = M.makeKey('key'); k.group.scale.setScalar(0.35); k.group.position.set(0, -0.8, 0.2); hand.add(k.group); k.glow = 0.5; mo.cords.push({ k, hang: null }); }
    sh.rotation.set(rand(-0.3, 0.3), 0, side * (1.9 + rand(-0.2, 0.3)));
    mo.arms.push({ sh, segs, side, ph: rand(0, 6), base: sh.rotation.clone() });
  }
  // ---- a ridge of vertebrae down her back
  { const vg = []; for (let i = 0; i < 18; i++) { const tt = i / 17, d = V(0, Math.cos(tt * PI * 0.85) * 0.95, -Math.sin(tt * PI * 0.85)); const p = surf(d); const b = new THREE.BoxGeometry(1.4 - tt * 0.6, 0.6, 0.9); b.rotateX(-tt * PI * 0.85); b.translate(p.x, p.y + 0.3, p.z); vg.push(b); const spk = new THREE.ConeGeometry(0.25, 1.6 - tt, 5); spk.rotateX(-tt * PI * 0.85); spk.translate(p.x, p.y + 1.1, p.z); vg.push(spk); }
    root.add(new THREE.Mesh(mergeGeometries(vg), std(0xe0d4bc, { roughness: 0.5 }))); }
  // ---- cords from the roof, kies hanging off them, swaying
  const cordM = new THREE.MeshStandardMaterial({ color: 0x7a3a34, roughness: 0.5 });
  for (let i = 0; i < 9; i++) {
    const a = rand(0, PI * 2), p0 = surf(V(Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5)), top = V(p0.x * 1.6 + rand(-6, 6), 30, p0.z * 1.6 + rand(-6, 6));
    const mid = p0.clone().lerp(top, 0.5).add(V(rand(-3, 3), -4, rand(-3, 3)));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p0, mid, top), 16, rand(0.12, 0.28), 5), cordM); root.add(tube);
    if (i % 2 === 0) { const k = M.makeKey('key'); k.group.scale.setScalar(0.3); const hp = new THREE.QuadraticBezierCurve3(p0, mid, top).getPoint(0.55); k.group.position.copy(hp).add(V(0, -1, 0)); root.add(k.group); k.glow = 0.4; mo.cords.push({ k, hang: hp, ph: rand(0, 6) }); }
  }
  // ---- the gaze: a cone of gold light out of the big eye. stealth() reads mo.gaze (a fake actor).
  const gazeL = new THREE.SpotLight(0xffc860, 1200, 90, 0.22, 0.5, 1.2); root.add(gazeL, gazeL.target); mo.gazeL = gazeL;
  const beam = new THREE.Mesh(new THREE.ConeGeometry(7, 1, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd080, transparent: true, opacity: 0.055, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); root.add(beam); mo.beam = beam;
  mo.gaze = { root: new THREE.Object3D(), state: 'idle', name: 'THE MOTHER', update() {} };
  mo.sweep = { center: 0, amp: 0.7, period: 9 };
  const tmp = V(), wp = V(), camL = V();
  mo.update = (dt) => {
    mo.t += dt; const t = mo.t; uT.value = t; uW.value = mo.wake;
    body.scale.set(SX * (1 + Math.sin(t * 1.1) * 0.012), SY * (1 + Math.sin(t * 1.1 + 0.4) * 0.02), SZ);
    // eyes: track the camera, blink out of step
    if (G.camera) G.camera.getWorldPosition(camL);
    for (const e of mo.eyes) {
      e.ball.lookAt(camL);
      e.blink -= dt; e.ball.scale.y = e.blink < 0.1 ? 0.15 : 1; if (e.blink < 0) e.blink = rand(2, 9);
      e.pu.scale.setScalar(1 + mo.wake * 0.6 + Math.sin(t * 2 + e.s * 9) * 0.1);
    }
    // arms: slow, wrong, each joint out of time with the next
    for (const a of mo.arms) {
      a.sh.rotation.x = a.base.x + Math.sin(t * 0.5 + a.ph) * 0.25 * (0.5 + mo.wake);
      a.sh.rotation.z = a.base.z + Math.sin(t * 0.37 + a.ph) * 0.15;
      a.segs.forEach((s, k) => { s.j.rotation.x = Math.sin(t * (0.6 + k * 0.33) + s.ph) * (0.35 + k * 0.12) * (0.6 + mo.wake); s.j.rotation.z = Math.sin(t * 0.8 + s.ph * 2) * 0.2; });
    }
    for (const cd of mo.cords) { cd.k.update(dt, 0.2); if (cd.hang) { cd.k.group.position.x = cd.hang.x + Math.sin(t * 0.7 + cd.ph) * 0.4; cd.k.group.rotation.z = Math.sin(t * 0.9 + cd.ph) * 0.3; } }
    // faces: they mouth along to the song
    for (const f of mo.faces) { f.t += dt; const m = f.VH.mouth; m.scale.y = m.userData.base.y * (1 + (0.5 + Math.sin(f.t * 2.4) * 0.5) * 3 * mo.sing); f.VH.eyes.scale.y = Math.sin(f.t * 0.5) > 0.97 ? 0.1 : 1; f.head.position.z += (-f.scale * 0.25 * (1 - f.out) - f.head.position.z) * Math.min(1, dt * 0.6); }
    // the throat glows brighter the more awake she is
    mo.throatL.intensity = 100 + mo.wake * 250 + Math.sin(t * 2) * 40; mo.glowM.color.setRGB(1, 0.72 + Math.sin(t * 3) * 0.05, 0.25);
    // gaze sweep
    const sw = mo.sweep; mo.gazeYaw = sw.target != null ? sw.target : sw.center + Math.sin(t * PI * 2 / sw.period) * sw.amp;
    const eyeP = mo.bigEye.e.position; const dist = 70;
    tmp.set(eyeP.x + Math.sin(mo.gazeYaw) * dist, 0, eyeP.z + Math.cos(mo.gazeYaw) * dist);
    gazeL.position.copy(eyeP); gazeL.target.position.copy(tmp);
    beam.position.copy(eyeP).add(tmp).multiplyScalar(0.5); beam.lookAt(root.localToWorld(tmp.clone())); beam.rotateX(-PI / 2); beam.scale.set(1, eyeP.distanceTo(tmp), 1);
    root.localToWorld(wp.copy(eyeP)); mo.gaze.root.position.set(wp.x, 0, Math.max(wp.z, mo.gazeMinZ ?? -1e9)); mo.gaze.root.rotation.y = mo.gazeYaw + root.rotation.y;
  };
  return mo;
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
  shell(L, [std(0xffffff, { map: rep(conc, 3, 3) }), std(0xffffff, { map: rep(brick, 1, 1), side: THREE.DoubleSide }), std(0x2a2826)], () => ({ floor: 0, wall: 1, ceil: 2 }));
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
