// node tools/sfx.mjs : reads src/audio/sfx/*.mp3 and writes the list the game loads. Every build does this by itself
import fs from 'fs'; const D = new URL('../src/audio/sfx/', import.meta.url);
export const list = () => { const f = fs.readdirSync(D).filter(n => /^[a-z0-9_]+_\d+\.mp3$/.test(n)).sort(), t = f.map((n, i) => `import f${i} from './${n}';`).join('\n') + `\nexport default [${f.map((n, i) => `['${n.replace(/_\d+\.mp3$/, '')}', f${i}]`).join(', ')}];\n`, p = new URL('index.js', D); if (fs.readFileSync(p, 'utf8') !== t) fs.writeFileSync(p, t); return f.length; };
if (process.argv[1]?.endsWith('sfx.mjs')) console.log(list(), 'recordings');
