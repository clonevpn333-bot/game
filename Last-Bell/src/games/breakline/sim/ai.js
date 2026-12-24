// Rivals drive with the same inputs, tyres and Charge as the player. They only see the road, the cars and the boards.
import { dodge } from './gimmicks.js'; import { clamp, lerp, mod, sat, wrapAng } from '../../../core/math.js';
export const DRIVERS = [
  { id: 'ines', name: 'INES', car: 'kestrel', tag: 'patient drafter', skill: .965, draft: 1, risk: .35, block: .1, fork: { alt: .5, sw: .3 }, num: 31, paint: null, mods: { livery: 'stock', roof: 'bar', rim: 'rally', tint: 'dark' } },
  { id: 'rook', name: 'ROOK', car: 'marshal', tag: 'shortcut hunter', skill: .945, draft: .3, risk: 1, block: .2, fork: { alt: .3, sw: 1 }, num: 66, paint: null, mods: { hood: 'blower', livery: 'twin', livCol: '#f4efe2', skirts: 'pipes', rim: 'deepdish', rake: .6 } },
  { id: 'odile', name: 'ODILE', car: 'vela', tag: 'never lets go', skill: .985, draft: .3, risk: .3, block: 1, fork: { alt: .25, sw: .25 }, num: 4, paint: null, mods: { wing: 'swan', rear: 'race', paint: '#e9e4da', livery: 'waves', livCol: '#2f62b8', rim: 'turbofan' } },
  { id: 'taz', name: 'TAZ', car: 'pip', tag: 'market kid', skill: .955, draft: .5, risk: .7, block: .2, fork: { alt: .95, sw: .35 }, num: 88, paint: null, mods: { livery: 'splat', livCol: '#e8391f', wing: 'street', rim: 'touge6', front: 'tow', smoke: '#ffd21a' } },
  { id: 'bram', name: 'BRAM', car: 'alder', tag: 'steady hands', skill: .935, draft: .6, risk: .2, block: .3, fork: { alt: .4, sw: .15 }, num: 19, paint: '#d9250f', mods: { livery: 'offset', livCol: '#f4efe2', wing: 'lip', front: 'lip', rim: 'classic5' } },
  { id: 'juno', name: 'JUNO', car: 'comet', tag: 'flat out', skill: .975, draft: .2, risk: .6, block: .4, fork: { alt: .15, sw: .4 }, num: 1, paint: '#123a8c', mods: { livery: 'hex', livCol: '#ffd21a', roof: 'fin', rim: 'swirl', under: '#2f8fff' } },
  { id: 'fitz', name: 'FITZ', car: 'pip', tag: 'bumper cars', skill: .915, draft: .5, risk: .9, block: .5, fork: { alt: .6, sw: .5 }, num: 12, paint: '#f07818', mods: { livery: 'camo', livCol: '#15161a', roof: 'duck', front: 'bull', rim: 'rally', ride: .8 } }
];

export class AI {
  constructor(car, driver, rng, level = 1) {
    this.c = car; this.d = driver; this.rng = rng; this.level = level; this.plan = 0; this.planAt = -1; this.off = 0; this.want = 0; this.err = 0; this.errT = 0; this.vProf = new Map(); this.react = rng.range(.02, .32); this.boostWait = rng.range(2, 6); this.look = {};
    this.lineBias = rng.range(-.7, .7);
  }
  profile(pid) {
    let v = this.vProf.get(pid);
    if (!v) { const c = this.c.spec, p = this.c.sim.net.paths[pid], gr = c.grip * (this.c.sim.net.spec.grip ?? 1) * (pid && p.def.surf ? .93 : 1); v = p.speedProfile(gr * .80, c.brake * .62, 90); this.vProf.set(pid, v); }
    return v;
  }
  // Point on the intended route `d` metres ahead
  ahead(d, out) {
    const c = this.c, net = c.sim.net, m = net.main; let pid = c.pid, s = c.s + d;
    if (pid) { const p = net.paths[pid]; if (s > p.len - 1) { s = p.s1 + (s - p.len); pid = 0; } }
    else if (this.plan) { const b = net.paths[this.plan], e = mod(s - b.s0, m.len); if (e < b.len * .8 && mod(c.s - b.s0, m.len) > m.len - 140 || e < b.leadA + 40 && mod(c.s - b.s0, m.len) < b.leadA + 8) { pid = this.plan; s = e; } }
    const p = net.paths[pid]; if (p.closed) s = mod(s, p.len); out.pid = pid; out.s = s; out.o = p.val(p.O, s); return out;
  }
  choose() { // decide at each fork, once, from what a driver could see on approach
    const c = this.c, sim = c.sim, net = sim.net, m = net.main; if (c.pid) return;
    let next = null, nd = 1e9; for (const b of net.branches) { const d = mod(b.s0 - c.s, m.len); if (d < nd) { nd = d; next = b; } }
    if (!next || nd > 150) { if (nd > 150 && this.plan) { const b = net.paths[this.plan]; if (mod(c.s - b.s0, m.len) > b.leadA + 12 && mod(c.s - b.s0, m.len) < m.len - 160) this.plan = 0; } return; }
    const key = c.lap * 1000 + next.id; if (this.planAt === key) {
      const near = mod(net.paths[this.plan || next.id].s0 - c.s, m.len) < 150;
      if (near) { const cl = net.spec.mainClosed?.(sim); if (cl && !this.plan) this.plan = net.branches.find(b => b.def.id === cl.branch).id; if (this.plan && net.paths[this.plan].def.kind === 'switch' && !sim.pathOpen(this.plan, 0, c)) { const open = this.trySw(net.paths[this.plan]); if (!open && nd < 40) this.plan = cl ? net.branches.find(b => b.def.id === cl.branch).id : 0; } }
      return;
    }
    this.planAt = key; this.plan = 0; const near = net.branches.filter(b => mod(b.s0 - next.s0, m.len) < 90 || mod(next.s0 - b.s0, m.len) < 90);
    const cl = net.spec.mainClosed?.(sim), sw = near.find(b => b.def.kind === 'switch'), alt = near.find(b => b.def.kind === 'alt');
    if (sw && (sim.pathOpen(sw.id, 0, c) && this.rng.chance(.55 + .4 * this.d.fork.sw) || c.charge >= 2 && this.rng.chance(this.d.fork.sw * .8))) this.plan = sw.id;
    else if (alt && this.rng.chance(this.d.fork.alt)) this.plan = alt.id;
    if (cl && !this.plan && alt) this.plan = alt.id;
  }
  trySw(b) { const c = this.c, z = c.sim.switchZone(c); if (z && z.branch === b && c.charge >= 2) { c.in.sw = 1; this.swRel = 2; return true; } return c.sim.pathOpen(b.id, 0, c) || c.charge >= 2 && !!z || mod(b.s0 - c.s, c.sim.net.main.len) > 60; }
  step(dt) {
    const c = this.c, I = c.in, sim = c.sim, net = sim.net; I.boost = I.brace = I.recover = I.hand = 0; if (this.swRel > 0) this.swRel--; else I.sw = 0;
    if (sim.state === 'grid') { I.throttle = .5 + .4 * Math.sin(sim.time * 5 + this.lineBias * 9); I.brake = 1; I.steer = 0; return; }
    if (sim.raceTime < this.react) { I.throttle = 0; I.brake = 0; return; }
    this.choose();
    const u = Math.max(0, c.u), Ld = 5 + u * .40, A = this.ahead(Ld, this.look), p = net.paths[A.pid];
    // human error: slow wander plus the odd late corner
    this.errT -= dt; if (this.errT < 0) { this.errT = this.rng.range(1.5, 4); this.err = this.rng.range(-1, 1) * (1.02 - this.d.skill) * 9; this.late = this.rng.chance((1 - this.d.skill) * 2.2) ? 1.055 : 1; }
    // traffic
    let shift = 0, brake = 0, blockGap = 1e9; const k0 = p.idx(A.s), hl = p.HL[k0] - 1.5, hr = p.HR[k0] - 1.5; let baseO = clamp(A.o + this.err * .35 + this.lineBias, -hl, hr);
    const myP = c.prog, L = net.main.len; let slip = null;
    for (const o of sim.cars) {
      if (o === c || o.ghostT > 0 || o.pid !== c.pid) continue; const gap = o.prog - myP; if (gap < -9 || gap > 45) continue;
      const closing = c.u - o.u, dl = o.lat - c.lat, wid = (o.spec.W + c.spec.W) / 2 + .5;
      if (gap > 1) {
        const tt = gap / Math.max(1, closing); if (Math.abs(o.lat - baseO) < wid + .3 && (tt < 2.2 || gap < 10)) { const room = o.lat > 0 ? -1 : 1; const side = Math.abs(dl) > .8 ? -Math.sign(dl) : room; const t = o.lat + side * (wid + .55); if (t > -hl && t < hr) shift = t - baseO; else shift = o.lat - side * (wid + .55) - baseO; }
        if (Math.abs(dl) < wid * .9 && gap - 4.6 < closing * .42 + .4) brake = Math.max(brake, sat(closing / 7));
        if (gap < 20 && Math.abs(dl) < 3 && gap < blockGap) { blockGap = gap; slip = o; }
      } else if (Math.abs(gap) < 5 && Math.abs(dl) < wid + .5) { shift += -Math.sign(dl || 1) * .9; }
      else if (gap > -9 && gap < -4 && this.d.block > .6 && o.u > c.u && Math.abs(o.lat - c.lat) < 5) { shift += clamp((o.lat - baseO) * .35, -1, 1); }
    }
    if (slip && this.d.draft > .6 && blockGap > 6 && Math.abs(p.K[k0]) < .004 && slip.u - c.u > -2) shift = slip.lat - baseO; // sit in the hole in the air
    shift = dodge(this, baseO, shift, hl, hr);
    this.off += clamp(shift - this.off, -5.5 * dt, 5.5 * dt);
    const T = p.pose(A.s, clamp(baseO + this.off, -hl, hr), this._t || (this._t = {})), dx = T.x - c.x, dz = T.z - c.z, dist = Math.hypot(dx, dz) || 1;
    const beta = c.u > 8 ? c.slip : 0, al = wrapAng(c.h - Math.atan2(dx, dz)); // + = target to the right
    const kap = 2 * Math.sin(al) / dist, uu = Math.max(40, c.u * c.u), gm = c.spec.grip, dMax = Math.min(.62, Math.atan(c.spec.L * gm * 1.12 / uu) + .05) * c.spec.steer;
    let st = (Math.atan(c.spec.L * kap) * (1 + u * u * .00028) + (kap * u - c.r) * .035) / dMax; if (c.drift) st = clamp(kap * 22, -1, 1);
    I.steer = clamp(st, -1, 1);
    // speed
    const pace = this.d.skill * this.level * (this.late || 1) * (sim.pace ? sim.pace(c) : 1); let vt = 90;
    const prof = this.profile(c.pid), P0 = net.paths[c.pid];
    for (let d = 0; d < 26; d += 6) { const q = this.ahead(d + u * .05, this._q || (this._q = {})), pr = this.profile(q.pid), pp = net.paths[q.pid]; vt = Math.min(vt, Math.sqrt(pr[pp.idx(q.s)] ** 2 + 2 * d * c.spec.brake * .5)); }
    const wet = sim.wetAt ? sim.wetAt(c) : 0; vt *= pace * Math.sqrt(1 - wet * .16); const sp = net.spec.aiSpeed?.(sim, c, vt); if (sp != null) vt = sp;
    const dv = vt - c.u; I.throttle = dv > 1 ? 1 : dv > -1 ? .55 + dv * .4 : 0; I.brake = dv < -1.5 ? sat(-dv / 6) : 0;
    if (brake) { I.throttle *= 1 - brake; I.brake = Math.max(I.brake, brake * .7); }
    if (Math.abs(c.slip) > .28 && !c.drift) { I.throttle *= .4; I.steer = clamp(c.slip * 2.2 + st * .4, -1, 1); }
    if (c.wrong > .4) { I.steer = al > 0 ? 1 : -1; I.throttle = .6; I.brake = 0; }
    if (c.fin) { I.throttle = Math.min(I.throttle, c.u < 24 ? .5 : 0); }
    // Wedged: back out once, for a set time, then drive on. No headway for five seconds means a tow
    const now = c.sim.time; if (c.sim.state === 'race' && !c.fin) { if (this.mark == null || c.prog - this.mark > 9 || c.prog < this.mark - 60) { this.mark = c.prog; this.markT = now; } else if (now - this.markT > 5) { this.mark = null; this.backT = 0; c.recover('stuck'); return; } } else this.mark = null;
    if (c.stuckT > .9 && now > (this.backN || 0)) { this.backT = now + 1.0; this.backN = now + 3; } if (now < (this.backT || 0)) { I.throttle = 0; I.brake = 1; I.steer = -I.steer; }
    // spend Charge like someone who wants to win
    this.boostWait -= dt; if (c.charge >= 1 && this.boostWait < 0 && c.u > 14 && !c.fin) {
      const straight = this.clear(u * 1.7 + 20), save = this.d.fork.sw > .8 && c.charge < 2.6 && c.lap < 1; const lastBit = c.prog > L * (sim.laps - .25);
      if (straight && I.throttle > .9 && !brake && (!save || lastBit) && (c.charge > 1.8 || lastBit || slip && blockGap < 16 || this.rng.chance(dt * .8))) { I.boost = 1; this.boostWait = this.rng.range(2, 5); }
    }
    const jump = net.spec.aiJump?.(sim, c); if (jump === 'boost' && c.charge >= 1 && c.boostT <= 0) I.boost = 1; if (jump === 'brace' && c.charge >= 1 && c.braceT <= 0 && this.d.risk < .5) I.brace = 1;
  }
  clear(d) { const q = this._c || (this._c = {}); for (let k = 0; k < d; k += 12) { this.ahead(k, q); const p = this.c.sim.net.paths[q.pid]; if (Math.abs(p.LK[p.idx(q.s)]) > .0075) return false; } return true; }
}
