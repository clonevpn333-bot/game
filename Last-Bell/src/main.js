import { haptics } from './core/haptics.js';
import css1 from './games/breakline/ui/style.css'; import css2 from './hub/hub.css'; import css3 from './games/breakline/ui/garage.css';
import { Stage } from './games/breakline/render/stage.js'; import { Hub } from './hub/hub.js'; import { input } from './core/input.js'; import { audio, music } from './core/audio.js'; import { settings, onSetting, Store } from './core/save.js'; import { el } from './core/ui.js';
document.head.insertAdjacentHTML('beforeend', `<style>${css1}${css2}${css3}</style>`);
const root = el('<div id="app"><canvas id="gl"></canvas><div class="lay" id="ui"></div><svg width="0" height="0" style="position:absolute"><filter id="rough" x="-10%" y="-10%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter></svg></div>'); document.body.appendChild(root);
// ink extrusion for wordmarks
document.head.insertAdjacentHTML('beforeend', `<style>.wm b,.wm .gem{text-shadow:${Array.from({ length: 12 }, (_, i) => `${((i + 1) * .0072).toFixed(4)}em ${((i + 1) * .0078).toFixed(4)}em 0 #14130f`).join(',')}}</style>`);
class App {
  constructor() {
    this.ui = root.querySelector('#ui'); this.store = new Store('hub'); let st; try { st = this.stage = new Stage(root.querySelector('#gl'), 'standard'); } catch (e) { this.ui.innerHTML = '<div class="fly" style="margin:20vh auto;width:min(640px,90vw)"><h2>No 3D here</h2><p style="font-size:22px">Last Bell needs WebGL 2. Turn on hardware acceleration in this browser’s settings, or open the file in a recent Chrome, Edge, Firefox or Safari.</p></div>'; return; }
    const gl = st.r.getContext(), di = gl.getExtension('WEBGL_debug_renderer_info'), name = di ? gl.getParameter(di.UNMASKED_RENDERER_WEBGL) : ''; this.soft = /swiftshader|llvmpipe|software|basic render/i.test(name); this.autoQ = this.store.get('autoq2', this.soft ? 'low' : 'standard'); st.setQuality('high'); st.resize(innerWidth, innerHeight);
    addEventListener('resize', () => { clearTimeout(this.rz); this.rz = setTimeout(() => { st.resize(innerWidth, innerHeight); this.hub?.resize(); this.game?.resize(); }, 60); }); st.r.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; this.ui.appendChild(el('<div class="toast">The graphics driver reset. Reload the page to carry on.</div>')); });
    input.onNav((n) => this.game?.nav?.(n)); input.anyFns.add(() => { if (!this.woke) { this.woke = true; audio.start(); audio.whenReady(() => { if (music.pendId) music.play(...music.pendId); }); } }); onSetting(k => { if (k === 'quality' && this.game?.S) { this.stage.dyn = 1; } }); this.ft = []; this.hub = null; this.home(); this.last = performance.now(); requestAnimationFrame(this.loop);
  }
  quality() { return settings.quality === 'auto' ? this.autoQ : settings.quality; }
  home() { const s = this.game?.shelf || 0; this.game?.dispose(); this.game = null; this.busy = false; if (!this.hub) { this.stage.dyn = 1; this.stage.setQuality(this.soft ? 'standard' : 'high'); this.hub = new Hub(this, s); } else this.hub.scope.focus(this.hub.root.querySelector('.acts .btn')); music.play('hub', 2); }
  leaveHub() { this.hub?.dispose(); this.hub = null; }
  launch(g, intent) { this.game?.dispose(); this.game = g.mount(this, intent); }
  loop = (now) => {
    requestAnimationFrame(this.loop); if (this.lost) return;
    // one picture at a time: the next is not asked for until the graphics chip has finished the last. Nothing at all while nobody is looking
    const gl = this.stage.r.getContext(); if (this.sync) { if (gl.getSyncParameter(this.sync, gl.SYNC_STATUS) !== gl.SIGNALED) return; gl.deleteSync(this.sync); this.sync = null; } if (this.game?.covers) { this.last = now; this.game.frame(0); return; } if (!document.hasFocus() && !this.game) { this.last = now; if (this.idle++ > 3) return; } else this.idle = 0;
    const raw = (now - this.last) / 1000; this.last = now; const dt = Math.min(.1, Math.max(0, raw)); input.poll(dt); if (this.game) this.game.frame(dt); if (this.hub && !this.game?.covers) this.hub.frame(dt); haptics.tick(dt); input.endFrame(); this.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (this.game?.S && !this.game.S.paused && !this.busy) this.watch(raw);
  };
  // Auto quality: first trade resolution, then remember a lighter or richer preset for the next load
  watch(dt) { if (dt > .25 || settings.quality !== 'auto') return; const f = this.ft; f.push(dt); if (f.length < 90) return; const s = f.slice().sort((a, b) => a - b), med = s[45]; f.length = 0; const st = this.stage; if (med > .0215 && st.dyn > .76) { st.dyn = Math.max(.75, st.dyn - .09); st.resize(st.w, st.h); this.slow = (this.slow || 0) + 1; if (this.slow >= 3 && this.autoQ !== 'low') { this.autoQ = this.autoQ === 'high' ? 'standard' : 'low'; this.store.set('autoq2', this.autoQ); this.slow = 0; } } else if (med < .0125 && st.dyn >= 1 && this.autoQ === 'low' && !this.soft) { this.autoQ = 'standard'; this.store.set('autoq2', this.autoQ); } else if (med < .0125 && st.dyn < 1) { st.dyn = Math.min(1, st.dyn + .07); st.resize(st.w, st.h); } }
}
document.fonts.ready.then(() => Promise.all([document.fonts.load('40px Anton'), document.fonts.load('italic 900 40px "Barlow Condensed"')])).finally(() => { window.LB = new App(); window.LB.audio = audio; });
