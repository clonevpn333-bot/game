import { clamp, smooth, mod, rng } from '../../../core/math.js';
// RELAY CITY. A true figure-eight: Restaurant Row runs under the crossing, the relay deck flies back over it.
export default {
  id: 'relay', name: 'Relay City', short: 'RELAY', laps: 2, sky: 'night', wet: .9, grip: 1.02,
  blurb: 'Neon figure-eight, flat out in the rain.',
  main: [
    [-190, 30, 0, 9.5], [-90, 18, 0, 9.5], [0, 4, 0, 9.5], [110, -6, 0, 9.5], [220, -18, .8, 9], [330, -34, 2.4, 9], [424, -82, 4.6, 9], [462, -166, 6.8, 9], [428, -250, 8.8, 9], [352, -300, 10.6, 9],
    [306, -372, 12.4, 9], [222, -420, 13.6, 9], [138, -392, 14, 9], [104, -310, 14, 9], [88, -214, 14, 9], [34, -128, 14, 9], [2, -20, 14, 9], [-30, 90, 13.4, 9], [-46, 190, 10.6, 9], [-108, 276, 7, 9], [-210, 316, 3.6, 9],
    [-320, 326, 1, 9], [-416, 290, 0, 9], [-466, 210, 0, 9], [-442, 122, 0, 9], [-362, 72, 0, 9], [-280, 48, 0, 9.5]
  ],
  start: [-96, 19],
  branches: [
    { id: 'station', label: 'STATION LINE', kind: 'switch', from: [276, -24], to: [152, -399], side: -1, w: 5, lead: 18, pts: [[338, -58, 4, 5.2], [352, -108, 6.4, 5.6], [342, -166, 8.4, 6], [310, -224, 10.2, 6], [280, -284, 11.8, 6], [254, -338, 13, 5.4], [218, -384, 13.7, 5]] },
    { id: 'alley', label: 'LANTERN ALLEY', kind: 'alt', from: [-214, 317], to: [-212, 33], side: 1, w: 5.6, lead: 18, pts: [[-292, 294, 1.2, 5.6], [-346, 256, .4, 5.8], [-356, 200, 0, 5.6], [-322, 156, 0, 5.8], [-326, 110, 0, 5.8], [-302, 74, 0, 5.6], [-262, 54, 0, 5.6]] }
  ],
  shape(net) {
    const m = net.main, al = net.branches[1], r = rng(77); for (let i = 0; i < al.n; i++) { const s = i * al.ds; if (s > al.leadA + 14 && s < al.leadB - 14) al.surf[i] = 5; }
    // Standing water, always on the same side of a bend's exit: visible from a long way back
    net.puddles = []; for (const [x, z, lat] of [[250, -24, 4.6], [452, -200, 4.4], [112, -330, 4.2], [18, -80, -4.6], [-160, 300, -4.8], [-456, 170, -4.6], [-330, 60, 4.6], [-40, 9, -5.0]]) { let s = null, bd = 1e9; for (let i = 0; i < m.n; i++) { const d = (m.X[i] - x) ** 2 + (m.Z[i] - z) ** 2; if (d < bd) { bd = d; s = i * m.ds; } } net.puddles.push({ s, lat, len: r.range(11, 17), w: r.range(1.7, 2.4) }); }
  },
  init(sim) { sim.mech = { train: -1, dir: 1, runs: 0, dark: 0, clear: 0, wet: .9 }; },
  update(sim, dt) {
    const m = sim.mech, L = sim.net.main.len, p = sim.leadProgress, S = sim.net.sUp ??= sim.net.main.nearest(306, -372).s;
    // One train per lap, called by the leader reaching the climb. The second one is the express.
    if (m.runs === 0 && p > S - 210 || m.runs === 1 && p > L + S - 210) { m.train = sim.time; m.runs++; m.dir = m.runs === 1 ? 1 : 1; sim.emit('horn', { x: 110, z: -420, train: 1 }); }
    const t = m.train < 0 ? 99 : sim.time - m.train, ex = m.runs === 2;
    const want = ex && t > 3 && t < 10.5 ? 1 : 0; m.dark += clamp(want - m.dark, -dt * .8, dt * 1.6);
    if (ex && t > 9) m.clear = Math.min(1, m.clear + dt / 7); m.wet = .9 - .42 * m.clear;
  },
  wetAt(sim, c) {
    let w = sim.mech.wet; if (!c.pid) for (const q of sim.net.puddles) { const d = Math.abs(mod(c.s - q.s + 1000, sim.net.main.len) - 1000); if (d < q.len && Math.abs(c.lat - q.lat) < q.w * 1.05) return w + 1.1 * smooth(q.len, q.len * .6, d); } return w;
  },
  board(sim) { const m = sim.mech, t = m.train < 0 ? 99 : sim.time - m.train; return m.clear > .5 ? ['RAIN EASING', 'ROAD DRYING', 0] : t < 11 ? [m.runs === 2 ? 'EXPRESS DUE' : 'TRAIN DUE', m.runs === 2 ? 'LIGHTS WILL DIP' : 'UPPER DECK', 1] : ['WET ROAD', 'MIND THE POOLS', 0]; }
};
