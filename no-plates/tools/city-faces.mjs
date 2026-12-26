// Lists every street face (one side of one road between two crossings) with its length, so compositions can be written against it: node tools/city-faces.mjs [district]
import fs from 'fs'; import { unpack } from '../src/city/net.js'; import { faces } from '../src/city/faces.js';
const N = unpack(new Uint8Array(fs.readFileSync('assets/city.bin'))), F = faces(N), q = process.argv[2]; let last = '', n = 0, L = 0;
for (const f of F) { if (q && f.dn !== q) continue; n++; L += f.s1 - f.s0; const h = `${f.r.name}#${f.r.k} ${f.r.c}`; if (h !== last) process.stdout.write(`\n${last = h}: `); process.stdout.write(`${f.id} ${Math.round(f.s1 - f.s0)}m[${f.a}>${f.b}] `); } console.log(`\n${n} faces ${Math.round(L)} m`);
