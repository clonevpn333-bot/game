// Arcade vehicle: bicycle-model tyres in plan, four sprung wheel contacts in height, one friction budget per axle.
import { gim, below, touchObs } from './gimmicks.js'; import { clamp, lerp, sat, smooth, wrapAng, mod } from '../../../core/math.js';
const G = 14.5; // slightly heavy gravity: jumps read as jumps and land before you get bored
const SURF = [ // grip, rolling drag, name
  { g: 1, d: 0, n: 'asphalt' }, { g: .72, d: 1.6, n: 'dirt' }, { g: .60, d: 3.2, n: 'sand' }, { g: .97, d: 0, n: 'deck' }, { g: .82, d: .5, n: 'snow' }, { g: .92, d: .15, n: 'cobble' }
];
export { SURF, G };
const curve = a => { a = Math.abs(a); return a < .11 ? a / .11 * (1.5 - .5 * (a / .11) ** 2) : Math.max(.84, 1 - (a - .11) * .30); };

export class Vehicle {
  constructor(sim, idx, spec, opt = {}) {
    this.sim = sim; this.idx = idx; this.spec = spec; this.opt = opt;
    this.in = { throttle: 0, brake: 0, steer: 0, hand: 0, boost: 0, brace: 0, sw: 0, recover: 0 };
    this.x = this.y = this.z = this.h = 0; this.vx = this.vy = this.vz = 0; this.r = 0;
    this.pitch = this.roll = this.vp = this.vr = 0; this.susp = [0, 0, 0, 0]; this.wy = [0, 0, 0, 0]; this.spin = [0, 0]; this.steer = 0;
    this.pid = 0; this.s = 0; this.lat = 0; this.lap = 0; this.prog = 0; this.ground = 4; this.air = 0; this.u = 0; this.w = 0; this.slip = 0;
    this.charge = opt.charge ?? .6; this.boostT = 0; this.braceT = 0; this.boostK = 1; this.cue = 0; this.drift = 0; this.driftT = 0; this.driftQ = 0; this.driftDir = 0; this.tier = 0; this.flipT = 0; this.miniT = 0; this.hitT = 9; this.wallT = 9;
    this.gear = 1; this.rpm = .15; this.shiftT = 0; this.ghostT = 0; this.stuckT = 0; this.surf = 0; this.fin = 0; this.finTime = 0; this.passMem = new Map(); this.draft = 0; this.cleanT = 0; this.sector = 0; this.heat = 0; this.bump = 0; this.wrong = 0; this.valid = true; this.scrape = 0;
    this.prev = {}; this.fx = { sR: 0, sF: 0, lock: 0 }; this.ax = 0; this.ay = 0; this.lastLegal = { pid: 0, s: 0 }; this.stats = { top: 0, drift: 0, passes: 0, hits: 0, boosts: 0, air: 0 };
    this.lapTimes = []; this.lapStart = 0; this.maxProg = 0; this.assist = opt.assist ?? 1; this.edge = this.in; this.lastIn = { boost: 0, brace: 0, sw: 0, recover: 0, hand: 0 };
  }
  place(pid, s, lat, v = 0) {
    const p = this.sim.net.paths[pid], o = p.pose(s, lat);
    this.pid = pid; this.s = s; this.lat = lat; this.x = o.x; this.z = o.z; this.y = o.y + .02; this.h = o.h; this.vx = o.tx * v; this.vz = o.tz * v; this.vy = 0; this.r = 0; this.pitch = this.roll = this.vp = this.vr = 0; this.u = v; this.w = 0; this.air = 0; this.drift = 0;
    this.pitch = -Math.atan(p.val(p.G, s));
    this.syncPrev();
  }
  syncPrev() { const p = this.prev; p.x = this.x; p.y = this.y; p.z = this.z; p.h = this.h; p.pitch = this.pitch; p.roll = this.roll; p.steer = this.steer; p.wy = this.wy.slice(); }
  // Road height under a world point, using this car's road. false = nothing there
  surfaceAt(x, z, r) {
    const net = this.sim.net, p = net.paths[this.pid], q = this._q || (this._q = {});
    p.project(x, z, this.s, q, 5); const f = q.s / p.ds, i0 = p.ix(Math.floor(f)), i1 = p.ix(Math.floor(f) + 1), t = f - Math.floor(f);
    if (p.gap[i0] && p.gap[i1]) return false;
    const L = q.lat; r.y = lerp(p.Y[i0], p.Y[i1], t) - L * lerp(p.B[i0], p.B[i1], t); r.g = lerp(p.G[i0], p.G[i1], t); r.b = lerp(p.B[i0], p.B[i1], t); r.surf = p.surf[i0]; r.s = q.s; r.lat = L;
    r.vt = 0; if (gim(this.sim, this.pid, r) === false) return false;
    const d = net.spec.dyn; if (d && d(this.sim, this.pid, q.s, L, r) === false) return false;
    return true;
  }
  step(dt) {
    const c = this.spec, I = this.in, sim = this.sim, P = this.prev;
    this.syncPrev();
    this.hitT += dt; this.wallT += dt; this.scrape = Math.max(0, this.scrape - dt * 6); this.bump *= Math.exp(-6 * dt);
    if (this.ghostT > 0) this.ghostT -= dt;
    const press = k => { const v = I[k] && !this.lastIn[k]; this.lastIn[k] = I[k]; return v; };
    const live = sim.state === 'race' && !this.fin || this.fin && sim.state === 'race';
    const pb = press('boost'), pr = press('brace'), ps = press('sw'), pc = press('recover'), ph = press('hand');
    if (live && !this.fin) {
      if (pb && this.charge >= 1 && this.boostT <= .15) { this.charge -= 1; this.boostT = 1.25; this.boostK = 1 + .25 * this.cue + (I.beat ? .22 : 0); this.stats.boosts++; sim.emit('boost', { car: this, cue: this.cue, beat: !!I.beat }); }
      else if (pb && this.charge < 1) sim.emit('deny', { car: this });
      if (pr && this.charge >= 1 && this.braceT <= 0) { this.charge -= 1; this.braceT = 1.15; sim.emit('brace', { car: this }); }
      if (ps) sim.trySwitch(this);
      if (pc) this.recover('key');
    }
    this.boostT = Math.max(0, this.boostT - dt); this.braceT = Math.max(0, this.braceT - dt); this.miniT = Math.max(0, this.miniT - dt); this.flipT = Math.max(0, this.flipT - dt);
    const brace = this.braceT > 0 ? 1 : 0;

    // --- plan frame
    const sh = Math.sin(this.h), ch = Math.cos(this.h); // fwd = (sh, ch), right = (-ch, sh)
    let u = this.vx * sh + this.vz * ch, w = -this.vx * ch + this.vz * sh; const speed = Math.hypot(u, w), au = Math.abs(u);
    const grounded = this.ground, on = grounded > 0 ? 1 : 0;
    const S = SURF[this.surf], wet = sim.wetAt ? sim.wetAt(this) : 0;
    let rough = S.g; if (rough < .95) rough = lerp(rough, 1, (c.rough - .55) * 1.15);
    const mu = rough * (1 - wet * .16) * (sim.net.spec.grip ?? 1);
    const gripMax = (c.grip + (c.aero || 0) * speed * speed) * mu * (1 + brace * .34) * (this.hitT < .5 ? lerp(.86, 1, c.recover * .5 + this.hitT) : 1);

    // --- steering: speed-limited road wheel angle, eased
    const maxLat = Math.atan(c.L * gripMax * 1.12 / Math.max(40, u * u)) + .05, dMax = Math.min(.62, maxLat) * c.steer;
    let want = I.steer * dMax;
    const beta = speed > 4 ? Math.atan2(w, au) : 0; // + sliding toward car's right
    if (this.drift > 0 || Math.abs(beta) > .12) want = clamp(I.steer * .5 + beta * (.55 + .35 * this.assist), -.62, .62); // front wheels follow the slide, driver trims
    const rate = lerp(7.5, 4.2, sat(speed / 60)) * c.steer; this.steer += clamp(want - this.steer, -rate * dt, rate * dt);

    // --- drivetrain
    let thr = live || sim.state === 'post' ? I.throttle : 0, brk = I.brake, rev = 0;
    if (u < 1.5 && brk > .1 && thr < .1) { rev = brk; brk = 0; }
    if (u < -0.5 && thr > .1) { brk = Math.max(brk, thr); thr = 0; }
    if (this.fin) { const cap = 30; if (u > cap) thr = 0; }
    let boostA = this.miniT > 0 ? 9 : this.boostT > 0 ? 19 * this.boostK * sat(this.boostT * 4) * (1 - wet * .12) : 0;
    const vcap = c.vmax * (this.boostT > 0 ? 1.22 : this.miniT > 0 ? 1.10 : 1) * (1 + this.draft * .045) * (1 - brace * .03);
    const cd = c.power / (c.vmax ** 3);
    let drive = thr * Math.min(c.accel, c.power / Math.max(8, au)) * (this.shiftT > 0 ? .35 : 1) + boostA;
    if (rev) drive = u > -11 ? -rev * 7.5 : 0;
    drive -= cd * u * au * (this.draft > .05 ? 1 - .22 * this.draft : 1) * (this.boostT > 0 ? .8 : 1);
    if (u > vcap) drive -= (u - vcap) * 1.6;
    if (!thr && !rev) drive -= Math.sign(u) * Math.min(1.6 + au * .035, au * 4);
    drive -= S.d * lerp(1, .4, (c.rough - .55) / .4) * sat(au / 12) * Math.sign(u);
    let brakeA = brk * c.brake * mu * (1 + brace * .1);
    const handHeld = I.hand && speed > 3;
    if (handHeld && !this.drift) brakeA += Math.abs(I.steer) > .2 ? 1 : 4.5;

    // --- drift state: a tap of the handbrake at speed with steering steps the rear out
    if (on && I.hand && !this.drift && u > 11 && Math.abs(I.steer) > .24 && !this.fin && this.hitT > .3) { this.drift = 1; this.driftT = 0; this.driftQ = 0; this.tier = 0; this.driftDir = Math.sign(I.steer); this.r += this.driftDir * .95 * c.yaw; sim.emit('drift', { car: this }); }
    if (this.drift) {
      // Throw the wheel the other way with the handbrake held and the slide swings across without letting go
      if (on && I.hand && I.steer * this.driftDir < -.5 && this.flipT <= 0 && this.driftT > .2) { this.driftDir *= -1; this.flipT = .7; this.r += this.driftDir * 1.1 * c.yaw; sim.emit('flick', { car: this }); }
      this.driftT += dt; const inward = I.steer * this.driftDir; const ang = -beta * this.driftDir; // + = nose inside travel
      if (on && ang > .13) { this.driftQ += dt * sat((ang - .1) / .3) * (speed > 13 ? 1 : 0); const t = this.driftQ > 2.5 ? 3 : this.driftQ > 1.4 ? 2 : this.driftQ > .6 ? 1 : 0; if (t > this.tier) { this.tier = t; sim.emit('tier', { car: this, tier: t }); } }
      const over = this.flipT <= 0 && this.driftT > .35 && (ang < .075 || inward < -.75 && ang < .24 || !I.hand && inward < .12 && ang < .34);
      if (over || u < 8 || this.hitT < .05 || this.air > .35) this.endDrift(over && u > 10 && this.hitT > .5, inward);
    }

    // --- tyres
    let ax = 0, aw = 0, ar = 0; const a = c.L * (1 - c.fwd) + .05, b = c.L * c.fwd + .05;
    if (on) {
      const lo = sat((speed - 2) / 5);
      const af = Math.atan2(w + a * this.r, Math.max(2.5, au)) - this.steer * Math.sign(u || 1), arr = Math.atan2(w - b * this.r, Math.max(2.5, au));
      const wf = c.fwd - clamp(this.ax * .012, -.12, .12), wr = 1 - wf;
      let fxF = 0, fxR = 0; if (drive > 0) { fxF = drive * (1 - c.rear); fxR = drive * c.rear; } else { fxF = drive * .5; fxR = drive * .5; }
      const bs = Math.sign(u) * Math.min(brakeA, au / dt * .5); fxF -= bs * .64; fxR -= bs * .36;
      const capF = gripMax * wf * 1.10, capR = gripMax * wr * (this.drift ? .84 : 1.16) * (handHeld && !this.drift ? .72 : 1);
      const lonCap = 1.55; // longitudinal budget is generous so throttle stays useful in corners
      const uf = clamp(fxF / (capF * lonCap), -.94, .94), ur = clamp(fxR / (capR * lonCap), -.94, .94);
      fxF = uf * capF * lonCap; fxR = ur * capR * lonCap;
      const slideK = c.drive === 'r' && !this.drift ? 1 - .10 * sat(thr) * sat(Math.abs(ur) - .2) * c.slide : 1;
      const fyF = -Math.sign(af) * curve(af) * capF * Math.sqrt(1 - uf * uf * .55), fyR = -Math.sign(arr) * curve(arr) * capR * Math.sqrt(1 - ur * ur * .55) * slideK;
      const cd2 = Math.cos(this.steer), sd = Math.sin(this.steer);
      ax = fxF * cd2 + fxR + (-fyF * sd * .55); aw = (fyF * cd2 + fyR) * lo - w * (1 - lo) * 9 + fxF * sd;
      const inertia = c.L * c.L * .30;
      ar = (a * fyF * cd2 - b * fyR) / inertia * c.yaw * lo;
      if (lo < 1) { const kin = u * Math.tan(this.steer) / c.L; ar += (kin - this.r) * 12 * (1 - lo); }
      ar -= this.r * lerp(1.2, 3.4, sat(speed / 50)) * (this.drift ? .5 : 1);
      if (this.drift) {
        // Slide angle is steered, not scripted: hold in to deepen, neutral to hold, counter to straighten
        const inward = I.steer * this.driftDir, tgt = this.driftDir * clamp(.44 + (c.driftA || 0) + inward * .27 + (handHeld ? .10 : -.05) + (thr - .6) * .07, .03, .86) * lerp(1, .80, sat((speed - 42) / 28));
        const err = tgt + beta, pathR = speed > 5 ? (aw * Math.cos(beta) - ax * Math.sin(beta)) / speed : 0;
        const st = this.flipT > 0 ? 46 : 40; ar = err * st * c.yaw - (this.r - pathR) * 10.5;
        ax -= sat((Math.abs(beta) - .66) * 2) * 5 + sat((this.driftT - 5) * .5) * 4; // overlong slides scrub speed
        ax += thr * sat(1.15 - Math.abs(beta)) * 4.6;
      } else if (this.assist > 0 && Math.abs(beta) > .16) { ar += (beta * 6 * this.assist - this.r * 2.4) * sat((Math.abs(beta) - .16) * 5); }
      // gravity along the road
      ax -= G * .62 * (this.gradU || 0); aw += G * .8 * (this.gradW || 0);
    } else { ar = -this.r * .9 + I.steer * .5 * sat(speed / 20); ax = -cd * u * au * .5; }
    this.fx.sR = on ? Math.max(sat((Math.abs(w - b * this.r) - 1.6) / 6), brakeA > 8 && speed > 8 ? .35 : 0, handHeld ? .6 : 0) : 0;
    this.fx.sF = on ? Math.max(sat((Math.abs(w + a * this.r - u * Math.sin(this.steer)) - 2.4) / 7), brakeA > 14 && speed > 10 ? .5 : 0) : 0;
    this.slip = beta; this.ax = lerp(this.ax, ax, 1 - Math.exp(-14 * dt)); this.ay = lerp(this.ay, aw, 1 - Math.exp(-14 * dt));

    this.vx += (sh * ax - ch * aw) * dt; this.vz += (ch * ax + sh * aw) * dt;
    this.r = clamp(this.r + ar * dt, -4.2, 4.2); this.h -= this.r * dt;
    if (!thr && !rev && speed < .4 && on) { this.vx *= .9; this.vz *= .9; }
    this.x += this.vx * dt; this.z += this.vz * dt;
    // traction cue: unwinding out of a corner with the car straight
    const cornering = Math.abs(aw) > gripMax * .45; this.wasCorner = cornering ? 1 : Math.max(0, (this.wasCorner || 0) - dt * 1.1);
    this.cue = on && !this.drift && Math.abs(beta) < .1 && this.wasCorner > .15 && this.wasCorner < .98 && u > 12 && u < c.vmax * .93 ? 1 : Math.max(0, this.cue - dt * 5);

    this.vertical(dt, brace);
    this.track(dt);

    // --- gearbox (sound + tacho)
    const gears = [0, .17, .30, .45, .61, .79, 1.02], vr = au / c.vmax; this.shiftT -= dt;
    if (this.shiftT <= 0) { const g = this.gear; if (g < 6 && vr > gears[g] * .985) { this.gear++; this.shiftT = .13; sim.emit('shift', { car: this, up: 1 }); } else if (g > 1 && vr < gears[g - 1] * .80) { this.gear--; this.shiftT = .1; sim.emit('shift', { car: this, up: 0 }); } }
    let rp = clamp(vr / gears[this.gear], .12, 1.03); if (u < 6 && thr) rp = Math.max(rp, .30 + .3 * thr * (1 - u / 6)); if (!on && thr) rp = Math.min(1.05, rp + .15); if (sim.state === 'grid') rp = .12 + I.throttle * .55;
    this.rpm += (rp - this.rpm) * (1 - Math.exp(-(this.shiftT > 0 ? 26 : 13) * dt));
    this.spin[0] += u / .32 * dt; this.spin[1] += (handHeld ? 0 : u + (this.drift ? 7 * thr : 0)) / .32 * dt;
    this.heat = clamp(this.heat + (brakeA > 6 && speed > 12 ? speed * .022 * dt : -.35 * dt), 0, 1);
    this.stats.top = Math.max(this.stats.top, u);
    this.gains(dt, u, thr);
  }
  endDrift(good, inward) {
    const q = this.driftQ, tier = this.tier; this.drift = 0; this.tier = 0;
    if (good && q > .35) { const k = sat((q - .3) / 1.5); const sh = Math.sin(this.h), ch = Math.cos(this.h), kick = 1.4 + 1.9 * tier; this.miniT = tier * .42; this.vx += sh * kick; this.vz += ch * kick; this.addCharge(.18 + .55 * k, 'slide'); this.stats.drift += q; this.sim.emit('driftEnd', { car: this, q: k, tier }); this.wasCorner = .95; }
  }
  addCharge(v, why) { if (this.fin || this.sim.state !== 'race') return; const a = this.charge; this.charge = clamp(this.charge + v, 0, 3); if (Math.floor(this.charge) > Math.floor(a)) this.sim.emit('cell', { car: this, why }); if (v > .1) this.sim.emit('gain', { car: this, v, why }); }
  gains(dt, u, thr) {
    if (this.sim.state !== 'race' || this.fin) return;
    // clean, committed grip driving earns too
    if (this.hitT > 2 && this.wallT > 2 && u > this.spec.vmax * .5 && !this.wrong) { this.cleanT += dt; this.charge = clamp(this.charge + dt * .034, 0, 3); }
    else if (this.wallT < 2) this.cleanT = 0;
    if (this.draft > .3) this.charge = clamp(this.charge + dt * .085 * this.draft, 0, 3);
  }
  // Heave / pitch / roll from four contacts
  vertical(dt, brace) {
    const c = this.spec, sh = Math.sin(this.h), ch = Math.cos(this.h), hl = c.L / 2, hw = c.W * .43, r = this._r || (this._r = {});
    const rest = .13, k = 118 * (1 + brace * .9), d = 13.5 * (1 + brace * .7) * lerp(.8, 1.15, c.rough), sP = Math.sin(this.pitch), sR = Math.sin(this.roll);
    let fy = 0, tp = 0, tr = 0, n = 0, gy = 0, gn = 0, maxPen = 0, gu = 0, gwv = 0; const wasAir = this.air;
    for (let i = 0; i < 4; i++) {
      const lz = i < 2 ? hl : -hl, lx = i & 1 ? hw : -hw; // lx + = right
      const wx = this.x + sh * lz - ch * lx, wz = this.z + ch * lz + sh * lx;
      const base = this.y - sP * lz - sR * lx; // pitch + = nose down, roll + = right side down
      if (!this.surfaceAt(wx, wz, r) || base < r.y - 1.0) { this.susp[i] += (-.10 - this.susp[i]) * (1 - Math.exp(-12 * dt)); this.wy[i] = -.10; continue; }
      const pen = r.y - base; // + = compressed
      if (pen > -rest) {
        const vBody = this.vy - this.vp * lz * Math.cos(this.pitch) - this.vr * lx, vRoad = (r.vt || 0) + (this.vx * sh + this.vz * ch) * r.g, rel = vRoad - vBody;
        let f = (pen + rest) * k / 4 * (G * 4 / (118 * rest)) * (118 * rest / (G * 4)) + rel * d / 4; f = Math.max(0, f); fy += f; tp -= f * lz; tr -= f * lx;
        n++; gy += r.y; gu += r.g; gwv += r.b; this.surf = r.surf; maxPen = Math.max(maxPen, pen);
      }
      this.wy[i] = clamp(pen, -.10, .14); this.susp[i] = this.wy[i];
    }
    // k is chosen so static compression equals `rest`
    const kStat = G / (rest * k); fy = fy * kStat; tp *= kStat; tr *= kStat;
    const ip = hl * hl * 1.05, ir = hw * hw * 1.5, landV = this.vy;
    this.vy += (fy - G) * dt; 
    // load transfer rolls and dives the shell
    this.vp += (tp / ip + (n ? -this.ax * c.cg * .42 : 0)) * dt; this.vr += (tr / ir + (n ? -this.ay * c.cg * .60 * (1 - brace * .5) : 0)) * dt;
    if (!n) { this.vp += (I2(this.in) * 1.5 - this.vp * 1.2) * dt; this.vr -= (this.vr * 2 + this.roll * 5) * dt; const tgt = clamp(-Math.atan2(this.vy, 26) * .6, -.3, .5); this.vp += (tgt - this.pitch) * 5 * dt; }
    this.y += this.vy * dt; this.pitch = clamp(this.pitch + this.vp * dt, -.7, .8); this.roll = clamp(this.roll + this.vr * dt, -.5, .5);
    if (maxPen > .09) { const ex = maxPen - .09; this.y += ex * .6; const gv = (this.vx * sh + this.vz * ch) * (gu / Math.max(1, n)); if (this.vy < gv) this.vy = lerp(this.vy, gv, .55); }
    this.ground = n; this.gradU = n ? gu / n : 0; this.gradW = n ? gwv / n : 0;
    if (!n) { this.air += dt; this.stats.air = Math.max(this.stats.air, this.air); }
    else {
      if (wasAir > .28) {
        const vG = (this.vx * sh + this.vz * ch) * this.gradU, imp = vG - landV, align = Math.abs(wrapAng(Math.atan2(this.vx, this.vz) - this.h));
        const good = align < .12 && Math.abs(this.roll) < .16 && Math.abs(this.pitch + Math.atan(this.gradU)) < .2;
        this.sim.emit('land', { car: this, imp, air: wasAir, good });
        const settle = (c.rough - .55) * 1.2 + brace; if (imp > 7 && settle < .5) { this.vx *= .985 - .01 * (1 - settle); this.vz *= .985 - .01 * (1 - settle); }
        if (good && wasAir > .45) this.addCharge(.32, 'landing');
      }
      this.air = 0;
    }
    if (n) { // keep the shell on the road's frame without waiting for the springs
      const tp2 = -Math.atan(this.gradU), tr2 = Math.atan(this.gradW); this.pitch += (tp2 - this.pitch) * sat(dt * 5); this.roll += (tr2 - this.roll) * sat(dt * 4);
    }
  }
  // Which road am I on, where along it, and am I inside the barriers?
  track(dt) {
    const sim = this.sim, net = sim.net, m = net.main, cand = net.candidates(this.pid, this.s, this._cand || (this._cand = [])), q = this._tq || (this._tq = {});
    const half = this.spec.W * .5; let best = -1, bp = 1e9, bs = 0, bl = 0, inside = false, bestIn = 1e9;
    for (let i = 0; i < cand.length; i += 2) {
      const pid = cand[i], p = net.paths[pid]; if (i && !sim.pathOpen(pid, cand[i + 1], this)) continue;
      p.project(this.x, this.z, cand[i + 1], q, i ? 14 : 7); if (q.over && Math.abs(q.over) > .8 && i) continue;
      const k = p.idx(q.s), pen = Math.max(q.lat - (p.HR[k] - half), -q.lat - (p.HL[k] - half));
      // stay on the current road while inside it, unless clearly centred on another
      const score = pen + (pid === this.pid ? -.7 : 0);
      if (score < bestIn) { bestIn = score; best = pid; bp = pen; bs = q.s; bl = q.lat; }
      if (pen <= 0) inside = true;
    }
    if (best < 0) { best = this.pid; bs = this.s; bl = this.lat; bp = 0; }
    { const u = below(this, best, bs, bl); if (u) { best = u.pid; bs = u.s; bl = u.lat; bp = u.pen; inside = u.pen <= 0; } }
    if (sim.barrier) sim.barrier(this, best, bs, dt);
    const old = net.progress(this.pid, this.s);
    if (best !== this.pid) { const was = this.pid; this.pid = best; this.s = bs; sim.emit('path', { car: this, from: was, to: best }); }
    this.s = bs; this.lat = bl; const p = net.paths[best];
    if (p.closed === false && (bs >= p.len - .6)) { this.pid = 0; this.s = m.project(this.x, this.z, p.s1, q, 20).s; this.lat = q.lat; }
    else if (best && bs <= .3 && this.u < 0) { this.pid = 0; this.s = m.project(this.x, this.z, p.s0, q, 20).s; this.lat = q.lat; }
    if (!inside && bp > 0 && this.y > (net.paths[this.pid].val(net.paths[this.pid].Y, this.s) - 3)) {
      // wall: slide out along the lateral axis, trade the normal velocity for scrape
      const o = p.pose(bs, 0, this._o || (this._o = {})), sg = Math.sign(bl), nx = -o.tz * sg, nz = o.tx * sg, vn = this.vx * nx + this.vz * nz;
      this.x -= nx * bp; this.z -= nz * bp;
      if (vn > 0) {
        const spd = Math.hypot(this.vx, this.vz), rest = 1.22; this.vx -= nx * vn * rest; this.vz -= nz * vn * rest;
        const loss = Math.min(.5, (vn / Math.max(8, spd)) * .62 + (this.wallT < .1 ? dt * .5 : .006)) * (this.braceT > 0 ? .5 : 1); this.vx *= 1 - loss; this.vz *= 1 - loss;
        // nose is steered back along the barrier
        const along = Math.atan2(o.tx, o.tz), da = wrapAng(along - this.h); if (Math.abs(da) < 1.4) { this.r -= clamp(da * 4.5, -2, 2) * sat(vn / 5) * .8; }
        if (vn > 1.2) { if (this.wallT > .25) { sim.emit('wall', { car: this, v: vn, side: sg, nx, nz }); if (vn > 5) { this.stats.hits++; this.driftQ = 0; } } if (vn > 4) this.hitT = 0; }
        this.wallT = 0; if (this.drift && vn > 3) this.drift = 0; this.scrape = Math.min(1, this.scrape + .4); this.scrapeSide = sg;
      }
    }
    touchObs(this, dt);
    const nw = net.progress(this.pid, this.s); let d = nw - old; const L = m.len; if (d > L / 2) d -= L; if (d < -L / 2) d += L; if (Math.abs(d) > 60) d = 0;
    const before = this.prog; this.prog += d;
    if (this.prog > this.maxProg) { const lapA = Math.floor(this.maxProg / L), lapB = Math.floor(this.prog / L); this.maxProg = this.prog; if (lapB > lapA) sim.onLap(this, lapB); const sec = Math.floor(this.maxProg / L * 6); if (sec > this.sector) { this.sector = sec; if (this.cleanT > 7) { this.addCharge(.2, 'clean'); } sim.emit('sector', { car: this, sec }); } }
    this.lap = clamp(Math.floor(this.prog / L), 0, 99);
    // facing the wrong way for a while?
    const o2 = net.paths[this.pid].pose(this.s, 0, this._o2 || (this._o2 = {})), dot = o2.tx * Math.sin(this.h) + o2.tz * Math.cos(this.h);
    this.wrong = dot < -.35 && this.speedF() > 3 ? this.wrong + dt : 0;
    // recoveries
    const yR = net.paths[this.pid].val(net.paths[this.pid].Y, this.s);
    if (this.ground >= 3 && this.y > yR - .6 && !net.paths[this.pid].gap[net.paths[this.pid].idx(this.s)] && !sim.inHole(this.pid, this.s, 14)) { this.lastLegal.pid = this.pid; this.lastLegal.s = this.s; }
    if (this.y < yR - 5.5 || this.y < (net.spec.water ?? -999) - 1.2) { if (!this.sunk) { this.sunk = 1; this.sinkT = 0; sim.emit('splash', { car: this }); } this.sinkT += dt; if (this.sinkT > .45) this.recover('fall'); }
    if (sim.state === 'race' && !this.fin && Math.abs(this.u2 = Math.hypot(this.vx, this.vz)) < 2.2 && (this.in.throttle > .3 || this.opt.ai)) { this.stuckT += dt; if (this.stuckT > (this.opt.ai ? 2.2 : 4.5)) this.recover('stuck'); } else this.stuckT = Math.max(0, this.stuckT - dt * 2);
  }
  speedF() { return Math.hypot(this.vx, this.vz); }
  recover(why) {
    const net = this.sim.net; let { pid, s } = this.lastLegal; this.sunk = 0;
    if (why === 'fall') { // fell off a jump: put the car on the far side, slower. Never strands anyone.
      const p = net.paths[pid]; let k = p.idx(s), n = 0; const near = i => p.gap[i]; while (n++ < 60 && !near(k)) k = p.ix(k + 1); if (near(k)) { while (near(k)) k = p.ix(k + 1); s = p.ix(k + 5) * p.ds; }
      if (pid === 0 && net.bridge && net.within(s, net.bridge.h1 - 30, net.bridge.h2)) s = net.bridge.h2 + 4;
    }
    const q = net.paths[pid]; let lat = clamp(this.lat, -q.HL[q.idx(s)] * .5, q.HR[q.idx(s)] * .5); if (pid) lat *= .3;
    const px = this.prog; this.place(pid, s, lat, why === 'fall' ? 17 : 11); this.ghostT = 2; this.stuckT = 0; this.stats.resets = (this.stats.resets || 0) + 1; this.valid = this.valid && why !== 'fall';
    const L = net.main.len, pr = net.progress(pid, s); let d = pr - mod(px, L); if (d > L / 2) d -= L; if (d < -L / 2) d += L; this.prog = px + d; if (this.prog > this.maxProg) { const la = Math.floor(this.maxProg / L); this.maxProg = this.prog; if (Math.floor(this.prog / L) > la) this.sim.onLap(this, la + 1); }
    this.sim.emit('recover', { car: this, why });
  }
}
const I2 = I => (I.throttle - I.brake) * .35;
