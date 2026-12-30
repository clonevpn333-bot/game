import { G, clamp } from './core.js'; import { sfx } from './audio.js';
/* One menu for every counter, boss and garage in the city. Rows are rebuilt after each purchase so nothing on it can be stale. */
export const money = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
export const key = (p, k) => { const g = p.dev.glyph(k); return `<span class="key${p.dev.kind === 'pad' ? ' c' + (g.length < 2 ? ' ' + g : '') : ''}">${g}</span>`; };
export const pay = ($, f) => { if (G.cash < $) { sfx('bad'); return false; } G.cash -= $; sfx('buy'); f(); G.save(); return true; };
/* a row that costs money */
export const buy = (l, $, o) => ({ l, r: o.has ? (o.has === true ? 'Owned' : o.has) : money($), no: !!o.has || G.cash < $ || !!o.lock, d: o.lock || o.d, bars: o.bars, f: () => { if (o.has || o.lock) return sfx('bad'); pay($, o.f); } });
export class Menu {
  constructor(p, o) { Object.assign(this, o); this.i = 0; this.last = 0; this.age = 0; this.rep = 0; this.fill(p); sfx('ui'); }
  fill(p) { this.R = this.rows(p).filter(Boolean); this.S = this.R.filter(r => !r.h && !r.t); if (!this.S.length) { const r = { l: 'Leave', r: '', f: () => { p.menu = null; } }; this.R.push(r); this.S.push(r); } this.i = clamp(this.i, 0, this.S.length - 1); }
  step(p, dt) {
    const D = p.dev, y = Math.abs(D.mv[1]) > .5 ? Math.sign(D.mv[1]) : 0; this.age++; if (y !== this.last || (y && ++this.rep > 16)) { this.rep = y !== this.last ? 0 : 11; this.last = y; if (y) { this.i = (this.i + y + this.S.length) % this.S.length; sfx('tick', null, .5); } } if (p.wh) { this.i = clamp(this.i + p.wh, 0, this.S.length - 1); p.wh = 0; } if (this.spin && p.van) p.yaw += dt * .3;
    const r = this.S[this.i]; if (this.age > 6 && (p.tap.use || p.tap.jump || p.tap.fire)) { r.f?.(); if (p.menu === this) this.fill(p); p.useLk = G.t + .25; } else if (p.tap.reload && r.k) { r.k(); if (p.menu === this) this.fill(p); } else if (p.tap.crouch || p.tap.drop || p.tap.holster || this.at && p.pos.distanceTo(this.at) > 5 + (p.van ? 4 : 0)) { p.menu = this.back && !(this.at && p.pos.distanceTo(this.at) > 9) ? this.back(p) : null; p.useLk = G.t + .25; sfx('ui'); }
  }
  html(p) {
    let n = 0; const rows = this.R.map(r => r.h ? `<div class=h>${r.h}</div>` : r.t ? `<div class=t>${r.t}</div>` : `<div class="r${n++ === this.i ? ' on' : ''}${r.no ? ' no' : ''}"><span>${r.sw ? `<i class=sw style="background:${r.sw}"></i>` : ''}${r.l}</span><b>${r.r ?? ''}</b></div>`), cur = this.S[this.i], at = this.R.indexOf(cur), sm = p.hud?.vp.clientHeight < 520 ? 7 : 12, a = clamp(at - (sm >> 1), 0, Math.max(0, rows.length - sm));
    return `<div class=mh style="--k:${this.c || '#c4481f'}"><b>${this.n}</b><span>${this.sub?.(p) ?? ''}</span></div><div class=mc><span>${money(G.cash)}</span><span>${this.S.length > 1 ? `${this.i + 1} / ${this.S.length}` : ''}</span></div><div class=ml>${rows.slice(a, a + sm).join('')}</div>${cur.d || cur.bars ? `<div class=md>${cur.pic ? `<img src="${cur.pic}">` : ''}${cur.d || ''}${(cur.bars || []).map(([l, v, w]) => `<div class=mb><span>${l}</span><i><u style="width:${clamp(v * 100, 3, 100).toFixed(0)}%"></u>${w > v ? `<s style="left:${clamp(v * 100, 0, 100).toFixed(0)}%;width:${clamp((w - v) * 100, 0, 100).toFixed(0)}%"></s>` : ''}</i></div>`).join('')}</div>` : ''}<div class=mf>${key(p, 'use')}${cur.act || 'Select'}${cur.k ? key(p, 'reload') + cur.kn : ''}${key(p, 'drop')}${this.back ? 'Back' : 'Leave'}</div>`;
  }
}
