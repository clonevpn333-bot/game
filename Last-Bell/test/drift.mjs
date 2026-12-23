import { RaceSim, DT } from '../src/games/breakline/sim/race.js'; import layout from '../src/games/breakline/routes/harbor.layout.js';
// open field: disable walls so the slide shape is visible
const run = (car, v0, script) => { const sim = new RaceSim({ layout, rivals: 0, players: [{ car, name: 'P' }], laps: 9 }); const c = sim.cars[0]; for (const p of sim.net.paths) { p.HL.fill(400); p.HR.fill(400); } sim.state = 'race'; c.place(0, 60, 0, v0); let out = [], t = 0; const h0 = Math.atan2(c.vx, c.vz); let turned = 0, last = h0; while (t < 5) { script(t, c.in, c); sim.step(DT); t += DT; const hd = Math.atan2(c.vx, c.vz); let d = hd - last; if (d > 3) d -= 6.283; if (d < -3) d += 6.283; turned += d; last = hd; if (Math.round(t / DT) % 60 === 0) out.push(`t${t.toFixed(1)} v${c.speedF().toFixed(0)} b${(c.slip * 57.3).toFixed(0)} dir${(turned * -57.3).toFixed(0)} r${c.r.toFixed(1)}${c.drift ? 'D' : ''} roll${(c.roll * 57).toFixed(1)}`); } console.log(car, out.join(' | ')); };
for (const car of ['alder', 'pip', 'marshal', 'comet']) {
  console.log('hold-in drift'); run(car, 30, (t, I) => { I.throttle = 1; I.steer = t > .3 ? 1 : 0; I.hand = t > .4 && t < .6 ? 1 : 0; });
  console.log('drift then neutral then counter'); run(car, 34, (t, I) => { I.throttle = 1; I.steer = t < .3 ? 0 : t < 1.6 ? 1 : t < 2.6 ? 0 : t < 3.2 ? -1 : 0; I.hand = t > .4 && t < .6 ? 1 : 0; });
  console.log('grip full lock'); run(car, 34, (t, I) => { I.throttle = 1; I.steer = t > .3 ? 1 : 0; });
}
