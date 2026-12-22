import fs from 'fs'; import path from 'path'; import { execFile } from 'child_process'; import { TEX, SKY } from './assets.mjs';
const D = process.argv[2]; const sh = (u, f) => new Promise((ok, no) => { if (fs.existsSync(f) && fs.statSync(f).size > 0) return ok(); fs.mkdirSync(path.dirname(f), { recursive: true }); execFile('curl', ['-sfL', '--retry', '3', '-m', '120', '-A', 'asset-fetch', '-o', f, u], e => e ? no(Error(u + ' ' + e.code)) : ok()); });
const J = async id => { const f = `${D}/meta/${id}.json`; await sh('https://api.polyhaven.com/files/' + id, f); return JSON.parse(fs.readFileSync(f)); };
const jobs = [];
for (const [n, [id]] of Object.entries(TEX)) jobs.push(async () => { const j = await J(id); for (const [k, o] of [['Diffuse', 'd'], ['nor_gl', 'n'], ['arm', 'a']]) { const t = j[k]; if (!t) { console.log(n, 'no', k); continue; } await sh(t['1k'].jpg.url, `${D}/t/${n}_${o}.jpg`); } });
for (const [n, id] of Object.entries(SKY)) jobs.push(async () => { const j = await J(id); await sh(j.hdri['4k'].hdr.url, `${D}/s/${n}.hdr`); });
let i = 0, bad = 0; await Promise.all(Array.from({ length: 14 }, async () => { while (i < jobs.length) { const k = i++; try { await jobs[k](); } catch (e) { bad++; console.log('FAIL', k, e.message); } } })); console.log('done', jobs.length, 'bad', bad);
