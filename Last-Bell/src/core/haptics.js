// Feel for controllers. Any pad gets body rumble; a DualSense linked over WebHID also gets adaptive triggers and its light bar.
import { settings, onSetting } from './save.js'; import { input } from './input.js'; import { clamp, sat } from './math.js';
const SONY = 0x054c, MODELS = [0x0ce6, 0x0df2], CRC = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export const crc32 = (seed, a) => { let c = ~0; for (const b of [...seed, ...a]) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
// Trigger programs, 11 bytes each. Strengths 1..8, positions 0..9 along the pull
export const TR = {
  off: () => [5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  resist(from, k) { k = Math.round(k); if (k < 1) return TR.off(); let z = 0, f = 0; for (let i = from; i < 10; i++) { z |= 1 << i; f += (Math.min(8, k) - 1) * 2 ** (3 * i); } return [0x21, z & 255, z >> 8, f % 256, (f / 256 | 0) & 255, Math.floor(f / 65536) & 255, Math.floor(f / 16777216) & 255, 0, 0, 0, 0]; },
  buzz(from, k, hz) { k = Math.round(k); if (k < 1) return TR.off(); const r = TR.resist(from, k); r[0] = 0x26; r[9] = clamp(Math.round(hz), 1, 255); return r; }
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
  chan(i) { let c = this.ch.get(i); if (!c) this.ch.set(i, c = { s: 0, w: 0, bs: 0, bw: 0, kick: 0, kickHz: 0, rgb: [30, 30, 40], on: false }); return c; }
  hit(i, k, sharp = .6) { if (i == null) return; const c = this.chan(i); c.s = Math.max(c.s, sat(k)); c.w = Math.max(c.w, sat(k * sharp)); }
  kick(i, k, hz = 28, t = .09) { if (i == null) return; const c = this.chan(i); c.kick = t; c.kickK = k; c.kickHz = hz; }
  // Steady state for this frame: base rumble, trigger programs, light
  feel(i, o) { if (i != null) Object.assign(this.chan(i), o, { on: true }); }
  tick(dt) {
    this.acc += dt; const due = this.acc >= .034; for (const [i, c] of this.ch) { c.s *= Math.exp(-7 * dt); c.w *= Math.exp(-10 * dt); c.kick = Math.max(0, c.kick - dt); if (!due) continue; const pad = input.pads().find(p => p.index === i); if (!pad) { this.ch.delete(i); continue; } const R = settings.rumble ? 1 : 0, s = sat(c.s + (c.on ? c.bs : 0)) * R, w = sat(c.w + (c.on ? c.bw : 0)) * R, d = this.hidFor(pad);
      if (d) { const T = settings.triggers && c.on; this.send(d, { s, w, r2: !T ? TR.off() : c.kick > 0 ? TR.buzz(0, c.kickK, c.kickHz) : c.r2 || TR.off(), l2: T && c.l2 || TR.off(), rgb: c.rgb }); }
      else { const v = pad.vibrationActuator; if (v?.playEffect && (s > .02 || w > .02 || c.live)) { c.live = s > .02 || w > .02; v.playEffect(v.type || 'dual-rumble', { duration: c.live ? 90 : 0, startDelay: 0, strongMagnitude: s, weakMagnitude: w }).catch?.(() => { }); } }
      if (!c.on && s < .02 && w < .02) this.ch.delete(i); c.on = false; }
    if (due) this.acc = 0;
  }
  quiet() { for (const d of this.devs) { d.busy = false; this.send(d, { rgb: [20, 20, 28] }); } for (const p of input.pads()) p.vibrationActuator?.reset?.()?.catch?.(() => { }); this.ch.clear(); }
}
export const haptics = new Haptics(); export { Haptics };
