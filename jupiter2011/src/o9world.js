// The places of Mission One: Case's house in Virginia, the van, and ODYSSEY-9.
import { THREE, G, rand } from './core.js';
import * as M from './models.js';
import * as TX from './textures.js';
import { Level } from './level.js';
import { couch, table as ftable, chair as fchair, mattress, woodMat, fabricMat } from './furniture.js';
import { drywallTex, woodTex, linoTex } from './waldron.js';
import { canvasTex, portrait } from './story.js';
import { makeLamp, calTex, doorPlate, photoFrame, box, cyl, stdM, blockLevel, symbolDraw, SYMBOL, photoMat } from './odyssey.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };

// ============================================================ CASE'S HOUSE (S = 1 m)
// bedroom (x1-4, z1-5) · hall (x6) · kitchen (x8-15, z1-5) · living room (x8-15, z7-10) · front door (6,12) · yard and street
const HOUSE = [
  '#####w###########',
  '#....#.#........#',
  'w....#.#........w',
  '#...............#',
  '#....#.#........#',
  '#....#.#........#',
  '######.#####.####',
  '     #.#........#',
  '     #..........w',
  '     #.#........#',
  '     #.#........#',
  '     #.##########',
  '     #.#         ',
  '.................',
  '.................',
  '.................',
  '.................',
  '.................',
  '.................',
  '.................',
];
export const HS = { // spots (metres)
  bed: V(2.5, 0, 2.5), coffee: V(13.6, 0, 1.45), phone: V(9.2, 0, 1.45), hall: V(6.5, 0, 6), photos: V(6.5, 0, 4.5),
  tv: V(15.55, 0, 8.6), couch: V(10.6, 0, 8.6), suitcase: V(3.6, 0, 4.4), door: V(6.5, 0, 12.5), porch: V(6.5, 0, 14),
  van: V(9.5, 0, 18.2), vanDoor: V(9.5, 0, 16.8), start: V(2.6, 0, 3.4),
};
export function houseWorld() {
  const ref = {};
  G.scene.background = new THREE.Color(0x9cc4e8);
  G.scene.fog = new THREE.Fog(0xb8d0e4, 18, 70);
  let wall = photoMat('house_wallpaper', 1, 2.6, 0xd8ccb4, { roughness: 0.9, normal: 0.4 });
  if (!wall.map) wall = new THREE.MeshStandardMaterial({ map: rep(drywallTex('#d8ccb4'), 1, 1), roughness: 0.9 });
  const win = new THREE.MeshBasicMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.55 });
  const { L, set } = blockLevel(HOUSE, 1, 2.6, wall, win); ref.L = L; ref.set = set;
  // floors: wood in the house, lino in the kitchen, grass outside, the street
  const wood = new THREE.MeshStandardMaterial({ map: rep(woodTex([150, 108, 66], 11), 4, 4), roughness: 0.7 });
  const lino = new THREE.MeshStandardMaterial({ map: rep(linoTex(), 4, 2), roughness: 0.6 });
  // the photographed floors, tiled in metres: oak in the bedroom and hall, checker lino in the kitchen, carpet in the living room
  const pf = (k, w, d, tile, fb) => { const m = photoMat(k, w / tile, d / tile, 0xffffff, { roughness: 0.75, normal: 0.6 }); return m.map ? m : fb; };
  const fl = (w, d, x, z, m) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); f.rotation.x = -PI / 2; f.position.set(x, 0.005, z); f.receiveShadow = true; set.add(f); };
  fl(5, 5, 3, 3.5, pf('house_wood', 5, 5, 1.6, wood)); fl(1, 12, 6.5, 6.5, pf('house_wood', 1, 12, 1.6, wood)); fl(8, 5, 12, 3.5, pf('house_lino', 8, 5, 1.2, lino)); fl(8, 4, 12, 9, pf('house_carpet', 8, 4, 1.5, wood)); fl(1, 1, 7.5, 3.5, pf('house_wood', 1, 1, 1.6, wood)); fl(1, 1, 7.5, 8.5, pf('house_wood', 1, 1, 1.6, wood));
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), photoMat('lawn', 50, 38, 0x5f8a3a, { roughness: 0.95, normal: 0.8 })); grass.rotation.x = -PI / 2; grass.position.set(8, -0.01, 20); grass.receiveShadow = true; set.add(grass);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(160, 6), photoMat('asphalt', 40, 1.5, 0x3a3a3c, { roughness: 0.95 })); road.rotation.x = -PI / 2; road.position.set(8, 0.002, 21); set.add(road);
  for (let x = -60; x < 80; x += 6) { const d = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.15), stdM(0xe8d070)); d.rotation.x = -PI / 2; d.position.set(x, 0.006, 21); set.add(d); }
  const path = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 5.5), stdM(0x9a968e)); path.rotation.x = -PI / 2; path.position.set(6.5, 0.004, 15.6); set.add(path);
  // ceiling and roof
  const ceil = stdM(0xeee8dc, { side: THREE.DoubleSide });
  const c1 = new THREE.Mesh(new THREE.PlaneGeometry(17, 13), ceil); c1.rotation.x = PI / 2; c1.position.set(8.5, 2.6, 6.5); set.add(c1);
  const roof = photoMat('house_roof', 6, 5, 0x4a3a34, { roughness: 0.95, normal: 1 }); box(set, 17.6, 0.3, 13.4, roof, 8.5, 2.78, 6.5);
  // vinyl siding on the outside (the wallpaper stays inside)
  { const sid = (w) => photoMat('house_siding', w / 1.6, 2.6 / 1.6, 0xf0ece4, { roughness: 0.8, normal: 1 });
    const face = (w, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.6), sid(w)); m.position.set(x, 1.3, z); m.rotation.y = ry; set.add(m); };
    face(5, 2.5, -0.02, PI); face(11, 11.5, -0.02, PI); face(2, -0.02, 1, -PI / 2); face(4, -0.02, 5, -PI / 2); face(5, 2.5, 7.02, 0); face(6, 4.98, 10, -PI / 2); face(2, 17.02, 1, PI / 2); face(5, 17.02, 5.5, PI / 2); face(3, 17.02, 10.5, PI / 2); face(9, 12.5, 12.02, 0); face(1, 5.5, 13.02, 0); face(1, 7.5, 13.02, 0); }
  // the porch: steps, posts, a light, a rocking chair (he wants to hear rain from here)
  box(set, 4, 0.12, 2, stdM(0x8a6a4a), 6.5, 0.06, 13.6);
  for (const x of [4.7, 8.3]) box(set, 0.12, 2.5, 0.12, stdM(0xeeeeee), x, 1.25, 14.5);
  box(set, 4.2, 0.12, 2.2, stdM(0x5a4a44), 6.5, 2.55, 13.7);
  { const rc = fchair(0x7a5a3a); rc.position.set(8, 0, 13.4); rc.rotation.y = -0.4; set.add(rc); }
  // front door (opens inward when you get near)
  ref.door = new THREE.Group(); ref.door.position.set(6, 0, 12.95); set.add(ref.door);
  box(ref.door, 1, 2.1, 0.06, stdM(0x7a2a22, { roughness: 0.5 }), 0.5, 1.05, 0);
  cyl(ref.door, 0.03, 0.03, 0.06, stdM(0xc8a040, { metalness: 0.8, roughness: 0.3 }), 0.88, 1.0, 0.05, 8);
  G.updaters.push((dt) => { const P = G.player.pos, near = Math.hypot(P.x - 6.5, P.z - 12.6) < 1.6; ref.door.rotation.y += ((near || ref.doorOpen ? -1.6 : 0) - ref.door.rotation.y) * Math.min(1, dt * 4); });
  // fence, trees, the neighbours
  const fence = stdM(0xf0ece4);
  for (let x = -6; x <= 23; x += 0.6) box(set, 0.08, 0.9, 0.04, fence, x, 0.45, 17.7);
  box(set, 29.4, 0.06, 0.05, fence, 8.5, 0.75, 17.72);
  const trunk = stdM(0x5a4030), leaf = stdM(0x3f6a2a);
  for (const [x, z, s] of [[-3, 14, 1.2], [20, 13, 1.4], [-8, 26, 1.6], [24, 27, 1.3], [12, 29, 1.5], [0, 30, 1.2], [30, 18, 1.5], [-12, 16, 1.3]]) {
    cyl(set, 0.15 * s, 0.22 * s, 2.4 * s, trunk, x, 1.2 * s, z, 7);
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 * s, 0), leaf); c.position.set(x, 3.2 * s, z); c.castShadow = true; set.add(c);
  }
  for (const [x, z, col] of [[-14, 30, 0xc8b8a0], [8, 34, 0xa8b0c0], [30, 31, 0xd0c0a8]]) { box(set, 9, 4, 7, (() => { const m = photoMat('house_siding', 5, 2.5, col, { roughness: 0.8, normal: 1 }); if (m.map) m.color.setHex(col).multiplyScalar(1.15); return m; })(), x, 2, z); box(set, 9.6, 0.3, 7.6, stdM(0x4a3a34), x, 4.1, z); }
  // the sun, the sky
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.2); sun.position.set(-20, 30, 30); sun.target.position.set(8, 0, 8); G.world.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x6a5a40, 1.1); G.world.add(hemi);
  // inside lights: warm, a morning that hasn't fully started
  for (const [x, z, i] of [[12, 3, 5], [12, 8.5, 5], [3, 3, 4], [6.5, 7, 2.5]]) { const l = new THREE.PointLight(0xffe2b8, i, 9, 1.4); l.position.set(x, 2.3, z); G.world.add(l); }

  // ---- bedroom: the bed, the suitcase, six things on the dresser (he can take three)
  { const bed = mattress(1.6, 2.1, 0x46607a); bed.position.set(2.2, 0, 2.0); set.add(bed); L.addCollider(1.3, 3.1, 0.95, 3.05, 0.6); }
  ref.suitcase = new THREE.Group(); ref.suitcase.position.copy(HS.suitcase).setY(0); set.add(ref.suitcase);
  box(ref.suitcase, 0.7, 0.22, 0.48, stdM(0x2a3a4a), 0, 0.11, 0); ref.lid = box(ref.suitcase, 0.7, 0.04, 0.48, stdM(0x22303c), 0, 0.24, 0);
  const dresser = box(set, 1.6, 0.85, 0.45, woodMat(), 1.4, 0.425, 4.75); L.addCollider(0.6, 2.2, 4.5, 5, 0.9); void dresser;
  // the six things (ids match what shows up later in his quarters)
  ref.items = [];
  const items = [
    ['calendar', 'his paper calendar', () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.22), new THREE.MeshStandardMaterial({ map: calTex(26), side: THREE.DoubleSide })); m.rotation.x = -PI / 2; return m; }],
    ['photo', 'the photo of his family', () => { const m = photoFrame(0, 0.24); m.rotation.x = -1.2; m.material.map = canvasTex(200, 140, (x, w, h) => { x.fillStyle = '#f2eee4'; x.fillRect(0, 0, w, h); x.fillStyle = '#6a8aa8'; x.fillRect(8, 8, w - 16, h - 30); x.fillStyle = '#3a5a2a'; x.fillRect(8, h - 52, w - 16, 30); for (let i = 0; i < 4; i++) { x.fillStyle = ['#c08060', '#a06848', '#d0a080', '#b07858'][i]; x.beginPath(); x.arc(40 + i * 40, 62, 13, 0, PI * 2); x.fill(); x.fillRect(30 + i * 40, 75, 20, 30); } x.fillStyle = '#333'; x.font = '12px cursive'; x.fillText('Mom, Dad, Jess, me — Easter', 10, h - 8); }); return m; }],
    ['seeds', 'a packet of sunflower seeds', () => { const g = new THREE.Group(); const t = canvasTex(64, 96, (x, w, h) => { x.fillStyle = '#e8c030'; x.fillRect(0, 0, w, h); symbolDraw(x, 'sunflower', 32, 40, 22, '#f0a010'); x.fillStyle = '#3a2a10'; x.font = 'bold 10px sans-serif'; x.fillText('SUNFLOWER', 4, 84); }); const m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.005, 0.13), new THREE.MeshStandardMaterial({ map: t })); g.add(m); return g; }],
    ['flannel', 'his old flannel', () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.26), fabricMat(0x8a2a22, 0.3)); return m; }],
    ['radio', 'the little weather radio', () => { const g = new THREE.Group(); box(g, 0.2, 0.12, 0.08, stdM(0x2a2a2a), 0, 0.06, 0); cyl(g, 0.004, 0.004, 0.3, stdM(0xaaaaaa, { metalness: 0.8 }), 0.07, 0.25, 0, 6); return g; }],
    ['cards', 'a deck of cards', () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.1), stdM(0xb02a2a)); return m; }],
  ];
  items.forEach(([id, name, mk], i) => { const o = mk(); o.position.set(0.85 + i * 0.22, 0.86 + (o.geometry ? 0.01 : 0), 4.72); set.add(o); ref.items.push({ id, name, o, pos: V(0.85 + i * 0.22, 0.9, 4.72) }); });
  // the lamp: his mom's. On the nightstand.
  ref.lamp = makeLamp(); ref.lamp.position.set(3.4, 0.55, 1.3); set.add(ref.lamp); box(set, 0.45, 0.55, 0.4, woodMat(), 3.4, 0.275, 1.3); L.addCollider(3.15, 3.65, 1.1, 1.5, 0.6);

  // ---- hall: the photos, one per step
  ref.photos = [];
  const pic = (draw, x, z, ry) => { const t = canvasTex(200, 150, draw); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), new THREE.MeshStandardMaterial({ map: t })); m.position.set(x, 1.55, z); m.rotation.y = ry; set.add(m); box(set, 0.56, 0.44, 0.02, stdM(0x2a1a10), x + Math.sin(ry) * -0.012, 1.55, z + Math.cos(ry) * -0.012, ry); ref.photos.push({ m, at: V(x + Math.sin(ry) * 0.9, 0, z + Math.cos(ry) * 0.9) }); return m; };
  pic((x, w, h) => { x.fillStyle = '#6a7a8a'; x.fillRect(0, 0, w, h); x.fillStyle = '#8a6a4a'; x.fillRect(0, 90, w, 60); x.fillStyle = '#c8a070'; x.fillRect(30, 50, 140, 50); for (let i = 0; i < 60; i++) { x.strokeStyle = 'rgba(220,230,255,0.5)'; x.beginPath(); const px = Math.random() * w, py = Math.random() * h; x.moveTo(px, py); x.lineTo(px - 3, py + 12); x.stroke(); } x.fillStyle = '#fff'; x.font = '11px sans-serif'; x.fillText('the porch, a storm, 1998', 8, 144); }, 6.08, 2.0, PI / 2);
  pic((x, w, h) => { x.fillStyle = '#2a3a5a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const pc = portrait(['case', 'darren', 'forest', 'matteo'][i]); x.drawImage(pc, 8 + i * 47, 22, 44, 50); } x.fillStyle = '#fff'; x.font = 'bold 12px sans-serif'; x.fillText('ODYSSEY-9 · CREW SELECTION', 18, 98); x.font = '10px sans-serif'; x.fillText('Houston, Feb 2011', 60, 118); }, 6.92, 4.3, -PI / 2);
  pic((x, w, h) => { x.fillStyle = '#a8c8e0'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8b030'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(20 + i * 20, 90 + Math.sin(i) * 10, 9, 0, PI * 2); x.fill(); } x.fillStyle = '#3a6a2a'; x.fillRect(0, 110, w, 40); x.fillStyle = '#222'; x.font = '11px sans-serif'; x.fillText('Mom\'s sunflowers. "don\'t you dare forget us"', 4, 144); }, 6.08, 7.6, PI / 2);

  // ---- kitchen: the coffee maker, the answering machine, the fridge, the counter
  const counter = stdM(0xe0d8c8), cab = stdM(0x7a5a3a);
  box(set, 7.8, 0.9, 0.62, cab, 12, 0.45, 1.31); box(set, 7.9, 0.05, 0.66, counter, 12, 0.92, 1.31); L.addCollider(8.05, 15.95, 1, 1.65, 1);
  box(set, 0.85, 1.9, 0.7, stdM(0xe8e8e8, { roughness: 0.3 }), 15.5, 0.95, 4.5); L.addCollider(15.05, 16, 4.1, 4.9, 2);
  ref.coffee = new THREE.Group(); ref.coffee.position.set(13.6, 0.95, 1.25); set.add(ref.coffee);
  box(ref.coffee, 0.22, 0.32, 0.22, stdM(0x1a1a1a, { roughness: 0.4 }), 0, 0.16, 0); ref.pot = cyl(ref.coffee, 0.07, 0.08, 0.14, stdM(0x3a2414, { transparent: true, opacity: 0.85, roughness: 0.1 }), 0, 0.08, 0.05);
  ref.coffeeLed = box(ref.coffee, 0.02, 0.02, 0.01, new THREE.MeshBasicMaterial({ color: 0x331111 }), 0.07, 0.28, 0.115);
  ref.mug = new THREE.Group(); ref.mug.position.set(13.25, 0.95, 1.3); set.add(ref.mug); cyl(ref.mug, 0.045, 0.04, 0.1, stdM(0xe8c030), 0, 0.05, 0);
  ref.machine = new THREE.Group(); ref.machine.position.set(9.2, 0.95, 1.25); set.add(ref.machine);
  box(ref.machine, 0.26, 0.07, 0.18, stdM(0x2a2a2e), 0, 0.035, 0); ref.blink = box(ref.machine, 0.025, 0.012, 0.025, new THREE.MeshBasicMaterial({ color: 0xff2a1a }), 0.08, 0.075, 0.04);
  G.updaters.push(() => { ref.blink.visible = ref.msgs > 0 ? (G.time * 2) % 1 < 0.5 : false; });
  ref.msgs = 2;
  const kt = ftable(1.2, 0.8, 0.76); kt.position.set(11.5, 0, 3.6); set.add(kt); L.addCollider(10.85, 12.15, 3.15, 4.05, 0.8);
  for (const [x, z, r] of [[10.7, 3.6, PI / 2], [12.3, 3.6, -PI / 2]]) { const c = fchair(0x6a4a2a); c.position.set(x, 0, z); c.rotation.y = r; set.add(c); }
  ref.cal = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.31), new THREE.MeshStandardMaterial({ map: calTex(26) })); ref.cal.position.set(8.03, 1.5, 3); ref.cal.rotation.y = PI / 2; set.add(ref.cal);

  // ---- living room: the couch, the TV with the news on
  { const c = couch(0x6a7a5a, { n: 3, w: 2.2 }); c.position.set(10.2, 0, 8.6); c.rotation.y = PI / 2; set.add(c); L.addCollider(9.6, 10.75, 7.4, 9.8, 0.9); }
  box(set, 0.5, 0.5, 1.4, woodMat(), 15.6, 0.25, 8.6); L.addCollider(15.3, 16, 7.8, 9.4, 1);
  const tvb = box(set, 0.45, 0.6, 0.85, stdM(0x1a1a1c), 15.6, 0.8, 8.6); void tvb;
  ref.tvCanvas = document.createElement('canvas'); ref.tvCanvas.width = 320; ref.tvCanvas.height = 240;
  ref.tvTex = new THREE.CanvasTexture(ref.tvCanvas); ref.tvTex.colorSpace = THREE.SRGBColorSpace;
  ref.tv = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.5), new THREE.MeshBasicMaterial({ map: ref.tvTex })); ref.tv.position.set(15.36, 0.82, 8.6); ref.tv.rotation.y = -PI / 2; set.add(ref.tv);
  ref.tvLight = new THREE.PointLight(0x9ab8ff, 1.6, 4, 1.5); ref.tvLight.position.set(14.8, 0.9, 8.6); G.world.add(ref.tvLight);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.2), stdM(0x8a5a3a)); rug.rotation.x = -PI / 2; rug.position.set(12.5, 0.01, 8.6); set.add(rug);
  ref.news = { t: 0, pics: ['case', 'darren', 'forest', 'matteo'].map((k) => portrait(k)) };
  // WNX NEWS (a made-up channel): four faces, no fifth
  G.updaters.push((dt) => {
    const n = ref.news; n.t += dt; if (((n.t * 8) | 0) === n.last) return; n.last = (n.t * 8) | 0;
    const x = ref.tvCanvas.getContext('2d'), w = 320, h = 240;
    x.fillStyle = '#0c1a3a'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#c81e1e'; x.fillRect(0, 0, 120, 26); x.fillStyle = '#fff'; x.font = 'bold 18px sans-serif'; x.fillText('WNX NEWS', 8, 20);
    x.fillStyle = '#fff'; x.font = 'bold 14px sans-serif'; x.fillText('ODYSSEY-9: THE CREW', 132, 19);
    n.pics.forEach((pc, i) => { x.drawImage(pc, 10 + i * 76, 40, 70, 80); x.fillStyle = '#fff'; x.font = '9px sans-serif'; x.fillText(['CASE BAKER', 'DARREN WATKINS', 'FORREST WALDRON', 'MATEO O. ALGO'][i], 10 + i * 76, 132); });
    x.fillStyle = '#e8e0c0'; x.font = '11px sans-serif'; x.fillText('Four astronauts. Five years. Jupiter.', 10, 160);
    x.fillStyle = '#c81e1e'; x.fillRect(0, 196, w, 22); x.fillStyle = '#fff'; x.font = 'bold 12px sans-serif';
    const tk = 'LAUNCH TOMORROW 06:12 ET  ·  "THE MOST AMBITIOUS CREWED MISSION SINCE APOLLO"  ·  WEATHER: CLEAR OVER THE CAPE  ·  ';
    const off = (n.t * 50) % (tk.length * 7); x.fillText(tk + tk, 6 - off, 212);
    x.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 0; y < h; y += 3) x.fillRect(0, y, w, 1);
    ref.tvTex.needsUpdate = true;
  });

  // ---- the van at the kerb
  ref.van = new THREE.Group(); ref.van.position.copy(HS.van); set.add(ref.van);
  const vw = stdM(0xeeeeec, { roughness: 0.4 }), glass = stdM(0x223040, { roughness: 0.1, metalness: 0.5 });
  box(ref.van, 5.2, 1.7, 2.0, vw, 0, 1.25, 0); box(ref.van, 1.2, 0.9, 1.96, vw, 2.9, 0.85, 0);
  box(ref.van, 4.6, 0.55, 2.02, glass, -0.3, 1.65, 0); box(ref.van, 0.05, 0.6, 1.8, glass, 3.52, 1.25, 0);
  for (const [x, z] of [[-1.7, 1], [-1.7, -1], [2.2, 1], [2.2, -1]]) { const w = cyl(ref.van, 0.36, 0.36, 0.25, stdM(0x111111), x, 0.36, z, 14); w.rotation.x = PI / 2; }
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.12), stdM(0x2a4a8a)); stripe.position.set(0, 1.0, -1.011); stripe.rotation.y = PI; ref.van.add(stripe);
  L.addCollider(HS.van.x - 2.7, HS.van.x + 3.6, HS.van.z - 1.05, HS.van.z + 1.05, 2.2);
  return ref;
}

// the van ride: a quiet box rolling down a Virginia road, scenery sliding past the windows
export function vanWorld() {
  const ref = {};
  G.scene.background = new THREE.Color(0xa8c8e8); G.scene.fog = new THREE.Fog(0xb8d0e4, 12, 80);
  const L = new Level({ rows: ['#####', '#...#', '#...#', '#...#', '#####'], style: 'void', S: 1, H: 2 }); G.level = L; G.world.add(L.root);
  const set = new THREE.Group(); G.world.add(set); ref.set = set;
  const inner = stdM(0x8a8a88), seatM = fabricMat(0x3a4250, 0.2);
  const c = V(2.5, 0, 2.5);
  box(set, 2.2, 0.05, 4.8, stdM(0x2a2a2c), c.x, 0.02, c.z); box(set, 2.2, 0.05, 4.8, inner, c.x, 1.72, c.z);
  for (const s of [-1, 1]) { box(set, 0.05, 0.62, 4.8, inner, c.x + s * 1.1, 0.33, c.z); box(set, 0.05, 0.4, 4.8, inner, c.x + s * 1.1, 1.52, c.z); }
  box(set, 2.2, 1.7, 0.05, inner, c.x, 0.85, c.z + 2.4); box(set, 2.2, 0.62, 0.05, inner, c.x, 0.33, c.z - 2.4); box(set, 2.2, 0.3, 0.05, inner, c.x, 1.6, c.z - 2.4);
  // windows (the world outside is bright)
  const gm = new THREE.MeshBasicMaterial({ color: 0xd8ecff, transparent: true, opacity: 0.12 });
  for (const s of [-1, 1]) { const g = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.7), gm); g.position.set(c.x + s * 1.1, 0.99, c.z); g.rotation.y = s * PI / 2; set.add(g); }
  // bench seats facing each other
  ref.seats = [];
  for (const [z, ry] of [[1.2, 0], [3.8, PI]]) { box(set, 1.9, 0.42, 0.5, seatM, c.x, 0.21, z); box(set, 1.9, 0.6, 0.12, seatM, c.x, 0.72, z + (ry ? 0.28 : -0.28)); }
  ref.at = { me: V(2.0, 0, 3.7), darren: V(3.0, 0, 3.75), forest: V(2.0, 0, 1.3), mateo: V(3.0, 0, 1.3) };
  const hemi = new THREE.HemisphereLight(0xeaf4ff, 0x404040, 1.6); G.world.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.6); sun.position.set(-10, 20, 5); G.world.add(sun);
  // outside: road, grass, trees, poles: all sliding past
  const road = new THREE.Mesh(new THREE.PlaneGeometry(10, 400), stdM(0x3a3a3c)); road.rotation.x = -PI / 2; road.position.set(c.x, -0.4, c.z); set.add(road);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(300, 400), stdM(0x5a843a)); gr.rotation.x = -PI / 2; gr.position.set(c.x, -0.42, c.z); set.add(gr);
  const scen = new THREE.Group(); set.add(scen);
  const trunk = stdM(0x5a4030), leaf = stdM(0x3f6a2a), pole = stdM(0x6a5a4a);
  for (let i = 0; i < 60; i++) {
    const side = i % 2 ? 1 : -1, x = c.x + side * rand(8, 30), z = rand(-150, 150), s = rand(1, 1.8);
    if (i % 7 === 0) { cyl(scen, 0.12, 0.12, 8, pole, c.x + side * 6, 3.6, z, 6); continue; }
    cyl(scen, 0.15 * s, 0.22 * s, 2.4 * s, trunk, x, 1.2 * s - 0.4, z, 6);
    const cc = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7 * s, 0), leaf); cc.position.set(x, 3.2 * s - 0.4, z); scen.add(cc);
  }
  ref.speed = 16;
  G.updaters.push((dt) => { scen.children.forEach((o) => { o.position.z += ref.speed * dt; if (o.position.z > 150) o.position.z -= 300; }); });
  return ref;
}

// ============================================================ ODYSSEY-9 (S = 3 m)
// Built from rectangles so the rooms line up. Cockpit north, the commons (dining + galley + the big window) west,
// quarters east, medical and research south-west, the camera room and comms east, pods and the airlock south.
function shipRows() {
  const W = 31, D = 25, g = [];
  for (let z = 0; z < D; z++) g.push(new Array(W).fill('#'));
  const rect = (x0, z0, x1, z1, c = '.') => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) g[z][x] = c; };
  const put = (x, z, c) => { g[z][x] = c; };
  rect(11, 1, 15, 3); rect(11, 0, 15, 0, 'w'); put(13, 4, 'a');                // cockpit + windows
  rect(13, 5, 13, 18);                                                            // the spine
  rect(3, 5, 11, 12); rect(2, 6, 2, 11, 'w'); put(12, 8, 'b'); put(12, 11, 'n');   // the commons (two doors, same id)
  rect(14, 9, 27, 9);                                                             // the quarters corridor
  [[15, 17, 'e'], [19, 21, 'f'], [23, 25, 'g']].forEach(([x0, x1, d]) => { rect(x0, 6, x1, 7); put(x0 + 1, 8, d); });   // Q1-Q3 (north)
  [[15, 17, 'h'], [19, 21, 'i']].forEach(([x0, x1, d]) => { rect(x0, 11, x1, 12); put(x0 + 1, 10, d); });             // Q4-Q5 (south)
  rect(23, 11, 27, 13); put(24, 10, 'j'); rect(28, 11, 28, 13, 'w');              // comms (with a porthole wall)
  rect(15, 15, 19, 17); put(14, 16, 'k');                                         // the camera room
  rect(7, 14, 11, 17); put(12, 15, 'c');                                          // medical
  rect(2, 14, 5, 17); put(6, 15, 'd'); rect(1, 15, 1, 16, 'w');                   // research module (through medical)
  rect(8, 20, 18, 23); put(13, 19, 'l'); rect(9, 24, 17, 24, 'w');                // the pod bay, a window under the pods
  rect(3, 20, 6, 22); put(7, 21, 'm'); put(2, 21, 'w');                           // the airlock
  return g.map((r) => r.join(''));
}
export const O9 = { S: 3 };
const C = (cx, cz, dx = 0, dz = 0) => V((cx + 0.5) * 3 + dx, 0, (cz + 0.5) * 3 + dz);
export const OS = {   // places
  cockpit: C(13, 2), pilot: C(12, 1, 0.3, 0.6), copilot: C(14, 1, -0.3, 0.6), jump: C(13, 3, 0, 0.6),
  spine: C(13, 9), commons: C(7, 8), window: C(3, 9), galley: C(7, 5, 0, 0.2), coffee: C(5, 5, 0, -0.4), table: C(7, 10),
  q: { case: C(16, 6, 0, 1), darren: C(20, 6, 0, 1), forest: C(24, 6, 0, 1), matteo: C(16, 12, 0, -1), joe: C(20, 12, 0, -1) },
  qDoor: { case: C(16, 9), darren: C(20, 9), forest: C(24, 9), matteo: C(16, 9), joe: C(20, 9) },
  comms: C(25, 12), cams: C(17, 16), medical: C(9, 15), research: C(3, 15), pods: C(13, 21), airlock: C(4, 21),
  podL: C(10, 22), podR: C(16, 22),
};
// dinner seats around the long table in the commons (x 5.5-9.5 cells, z 10)
// facing: yaw for a person (0 = +z) and for you (PI = +z)
export const SEATS = {
  head: { p: V(19.4, 0, 31.5), ry: PI / 2, me: -PI / 2 }, far: { p: V(25.6, 0, 31.5), ry: -PI / 2, me: PI / 2 },
  n1: { p: V(21, 0, 30.4), ry: 0, me: PI }, n2: { p: V(22.5, 0, 30.4), ry: 0, me: PI }, n3: { p: V(24, 0, 30.4), ry: 0, me: PI },
  s1: { p: V(21, 0, 32.6), ry: PI, me: 0 }, s2: { p: V(22.5, 0, 32.6), ry: PI, me: 0 }, s3: { p: V(24, 0, 32.6), ry: PI, me: 0 },
};

// mood: 'pad' (on the launch pad, sky blue outside) | 'space' | 'jupiter' (the reveal, huge) | 'night' | 'alarm' | 'dark'
export function o9World(mood = 'space', opts = {}) {
  const rows = shipRows();
  const lights = [
    { cx: 13, cz: 2, int: 20, color: 0xd8e4ff }, { cx: 13, cz: 7, int: 12 }, { cx: 13, cz: 13, int: 12 }, { cx: 13, cz: 17, int: 10 },
    { cx: 5, cz: 6, int: 18, color: 0xffe2b8 }, { cx: 8, cz: 10, int: 20, color: 0xffd8a8 }, { cx: 4, cz: 10, int: 10, color: 0xffe0c0 },
    { cx: 20, cz: 9, int: 10 }, { cx: 25, cz: 12, int: 12, color: 0x9fe8ff }, { cx: 17, cz: 16, int: 8, color: 0x9fd8ff },
    { cx: 9, cz: 15, int: 14, color: 0xe8f4ff }, { cx: 3, cz: 15, int: 12, color: 0xb8f0e0 }, { cx: 13, cz: 21, int: 18, color: 0xe8f0ff }, { cx: 4, cz: 21, int: 10 },
    { cx: 16, cz: 6, int: 6, color: 0xffd8a8 }, { cx: 20, cz: 6, int: 6, color: 0xffd8a8 }, { cx: 24, cz: 6, int: 6, color: 0xffd8a8 }, { cx: 16, cz: 12, int: 6, color: 0xffd8a8 }, { cx: 20, cz: 12, int: 6, color: 0xffd8a8 },
  ];
  const L = new Level({ rows, style: 'ship', S: 3, H: 2.8, lights }); G.level = L; G.world.add(L.root);
  const R = L.root, ref = { L, mood };
  const add = (o, p, ry = 0, y = 0) => { o.position.set(p.x, y, p.z); o.rotation.y = ry; R.add(o); return o; };
  L.navBlock = new Set();
  const blockCell = (p) => L.navBlock.add(L.cellX(p.z) * L.W + L.cellX(p.x));
  G.scene.fog = new THREE.FogExp2(0x06080c, 0.012);
  ref.hemi = new THREE.HemisphereLight(0xc8d8f0, 0x3a3028, 0.35); G.world.add(ref.hemi);
  G.scene.environmentIntensity = 0.2;

  // ---- outside: stars, Earth or Jupiter
  ref.stars = TX.starField(2500, 900); G.world.add(ref.stars);
  ref.earth = new THREE.Mesh(new THREE.SphereGeometry(60, 40, 20), new THREE.MeshStandardMaterial({ map: earthTex(), roughness: 0.9, emissive: 0x0a1a30, emissiveIntensity: 0.3 }));
  ref.earth.position.set(40, -10, -200); ref.earth.visible = false; G.world.add(ref.earth);
  const sunL = new THREE.DirectionalLight(0xfff4e0, 1.2); sunL.position.set(200, 100, -100); G.world.add(sunL);
  ref.jupiter = M.makeJupiter(mood === 'jupiter' ? 420 : 40, true); ref.jupiter.position.set(-500, 30, 40); G.world.add(ref.jupiter);
  ref.jupiter.visible = mood !== 'pad';
  if (mood === 'jupiter') ref.jupiter.position.set(-700, -80, 120);
  ref.europa = new THREE.Mesh(new THREE.SphereGeometry(18, 32, 16), new THREE.MeshBasicMaterial({ map: TX.europaTex() })); ref.europa.position.set(-300, 40, -60); ref.europa.visible = mood === 'jupiter'; G.world.add(ref.europa);
  if (mood === 'pad') {   // the pad: blue sky through the glass, the gantry right there
    G.scene.background = new THREE.Color(0x8ab8e0); ref.stars.visible = false;
    const gan = new THREE.Group(); G.world.add(gan); gan.position.set(-16, 0, 26); ref.gantry = gan;
    const red = stdM(0xa83a22, { roughness: 0.6, metalness: 0.4 });
    for (let y = -38; y < 30; y += 4) { box(gan, 0.4, 4, 0.4, red, 0, y, -6); box(gan, 0.4, 4, 0.4, red, 0, y, 6); box(gan, 0.3, 0.3, 12, red, 0, y, 0); box(gan, 4, 0.3, 0.3, red, 2, y, 6); }
    ref.padGround = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), stdM(0x9a9480)); ref.padGround.rotation.x = -PI / 2; ref.padGround.position.y = -40; G.world.add(ref.padGround);
  } else G.scene.background = new THREE.Color(0x000000);

  // ---- cockpit: two seats, a fold-down jump seat that nobody planned for
  ref.consoles = [];
  for (const [cx, t, lines] of [[11.3, 'NAV', ['ODYSSEY-9', 'TGT: JUPITER', 'T+ 000:00:00']], [13, 'SYS', ['O2   98%', 'CO2  0.3%', 'HULL OK']], [14.7, 'COMMS', ['DSN LINK OK', 'HOUSTON', 'DLY 00:00:01']]]) {
    const c = add(M.makeConsole(lines, '#59ff9c', t), V((cx + 0.5) * 3, 0, 1.6)); L.colliderFor(c, 1.6, 0.9, 1.4); ref.consoles.push(c);
  }
  ref.seatP = add(M.makeSeat(), OS.pilot, PI); ref.seatC = add(M.makeSeat(), OS.copilot, PI);
  ref.seatL = add(M.makeSeat(), C(11, 3, 0.4, 0), PI); ref.seatR = add(M.makeSeat(), C(15, 3, -0.4, 0), PI);
  { const js = new THREE.Group(); box(js, 0.5, 0.06, 0.4, stdM(0x4a4a40), 0, 0.5, 0); box(js, 0.5, 0.55, 0.05, stdM(0x4a4a40), 0, 0.78, 0.2); add(js, OS.jump); ref.jumpSeat = js;
    const tag = doorPlate('JUMP SEAT', null); tag.scale.setScalar(0.5); tag.position.set(0, 1.15, 0.24); tag.rotation.y = PI; js.add(tag); }

  // ---- the commons: galley along the north wall, the long table, the great window to the west
  const counter = stdM(0xe8e2d4, { roughness: 0.5 }), cab = stdM(0x8a8070);
  const gal = add(new THREE.Group(), C(7, 5, 0, -1.1));
  box(gal, 14, 0.9, 0.62, cab, 0, 0.45, 0); box(gal, 14.1, 0.05, 0.66, counter, 0, 0.92, 0); L.addCollider(gal.position.x - 7, gal.position.x + 7, gal.position.z - 0.35, gal.position.z + 0.35, 1);
  // the coffee machine (it breaks; Case fixes it)
  ref.coffee = new THREE.Group(); add(ref.coffee, OS.coffee.clone().setZ(gal.position.z), 0, 0.95);
  box(ref.coffee, 0.42, 0.55, 0.36, stdM(0x2a2c30, { roughness: 0.35, metalness: 0.5 }), 0, 0.28, 0);
  ref.coffeeLed = box(ref.coffee, 0.05, 0.03, 0.01, new THREE.MeshBasicMaterial({ color: 0x40ff60 }), 0.12, 0.45, 0.185);
  box(ref.coffee, 0.18, 0.04, 0.12, stdM(0x111111), 0, 0.06, 0.12);
  // the long table + seats
  const tbl = add(new THREE.Group(), V(22.5, 0, 31.5));
  box(tbl, 4.8, 0.06, 1.3, stdM(0xd8d0c0, { roughness: 0.4 }), 0, 0.76, 0); box(tbl, 0.3, 0.74, 0.3, stdM(0x6a6a6a), -1.8, 0.37, 0); box(tbl, 0.3, 0.74, 0.3, stdM(0x6a6a6a), 1.8, 0.37, 0);
  L.addCollider(tbl.position.x - 2.4, tbl.position.x + 2.4, tbl.position.z - 0.65, tbl.position.z + 0.65, 0.8);
  for (let dx = -3; dx <= 3; dx += 3) blockCell(V(tbl.position.x + dx * 0.6, 0, tbl.position.z));
  ref.chairs = [];
  for (const k in SEATS) { const st = SEATS[k], ch = add(M.makeSeat(), st.p, st.ry + PI); ch.scale.setScalar(0.85); ref.chairs.push(ch); }
  // the window ledge (you sit here to see Jupiter)
  box(R, 0.6, 0.45, 18, stdM(0x6a6a70), 9.35, 0.22, 27);
  // signs
  const sign = (text, p, ry, col) => { const s = M.makeSign(text, col); s.position.set(p.x, 2.45, p.z); s.rotation.y = ry; R.add(s); };
  sign('COCKPIT', C(13, 4, 0, 1.52), 0); sign('COMMONS', C(12, 8, 1.52, 0), PI / 2); sign('COMMONS', C(12, 11, 1.52, 0), PI / 2);
  sign('QUARTERS', C(14, 9, -1.52, 0), -PI / 2); sign('MEDICAL', C(12, 15, 1.52, 0), PI / 2); sign('CAMERA ROOM', C(14, 16, -1.52, 0), -PI / 2);
  sign('ESCAPE PODS', C(13, 19, 0, -1.52), PI); sign('COMMS', C(24, 10, 0, -1.52), PI); sign('RESEARCH', C(6, 15, 1.52, 0), PI / 2); sign('AIRLOCK', C(7, 21, 1.52, 0), PI / 2);

  // ---- quarters: a bunk, a desk, a plate with each one's symbol. Joe's was a storage room last week.
  ref.q = {};
  const Q = { case: [16, 6, 1], darren: [20, 6, 1], forest: [24, 6, 1], matteo: [16, 12, -1], joe: [20, 12, -1] };
  for (const k in Q) {
    const [cx, cz, s] = Q[k], doorZ = s > 0 ? 8 : 10, back = s > 0 ? 6 : 12;
    const bunk = add(M.makeBunk(), C(cx + 1, back, 0, s > 0 ? -0.5 : 0.5), 0); bunk.scale.setScalar(0.9); L.colliderFor(bunk, 2.0, 1.0, 2.4);
    const desk = add(new THREE.Group(), C(cx - 1, back, 0.2, s > 0 ? -0.9 : 0.9)); box(desk, 1.3, 0.05, 0.6, woodMat(), 0, 0.74, 0); box(desk, 1.2, 0.72, 0.05, stdM(0x6a6a6a), 0, 0.36, 0);
    L.addCollider(desk.position.x - 0.65, desk.position.x + 0.65, desk.position.z - 0.3, desk.position.z + 0.3, 0.8);
    const plate = doorPlate(k === 'joe' ? 'STORAGE' : ({ case: 'BAKER', darren: 'WATKINS', forest: 'WALDRON', matteo: 'ALGO' })[k], k === 'joe' ? null : SYMBOL[k]);
    plate.position.set((cx + 0.5) * 3, 2.35, (doorZ + 0.5) * 3 + (s > 0 ? 1.52 : -1.52)); plate.rotation.y = s > 0 ? 0 : PI; R.add(plate);
    ref.q[k] = { desk, center: C(cx, s > 0 ? 6 : 11, 0, 1.5), plate };
  }
  // Joe's plate: STORAGE, with a strip of tape over it and BARTOLOZZI in marker
  { const t = canvasTex(256, 40, (x, w, h) => { x.fillStyle = '#e8e0c8'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; x.font = 'bold 24px cursive, sans-serif'; x.fillText('BARTOLOZZI', 30, 30); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.11), new THREE.MeshStandardMaterial({ map: t })); m.position.copy(ref.q.joe.plate.position); m.position.z -= 0.01; m.rotation.y = PI; m.rotation.z = 0.06; R.add(m); }
  // Joe's room still has the storage in it
  for (const [dx, dz] of [[0.9, -0.2], [1.3, 0.7]]) { const c = add(M.makeCrate(0.8, 0.8, 0.8, 'SPARES'), C(19, 12, dx, dz), 0.2); L.colliderFor(c, 0.8, 0.8, 0.8); }

  // ---- medical, research
  { const bed = add(new THREE.Group(), C(9, 16, 0, 0.3)); box(bed, 0.9, 0.6, 2.0, stdM(0xe0e6ea), 0, 0.3, 0); box(bed, 0.8, 0.12, 0.4, stdM(0xffffff), 0, 0.66, -0.75); L.addCollider(bed.position.x - 0.45, bed.position.x + 0.45, bed.position.z - 1, bed.position.z + 1, 0.8); ref.medBed = bed; blockCell(bed.position); }
  add(M.makeLocker(false).root, C(11, 14, 0.9, -0.9), -PI / 2);
  { const c = add(M.makeConsole(['SAMPLE 06-E', 'EUROPA ICE', 'CORE 3/9'], '#9fe8ff', 'LAB'), C(3, 14, 0, -1.0)); L.colliderFor(c, 1.6, 0.9, 1.4); ref.labConsole = c; }
  { const ct = M.makeContainment(); ct.key.group.visible = false; add(ct.root, C(3, 16, 0, 0.6)); ref.cont = ct; }

  // ---- the camera room: a wall of CRTs (the feeds draw themselves; see feeds())
  ref.camWall = add(new THREE.Group(), C(17, 15, 0, -1.2));
  box(ref.camWall, 4.6, 1.6, 0.4, stdM(0x2a2c30), 0, 1.5, 0); L.addCollider(ref.camWall.position.x - 2.3, ref.camWall.position.x + 2.3, ref.camWall.position.z - 0.3, ref.camWall.position.z + 0.3, 2.4);
  ref.feedCanvas = document.createElement('canvas'); ref.feedCanvas.width = 512; ref.feedCanvas.height = 192;
  ref.feedTex = new THREE.CanvasTexture(ref.feedCanvas); ref.feedTex.colorSpace = THREE.SRGBColorSpace;
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 1.4), new THREE.MeshBasicMaterial({ map: ref.feedTex })); m.position.set(0, 1.5, 0.21); ref.camWall.add(m); ref.feedScreen = m; }
  { const d = add(new THREE.Group(), C(17, 16, 0, -0.2)); box(d, 2.4, 0.05, 0.8, stdM(0x4a4a4e), 0, 0.76, 0); L.addCollider(d.position.x - 1.2, d.position.x + 1.2, d.position.z - 0.4, d.position.z + 0.4, 0.8); ref.camDesk = d; }
  { const ch = add(M.makeSeat(), C(17, 16, 0, 0.75), 0); ch.scale.setScalar(0.85); }
  { const c = add(M.makeConsole(['DSN LINK OK', 'EUROPA ARRAY', 'RX 1420.4 MHz'], '#59ff9c', 'COMMS'), C(25, 13, 0, 0.9), PI); L.colliderFor(c, 1.6, 0.9, 1.4); ref.commsConsole = c; }

  // ---- pods: two, side by side. One leaves.
  ref.pods = [];
  for (const p of [OS.podL, OS.podR]) { const pod = M.makeEscapePod(); pod.root.position.set(p.x, 0, p.z + 1.6); pod.root.rotation.y = PI; if (pod.flames) pod.flames.visible = false; R.add(pod.root); L.addCollider(p.x - 1.8, p.x + 1.8, p.z - 0.3, p.z + 3.5, 3.5); ref.pods.push(pod); }
  // ---- the airlock: a hatch to nothing
  { const h = add(new THREE.Group(), C(3, 21, -1.4, 0)); box(h, 0.2, 2.2, 1.6, stdM(0x8a8e94, { metalness: 0.6, roughness: 0.4 }), 0, 1.1, 0); ref.hatch = h; }

  // the photo board in the commons: the group photo goes up in chapter 2
  ref.board = add(new THREE.Group(), C(11, 7, 1.45, 0), -PI / 2);
  box(ref.board, 1.4, 0.9, 0.04, stdM(0x8a6a4a), 0, 1.6, 0);
  ref.boardPhoto = photoFrame(opts.photo ?? 0, 0.5); ref.boardPhoto.position.set(0, 1.62, 0.03); ref.boardPhoto.visible = opts.photo != null; ref.board.add(ref.boardPhoto);

  // ---- engineering panels: Case's rounds (scrubber, water, breaker, pod clamps, hatch seal, comms power)
  ref.st = {};
  const metalM = photoMat('o9_metal', 1, 1, 0xb8bcc0, { roughness: 0.5, metalness: 0.4, normal: 0.6 });
  const station = (k, title, x, z, ry, use) => {
    const g = add(new THREE.Group(), V(x, 0, z), ry);
    box(g, 0.95, 1.15, 0.22, metalM, 0, 1.35, 0);
    const t = canvasTex(256, 300, (c, w, h) => {
      c.fillStyle = '#d8dcd8'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; c.font = 'bold 22px monospace'; c.fillText(title, 14, 32);
      c.strokeStyle = '#333'; c.lineWidth = 4; c.beginPath(); c.arc(128, 150, 70, PI * 0.8, PI * 2.2); c.stroke();
      c.strokeStyle = '#2f9a4f'; c.lineWidth = 10; c.beginPath(); c.arc(128, 150, 62, PI * 1.55, PI * 1.85); c.stroke();
      c.fillStyle = '#555'; for (let i = 0; i < 4; i++) c.fillRect(30 + i * 52, 250, 30, 22);
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.0), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); face.position.set(0, 1.35, 0.115); g.add(face);
    const led = box(g, 0.07, 0.07, 0.02, new THREE.MeshBasicMaterial({ color: 0x40ff60 }), 0.36, 1.82, 0.12);
    const st = { g, at: use, led, set: (ok) => led.material.color.setHex(ok === true ? 0x40ff60 : ok === 'warn' ? 0xffb020 : 0xff3020) };
    ref.st[k] = st; return st;
  };
  station('scrub', 'CO2 SCRUB', 33, 60.25, 0, V(33, 0, 61.6));
  station('clamp', 'POD CLAMPS', 52.5, 60.25, 0, V(52.5, 0, 61.6));
  station('seal', 'HATCH SEAL', 15, 60.25, 0, V(15, 0, 61.6));
  station('reclaim', 'H2O RECLAIM', 30, 53.75, PI, V(30, 0, 52.3));
  station('breaker', 'NAV BUS', 47.75, 7.5, -PI / 2, V(46.3, 0, 7.5));
  station('power', 'COMMS PWR', 83.75, 36, -PI / 2, V(82.3, 0, 36));

  // ---- the lounge end of the commons: two couches and the movie screen (movie night, Darren's tape)
  ref.couchSeats = [];
  for (const cx of [21.3, 23.7]) {
    const c = couch(0x5a6a7a, { n: 3, w: 2.2 }); c.position.set(cx, 0, 35.4); R.add(c); L.addCollider(cx - 1.1, cx + 1.1, 34.85, 35.15, 0.9);
    for (const dx of [-0.6, 0, 0.6]) ref.couchSeats.push(V(cx + dx, 0, 35.5));
  }
  ref.movieCanvas = document.createElement('canvas'); ref.movieCanvas.width = 320; ref.movieCanvas.height = 180;
  ref.movieTex = new THREE.CanvasTexture(ref.movieCanvas); ref.movieTex.colorSpace = THREE.SRGBColorSpace;
  { const fr = add(new THREE.Group(), V(22.5, 0, 38.75), PI); box(fr, 3.3, 1.95, 0.08, stdM(0x1a1a1c), 0, 1.65, 0);
    ref.movieScreen = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.75), new THREE.MeshBasicMaterial({ map: ref.movieTex, color: 0x303030 })); ref.movieScreen.position.set(0, 1.65, 0.05); fr.add(ref.movieScreen); }
  // a tape deck on the galley counter (music)
  ref.deck = add(new THREE.Group(), V(26, 0, 15.4), 0, 0.94);
  box(ref.deck, 0.46, 0.14, 0.26, stdM(0x2a2a2c), 0, 0.07, 0); for (const dx of [-0.15, 0.15]) cyl(ref.deck, 0.055, 0.055, 0.02, stdM(0x555555), dx, 0.09, 0.131, 12).rotation.x = PI / 2;
  ref.deckLed = box(ref.deck, 0.03, 0.02, 0.01, new THREE.MeshBasicMaterial({ color: 0x331111 }), 0, 0.12, 0.131);

  // ---- the photographed surfaces: painted panels, grip matting, light-strip ceiling tiles
  { const swap = new Map();
    const wall = photoMat('o9_wall', 2, 2, 0xd8d2c4, { roughness: 0.7, normal: 1 }), floor = photoMat('o9_floor', 3, 3, 0x3a3a3c, { roughness: 0.9, normal: 1 }), ceil = photoMat('o9_ceiling', 1, 1, 0xdedad0, { roughness: 0.6, normal: 0.6 });
    if (L.mats) { if (wall.map) swap.set(L.mats.wallMat, wall); if (floor.map) swap.set(L.mats.floorMat, floor); if (ceil.map) swap.set(L.mats.ceilMat, ceil); }
    if (swap.size) L.root.traverse((o) => { if (o.material && swap.has(o.material)) o.material = swap.get(o.material); });
    // cable runs on the spine walls
    const cab = photoMat('o9_cables', 1, 3, 0x6a6a6a, { roughness: 0.7, normal: 1 });
    if (cab.map) for (const z of [19.5, 37.5, 55.5]) for (const [x, ry] of [[39.04, PI / 2], [41.96, -PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 2.6), cab); m.position.set(x, 1.4, z); m.rotation.y = ry; R.add(m); }
    // quilted padding over each bunk
    const pad = photoMat('o9_pad', 2, 1, 0xd8ccb0, { roughness: 0.95, normal: 1 });
    if (pad.map) for (const k in Q) { const [cx, , sd] = Q[k], m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), pad); m.position.set((cx + 1.5) * 3, 1.15, sd > 0 ? 18.04 : 38.96); m.rotation.y = sd > 0 ? 0 : PI; R.add(m); }
    // the cockpit's switch console under the windows
    const pan = photoMat('o9_panel', 10, 1, 0x6a6e72, { roughness: 0.6, metalness: 0.3, normal: 0.8 });
    if (pan.map) { const cm = new THREE.Mesh(new THREE.BoxGeometry(13, 0.9, 0.5), [metalM, metalM, metalM, metalM, pan, metalM]); cm.position.set(40.5, 0.45, 3.4); R.add(cm); L.addCollider(34, 47, 3.15, 3.65, 0.9); }
    // stowage bags hanging in the pod bay
    const bag = photoMat('o9_cloth', 1, 1, 0xd8d2c4, { roughness: 0.95, normal: 1 });
    if (bag.map) for (const x of [27, 28.2, 54, 55.2]) box(R, 1.0, 1.1, 0.35, bag, x, 1.5, 60.4);
  }

  // emergency red
  ref.red = [C(13, 6), C(7, 8), C(13, 14), C(20, 9), C(13, 21), C(17, 16)].map((p) => { const l = new THREE.PointLight(0xff2a14, 0, 12, 1.5); l.position.set(p.x, 2.5, p.z); G.world.add(l); return l; });
  ref.setMood = (m) => {
    ref.mood = m; const night = m === 'night', alarm = m === 'alarm', dark = m === 'dark';
    L.lights.forEach((l) => { l.userData.base = l.userData.base0 ?? (l.userData.base0 = l.userData.base ?? l.intensity); l.userData.base = l.userData.base0 * (night ? 0.28 : dark ? 0.04 : alarm ? 0.4 : 1); l.intensity = l.userData.base; });
    if (L.stripMat) { L.stripMat.emissive.setHex(alarm ? 0xff2010 : night ? 0x4060a0 : 0xbfe0ff); L.stripMat.emissiveIntensity = dark ? 0.1 : night ? 0.8 : 2; }
    ref.hemi.intensity = night ? 0.12 : dark ? 0.03 : 0.35;
  };
  G.updaters.push(() => { const a = ref.mood === 'alarm', d = ref.mood === 'dark'; const p = 0.5 + 0.5 * Math.sin(G.gameTime * 5); ref.red.forEach((l) => { l.intensity = a ? 3 * (0.3 + p * 0.7) : d ? 1.4 : 0; }); });
  ref.setMood(mood === 'night' || mood === 'alarm' || mood === 'dark' ? mood : 'normal');
  G.shipRef = null;
  return ref;
}
// a quick, cheap Earth: oceans, a few continents, cloud streaks
function earthTex() {
  return canvasTex(512, 256, (x, w, h) => {
    x.fillStyle = '#1a4a8a'; x.fillRect(0, 0, w, h);
    const blob = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * PI * 2, rr = r * (0.7 + 0.3 * Math.sin(a * 3 + cx) * Math.cos(a * 2 + cy)); x.lineTo(cx + Math.cos(a) * rr * 1.4, cy + Math.sin(a) * rr); } x.fill(); };
    blob(120, 90, 40, '#4a7a3a'); blob(150, 160, 28, '#5a8a3a'); blob(280, 80, 50, '#6a8a4a'); blob(300, 150, 34, '#8a7a4a'); blob(420, 110, 30, '#4a7a3a');
    x.fillStyle = '#f4f8ff'; x.fillRect(0, 0, w, 14); x.fillRect(0, h - 14, w, 14);
    x.globalAlpha = 0.5; for (let i = 0; i < 40; i++) { x.fillStyle = '#fff'; x.fillRect(rand(0, w), rand(20, h - 20), rand(30, 90), rand(2, 5)); } x.globalAlpha = 1;
  });
}
