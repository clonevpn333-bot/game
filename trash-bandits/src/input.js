import { G, clamp } from './core.js';
/* Every player owns one device. A device answers move, look and named buttons, nothing else knows about hardware. */
const KBM = { sprint: ['ShiftLeft'], jump: ['Space'], crouch: ['KeyC', 'ControlLeft'], use: ['KeyE'], drop: ['KeyQ'], reload: ['KeyR'], rotL: ['KeyZ'], rotR: ['KeyX'], bomb: ['KeyG'], holster: ['KeyH'], ping: ['Mouse1'], sheet: ['KeyM'], wheel: ['Tab'], pause: ['Escape'], fire: ['Mouse0'], aim: ['Mouse2'], w1: ['Digit1'], w2: ['Digit2'], w3: ['Digit3'], w4: ['Digit4'], w5: ['Digit5'], next: [], prev: [], horn: ['KeyF'], mask: ['KeyT'] };
const KB2 = { sprint: ['ShiftRight'], jump: ['Slash'], crouch: ['Period'], use: ['Enter'], drop: ['Backspace'], reload: ['Quote'], rotL: ['BracketLeft'], rotR: ['BracketRight'], bomb: ['Equal'], holster: ['Minus'], ping: ['Backslash'], sheet: ['Digit7'], wheel: ['Digit6'], pause: [], fire: ['Semicolon'], aim: ['KeyP'], next: ['Digit0'], prev: ['Digit9'], horn: ['Comma'], mask: ['Digit8'] };
const PAD = { jump: 0, crouch: 1, use: 2, reload: 3, prev: 4, next: 5, aim: 6, fire: 7, sheet: 8, pause: 9, sprint: 10, ping: 11, bomb: 12, drop: 13, holster: 14, mask: 15 };
export const NAMES = [...Object.keys(KBM)];
const keys = new Set(), hit = new Set(); let mdx = 0, mdy = 0, wheel = 0; export const mouse = { locked: false };
export function initInput(el) {
  addEventListener('keydown', e => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; if (['Tab', 'Space', 'Backspace', 'Slash', 'Quote', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (!e.repeat) { keys.add(e.code); hit.add(e.code); } });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  addEventListener('mousedown', e => { if (!mouse.locked) return; keys.add('Mouse' + e.button); hit.add('Mouse' + e.button); }); addEventListener('mouseup', e => keys.delete('Mouse' + e.button));
  addEventListener('mousemove', e => { if (mouse.locked) { mdx += clamp(e.movementX, -250, 250); mdy += clamp(e.movementY, -250, 250); } });
  addEventListener('wheel', e => { wheel += Math.sign(e.deltaY); }, { passive: true }); addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('pointerlockchange', () => { mouse.locked = document.pointerLockElement === el; keys.delete('Mouse0'); mouse.onchange?.(mouse.locked); });
}
export class Device {
  constructor(kind, idx = 0) { this.kind = kind; this.idx = idx; this.b = {}; this.p = {}; this.up = {}; this.mv = [0, 0]; this.lk = [0, 0]; this.wh = 0; this.lock = new Set(); this.sens = 1; }
  get pad() { return this.kind === 'pad' ? navigator.getGamepads?.()[this.idx] : null; }
  poll(dt) {
    const was = this.b, now = {}; let mv = [0, 0], lk = [0, 0]; this.wh = 0; const inv = G.cfg.invert ? -1 : 1, S = (G.cfg.sens || 1);
    if (this.kind === 'bot') { for (const n of NAMES) now[n] = false; Object.assign(now, this.want || {}); mv = this.wmv || [0, 0]; lk = this.wlk || [0, 0]; this.wlk = [0, 0]; }
    else if (this.kind === 'pad') {
      const g = this.pad; if (g) {
        const dz = (x, y) => { const l = Math.hypot(x, y); if (l < .16) return [0, 0]; const k = Math.min(1, (l - .16) / .8) / l; return [x * k, y * k]; };
        mv = dz(g.axes[0], g.axes[1]); const r = dz(g.axes[2], g.axes[3]), m = Math.hypot(...r); this.ramp = m > .9 ? Math.min(1, (this.ramp || 0) + dt * 2.4) : 0; const k = (2.1 + 1.6 * this.ramp) * m * dt * S; lk = [r[0] * k, r[1] * k * .72 * inv];
        for (const n in PAD) { const bt = g.buttons[PAD[n]]; now[n] = !!bt && (bt.pressed || bt.value > .35); } this.trig = [g.buttons[6]?.value || 0, g.buttons[7]?.value || 0]; now.horn = now.reload;
      }
    } else {
      const map = this.kind === 'kbm' ? KBM : KB2, K = this.kind === 'kbm' ? ['KeyD', 'KeyA', 'KeyS', 'KeyW'] : ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'];
      for (const n in map) now[n] = map[n].some(c => keys.has(c) || hit.has(c));
      const ax = (a, b) => (keys.has(a) ? 1 : 0) - (keys.has(b) ? 1 : 0);
      if (this.kind === 'kbm') { mv = [ax(K[0], K[1]), ax(K[2], K[3])]; lk = [mdx * .0021 * S, mdy * .0021 * S * inv]; mdx = mdy = 0; this.wh = wheel; wheel = 0; }
      else { mv = [ax('KeyL', 'KeyJ') || 0, ax(K[2], K[3])]; const t = ax(K[0], K[1]); this.ramp = t ? Math.min(1, (this.ramp || 0) + dt * 3) : 0; lk = [t * (1.3 + 1.5 * this.ramp) * dt * S, ax('KeyK', 'KeyI') * 1.4 * dt * S * inv]; this.auto = true; }
      const l = Math.hypot(...mv); if (l > 1) mv = [mv[0] / l, mv[1] / l];
    }
    for (const n in now) { if (this.lock.has(n)) { if (!now[n]) this.lock.delete(n); now[n] = false; } this.p[n] = now[n] && !was[n]; this.up[n] = !now[n] && !!was[n]; }
    this.b = now; this.mv = mv; this.lk = lk;
  }
  /* after a menu, a trigger still held must be let go before it counts */
  neutral() { for (const n of NAMES) this.lock.add(n); }
  rumble(a, b, ms) { if (G.cfg.rumble === false) return; try { this.pad?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: a, weakMagnitude: b }); } catch { } }
  glyph(n) {
    if (this.kind === 'pad') return { use: 'X', drop: 'D-pad ↓', fire: 'RT', aim: 'LT', jump: 'A', crouch: 'B', reload: 'Y', bomb: 'D-pad ↑', holster: 'D-pad ←', sheet: 'View', wheel: 'LB', mask: 'D-pad →' }[n] || n;
    if (this.kind === 'kb2') return { use: 'Enter', drop: '⌫', fire: ';', aim: 'P', jump: '/', crouch: '.', reload: "'", bomb: '=', holster: '-', sheet: '7', wheel: '6', mask: '8' }[n] || n;
    return { use: 'E', drop: 'Q', fire: 'Click', aim: 'Right click', jump: 'Space', crouch: 'C', reload: 'R', bomb: 'G', holster: 'H', sheet: 'M', wheel: 'Tab', mask: 'T' }[n] || n;
  }
}
export const endInput = () => hit.clear(), anyInput = () => hit.size > 0 || Math.abs(mdx) + Math.abs(mdy) > 8;
export const anyKey = c => hit.has(c);
