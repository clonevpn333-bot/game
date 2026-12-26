// Bakes the helicopter at two levels of detail. usage: node tools/heli.mjs [outdir]
import { pack } from './pack.mjs'; import { BVH, trisOf, bakeAO } from '../src/gen/bvh.js'; import { weld, simplify, clone, unfold } from './lod.mjs'; import { buildHeli } from '../src/gen/heli.js'; import fs from 'fs';
const out = process.argv[2] || 'assets', t0 = Date.now(), raw = buildHeli(), spin = /^(hub|blades|tailhub|tailblades|lamp|lamplens)$/, see = /^(ws|chin|eye|gF|gR)_/;
for (const m of raw) if (m.p.some(x => !isFinite(x)) || m.n.some(x => !isFinite(x))) throw new Error('bad vertex in ' + m.name);
const L0 = raw.map(m => { weld(m); if (/^(shell|door|cowl|hatch)/.test(m.name)) unfold(m); return simplify(m, /^(shell|door|cowl|ws|chin|gF|gR|eye)/.test(m.name) ? .0012 : .0025, .016); });
{ const still = L0.filter(m => !spin.test(m.name)); const [T, M] = trisOf(still.filter(m => !see.test(m.name))); bakeAO(still, new BVH(T, M), { rays: 40, ground: false }); }
const drop = /^(dials|tailbox|bits|panel|face|visor)/, L1 = L0.filter(m => !drop.test(m.name)).map(m => simplify(clone(m), .008, .03, true)).filter(m => m.i.length), n = l => l.reduce((a, m) => a + m.i.length / 3, 0) | 0;
[L0, L1].forEach((l, i) => fs.writeFileSync(`${out}/heli-${i}.bin`, pack(l, { normals16: true }))); console.log('heli', 'tris', n(raw), n(L0), n(L1), 'bytes', [0, 1].map(i => fs.statSync(`${out}/heli-${i}.bin`).size).join(' '), ((Date.now() - t0) / 1000).toFixed(1) + 's'); if (process.env.LIST) console.log(L0.map(m => m.name + ' ' + (m.i.length / 3 | 0)).join(', '));
