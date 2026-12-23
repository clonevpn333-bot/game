// Handling + engine voice. Bodies live in bodies.js.  Units: metres, seconds, m/s².
export const CARS = [
  { id: 'alder', name: 'Alder 4S', kind: 'Four-door sedan', color: '#0f6e74', num: 7, blurb: 'Stable, forgiving, strong off every corner.', tags: ['Balanced', 'Clean exits', 'Easy to catch'],
    mass: 1240, L: 2.62, W: 1.76, len: 4.48, ht: 1.40, cg: .50, fwd: .50, accel: 11.4, power: 262, vmax: 63.5, grip: 22.6, brake: 23, steer: 1.0, yaw: 1.0, slide: 1.0, drive: 'f+r', rear: .6, rough: .74, bars: [6, 7, 7, 7], recover: 1,
    engine: { cyl: 4, idle: 850, red: 7400, tone: 1.0, rasp: .35, growl: .35, whine: .12, off: [0, 1, 2, 3] } },
  { id: 'pip', name: 'Pip GT', kind: 'Short hatch', color: '#f5c400', num: 22, blurb: 'Tiny, eager, turns before you finish asking.', tags: ['Agile', 'Quick rotation', 'Bouncy landings'],
    mass: 985, L: 2.36, W: 1.66, len: 3.84, ht: 1.43, cg: .53, fwd: .60, accel: 12.2, power: 256, vmax: 61.6, grip: 23.0, brake: 24, steer: 1.16, yaw: 1.25, slide: 1.05, drive: 'f', rear: .25, rough: .70, bars: [5, 7, 9, 6], recover: 1.1,
    engine: { cyl: 4, idle: 950, red: 8600, tone: 1.18, rasp: .6, growl: .15, whine: .08, off: [0, 1, 2, 3] } },
  { id: 'marshal', name: 'Marshal 72', kind: 'Muscle coupe', color: '#4a1c4f', num: 72, blurb: 'Torque first, questions later. Brake early.', tags: ['Huge torque', 'Glorious slides', 'Long braking'],
    mass: 1560, L: 2.86, W: 1.88, len: 4.95, ht: 1.33, cg: .52, fwd: .55, accel: 13.6, power: 292, vmax: 65, grip: 21.6, brake: 19.5, steer: .92, yaw: .95, slide: 1.3, drive: 'r', rear: 1, rough: .68, bars: [8, 9, 5, 6], recover: .95,
    engine: { cyl: 8, idle: 680, red: 6000, tone: .74, rasp: .2, growl: 1.0, whine: .0, off: [0, 1.15, 2, 2.8, 4, 5.2, 6, 6.8] } },
  { id: 'kestrel', name: 'Kestrel RS', kind: 'Rally wagon', color: '#e9e7e0', num: 5, blurb: 'Four driven wheels and no fear of gravel.', tags: ['All-wheel drive', 'Rough roads', 'Soft landings'],
    mass: 1420, L: 2.68, W: 1.80, len: 4.42, ht: 1.52, cg: .56, fwd: .52, accel: 12.6, power: 268, vmax: 62.6, grip: 22.5, brake: 22.5, steer: .95, yaw: .92, slide: .95, drive: 'awd', rear: .5, rough: .95, bars: [6, 8, 6, 8], recover: 1.05,
    engine: { cyl: 4, idle: 900, red: 7000, tone: .9, rasp: .45, growl: .6, whine: .35, off: [0, .8, 2.1, 2.8] } },
  { id: 'vela', name: 'Vela S', kind: 'Mid-engine coupe', color: '#aab0b8', num: 11, blurb: 'Precise and quick. Smooth hands get paid.', tags: ['Sharp steering', 'Late braking', 'Snaps if bullied'],
    mass: 1290, L: 2.60, W: 1.90, len: 4.36, ht: 1.18, cg: .44, fwd: .43, accel: 12.2, power: 280, vmax: 64.6, grip: 23.4, brake: 26, steer: 1.12, yaw: 1.1, slide: .92, drive: 'r', rear: 1, rough: .60, bars: [7, 7, 8, 8], recover: .95,
    engine: { cyl: 6, idle: 900, red: 8400, tone: 1.12, rasp: .5, growl: .3, whine: .18, off: [0, 1, 2, 3, 4, 5] } },
  { id: 'comet', name: 'Comet R', kind: 'Hypercar', color: '#d9250f', num: 1, blurb: 'Glued down at speed, grumpy in hairpins.', tags: ['Top speed', 'High-speed grip', 'Hates contact'],
    mass: 1330, L: 2.72, W: 2.00, len: 4.62, ht: 1.12, cg: .40, fwd: .42, accel: 11.6, power: 300, vmax: 67.5, grip: 21.2, aero: .00105, brake: 25, steer: .90, yaw: .86, slide: .85, drive: 'r', rear: 1, rough: .55, bars: [9, 7, 6, 9], recover: .7,
    engine: { cyl: 12, idle: 1000, red: 9200, tone: 1.32, rasp: .7, growl: .2, whine: .3, off: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] } }
];
// Everything is quicker than its stat card says: hard launches, long pulls
for (const c of CARS) { c.accel *= 1.16; c.power *= 1.36; c.vmax *= 1.12; }
export const carById = id => CARS.find(c => c.id === id) || CARS[0];
export const PAINTS = [null, '#0f6e74', '#f5c400', '#4a1c4f', '#e9e7e0', '#aab0b8', '#d9250f', '#123a8c', '#f07818', '#2c7a3a', '#15161a', '#f28fb0', '#7ed0e8'];
export const WHEELS = [null, '#a9743a', '#f2f0ea', '#c9ccd1', '#26272b', '#d8b24a', '#c23a22'];
