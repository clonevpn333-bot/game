// Map layouts and set dressing for the Odyssey 9 (THE BLACK BOX) interior and the surface of Europa.
import { THREE, rand } from './core.js';
import * as M from './models.js';
import { Level } from './level.js';
import { photoImg } from './phototex.js';

const PI = Math.PI;

// Legend: # wall, w window, . floor, lowercase = door id, Uppercase = named marker (floor)
export const SHIP_ROWS = [
  '########wwwwwww#########################', // 0
  '########.......#########################', // 1
  '########...F...#########################', // 2
  '########.......#########################', // 3
  '###########c############################', // 4
  '###########.############################', // 5
  '###....####.####....####################', // 6
  '###....q.......a....#####..............#', // 7
  '###.P..####.####....#####..............#', // 8
  '###....####.####....#####..............#', // 9
  '###########.#############..............#', // 10
  '#########.......#########..............#', // 11
  '########w.......#########..............#', // 12
  '########w...G...b.......n..............#', // 13
  '########w.......####.####......A.......#', // 14
  '#########.......####.####..............#', // 15
  '###########e########.####..............#', // 16
  '######.........#####d####..............#', // 17
  '######.........##.....###..............#', // 18
  '##...#....S....##..M..###..............#', // 19
  '##...h.........##.....k.l..............#', // 20
  '##...#.........##.....###..............#', // 21
  '#################.....#########m########', // 22
  '###################p#####..............#', // 23
  '###################.#####..............#', // 24
  '###########............##..............#', // 25
  '###########............##......B.......#', // 26
  '###########.....E.......r..............#', // 27
  '###########............##..............#', // 28
  '###########............##..............#', // 29
  '###########............##..............#', // 30
  '########################################', // 31
];

export const SHIP_VENTS = {
  cockpit: [[9, 2], [13, 2], [11, 1]],
  corridor: [[11, 5], [11, 9], [9, 7], [13, 7]],
  commons: [[10, 12], [14, 14], [12, 11], [10, 15], [15, 12]],
  engineering: [[7, 18], [13, 20], [8, 21], [12, 17], [14, 18], [6, 20]],
  cargo: [[18, 20], [20, 21], [19, 13]],
  hold: [[26, 9], [33, 8], [37, 13], [26, 19], [37, 20], [31, 15]],
  freezer: [[26, 24], [37, 29], [31, 30]],
  podbay: [[12, 26], [22, 26], [17, 30], [12, 30]],
};

export function buildShip(opts = {}) {
  const lights = [
    { cx: 11.5, cz: 2.4, int: 26, color: 0xcfe0ff },
    { cx: 11.5, cz: 7.5, int: 20 },
    { cx: 5, cz: 8, int: 18, color: 0xffe2c0 },
    { cx: 18, cz: 8, int: 20 },
    { cx: 12.5, cz: 12.2, int: 24, color: 0xffd6a8 },
    { cx: 12.5, cz: 15, int: 18, color: 0xffcf9a },
    { cx: 11.5, cz: 1.1, int: 16, color: 0xff9a50 },
    { cx: 19.5, cz: 13.5, int: 14 },
    { cx: 8, cz: 19.5, int: 18, color: 0x9fe8ff },
    { cx: 19.5, cz: 20.5, int: 18, color: 0xffe9c8 },
    // the food holds and the pod bay: big sodium lamps up in the dark
    { cx: 28.5, cz: 10.5, int: 40, color: 0xffd9a0, y: 8, dist: 30 }, { cx: 35.5, cz: 10.5, int: 40, color: 0xffd9a0, y: 8, dist: 30 },
    { cx: 28.5, cz: 17.5, int: 40, color: 0xffd9a0, y: 8, dist: 30 }, { cx: 35.5, cz: 17.5, int: 40, color: 0xffd9a0, y: 8, dist: 30 },
    { cx: 22, cz: 13.5, int: 14 },
    { cx: 28.5, cz: 26.5, int: 30, color: 0xa8e0ff, y: 5.6, dist: 24 }, { cx: 35.5, cz: 27.5, int: 30, color: 0xa8e0ff, y: 5.6, dist: 24 },
    { cx: 14.5, cz: 27.5, int: 30, color: 0xe8f0ff, y: 6, dist: 24 }, { cx: 20, cz: 27.5, int: 30, color: 0xe8f0ff, y: 6, dist: 24 },
  ];
  const tall = [{ x0: 25, z0: 7, x1: 38, z1: 21, h: 10 }, { x0: 25, z0: 23, x1: 38, z1: 30, h: 7 }, { x0: 11, z0: 25, x1: 22, z1: 30, h: 7.5 }];
  const L = new Level({ rows: SHIP_ROWS, style: 'ship', S: 4, H: 3.6, lights, tall });
  const R = L.root, S = L.S;
  const add = (o, x, z, ry = 0, y = 0) => { o.position.set(x, y, z); o.rotation.y = ry; R.add(o); return o; };
  const ref = { level: L };

  // --- cockpit ---
  ref.consoles = [];
  [[38, 'SYS', ['O2   98%', 'CO2  0.3%', 'HULL OK']], [46, 'NAV', ['TARGET: JUPITER', 'DIST 0.42 AU', 'ETA 04:11:52']], [54, 'COMMS', ['DSN LINK  OK', 'DELAY 41m 12s', 'HOUSTON']]].forEach(([x, t, lines]) => {
    const c = add(M.makeConsole(lines, '#59ff9c', t), x, 5.1, 0); ref.consoles.push(c);
    L.colliderFor(c, 1.6, 0.9, 1.4);
  });
  ref.pilotSeat = add(M.makeSeat(), 43.5, 7.2, PI);
  ref.cmdSeat = add(M.makeSeat(), 48.5, 7.2, PI);
  for (const s of ref.consoles) s.userData.title = true;
  const sideL = add(M.makeConsole(['ATT  +0.02', 'ROLL  0.00', 'PITCH -1.3'], '#7fd6ff', 'RCS'), 33, 11, PI / 2); L.colliderFor(sideL, 1.6, 0.9, 1.4);
  const sideR = add(M.makeConsole(['REACTOR 98%', 'COOLANT OK', 'BUS A/B OK'], '#7fd6ff', 'PWR'), 59, 11, -PI / 2); L.colliderFor(sideR, 1.6, 0.9, 1.4);

  // --- signs above doors ---
  const sign = (text, x, y, z, ry, col) => { const s = M.makeSign(text, col); s.position.set(x, y, z); s.rotation.y = ry; R.add(s); };
  sign('COCKPIT', 46, 3.0, 18.32, 0); sign('COMMONS', 46, 3.0, 17.68, PI);
  sign('CREW QUARTERS', 30.32, 3.0, 30, PI / 2); sign('ARMORY', 61.68, 3.0, 30, -PI / 2, '#ff5a2a');
  sign('ENGINEERING', 46, 3.0, 65.68, PI); sign('CARGO BAY', 65.68, 3.0, 54, -PI / 2);
  sign('CARGO BAY', 82, 3.0, 69.68, PI);

  // --- quarters ---
  for (const z of [26.2, 31.2, 37.8]) { const b = add(M.makeBunk(), 13.1, z, PI / 2); L.colliderFor(b, 2.2, 1.0, 2.6); }
  const qc = add(M.makeCrate(1.0, 0.8, 1.0, 'PERSONAL'), 26, 38.5, 0.3); L.colliderFor(qc, 1, 1, 0.8);

  // --- armory ---
  ref.locker = M.makeLocker(false); add(ref.locker.root, 71, 39.3, PI); L.colliderFor(ref.locker.root, 1.4, 0.6, 2.3);
  const rack = add(M.makeCrate(2.4, 1.0, 0.8, 'MUNITIONS'), 76, 38.9, 0); L.colliderFor(rack, 2.4, 0.8, 1);
  ref.targetSpots = [new THREE.Vector3(78.6, 1.7, 26.5), new THREE.Vector3(78.6, 2.3, 31.5), new THREE.Vector3(78.6, 1.4, 36)];

  // --- commons ---
  const t1 = add(M.makeTable(), 50, 50.5, 0); L.addCollider(48.4, 51.6, 49.7, 51.3, 1);
  const t2 = add(M.makeTable(), 50, 58.5, 0); L.addCollider(48.4, 51.6, 57.7, 59.3, 1);
  const counter = add(M.makeCrate(4, 1.0, 0.8, 'GALLEY'), 61.5, 46.0, 0); L.colliderFor(counter, 4, 0.8, 1);
  const fridge = add(M.makeCrate(1.2, 2.2, 0.9, 'SNACKS'), 38.6, 46, 0); L.colliderFor(fridge, 1.2, 0.9, 2.2);

  // --- engineering ---
  ref.reactor = M.makeReactor(); add(ref.reactor.root, 42, 78); L.addCollider(39.8, 44.2, 75.8, 80.2, 3.6);
  ref.breakers = [];
  [[24.15, 78, PI / 2], [59.85, 72, -PI / 2], [52, 87.85, PI]].forEach(([x, z, r]) => { const b = M.makeBreaker(); add(b.root, x, z, r); ref.breakers.push(b); });
  ref.engLocker = M.makeLocker(false); add(ref.engLocker.root, 30, 68.4, 0); L.colliderFor(ref.engLocker.root, 1.4, 0.6, 2.3);
  for (const [x, z] of [[26, 85], [57, 84], [55, 70]]) { const c = add(M.makeCrate(1.4, 1.4, 1.4, 'COOLANT'), x, z, rand(-0.3, 0.3)); L.colliderFor(c, 1.4, 1.4, 1.4, 0.1); }
  const ec = add(M.makeConsole(['CORE TEMP 611K', 'FLUX NOMINAL', 'SCRAM: ARMED'], '#ffd23b', 'REACTOR'), 34, 70.2, 0); L.colliderFor(ec, 1.6, 0.9, 1.4);
  ref.engConsole = ec;
  for (const z of [70, 86]) { const p = add(M.makePipeRun(30), 42, z + (z < 80 ? -1.6 : 1.6), 0); }

  // --- cargo ---
  for (const [x, z, w, h] of [[71, 75, 1.6, 1.6], [71, 89.5, 2, 1.2], [86, 75, 1.4, 2.2], [71, 77, 1.2, 1.0]]) { const c = add(M.makeCrate(w, h, w, 'BLACK BOX'), x, z, rand(-0.2, 0.2)); L.colliderFor(c, w, w, h, 0.1); }
  { const c = add(M.makeCrate(1.8, 1.6, 1.8, 'BLACK BOX · LOT 9'), 82.5, 87.5, 0.15); L.colliderFor(c, 1.8, 1.8, 1.6); }

  // --- FOOD HOLD A: industrial pallet racks, four storeys of rations, forklift aisles between ---
  ref.racks = [];
  {
    const up = [], shelf = [], box = [], RX = [108, 118, 128, 138, 148];   // rack runs along z
    for (const x of RX) {
      const z0 = 34, z1 = (x === 128) ? 58 : 82;   // the middle run stops short: a cross-aisle to the far end
      for (let z = z0; z <= z1; z += 4) { up.push([x - 1.1, z]); up.push([x + 1.1, z]); }
      for (const y of [0.15, 2.3, 4.5, 6.7]) shelf.push([x, (z0 + z1) / 2, y, z1 - z0]);
      for (let z = z0 + 2; z < z1; z += 4) for (const y of [0.15, 2.3, 4.5, 6.7]) if (Math.random() < 0.82) box.push([x + rand(-0.15, 0.15), z + rand(-0.3, 0.3), y, rand(0.85, 1.25)]);
      L.addCollider(x - 1.4, x + 1.4, z0 - 0.4, z1 + 0.4, 8.6);
      ref.racks.push({ x, z0, z1 });
    }
    // the second half of the middle run, past the cross-aisle
    { const x = 128, z0 = 66, z1 = 82; for (let z = z0; z <= z1; z += 4) { up.push([x - 1.1, z]); up.push([x + 1.1, z]); }
      for (const y of [0.15, 2.3, 4.5, 6.7]) shelf.push([x, (z0 + z1) / 2, y, z1 - z0]);
      for (let z = z0 + 2; z < z1; z += 4) for (const y of [0.15, 2.3, 4.5, 6.7]) if (Math.random() < 0.82) box.push([x, z, y, rand(0.85, 1.25)]);
      L.addCollider(x - 1.4, x + 1.4, z0 - 0.4, z1 + 0.4, 8.6); }
    const yellow = new THREE.MeshStandardMaterial({ color: 0xd8a21a, roughness: 0.6, metalness: 0.4 });
    const blue = new THREE.MeshStandardMaterial({ color: 0x2c4f86, roughness: 0.55, metalness: 0.5 });
    const im = (geo, mat, list, fn) => { const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); list.forEach((it, i) => { fn(it, o); o.updateMatrix(); m.setMatrixAt(i, o.matrix); o.scale.set(1, 1, 1); }); m.castShadow = false; m.receiveShadow = true; R.add(m); return m; };
    im(new THREE.BoxGeometry(0.14, 8.4, 0.14), blue, up, ([x, z], o) => o.position.set(x, 4.2, z));
    im(new THREE.BoxGeometry(2.4, 0.1, 1), yellow, shelf, ([x, z, y, len], o) => { o.position.set(x, y + 0.05, z); o.scale.set(1, 1, len); });
    const crateM = new THREE.MeshStandardMaterial({ map: stencilCrate(), roughness: 0.8 });
    im(new THREE.BoxGeometry(1.9, 1, 1.9), crateM, box, ([x, z, y, h], o) => { o.position.set(x, y + 0.1 + h * 0.85 / 2 + 0.05, z); o.scale.set(1, h * 0.85, 1); o.rotation.y = (Math.random() - 0.5) * 0.08; });
    // floor stripes for the forklift lanes, a forklift, loose pallets
    const lane = new THREE.MeshBasicMaterial({ color: 0xc9a227 });
    for (const x of [103, 113, 123, 133, 143, 153]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 52).rotateX(-PI / 2), lane); m.position.set(x, 0.012, 58); R.add(m); }
    const fork = M.makeCrate(1.6, 1.8, 2.6, 'FORKLIFT 03'); add(fork, 123, 88 - 7, 0.2); L.colliderFor(fork, 1.6, 2.6, 1.8);
    for (const [x, z] of [[103, 40], [113, 70], [143, 46], [153, 64]]) { const c = add(M.makeCrate(1.8, 1.1, 1.8, 'RATIONS'), x, z, rand(-0.4, 0.4)); L.colliderFor(c, 1.8, 1.8, 1.1, 0.1); }
  }
  // --- FOOD HOLD B: the freezer. Frost, hanging plastic, a wall of pudding ---
  {
    const frost = new THREE.MeshStandardMaterial({ color: 0xcfe6f2, roughness: 0.35, metalness: 0.2 });
    for (const [x, z] of [[108, 100], [108, 116], [124, 100], [124, 116], [140, 100], [140, 116], [152, 108]]) {
      const c = add(M.makeCrate(2.6, 2.4, 3.2, 'PUDDING · KEEP FROZEN'), x, z, 0); L.colliderFor(c, 2.6, 3.2, 2.4);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.12, 3.3), frost); cap.position.set(x, 2.46, z); R.add(cap);
    }
  }
  // --- POD BAY: two escape pods in their cradles ---
  ref.pods = [];
  for (const [x, z] of [[56, 118], [80, 118], [68, 120]]) {
    const pod = M.makeEscapePod(); pod.root.position.set(x, 0, z); pod.root.rotation.y = PI; if (pod.flames) pod.flames.visible = false; R.add(pod.root);
    L.addCollider(x - 1.9, x + 1.9, z - 1.9, z + 1.9, 3.5); ref.pods.push(pod);
  }
  // --- CARGO AIRLOCK 2: a booth against the east hull of Food Hold A. Glass on the hold side, a big door to space on the other ---
  {
    const A = { x0: 151, x1: 156, z0: 42, z1: 50 }; ref.airlock = A;
    const steel = new THREE.MeshStandardMaterial({ color: 0x5a6068, metalness: 0.7, roughness: 0.45 });
    const haz = new THREE.MeshStandardMaterial({ map: hazardTex(), roughness: 0.6, metalness: 0.3 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x9fc4d8, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2, depthWrite: false });
    const bx = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.receiveShadow = true; R.add(o); return o; };
    bx(5, 0.04, 8, haz, 153.5, 0.02, 46);
    bx(5, 3.6, 0.2, steel, 153.5, 1.8, 42); bx(5, 3.6, 0.2, steel, 153.5, 1.8, 50);
    bx(5, 0.2, 8.2, steel, 153.5, 3.6, 46);                                   // its own low roof inside the tall hold
    bx(0.2, 0.9, 8, steel, 151, 0.45, 46); bx(0.2, 0.8, 8, steel, 151, 3.2, 46);   // inner wall: steel below and above...
    bx(0.06, 1.9, 8, glass, 151, 1.85, 46);                                   // ...glass between
    for (const z of [42.2, 44.7, 47.3, 49.8]) bx(0.14, 1.9, 0.12, steel, 151, 1.85, z);
    A.outer = bx(0.16, 3.1, 3.6, haz, 155.8, 1.6, 46);                         // the door to space
    const stars = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.0), new THREE.MeshBasicMaterial({ map: starPatch(), fog: false }));
    stars.position.set(155.94, 1.55, 46); stars.rotation.y = -PI / 2; R.add(stars); A.stars = stars;
    A.beacon = new THREE.PointLight(0xff3020, 0, 10, 1.6); A.beacon.position.set(153.5, 3.2, 46); R.add(A.beacon);
    const con = M.makeConsole(['CARGO AIRLOCK 2', 'INNER: SEALED', 'OUTER: SEALED', 'PRESS: 101.3 kPa'], '#ffb347', 'AIRLOCK');
    add(con, 149.9, 51.6, -PI / 2); L.addCollider(149.4, 150.4, 50.8, 52.4, 1.2); A.console = con;
    L.addCollider(150.8, 151.2, 41.8, 50.2, 4); L.addCollider(151, 156, 41.8, 42.2, 4); L.addCollider(151, 156, 49.8, 50.2, 4);
    sign('CARGO AIRLOCK 2', 150.86, 3.25, 46, -PI / 2, '#ffb347');
  }
  { const gc = add(M.makeCrate(2.2, 1.1, 1.4, 'M134 · PARTS'), 68, 106, 0.1); L.colliderFor(gc, 2.2, 1.4, 1.1); ref.gunCrate = gc; }
  sign('FOOD HOLD A', 97.68, 3.0, 54, -PI / 2); sign('FOOD HOLD A', 89.68, 3.0, 82, -PI / 2);
  sign('FREEZER', 126, 3.0, 88.32, 0); sign('POD BAY', 78, 3.0, 92.32, 0);

  // --- ceiling vents ---
  ref.vents = {};
  for (const k in SHIP_VENTS) ref.vents[k] = SHIP_VENTS[k].map(([cx, cz]) => {
    const tr = L.tallAt && L.tallAt(cx, cz), h = tr ? tr.h : L.H;
    const v = M.makeVent(); v.position.set((cx + 0.5) * S, h - 0.04, (cz + 0.5) * S); R.add(v);
    return { pos: new THREE.Vector3((cx + 0.5) * S, h - 0.3, (cz + 0.5) * S), mesh: v };
  });
  L.setDoor('h', { locked: true });           // Joe's room stays shut unless a chapter says otherwise
  return ref;
}

// ---------------------------------------------------------------------------
// Europa surface: crash site (south) -> ice canyon -> the Lock (north)
// ---------------------------------------------------------------------------
function europaRows() {
  const W = 26, ranges = {
    1: [7, 18], 2: [5, 20], 12: [6, 19], 13: [9, 16], 14: [10, 15], 15: [9, 14], 16: [8, 13], 17: [7, 12], 18: [7, 12],
    19: [8, 13], 20: [9, 15], 21: [11, 16], 22: [12, 17], 23: [12, 17], 24: [11, 16], 25: [10, 15], 26: [9, 14], 27: [9, 15],
    28: [7, 18], 29: [5, 20], 43: [5, 20], 44: [7, 18],
  };
  for (let r = 3; r <= 11; r++) ranges[r] = [4, 21];
  for (let r = 30; r <= 42; r++) ranges[r] = [3, 22];
  const pillars = new Set(['7,5', '17,5', '8,9', '16,9', '6,33', '19,38', '9,42', '21,31']);
  const rows = [];
  for (let r = 0; r < 46; r++) {
    let s = '';
    for (let x = 0; x < W; x++) {
      const rg = ranges[r];
      s += rg && x >= rg[0] && x <= rg[1] && !pillars.has(x + ',' + r) ? '.' : '#';
    }
    rows.push(s);
  }
  return rows;
}
export const EUROPA_ROWS = europaRows();

export function buildEuropa() {
  const L = new Level({ rows: EUROPA_ROWS, style: 'ice', S: 4, H: 40 });
  const R = L.root;
  const ref = { level: L };
  // crash site
  ref.wreck = M.makeWreck(); ref.wreck.position.set(58, 0, 146); ref.wreck.rotation.y = 0.1; R.add(ref.wreck);
  L.addCollider(55.3, 61.0, 136, 156, 5);
  L.addCollider(57.5, 66.5, 128.5, 137.5, 4);
  ref.fireLight = new THREE.PointLight(0xff7a30, 30, 30, 1.5); ref.fireLight.position.set(59, 3, 156); R.add(ref.fireLight);
  // scattered debris
  for (let i = 0; i < 24; i++) {
    const c = M.makeCrate(rand(0.4, 1.3), rand(0.3, 0.9), rand(0.4, 1.4), pickLabel());
    c.position.set(rand(20, 88), 0, rand(122, 172)); c.rotation.set(rand(-0.3, 0.3), rand(0, PI), rand(-0.3, 0.3));
    if (Math.abs(c.position.x - 58) < 7 && Math.abs(c.position.z - 146) < 14) continue;
    if (Math.hypot(c.position.x - 50, c.position.z - 162) < 4) continue;
    R.add(c);
  }
  // the Lock
  ref.monolith = M.makeLockMonolith(); ref.monolith.root.position.set(50, 0, 5.5); R.add(ref.monolith.root);
  L.addCollider(42.5, 57.5, 3.5, 7.5, 22);
  ref.pod = M.makeEscapePod(); ref.pod.root.position.set(50, 0, 15); ref.pod.root.rotation.y = 0; R.add(ref.pod.root);
  ref.podCol = L.addCollider(48, 52, 13, 17, 4);
  // fissure
  const fis = new THREE.Mesh(new THREE.PlaneGeometry(22, 5).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: 0x050a12, emissive: 0x2a1600, roughness: 1 }));
  fis.position.set(50, 0.02, 31); fis.scale.set(1, 1, 1); R.add(fis); ref.fissure = fis;
  const fisGlow = new THREE.PointLight(0xffa040, 0, 30, 1.5); fisGlow.position.set(50, 1, 31); R.add(fisGlow); ref.fisGlow = fisGlow;
  ref.marks = {
    start: new THREE.Vector3(50, 0, 164), matteo: new THREE.Vector3(45, 0, 161),
    cells: [new THREE.Vector3(22, 0, 130), new THREE.Vector3(84, 0, 166), new THREE.Vector3(76, 0, 124)],
    canyonIn: new THREE.Vector3(52, 0, 112), arenaIn: new THREE.Vector3(50, 0, 50), pod: new THREE.Vector3(50, 0, 15),
    runAway: new THREE.Vector3(14, 0, 176),
  };
  return ref;
}
function stencilCrate() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
  const ph = photoImg('bb_crate');   // painted crate side, if there is one; the stencil goes on top
  if (ph) { x.drawImage(ph, 0, 0, 128, 128); x.globalAlpha = 0.6; } else { x.fillStyle = '#7a6440'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#4e3f27'; x.lineWidth = 6; x.strokeRect(3, 3, 122, 122); }
  x.fillStyle = ph ? '#e2d8ba' : '#1c1c1c'; x.font = 'bold 18px monospace'; x.fillText('RATIONS', 26, 56); x.font = '11px monospace'; x.fillText('BLACK BOX · LOT 9', 14, 78); x.fillText('PUDDING / 400 CT', 14, 94);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function pickLabel() { const l = ['BLACK BOX', 'RATIONS', 'O2', 'SAMPLES', 'HANDLE W/ CARE']; return l[Math.floor(Math.random() * l.length)]; }

// yellow/black chevrons for anything that opens onto vacuum
function hazardTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#d8a21a'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#141414';
  for (let i = -128; i < 256; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 16, 0); x.lineTo(i + 16 + 128, 128); x.lineTo(i + 128, 128); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// what's behind the outer door
function starPatch() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 224; const x = c.getContext('2d');
  x.fillStyle = '#010104'; x.fillRect(0, 0, 256, 224);
  for (let i = 0; i < 160; i++) { const v = 120 + Math.random() * 135; x.fillStyle = `rgb(${v},${v},${v + 10})`; const r = Math.random() < 0.08 ? 1.6 : 0.8; x.fillRect(Math.random() * 256, Math.random() * 224, r, r); }
  const g = x.createRadialGradient(40, 200, 4, 40, 200, 90); g.addColorStop(0, 'rgba(230,170,110,.9)'); g.addColorStop(0.5, 'rgba(160,100,60,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 100, 160, 124);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
