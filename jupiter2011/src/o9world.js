// The places of Mission One: Case's house in Virginia, the van, and ODYSSEY-9.
import { THREE, G, rand } from './core.js';
import * as M from './models.js';
import * as TX from './textures.js';
import { Level } from './level.js';
import { dressShip } from './o9dress.js';
import { couch, table as ftable, chair as fchair, mattress, woodMat, fabricMat } from './furniture.js';
import { drywallTex, woodTex, linoTex } from './waldron.js';
import { canvasTex, portrait } from './story.js';
import { makeLamp, calTex, doorPlate, photoFrame, box, cyl, stdM, blockLevel, symbolDraw, SYMBOL, photoMat } from './odyssey.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };

export { houseWorld, HS, vanWorld } from './house.js';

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

  // what the ship looks like by now: launch day it's bare and new; every chapter after, more of five people living in it
  dressShip(R, L, opts.lived ?? ({ 0: 0, 1: 0, 2: 0.35, 3: 0.6, 4: 0.75, 5: 0.85 }[G.chapter] ?? 1));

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
