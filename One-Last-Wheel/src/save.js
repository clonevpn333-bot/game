const mem = {}; let ok = true; try { localStorage.setItem('olw.t', '1'); localStorage.removeItem('olw.t'); } catch { ok = false; }
export const load = (k, d) => { try { const s = ok ? localStorage.getItem('olw.' + k) : mem[k]; return s == null ? d : JSON.parse(s); } catch { return d; } }, store = (k, v) => { const s = JSON.stringify(v); mem[k] = s; if (ok) try { localStorage.setItem('olw.' + k, s); } catch { } };
export const DEF = { quality: 'auto', music: .8, sfx: .9, motion: 1, steady: 1, invert: 0, look: 1, rumble: 1, hints: 1, trail: 0, words: 1, flash: 1, cap60: 1 };
export const set = { ...DEF, ...load('set', {}) }; const subs = []; export const onSet = f => subs.push(f), change = (k, v) => { set[k] = v; store('set', set); subs.forEach(f => f(k, v)); };
