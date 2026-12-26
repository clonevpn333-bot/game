// Six degree of freedom car on four ray-cast struts. No rendering imports, so it runs headless in tests.
import { heightAt, puddleAt } from './layout.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
export const VELA = {
  name: 'Vela S3', m: 1015, I: [1180, 1480, 420], cg: .50, wb2: 1.225, cgz: .10, track: .722, r: .295, wheelI: 1.25,
  kF: 33000, kR: 28000, cF: 2500, cR: 2300, rebound: 1.45, bump: .075, rest: .155, arbF: 4200, arbR: 7600,
  gears: [3.30, 2.12, 1.50, 1.15, .92], rev: 3.1, final: 4.35, idle: 900, red: 7300, torque: [[900, 98], [2500, 128], [4500, 152], [6000, 150], [7000, 134], [7600, 80]],
  split: .40, brakeF: 2050, brakeR: 1050, hand: 2600, muF: 1.05, muR: 1.035, ap: .125, kp: .11, slideF: .86, slideR: .84, lock: .64, lockHi: .185, drag: .55, roll: 14,
};
export const FOOT = [[.60, 1.98], [.80, 1.74], [.845, 1.2], [.845, -1.2], [.80, -1.70], [.60, -1.88], [-.60, -1.88], [-.80, -1.70], [-.845, -1.2], [-.845, 1.2], [-.80, 1.74], [-.60, 1.98]];
export class Vehicle {
  constructor(spec = VELA) {
    this.s = spec; this.p = [0, 1, 0]; this.q = [0, 0, 0, 1]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.R = new Float64Array(9); this.input = { throttle: 0, brake: 0, steer: 0, hand: 0, analog: false };
    this.wheels = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => ({ sx, sz, comp: 0, pc: 0, om: 0, ang: 0, load: 0, slip: 0, slide: 0, lat: 0, lon: 0, vx: 0, vz: 0, gx: 0, gy: 0, gz: 0, on: false, wet: 0, curb: 0, drop: 0 }));
    this.steer = 0; this.si = 0; this.gear = 1; this.rpm = 900; this.shift = 0; this.hb = 0; this.grip = 1; this.load = 0; this.speed = 0; this.fwd = 0; this.beta = 0; this.acc = [0, 0, 0]; this.pv = [0, 0, 0]; this.brakeOn = false; this.reverse = false; this.damage = { align: 0, drag: 0 }; this.air = 0; this.t = 0; this.rot();
  }
  place(x, z, yaw) { const y = heightAt(x, z); this.p = [x, y + this.s.cg + .02, z]; this.q = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.steer = this.si = this.hb = 0; this.grip = 1; this.gear = 1; this.rpm = 900; this.shift = 0; this.reverse = false; this.acc = [0, 0, 0]; for (const w of this.wheels) { w.om = 0; w.comp = w.pc = .09; w.slip = w.slide = 0; } this.damage.align = this.damage.drag = 0; this.rot(); for (let i = 0; i < 120; i++) { this.input.throttle = this.input.brake = this.input.steer = this.input.hand = 0; this.step(1 / 120); } this.v = [0, 0, 0]; }
  rot() { const [x, y, z, w] = this.q, R = this.R; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w); R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w); R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y); }
  world(x, y, z) { const R = this.R, p = this.p; y -= this.s.cg; z -= this.s.cgz; return [p[0] + R[0] * x + R[1] * y + R[2] * z, p[1] + R[3] * x + R[4] * y + R[5] * z, p[2] + R[6] * x + R[7] * y + R[8] * z]; }
  velAt(x, y, z) { const w = this.w, rx = x - this.p[0], ry = y - this.p[1], rz = z - this.p[2]; return [this.v[0] + w[1] * rz - w[2] * ry, this.v[1] + w[2] * rx - w[0] * rz, this.v[2] + w[0] * ry - w[1] * rx]; }
  get yaw() { return Math.atan2(this.R[2], this.R[8]); }
  invI(tx, ty, tz) { const R = this.R, I = this.s.I, a = (R[0] * tx + R[3] * ty + R[6] * tz) / I[0], b = (R[1] * tx + R[4] * ty + R[7] * tz) / I[1], c = (R[2] * tx + R[5] * ty + R[8] * tz) / I[2]; return [R[0] * a + R[1] * b + R[2] * c, R[3] * a + R[4] * b + R[5] * c, R[6] * a + R[7] * b + R[8] * c]; }
  impulse(jx, jy, jz, x, y, z) { const m = this.s.m; this.v[0] += jx / m; this.v[1] += jy / m; this.v[2] += jz / m; const rx = x - this.p[0], ry = y - this.p[1], rz = z - this.p[2], d = this.invI(ry * jz - rz * jy, rz * jx - rx * jz, rx * jy - ry * jx); this.w[0] += d[0]; this.w[1] += d[1]; this.w[2] += d[2]; }
  torqueAt(rpm) { const T = this.s.torque; if (rpm <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (rpm < T[i][0]) return lerp(T[i - 1][1], T[i][1], (rpm - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return -40; }
  step(dt) {
    const s = this.s, I = this.input; this.t += dt; this.rot(); const R = this.R; const fx = R[2], fz = R[8], fl = Math.hypot(fx, fz) || 1, Fx = fx / fl, Fz = fz / fl, vf = this.v[0] * Fx + this.v[2] * Fz, vs = this.v[0] * Fz - this.v[2] * Fx; // vs: toward the car's left
    this.fwd = vf; this.speed = Math.hypot(this.v[0], this.v[2]); this.beta = this.speed > 1.5 ? Math.atan2(vs, Math.abs(vf)) : 0;
    // ---- steering: smoothed input, fast return, less lock with speed, wheels lean toward the travel direction in a slide
    const tgt = clamp(I.steer, -1, 1); if (I.analog) this.si += (tgt - this.si) * Math.min(1, dt * 16); else { const back = tgt === 0 || tgt * this.si < 0, rate = back ? 8.5 : 4.2 - Math.min(1.2, this.speed * .05); this.si += clamp(tgt - this.si, -rate * dt, rate * dt); }
    const sp = Math.abs(vf), lock = lerp(s.lock, s.lockHi, clamp((sp - 3) / 25, 0, 1) ** .62), slideAmt = clamp((Math.abs(this.beta) - .07) / .22, 0, 1); let aim = this.si * (lock + slideAmt * .22); if (vf > 3) aim += clamp(this.beta, -.6, .6) * slideAmt * (this.si * this.beta < 0 ? .25 : .74); aim += this.damage.align * .03; this.steer += clamp(aim - this.steer, -9 * dt, 9 * dt); this.steer = clamp(this.steer, -s.lock, s.lock);
    // ---- pedals: brake becomes reverse once stopped
    let thr = I.throttle, brk = I.brake; if (!this.reverse && brk > .1 && vf < .6 && thr < .1) this.reverse = true; if (this.reverse && (thr > .1 || (brk < .1 && vf > .3))) { if (vf > -1.2 || brk < .1) this.reverse = false; } let drv = 0; if (this.reverse) { if (thr > .1) { drv = 0; brk = 1; } else { drv = -brk; brk = 0; } } else { drv = thr; if (thr > .1 && vf < -1) brk = Math.max(brk, .6); } this.brakeOn = brk > .05; this.drv = drv;
    // handbrake tap: rear grip drops at once and comes back over about half a second
    this.hb = I.hand > .3 ? 1 : 0; const gT = this.hb ? .56 : 1 - .27 * slideAmt * clamp(drv * 1.3 - .3, 0, 1) * clamp((this.speed - 4) / 4, 0, 1); this.grip += clamp(gT - this.grip, (this.hb ? -7 : -2.2) * dt, (this.hb ? 7 : .95) * dt); // on power a slide stays loose; lift and it hooks up
    // ---- engine and box
    const driven = (this.wheels[0].om + this.wheels[1].om) * .5 * s.split + (this.wheels[2].om + this.wheels[3].om) * .5 * (1 - s.split), ratio = (this.reverse ? s.rev : s.gears[this.gear - 1]) * s.final, wr = Math.abs(driven) * ratio * 9.549; if (this.shift > 0) this.shift -= dt;
    const slipRpm = s.idle + 2700 * Math.abs(drv), want = this.shift > 0 ? Math.max(s.idle, wr) : Math.max(wr, Math.min(slipRpm, wr + 2600 * Math.abs(drv) * clamp(1 - sp / 7, 0, 1) + s.idle)); this.rpm += (want - this.rpm) * Math.min(1, dt * (this.shift > 0 ? 14 : 22)); const rolling = sp * 9.549 / s.r * ratio;
    if (!this.reverse && this.shift <= 0) { if (rolling > lerp(4600, 7000, Math.abs(drv)) && wr > 4400 && this.gear < 5 && drv > .02) { this.gear++; this.shift = .17; this.shifted = 1; } else if (this.gear > 1) { const lo = sp * 9.549 / s.r * s.gears[this.gear - 2] * s.final; if (lo < lerp(3000, 5300, Math.abs(drv))) { this.gear--; this.shift = .12; this.shifted = -1; } } }
    let Te = 0; if (this.shift <= 0) { Te = drv !== 0 ? this.torqueAt(this.rpm) * Math.abs(drv) : 0; if (drv === 0 && sp > 2) Te = -26 * clamp(this.rpm / 5000, 0, 1.2); if (wr > s.red) Te = Math.min(Te, -30); } this.load += ((drv !== 0 && this.shift <= 0 ? Math.abs(drv) : 0) - this.load) * Math.min(1, dt * 14);
    const axleT = Te * ratio * .9 * (this.reverse ? -1 : Math.sign(vf) < 0 && Te < 0 ? -1 : 1);
    // ---- wheels
    let fX = 0, fY = -9.81 * s.m, fZ = 0, tX = 0, tY = 0, tZ = 0; const up = [R[1], R[4], R[7]]; let on = 0; const W = this.wheels;
    for (const w of W) { const lx = w.sx * s.track, lz = w.sz * s.wb2, c = this.world(lx, s.r + .0, lz); w.cx = c[0]; w.cz = c[2]; w.top = c[1]; if (w.tick === undefined || --w.tick < 0) { w.tick = 1; let h = -1e9; const st = w.sz > 0 ? this.steer : 0, cs = Math.cos(st), sn = Math.sin(st), dx = Fx * cs + Fz * sn, dz = Fz * cs - Fx * sn; for (let k = -2; k <= 2; k++) { const o = k * .115, e = heightAt(c[0] + dx * o, c[2] + dz * o) - (s.r - Math.sqrt(s.r * s.r - o * o)); if (e > h) h = e; } w.dh = (h - (w.h ?? h)) ; w.h = h; w.wet = puddleAt(c[0], c[2]); } }
    for (const w of W) { const front = w.sz > 0, k = front ? s.kF : s.kR, c = front ? s.cF : s.cR, stat = 9.81 * s.m * (front ? (s.wb2 + s.cgz) : (s.wb2 - s.cgz)) / (4 * s.wb2) / k; // compression measured so that ride height is reached at static load
      let comp = stat + (w.h + s.r - w.top) / Math.max(.5, up[1]); w.comp = clamp(comp, 0, s.rest + .05); const vC = this.velAt(w.cx, w.top, w.cz); w.gv = -vC[1]; w.stat = stat; if (comp <= 0) { w.load = 0; w.on = false; w.comp = 0; w.drop = Math.min(.09, -comp); continue; } w.drop = 0; w.on = true; on++;
      const other = W[(front ? 0 : 2) + (w.sx > 0 ? 1 : 0)]; let F = k * comp + (w.gv > 0 ? c : c * s.rebound) * w.gv + (front ? s.arbF : s.arbR) * (comp - (other.comp || 0)); const over = comp - stat - s.bump; if (over > 0) F += over * k * 9 + Math.max(0, w.gv) * c * 1.2; w.load = clamp(F, 0, 16000); }
    this.air = on ? 0 : this.air + dt;
    const sub = 4, h = dt / sub; // tyres at 4x
    for (let i = 0; i < 4; i++) { const w = W[i], front = w.sz > 0; const st = front ? this.steer * (1 + (this.steer * w.sx > 0 ? .10 : -.06)) : 0, cs = Math.cos(st), sn = Math.sin(st), dx = Fx * cs + Fz * sn, dz = Fz * cs - Fx * sn, lx = dz, lz = -dx; // l: wheel's left
      const gy = w.h, vC = this.velAt(w.cx, gy + .06, w.cz), vl = vC[0] * dx + vC[2] * dz, vt = vC[0] * lx + vC[2] * lz; w.vl = vl; w.vt = vt; const rear = !front;
      const mu = (front ? s.muF : s.muR * this.grip) * (1 - w.wet * .16) * lerp(1.06, .90, clamp(w.load / 7000, 0, 1)); const drive = axleT * (front ? s.split : 1 - s.split) * .5, bt = brk * (front ? s.brakeF : s.brakeR) + (rear && this.hb ? s.hand : 0) + s.roll * .4; let sx = 0, sy = 0, om = w.om; const N = w.load, av = Math.max(Math.abs(vl), 2.2);
      const ap = s.ap * (rear && this.grip < 1 ? lerp(1.25, 1, this.grip) : 1), sl = front ? s.slideF : s.slideR; let sF = 0; // combined slip
      for (let k = 0; k < sub; k++) { const kap = (om * s.r - vl) / av, al = Math.atan2(-vt, av) ; const a = kap / s.kp, b = al / ap, q = Math.hypot(a, b); const f = q < 1e-6 ? 0 : mu * N * (q < 1 ? 1.5 * q - .5 * q * q * q : lerp(1, sl, Math.min(1, (q - 1) / 3.5))) / q; const X = f * a, Y = f * b; sx += X / sub; sy += Y / sub; sF = q; om += (drive - X * s.r) / s.wheelI * h; const db = bt / s.wheelI * h; om = Math.abs(om) <= db ? 0 : om - Math.sign(om) * db; }
      // hold still when nearly stopped
      if (Math.abs(vl) + Math.abs(vt) < .55 && Math.abs(drv) < .02) { const g = N / 9.81 / dt * .16; sx = clamp(-vl * g, -mu * N, mu * N) * (bt > 100 || Math.abs(vl) < .25 ? 1 : .05); sy = clamp(-vt * g, -mu * N, mu * N); om = vl / s.r; }
      w.om = om; w.ang += om * dt; w.lon = sx; w.lat = sy; w.q = sF; const over = Math.max(0, sF - .9), vs2 = Math.hypot(om * s.r - vl, vt); w.slide = N > 200 ? clamp(over * .55, 0, 1) * clamp(vs2 / 3.2, 0, 1) : 0; w.vs = vs2; w.st = st; w.dx = dx; w.dz = dz;
      const px = dx * sx + lx * sy, pz = dz * sx + lz * sy; fX += px; fZ += pz; fY += N; const rx = w.cx - this.p[0], ry = gy + .10 - this.p[1], rz = w.cz - this.p[2]; tX += ry * pz - rz * N; tY += rz * px - rx * pz; tZ += rx * N - ry * px; }
    // ---- air, stability help
    const V = Math.hypot(...this.v); const cd = s.drag + this.damage.drag; fX -= this.v[0] * V * cd; fZ -= this.v[2] * V * cd; if (on) { const yr = this.w[1]; if (this.speed > 4) { const ex = Math.max(0, Math.abs(this.beta) - .78); tY += Math.sign(this.beta) * ex * 5200 * clamp(vf / 6, 0, 1); /* past ~45 degrees help the nose come back */ const counter = this.si * this.beta > 0 && Math.abs(this.beta) > .12; tY -= yr * (this.hb ? 120 : 380 + (counter ? 900 : 0) + (Math.abs(this.si) < .1 ? 520 * slideAmt : 0)); } else tY -= yr * 500; tX -= this.w[0] * 300; tZ -= this.w[2] * 300; }
    if (R[4] < .55 && on < 3) { const a = [R[7], 0, -R[1]]; tX += -a[0] * 5200; tZ += -a[2] * 5200; } // roll back onto the wheels
    this.v[0] += fX / s.m * dt; this.v[1] += fY / s.m * dt; this.v[2] += fZ / s.m * dt; const d = this.invI(tX, tY, tZ); this.w[0] += d[0] * dt; this.w[1] += d[1] * dt; this.w[2] += d[2] * dt;
    this.p[0] += this.v[0] * dt; this.p[1] += this.v[1] * dt; this.p[2] += this.v[2] * dt; const [qx, qy, qz, qw] = this.q, [a, b, c] = this.w, hd = dt * .5; const q = [qx + hd * (a * qw + b * qz - c * qy), qy + hd * (b * qw + c * qx - a * qz), qz + hd * (c * qw + a * qy - b * qx), qw - hd * (a * qx + b * qy + c * qz)], ql = Math.hypot(...q); this.q = q.map(v => v / ql);
    const ax = (this.v[0] - this.pv[0]) / dt, ay = (this.v[2] - this.pv[2]) / dt; this.acc[0] += ((ax * Fz - ay * Fx) - this.acc[0]) * .15; this.acc[2] += ((ax * Fx + ay * Fz) - this.acc[2]) * .15; this.pv = [...this.v];
    if (!isFinite(this.p[0] + this.q[0] + this.v[0])) { this.broken = true; }
  }
}
