// Keeps the game from ever burying the machine it runs on.
//  - one picture at a time: the next is not asked for until the graphics chip has finished the last
//  - it starts small and only grows when the chip has room to spare
//  - one copy at a time: a second window switches the first one off
//  - nothing is drawn while nobody is looking
//  - a black box writes down what was going on, so a crash can be read afterwards
import { load, store } from './save.js'; import { ui } from './ui.js'; import { snd } from './audio/audio.js';
export const BOT = !!navigator.webdriver, SOFT = /swiftshader|llvmpipe|software|basic render/i;
export const chip = () => { try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return ''; const x = g.getExtension('WEBGL_debug_renderer_info'), n = String(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'unknown'); g.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } };
const old = load('box', null); export const lastCrash = old && !old.ok ? old : null;
export class Guard {
  constructor(G) { this.G = G; this.gl = G.E.r.getContext(); this.ms = 0; this.slow = 0; this.good = 0; this.step = 0; this.me = Math.random().toString(36).slice(2); this.hub = !!document.documentElement.dataset.hub;
    store('live', this.me); addEventListener('storage', e => { if (e.key === 'olw.live' && e.newValue && JSON.parse(e.newValue) !== this.me && !G.gone) G.replaced(); });
    this.t = setInterval(() => this.note(), 1000); addEventListener('pagehide', () => this.close()); this.note(); }
  note() { const G = this.G, i = G.E.r.info; if (G.gone || G.dead) return; store('box', { at: new Date().toISOString().slice(0, 19), up: performance.now() / 1000 | 0, gpu: this.name, tier: G.tier, px: G.E.W + 'x' + G.E.H, ch: G.ch, cp: G.cp?.name, st: G.busy ? 'loading' : G.scene ? 'scene' : G.state, ms: +this.ms.toFixed(1), worst: this.worst | 0, fps: G.fps | 0, geo: i.memory.geometries, tex: i.memory.textures, prog: i.programs?.length, heap: performance.memory ? performance.memory.usedJSHeapSize / 1048576 | 0 : 0, small: SMALL ? 1 : 0 }); this.worst = 0; }
  close(why) { clearInterval(this.t); const b = load('box', {}); b.ok = why ? 0 : 1; if (why) b.why = why; store('box', b); }
  // may another picture be asked for?
  free(now) { const s = this.s; if (!s) return true; const gl = this.gl, st = gl.getSyncParameter(s, gl.SYNC_STATUS); if (st !== gl.SIGNALED) { if (now - this.t0 > (this.sentN > 8 ? 5000 : 30000)) this.G.lost('stuck'); return false; } this.done(now); return true; }
  done(now) { this.gl.deleteSync(this.s); this.s = null; const d = now - this.t0; this.ms += (d - this.ms) * .12; this.worst = Math.max(this.worst || 0, d); if (this.G.busy || this.rest-- > 0) return; const G = this.G, E = G.E, q = E.q; if (d > 70) { this.good = 0; if (++this.slow > 8) { this.slow = 0; this.rest = 20; this.ease(); } } else { this.slow = Math.max(0, this.slow - .5); if (this.grow && d < 21) { if (++this.good > 14) { this.good = 0; this.rest = 8; q.scale = Math.min(this.full, q.scale + this.full * .25); if (q.scale >= this.full * .99) this.grow = 0; G.size(); } } else this.good = 0; } }
  // too slow for this machine: give something up straight away
  ease() { const G = this.G, q = G.E.q; this.grow = 0; if (q.scale > this.full * .5) q.scale = Math.max(this.full * .5, q.scale * .72); else if (q.msaa || q.ao || q.vol || q.mir) { q.msaa = 0; q.ao = 0; q.vol = 0; q.mir = 0; } else { G.E.noSoft = 1; if (G.tier !== 'low') G.tooMuch(); } G.size(); }
  // start small after every load
  begin() { this.sentN = 0; const q = this.G.E.q; this.full ||= q.scale; if (BOT) return; q.scale = this.full * .5; this.grow = 1; this.good = 0; this.rest = 3; }
  sent(now) { const gl = this.gl; if (this.s) return; this.s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); this.t0 = now; this.sentN = (this.sentN || 0) + 1; gl.flush(); }
}
// nothing touches the graphics chip until somebody presses the button
export const gate = async () => { if (BOT && !/#gate|&gate/.test(location.hash)) return; const hub = document.documentElement.dataset.hub, again = load('resume', 0); let n = ''; const c = lastCrash, tell = c ? `<div style="margin-top:1.6em;font:500 13px/1.5 ui-monospace,monospace;color:#bfa77e;user-select:text;-webkit-user-select:text;max-width:44em">The game stopped suddenly last time. A photo of this line helps to fix it:<br>${JSON.stringify(c).replace(/[{}"<>]/g, '').replaceAll(',', ' &middot; ')}</div>` : ''; const show = (h, b) => new Promise(go => { ui.loadE.innerHTML = `<div style="text-align:center;padding:0 6vw;line-height:1.3;pointer-events:auto">${h}<br><button style="margin-top:.7em;font:600 clamp(18px,3vh,28px) Fredoka;color:#1a0f08;background:#f2c879;border:0;border-radius:2em;padding:.5em 1.6em;cursor:pointer">${b}</button>${tell}</div>`; const e = ui.loadE.querySelector('button'); e.onclick = () => { snd.start(); ui.loadE.innerHTML = '<div><i></i><span>gathering crumbs</span></div>'; go(); }; e.focus(); });
  if (!hub && !again || c) await show('One Last Wheel', 'Play'); await new Promise(r => setTimeout(r, 30)); n = chip(); Guard.prototype.name = n;
  if (!n) throw new Error('no3d'); if (SOFT.test(n)) { await show('The browser is drawing 3D without the graphics chip.<div style="font:500 18px/1.5 Fredoka;max-width:32em;margin:.6em auto 0">That makes any 3D game slow and the whole computer hot.<br>In Chrome: Settings, System, switch on graphics acceleration, then quit Chrome completely and open it again.</div>', 'Play anyway, lightest'); return 'soft'; } };
