// Headless race runner. Usage: node test/sim.mjs [layout|all] [solo|race]
import { RaceSim, DT } from '../src/games/breakline/sim/race.js'; import { CARS } from '../src/games/breakline/cars/specs.js'; import { AI, DRIVERS } from '../src/games/breakline/sim/ai.js'; import { rng } from '../src/core/math.js'; import fs from 'fs';
const ids = (process.argv[2] || 'all') === 'all' ? ['harbor', 'relay', 'quarry', 'pineglass'].filter(i => fs.existsSync(new URL(`../src/games/breakline/routes/${i}.layout.js`, import.meta.url))) : [process.argv[2]], what = process.argv[3] || 'both';
const f = (v, n = 1) => v.toFixed(n);
for (const id of ids) {
  const layout = (await import(`../src/games/breakline/routes/${id}.layout.js`)).default;
  if (what !== 'race') { console.log(`\n== ${layout.name}: every car, every road, solo laps (skill .97 driver)`);
    const names = [null, ...(layout.branches || []).map(b => b.id)];
    for (const c of CARS) { const row = []; for (const br of names) {
      const drv = { ...DRIVERS[0], car: c.id, skill: .97, fork: { alt: 0, sw: 0 } }; const sim = new RaceSim({ layout, rivals: 1, drivers: [drv], seed: 3, mode: 'quick', laps: 2 }); const ai = sim.ais[0], car = sim.cars[0]; const bid = br ? sim.net.branches.find(b => b.def.id === br).id : 0;
      ai.choose = () => { if (!car.pid) { ai.plan = bid; if (bid && sim.net.paths[bid].def.kind === 'switch') sim.open.set(bid, { until: 1e9 }); const cl = layout.mainClosed?.(sim); if (cl && !bid) ai.plan = sim.net.branches.find(b => b.def.id === cl.branch).id; } }; let used = 0;
      let t = 0; while (!car.fin && t < 260) { sim.step(DT); t += DT; if (car.pid === bid && bid) used = 1; } sim.drain();
      row.push(`${br || 'main'} ${car.fin ? car.lapTimes.map(x => f(x)).join('/') : 'DNF@' + f(car.prog, 0)}${bid && !used ? '(!unused)' : ''} rst${car.stats.resets || 0} hit${car.stats.hits}`);
    } console.log(c.id.padEnd(8), row.join(' | ')); } }
  if (what !== 'solo') for (const seed of [1, 2, 3]) {
    const sim = new RaceSim({ layout, rivals: 7, seed, players: [] }); const t0 = Date.now(); let t = 0; const ev = {}; while (sim.finishers < 7 && t < 300) { sim.step(DT); t += DT; for (const e of sim.drain()) ev[e.type] = (ev[e.type] || 0) + 1; }
    console.log(`race seed ${seed}: ${f((Date.now() - t0) / t, 2)} ms cpu per sim-second;`, sim.order.map(c => `${c.name} ${c.fin ? f(c.finTime) : 'DNF ' + f(c.prog, 0)} r${c.stats.resets || 0}`).join(', ')); console.log('  ', JSON.stringify(ev));
  }
}
