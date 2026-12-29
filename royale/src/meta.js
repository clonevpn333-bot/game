// What a player keeps between matches: acorns, level, crew, trails and the day's quests. All of it on this computer only; nothing costs real money.
const store = v => { try { if (v === undefined) return JSON.parse(localStorage.getItem('snowdrop.me')); localStorage.setItem('snowdrop.me', JSON.stringify(v)); } catch { return null; } };
export const FREE = ['hero', 'juno', 'silas', 'pip', 'nova', 'moss', 'tinsel'];
export const NAMES = { hero: 'Rusty', juno: 'Juno', silas: 'Silas', pip: 'Pip', nova: 'Nova', moss: 'Moss', tinsel: 'Tinsel', stoker: 'Stoker', trooper: 'Trooper', porter: 'Porter', cracker: 'Captain Cracker', baron: 'Baron Cinder', rime: 'Duchess Rime' };
export const BG = { hero: '#4f9fe4', juno: '#e8a53a', silas: '#6a86b8', pip: '#e86a5c', nova: '#7a5fd0', moss: '#4fa06a', tinsel: '#d84a4a', stoker: '#c9762f', trooper: '#4a78c8', porter: '#c45a7a', cracker: '#3f7fd8', baron: '#d0522a', rime: '#58b4dc' };
export const TRAILS = { none: ['Plain air', '#8f86c8'], snow: ['Snowfall', '#dff1ff'], leaf: ['Leaf storm', '#ff9a3a'], ember: ['Hot embers', '#ff6a2c'], star: ['Stardust', '#c78bff'], gold: ['Gold rush', '#ffd23e'] };
// charms for a gun: name, colour behind it, and how to earn the ones that cannot be bought
export const TRINKET = { none: ['Nothing', '#8f86c8'], acorn: ['Lucky acorn', '#c98a4a'], bell: ['Brass bell', '#d8a93a'], duck: ['Rubber duck', '#4fa8e0'], lantern: ['Night lantern', '#6a5fd0'], dice: ['Loaded dice', '#d0506a'], skate: ['Tiny skateboard', '#4fa06a'], flame: ['Cinder crest', '#e0602a', 'Beat Cinder'], drum: ['Marching drum', '#3f7fd8', 'Beat Cracker'], ice: ['Rime shard', '#58b4dc', 'Beat Rime'], cup: ['Last one standing', '#ffb52e', 'Win a match'] };
const PRIZE = { baron: 'flame', cracker: 'drum', rime: 'ice', win: 'cup' };
export const PRICE = { 'k:dice': 200, 'k:bell': 250, 'k:duck': 300, 'k:skate': 350, 'k:lantern': 450,  stoker: 600, trooper: 600, porter: 600, cracker: 1500, baron: 1500, rime: 2000, 't:snow': 250, 't:leaf': 250, 't:ember': 350, 't:star': 500, 't:gold': 800 };
const POOL = [['chest', 'Open 4 chests', 4, 120], ['ko', 'Get 3 knockouts', 3, 150], ['dmg', 'Deal 400 damage', 400, 130], ['guard', 'Knock out 4 henchmen', 4, 150], ['build', 'Build 12 pieces', 12, 90], ['slide', 'Slide 8 times', 8, 80], ['smash', 'Break 20 things', 20, 80], ['top10', 'Finish in the top 10', 1, 140], ['boss', 'Beat a boss', 1, 300], ['heal', 'Heal 100 health', 100, 90], ['run', 'Run 1,200 metres', 1200, 80], ['wet', 'Splash through water 6 times', 6, 80], ['pad', 'Use a launch pad', 1, 80], ['sup', 'Open a supply crate', 1, 160]];
export const need = l => 300 + 80 * l; const day = () => { const d = new Date(); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };
export class Meta {
  constructor() { this.d = { coins: 200, xp: 0, lvl: 1, own: [], trail: 'none', tk: 'acorn', q: [], day: 0, ...(store() || {}) }; this.daily(); this.got = 0; this.gx = 0; this.fin = []; }
  save() { store(this.d); this.on?.(); }
  daily(more) { if (this.d.day === day() && !more && this.d.q.length) return; let s = (day() * 7919 + (more ? this.d.xp + 13 : 0)) % 2147483647 || 1; const R = () => (s = s * 16807 % 2147483647) / 2147483647, old = more ? this.d.q.map(q => q.k) : [], L = POOL.filter(q => !old.includes(q[0])); this.d.q = []; while (this.d.q.length < 3) { const [k, t, n, c] = L.splice(R() * L.length | 0, 1)[0]; this.d.q.push({ k, t, n, c, g: 0 }); } this.d.day = day(); this.save(); }
  owns(k) { return FREE.includes(k) || /^(t:none|k:none|k:acorn)$/.test(k) || this.d.own.includes(k); }
  buy(k) { const c = PRICE[k]; if (!c || this.owns(k) || this.d.coins < c) return false; this.d.coins -= c; this.d.own.push(k); this.save(); return true; }
  pay(c, x) { this.d.coins += c; this.got += c; this.gx += x; this.d.xp += x; while (this.d.xp >= need(this.d.lvl)) { this.d.xp -= need(this.d.lvl); this.d.lvl++; this.d.coins += 50; this.got += 50; this.up = this.d.lvl; } }
  // something happened that a quest may be counting
  count(k, n = 1) { for (const q of this.d.q) if (q.k === k && q.g < q.n) { q.g = Math.min(q.n, q.g + n); if (q.g >= q.n) { this.pay(q.c, 120); this.fin.push(q); this.done?.(q); } } }
  charm() { return this.d.tk !== 'none' && TRINKET[this.d.tk] && this.owns('k:' + this.d.tk) ? this.d.tk : null; }
  prize(w) { const k = PRIZE[w]; if (!k || this.owns('k:' + k)) return null; this.d.own.push('k:' + k); this.d.tk = k; this.save(); return k; }
  // the winner may unwrap something: nothing they own already, big names only when the small things are gone
  gift() { const L = Object.keys(PRICE).filter(k => !this.owns(k)), S = L.filter(k => PRICE[k] <= 600), P = S.length ? S : L; if (!P.length) return null; const k = P[Math.random() * P.length | 0]; this.d.own.push(k); this.save(); return k; }
  begin() { this.got = this.gx = 0; this.up = 0; this.fin = []; }
  end(place, kills, total) { const w = place === 1 ? 200 : place <= 5 ? 80 : place <= 10 ? 40 : 10; if (place <= 10) this.count('top10'); this.pay(w + kills * 15, 40 + kills * 25 + Math.round((total - place) / total * 160) + (place === 1 ? 150 : 0)); this.save(); return { c: this.got, x: this.gx, up: this.up }; }
}
