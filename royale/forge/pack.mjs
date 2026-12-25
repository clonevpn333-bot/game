// node forge/pack.mjs out.html   the whole game in one file that opens with a double click: code, styles, fonts, models and textures all inside. Needs `npm i` in forge first
import { build } from 'esbuild'; import { readFileSync as rd, readdirSync as ls, writeFileSync, statSync } from 'fs'; import { fileURLToPath } from 'url'; import { join } from 'path';
const root = fileURLToPath(new URL('..', import.meta.url)), at = p => join(root, p), out = process.argv[2] || 'snowdrop-island.html', b64 = p => rd(at(p)).toString('base64');
// only what the running game asks for
const skip = /^assets\/(hero.*\.bin|world\/test\.bin)$|\.(md|txt|woff2)$/, files = ['assets', 'assets/cast', 'assets/paint', 'assets/world'].flatMap(d => ls(at(d)).map(f => d + '/' + f)).filter(f => statSync(at(f)).isFile() && !skip.test(f));
const three = { name: 'three', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: at('vendor/three/build/three.module.js') })); b.onResolve({ filter: /^three\// }, a => ({ path: at('vendor/three/' + a.path.slice(6)) })); } };
const js = (await build({ entryPoints: [at('src/main.js')], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, plugins: [three], legalComments: 'inline', charset: 'utf8' })).outputFiles[0].text;
const css = rd(at('game.css'), 'utf8').replace(/url\((assets\/[^)]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${b64(f)})`);
// files opened from disk may not fetch their neighbours, so asks for assets/ are answered from inside the page
const shim = `(()=>{const F=window.fetch.bind(window);window.fetch=async(u,o)=>{const e=document.getElementById('f:'+u);if(!e)return F(u,o);const s=e.textContent,B=Uint8Array;let a;if(B.fromBase64)a=B.fromBase64(s);else{const t=atob(s);a=new B(t.length);for(let i=0;i<t.length;i++)a[i]=t.charCodeAt(i)}return new Response(a,{headers:{'content-type':/webp$/.test(u)?'image/webp':/json$/.test(u)?'application/json':'application/octet-stream'}})}})()`;
const safe = s => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const cut = (s, a, b) => { if (!s.includes(a)) throw Error('index.html changed, not found: ' + a); return s.replace(a, () => b); };
let h = rd(at('index.html'), 'utf8').replace(/<link rel="preload"[^>]*>/g, '').replace(/<script type="importmap">.*?<\/script>/s, '').replace(/<meta name="claude:search"[^>]*>\n?/, '');
h = cut(h, '<link rel="stylesheet" href="game.css">', `<style>${css}</style>`);
h = cut(h, '<script type="module" src="src/main.js"></script>', files.map(f => `<script type="text/plain" id="f:${f}">${b64(f)}</script>`).join('\n') + `\n<script>${shim}</script>\n<script type="module">${safe(js)}</script>`);
writeFileSync(out, h); console.log(out, (h.length / 1e6).toFixed(1) + ' MB', files.length + ' files inside');
