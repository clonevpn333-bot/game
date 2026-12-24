import { clamp, smooth, mod } from '../../../core/math.js';
// REDLINE QUARRY. Along the rim, through the arch, down the pit wall in switchbacks, flat out across the floor and back up the haul road.
export default {
  id: 'quarry', name: 'Redline Quarry', short: 'QUARRY', laps: 2, sky: 'dust', wet: 0, grip: 1,
  blurb: 'Red rock, long drops, loose sand.',
  main: [
    [-360, 300, 64, 9], [-250, 330, 64, 9], [-130, 336, 64, 9], [-20, 318, 63, 9], [90, 292, 62, 9], [200, 290, 60, 9], [300, 262, 58, 9], [352, 190, 56, 8.5], [344, 104, 53, 8.5],
    [282, 56, 49.5, 9], [190, 46, 45.5, 8.5], [100, 58, 41, 8.5], [30, 44, 37, 9.5], [24, -18, 33.5, 9.5], [84, -44, 30, 8.5], [150, -50, 26, 9.5], [196, -86, 21.5, 10], [180, -140, 17, 10],
    [110, -166, 12.5, 9.5], [10, -172, 9, 9], [-110, -200, 7, 9.5], [-220, -212, 8, 9.5], [-320, -180, 13, 9], [-394, -104, 21, 9], [-420, -10, 31, 9], [-396, 70, 40, 9], [-430, 150, 49, 9], [-440, 236, 58, 9]
  ],
  start: [-180, 334], bpm: 132,
  caves: [{ theme: 'ember', from: [-342, -164], to: [-419, 4], h: 12, side: 6.5, sky: [[.30, 11, .42, .11], [.72, 12, .56, .12]] }, { theme: 'ember', pid: 3, whole: 1, h: 8, side: 5, rough: .6 }],
  drops: [{ id: 'pit', label: 'THE PIT', at: [-10, -174], len: 40, l0: -9.4, l1: 3.2, depth: 13, w: 7, lap: 1, side: 1, to: [-414, -38], lead: 26, pts: [[-150, -240, -5.5], [-230, -268, -2.5], [-312, -262, 3], [-384, -222, 10], [-426, -166, 16.5], [-436, -118, 20.5]] }],
  waves: [{ from: [-90, 332], to: [180, 289], amp: .55, len: 42 }, { from: [-350, -160], to: [-421, -20], amp: .42, len: 34 }],
  obstacles(net) {
    const o = [], m = net.main, S = (x, z) => m.nearest(x, z).s, row = (type, s, lats, x = {}) => lats.forEach(lat => o.push({ type, s, lat, ...x }));
    // rocks loose on the switchbacks, rolling with you down the pit wall
    for (let k = 0; k < 3; k++) o.push({ type: 'boulder', s: S(262, 50), lat: [-2.8, 2.6, .4][k], roll: 1, run: 205, beats: 20, ph: k / 3 + .05, weave: 2.4 });
    // wrecking balls over the pit floor, on the beat
    o.push({ type: 'hammer', s: S(150, -156), lat: 0, amp: 5.6, beats: 8, ph: 0 }, { type: 'hammer', s: S(84, -170), lat: 0, amp: 5.6, beats: 8, ph: .5 });
    row('barrel', S(322, 240), [-6.8, -5.4]); row('crate', S(20, 312), [6.9, 5.4]); row('barrel', S(-140, -206), [6.6, 5.2]); row('crate', S(-250, -208), [-6.8, -5.3]); row('cone', S(-300, -190), [-5.5, -4.4, -3.3]);
    for (let k = 0; k < 9; k++) o.push({ type: 'crystal', pid: 3, s: 100 + k * 34, lat: [-3, 0, 3, 4, 1, -3, -4, 0, 3][k], col: k & 1 ? '#ffd08a' : '#ff8a3a' });
    row('crystal', S(-392, -108), [-4.6, -3], { col: '#ffd08a' }); return o;
  },
  branches: [
    { id: 'haul', label: 'HAUL RAMP', kind: 'switch', from: [170, 48], to: [-196, -212], side: -1, w: 5.6, lead: 18, pts: [[74, 82, 40.5, 5.6], [8, 92, 38, 5.8], [-56, 74, 33, 6], [-88, 18, 25, 6], [-76, -42, 17, 6], [-54, -100, 11.5, 6], [-86, -156, 8.4, 5.8]] },
    { id: 'wash', label: 'DRY WASH', kind: 'alt', from: [-180, -210], to: [-438, 190], side: 1, w: 6.4, lead: 18, pts: [[-262, -174, 9.5, 6.4], [-306, -118, 14, 6.6], [-318, -50, 21.5, 6.6], [-338, 20, 30.5, 6.6], [-366, 84, 39.5, 6.6], [-402, 138, 46.5, 6.4]] }
  ],
  shape(net) {
    const m = net.main; for (const b of net.branches) for (let i = 0; i < b.n; i++) { const s = i * b.ds; if (s > b.leadA + 10 && s < b.leadB - 10) b.surf[i] = 1; }
    // the ramp's turning span: one long steel deck near the top
    const h = net.branches[0]; net.span = [h.leadA + 26, h.leadA + 78]; for (let i = 0; i < h.n; i++) { const s = i * h.ds; if (s > net.span[0] && s < net.span[1]) { h.surf[i] = 3; h.B[i] *= .3; } } h.frames();
    // where loose sand settles on lap two: always the outside, never the inside
    net.sand = [[352, 175], [30, 20], [196, -100], [-330, -170], [-440, 236]].map(([x, z], i) => { const s = m.nearest(x, z).s, k = m.K[m.idx(s)]; return { s, len: [70, 34, 44, 70, 56][i], side: k > 0 ? -1 : 1 }; });
  },
  init(sim) { sim.mech = { storm: 0, sand: 0, span: 0 }; },
  dyn(sim, pid, s, lat, r) {
    const n = sim.net; if (pid === 1 && s > n.span[0] && s < n.span[1] && sim.mech.span < .55) return false;
    if (!pid && sim.mech.sand > .15) for (const q of n.sand) { const d = Math.abs(mod(s - q.s + 1200, n.main.len) - 1200); if (d < q.len && lat * q.side > lerpEdge(d / q.len, sim.mech.sand)) { r.surf = 2; break; } }
    return true;
  },
  update(sim, dt) {
    const m = sim.mech, L = sim.net.main.len, p = Math.max(0, sim.leadProgress) / L, open = sim.isOpen(1) || sim.cars.some(c => c.pid === 1); m.span += clamp((open ? 1 : 0) - m.span, -dt / 3, dt / 1.1);
    // The front crosses the desert all through lap one and reaches the rim with the leader
    const w = clamp((p - .25) / .85, 0, 1); m.storm = Math.max(m.storm, w); if (p > .92 && !m.horn) { m.horn = 1; sim.emit('horn', { x: -300, z: 300 }); } m.sand += clamp((m.storm > .9 ? 1 : 0) - m.sand, 0, dt / 9);
  },
  board(sim) { const m = sim.mech; return m.sand > .3 ? ['SAND OUTSIDE', 'STAY TIGHT', 1] : m.storm > .6 ? ['STORM CLOSE', 'SAND ON LAP 2', 1] : ['CLEAR ROAD', 'RAMP AHEAD', 0]; }
};
const lerpEdge = (t, k) => 9 - k * 5.6 * smooth(1, .45, t) + (1 - k) * 2;
export { lerpEdge };
