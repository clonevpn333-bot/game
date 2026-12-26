// Fixed tick world: car + static collision + props. Rendering reads the two latest states and interpolates.
import { Vehicle } from './vehicle.js'; import { staticShapes, footprint, solveStatic } from './collide.js'; import { Props } from './props.js'; import * as L from './layout.js';
export const TICK = 1 / 120;
export class Sim {
  constructor() { this.car = new Vehicle(); this.shapes = staticShapes(); this.props = new Props(); this.events = []; this.time = 0; this.scrape = 0; this.dents = { F: 0, R: 0, L: 0, Rr: 0 }; this.gone = { bumperF: false, bumperR: false }; this.spawn(); }
  spawn(x = L.SPAWN.x, z = L.SPAWN.z, yaw = L.SPAWN.yaw) { this.car.place(x, z, yaw); this.scrape = 0; this.stuck = 0; }
  reset(full = true) { if (full) { this.props.reset(); this.gone.bumperF = this.gone.bumperR = false; } this.spawn(); this.events.length = 0; this.events.push({ kind: 'reset', full }); }
  tick() { const c = this.car, dt = TICK; this.time += dt; c.step(dt); let foot = footprint(c); this.scrape *= .9; for (const s of this.shapes) { const h = solveStatic(c, foot, s, dt); if (h) { if (h.vn > .9) this.events.push({ kind: 'hit', ...h, v: h.vn }); this.scrape = Math.max(this.scrape, Math.min(1, Math.abs(h.vt) / 9)); this.scrapeAt = h; } }
    this.props.step(dt, c, foot); for (const e of this.props.events) this.events.push(e); this.props.events.length = 0;
    if (c.broken || c.p[1] < -3 || Math.abs(c.p[0]) > 120 || Math.abs(c.p[2]) > 120) { c.broken = false; this.spawn(); this.events.push({ kind: 'reset', full: false }); } }
}
// Autopilot used by the repeatable lap: follows the reference line, optional handbrake at a point
export class Pilot {
  constructor(line = L.LAP) { this.line = line; this.i = 1; this.laps = 0; this.t = 0; }
  drive(car, dt) { const n = this.line.length, I = car.input; let [tx, tz] = this.line[this.i % n]; const look = 4 + car.speed * .38; while (Math.hypot(tx - car.p[0], tz - car.p[2]) < look) { this.i++; if (this.i % n === 1) this.laps++; [tx, tz] = this.line[this.i % n]; } const [px, pz, sp] = this.line[(this.i + n - 1) % n], sp2 = this.line[this.i % n][2], far = this.line[(this.i + 1) % n][2]; const yaw = car.yaw, a = Math.atan2(tx - car.p[0], tz - car.p[2]); let d = a - yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; I.analog = true; I.steer = Math.max(-1, Math.min(1, d * 2.6)); const dn = Math.hypot(tx - car.p[0], tz - car.p[2]); let v = Math.min(sp2 + dn * .10, far + dn * .45); v *= 1 - Math.min(.5, Math.abs(d) * .55); const e = v - car.speed; I.throttle = Math.max(0, Math.min(1, e * .35 + .12)); I.brake = e < -1.2 ? Math.min(1, -e * .22) : 0; if (I.brake) I.throttle = 0; I.hand = 0; this.t += dt; }
}
