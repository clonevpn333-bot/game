// Downloads the CC0 scanned textures this game uses from Poly Haven and packs them small. node tools/fetch.mjs
//   textures -> assets/tex/<id>_{c,n,o}   c colour, n normal.xy + height, o ao/roughness/metal
// Textures only: every model in the game is built by this project's own code.
import fs from 'fs'; import sharp from 'sharp';
export const TEX = { castle_brick_02_red: 1024, mossy_brick: 1024, monastery_stone_floor: 1024, concrete_floor_damaged_01: 1024, medieval_blocks_05: 1024, rusty_metal_04: 512, rust_coarse_01: 512, rough_wood: 1024, rubberized_track: 512, brown_mud_02: 512, hessian_230: 512, worn_mossy_plasterwall: 1024,
  tree_bark_03: 1024, forrest_ground_01: 768, dirt_floor: 1024, gravel_embedded_concrete: 768, fabric_pattern_07: 512, playground_sand: 768, brown_leather: 512, poly_wool_herringbone: 512, wood_chips: 768, denim_fabric: 512, green_metal_rust: 512, dirty_carpet: 512, red_bricks_04: 1024, whitewashed_brick: 768, asphalt_04: 1024, concrete_pavement_02: 1024, white_plaster_02: 512, distressed_painted_planks: 768, painted_metal_shutter: 512, long_white_tiles: 768, terracotta_floor_tiles: 768, kitchen_wood: 768, macro_flour: 512, brown_planks_09: 1024, clay_plaster: 1024 };
const GREY = new Set(["brown_leather", "dirty_carpet", "distressed_painted_planks"]); // kept as grain only, dyed in the game
const get = async (u, json) => { for (let i = 0; i < 4; i++) try { const r = await fetch(u, { headers: { 'User-Agent': 'asset-fetch/1.0' } }); if (!r.ok) throw new Error(r.status); return json ? await r.json() : Buffer.from(await r.arrayBuffer()); } catch (e) { if (i === 3) throw new Error(u + ' ' + e.message); await new Promise(f => setTimeout(f, 800 * 2 ** i)); } };
const raw = (b, s) => sharp(b).resize(s, s).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
async function tex(id, s) {
  if (fs.existsSync(`assets/tex/${id}_o.webp`)) return; const f = await get('https://api.polyhaven.com/files/' + id, 1), info = await get('https://api.polyhaven.com/info/' + id, 1), url = k => f[k]?.['1k']?.jpg?.url;
  const [c, n, o, h] = await Promise.all(['Diffuse', 'nor_gl', 'arm', 'Displacement'].map(k => { const q = k === 'Diffuse' && !url(k) ? 'col_1' : k; return url(q) ? get(url(q)) : null; })); if (!c || !n || !o) throw new Error(id + ' maps: ' + Object.keys(f));
  fs.writeFileSync(`assets/tex/${id}_c.webp`, await (GREY.has(id) ? sharp(c).resize(s, s).greyscale().normalise({ lower: 0, upper: 100 }).linear(.62, 70) : sharp(c).resize(s, s)).webp({ quality: 84, effort: 6 }).toBuffer());
  const N = await raw(n, s), H = h ? await raw(h, s) : null; let lo = 255, hi = 0; if (H) for (let i = 0; i < H.data.length; i += H.info.channels) { lo = Math.min(lo, H.data[i]); hi = Math.max(hi, H.data[i]); }
  const out = Buffer.alloc(s * s * 3); for (let i = 0; i < s * s; i++) { out[i * 3] = N.data[i * N.info.channels]; out[i * 3 + 1] = N.data[i * N.info.channels + 1]; out[i * 3 + 2] = H ? (H.data[i * H.info.channels] - lo) / Math.max(1, hi - lo) * 255 : 128; }
  fs.writeFileSync(`assets/tex/${id}_n.jpg`, await sharp(out, { raw: { width: s, height: s, channels: 3 } }).jpeg({ quality: 84, chromaSubsampling: '4:4:4', mozjpeg: true }).toBuffer());
  fs.writeFileSync(`assets/tex/${id}_o.webp`, await sharp(o).resize(s, s).webp({ quality: 80, effort: 6 }).toBuffer());
  return [id, { mm: info.dimensions, by: Object.keys(info.authors || {}) }];
}
if (process.argv[1].endsWith('fetch.mjs')) {
  const man = fs.existsSync('assets/manifest.json') ? JSON.parse(fs.readFileSync('assets/manifest.json')) : {}; const jobs = [...Object.entries(TEX).map(([k, s]) => () => tex(k, s))];
  await Promise.all([...Array(6)].map(async () => { while (jobs.length) { try { const r = await jobs.shift()(); if (r) { man[r[0]] = { ...r[1], source: 'https://polyhaven.com/a/' + r[0], licence: 'CC0' }; } } catch (e) { console.log('FAIL', e.message); } } })); fs.writeFileSync('assets/manifest.json', JSON.stringify(man, null, 1));
}
