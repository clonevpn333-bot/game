import { build } from 'esbuild'; import fs from 'fs';
const entry = process.argv[2] || 'src/main.js', out = process.argv[3] || 'dist/Trash-Bandits.html';
const r = await build({ entryPoints: [entry], bundle: true, minify: !process.argv[4], write: false, format: 'iife', target: 'es2022', loader: { '.css': 'text' }, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'); fs.mkdirSync('dist', { recursive: true });
const html = fs.readFileSync('src/index.html', 'utf8').replace('/*BUNDLE*/', () => js); fs.writeFileSync(out, html); console.log(out, (html.length / 1e6).toFixed(2) + ' MB');
