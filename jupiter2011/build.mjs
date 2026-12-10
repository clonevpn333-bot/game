import * as esbuild from 'esbuild';
import fs from 'fs';
// evidence photos: every image in src/assets/evidence becomes a data URL, keyed by file name (see IMAGE_PROMPTS.md)
// image folders baked into the page as id -> data URL maps
const imgFolder = (name, dir) => ({ name, setup(b) {
  b.onResolve({ filter: new RegExp('^' + name + '$') }, () => ({ path: name, namespace: name }));
  b.onLoad({ filter: /.*/, namespace: name }, () => {
    const out = {};
    if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) {
      const m = f.match(/^(.+)\.(jpe?g|png|webp)$/i); if (!m) continue;
      const ext = m[2].toLowerCase(), mime = ext === 'jpg' ? 'jpeg' : ext;
      out[m[1]] = `data:image/${mime};base64,` + fs.readFileSync(`${dir}/${f}`).toString('base64');
    }
    console.log(name + ':', Object.keys(out).length);
    return { contents: 'export default ' + JSON.stringify(out), loader: 'js' };
  });
} });
const evidencePlugin = imgFolder('evidence-images', 'src/assets/evidence'), texturePlugin = imgFolder('texture-images', 'src/assets/textures');
const r = await esbuild.build({ plugins: [evidencePlugin, texturePlugin], entryPoints: ['src/main.js'], bundle: true, minify: !process.env.DEBUG, format: 'iife', write: false, target: 'es2020', legalComments: 'none', banner: { js: "window.__SRC='<!DOCTYPE html>\\n'+document.documentElement.outerHTML;" }, loader: { '.ogg': 'base64' } });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const tpl = fs.readFileSync('src/index.template.html', 'utf8');
if (!tpl.includes('<script>/*GAME*/</script>')) throw new Error('marker missing');
fs.writeFileSync('index.html', tpl.split('<script>/*GAME*/</script>').join('<script>' + js + '</script>'));
console.log('index.html', (fs.statSync('index.html').size / 1024).toFixed(0) + ' KB');
