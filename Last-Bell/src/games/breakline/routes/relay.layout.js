import { clamp, smooth, mod, rng } from '../../../core/math.js';
// RELAY CITY. A true figure-eight: Restaurant Row runs under the crossing, the relay deck flies back over it.
export default {
  id: 'relay', name: 'Relay City', short: 'RELAY', laps: 2, sky: 'night', wet: .9, grip: 1.02,
  blurb: 'Neon figure-eight, flat out in the rain.',
  main: [
    [-190, 30, 0, 9.5], [-90, 18, 0, 9.5], [0, 4, 0, 9.5], [110, -6, 0, 9.5], [220, -18, 1.2, 8.5], [330, -34, 6, 8], [424, -82, 13, 8], [462, -166, 20, 8.5], [428, -250, 25, 8.5], [352, -300, 27, 8.5],
    [306, -372, 24, 8.5], [222, -420, 18, 9], [138, -392, 14.5, 9], [104, -310, 14, 9], [88, -214, 14, 9], [34, -128, 14, 9], [2, -20, 14, 9], [-30, 90, 18.5, 8.5], [-46, 190, 15, 8.5], [-108, 276, 7, 8.5], [-210, 316, 2, 9],
    [-320, 326, 0, 9], [-416, 290, 0, 9], [-466, 210, 0, 9], [-442, 122, 0, 9], [-362, 72, 0, 9], [-280, 48, 0, 9.5]
  ],
  start: [-96, 19], bpm: 116,
  caves: [{ theme: 'neon', from: [-463, 226], to: [-366, 74], h: 12, side: 6, rough: .7, sky: [[.35, 9, .5, .10], [.68, 9, .5, .10]] }, { theme: 'neon', pid: 3, whole: 1, h: 7.6, side: 4.6, rough: .5 }],
  drops: [{ id: 'metro', label: 'OLD METRO', at: [-292, 325], len: 38, l0: -3, l1: 9.4, depth: 11.5, w: 6.6, lap: 1, side: -1, to: [-398, 88], lead: 22, pts: [[-462, 272, -11], [-500, 214, -9], [-492, 156, -4.5]] }],
  waves: [{ from: [112, -334], to: [8, -44], amp: .6, len: 36 }],
  obstacles(net) {
    const o = [], m = net.main, S = (x, z, a = 0) => { let b = 0, d = 1e18; for (let i = Math.round(a / m.ds); i < m.n; i++) { const e = (m.X[i] - x) ** 2 + (m.Z[i] - z) ** 2; if (e < d) { d = e; b = i * m.ds; } } return b; }, row = (type, s, lats, x = {}) => lats.forEach(lat => o.push({ type, s, lat, ...x }));
    // the equaliser: columns punch up through the deck on the beat, left, right, middle
    const e0 = S(98, -290, 900), e1 = S(20, -92, 900); for (let k = 0; k < 6; k++) row('pillar', e0 + (e1 - e0) * k / 5, [[-5.2, 1.2], [-1.2, 5.2], [-5.6, 5.6]][k % 3], { rise: 1, beats: 4, ph: (k & 1) * .5 });
    row('crate', S(70, -2), [-7.4, -6]); row('barrel', S(150, -9), [7.2, 5.9]); row('cone', S(-60, 215, 1500), [-5.6, -4.5, -3.4]); row('barrel', S(-160, 301, 1500), [6.8, 5.4]);
    for (let k = 0; k < 5; k++) o.push({ type: 'crystal', pid: 3, s: 104 + k * 26, lat: [-3, 2, 4, 0, -3][k], col: k & 1 ? '#35e0ff' : '#ff5ad8' });
    row('crystal', S(-452, 150, 1500), [4.4, 5.8], { col: '#ff5ad8' }); return o;
  },
  branches: [
    { id: 'station', label: 'STATION LINE', kind: 'switch', from: [276, -24], to: [152, -399], side: -1, w: 5, lead: 18, pts: [[338, -58, 6, 5.2], [352, -108, 9, 5.6], [342, -166, 12, 6], [310, -224, 14.5, 6], [280, -284, 16, 6], [254, -338, 16.4, 5.4], [218, -384, 16, 5]] },
    { id: 'alley', label: 'LANTERN ALLEY', kind: 'alt', from: [-214, 317], to: [-212, 33], side: 1, w: 5.6, lead: 18, pts: [[-292, 294, 1.2, 5.6], [-346, 256, .4, 5.8], [-356, 200, 0, 5.6], [-322, 156, 0, 5.8], [-326, 110, 0, 5.8], [-302, 74, 0, 5.6], [-262, 54, 0, 5.6]] }
  ],
  shape(net) {
    const m = net.main, al = net.branches[1], r = rng(77); for (let i = 0; i < al.n; i++) { const s = i * al.ds; if (s > al.leadA + 14 && s < al.leadB - 14) al.surf[i] = 5; }
    // Standing water, always on the same side of a bend's exit: visible from a long way back
    net.puddles = []; for (const [x, z, lat] of [[200, -16, 4.6], [452, -200, 4.4], [-160, 300, -4.8], [-330, 60, 4.6], [-40, 9, -5.0]]) { let s = null, bd = 1e9; for (let i = 0; i < m.n; i++) { const d = (m.X[i] - x) ** 2 + (m.Z[i] - z) ** 2; if (d < bd) { bd = d; s = i * m.ds; } } net.puddles.push({ s, lat, len: r.range(11, 17), w: r.range(1.7, 2.4) }); }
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
