// Case's house: a small one-storey ranch house in Virginia, built from real thin walls.
// Plan (metres, x east, z toward the street):
//   bedroom x0-5.5 z0-5 · bathroom x0-5.5 z5-8 · spare room x0-5.5 z8-12
//   hall x5.5-7 z0-12 (front door at its street end) · kitchen x7-16 z0-5.5 · living room x7-16 z5.5-12 (open to the kitchen past the counter)
import { THREE, G } from './core.js';
import { Level } from './level.js';
import { couch, cushion, table as ftable, chair as fchair, mattress, woodMat, fabricMat } from './furniture.js';
import { drywallTex, woodTex, linoTex } from './waldron.js';
import { canvasTex, portrait } from './story.js';
import { makeLamp, calTex, photoFrame, box, cyl, stdM, symbolDraw, photoMat } from './odyssey.js';
import { P } from './clutter.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const H = 2.6, T = 0.12;

export const HS = { // spots (metres)
  bed: V(2.2, 0, 1.2), coffee: V(13.6, 0, 1.0), phone: V(9.2, 0, 1.0), machineAt: V(9.2, 1, 0.35), coffeeAt: V(13.6, 1, 0.35),
  tv: V(15.55, 0, 8.6), couch: V(10.6, 0, 8.6), news: V(12.6, 0, 8.6), suitcase: V(3.9, 0, 4.2), pack: V(2.2, 0, 3.9), dresser: V(1.4, 0.9, 4.72),
  door: V(6.25, 0, 12), porch: V(6.25, 0, 13.4), outside: V(6.25, 0, 14.2),
  van: V(9.6, 0, 19.9), vanDoor: V(9.0, 0, 18.4), start: V(4.0, 0, 3.0),
};

// box UVs in metres, so one material tiles at the same size on every wall
function worldUV(geo, w, h, d) {
  const uv = geo.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0], uv.getY(k) * dims[f][1]); }
  return geo;
}
const tile = (m, sx, sy) => { if (m.map) { m.map = m.map.clone(); m.map.repeat.set(1 / sx, 1 / sy); m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.needsUpdate = true; } if (m.normalMap) { m.normalMap = m.normalMap.clone(); m.normalMap.repeat.set(1 / sx, 1 / sy); m.normalMap.wrapS = m.normalMap.wrapT = THREE.RepeatWrapping; m.normalMap.needsUpdate = true; } return m; };
const paint = (hex) => { const t = drywallTex(hex); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 2.4, 1 / 2.4); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }); };

export function houseWorld() {
  const ref = {};
  G.scene.background = new THREE.Color(0x9cc4e8);
  G.scene.fog = new THREE.Fog(0xb8d0e4, 18, 70);
  // collision only: an open grid, the walls are thin colliders
  const rows = []; for (let z = 0; z < 26; z++) rows.push('.'.repeat(30));
  const L = new Level({ rows, style: 'void', S: 1, H }); G.level = L; G.world.add(L.root); ref.L = L;
  const set = new THREE.Group(); G.world.add(set); ref.set = set;

  // ---- finishes
  let paper = photoMat('house_wallpaper', 1, 1, 0xd8ccb4, { roughness: 0.9, normal: 0.4 }); paper = paper.map ? tile(paper, 1.0, 2.6) : paint('#d8ccb4');
  const fin = {
    bed: paper,                     // bedroom: Mom's wallpaper, never taken down
    hall: paint('#e6dcc6'), kit: paint('#efe2b8'), liv: paint('#dcd2c0'), bath: null, spare: paint('#d0ccc0'),
  };
  { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#9aa8a8'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#e8eeec' : '#dfe8e6'; x.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 0.6, 1 / 0.6); fin.bath = new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 }); }
  let sid = photoMat('house_siding', 1, 1, 0xf0ece4, { roughness: 0.8, normal: 1 }); sid = sid.map ? tile(sid, 1.6, 1.6) : stdM(0xf0ece4);
  const roomAt = (x, z) => x < 5.5 ? (z < 5 ? 'bed' : z < 8 ? 'bath' : 'spare') : x < 7 ? 'hall' : (z < 5.5 ? 'kit' : 'liv');
  const trimM = stdM(0xf4f0e8, { roughness: 0.5 });

  // a straight wall with openings. axis 'x' runs along x at z=c; 'z' runs along z at x=c.
  // each face takes the finish of the room it faces (outside faces get siding)
  function wall(axis, c, a0, a1, opens = [], ext = 0) {
    const cuts = opens.slice().sort((p, q) => p.a - q.a);
    const pieces = []; let s = a0;
    for (const o of cuts) { if (o.a > s) pieces.push([s, o.a, 0, H]); pieces.push([o.a, o.b, o.top ?? 2.1, H]); if (o.win) pieces.push([o.a, o.b, 0, o.sill ?? 0.9]); s = o.b; }
    if (s < a1) pieces.push([s, a1, 0, H]);
    // split at room boundaries so each face picks its own finish
    const splits = axis === 'z' ? [5, 5.5, 8] : [5.5, 7];
    const out = [];
    for (const p of pieces) { let st = p[0]; for (const sp of splits) if (sp > st && sp < p[1]) { out.push([st, sp, p[2], p[3]]); st = sp; } out.push([st, p[1], p[2], p[3]]); }
    for (const [u0, u1, y0, y1] of out) {
      const len = u1 - u0, hh = y1 - y0; if (len < 0.01 || hh < 0.01) continue; const mid = (u0 + u1) / 2;
      const w = axis === 'x' ? len : T, d = axis === 'x' ? T : len;
      const geo = worldUV(new THREE.BoxGeometry(w, hh, d), w, hh, d);
      // faces: +x, -x, +y, -y, +z, -z
      const neg = axis === 'x' ? (ext === -1 ? sid : fin[roomAt(mid, c - 0.3)]) : (ext === -1 ? sid : fin[roomAt(c - 0.3, mid)]);
      const pos = axis === 'x' ? (ext === 1 ? sid : fin[roomAt(mid, c + 0.3)]) : (ext === 1 ? sid : fin[roomAt(c + 0.3, mid)]);
      const mats = axis === 'x' ? [neg, neg, trimM, trimM, pos, neg] : [pos, neg, trimM, trimM, neg, neg];
      const m = new THREE.Mesh(geo, mats); m.receiveShadow = true;
      if (axis === 'x') m.position.set(mid, y0 + hh / 2, c); else m.position.set(c, y0 + hh / 2, mid);
      set.add(m);
      if (y0 < 1.9) { if (axis === 'x') L.addCollider(u0, u1, c - T / 2 - 0.05, c + T / 2 + 0.05, H); else L.addCollider(c - T / 2 - 0.05, c + T / 2 + 0.05, u0, u1, H); }
    }
    // windows: glass, white frame, a sill; doors: a painted casing
    for (const o of cuts) {
      const w = o.b - o.a, mid = (o.a + o.b) / 2, at = (u, y, off = 0) => axis === 'x' ? V(u, y, c + off) : V(c + off, y, u), ry = axis === 'x' ? 0 : PI / 2;
      if (o.win) {
        const y0 = o.sill ?? 0.9, y1 = o.top ?? 2.1, gl = new THREE.Mesh(new THREE.PlaneGeometry(w, y1 - y0), new THREE.MeshBasicMaterial({ color: 0xe4f2ff, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
        gl.position.copy(at(mid, (y0 + y1) / 2)); gl.rotation.y = ry; set.add(gl);
        for (const s of [-1, 1]) { const f = box(set, axis === 'x' ? w + 0.1 : T + 0.06, 0.06, axis === 'x' ? T + 0.06 : w + 0.1, trimM, 0, 0, 0); f.position.copy(at(mid, s < 0 ? y0 : y1)); }
        for (const u of [o.a, mid, o.b]) { const f = box(set, axis === 'x' ? 0.05 : T + 0.04, y1 - y0, axis === 'x' ? T + 0.04 : 0.05, trimM, 0, 0, 0); f.position.copy(at(u, (y0 + y1) / 2)); }
        const sill = box(set, axis === 'x' ? w + 0.2 : T + 0.2, 0.04, axis === 'x' ? T + 0.2 : w + 0.2, trimM, 0, 0, 0); sill.position.copy(at(mid, y0 - 0.02));
      } else {
        const top = o.top ?? 2.1;
        for (const u of [o.a, o.b]) { const f = box(set, axis === 'x' ? 0.07 : T + 0.05, top, axis === 'x' ? T + 0.05 : 0.07, trimM, 0, 0, 0); f.position.copy(at(u, top / 2)); }
        const hd = box(set, axis === 'x' ? w + 0.14 : T + 0.05, 0.08, axis === 'x' ? T + 0.05 : w + 0.14, trimM, 0, 0, 0); hd.position.copy(at(mid, top + 0.04));
      }
    }
  }
  // outside walls
  wall('x', 0, -T / 2, 16 + T / 2, [{ a: 11.6, b: 13.2, win: 1, sill: 1.05 }], -1);                                   // back: the window over the sink
  wall('x', 12, -T / 2, 16 + T / 2, [{ a: 5.75, b: 6.75 }, { a: 8.6, b: 10.4, win: 1 }, { a: 12.4, b: 14.2, win: 1 }], 1);  // front: the door, two living-room windows
  wall('z', 0, 0, 12, [{ a: 1.9, b: 3.3, win: 1 }, { a: 6.4, b: 7.2, win: 1, sill: 1.5 }, { a: 9.9, b: 11.1, win: 1 }], -1);  // west: bedroom, bathroom, spare room
  wall('z', 16, 0, 12, [{ a: 2.6, b: 3.8, win: 1 }, { a: 10.3, b: 11.4, win: 1 }], 1);                                // east: kitchen, living room
  // inside walls
  wall('z', 5.5, 0, 12, [{ a: 3.6, b: 4.45 }, { a: 5.9, b: 6.7 }, { a: 8.9, b: 9.7 }]);                                // the bedroom side of the hall
  wall('z', 7, 0, 5.5, [{ a: 1.2, b: 2.05 }]);                                                                         // hall to kitchen
  wall('x', 5, 0, 5.5); wall('x', 8, 0, 5.5);                                                                          // bed / bath / spare
  // interior doors, standing open against the wall
  const doorM = stdM(0xf0ebe0, { roughness: 0.5 }), knob = stdM(0xc8a040, { metalness: 0.8, roughness: 0.3 });
  for (const [x, z, ry] of [[5.42, 3.6, PI / 2 + 0.15], [5.42, 5.9, PI / 2 + 0.15], [5.42, 8.9, PI / 2 + 0.15], [7.08, 2.05, -(PI / 2 - 0.15)]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; set.add(g);
    box(g, 0.82, 2.05, 0.04, doorM, 0.41, 1.025, 0); cyl(g, 0.025, 0.025, 0.06, knob, 0.74, 1.0, 0.03, 8);
  }

  // ---- floors: oak through the house, lino in the kitchen, carpet in the living room, tile in the bathroom
  const tiled = (k, t, fb) => { const m = photoMat(k, 1, 1, 0xffffff, { roughness: 0.75, normal: 0.6 }); return m.map ? tile(m, t, t) : fb; };
  const wood = tiled('house_wood', 1.6, new THREE.MeshStandardMaterial({ map: woodTex([150, 108, 66], 11), roughness: 0.7 }));
  const lino = tiled('house_lino', 1.2, new THREE.MeshStandardMaterial({ map: linoTex(), roughness: 0.6 }));
  const carpet = tiled('house_carpet', 1.5, stdM(0x8a7a62));
  const floorQ = (x0, z0, x1, z1, m, y = 0.004) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0), uv.getY(i) * (z1 - z0)); const f = new THREE.Mesh(g, m); f.rotation.x = -PI / 2; f.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); f.receiveShadow = true; set.add(f); return f; };
  floorQ(-0.1, -0.1, 16.1, 12.1, wood);
  floorQ(7.06, 0.06, 15.94, 5.5, lino, 0.007); floorQ(7.06, 5.5, 15.94, 11.94, carpet, 0.007); floorQ(0.06, 5.06, 5.44, 7.94, fin.bath, 0.007);
  // the yard and the street
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), photoMat('lawn', 50, 38, 0x5f8a3a, { roughness: 0.95, normal: 0.8 })); grass.rotation.x = -PI / 2; grass.position.set(8, -0.02, 20); grass.receiveShadow = true; set.add(grass);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(160, 7), photoMat('asphalt', 40, 1.75, 0x3a3a3c, { roughness: 0.95 })); road.rotation.x = -PI / 2; road.position.set(8, 0.002, 22.5); set.add(road);
  for (let x = -60; x < 80; x += 6) { const d = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.15), stdM(0xe8d070)); d.rotation.x = -PI / 2; d.position.set(x, 0.006, 22.5); set.add(d); }
  box(set, 160, 0.14, 0.25, stdM(0xb8b4aa), 8, 0.07, 18.9);   // the kerb
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(160, 1.4), stdM(0xaaa69c)); walk.rotation.x = -PI / 2; walk.position.set(8, 0.004, 18.05); set.add(walk);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 3.9), stdM(0x9a968e)); path.rotation.x = -PI / 2; path.position.set(6.25, 0.005, 15.4); set.add(path);
  // ceiling, light fittings, a pitched roof
  const ceil = stdM(0xf2ede4, { side: THREE.DoubleSide });
  const c1 = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), ceil); c1.rotation.x = PI / 2; c1.position.set(8, H, 6); set.add(c1);
  for (const [x, z] of [[2.8, 2.5], [2.8, 6.5], [6.25, 3], [6.25, 9], [11.5, 2.8], [11.5, 8.6], [2.8, 10]]) { const f = cyl(set, 0.18, 0.12, 0.08, new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xfff0d0, emissiveIntensity: 0.6 }), x, H - 0.04, z, 14); f.castShadow = false; }
  let roofM = photoMat('house_roof', 1, 1, 0x4a3a34, { roughness: 0.95, normal: 1 }); roofM = roofM.map ? tile(roofM, 2.5, 2.5) : roofM;
  { const rise = 1.7, half = 6.6, sl = Math.hypot(half, rise), ang = Math.atan2(rise, half);
    for (const s of [-1, 1]) { const g = worldUV(new THREE.BoxGeometry(17, 0.12, sl), 17, 0.12, sl); const r = new THREE.Mesh(g, roofM); r.position.set(8, H + 0.1 + rise / 2, 6 + s * half / 2); r.rotation.x = s * ang; set.add(r); }
    const sidD = sid.clone(); sidD.side = THREE.DoubleSide;
    const tri = new THREE.Shape([new THREE.Vector2(-6.06, 0), new THREE.Vector2(6.06, 0), new THREE.Vector2(0, rise)]);
    for (const x of [-0.06, 16.06]) { const g = new THREE.ShapeGeometry(tri); const uv = g.attributes.uv; const p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i), p.getY(i)); const m = new THREE.Mesh(g, sidD); m.position.set(x, H, 6); m.rotation.y = PI / 2; set.add(m); }
    box(set, 17.2, 0.18, 0.2, stdM(0xeeeae2), 8, H + 0.02, 12.2); box(set, 17.2, 0.18, 0.2, stdM(0xeeeae2), 8, H + 0.02, -0.2);   // gutters
    box(set, 0.6, 1.2, 0.6, stdM(0x8a4a3a), 3, H + 1.6, 4.5);   // the chimney
  }
  // shutters on the street windows, a mailbox, the porch
  for (const x of [8.35, 10.65, 12.15, 14.45]) box(set, 0.4, 1.3, 0.05, stdM(0x2a3a4a), x, 1.5, 12.12);
  box(set, 0.08, 1.1, 0.08, stdM(0x5a4a3a), 4.2, 0.55, 18.6); box(set, 0.24, 0.22, 0.45, stdM(0x2a2a2c), 4.2, 1.15, 18.6);
  box(set, 3.8, 0.14, 1.9, stdM(0x8a6a4a), 6.25, 0.07, 13.0); box(set, 1.4, 0.07, 0.35, stdM(0x9a9a92), 6.25, 0.035, 14.1);
  for (const x of [4.5, 8.0]) box(set, 0.12, 2.5, 0.12, stdM(0xeeeeee), x, 1.25, 13.85);
  box(set, 4.0, 0.1, 2.1, stdM(0x5a4a44), 6.25, 2.52, 13.0);
  { const rc = fchair(0x7a5a3a); rc.position.set(7.6, 0.14, 13.1); rc.rotation.y = -0.4 + PI; set.add(rc); }
  { const l = cyl(set, 0.07, 0.05, 0.16, new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffe0a0, emissiveIntensity: 0.4 }), 5.4, 1.95, 12.1, 10); void l; }
  // front door (swings in when you come close)
  ref.door = new THREE.Group(); ref.door.position.set(5.75, 0, 12); set.add(ref.door);
  box(ref.door, 1, 2.08, 0.05, stdM(0x7a2a22, { roughness: 0.5 }), 0.5, 1.04, 0);
  for (const [y, h] of [[0.55, 0.7], [1.5, 0.7]]) box(ref.door, 0.7, h, 0.02, stdM(0x6a221c, { roughness: 0.5 }), 0.5, y, 0.03);
  cyl(ref.door, 0.03, 0.03, 0.06, knob, 0.88, 1.0, 0.05, 8);
  ref.doorC = L.addCollider(5.75, 6.75, 11.9, 12.1, H);
  G.updaters.push((dt) => { const Pp = G.player.pos, near = Math.hypot(Pp.x - 6.25, Pp.z - 12) < 1.7; const open = near || ref.doorOpen; ref.door.rotation.y += ((open ? 1.6 : 0) - ref.door.rotation.y) * Math.min(1, dt * 4); ref.doorC.on = Math.abs(ref.door.rotation.y) < 0.8; });
  // the fence, with a gate gap at the path
  const fence = stdM(0xf0ece4);
  for (let x = -6; x <= 23; x += 0.6) { if (x > 5.4 && x < 7.1) continue; box(set, 0.08, 0.9, 0.04, fence, x, 0.45, 17.2); }
  box(set, 11.4, 0.06, 0.05, fence, -0.3, 0.75, 17.22); box(set, 15.9, 0.06, 0.05, fence, 15.05, 0.75, 17.22);
  L.addCollider(-6, 5.45, 17.1, 17.3, 1); L.addCollider(7.05, 23, 17.1, 17.3, 1);
  // trees and the neighbours
  const trunk = stdM(0x5a4030), leaf = stdM(0x3f6a2a);
  for (const [x, z, s] of [[-3, 14, 1.2], [20, 14, 1.4], [-8, 28, 1.6], [24, 29, 1.3], [12, 31, 1.5], [0, 32, 1.2], [30, 18, 1.5], [-12, 16, 1.3]]) {
    cyl(set, 0.15 * s, 0.22 * s, 2.4 * s, trunk, x, 1.2 * s, z, 7);
    for (const [ox, oy, oz, r] of [[0, 3.2, 0, 1.5], [0.7, 2.7, 0.3, 1.0], [-0.6, 2.8, -0.4, 1.1]]) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), leaf); c.position.set(x + ox * s, oy * s, z + oz * s); c.castShadow = true; set.add(c); }
  }
  for (const [x, z, col] of [[-14, 31, 0xc8b8a0], [8, 35, 0xa8b0c0], [30, 32, 0xd0c0a8], [-16, 5, 0xb8c0b0], [32, 5, 0xd8c8b0]]) {
    const m = photoMat('house_siding', 5, 2.5, col, { roughness: 0.8, normal: 1 }); if (m.map) m.color.setHex(col).multiplyScalar(1.15);
    box(set, 9, 3, 7, m, x, 1.5, z);
    const rm = new THREE.Mesh(new THREE.ConeGeometry(6.4, 1.8, 4, 1), stdM(0x4a3a34)); rm.position.set(x, 3.9, z); rm.rotation.y = PI / 4; rm.scale.set(1, 1, 0.8); set.add(rm);
    for (const dx of [-2.5, 2.5]) box(set, 1.2, 1.1, 0.05, stdM(0x2a3a4a, { roughness: 0.2 }), x + dx, 1.6, z + (z > 20 ? -3.53 : 3.53));
  }
  // the sun, the sky, the lights inside (warm, a morning that hasn't fully started)
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.2); sun.position.set(-20, 30, 30); sun.target.position.set(8, 0, 8); G.world.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x6a5a40, 1.1); G.world.add(hemi);
  for (const [x, z, i] of [[11.5, 2.8, 5], [11.5, 8.6, 5], [2.8, 2.5, 4], [6.25, 6, 2.5]]) { const l = new THREE.PointLight(0xffe2b8, i, 9, 1.4); l.position.set(x, 2.3, z); G.world.add(l); }

  const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; set.add(o); return o; };
  // ================= BEDROOM
  { const bed = mattress(1.6, 2.1, 0x46607a); bed.position.set(2.2, 0.32, 1.15); set.add(bed);
    box(set, 1.7, 0.32, 2.15, woodMat(), 2.2, 0.16, 1.15); box(set, 1.75, 1.05, 0.08, woodMat(), 2.2, 0.52, 0.06); L.addCollider(1.3, 3.1, 0, 2.25, 0.7); }
  ref.lamp = makeLamp(); ref.lamp.position.set(3.55, 0.55, 0.35); set.add(ref.lamp); box(set, 0.45, 0.55, 0.4, woodMat(), 3.55, 0.275, 0.35); L.addCollider(3.3, 3.8, 0.1, 0.6, 0.6);
  box(set, 0.45, 0.55, 0.4, woodMat(), 0.6, 0.275, 0.35); put(P.mug(), 0.6, 0.56, 0.35); put(P.photo(3), 0.7, 0.57, 0.3, 0.3);
  const dresser = box(set, 1.6, 0.85, 0.45, woodMat(), 1.4, 0.425, 4.72); void dresser; L.addCollider(0.6, 2.2, 4.45, 5, 0.9);
  for (const y of [0.2, 0.45, 0.7]) for (const x of [0.95, 1.85]) { box(set, 0.7, 0.2, 0.02, woodMat(), x, y, 4.49); cyl(set, 0.015, 0.015, 0.03, knob, x, y, 4.47, 6).rotation.x = PI / 2; }
  box(set, 0.9, 0.7, 0.03, stdM(0xbfd0d8, { roughness: 0.05, metalness: 0.9 }), 1.4, 1.5, 4.93);   // mirror over the dresser
  ref.suitcase = new THREE.Group(); ref.suitcase.position.copy(HS.suitcase).setY(0); set.add(ref.suitcase);
  box(ref.suitcase, 0.7, 0.22, 0.48, stdM(0x2a3a4a), 0, 0.11, 0); ref.lid = box(ref.suitcase, 0.7, 0.04, 0.48, stdM(0x22303c), 0, 0.24, 0);
  { const pst = canvasTex(150, 210, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a1030'); g.addColorStop(1, '#2a1a40'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#e8a050'; x.beginPath(); x.arc(75, 90, 46, 0, PI * 2); x.fill(); x.strokeStyle = '#c07030'; x.lineWidth = 4; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(30, 70 + i * 10); x.lineTo(120, 70 + i * 10); x.stroke(); } x.fillStyle = '#fff'; x.font = 'bold 18px sans-serif'; x.fillText('JUPITER', 36, 170); x.font = '10px sans-serif'; x.fillText('the king of planets', 34, 186); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.84), new THREE.MeshStandardMaterial({ map: pst })); m.position.set(5.43, 1.55, 1.6); m.rotation.y = -PI / 2; set.add(m); }
  { const rg = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.4), stdM(0x6a4a5a)); rg.rotation.x = -PI / 2; rg.position.set(2.4, 0.011, 3.1); set.add(rg); }
  put(P.laundry(fabricMat(0x3a4a6a)), 4.7, 0, 1.0, 0.6); put(P.ball(), 4.9, 0, 4.4);
  for (const s of [-1, 1]) box(set, 0.06, 1.5, 0.5, fabricMat(0x8a6a4a), 0.08, 1.45, 2.6 + s * 0.95);   // curtains
  // the six things on the dresser (ids match what shows up later in his quarters)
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

  // ================= HALL: the photos, a runner, coats by the door
  ref.photos = [];
  const pic = (draw, x, z, ry) => { const t = canvasTex(200, 150, draw); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), new THREE.MeshStandardMaterial({ map: t })); m.position.set(x, 1.55, z); m.rotation.y = ry; set.add(m); box(set, 0.56, 0.44, 0.02, stdM(0x2a1a10), x + Math.sin(ry) * -0.012, 1.55, z + Math.cos(ry) * -0.012, ry); ref.photos.push({ m, at: V(x + Math.sin(ry) * 0.75, 0, z + Math.cos(ry) * 0.75) }); return m; };
  pic((x, w, h) => { x.fillStyle = '#6a7a8a'; x.fillRect(0, 0, w, h); x.fillStyle = '#8a6a4a'; x.fillRect(0, 90, w, 60); x.fillStyle = '#c8a070'; x.fillRect(30, 50, 140, 50); for (let i = 0; i < 60; i++) { x.strokeStyle = 'rgba(220,230,255,0.5)'; x.beginPath(); const px = Math.random() * w, py = Math.random() * h; x.moveTo(px, py); x.lineTo(px - 3, py + 12); x.stroke(); } x.fillStyle = '#fff'; x.font = '11px sans-serif'; x.fillText('the porch, a storm, 1998', 8, 144); }, 5.57, 1.8, PI / 2);
  pic((x, w, h) => { x.fillStyle = '#2a3a5a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const pc = portrait(['case', 'darren', 'forest', 'matteo'][i]); x.drawImage(pc, 8 + i * 47, 22, 44, 50); } x.fillStyle = '#fff'; x.font = 'bold 12px sans-serif'; x.fillText('ODYSSEY-9 · CREW SELECTION', 18, 98); x.font = '10px sans-serif'; x.fillText('Houston, Feb 2011', 60, 118); }, 6.93, 3.4, -PI / 2);
  pic((x, w, h) => { x.fillStyle = '#a8c8e0'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8b030'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(20 + i * 20, 90 + Math.sin(i) * 10, 9, 0, PI * 2); x.fill(); } x.fillStyle = '#3a6a2a'; x.fillRect(0, 110, w, 40); x.fillStyle = '#222'; x.font = '11px sans-serif'; x.fillText('Mom\'s sunflowers. "don\'t you dare forget us"', 4, 144); }, 5.57, 7.6, PI / 2);
  { const rn = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 8), fabricMat(0x7a2a2a)); rn.rotation.x = -PI / 2; rn.position.set(6.25, 0.012, 6.5); set.add(rn); }
  box(set, 0.6, 0.05, 0.08, woodMat(), 6.93, 1.7, 10.8, PI / 2);
  for (const [z, c] of [[10.6, 0x3a4a3a], [11.0, 0x6a5040]]) { const ct = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.6, 4, 8), fabricMat(c)); ct.position.set(6.82, 1.25, z); ct.scale.z = 0.5; set.add(ct); }
  for (const x of [6.6, 6.85]) box(set, 0.11, 0.08, 0.28, stdM(0x2a2420), x, 0.04, 11.4);
  // ================= BATHROOM
  { const W = stdM(0xf4f4f0, { roughness: 0.25 });
    box(set, 0.75, 0.55, 1.65, W, 0.45, 0.275, 6.6); L.addCollider(0, 0.85, 5.75, 7.45, 0.6);
    box(set, 0.6, 0.06, 1.45, stdM(0xd8e4e8, { roughness: 0.1 }), 0.45, 0.53, 6.6);
    box(set, 0.45, 0.4, 0.55, W, 4.9, 0.2, 7.5); box(set, 0.5, 0.45, 0.2, W, 4.9, 0.6, 7.85); L.addCollider(4.6, 5.2, 7.1, 8, 0.6);
    box(set, 0.6, 0.8, 0.45, woodMat(), 3.0, 0.4, 7.72); box(set, 0.55, 0.05, 0.4, W, 3.0, 0.82, 7.72); L.addCollider(2.65, 3.35, 7.45, 8, 0.9);
    box(set, 0.6, 0.75, 0.03, stdM(0xbfd0d8, { roughness: 0.05, metalness: 0.9 }), 3.0, 1.55, 7.92);
    box(set, 0.5, 0.03, 0.06, stdM(0xc0c0c0, { metalness: 0.8 }), 2.0, 1.2, 7.92); box(set, 0.4, 0.6, 0.02, fabricMat(0x5a8aa8), 2.0, 0.95, 7.9);
  }
  // ================= SPARE ROOM: Jess's old room, boxes for when he's gone
  { const kb = stdM(0xb8925a, { roughness: 0.9 });
    for (const [x, z, y, s] of [[0.6, 11.4, 0, 0.6], [1.25, 11.4, 0, 0.5], [0.6, 11.4, 0.6, 0.5], [1.3, 10.8, 0, 0.55], [4.8, 11.4, 0, 0.6], [4.8, 11.4, 0.6, 0.45]]) box(set, s, s, s, kb, x, y + s / 2, z, (x * 7 + z) % 0.4);
    L.addCollider(0.2, 1.65, 10.45, 11.8, 1.2); L.addCollider(4.45, 5.15, 11.05, 11.8, 1.1);
    put(P.bike(), 2.6, 0, 11.6, PI / 2); L.addCollider(1.9, 3.3, 11.3, 11.9, 1);
    const bd = mattress(1.0, 1.9, 0xc87a9a); bd.position.set(4.6, 0.3, 9.4); bd.rotation.y = PI / 2; set.add(bd); box(set, 1.95, 0.3, 1.05, woodMat(), 4.6, 0.15, 9.4); L.addCollider(3.6, 5.45, 8.85, 9.95, 0.6);
  }
  // ================= KITCHEN: base cabinets along the back, the sink under the window, stove, fridge, table
  const counter = stdM(0xe0d8c8, { roughness: 0.4 }), cab = stdM(0x7a5a3a);
  box(set, 8.0, 0.88, 0.62, cab, 11.05, 0.44, 0.31 + 0.06); box(set, 8.1, 0.05, 0.66, counter, 11.05, 0.905, 0.39); L.addCollider(7.05, 15.1, 0, 0.75, 1);
  for (let x = 7.5; x < 15; x += 0.6) { box(set, 0.56, 0.7, 0.02, stdM(0x8a6a48), x, 0.45, 0.69); cyl(set, 0.012, 0.012, 0.08, knob, x + 0.2, 0.7, 0.71, 6).rotation.z = PI / 2; }
  for (const x of [7.6, 8.5, 9.4, 10.3, 14.0, 14.7]) box(set, 0.85, 0.75, 0.34, cab, x + 0.025, 1.9, 0.23);   // upper cabinets (the window gets the middle)
  box(set, 0.7, 0.12, 0.45, stdM(0xc8c8c8, { metalness: 0.8, roughness: 0.25 }), 12.4, 0.87, 0.38); cyl(set, 0.015, 0.015, 0.3, stdM(0xc8c8c8, { metalness: 0.8 }), 12.4, 1.06, 0.15, 6);
  box(set, 0.76, 0.9, 0.62, stdM(0xe8e8e4, { roughness: 0.3 }), 10.9, 0.45, 0.38); box(set, 0.74, 0.02, 0.6, stdM(0x1a1a1a), 10.9, 0.91, 0.38);
  for (const [dx, dz] of [[-0.18, -0.13], [0.18, -0.13], [-0.18, 0.15], [0.18, 0.15]]) cyl(set, 0.09, 0.09, 0.01, stdM(0x2a2a2a), 10.9 + dx, 0.925, 0.38 + dz, 14);
  box(set, 0.85, 1.9, 0.72, stdM(0xe8e8e8, { roughness: 0.3 }), 15.52, 0.95, 0.42); L.addCollider(15.05, 16, 0, 0.85, 2);
  box(set, 0.03, 0.5, 0.03, stdM(0xc0c0c0, { metalness: 0.8 }), 15.12, 1.2, 0.8);
  for (const [x, c] of [[15.3, '#f7e463'], [15.6, '#9fd0ff']]) { const n = P.note(['GROCERIES', 'CAPE: FRI'][x > 15.4 ? 1 : 0], c); n.position.set(x, 1.4, 0.79); set.add(n); }
  ref.coffee = new THREE.Group(); ref.coffee.position.set(13.6, 0.93, 0.35); set.add(ref.coffee);
  box(ref.coffee, 0.22, 0.32, 0.22, stdM(0x1a1a1a, { roughness: 0.4 }), 0, 0.16, 0); ref.pot = cyl(ref.coffee, 0.07, 0.08, 0.14, stdM(0x3a2414, { transparent: true, opacity: 0.85, roughness: 0.1 }), 0, 0.08, 0.05);
  ref.coffeeLed = box(ref.coffee, 0.02, 0.02, 0.01, new THREE.MeshBasicMaterial({ color: 0x331111 }), 0.07, 0.28, 0.115);
  ref.mug = new THREE.Group(); ref.mug.position.set(13.25, 0.93, 0.45); set.add(ref.mug); cyl(ref.mug, 0.045, 0.04, 0.1, stdM(0xe8c030), 0, 0.05, 0);
  ref.machine = new THREE.Group(); ref.machine.position.set(9.2, 0.93, 0.35); set.add(ref.machine);
  box(ref.machine, 0.26, 0.07, 0.18, stdM(0x2a2a2e), 0, 0.035, 0); ref.blink = box(ref.machine, 0.025, 0.012, 0.025, new THREE.MeshBasicMaterial({ color: 0xff2a1a }), 0.08, 0.075, 0.04);
  box(set, 0.08, 0.2, 0.06, stdM(0xd8d0c0), 9.55, 1.1, 0.04);   // the wall phone
  G.updaters.push(() => { ref.blink.visible = ref.msgs > 0 ? (G.time * 2) % 1 < 0.5 : false; });
  ref.msgs = 2;
  put(P.mug(), 8.3, 0.93, 0.4); cyl(set, 0.12, 0.1, 0.22, stdM(0xc8b090), 8.0, 1.04, 0.4, 12);   // canisters
  for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), stdM([0xd8302a, 0xe8b030, 0x6a9a2a][i])); f.position.set(14.5 + i * 0.08, 0.98, 0.45); set.add(f); }
  const kt = ftable(1.2, 0.8, 0.76); kt.position.set(11.5, 0, 3.1); set.add(kt); L.addCollider(10.85, 12.15, 2.65, 3.55, 0.8);
  for (const [x, z, r] of [[10.7, 3.1, PI / 2], [12.3, 3.1, -PI / 2], [11.5, 3.75, PI]]) { const c = fchair(0x6a4a2a); c.position.set(x, 0, z); c.rotation.y = r; set.add(c); }
  put(P.mug(), 11.3, 0.77, 3.0); { const np = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.28), stdM(0xe8e4d8)); np.rotation.x = -PI / 2; np.position.set(11.75, 0.772, 3.2); set.add(np); }
  ref.cal = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.31), new THREE.MeshStandardMaterial({ map: calTex(26) })); ref.cal.position.set(7.07, 1.5, 3.6); ref.cal.rotation.y = PI / 2; set.add(ref.cal);
  { const ck = cyl(set, 0.15, 0.15, 0.03, stdM(0xf4f0e8), 7.07, 1.95, 4.6, 18); ck.rotation.z = PI / 2; }
  // the counter between the kitchen and the living room (stools on the living-room side)
  box(set, 3.4, 0.92, 0.55, cab, 8.75, 0.46, 5.5); box(set, 3.55, 0.05, 0.65, counter, 8.75, 0.945, 5.5); L.addCollider(7, 10.5, 5.2, 5.8, 1);
  for (const x of [8.2, 9.3]) { cyl(set, 0.18, 0.18, 0.05, stdM(0x3a3a3a), x, 0.68, 6.05, 12); cyl(set, 0.025, 0.025, 0.66, stdM(0x9a9a9a, { metalness: 0.8 }), x, 0.33, 6.05, 6); }
  put(P.laptop('edit', 1.9), 9.4, 0.97, 5.45, PI);
  // ================= LIVING ROOM
  { const c = couch(0x6a7a5a, { n: 3, w: 2.2, pillow: fabricMat(0xc89a48) }); c.position.set(10.2, 0, 8.6); c.rotation.y = PI / 2; set.add(c); L.addCollider(9.6, 10.75, 7.4, 9.8, 0.9); }
  { const a = couch(0x8a5a3a, { n: 1, w: 1.05 }); a.position.set(12.6, 0, 11.2); a.rotation.y = PI; set.add(a); L.addCollider(12, 13.2, 10.7, 11.75, 0.9); }
  { const ct = ftable(1.1, 0.6, 0.42); ct.position.set(12.0, 0, 8.6); ct.rotation.y = PI / 2; set.add(ct); L.addCollider(11.65, 12.35, 8.0, 9.2, 0.5); }
  put(P.controller(), 12.0, 0.43, 8.3, 0.5); put(P.mug(), 11.9, 0.43, 8.95);
  box(set, 0.5, 0.5, 1.4, woodMat(), 15.6, 0.25, 8.6); L.addCollider(15.3, 16, 7.8, 9.4, 1);
  box(set, 0.45, 0.6, 0.85, stdM(0x1a1a1c), 15.6, 0.8, 8.6);
  box(set, 0.35, 0.08, 0.3, stdM(0x2a2a2a), 15.6, 0.54, 9.1);   // the VCR
  ref.tvCanvas = document.createElement('canvas'); ref.tvCanvas.width = 320; ref.tvCanvas.height = 240;
  ref.tvTex = new THREE.CanvasTexture(ref.tvCanvas); ref.tvTex.colorSpace = THREE.SRGBColorSpace;
  ref.tv = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.5), new THREE.MeshBasicMaterial({ map: ref.tvTex })); ref.tv.position.set(15.36, 0.82, 8.6); ref.tv.rotation.y = -PI / 2; set.add(ref.tv);
  ref.tvLight = new THREE.PointLight(0x9ab8ff, 1.6, 4, 1.5); ref.tvLight.position.set(14.8, 0.9, 8.6); G.world.add(ref.tvLight);
  { const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.4), fabricMat(0x8a5a3a)); rug.rotation.x = -PI / 2; rug.position.set(12.6, 0.012, 8.6); set.add(rug); }
  // the bookshelf, a floor lamp, a plant, curtains on the street windows
  box(set, 1.2, 1.8, 0.32, woodMat(), 14.6, 0.9, 5.85); L.addCollider(14, 15.2, 5.65, 6.05, 1.8);
  for (let sh = 0; sh < 4; sh++) { box(set, 1.12, 0.02, 0.28, woodMat(), 14.6, 0.05 + sh * 0.44, 5.86); for (let b = 0; b < 9; b++) { if ((b + sh) % 5 === 4) continue; box(set, 0.07 + (b % 3) * 0.02, 0.26 + (b * 7 % 5) * 0.025, 0.2, stdM([0x8a2a22, 0x2a4a6a, 0x3a5a3a, 0xc8b080, 0x5a3a5a][b % 5]), 14.15 + b * 0.11, 0.2 + sh * 0.44, 5.88); } }
  { const fl = new THREE.Group(); fl.position.set(9.6, 0, 10.6); set.add(fl); cyl(fl, 0.16, 0.16, 0.03, stdM(0x2a2a2a), 0, 0.015, 0, 12); cyl(fl, 0.015, 0.015, 1.5, stdM(0x9a8a6a, { metalness: 0.6 }), 0, 0.75, 0, 6); cyl(fl, 0.14, 0.22, 0.26, new THREE.MeshStandardMaterial({ color: 0xf0e4c8, emissive: 0xffe0a0, emissiveIntensity: 0.25, side: THREE.DoubleSide }), 0, 1.55, 0, 14); }
  { const pt = cyl(set, 0.16, 0.12, 0.3, stdM(0xa85a3a), 15.6, 0.15, 11.5, 12); void pt; for (let i = 0; i < 6; i++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.7, 4), stdM(0x3a7a2a)); lf.position.set(15.6 + Math.cos(i) * 0.08, 0.6, 11.5 + Math.sin(i) * 0.08); lf.rotation.set(Math.sin(i) * 0.4, 0, Math.cos(i) * 0.4); set.add(lf); } }
  for (const [a, b] of [[8.6, 10.4], [12.4, 14.2]]) for (const x of [a - 0.1, b + 0.1]) box(set, 0.4, 1.6, 0.06, fabricMat(0xc8b890), x, 1.45, 11.9);
  box(set, 1.0, 0.7, 0.03, stdM(0x4a6a8a), 12.6, 1.6, 5.53, PI);   // a painting over the counter end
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
  ref.van = makeVan(); ref.van.position.copy(HS.van); set.add(ref.van);
  ref.vanC = L.addCollider(HS.van.x - 3.0, HS.van.x + 3.0, HS.van.z - 1.05, HS.van.z + 1.05, 2.2);
  return ref;
}

// A 15-passenger van, white with a blue stripe: hood, raked windscreen, a window band, wheels in arches, bumpers, lights.
// Its nose points +x. Side door on the -z side (the kerb side here).
export function makeVan() {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.35, metalness: 0.1 }), glass = new THREE.MeshStandardMaterial({ color: 0x1a2430, roughness: 0.08, metalness: 0.6 });
  const dark = stdM(0x1a1a1a, { roughness: 0.6 }), chrome = stdM(0xc8c8c8, { metalness: 0.9, roughness: 0.25 }), trimM = stdM(0x3a3a3a, { roughness: 0.7 });
  const rb = (w, h, d, r, m, x, y, z) => { const geo = new THREE.BoxGeometry(w, h, d, 1, 1, 1); const mm = new THREE.Mesh(geo, m); mm.position.set(x, y, z); mm.castShadow = true; g.add(mm); return mm; };
  rb(4.5, 1.55, 2.0, 0.08, body, -0.75, 1.35, 0);            // the box: passengers
  rb(0.9, 0.9, 1.98, 0.08, body, 2.05, 0.95, 0);              // the hood
  { const w = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 1.9), glass); w.position.set(1.85, 1.68, 0); w.rotation.z = -0.95; g.add(w); }   // windscreen
  { const cab = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.82, 1.98), body); cab.position.set(1.38, 1.7, 0); g.add(cab); }
  rb(0.25, 0.5, 2.0, 0.05, body, 1.62, 0.75, 0);
  // the window band: dark glass with pillars
  for (const s of [-1, 1]) {
    const band = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.55), glass); band.position.set(-0.6, 1.72, s * 1.003); band.rotation.y = s < 0 ? PI : 0; g.add(band);
    for (const x of [-2.6, -1.6, -0.6, 0.4, 1.4]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.58), body); p.position.set(x, 1.72, s * 1.006); p.rotation.y = s < 0 ? PI : 0; g.add(p); }
    const st = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.12), stdM(0x2a4a8a)); st.position.set(-0.3, 1.12, s * 1.006); st.rotation.y = s < 0 ? PI : 0; g.add(st);
    const st2 = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.04), stdM(0xb83a2a)); st2.position.set(-0.3, 1.0, s * 1.006); st2.rotation.y = s < 0 ? PI : 0; g.add(st2);
    // wheel arches + wheels
    for (const x of [-2.1, 1.9]) {
      const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 16, 1, false, 0, PI), dark); arch.rotation.set(PI / 2, 0, PI / 2); arch.position.set(x, 0.42, s * 1.0); g.add(arch);
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 18), dark); wh.rotation.x = PI / 2; wh.position.set(x, 0.38, s * 0.88); g.add(wh);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.27, 12), chrome); hub.rotation.x = PI / 2; hub.position.set(x, 0.38, s * 0.88); g.add(hub);
    }
    const mir = rb(0.12, 0.2, 0.08, 0.02, dark, 1.25, 1.55, s * 1.08); void mir;
    const hd = rb(0.03, 0.03, 0.22, 0.01, chrome, 0.95, 1.3, s * 1.01); void hd;
  }
  // the sliding door seam (kerb side) and handle
  for (const x of [-0.35, 0.95]) { const sm = new THREE.Mesh(new THREE.PlaneGeometry(0.015, 1.4), trimM); sm.position.set(x, 1.3, -1.004); sm.rotation.y = PI; g.add(sm); }
  rb(0.22, 0.04, 0.03, 0.01, chrome, -0.2, 1.25, -1.02);
  // front: grille, lights, bumper; back: lights, bumper, rear windows
  rb(0.04, 0.32, 1.1, 0.02, chrome, 2.51, 0.95, 0);
  for (const s of [-1, 1]) { const hl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.3), new THREE.MeshStandardMaterial({ color: 0xffffee, emissive: 0xfff8e0, emissiveIntensity: 0.5 })); hl.position.set(2.51, 1.0, s * 0.72); g.add(hl); }
  rb(0.16, 0.18, 2.08, 0.04, chrome, 2.55, 0.55, 0); rb(0.16, 0.18, 2.08, 0.04, trimM, -3.05, 0.55, 0);
  for (const s of [-1, 1]) { const tl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.4, 0.14), new THREE.MeshStandardMaterial({ color: 0xa01010, emissive: 0x500000, emissiveIntensity: 0.6 })); tl.position.set(-3.01, 1.2, s * 0.9); g.add(tl);
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), glass); rw.position.set(-3.006, 1.72, s * 0.45); rw.rotation.y = -PI / 2; g.add(rw); }
  rb(4.4, 0.04, 1.96, 0.02, stdM(0xe8e8e4), -0.75, 2.14, 0);   // roof seam
  for (const x of [-2.4, -0.8, 0.8]) rb(0.05, 0.05, 1.7, 0.01, trimM, x, 2.17, 0);   // roof rails
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false })); shadow.rotation.x = -PI / 2; shadow.position.set(-0.2, 0.01, 0); g.add(shadow);
  return g;
}

// The van ride, from inside: two bench seats facing each other behind the cab, the driver up front,
// Virginia sliding past the windows. Front is -z. Everybody sits (the roof is 1.85 m).
export function vanWorld() {
  const ref = {};
  G.scene.background = new THREE.Color(0xa8c8e8); G.scene.fog = new THREE.Fog(0xb8d0e4, 14, 90);
  const L = new Level({ rows: ['#####', '#...#', '#...#', '#...#', '#####'], style: 'void', S: 1, H: 2 }); G.level = L; G.world.add(L.root);
  const set = new THREE.Group(); G.world.add(set); ref.set = set;
  const x0 = 1.55, x1 = 3.45, zb = 4.85, zf = -1.75, RH = 1.85, cx = 2.5;
  const panel = fabricMat(0x6e7276), head = fabricMat(0xcac6ba), seatM = fabricMat(0x3a4250, 0.2), plastic = stdM(0x4a4a4c, { roughness: 0.7 }), dark = stdM(0x1c1c1e, { roughness: 0.6 });
  // floor: a ribbed rubber mat
  { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#26262a'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#34343a'; for (let i = 0; i < 64; i += 8) x.fillRect(0, i, 64, 3);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 14); t.colorSpace = THREE.SRGBColorSpace;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, zb - zf), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); f.rotation.x = -PI / 2; f.position.set(cx, 0.002, (zb + zf) / 2); set.add(f); }
  box(set, x1 - x0 + 0.1, 0.04, zb - zf, head, cx, RH, (zb + zf) / 2);
  for (const z of [1.0, 2.6, 4.2]) box(set, x1 - x0, 0.03, 0.08, head, cx, RH - 0.03, z);   // roof ribs
  { const dl = cyl(set, 0.1, 0.1, 0.02, new THREE.MeshStandardMaterial({ color: 0xfff4d8, emissive: 0xfff0c0, emissiveIntensity: 0.5 }), cx, RH - 0.03, 2.6, 12); void dl; }
  // side walls with a band of windows (pillars between), the back doors with two windows
  const glass = new THREE.MeshBasicMaterial({ color: 0xdcefff, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const x = s < 0 ? x0 : x1;
    box(set, 0.06, 0.95, zb - zf, panel, x, 0.475, (zb + zf) / 2); box(set, 0.06, RH - 1.5, zb - zf, head, x, 1.5 + (RH - 1.5) / 2, (zb + zf) / 2);
    for (const z of [-1.4, -0.1, 0.9, 2.1, 3.3, 4.6]) box(set, 0.07, 0.56, 0.12, panel, x, 1.22, z);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(zb - zf, 0.55), glass); g.position.set(x, 1.22, (zb + zf) / 2); g.rotation.y = PI / 2; set.add(g);
    box(set, 0.05, 0.03, 3.6, stdM(0x8a8a8a, { metalness: 0.7 }), x - s * 0.04, 1.58, 2.7);   // grab rail
  }
  box(set, x1 - x0, 0.95, 0.06, panel, cx, 0.475, zb); box(set, x1 - x0, RH - 1.5, 0.06, head, cx, 1.68, zb); box(set, 0.14, 0.56, 0.07, panel, cx, 1.22, zb);
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 0.55), glass); g.position.set(cx, 1.22, zb); set.add(g); }
  // the two benches, facing each other
  const bench = (z, ry) => {
    const g = new THREE.Group(); g.position.set(cx, 0, z); g.rotation.y = ry; set.add(g);
    box(g, 1.8, 0.32, 0.5, dark, 0, 0.16, 0);
    const sc = new THREE.Mesh(cushion(1.8, 0.14, 0.52, 0.4, 0.05), seatM); sc.position.set(0, 0.4, 0.02); g.add(sc);
    const bk = new THREE.Mesh(cushion(1.8, 0.62, 0.14, 0.35, 0.05), seatM); bk.position.set(0, 0.8, -0.24); bk.rotation.x = -0.1; g.add(bk);
    for (const dx of [-0.6, 0.6]) { const hr = new THREE.Mesh(cushion(0.34, 0.2, 0.12, 0.4, 0.04), seatM); hr.position.set(dx, 1.22, -0.28); g.add(hr); }
    for (const dx of [-0.85, 0, 0.85]) { const b = box(g, 0.05, 0.02, 0.05, stdM(0xc8c8c8, { metalness: 0.8 }), dx, 0.48, -0.2); void b; }
    return g;
  };
  bench(1.25, 0); bench(3.85, PI);
  // partition behind the front bench: low enough to see the cab and the road through the windscreen
  box(set, x1 - x0, 1.0, 0.05, panel, cx, 0.5, 0.92);
  // ---- the cab: dash, wheel, two seats, the windscreen
  box(set, x1 - x0, 0.75, 0.7, plastic, cx, 0.72, zf + 0.35); box(set, x1 - x0, 0.06, 0.75, dark, cx, 1.1, zf + 0.4);
  { const w = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.02, 8, 20), dark); w.position.set(2.0, 1.12, zf + 0.85); w.rotation.x = -0.45; set.add(w); }
  { const gl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 0.85), glass); gl.position.set(cx, 1.5, zf + 0.15); gl.rotation.x = -0.5; set.add(gl); }
  for (const x of [2.0, 3.0]) { const s = new THREE.Mesh(cushion(0.55, 0.14, 0.5, 0.4, 0.05), seatM); s.position.set(x, 0.5, -0.4); set.add(s); const b = new THREE.Mesh(cushion(0.52, 0.7, 0.14, 0.35, 0.05), seatM); b.position.set(x, 0.95, -0.12); b.rotation.x = 0.12; set.add(b); }
  box(set, 0.3, 0.06, 0.12, dark, cx, 1.62, zf + 0.5); box(set, 0.24, 0.08, 0.02, stdM(0xbfd0d8, { metalness: 0.9, roughness: 0.05 }), cx, 1.6, zf + 0.44);   // rear-view mirror
  { const fr = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 4), stdM(0x2a8a3a)); fr.position.set(cx, 1.48, zf + 0.5); set.add(fr); }   // the tree air freshener
  ref.at = { me: V(2.05, 0, 3.8), darren: V(2.95, 0, 3.85), forest: V(2.05, 0, 1.3), mateo: V(2.95, 0, 1.3), driver: V(2.0, 0, -0.45) };
  const hemi = new THREE.HemisphereLight(0xeaf4ff, 0x404040, 1.6); G.world.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.6); sun.position.set(-10, 20, 5); G.world.add(sun);
  // ---- outside: the road, the shoulders, trees, poles and wires, now and then a car going the other way
  const road = new THREE.Mesh(new THREE.PlaneGeometry(9, 600), stdM(0x3a3a3c)); road.rotation.x = -PI / 2; road.position.set(cx + 1.6, -0.55, 0); set.add(road);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(400, 600), stdM(0x5a843a)); gr.rotation.x = -PI / 2; gr.position.set(cx, -0.57, 0); set.add(gr);
  const scen = new THREE.Group(); set.add(scen);
  for (let z = -150; z < 150; z += 6) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 2.6), stdM(0xe8d070)); d.rotation.x = -PI / 2; d.position.set(cx + 1.6 + 1.5, -0.545, z); scen.add(d); }
  const trunk = stdM(0x5a4030), leaf = stdM(0x3f6a2a), leaf2 = stdM(0x557a32), pole = stdM(0x6a5a4a);
  for (let i = 0; i < 70; i++) {
    const side = i % 2 ? 1 : -1, x = cx + side * (8 + Math.random() * 26), z = -150 + Math.random() * 300, s = 1 + Math.random() * 0.9;
    cyl(scen, 0.15 * s, 0.22 * s, 2.4 * s, trunk, x, 1.2 * s - 0.55, z, 6);
    const cc = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7 * s, 1), i % 3 ? leaf : leaf2); cc.position.set(x, 3.2 * s - 0.55, z); scen.add(cc);
  }
  for (let z = -150; z < 150; z += 30) { cyl(scen, 0.12, 0.14, 8, pole, cx - 4.5, 3.45, z, 6); box(scen, 1.6, 0.1, 0.1, pole, cx - 4.5, 7.0, z); }
  for (const dx of [-0.6, 0.6]) box(set, 0.02, 0.02, 300, dark, cx - 4.5 + dx, 6.9, 0);
  ref.car = makeVan(); ref.car.scale.setScalar(0.85); ref.car.rotation.y = -PI / 2; ref.car.position.set(cx + 4.6, -0.55, -400); set.add(ref.car);
  ref.speed = 16;
  G.updaters.push((dt) => {
    scen.children.forEach((o) => { o.position.z += ref.speed * dt; if (o.position.z > 150) o.position.z -= 300; });
    ref.car.position.z += (ref.speed + 18) * dt; if (ref.car.position.z > 60) ref.car.position.z = -260 - Math.random() * 300;
  });
  return ref;
}
