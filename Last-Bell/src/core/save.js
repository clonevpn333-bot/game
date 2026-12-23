// Local saves with a namespace per game. Falls back to memory when storage is blocked (private windows, some file:// setups).
const mem = new Map(); let ok = true; try { localStorage.setItem('lb.test', '1'); localStorage.removeItem('lb.test'); } catch { ok = false; }
export const persistent = () => ok;
export class Store {
  constructor(ns) { this.ns = 'lastbell.' + ns + '.'; }
  get(k, d) { try { const s = ok ? localStorage.getItem(this.ns + k) : mem.get(this.ns + k); return s == null ? d : JSON.parse(s); } catch { return d; } }
  set(k, v) { const s = JSON.stringify(v); if (!ok) { mem.set(this.ns + k, s); return false; } try { localStorage.setItem(this.ns + k, s); return true; } catch { mem.set(this.ns + k, s); return false; } }
  del(k) { mem.delete(this.ns + k); try { localStorage.removeItem(this.ns + k); } catch { } }
}
export const DEFAULTS = { music: .7, sfx: .85, engine: .75, quality: 'auto', units: 'km/h', auto: false, assist: 1, shake: true, motion: true, flash: true, cam: 0, split: 'auto', level: 1, hints: true, rumble: true, triggers: true };
const s = new Store('hub'); export const settings = { ...DEFAULTS, ...s.get('settings', {}) }; const subs = new Set();
export const setSetting = (k, v) => { settings[k] = v; s.set('settings', settings); subs.forEach(f => f(k, v)); }; export const onSetting = f => { subs.add(f); return () => subs.delete(f); };
