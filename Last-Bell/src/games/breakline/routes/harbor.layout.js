import { mod, clamp, smooth, lerp } from '../../../core/math.js';
// SALTGLASS HARBOR. Anticlockwise around the town hill: sea on the right, town on the left.
export default {
  id: 'harbor', name: 'Saltglass Harbor', short: 'HARBOR', laps: 2, water: 0, sky: 'day', wet: 0, grip: 1,
  blurb: 'Coast bends, market streets, one drawbridge.',
  bpm: 126,
  main: [
    [-300, 318, 7, 8], [-190, 330, 7, 8.5], [-60, 326, 7, 8.5], [70, 300, 8, 8], [178, 242, 13, 8], [236, 160, 23, 7.5],
    [282, 96, 31, 7.5], [360, 76, 26, 8], [432, 72, 28, 8.5], [476, 40, 22, 8.5], [470, -8, 17.5, 9], [424, -28, 16, 8.5], [364, -40, 13, 9], [318, -74, 10, 9], [300, -132, 9, 8.5],
    [300, -200, 9, 8], [300, -290, 9, 8], [296, -366, 9, 8.5], [256, -436, 11, 9], [172, -484, 20, 8], [62, -498, 24, 8], [-40, -474, 37, 7.5], [-140, -462, 35, 7.5], [-236, -484, 45, 7.5],
    [-330, -466, 53, 8], [-392, -392, 55, 8], [-398, -300, 46, 8], [-352, -226, 34, 8], [-352, -150, 23, 8.5], [-412, -84, 12, 9], [-446, -10, 6, 9], [-420, 62, 5.5, 8.5], [-428, 140, 9.5, 8], [-444, 214, 8, 8], [-398, 288, 7, 8]
  ],
  caves: [{ theme: 'salt', from: [-399, -316], to: [-420, 76], h: 12, side: 7, sky: [[.17, 9, .40, .10], [.44, 13, .57, .13], [.63, 7, .42, .09], [.86, 11, .60, .12]] }, { theme: 'salt', pid: 3, whole: 1, h: 7.4, side: 4.5, rough: .55 }],
  drops: [{ id: 'sink', label: 'THE DROP', at: [-318, -470], len: 36, l0: -8.4, l1: 2.6, depth: 11.5, w: 6.5, lap: 1, side: -1, to: [-376, -122], lead: 24, pts: [[-362, -402, 41.5], [-340, -350, 38], [-318, -294, 33.5], [-310, -236, 29], [-318, -186, 25.5]] }],
  waves: [{ from: [-400, -96], to: [-421, 60], amp: .52, len: 36 }],
  obstacles(net) {
    const o = [], m = net.main, S = (x, z) => m.nearest(x, z).s, row = (type, s, lats, x = {}) => lats.forEach(lat => o.push({ type, s, lat, ...x }));
    // promenade: a market spilling onto the edges, middle always open
    row('crate', S(-60, 326), [6.6, 5.1]); row('melon', S(-10, 320), [-6.3]); row('crate', S(60, 303), [6.2, 4.7]); row('barrel', S(150, 260), [-6.2, -4.9]);
    // wine barrels running loose down the hill road
    for (let k = 0; k < 3; k++) o.push({ type: 'barrel', s: S(-226, -481), lat: [-3.2, 1.2, 4.2][k], roll: 1, run: -235, beats: 26, ph: k / 3 + .1, weave: 1.6 });
    // containers swinging over the quay on the beat
    o.push({ type: 'box', s: S(296, -372), lat: 0, amp: 5.6, beats: 8, ph: 0 }, { type: 'box', s: S(262, -428), lat: 0, amp: 5.8, beats: 8, ph: .5 });
    // saltglass growing up through the cave road: break it for Charge
    for (const [x, z, l] of [[-380, -262, -4.6], [-350, -205, 4.4], [-352, -165, 3.4], [-376, -120, -5], [-430, -54, 4.8], [-446, -14, -4.4], [-436, 22, 0], [-421, 60, 5]]) { row('crystal', S(x, z), [l, l + 1.7 * -Math.sign(l || 1)], { col: l > 0 ? '#6ff6ff' : '#c79bff' }); }
    for (let k = 0; k < 7; k++) { const p = net.drops[0]; o.push({ type: 'crystal', pid: 3, s: 95 + k * 24, lat: [-3, 0, 3, 1, -2, -4, 2][k], col: k & 1 ? '#6ff6ff' : '#ffd08a' }); }
    return o;
  },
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
