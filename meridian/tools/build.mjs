// One file, no network: DEPS=<folder holding node_modules/esbuild> node tools/build.mjs  ->  dist/The-Last-Meridian.html
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const root = new URL('..', import.meta.url).pathname, es = createRequire(path.resolve(process.env.DEPS || root, 'x.js'))('esbuild');
const r = await es.build({ entryPoints: [root + 'src/main.js'], bundle: true, format: 'esm', minify: true, charset: 'utf8', write: false, target: 'es2022', logLevel: 'warning', plugins: [{ name: 'three', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: root + 'vendor/three/build/three.module.js' })); b.onResolve({ filter: /^three\// }, a => ({ path: root + 'vendor/three/' + a.path.slice(6) })); } }] });
const safe = s => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--'), js = safe(r.outputFiles[0].text);
const used = {}; for (const d of ['t', 's', 'm', 'v']) for (const f of fs.readdirSync(root + 'assets/' + d)) used[`${d}/${f}`] = fs.readFileSync(`${root}assets/${d}/${f}`).toString('base64');
let h = fs.readFileSync(root + 'game.html', 'utf8'); const css = fs.readFileSync(root + 'game.css', 'utf8');
h = h.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`).replace(/<script type="importmap">.*?<\/script>\s*/s, '').replace(/<script type="module" src="\.\/src\/main\.js"><\/script>/, () => `<script>window.PACK=${JSON.stringify(used)}</script>\n<script type="module">${js}</script>`);
fs.mkdirSync(root + 'dist', { recursive: true }); fs.writeFileSync(root + 'dist/The-Last-Meridian.html', h); console.log((h.length / 1048576).toFixed(1) + ' MB, code ' + (js.length / 1048576).toFixed(2) + ' MB');
