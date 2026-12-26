// Generates one level of detail of the Vela S3 with baked contact shading. usage: node tools/car.mjs <quality> <rays> <out>
import { buildVela } from '../src/gen/velaParts.js'; import { pack } from './pack.mjs'; import { BVH, trisOf, bakeAO } from '../src/gen/bvh.js'; import fs from 'fs';
const [, , q = 1, rays = 32, out] = process.argv, b = buildVela(+q), thin = /^(strip|drip|badge|garnish|wiper|aerial|hatchlock|keyhole|steer|doorseal|quarterseal|wsseal|doorglass|quarterglass|windshield|hatchglass|taillens|headlens|signal|platelamp|.*bulb|bpillar)/;
const occ = b.filter(m => !thin.test(m.name) && !(m.meta && m.meta.wheel)), [T, M] = trisOf(occ); bakeAO(b.filter(m => !(m.meta && m.meta.wheel) && m.name !== 'steer'), new BVH(T, M), { rays: +rays });
{ const w = b.filter(m => m.meta && m.meta.wheel), [T2] = trisOf(w); bakeAO(w, new BVH(T2), { rays: +rays, dist: .16, ground: false, floor: .12 }); }
for (const m of b) if (m.p.some(x => !isFinite(x))) throw new Error('bad vertex in ' + m.name);
fs.writeFileSync(out, pack(b, { normals16: true })); console.log(out, b.reduce((a, m) => a + m.i.length / 3, 0), 'tris', b.length, 'meshes', fs.statSync(out).size, 'bytes');
