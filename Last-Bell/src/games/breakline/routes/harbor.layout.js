import { mod, clamp, smooth, lerp } from '../../../core/math.js';
// SALTGLASS HARBOR. Anticlockwise around the town hill: sea on the right, town on the left.
export default {
  id: 'harbor', name: 'Saltglass Harbor', short: 'HARBOR', laps: 2, water: 0, sky: 'day', wet: 0, grip: 1,
  blurb: 'Coast bends, market streets, one drawbridge.',
  main: [
    [-300, 318, 7, 8], [-190, 330, 7, 8.5], [-60, 326, 7, 8.5], [70, 300, 7.5, 8], [178, 242, 9, 8], [236, 160, 12, 8],
    [282, 96, 15, 8], [360, 76, 17, 8], [432, 72, 17.5, 8.5], [476, 40, 17.5, 9], [470, -8, 17, 9], [424, -28, 16, 8.5], [364, -40, 13, 9], [318, -74, 10, 9], [300, -132, 9, 8.5],
    [300, -200, 9, 8], [300, -290, 9, 8], [296, -366, 9, 8.5], [256, -436, 11, 9], [172, -484, 16, 8.5], [62, -498, 23, 8], [-40, -474, 29, 7.5], [-140, -462, 33, 7.5], [-236, -484, 36, 7.5],
    [-330, -466, 38, 8], [-392, -392, 38, 8], [-398, -300, 36, 8], [-352, -226, 32, 8], [-352, -150, 27, 8], [-412, -84, 22, 8], [-446, -10, 17, 8], [-420, 62, 13, 8], [-428, 140, 10, 8], [-444, 214, 8, 8], [-398, 288, 7, 8]
  ],
  start: [-190, 330],
  branches: [
    { id: 'market', label: 'FISH MARKET', kind: 'alt', from: [400, -30], to: [70, -500], side: -1, w: 6, pts: [[292, -58, 9, 6], [238, -102, 6.5, 6], [212, -164, 5, 6], [210, -226, 5, 6], [194, -286, 5, 6], [198, -346, 6, 6], [176, -412, 10, 6], [132, -462, 16, 6]], lead: 18, sideTo: -1 },
    { id: 'barges', label: 'BARGE RUN', kind: 'switch', from: [420, -28], to: [240, -448], side: 1, w: 5, pts: [[366, -72, 11, 5], [350, -130, 7, 5], [345, -190, 4, 5], [340, -250, 3.4, 5], [330, -310, 5, 5], [308, -366, 9, 5]], lead: 12 }
  ],
  shape(net) {
    const m = net.main, h1 = m.nearest(300, -200).s, h2 = m.nearest(300, -280).s;
    net.bridge = { h1, h2, mid: (h1 + h2) / 2, leaf: (h2 - h1) / 2 };
    const a = m.idx(h1 - 30), b = m.idx(h2 + 30); for (let i = a; i <= b; i++) { m.Y[i] = 9; m.B[i] = 0; } m.smoothArr(m.Y, 3); m.frames();
    // Barge run: ramp down to floating decks with two honest gaps
    const g = net.branches[1]; net.bargeGaps = [];
    for (const f of [.40, .62]) { const c = f * g.len; net.bargeGaps.push([c - 3.2, c + 3.2]); }
    for (let i = 0; i < g.n; i++) { const s = i * g.ds; for (const [p, q] of net.bargeGaps) { if (s > p && s < q) g.gap[i] = 1; if (s > p - 16 && s <= p) g.Y[i] += smooth(p - 16, p, s) * 1.5; } g.surf[i] = s > g.leadA + 8 && s < g.leadB - 8 ? 3 : 0; }
    g.frames();
  },
  init(sim) { sim.mech = { bridge: .085, warn: 0, ferry: -1, ramp: 0, closed: false }; },
  // Surface override. Returns false when there is nothing underneath.
  dyn(sim, pid, s, lat, r) {
    const B = sim.net.bridge;
    if (pid !== 0 || s < B.h1 || s > B.h2) return true;
    const th = sim.mech.bridge, d = s < B.mid ? s - B.h1 : B.h2 - s, tip = B.leaf * Math.cos(th) - .4;
    if (d > tip) return false;
    r.y += d * Math.tan(th); r.g = s < B.mid ? Math.tan(th) : -Math.tan(th); return true;
  },
  update(sim, dt) {
    const m = sim.mech, lead = sim.leadProgress, L = sim.net.main.len;
    // Lap 2: ferry leaves its berth as the leader starts the lap. The deck has to be up by the time it arrives.
    if (m.ferry < 0 && (lead > L * 1.0 || (sim.mode === 'trial' && lead > L))) { m.ferry = sim.time; sim.emit('horn', { x: 420, z: -240 }); }
    let want = .085;
    if (m.ferry >= 0) { const t = sim.time - m.ferry; if (t > 7 && t < 34) want = .30; else if (t >= 34 && t < 44) want = .9; m.ferryT = t; }
    m.warn = want > .1 ? 1 : 0; m.bridge += clamp(want - m.bridge, -.09 * dt, .045 * dt);
    m.closed = m.bridge > .36;
  },
  // What the board in front of the fork says
  board(sim) { const b = sim.mech.bridge; return sim.mech.closed ? ['BRIDGE CLOSED', 'USE MARKET', 2] : b > .12 ? ['DECK LIFTING', 'JUMP OR MARKET', 1] : ['BRIDGE OPEN', 'SMALL HOP', 0]; },
  mainClosed(sim) { return sim.mech.closed ? { branch: 'market' } : null; }
};
