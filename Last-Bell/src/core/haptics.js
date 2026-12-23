// Feel for controllers. Any pad gets body rumble; a DualSense linked over WebHID also gets adaptive triggers and its light bar.
import { settings, onSetting } from './save.js'; import { input } from './input.js'; import { clamp, sat } from './math.js';
const SONY = 0x054c, MODELS = [0x0ce6, 0x0df2], CRC = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export const crc32 = (seed, a) => { let c = ~0; for (const b of [...seed, ...a]) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
// Trigger programs, 11 bytes each. Strengths 1..8, positions 0..9 along the pull
export const TR = {
  off: () => [5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  resist(from, k) { k = Math.round(k); if (k < 1) return TR.off(); let z = 0, f = 0; for (let i = from; i < 10; i++) { z |= 1 << i; f += (Math.min(8, k) - 1) * 2 ** (3 * i); } return [0x21, z & 255, z >> 8, f % 256, (f / 256 | 0) & 255, Math.floor(f / 65536) & 255, Math.floor(f / 16777216) & 255, 0, 0, 0, 0]; },
  // Separate clicks along the pull with nothing in between: {zone: strength}
  steps(o) { let z = 0, f = 0; for (const i in o) { const k = clamp(Math.round(o[i]), 0, 8); if (!k) continue; z |= 1 << i; f += (k - 1) * 2 ** (3 * i); } if (!z) return TR.off(); return [0x21, z & 255, z >> 8, f % 256, Math.floor(f / 256) & 255, Math.floor(f / 65536) & 255, Math.floor(f / 16777216) & 255, 0, 0, 0, 0]; },
  buzz(from, k, hz) { k = Math.round(k); if (k < 1) return TR.off(); const r = TR.resist(from, k); r[0] = 0x26; r[9] = clamp(Math.round(hz), 1, 255); return r; }
};
// Body patterns as [milliseconds, heavy motor, sharp motor]. Hard edges and real gaps are what make them read as crisp
export const PAT = {
  tick: [[16, 0, .55]], shift: [[18, .12, .75]], pop: [[26, .75, 1], [34, 0, 0], [18, .15, .85]], burble: [[18, .2, .8], [42, 0, 0], [16, 0, .6], [30, 0, 0], [16, .1, .7]],
  boost: [[60, 1, 1], [28, 0, 0], [30, .7, .9], [30, 0, 0], [26, .45, .7], [34, 0, 0], [22, .2, .5]], tier: [[20, 0, .8], [30, 0, 0], [20, .3, 1]], land: [[46, .9, .35], [30, 0, 0], [18, .2, .3]], hit: [[52, 1, .8], [26, 0, 0], [26, .5, .6]], go: [[70, .8, 1]]
};
export const isSony = p => !!p && /054c|dualsense|dualshock|wireless controller/i.test(p.id); const isDS = p => !!p && /0ce6|0df2|dualsense/i.test(p.id);
class Haptics {
  constructor() { this.devs = []; this.ch = new Map(); this.acc = 0; this.fns = new Set(); if (this.can) { navigator.hid.getDevices().then(l => l.forEach(d => this.open(d))).catch(() => { }); navigator.hid.addEventListener('connect', e => this.open(e.device)); navigator.hid.addEventListener('disconnect', e => { this.devs = this.devs.filter(d => d.dev !== e.device); this.tell(); }); } onSetting(k => { if (k === 'rumble' || k === 'triggers') this.quiet(); }); addEventListener('pagehide', () => this.quiet()); }
  get can() { return typeof navigator !== 'undefined' && !!navigator.hid; } get linked() { return this.devs.length; } tell() { this.fns.forEach(f => f()); }
  // Must be called from a click: the browser shows its own device list
  async link() { if (!this.can) return false; try { const l = await navigator.hid.requestDevice({ filters: MODELS.map(productId => ({ vendorId: SONY, productId })) }); for (const d of l) await this.open(d); } catch { } return !!this.devs.length; }
  async open(dev) { if (dev.vendorId !== SONY || !MODELS.includes(dev.productId) || this.devs.some(d => d.dev === dev)) return; if (!dev.collections.some(c => (c.outputReports || []).length)) return; try { if (!dev.opened) await dev.open(); } catch { return; } const usb = dev.collections.some(c => (c.outputReports || []).some(r => r.reportId === 2)); this.devs.push({ dev, usb, seq: 0, busy: false }); this.tell(); }
  // One 47-byte state block, wrapped for cable or Bluetooth
  static block({ s = 0, w = 0, r2 = TR.off(), l2 = TR.off(), rgb = [0, 0, 0] }) { const b = new Uint8Array(47); b[0] = 0x0f; b[1] = 0x04 | 0x10; b[2] = w * 255; b[3] = s * 255; b.set(r2, 10); b.set(l2, 21); b[38] = 0x02; b[41] = 0x02; b[42] = 0; b[43] = 0x04; b[44] = rgb[0]; b[45] = rgb[1]; b[46] = rgb[2]; return b; }
  static wrap(block, seq) { const p = new Uint8Array(77); p[0] = (seq & 15) << 4; p[1] = 0x10; p.set(block, 2); const c = crc32([0xa2, 0x31], p.subarray(0, 73)); p[73] = c & 255; p[74] = c >>> 8 & 255; p[75] = c >>> 16 & 255; p[76] = c >>> 24; return p; }
  send(d, st) { if (d.busy) return; d.busy = true; const b = Haptics.block(st); (d.usb ? d.dev.sendReport(2, b) : d.dev.sendReport(0x31, Haptics.wrap(b, d.seq++))).catch(() => { }).finally(() => d.busy = false); }
  hidFor(pad) { if (!isDS(pad)) return null; const i = input.pads().filter(isDS).findIndex(p => p.index === pad.index); return this.devs[i] || null; }
  chan(i) { let c = this.ch.get(i); if (!c) this.ch.set(i, c = { q: [], bs: 0, bw: 0, kick: 0, kickHz: 0, rgb: [30, 30, 40], on: false, last: '' }); return c; }
  // Play a pattern now, k scales its strength
  play(i, pat, k = 1) { if (i == null) return; const c = this.chan(i); if (c.q.length > 5) c.q.shift(); c.q.push({ p: PAT[pat] || pat, n: 0, t: 0, k }); }
  hit(i, k, sharp = .6) { this.play(i, [[28 + k * 34, sat(k), sat(k * sharp)]]); }
  kick(i, k, hz = 28, t = .09) { if (i == null) return; const c = this.chan(i); c.kick = t; c.kickK = k; c.kickHz = hz; }
  // Steady state for this frame: base rumble, trigger programs, light
  feel(i, o) { if (i != null) Object.assign(this.chan(i), o, { on: true }); }
  tick(dt) {
    for (const [i, c] of this.ch) {
      let s = c.on ? c.bs : 0, w = c.on ? c.bw : 0; c.q = c.q.filter(e => { const p = e.p[e.n]; if (!p) return false; s = Math.max(s, p[1] * e.k); w = Math.max(w, p[2] * e.k); e.t += dt * 1000; if (e.t >= p[0] - 6) { e.t = 0; e.n++; } return true; }); c.kick = Math.max(0, c.kick - dt); c.gap = (c.gap || 0) + dt;
      const pad = input.pads().find(p => p.index === i); if (!pad) { this.ch.delete(i); continue; } const R = settings.rumble ? 1 : 0; s = sat(s) * R; w = sat(w) * R; const d = this.hidFor(pad);
      if (d) { const T = settings.triggers && c.on, r2 = !T ? TR.off() : c.kick > 0 ? TR.buzz(0, c.kickK, c.kickHz) : c.r2 || TR.off(), l2 = T && c.l2 || TR.off(), a = (s * 40 | 0) + ',' + (w * 40 | 0) + r2 + l2, key = a + c.rgb; if (!d.busy && (a !== c.last || key !== c.lastK && c.gap > .06 || c.gap > .4)) { c.last = a; c.lastK = key; c.gap = 0; this.send(d, { s, w, r2, l2, rgb: c.rgb }); } }
      else { const v = pad.vibrationActuator, a = (s * 20 | 0) + ',' + (w * 20 | 0); if (v?.playEffect && (a !== c.last || a !== '0,0' && c.gap > .06)) { c.last = a; c.gap = 0; v.playEffect(v.type || 'dual-rumble', { duration: s || w ? 90 : 0, startDelay: 0, strongMagnitude: s, weakMagnitude: w }).catch?.(() => { }); } }
      if (!c.on && !c.q.length && c.last.startsWith('0,0')) this.ch.delete(i); c.on = false; }
  }
  quiet() { for (const d of this.devs) { d.busy = false; this.send(d, { rgb: [20, 20, 28] }); } for (const p of input.pads()) p.vibrationActuator?.reset?.()?.catch?.(() => { }); this.ch.clear(); }
}
export const haptics = new Haptics(); export { Haptics };
