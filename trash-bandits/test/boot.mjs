import { open } from './play.mjs'; const p = await open(); const J = async (n, f) => console.log(n, JSON.stringify(await p.evaluate(f)));
await J('boot', () => { const P = T.players[0], G = T.G; const a = performance.now(); T.frame(120); return { ms: (performance.now() - a) / 120, npcs: G.npcs.length, roles: G.npcs.map(n => n.key).join(), cars: G.cars.length, loot: G.loot.length, strong: G.strong.length, walk: G.walk.length, pos: P.pos.toArray(), err: window.ERR }; });
await p.shot('b1');
await J('civs', () => { const G = T.G; T.frame(600); return G.npcs.filter(n => n.role === 'civ').map(n => [n.pos.x | 0, n.pos.z | 0, n.st, +n.vel.length().toFixed(1)]).slice(0, 8).concat(G.cars.map(c => [c.p1.x | 0, c.p1.z | 0, +c.v.toFixed(1)])); });
await J('drive', () => { const P = T.players[0], G = T.G, o = {}; P.sit(G.van, 0); P.dev.wmv = [0, -1]; T.frame(200); o.v = G.van.spd; o.at = G.van.p1.toArray().map(x => +x.toFixed(1)); P.dev.wmv = [0, 0]; o.err = window.ERR; return o; });
await p.shot('b2'); await p.done();
