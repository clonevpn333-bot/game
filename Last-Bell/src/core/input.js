// Keyboard and gamepad to named actions. Games register action maps; menus listen for nav events.
import { Store } from './save.js'; import { clamp, sat } from './math.js';
const store = new Store('hub');
export const LAYOUTS = {
  solo: { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], drift: ['Space'], boost: ['ShiftLeft', 'ShiftRight', 'KeyJ'], brace: ['KeyE'], sw: ['KeyF'], recover: ['KeyR'], cam: ['KeyC'], look: ['KeyQ'], horn: ['KeyH'] },
  duo1: { up: [], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], drift: ['KeyW'], boost: ['KeyQ'], brace: ['KeyE'], sw: ['KeyF'], recover: ['KeyR'], cam: ['KeyC'], look: [], horn: ['KeyX'] },
  duo2: { up: [], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], drift: ['ArrowUp'], boost: ['Slash', 'Numpad1'], brace: ['Period', 'Numpad2'], sw: ['Comma', 'Numpad3'], recover: ['Enter'], cam: ['KeyP'], look: [], horn: ['KeyM'] },
  pad: { up: ['b7'], down: ['b6'], drift: ['b0'], brace: ['b1'], boost: ['b2'], sw: ['b3'], look: ['b4'], horn: ['b5'], recover: ['b8'], cam: ['b11'], pause: ['b9'] }
};
export const ACTIONS = { up: 'Throttle', down: 'Brake', left: 'Steer left', right: 'Steer right', drift: 'Drift', boost: 'Boost', brace: 'Brace', sw: 'Route switch', recover: 'Recover', cam: 'Camera', look: 'Look back', horn: 'Horn' };
const NICE = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'SPACE', ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT', Slash: '/', Period: '.', Comma: ',', Enter: 'ENTER', b0: 'A', b1: 'B', b2: 'X', b3: 'Y', b4: 'LB', b5: 'RB', b6: 'LT', b7: 'RT', b8: 'BACK', b9: 'START', b10: 'LS', b11: 'RS' };
const PS = { b0: '✕', b1: '○', b2: '□', b3: '△', b4: 'L1', b5: 'R1', b6: 'L2', b7: 'R2', b8: 'CREATE', b9: 'OPTIONS', b10: 'L3', b11: 'R3', b17: 'TOUCHPAD' }; let sony = false;
export const keyName = c => sony && PS[c] ? PS[c] :  !c ? '—' : NICE[c] || c.replace(/^Key|^Digit/, '').replace('Numpad', 'NUM ');
const GAMEKEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash', 'Tab']);
class Input {
  constructor() {
    this.down = new Set(); this.hit = new Set(); this.maps = store.get('keys', {}); this.nav = new Set(); this.capture = null; this.lastPad = -1; this.lost = new Set(); this.rep = {}; this.playing = false; this.kind = 'key'; this.anyFns = new Set(); this.padFns = new Set();
    addEventListener('keydown', e => { this.kind = 'key'; if (this.capture) { e.preventDefault(); const f = this.capture; this.capture = null; f(e.code === 'Escape' ? null : e.code); return; } if (e.metaKey || e.ctrlKey || e.altKey) return; const t = e.target; if (t && (t.tagName === 'INPUT' && t.type === 'text')) { if (e.code !== 'Escape' && e.code !== 'Enter') return; } if (GAMEKEYS.has(e.code)) e.preventDefault(); if (!e.repeat) { this.down.add(e.code); this.hit.add(e.code); } this.anyFns.forEach(f => f()); const n = this.navOf(e.code); if (n && !(e.repeat && (n === 'ok' || n === 'back'))) { if (this.emitNav(n, e)) e.preventDefault(); } });
    addEventListener('keyup', e => this.down.delete(e.code)); addEventListener('blur', () => { this.down.clear(); }); addEventListener('pointerdown', () => { this.kind = 'mouse'; this.anyFns.forEach(f => f()); });
    addEventListener('gamepaddisconnected', e => { this.padFns.forEach(f => f('off', e.gamepad.index)); }); addEventListener('gamepadconnected', e => { sony = /054c|dualsense|dualshock|wireless controller/i.test(e.gamepad.id); this.padFns.forEach(f => f('on', e.gamepad.index)); }); this.padPrev = {};
  }
  navOf(c) { if (this.playing && c !== 'Escape') return null; return { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'ok', Space: 'ok', Escape: 'back', Backspace: 'back', KeyQ: 'prev', KeyE: 'next' }[c]; }
  onNav(f) { this.nav.add(f); return () => this.nav.delete(f); }
  emitNav(n, e) { const l = [...this.nav]; return l.length ? l[l.length - 1](n, e) !== false : false; }
  map(layout) { return { ...LAYOUTS[layout], ...(this.maps[layout] || {}) }; }
  bind(layout, act, code) { const m = this.maps[layout] || (this.maps[layout] = {}); for (const a in this.map(layout)) if (this.map(layout)[a].includes(code)) m[a] = this.map(layout)[a].filter(x => x !== code); m[act] = [code]; store.set('keys', this.maps); }
  resetKeys() { this.maps = {}; store.set('keys', this.maps); }
  pads() { return [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected); }
  name(layout, act) { return keyName(this.map(layout)[act]?.[0]); }
  // Called once per frame
  poll(dt) { for (const p of this.pads()) { const pr = this.padPrev[p.index] || (this.padPrev[p.index] = {}), B = i => !!p.buttons[i]?.pressed, x = p.axes[0] || 0, y = p.axes[1] || 0; const st = { up: B(12) || y < -.6, down: B(13) || y > .6, left: B(14) || x < -.6, right: B(15) || x > .6, ok: B(0), back: B(1), prev: B(4), next: B(5), start: B(9) }; if (p.buttons.some(b => b.pressed)) { this.kind = 'pad'; this.lastPad = p.index; sony = /054c|dualsense|dualshock|wireless controller/i.test(p.id); this.anyFns.forEach(f => f()); if (this.capturePad) { const i = p.buttons.findIndex(b => b.pressed); if (!pr.any) { const f = this.capturePad; this.capturePad = null; f('b' + i); } } } pr.any = p.buttons.some(b => b.pressed); for (const k in st) { const was = pr[k]; if (st[k]) { pr[k] = (was || 0) + dt; const rep = was > .38 && Math.floor((was - .38) / .11) !== Math.floor((pr[k] - .38) / .11); if (!was || rep && k !== 'ok' && k !== 'back' && k !== 'start') { if (k === 'start') this.playing ? this.emitNav('back') : this.emitNav('ok'); else if (!this.playing) this.emitNav(k); } } else pr[k] = 0; } } }
  endFrame() { this.hit.clear(); }
}
export const input = new Input();
// One seat at the wheel. src: {layout, pad}  pad = index | 'any' | -1
export class Seat {
  constructor(src) { this.src = src; this.steer = 0; this.edge = {}; this.prev = {}; this.usingPad = false; }
  read(dt, speed, auto) {
    const m = this.src.layout ? input.map(this.src.layout) : null, D = input.down, o = this.out || (this.out = {}); let st = 0, thr = 0, brk = 0; const on = {}; for (const a in ACTIONS) on[a] = m ? m[a]?.some(k => D.has(k)) : false;
    st = (on.right ? 1 : 0) - (on.left ? 1 : 0); thr = on.up ? 1 : 0; brk = on.down ? 1 : 0; let ana = null; const pads = input.pads(), pd = this.src.pad === 'any' ? pads.find(p => p.index === input.lastPad) || pads[0] : pads.find(p => p.index === this.src.pad); this.pad = pd ? pd.index : null; this.padLost = typeof this.src.pad === 'number' && this.src.pad >= 0 && !pd;
    if (pd) { const pm = input.map('pad'), v = a => Math.max(0, ...(pm[a] || []).map(b => pd.buttons[+b.slice(1)]?.value || 0)); let x = pd.axes[0] || 0; const dz = .14; x = Math.abs(x) < dz ? 0 : Math.sign(x) * ((Math.abs(x) - dz) / (1 - dz)) ** 1.55; if (pd.buttons[14]?.pressed) x = -1; if (pd.buttons[15]?.pressed) x = 1; if (x) { ana = x; this.usingPad = true; } else if (st) this.usingPad = false; else if (this.usingPad) ana = 0; const a = v('up'), b = v('down'); if (a > .04 || b > .04) this.usingPad = true; thr = Math.max(thr, a); brk = Math.max(brk, b); for (const k of ['drift', 'boost', 'brace', 'sw', 'recover', 'cam', 'look', 'horn']) if (v(k) > .5) on[k] = true; } else this.usingPad = false;
    if (ana != null) this.steer += clamp(ana - this.steer, -18 * dt, 18 * dt); else { const back = st === 0 || Math.sign(st) !== Math.sign(this.steer), r = back ? 13 : 9.2 - 3.4 * sat(speed / 60); this.steer += clamp(st - this.steer, -r * dt, r * dt); }
    if (auto) thr = brk > .1 ? 0 : 1; o.steer = clamp(this.steer, -1, 1); o.throttle = thr; o.brake = brk; for (const k of ['drift', 'boost', 'brace', 'sw', 'recover', 'cam', 'look', 'horn']) { this.edge[k] = on[k] && !this.prev[k]; this.prev[k] = on[k]; o[k] = on[k] ? 1 : 0; } return o;
  }
  key(a) { return this.usingPad || !this.src.layout ? input.name('pad', a) : input.name(this.src.layout, a); }
}
