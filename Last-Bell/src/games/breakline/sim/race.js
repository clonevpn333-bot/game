import { clamp, lerp, mod, rng, sat, wrapAng } from '../../../core/math.js';
import { Network } from '../track/path.js';
import { setup, stepGim } from './gimmicks.js'; import { Vehicle } from './vehicle.js';
import { AI, DRIVERS } from './ai.js';
import { carById } from '../cars/specs.js';
import { tuned } from '../cars/mods.js';

export const DT = 1 / 120, VERSION = 3, SWITCH_COST = 2, SWITCH_TIME = 11;
const nets = new Map();
export function getNetwork(layout) { let n = nets.get(layout.id); if (!n) nets.set(layout.id, n = new Network(layout)); return n; }

export class RaceSim {
  // players: [{car, name, assist}], mode: quick | versus | trial | cup
  constructor({ layout, players = [], rivals = 7, seed = 1, mode = 'quick', laps, level = 1, drivers = DRIVERS }) {
    this.net = getNetwork(layout); this.layout = layout; this.mode = mode; this.seed = seed; this.rng = rng(seed * 7919 + 13); this.laps = laps ?? layout.laps ?? 2; this.level = level;
    this.time = 0; this.raceTime = 0; this.state = 'grid'; this.countdown = 3.6; this.cars = []; this.ais = []; this.events = []; this.order = []; this.finishers = 0; this.leadProgress = 0; this.open = new Map(); this.stateT = 0;
    const list = []; const riv = drivers.slice(0, rivals).map(d => ({ driver: d }));
    // Humans start mid-pack: someone to chase, someone in the mirror
    const n = riv.length + players.length, slot = players.length === 1 ? Math.min(5, n - 1) : Math.max(0, n - 3); const shuf = riv.slice().sort((a, b) => a.driver.skill - b.driver.skill || 0);
    const grid = shuf.reverse(); players.forEach((p, i) => grid.splice(Math.min(grid.length, slot + i), 0, { player: p, pi: i }));
    const m = this.net.main, s0 = m.nearest(...layout.start).s; this.startS = s0;
    grid.forEach((g, i) => {
      const mods = g.player ? g.player.mods : g.driver.mods, spec = tuned(carById(g.player ? g.player.car : g.driver.car), mods), car = new Vehicle(this, i, spec, { ai: !g.player, assist: g.player?.assist ?? 1, charge: mode === 'trial' ? 1 : .6 });
      car.place(0, m.wrap(s0 - 8 - i * 7.5 - (this.mode === 'trial' ? 60 : 0)), (i & 1 ? 1 : -1) * Math.min(2.7, m.HL[m.idx(s0)] * .36));
      car.name = g.player ? g.player.name : g.driver.name; car.driver = g.driver; car.player = g.player ? g.pi + 1 : 0; car.paint = g.player ? g.player.paint : g.driver.paint; car.num = g.player?.num ?? g.driver?.num; car.mods = mods;
      this.cars.push(car); if (g.driver) this.ais.push(new AI(car, g.driver, rng(seed * 101 + i * 17), level));
    });
    // Laps are counted from the start line, so shift the lap origin there
    for (const c of this.cars) { c.prog = this.lineProg(c); c.maxProg = c.prog; c.lap = 0; c.lapStart = 0; }
    this.humans = this.cars.filter(c => c.player).sort((a, b) => a.player - b.player);
    this.beat = 0; this.bps = (layout.bpm || 120) / 60; setup(this); layout.init?.(this); this.rank(0);
  }
  lineProg(c) { const L = this.net.main.len; let d = this.net.progress(c.pid, c.s) - this.startS; if (d > L / 2) d -= L; if (d < -L / 2) d += L; return d; }
  emit(type, data = {}) { data.type = type; if (this.events.length < 400) this.events.push(data); }
  drain() { const e = this.events; this.events = []; return e; }

  // --- route switches
  switchZone(car) {
    if (car.pid) return null; const m = this.net.main;
    for (const b of this.net.branches) if (b.def.kind === 'switch') { const d = mod(b.s0 - car.s, m.len); if (d < 170 && d > 14) return { branch: b, dist: d, open: this.isOpen(b.id), cost: SWITCH_COST }; }
    return null;
  }
  isOpen(id) { const o = this.open.get(id); return !!o && o.until > this.raceTime; }
  trySwitch(car) {
    const z = this.switchZone(car); if (!z) { this.emit('deny', { car }); return false; }
    if (z.open) return false; if (car.charge < SWITCH_COST) { this.emit('deny', { car, why: 'cells' }); return false; }
    car.charge -= SWITCH_COST; this.open.set(z.branch.id, { until: this.raceTime + SWITCH_TIME, by: car, at: this.raceTime }); this.emit('switch', { car, branch: z.branch }); car.stats.switches = (car.stats.switches || 0) + 1; return true;
  }
  // Barriers only bind before the split: anyone committed keeps their road
  pathOpen(id, s, car) {
    if (car && car.pid === id) return true; const p = this.net.paths[id];
    if (id === 0) { const cl = this.layout.mainClosed?.(this); return !cl || true; }
    if (p.def.kind !== 'switch') return true; if (s > p.leadB - 20) return true; return this.isOpen(id);
  }
  // A closed main section turns into a soft wall after the split; late arrivals are recovered onto the detour
  barrier(car, pid, s, dt) {
    const cl = this.layout.mainClosed?.(this); if (!cl || pid !== 0) return; const b = this.net.branches.find(x => x.def.id === cl.branch), m = this.net.main; const d = mod(s - b.sepS, m.len);
    const block = this.layout.closeAt ? this.layout.closeAt(this) : 8;
    if (d > block && d < block + 14 && car.pid === 0 && mod(car.s - b.sepS, m.len) < block + 14) { const sp = car.speedF(); if (!car._bar || this.time - car._bar > 1.5) { car._bar = this.time; this.emit('wall', { car, v: sp, side: 0 }); car.hitT = 0; car.vx *= .1; car.vz *= .1; car._detour = .7; } }
    if (car._detour > 0) { car._detour -= dt; if (car._detour <= 0) { car.place(b.id, b.leadA + 6, 0, 14); car.ghostT = 2; this.emit('recover', { car, why: 'detour' }); } }
  }
  inHole(pid, s, pad = 0) { return this.holes.some(h => h.t > 0 && h.pid === pid && s > h.s0 - pad && s < h.s1 + pad); }
  wetAt(car) { return this.layout.wetAt ? this.layout.wetAt(this, car) : this.layout.wet || 0; }
  // Small, honest pacing: a runaway leader relaxes, stragglers push. Same car, same tyres, no teleporting.
  pace(car) { if (!this.humans.length || this.mode === 'trial') return 1; const h = Math.max(...this.humans.map(c => c.prog)), g = car.prog - h; return 1 - clamp(g / 260, -.035, .06); }

  step(dt = DT) {
    this.time += dt; this.stateT += dt;
    if (this.state === 'grid') { const a = Math.ceil(this.countdown - .6); this.countdown -= dt; const b = Math.ceil(this.countdown - .6); if (b < a && b >= 0) this.emit(b === 0 ? 'go' : 'count', { n: b }); if (this.countdown <= .6) { this.state = 'race'; this.stateT = 0; } }
    else if (this.state === 'race') this.raceTime += dt;
    for (const a of this.ais) a.step(dt);
    this.beat += dt * this.bps; stepGim(this, dt); this.layout.update?.(this, dt);
    for (const c of this.cars) {
      if (this.state === 'grid') { c.syncPrev(); c.in.brake = 1; const t = c.in.throttle; c.rpm += (.12 + t * .6 - c.rpm) * dt * 9; c.vertical(dt, 0); continue; }
      c.step(dt); c.u = c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h);
    }
    this.collide(); this.draft(dt); this.rank(dt);
  }
  collide() {
    const C = this.cars;
    for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) {
      const a = C[i], b = C[j]; const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 30 || Math.abs(a.y - b.y) > 1.7 || a.ghostT > 0 || b.ghostT > 0 || this.mode === 'trial') continue;
      // three circles per car: smooth contacts, no corner snags
      let best = 0, nx = 0, nz = 0, px = 0, pz = 0; const ra = a.spec.W * .5, rb = b.spec.W * .5, la = a.spec.len / 2 - ra, lb = b.spec.len / 2 - rb, as = Math.sin(a.h), ac = Math.cos(a.h), bs = Math.sin(b.h), bc = Math.cos(b.h);
      for (let p = -1; p <= 1; p += .5) for (let q = -1; q <= 1; q += .5) { const ax = a.x + as * la * p, az = a.z + ac * la * p, bx = b.x + bs * lb * q, bz = b.z + bc * lb * q, ex = bx - ax, ez = bz - az, d = Math.hypot(ex, ez), o = ra + rb - d; if (o > best) { best = o; nx = ex / (d || 1); nz = ez / (d || 1); px = ax + nx * ra; pz = az + nz * ra; } }
      if (best <= 0) continue;
      const ma = a.spec.mass * (a.braceT > 0 ? 2.6 : 1), mb = b.spec.mass * (b.braceT > 0 ? 2.6 : 1), t = ma + mb; a.x -= nx * best * mb / t; a.z -= nz * best * mb / t; b.x += nx * best * ma / t; b.z += nz * best * ma / t;
      const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (rv >= 0) continue; const J = -rv * 1.25 * ma * mb / t; a.vx -= nx * J / ma; a.vz -= nz * J / ma; b.vx += nx * J / mb; b.vz += nz * J / mb;
      const yaw = (c, sx) => { const arm = (px - c.x) * Math.sin(c.h) + (pz - c.z) * Math.cos(c.h), lat = -(nx * -Math.cos(c.h) + nz * Math.sin(c.h)) * sx; c.r += clamp(arm * lat * J / c.spec.mass * .14, -.7, .7) * (c.braceT > 0 ? .15 : 1); };
      yaw(a, 1); yaw(b, -1); const v = -rv; if (v > 1) { if (v > 2.5) { if (!(a.braceT > 0)) a.hitT = 0; if (!(b.braceT > 0)) b.hitT = 0; } if (!a._hit || this.time - a._hit > .2) { a._hit = b._hit = this.time; this.emit('hit', { a, b, v, x: px, y: a.y + .5, z: pz, nx, nz }); } }
    }
  }
  draft(dt) {
    for (const c of this.cars) { let d = 0; if (c.u > 28) for (const o of this.cars) { if (o === c || Math.abs(o.y - c.y) > 2) continue; const dx = o.x - c.x, dz = o.z - c.z, sh = Math.sin(c.h), ch = Math.cos(c.h), f = dx * sh + dz * ch, l = Math.abs(-dx * ch + dz * sh); if (f > 4 && f < 26 && l < 1.9) d = Math.max(d, sat(1.25 - f / 26) * sat(2 - l)); } c.draft += (d - c.draft) * Math.min(1, dt * 3); }
  }
  rank(dt) {
    const old = this.order; this.order = this.cars.slice().sort((a, b) => (a.fin && b.fin) ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.prog - a.prog); this.order.forEach((c, i) => c.pos = i + 1);
    this.leadProgress = this.order[0].maxProg;
    if (this.state === 'race') for (let i = 0; i < this.order.length - 1; i++) { // clean overtakes, capped per rival
      const c = this.order[i], o = this.order[i + 1]; if (c.prog - o.prog < 3.2 || c.prog - o.prog > 9 || c.fin || c.pid !== o.pid) continue; const mem = c.passMem.get(o.idx) || { ahead: true, t: -99 };
      if (!mem.ahead) { mem.ahead = true; if (this.raceTime > 2 && this.raceTime - mem.t > 14 && c.hitT > 1 && c.wallT > .6 && o.ghostT <= 0) { mem.t = this.raceTime; c.stats.passes++; c.addCharge(.45, 'pass'); this.emit('pass', { car: c, other: o }); } } c.passMem.set(o.idx, mem);
      const m2 = o.passMem.get(c.idx) || { ahead: false, t: -99 }; m2.ahead = false; o.passMem.set(c.idx, m2);
    }
  }
  onLap(car, lap) {
    if (car.fin || this.state !== 'race') return; if (lap === 0 && this.mode === 'trial') { car.lapStart = this.raceTime; car.valid = true; } if (lap >= 1) { const t = this.raceTime - car.lapStart; car.lapTimes.push(t); car.lapStart = this.raceTime; car.lapValid = car.valid; car.valid = true; }
    this.emit('lap', { car, lap, time: car.lapTimes[car.lapTimes.length - 1] });
    if (lap >= this.laps) { car.fin = ++this.finishers; car.finTime = this.raceTime; this.emit('finish', { car, place: car.fin }); }
  }
  // The car keeps rolling after the flag, driven by the same AI as everyone else
  autopilot(car) { if (car.auto) return; car.auto = true; car.opt.ai = true; this.ais.push(new AI(car, DRIVERS[4], rng(this.seed + car.idx), this.level)); }
  get humansDone() { return this.humans.length > 0 && this.humans.every(h => h.fin); }
}
