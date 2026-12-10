// Tile-based level: geometry, collision, bullet raycasts, line of sight and flow-field pathfinding.
import { THREE, G, clamp, rand } from './core.js';
import * as TX from './textures.js';
import { MAT, makeIceRockGeometries } from './models.js';
import { A } from './audio.js';
import { wallSet, floorSet, ceilSet, ribSet, WALL } from './shipkit.js';

const PI = Math.PI;
const DIRS4 = [[0, -1], [0, 1], [-1, 0], [1, 0]];
const DIRS8 = [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]];

export class Level {
  constructor(def) {
    this.def = def;
    this.S = def.S || 4; this.H = def.H || 3.6; this.style = def.style || 'ship';
    this.tall = def.tall || [];   // [{x0,z0,x1,z1,h}] cell rects with a high ceiling (cargo holds)
    this.hasCeil = this.style === 'ship' || !!def.ceil;
    const rows = def.rows;
    this.D = rows.length; this.W = Math.max(...rows.map((r) => r.length));
    this.cells = new Array(this.W * this.D);
    this.doorCell = new Map();
    this.marks = {}; this.doors = {}; this.props = []; this.lights = [];
    for (let z = 0; z < this.D; z++) for (let x = 0; x < this.W; x++) {
      const ch = rows[z][x] || '#';
      let t = '.';
      if (ch === '#' || ch === ' ') t = '#';
      else if (ch === 'w') t = 'w';
      else if (ch >= 'a' && ch <= 'v') {
        t = 'd';
        if (!this.doors[ch]) this.doors[ch] = { id: ch, cells: [], locked: false, open: 0, target: 0, force: null, axis: 'z' };
        this.doors[ch].cells.push({ cx: x, cz: z });
        this.doorCell.set(z * this.W + x, this.doors[ch]);
      } else if (ch >= 'A' && ch <= 'Z') {
        (this.marks[ch] = this.marks[ch] || []).push({ x: (x + 0.5) * this.S, z: (z + 0.5) * this.S, cx: x, cz: z });
      }
      this.cells[z * this.W + x] = t;
    }
    this.flow = new Int16Array(this.W * this.D);
    this.flowCell = -1; this.flowDirty = true;
    this.root = new THREE.Group();
    if (this.style === 'ship') this.buildShip(); else if (this.style !== 'void') this.buildIce();   // 'void': collision only, the scene builds its own look
    this.buildDoors();
    (def.lights || []).forEach((l) => this.addLight(l));
  }

  // ---------- queries ----------
  type(cx, cz) { if (cx < 0 || cz < 0 || cx >= this.W || cz >= this.D) return '#'; return this.cells[cz * this.W + cx]; }
  doorAt(cx, cz) { return this.doorCell.get(cz * this.W + cx); }
  solid(cx, cz, bullet = false) {
    const t = this.type(cx, cz);
    if (t === '#' || t === 'w') return true;
    if (t === 'd') { const d = this.doorAt(cx, cz); return bullet ? d.open < 0.5 : d.open < 0.85; }
    return false;
  }
  passable(cx, cz) { const t = this.type(cx, cz); return t === '.' || (t === 'd' && !this.doorAt(cx, cz).locked); }
  cellX(x) { return Math.floor(x / this.S); }
  center(cx, cz) { return new THREE.Vector3((cx + 0.5) * this.S, 0, (cz + 0.5) * this.S); }
  mark(ch, i = 0) { const m = this.marks[ch]; return m ? m[i] : null; }

  addCollider(minX, maxX, minZ, maxZ, maxY = 3, minY = 0) { const c = { minX, maxX, minZ, maxZ, minY, maxY, on: true }; this.props.push(c); return c; }
  colliderFor(obj, w, d, h = 2, pad = 0) {
    const p = obj.position, r = obj.rotation.y;
    const c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
    const hw = (w * c + d * s) / 2 + pad, hd = (w * s + d * c) / 2 + pad;
    return this.addCollider(p.x - hw, p.x + hw, p.z - hd, p.z + hd, p.y + h, p.y);
  }

  // ---------- collision ----------
  collide(p, r) {
    const S = this.S;
    for (let it = 0; it < 2; it++) {
      const x0 = Math.floor((p.x - r) / S), x1 = Math.floor((p.x + r) / S);
      const z0 = Math.floor((p.z - r) / S), z1 = Math.floor((p.z + r) / S);
      for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
        const t = this.type(cx, cz);
        if (t === '#' || t === 'w') pushBox(p, r, cx * S, cx * S + S, cz * S, cz * S + S);
        else if (t === 'd') {
          const d = this.doorAt(cx, cz);
          if (d.open < 0.85) {
            if (d.axis === 'z') pushBox(p, r, cx * S, cx * S + S, cz * S + S / 2 - 0.25, cz * S + S / 2 + 0.25);
            else pushBox(p, r, cx * S + S / 2 - 0.25, cx * S + S / 2 + 0.25, cz * S, cz * S + S);
          }
        }
      }
      for (const c of this.props) if (c.on && (p.y === undefined || (p.y < c.maxY && p.y + 1.6 > c.minY))) pushBox(p, r, c.minX, c.maxX, c.minZ, c.maxZ);
    }
  }

  // DDA through the grid. Returns {t,nx,nz} for the first blocking cell or null.
  dda(ox, oz, dx, dz, maxT, bullet = true) {
    const S = this.S;
    let cx = Math.floor(ox / S), cz = Math.floor(oz / S);
    const t0 = this.type(cx, cz);
    if (t0 === '#' || t0 === 'w') return { t: 0, nx: 0, nz: 0 };
    const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    let tMaxX = dx !== 0 ? ((cx + (dx > 0 ? 1 : 0)) * S - ox) / dx : Infinity;
    let tMaxZ = dz !== 0 ? ((cz + (dz > 0 ? 1 : 0)) * S - oz) / dz : Infinity;
    const tdx = dx !== 0 ? S / Math.abs(dx) : Infinity, tdz = dz !== 0 ? S / Math.abs(dz) : Infinity;
    for (let i = 0; i < 400; i++) {
      let t, nx = 0, nz = 0;
      if (tMaxX < tMaxZ) { t = tMaxX; cx += sx; tMaxX += tdx; nx = -sx; } else { t = tMaxZ; cz += sz; tMaxZ += tdz; nz = -sz; }
      if (t > maxT) return null;
      const ty = this.type(cx, cz);
      if (ty === '#' || ty === 'w') return { t, nx, nz };
      if (ty === 'd') {
        const d = this.doorAt(cx, cz);
        if (bullet ? d.open < 0.5 : d.open < 0.85) {
          const tExit = Math.min(tMaxX, tMaxZ);
          let tp = null, n = null;
          if (d.axis === 'z' && dz !== 0) { tp = ((cz + 0.5) * S - oz) / dz; n = [0, -Math.sign(dz)]; }
          if (d.axis === 'x' && dx !== 0) { tp = ((cx + 0.5) * S - ox) / dx; n = [-Math.sign(dx), 0]; }
          if (tp !== null && tp >= t - 1e-6 && tp <= tExit && tp <= maxT) return { t: tp, nx: n[0], nz: n[1] };
        }
      }
    }
    return null;
  }
  los(a, b) {
    return !this.dda(a.x, a.z, b.x - a.x, b.z - a.z, 1, true);
  }
  // full 3D ray against walls, floor, ceiling and prop boxes. d must be normalised.
  raycast(o, d, maxT = 200) {
    let best = { t: maxT, nx: 0, ny: 0, nz: 0, kind: null };
    if (d.y < -1e-6) { const t = -o.y / d.y; if (t < best.t) best = { t, nx: 0, ny: 1, nz: 0, kind: 'floor' }; }
    if (this.hasCeil && d.y > 1e-6) { const tr = this.tallAt && this.tallAt(this.cellX(o.x), this.cellX(o.z)); const t = ((tr ? tr.h : this.H) - o.y) / d.y; if (t < best.t) best = { t, nx: 0, ny: -1, nz: 0, kind: 'ceil' }; }
    if (Math.abs(d.x) + Math.abs(d.z) > 1e-6) {
      const w = this.dda(o.x, o.z, d.x, d.z, best.t, true);
      if (w) best = { t: w.t, nx: w.nx, ny: 0, nz: w.nz, kind: 'wall' };
    }
    for (const c of this.props) {
      if (!c.on) continue;
      const h = rayBox(o, d, c, best.t);
      if (h) best = h;
    }
    return best;
  }

  // ---------- pathfinding ----------
  updateFlow(px, pz) {
    const c = this.cellX(pz) * this.W + this.cellX(px);
    if (c === this.flowCell && !this.flowDirty) return;
    this.flowCell = c; this.flowDirty = false;
    const f = this.flow; f.fill(-1);
    if (c < 0 || c >= f.length) return;
    const q = new Int32Array(this.W * this.D); let h = 0, tl = 0;
    f[c] = 0; q[tl++] = c;
    while (h < tl) {
      const i = q[h++], x = i % this.W, z = (i / this.W) | 0;
      for (const [dx, dz] of DIRS4) {
        const nx = x + dx, nz = z + dz;
        if (!this.passable(nx, nz)) continue;
        const ni = nz * this.W + nx;
        if (f[ni] !== -1) continue;
        f[ni] = f[i] + 1; q[tl++] = ni;
      }
    }
  }
  // world-space waypoint that leads toward the player
  nextStep(x, z) {
    const cx = this.cellX(x), cz = this.cellX(z);
    const ci = cz * this.W + cx;
    if (ci < 0 || ci >= this.flow.length) return null;
    const cur = this.flow[ci];
    if (cur <= 0) return null;
    let best = null, bv = cur;
    for (const [dx, dz] of DIRS8) {
      const nx = cx + dx, nz = cz + dz;
      if (!this.passable(nx, nz)) continue;
      if (dx && dz && (!this.passable(cx + dx, cz) || !this.passable(cx, cz + dz))) continue;
      const v = this.flow[nz * this.W + nx];
      if (v >= 0 && v < bv) { bv = v; best = [nx, nz]; }
    }
    return best ? this.center(best[0], best[1]) : null;
  }
  flowDist(x, z) { const ci = this.cellX(z) * this.W + this.cellX(x); return ci >= 0 && ci < this.flow.length ? this.flow[ci] : -1; }

  // ---------- doors ----------
  setDoor(id, { locked, force } = {}) {
    const d = this.doors[id]; if (!d) return;
    if (locked !== undefined && locked !== d.locked) { d.locked = locked; this.flowDirty = true; }
    if (force !== undefined) d.force = force;
    this.paintDoor(d);
  }
  paintDoor(d) {
    if (!d.lampM) return;
    const c = d.locked ? 0xff2a1a : 0x2aff7a;
    d.lampM.emissive.setHex(c); d.lampM.color.setHex(c);
  }
  update(dt) {
    if (G.player && G.enemies.length) { this._flowT = (this._flowT || 0) - dt; const cx = this.cellX(G.player.pos.x), cz = this.cellX(G.player.pos.z); if (this._flowT <= 0 || cx !== this._fcx || cz !== this._fcz) { this._flowT = 0.25; this._fcx = cx; this._fcz = cz; this.updateFlow(G.player.pos.x, G.player.pos.z); } }
    if (this.lights.length) this.updateLightPool(dt);
    const pp = G.player ? G.player.pos : null;
    for (const id in this.doors) {
      const d = this.doors[id];
      let want = 0;
      if (d.force !== null) want = d.force ? 1 : 0;
      else if (!d.locked) {
        const near = (p, r) => Math.abs(p.x - d.wx) < r && Math.abs(p.z - d.wz) < r;
        if (pp && near(pp, 4.6)) want = 1;
        else for (const e of G.enemies) if (!e.dead && near(e.pos, 3.6)) { want = 1; break; }
        if (!want && G.walkers) for (const w of G.walkers) if (near(w.root.position, 3.4)) { want = 1; break; }
      }
      if (want !== d.target) { d.target = want; if (d.wx !== undefined) A.at('door', new THREE.Vector3(d.wx, 1.5, d.wz), 0.8); }
      const prev = d.open;
      d.open = clamp(d.open + (d.target ? 1 : -1) * dt * 2.6, 0, 1);
      if ((prev < 0.85) !== (d.open < 0.85)) this.flowDirty = true;
      if (d.panels) {
        const o = d.open * (this.S / 2 - 0.1);
        d.panels[0].position.copy(d.p0).addScaledVector(d.slide, -o);
        d.panels[1].position.copy(d.p1).addScaledVector(d.slide, o);
      }
    }
  }

  // ---------- lights ----------
  addLight(l) {
    // Lights are "anchors"; only the nearest few get a real PointLight each frame (keeps cheap laptops fast).
    const a = { position: new THREE.Vector3(l.cx * this.S, l.y ?? this.H - 0.5, l.cz * this.S), color: new THREE.Color(l.color ?? 0xcfe0ff), intensity: l.int ?? 22, distance: l.dist ?? 18, decay: l.decay ?? 1.4, userData: {} };
    a.userData.base = a.intensity; a.userData.baseColor = a.color.clone();
    this.lights.push(a);
    return a;
  }
  updateLightPool(dt) {
    const n = G.quality === 'low' ? 4 : 7;
    if (!this.pool) {
      this.pool = [];
      for (let i = 0; i < n; i++) { const pl = new THREE.PointLight(0xffffff, 0, 18, 1.4); this.root.add(pl); this.pool.push({ pl, a: null }); }
    }
    const cam = G.camera.position;
    const sorted = this.lights.slice().sort((p, q) => p.position.distanceToSquared(cam) - q.position.distanceToSquared(cam)).slice(0, this.pool.length);
    // keep lights that are still wanted in their slot to avoid popping
    for (const slot of this.pool) if (slot.a && !sorted.includes(slot.a)) slot.a = null;
    for (const a of sorted) if (!this.pool.some((s) => s.a === a)) { const free = this.pool.find((s) => !s.a); if (free) { free.a = a; free.fade = 0; } }
    for (const slot of this.pool) {
      const pl = slot.pl;
      if (!slot.a) { pl.intensity = Math.max(0, pl.intensity - dt * 80); continue; }
      slot.fade = Math.min(1, (slot.fade || 0) + dt * 3);
      pl.position.copy(slot.a.position); pl.color.copy(slot.a.color); pl.distance = slot.a.distance; pl.decay = slot.a.decay;
      pl.intensity = slot.a.intensity * slot.fade;
    }
  }

  // ---------- geometry ----------
  buildShip() {
    const S = this.S, H = this.H;
    const floors = [], walls = [], windows = []; this.windows = windows;
    for (let z = 0; z < this.D; z++) for (let x = 0; x < this.W; x++) {
      const t = this.type(x, z);
      if (t !== '.' && t !== 'd') continue;
      floors.push([x, z]);
      DIRS4.forEach(([dx, dz], k) => {
        const nt = this.type(x + dx, z + dz);
        if (nt === '#') walls.push([x, z, k]);
        else if (nt === 'w') windows.push([x, z, k]);
      });
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3();
    const inst = (geo, mat, list, fn, shadow = false) => {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((it, i) => { fn(it, pos, e, sc); q.setFromEuler(e); m4.compose(pos, q, sc); im.setMatrixAt(i, m4); sc.set(1, 1, 1); e.set(0, 0, 0); });
      im.receiveShadow = true; im.castShadow = shadow;
      this.root.add(im); return im;
    };
    const KIT = wallSet(S, H), floorMat = floorSet().mat, ceilMat = ceilSet().mat, wallMat = KIT.mat;
    this.mats = { floorMat, ceilMat, wallMat };
    inst(new THREE.PlaneGeometry(S, S).rotateX(-PI / 2), floorMat, floors, ([x, z], p) => p.set((x + 0.5) * S, 0, (z + 0.5) * S));
    const tallAt = (x, z) => this.tall.find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
    this.tallAt = tallAt;
    const lowFloors = floors.filter(([x, z]) => !tallAt(x, z));
    inst(new THREE.PlaneGeometry(S, S).rotateX(PI / 2), ceilMat, lowFloors, ([x, z], p) => p.set((x + 0.5) * S, H, (z + 0.5) * S));
    const wallPlace = ([x, z, k], p, eu, inset = 0, y = 0) => {
      const cx = (x + 0.5) * S, cz = (z + 0.5) * S;
      if (k === 0) { p.set(cx, y, z * S + inset); eu.set(0, 0, 0); }
      else if (k === 1) { p.set(cx, y, (z + 1) * S - inset); eu.set(0, PI, 0); }
      else if (k === 2) { p.set(x * S + inset, y, cz); eu.set(0, PI / 2, 0); }
      else { p.set((x + 1) * S - inset, y, cz); eu.set(0, -PI / 2, 0); }
    };
    // modelled wall module: kick plate, pilasters, framed panels, cove up to the ceiling
    inst(KIT.geo, wallMat, walls, (w, p, eu) => wallPlace(w, p, eu));
    inst(KIT.rail, MAT.metal, walls, (w, p, eu) => wallPlace(w, p, eu));
    if (!this.conduitMat) this.conduitMat = new THREE.MeshStandardMaterial({ color: 0x8a867a, roughness: 0.55, metalness: 0.3 });   // painted conduit, not a black void
    inst(KIT.tray, this.conduitMat, walls, (w, p, eu) => wallPlace(w, p, eu));
    // emissive strip lights tucked under the cove (shared material – story recolours it for alarms)
    this.stripMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xbfe0ff, emissiveIntensity: 2.2 });
    inst(new THREE.BoxGeometry(S * 0.86, 0.045, 0.06), this.stripMat, walls, (w, p, eu) => wallPlace(w, p, eu, 0.1, WALL.cove - 0.03));
    // low guide lights along the kick plate
    this.guideMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x6fb8ff, emissiveIntensity: 1.4 });
    inst(new THREE.BoxGeometry(0.22, 0.03, 0.02), this.guideMat, walls, (w, p, eu) => wallPlace(w, p, eu, 0.105, WALL.kick - 0.06));
    // structural ribs at wall ends
    const ribs = new Map();
    for (const [x, z, k] of walls) {
      let ends;
      if (k === 0) ends = [[x, z], [x + 1, z]]; else if (k === 1) ends = [[x, z + 1], [x + 1, z + 1]];
      else if (k === 2) ends = [[x, z], [x, z + 1]]; else ends = [[x + 1, z], [x + 1, z + 1]];
      for (const [a, b] of ends) ribs.set(a + ',' + b, [a * S, b * S]);
    }
    const RIB = ribSet(H); this.ribMat = RIB.mat;
    inst(RIB.geo, RIB.mat, [...ribs.values()], ([a, b], p) => p.set(a, 0, b));
    // ceiling lamps
    this.lampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xeaf4ff, emissiveIntensity: 3 });
    const lamps = lowFloors.filter(([x, z]) => (x + z) % 2 === 0 && this.type(x, z) === '.');
    // tall holds: plated upper walls, girders, a high ceiling and big industrial lamps
    if (this.tall.length) {
      const up = [], tops = [], girders = [], hl = [];
      for (const w of walls) { const r = tallAt(w[0], w[1]); if (r) up.push([...w, r.h]); }
      for (const [x, z] of floors) { const r = tallAt(x, z); if (r) { tops.push([x, z, r.h]); if (x % 3 === 0) girders.push([x, z, r.h]); if (x % 3 === 1 && z % 3 === 1) hl.push([x, z, r.h]); } }
      const plate = new THREE.MeshStandardMaterial({ color: 0x4a5058, roughness: 0.75, metalness: 0.55 });
      inst(new THREE.PlaneGeometry(S, 1).translate(0, 0.5, 0), plate, up, (w, p, eu, sc) => { wallPlace(w, p, eu, 0.02, H); sc.set(1, w[3] - H, 1); });
      inst(new THREE.PlaneGeometry(S, S).rotateX(PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a2e33, roughness: 0.9, metalness: 0.4 }), tops, ([x, z, h], p) => p.set((x + 0.5) * S, h, (z + 0.5) * S));
      inst(new THREE.BoxGeometry(0.35, 0.7, S), MAT.suitDark, girders, ([x, z, h], p) => p.set(x * S, h - 0.35, (z + 0.5) * S));
      this.holdLampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe6b8, emissiveIntensity: 3.2 });
      inst(new THREE.CylinderGeometry(0.55, 0.85, 0.5, 12), this.holdLampMat, hl, ([x, z, h], p) => p.set((x + 0.5) * S, h - 1.6, (z + 0.5) * S));
      inst(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 4), MAT.darkMetal, hl, ([x, z, h], p) => p.set((x + 0.5) * S, h - 0.7, (z + 0.5) * S));
      const tallRibs = [...ribs.values()].filter(([a, b]) => tallAt(Math.floor(a / S - 0.01), Math.floor(b / S - 0.01)) || tallAt(Math.floor(a / S), Math.floor(b / S)));
      inst(new THREE.BoxGeometry(0.42, 1, 0.42), MAT.suitDark, tallRibs, ([a, b], p, eu, sc) => { const r = tallAt(Math.floor(a / S - 0.01), Math.floor(b / S - 0.01)) || tallAt(Math.floor(a / S), Math.floor(b / S)); p.set(a, H + (r.h - H) / 2, b); sc.set(1, r.h - H, 1); });
    }
    inst(new THREE.BoxGeometry(1.8, 0.06, 0.7), this.lampMat, lamps, ([x, z], p) => p.set((x + 0.5) * S, H - 0.03, (z + 0.5) * S));
    this.shaftMat = new THREE.MeshBasicMaterial({ map: shaftTex(), color: 0xb8ccf0, transparent: true, opacity: 0.03, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const shafts = inst(new THREE.CylinderGeometry(0.75, 1.9, H - 0.1, 20, 1, true).translate(0, -(H - 0.1) / 2, 0), this.shaftMat, lamps, ([x, z], p) => p.set((x + 0.5) * S, H - 0.05, (z + 0.5) * S));
    shafts.receiveShadow = false;
    // fake ambient occlusion: dark gradient strips where walls meet floor and ceiling
    const aoMat = new THREE.MeshBasicMaterial({ map: aoTex(), transparent: true, depthWrite: false, color: 0x000000, opacity: 0.55 });
    inst(new THREE.PlaneGeometry(S, 0.9).translate(0, 0.45, 0), aoMat, walls, (w, p, eu) => wallPlace(w, p, eu, 0.105, 0));
    inst(new THREE.PlaneGeometry(S, 1.1).rotateZ(PI).translate(0, -0.55, 0).rotateX(-PI / 2), aoMat, walls, (w, p, eu) => wallPlace(w, p, eu, 0.1, 0.006));
    const aoC = new THREE.MeshBasicMaterial({ map: aoTex(), transparent: true, depthWrite: false, color: 0x000000, opacity: 0.4 });
    inst(new THREE.PlaneGeometry(S, 0.9).translate(0, 0.45, 0).rotateX(PI / 2), aoC, walls.filter((w) => !tallAt(w[0], w[1])), (w, p, eu) => wallPlace(w, p, eu, 0.5, H - 0.006));
    // windows
    const glass = new THREE.MeshStandardMaterial({ color: 0x9cc7ff, roughness: 0.02, metalness: 0.9, transparent: true, opacity: 0.12, depthWrite: false });
    for (const w of windows) {
      const g = new THREE.Group(); wallPlace(w, g.position, g.rotation);
      const fr = (wx, hy, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(wx, hy, 0.3), MAT.suitDark); m.position.set(x, y, 0.05); m.castShadow = false; g.add(m); };
      fr(S, 0.5, 0, 0.25); fr(S, 0.5, 0, H - 0.25); fr(0.3, H, -S / 2 + 0.15, H / 2); fr(0.3, H, S / 2 - 0.15, H / 2);
      fr(S, 0.12, 0, H * 0.62);
      const gp = new THREE.Mesh(new THREE.PlaneGeometry(S, H), glass); gp.position.set(0, H / 2, -0.02); g.add(gp);
      this.root.add(g);
    }
  }

  buildIce() {
    const S = this.S, W = this.W * S, D = this.D * S;
    const tex = TX.iceTex();
    tex.repeat.set(W / 9, D / 9);
    const mat = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 2, roughness: 0.3, metalness: 0.02, color: 0xaebfd2 });
    const big = new THREE.Mesh(new THREE.PlaneGeometry(W + 600, D + 600).rotateX(-PI / 2), mat);
    tex.repeat.set((W + 600) / 9, (D + 600) / 9);
    big.position.set(W / 2, 0, D / 2); big.receiveShadow = true; this.root.add(big);
    const geos = makeIceRockGeometries();
    const buckets = [[], [], []];
    for (let z = 0; z < this.D; z++) for (let x = 0; x < this.W; x++) {
      if (this.type(x, z) !== '#') continue;
      let edge = false;
      for (const [dx, dz] of DIRS8) { const t = this.type(x + dx, z + dz); if ((t === '.' || t === 'd') && !(x + dx < 0 || z + dz < 0 || x + dx >= this.W || z + dz >= this.D)) edge = true; }
      if (!edge) {
        if (Math.random() < 0.18) buckets[(x + z) % 3].push({ x: (x + 0.5) * S + rand(-1, 1), z: (z + 0.5) * S + rand(-1, 1), s: rand(2.5, 4), h: rand(5, 14) });
        continue;
      }
      const n = 2;
      for (let i = 0; i < n; i++) buckets[(x + z + i) % 3].push({ x: (x + 0.5) * S + rand(-1, 1), z: (z + 0.5) * S + rand(-1, 1), s: rand(1.9, 2.8), h: rand(2.5, 8) });
    }
    // far ridge
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * PI * 2, r = Math.max(W, D) * 0.5 + rand(80, 160);
      buckets[i % 3].push({ x: W / 2 + Math.cos(a) * r, z: D / 2 + Math.sin(a) * r, s: rand(18, 40), h: rand(20, 60) });
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    buckets.forEach((list, k) => {
      const im = new THREE.InstancedMesh(geos[k], k === 2 ? MAT.iceDark : MAT.ice, list.length);
      list.forEach((r, i) => {
        e.set(rand(-0.15, 0.15), rand(0, PI * 2), rand(-0.15, 0.15)); q.setFromEuler(e);
        m4.compose(new THREE.Vector3(r.x, r.h * 0.25, r.z), q, new THREE.Vector3(r.s, r.h * 0.5, r.s));
        im.setMatrixAt(i, m4);
      });
      im.castShadow = true; im.receiveShadow = true;
      this.root.add(im);
    });
  }

  buildDoors() {
    const S = this.S, H = this.H;
    const panelMat = new THREE.MeshStandardMaterial({ map: TX.crateTex('SECURE'), color: 0xb8bcc2, roughness: 0.5, metalness: 0.5 });
    for (const id in this.doors) {
      const d = this.doors[id];
      const { cx, cz } = d.cells[0];
      d.wx = (cx + 0.5) * S; d.wz = (cz + 0.5) * S;
      const wSolid = this.type(cx - 1, cz) === '#', eSolid = this.type(cx + 1, cz) === '#';
      d.axis = wSolid && eSolid ? 'z' : 'x';
      if (this.style !== 'ship') continue;
      const g = new THREE.Group(); g.position.set(d.wx, 0, d.wz);
      if (d.axis === 'x') g.rotation.y = PI / 2;
      this.root.add(g);
      d.panels = [];
      if (id === 'h') {                      // a secret panel: it looks like the wall around it, no frame, no lamp
        const hm = new THREE.MeshStandardMaterial({ color: 0x6c7077, roughness: 0.75, metalness: 0.35 });
        for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(S / 2, H, 0.3), hm); p.receiveShadow = true; p.position.set(s * S / 4, H / 2, 0); g.add(p); d.panels.push(p); }
        d.p0 = new THREE.Vector3(-S / 4, H / 2, 0); d.p1 = new THREE.Vector3(S / 4, H / 2, 0); d.slide = new THREE.Vector3(1, 0, 0);
        continue;
      }
      for (const s of [-1, 1]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(S / 2, H, 0.22), panelMat);
        p.castShadow = true; p.receiveShadow = true;
        p.position.set(s * S / 4, H / 2, 0); g.add(p); d.panels.push(p);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(S / 2, 0.25, 0.24), new THREE.MeshStandardMaterial({ map: TX.signTex('', '#e8b41c'), roughness: 0.6 }));
        stripe.position.y = -0.6; p.add(stripe);
      }
      d.p0 = new THREE.Vector3(-S / 4, H / 2, 0); d.p1 = new THREE.Vector3(S / 4, H / 2, 0);
      d.slide = new THREE.Vector3(1, 0, 0);
      // frame
      for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.35, H, 0.6), MAT.suitDark); f.position.set(s * (S / 2 - 0.17), H / 2, 0); g.add(f); }
      const top = new THREE.Mesh(new THREE.BoxGeometry(S, 0.5, 0.6), MAT.suitDark); top.position.y = H - 0.25; g.add(top);
      d.lampM = new THREE.MeshStandardMaterial({ color: 0x2aff7a, emissive: 0x2aff7a, emissiveIntensity: 3 });
      for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.05), d.lampM); l.position.set(0, H - 0.6, s * 0.32); g.add(l); }
      this.paintDoor(d);
    }
  }

  dispose() {
    this.root.traverse((o) => {
      if (o.isMesh || o.isInstancedMesh) { o.geometry?.dispose?.(); }
      if (o.isLight && o.shadow?.map) o.shadow.map.dispose();
    });
    this.root.removeFromParent();
  }
}

let _shaft = null, _ao = null;
function shaftTex() {
  if (_shaft) return _shaft;
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 4, 128);
  return (_shaft = new THREE.CanvasTexture(c));
}
function aoTex() {
  if (_ao) return _ao;
  const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 64, 0, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 4, 64);
  return (_ao = new THREE.CanvasTexture(c));
}
function pushBox(p, r, minX, maxX, minZ, maxZ) {
  const qx = clamp(p.x, minX, maxX), qz = clamp(p.z, minZ, maxZ);
  const dx = p.x - qx, dz = p.z - qz, d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return false;
  if (d2 > 1e-9) { const d = Math.sqrt(d2); p.x += (dx / d) * (r - d); p.z += (dz / d) * (r - d); }
  else {
    const l = p.x - minX, rr = maxX - p.x, t = p.z - minZ, b = maxZ - p.z, m = Math.min(l, rr, t, b);
    if (m === l) p.x = minX - r; else if (m === rr) p.x = maxX + r; else if (m === t) p.z = minZ - r; else p.z = maxZ + r;
  }
  return true;
}
function rayBox(o, d, c, maxT) {
  let tmin = 0, tmax = maxT, n = null;
  const ax = [['x', c.minX, c.maxX], ['y', c.minY, c.maxY], ['z', c.minZ, c.maxZ]];
  for (const [k, lo, hi] of ax) {
    if (Math.abs(d[k]) < 1e-8) { if (o[k] < lo || o[k] > hi) return null; continue; }
    let t1 = (lo - o[k]) / d[k], t2 = (hi - o[k]) / d[k], s = -1;
    if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; s = 1; }
    if (t1 > tmin) { tmin = t1; n = [k, s]; }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }
  if (!n || tmin <= 0 || tmin >= maxT) return null;
  return { t: tmin, nx: n[0] === 'x' ? n[1] : 0, ny: n[0] === 'y' ? n[1] : 0, nz: n[0] === 'z' ? n[1] : 0, kind: 'prop' };
}
