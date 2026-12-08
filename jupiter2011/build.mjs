import * as esbuild from 'esbuild';
import fs from 'fs';
const r = await esbuild.build({ entryPoints: ['src/main.js'], bundle: true, minify: !process.env.DEBUG, format: 'iife', write: false, target: 'es2020', legalComments: 'none', banner: { js: "window.__SRC='<!DOCTYPE html>\\n'+document.documentElement.outerHTML;" }, loader: { '.ogg': 'base64' } });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const tpl = fs.readFileSync('src/index.template.html', 'utf8');
if (!tpl.includes('<script>/*GAME*/</script>')) throw new Error('marker missing');
fs.writeFileSync('index.html', tpl.split('<script>/*GAME*/</script>').join('<script>' + js + '</script>'));
console.log('index.html', (fs.statSync('index.html').size / 1024).toFixed(0) + ' KB');
