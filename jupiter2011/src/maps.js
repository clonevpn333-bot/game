// Map layouts and set dressing for the Odyssey 9 interior and the surface of Europa.
import { THREE, rand } from './core.js';
import * as M from './models.js';
import { Level } from './level.js';

const PI = Math.PI;

// Legend: # wall, w window, . floor, lowercase = door id, Uppercase = named marker (floor)
export const SHIP_ROWS = [
  '########wwwwwww########', // 0
  '########.......########', // 1  cockpit
  '########...F...########', // 2
  '########.......########', // 3
  '###########c###########', // 4  cockpit door
  '###########.###########', // 5
  '###....####.####....###', // 6
  '###....q.......a....###', // 7  quarters door q / armory door a
  '###.P..####.####....###', // 8
  '###....####.####....###', // 9
  '###########.###########', // 10
  '#########.......#######', // 11 commons
  '########w.......#######', // 12
  '########w...G...b....##', // 13 cargo corridor door b
  '########w.......####.##', // 14
  '#########.......####.##', // 15
  '###########e########.##', // 16 engineering door e
  '######.........#####d##', // 17 cargo door d
  '######.........##.....#', // 18
  '##...#....S....##..M..#', // 19 (behind the west wall: a room on no schematic)
  '##...h.........##.....#', // 20 hidden panel h
  '##...#.........##.....#', // 21
  '#################.....#', // 22
  '#######################', // 23
];

export const SHIP_VENTS = {
  cockpit: [[9, 2], [13, 2], [11, 1]],
  corridor: [[11, 5], [11, 9], [9, 7], [13, 7]],
  commons: [[10, 12], [14, 14], [12, 11], [10, 15], [15, 12]],
  engineering: [[7, 18], [13, 20], [8, 21], [12, 17], [14, 18], [6, 20]],
  cargo: [[18, 20], [20, 21], [19, 13]],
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
  ];
  const L = new Level({ rows: SHIP_ROWS, style: 'ship', S: 4, H: 3.6, lights });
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
  for (const [x, z, w, h] of [[71, 75, 1.6, 1.6], [71, 89.5, 2, 1.2], [86, 75, 1.4, 2.2], [71, 77, 1.2, 1.0]]) { const c = add(M.makeCrate(w, h, w, 'ODYSSEY 9'), x, z, rand(-0.2, 0.2)); L.colliderFor(c, w, w, h, 0.1); }
  ref.containment = M.makeContainment(); add(ref.containment.root, 82.5, 87.5); L.addCollider(81.6, 83.4, 86.6, 88.4, 2.4);

  // --- ceiling vents ---
  ref.vents = {};
  for (const k in SHIP_VENTS) ref.vents[k] = SHIP_VENTS[k].map(([cx, cz]) => {
    const v = M.makeVent(); v.position.set((cx + 0.5) * S, L.H - 0.04, (cz + 0.5) * S); R.add(v);
    return { pos: new THREE.Vector3((cx + 0.5) * S, L.H - 0.3, (cz + 0.5) * S), mesh: v };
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
function pickLabel() { const l = ['ODYSSEY 9', 'RATIONS', 'O2', 'SAMPLES', 'HANDLE W/ CARE']; return l[Math.floor(Math.random() * l.length)]; }
