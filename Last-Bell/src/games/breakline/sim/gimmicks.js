// Everything on the road that moves: beat swells, floors that give way onto the road below, breakables, swinging and rolling obstacles.
import { clamp, lerp, mod, sat, smooth } from '../../../core/math.js';
const T2 = Math.PI * 2;
// layout.obstacles(net) -> [{type, pid, at:[x,z] | s, lat, ...}]. kinds: soft (breaks), hard (does not)
export const KIND = {
  crate: { r: .85, soft: 1, h: 1.5, slow: .985 }, barrel: { r: .75, soft: 1, h: 1.6, slow: .975, roll: 1 }, crystal: { r: .9, soft: 1, h: 2.2, slow: .99, gain: .16 }, cone: { r: .4, soft: 1, h: 1, slow: .997 }, melon: { r: 1.1, soft: 1, h: 1.4, slow: .98 },
  box: { r: 2.0, h: 3, swing: 1 }, boulder: { r: 1.9, h: 3.8, roll: 1 }, pillar: { r: 1.05, h: 5 }, hammer: { r: 1.7, h: 3.4, swing: 1 }
};
// Drops bring their own hole
export const holesOf = (L, net) => (net.drops || []).map(p => ({ at: p.def.at, len: p.def.len, l0: p.def.l0, l1: p.def.l1, to: p.id, lap: p.def.lap, lead: p.def.lead0 }));
export function setup(sim) {
  const net = sim.net, L = sim.layout; sim.obs = (L.obstacles?.(net) || []).map((o, id) => { const p = net.paths[o.pid || 0], s = o.s ?? p.nearest(...o.at).s + (o.ds || 0); return { ...KIND[o.type], ...o, id, pid: o.pid || 0, s: p.wrap(s), s0: p.wrap(s), lat0: o.lat || 0, lat: o.lat || 0, out: 0, ph: o.ph || 0, x: 0, y: 0, z: 0, h: 0, up: 0 }; });
  sim.holes = holesOf(L, net).map((h, i) => { const p = net.paths[h.pid || 0], s = h.s ?? p.nearest(...h.at).s + (h.ds || 0); return { ...h, i, pid: h.pid || 0, s0: s, s1: s + h.len, t: 0 }; }); if (sim.mode === 'trial') { sim.obs = sim.obs.filter(o => !o.soft); sim.holes = []; } for (const o of sim.obs) move(sim, o);
}
const q = {};
function move(sim, o) {
  const p = sim.net.paths[o.pid], b = sim.beat; if (o.swing) { const a = Math.sin(T2 * (b / (o.beats || 4) + o.ph)); o.lat = o.lat0 + a * o.amp; o.sw = a; } if (o.roll && o.run) { const k = mod(b / (o.beats || 16) + o.ph, 1); o.k = k; o.s = p.wrap(o.s0 + o.run * k); o.lat = o.lat0 + (o.weave || 0) * Math.sin(k * 19 + o.id); o.hid = k > .985 || k < .015; } if (o.rise) { const f = mod(b / (o.beats || 4) + o.ph, 1); o.up = smooth(0, .08, f) * smooth(.62, .5, f); }
  const e = p.pose(o.s, o.lat, q); o.x = e.x; o.y = e.y; o.z = e.z; o.h = e.h;
}
export function stepGim(sim, dt) {
  for (const o of sim.obs) { if (o.out > 0) { o.out -= dt; if (o.out <= 0) o.out = 0; } if (o.swing || o.run || o.rise) move(sim, o); }
  // A weak floor goes when the first car of the marked lap is almost on it, always with the crack visible beforehand
  for (const h of sim.holes) { if (h.t > 0) { h.t += dt; continue; } const L = sim.net.main.len; if (sim.leadProgress > L * (h.lap ?? 1) + mod(h.s0 - sim.startS, L) - (h.lead ?? 90)) { h.t = 1e-4; sim.emit('collapse', { hole: h }); } }
}
// Surface change under a point. false = nothing there
export function gim(sim, pid, r) {
  const net = sim.net; for (const w of net.waves) if (w.p.id === pid || !pid && w.p === net.main) { const p = w.p, L = mod(w.b - w.a, p.len), d = mod(r.s - w.a, p.len); if (d < L) { const e = smooth(0, 30, d) * smooth(L, L - 30, d) * w.amp, a = T2 * (d / w.len - sim.beat); r.y += e * Math.sin(a); r.g += e * Math.cos(a) * T2 / w.len; r.vt = -e * Math.cos(a) * T2 * sim.bps; } }
  for (const h of sim.holes || []) if (h.t > .22 && h.pid === pid && r.s > h.s0 && r.s < h.s1 && r.lat > h.l0 && r.lat < h.l1) return false; return true;
}
// Fallen through: hand the car to the road underneath
export function below(c, pid, s) {
  const sim = c.sim; for (const h of sim.holes) { if (!(h.t > 0) || h.pid !== pid || h.to == null || s < h.s0 - 12 || s > h.s1 + 14) continue; const p = sim.net.paths[h.pid]; if (c.y > p.val(p.Y, s) - .9) continue; const b = sim.net.paths[h.to], n = b.nearest(c.x, c.z), o = b.project(c.x, c.z, n.s, {}, 6), k = b.idx(o.s), half = c.spec.W / 2; if (c.pid !== h.to) sim.emit('drop', { car: c }); return { pid: h.to, s: o.s, lat: o.lat, pen: Math.max(o.lat - (b.HR[k] - half), -o.lat - (b.HL[k] - half)) }; } return null;
}
export function touchObs(c, dt) {
  const sim = c.sim; if (c.ghostT > 0) return; for (const o of sim.obs) {
    if (o.out > 0 || o.hid || o.rise && o.up < .35) continue; const dx = o.x - c.x, dz = o.z - c.z; if (dx * dx + dz * dz > 22 || Math.abs(o.y - c.y) > o.h * .9 && c.y > o.y || c.y < o.y - 2) continue;
    const sh = Math.sin(c.h), ch = Math.cos(c.h), hw = c.spec.W / 2, hl = c.spec.len / 2, f = clamp(dx * sh + dz * ch, -hl, hl), l = clamp(-dx * ch + dz * sh, -hw, hw), px = c.x + sh * f - ch * l, pz = c.z + ch * f + sh * l; let ex = o.x - px, ez = o.z - pz; const d = Math.hypot(ex, ez); if (d > o.r) continue;
    if (o.soft) { o.out = 13; const brace = c.braceT > 0 ? .3 : 1, k = 1 - (1 - o.slow) * brace * (c.boostT > 0 ? .4 : 1); c.vx *= k; c.vz *= k; if (o.gain) c.addCharge(o.gain, 'crystal'); sim.emit('break', { car: c, o, x: o.x, y: o.y, z: o.z, v: Math.hypot(c.vx, c.vz) }); continue; }
    if (d < .01) { ex = sh; ez = ch; } else { ex /= d; ez /= d; } const pen = o.r - d; c.x -= ex * pen; c.z -= ez * pen; const vn = c.vx * ex + c.vz * ez; if (vn > 0) { const k = c.braceT > 0 ? 1.1 : 1.35; c.vx -= ex * vn * k; c.vz -= ez * vn * k; const side = ex * -ch + ez * sh; c.r += clamp(side * vn * .12, -1.6, 1.6); if (vn > 1.2 && (!c._ob || sim.time - c._ob > .25)) { c._ob = sim.time; if (vn > 4) c.hitT = 0; sim.emit('wall', { car: c, v: Math.min(vn, 20), side: 0, nx: ex, nz: ez, o }); } }
  }
}
// Rivals read the same road: they see where a swinging or rolling thing will be when they arrive
export function dodge(ai, base, shift, hl, hr) {
  const c = ai.c, sim = c.sim, u = Math.max(8, c.u), p = sim.net.paths[c.pid], want = clamp(base + ai.off, -hl, hr), hw = c.spec.W / 2 + .55; let best = null, bt = 9;
  const see = (lat, r, t) => { if (t < bt && Math.abs(want - lat) < r + hw + .25) { bt = t; best = [lat, r]; } };
  for (const o of sim.obs) { if (o.pid !== c.pid || o.out > 0 || o.soft && ai.d.risk > .55) continue; let d = o.s - c.s; if (p.closed) d = mod(d + p.len / 2, p.len) - p.len / 2; if (d < -2 || d > 75) continue; const t = Math.max(0, d / Math.max(6, u - (o.run ? o.run * sim.bps / (o.beats || 16) : 0))); if (t > 2) continue; if (o.rise) { const F = mod((sim.beat + t * sim.bps) / (o.beats || 4) + o.ph, 1); if (F > .68 && F < .9) continue; } let lat = o.lat; if (o.swing) lat = o.lat0 + Math.sin(T2 * ((sim.beat + t * sim.bps) / (o.beats || 4) + o.ph)) * o.amp; see(lat, o.r, t); }
  for (const h of sim.holes) { if (!(h.t > 0) || h.pid !== c.pid) continue; const d = h.s0 - c.s; if (d < -h.len || d > 70) continue; if (ai.d.risk > .9) continue; see((h.l0 + h.l1) / 2, (h.l1 - h.l0) / 2, Math.max(0, d / u)); }
  if (!best) return shift; const [lat, r] = best, a = lat - r - hw - .3, b = lat + r + hw + .3, ra = a > -hl - .2, rb = b < hr + .2; const t = ra && (!rb || Math.abs(want - a) < Math.abs(want - b)) ? a : rb ? b : lat > 0 ? -hl : hr; return t - base;
}
export { lerp, sat };
