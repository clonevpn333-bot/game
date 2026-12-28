/* stand somewhere and take a picture: node test/spot.mjs name x z yaw [name x z yaw ...] */
import { open } from './play.mjs'; const p = await open(), a = process.argv.slice(2);
for (let i = 0; i < a.length; i += 4) { console.log(a[i], await p.evaluate(([x, z, y]) => { const P = T.players[0]; P.pos.set(x, .3, z); P.vel.set(0, 0, 0); P.sync(); P.yaw = P.by = y; P.dev.wmv = [0, 0]; P.dev.want = {}; T.frame(40); return P.pos.toArray().map(v => +v.toFixed(1)).join(); }, [+a[i + 1], +a[i + 2], +a[i + 3]])); await p.shot(a[i]); console.log(await p.evaluate(() => { const i = T.info().render; return i.triangles + ' tris ' + i.calls + ' calls'; })); }
await p.done();
