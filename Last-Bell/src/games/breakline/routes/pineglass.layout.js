import { clamp, smooth, mod } from '../../../core/math.js';
// PINEGLASS PASS. Patient linked turns up through the pines, over an exposed shelf, along the dam and round one very long last corner.
export default {
  id: 'pineglass', name: 'Pineglass Pass', short: 'PASS', laps: 2, sky: 'aurora', wet: 0, grip: 1,
  blurb: 'Linked turns, cold air, warm tunnels.',
  main: [
    [330, 246, 22, 9], [214, 262, 22, 9], [100, 262, 23, 9], [-10, 246, 25, 8.5], [-92, 204, 28, 8.5], [-150, 236, 31, 8.5], [-232, 262, 34.5, 8.5], [-300, 214, 39, 8.5], [-292, 136, 44, 8.5], [-226, 96, 48, 8.5],
    [-222, 30, 52, 8.5], [-290, -14, 56, 8.5], [-364, -66, 60, 8.5], [-364, -146, 64, 8.5], [-296, -194, 67, 8.5], [-206, -196, 69, 8.5], [-120, -226, 70, 8.5], [-30, -236, 68, 8.5], [56, -200, 63, 8.5], [120, -140, 57, 8.5],
    [206, -118, 52, 8.5], [300, -124, 48.5, 9], [392, -120, 45, 9.5], [470, -76, 41, 10], [512, 6, 36, 10.5], [506, 100, 31, 10.5], [444, 190, 26, 10]
  ],
  start: [214, 262],
  branches: [
    { id: 'gallery', label: 'GALLERY', kind: 'switch', from: [-330, -178], to: [226, -118], side: 1, w: 5.6, lead: 18, pts: [[-240, -162, 65, 5.6], [-160, -134, 62, 5.8], [-80, -118, 59.5, 6], [0, -108, 57, 6], [80, -100, 54.5, 6], [150, -100, 52.6, 5.6]] },
    { id: 'woods', label: 'LOGGERS CUT', kind: 'alt', from: [-297, 184], to: [-370, -92], side: -1, w: 5.8, lead: 16, pts: [[-306, 110, 46, 5.8], [-324, 62, 49.5, 5.8], [-314, 14, 53, 5.8], [-344, -34, 57.4, 5.8]] }
  ],
  shape(net) { const w = net.branches[1]; for (let i = 0; i < w.n; i++) { const s = i * w.ds; if (s > w.leadA + 6 && s < w.leadB - 6) w.surf[i] = 4; } const m = net.main; net.slideS = m.nearest(-60, -238).s; },
  init(sim) { sim.mech = { slide: -1, closed: false }; },
  update(sim, dt) {
    const m = sim.mech, L = sim.net.main.len; void dt;
    if (m.slide < 0 && sim.leadProgress > L + 330) { m.slide = sim.time; sim.emit('horn', { x: -60, z: -300 }); }
    if (m.slide >= 0 && !m.closed && sim.time - m.slide > 1.2) { m.closed = true; sim.open.set(1, { until: 1e9, by: null, at: sim.raceTime }); }
  },
  wetAt(sim, c) { return c.pid === 1 ? 0 : .28; },
  board(sim) { const m = sim.mech; return m.closed ? ['HIGH ROAD SHUT', 'USE GALLERY', 2] : m.slide >= 0 ? ['SNOW SLIDE', 'USE GALLERY', 2] : ['HIGH ROAD OPEN', 'SNOW ABOVE', 0]; },
  mainClosed(sim) { return sim.mech.closed ? { branch: 'gallery' } : null; }
};
