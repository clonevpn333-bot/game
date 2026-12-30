import { build } from 'esbuild'; import fs from 'fs';
const entry = process.argv[2] || 'src/main.js', out = process.argv[3] || 'dist/Trash-Bandits.html';
/* the city is built on a second thread; its code rides along as text */
const stub = { name: 'stub', setup(b) { b.onResolve({ filter: /\/phys\.js$/ }, () => ({ path: 'phys', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const solidBox=()=>{},W={createCollider(){}},RAPIER={},GR={},grp=()=>0,ent=new Map();' })); } };
const wk = (await build({ entryPoints: ['src/townworker.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', legalComments: 'none', plugins: [stub] })).outputFiles[0].text;
const r = await build({ define: { TOWN_WORKER: JSON.stringify(wk) }, entryPoints: [entry], bundle: true, minify: !process.argv[4], write: false, format: 'iife', target: 'es2022', loader: { '.css': 'text', '.webp': 'dataurl' }, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'); fs.mkdirSync('dist', { recursive: true });
const html = fs.readFileSync('src/index.html', 'utf8').replace('/*BUNDLE*/', () => js); fs.writeFileSync(out, html); console.log(out, (html.length / 1e6).toFixed(2) + ' MB');
