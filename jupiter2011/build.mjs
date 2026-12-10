import * as esbuild from 'esbuild';
import fs from 'fs';
// evidence photos: every image in src/assets/evidence becomes a data URL, keyed by file name (see IMAGE_PROMPTS.md)
const evidencePlugin = { name: 'evidence', setup(b) {
  b.onResolve({ filter: /^evidence-images$/ }, () => ({ path: 'evidence-images', namespace: 'ev' }));
  b.onLoad({ filter: /.*/, namespace: 'ev' }, () => {
    const dir = 'src/assets/evidence', out = {};
    if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) {
      const m = f.match(/^(.+)\.(jpe?g|png|webp)$/i); if (!m) continue;
      const ext = m[2].toLowerCase(), mime = ext === 'jpg' ? 'jpeg' : ext;
      out[m[1]] = `data:image/${mime};base64,` + fs.readFileSync(`${dir}/${f}`).toString('base64');
    }
    console.log('evidence photos:', Object.keys(out).length);
    return { contents: 'export default ' + JSON.stringify(out), loader: 'js' };
  });
} };
const r = await esbuild.build({ plugins: [evidencePlugin], entryPoints: ['src/main.js'], bundle: true, minify: !process.env.DEBUG, format: 'iife', write: false, target: 'es2020', legalComments: 'none', banner: { js: "window.__SRC='<!DOCTYPE html>\\n'+document.documentElement.outerHTML;" }, loader: { '.ogg': 'base64' } });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const tpl = fs.readFileSync('src/index.template.html', 'utf8');
if (!tpl.includes('<script>/*GAME*/</script>')) throw new Error('marker missing');
fs.writeFileSync('index.html', tpl.split('<script>/*GAME*/</script>').join('<script>' + js + '</script>'));
console.log('index.html', (fs.statSync('index.html').size / 1024).toFixed(0) + ' KB');
