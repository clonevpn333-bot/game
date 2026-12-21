// Shrinks the downloaded surface photos and skies into assets/: node tools/pack.mjs <download dir> [only,names]   (DEPS = folder holding node_modules/sharp)
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { TEX, SKY } from './assets.mjs';
const need = createRequire(path.resolve(process.env.DEPS || '.', 'x.js'));
const sharp = need('sharp'), [src, only] = process.argv.slice(2), out = new URL('../assets/', import.meta.url).pathname, pick = only && only.split(','), want = n => !pick || pick.includes(n);
sharp.concurrency(1);
for (const d of ['t', 's']) fs.mkdirSync(out + d, { recursive: true });
const Q = { d: 52, n: 50, a: 38 }, shrink = (b, size, k) => { let i = sharp(b).resize(k == 'a' ? size / 2 : size, null, { withoutEnlargement: true }); return i.avif({ quality: Q[k], effort: 3, chromaSubsampling: k == 'n' ? '4:4:4' : '4:2:0' }).toBuffer(); };
const jobs = [];
for (const [n, [, , size = 1024]] of Object.entries(TEX)) if (want(n)) for (const k of 'dna') jobs.push(async () => {
  const b = await shrink(fs.readFileSync(`${src}/t/${n}_${k}.jpg`), size, k); fs.writeFileSync(`${out}t/${n}_${k}.avif`, b); return `tex ${b.length >> 10}K`;
});
const hdr = f => { const b = fs.readFileSync(f); let p = 0, line = () => { let s = ''; while (b[p] != 10) s += String.fromCharCode(b[p++]); p++; return s; }, l; while ((l = line()) !== ''); const [, h, , w] = line().split(' ').map(Number), d = new Float32Array(w * h * 3), r = new Uint8Array(w * 4);
  for (let y = 0; y < h; y++) { p += 4; for (let c = 0; c < 4; c++) for (let x = 0; x < w;) { let k = b[p++]; if (k > 128) { const v = b[p++]; for (k -= 128; k--;) r[c * w + x++] = v; } else while (k--) r[c * w + x++] = b[p++]; }
    for (let x = 0; x < w; x++) { const e = 2 ** (r[3 * w + x] - 136), i = (y * w + x) * 3; for (let c = 0; c < 3; c++) d[i + c] = r[c * w + x] * e; } } return { w, h, d }; };
for (const n of Object.keys(SKY)) if (want(n)) jobs.push(async () => {   // light above white is folded in: e = (x/(x+1))^(1/2.2)
  const { w, h, d } = hdr(`${src}/s/${n}.hdr`); let sum = 0, W = 0, best = 0, bi = 0; for (let y = 0; y < h; y++) { const s = Math.sin((y + .5) / h * Math.PI); for (let x = 0; x < w; x += 4) { const i = (y * w + x) * 3, l = d[i] * .2126 + d[i + 1] * .7152 + d[i + 2] * .0722; sum += Math.min(l, 8) * s; W += s; if (l > best) best = l, bi = y * w + x; } }
  const k = .5 / (sum / W), o = Buffer.alloc(w * h * 3); for (let i = 0; i < o.length; i++) { const x = d[i] * k; o[i] = 255 * (x / (x + 1)) ** (1 / 2.2) + .5; }
  const b = await sharp(o, { raw: { width: w, height: h, channels: 3 } }).resize(3072, 1536).webp({ quality: 93, effort: 4 }).toBuffer(); fs.writeFileSync(`${out}s/${n}.webp`, b); return `sky ${n} ${w}x${h} gain ${k.toFixed(2)} sun u ${((bi % w) / w).toFixed(3)} v ${((bi / w | 0) / h).toFixed(3)} peak ${(best * k) | 0} ${b.length >> 10}K`;
});
const res = []; let i = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (i < jobs.length) { const j = jobs[i++]; try { res.push(await j()); } catch (e) { res.push('FAIL ' + jobs[i - 1]?.n + (e.stack || e).slice(0, 300)); } } }));
console.log(res.filter(x => !x.startsWith('tex')).join('\n')); console.log(res.filter(x => x.startsWith('tex')).length, 'textures');
