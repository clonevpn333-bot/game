// node tools/shot.mjs page.html out.png "js expr" [w h]  (js may be an array json of [file, expr])
import { chromium } from 'playwright'; import path from 'path';
const [page, out, expr, w = 1280, h = 720] = process.argv.slice(2); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[' + m.type() + ']', m.text().slice(0, 600)); }); p.on('pageerror', e => console.log('PAGEERROR', e.message, e.stack?.slice(0, 500)));
await p.goto('file://' + path.resolve(page)); await p.waitForTimeout(500); await p.evaluate(() => document.fonts.ready);
let list; try { list = JSON.parse(expr); } catch { list = [[out, expr]]; } for (const [f, e] of list) { const t = Date.now(); const r = await p.evaluate(e); if (f) await p.screenshot({ path: f.startsWith('/') ? f : path.join(path.dirname(out), f), timeout: 120000 }); console.log(f, r ?? '', Date.now() - t + 'ms'); } await b.close();
