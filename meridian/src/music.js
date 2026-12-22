// The orchestra. Every note here is a recording of a real instrument (Versilian Studios Chamber Orchestra 2 CE, public domain), played from themes written for this story.
// A cue is a theme, a way of playing it, and how hard. Bars are laid down one at a time, so the music can change its mind at the next beat without starting again.
import { A, Score, Orch, Save, clamp, lerp } from './core.js';
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);

/* ---------- the players ---------- */
export const Kit = { idx: null, buf: new Map(), ch: {}, live: 0, want: 0, have: 0 };
const bytes = async f => { if (window.PACK) return window.PACK('m/' + f).buffer; const r = await fetch('/assets/m/' + f); if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); };
// seating: [left to right, level, how much of the hall]
const SEAT = { vn: [-.55, .92, .5], va: [.12, .9, .5], vc: [.42, 1, .45], cb: [.6, 1.05, .4], sp: [-.15, .95, .4], vz: [-.45, .8, .45], cz: [.4, 1, .45], hn: [-.35, 1.02, .62], tp: [.25, .72, .55], tb: [.35, .85, .55], tu: [.5, .85, .5], fl: [-.12, .8, .55], ob: [.08, .72, .5], cl: [-.2, .8, .5], bn: [.18, .85, .5], hp: [-.7, 1, .5], pn: [.02, 1.3, .42], ti: [.15, 1.05, .55], tr: [.15, .8, .55], gl: [.45, .4, .6], cy: [.5, .55, .55], bd: [-.1, 1.1, .5], sn: [.3, .55, .5], sr: [.3, .45, .5], tg: [.5, .35, .6], wb: [.3, .5, .5] };
export async function loadKit(ctx = A.ctx) {
  if (Kit.want) return Kit.done; Kit.want = 1; return Kit.done = (async () => {
    const I = Kit.idx = JSON.parse(new TextDecoder().decode(await bytes('index.json'))); const first = ['pn', 'vc', 'va', 'vn', 'cb', 'hn', 'sp', 'ti', 'hp', 'bd', 'cy']; const all = [...first, ...Object.keys(I).filter(k => !first.includes(k))].flatMap(k => I[k].s.map(s => s.f)); Kit.n = all.length; let i = 0;
    await Promise.all([0, 1, 2, 3].map(async () => { while (i < all.length) { const f = all[i++]; try { Kit.buf.set(f, await ctx.decodeAudioData(await bytes(f))); Kit.have++; } catch (e) { console.warn('instrument', f, e.message); } } })); Orch.ready = Kit.have > 0;
  })();
}
export function hall(ctx, out) {   // a hall: early reflections, then a tail that darkens as it goes
  const L = 3.4, sr = ctx.sampleRate, b = ctx.createBuffer(2, sr * L | 0, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, k = clamp(.55 - t * .16, .06, 1); lp += ((Math.random() * 2 - 1) - lp) * k; d[i] = t < .018 ? 0 : lp * Math.pow(10, -3 * t / 2.7) * Math.min(1, (t - .018) * 30); } for (const [t, g] of [[.021, .5], [.033, .4], [.047, .34], [.061, .26], [.083, .2]]) d[(t + c * .004) * sr | 0] += g * (c ? -1 : 1) * 2; }
  const v = ctx.createConvolver(); v.buffer = b; const g = ctx.createGain(); g.gain.value = .9; v.connect(g); g.connect(out); return v;
}
export function setup(ctx = A.ctx, out = A.busM) {
  const lp = Kit.lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; lp.Q.value = .3; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -16; lim.ratio.value = 2.6; lim.attack.value = .02; lim.release.value = .35; const dk = Kit.duck = ctx.createGain(); dk.gain.value = 1; lp.connect(lim); lim.connect(dk); dk.connect(out); Kit.hall = hall(ctx, lp); Kit.bus = lp; Kit.ctx = ctx; Kit.dead = false;
}
function group() { const c = Kit.ctx, g = c.createGain(), w = c.createGain(); g.connect(Kit.bus); w.connect(Kit.hall); return { g, w, ch: {} }; }
const strip = (G, k) => G.ch[k] ||= (() => { const c = Kit.ctx, [p, l, w] = SEAT[k] || [0, 1, .5], n = c.createGain(), s = c.createGain(), pn = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (pn.pan) pn.pan.value = p; n.gain.value = l; s.gain.value = w; n.connect(pn); pn.connect(G.g); pn.connect(s); s.connect(G.w); return n; })();
const DARK = { vn: 1, va: 1, vc: 1, cb: 1, hn: .8, tp: 1, tb: .8, tu: .7, fl: 1.4, ob: 1.2, cl: 1.1, bn: .9, pn: 1.1, sp: 1.2 }; let rr = 0;
export const pickS = (k, m, v = .7, x) => { const I = Kit.idx?.[k]; if (!I) return null; let L = I.s; if (x) { L = L.filter(s => s.x === x); return L[rr++ % L.length] || I.s[0]; } if (m == null) return L[rr++ % L.length]; let b = null, bs = 99; for (const s of L) { const d = Math.abs(s.m - m) + (s.v < 1 ? (v > .5 ? 5 : 0) : (k === 'vn' && v < .42 ? 3 : 0)) + (k === 'sp' ? ((rr++ * 7) % 3) * .4 : 0); if (d < bs) { bs = d; b = s; } } return b; };
// one note: k instrument, m pitch, t when, d how long, v how hard 0..1; a attack, r release, sw how much it grows
export function note(G, k, m, t, d, v = .6, o = {}) {
  const c = Kit.ctx, s = pickS(k, m, v, o.x), b = s && Kit.buf.get(s.f); if (!b || Kit.live > 110) return; const I = Kit.idx[k], src = c.createBufferSource(), g = c.createGain(); src.buffer = b; const rate = (m == null ? 1 : Math.pow(2, (m - s.m) / 12 - (s.t || 0) / 1200)) * (o.rate || 1); src.playbackRate.value = rate; const rel = o.r ?? I.r, lev = Math.pow(clamp(v, .02, 1.2), 1.35) * (s.g || 1) * I.g * (o.g || 1);
  let end = t + d; if (s.l && I.sus) { src.loop = true; src.loopStart = s.l[0]; src.loopEnd = s.l[1]; } else end = Math.min(t + (s.d - .02) / rate, o.ring ? 1e9 : t + d + rel * .5); const at = o.a ?? (I.sus ? .05 + .09 * (1 - v) : .002), P = g.gain; P.setValueAtTime(0, t); const sw = o.sw || 0; if (sw) { P.linearRampToValueAtTime(lev * (1 - sw), t + at); P.linearRampToValueAtTime(lev, t + Math.max(at + .01, d * .62)); P.linearRampToValueAtTime(lev * (1 - sw * .5), Math.max(t + at + .02, end)); } else { P.linearRampToValueAtTime(lev, t + at); P.setValueAtTime(lev, Math.max(t + at, end)); } P.setTargetAtTime(0, Math.max(t + at, end), rel / 3.2);
  const dk = DARK[k]; let n = src; if (dk) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .2; f.frequency.value = Math.min(17000, (1500 + Math.pow(v, 1.6) * 14000) * dk + (m ? 440 * Math.pow(2, (m - 69) / 12) * 1.6 : 0)); src.connect(f); n = f; } n.connect(g); g.connect(strip(G, k)); src.start(t, s.o || 0); src.stop(end + rel * 1.6 + .05); Kit.live++; src.onended = () => { Kit.live--; g.disconnect(); };
}

/* ---------- harmony ---------- */
const RN = { i: 0, ii: 2, iii: 4, iv: 5, v: 7, vi: 9, vii: 11 }, CC = {};
export const chord = s => CC[s] ||= (() => { const m = /^(b|#)?([iv]+|[IV]+)(o|\+)?(M7|7|9|s4|s2|6)?$/.exec(s), l = m[2].toLowerCase(), r = (RN[l] + (m[1] === 'b' ? -1 : m[1] ? 1 : 0) + 12) % 12, x = m[4], t = m[3] === 'o' ? [0, 3, 6] : m[3] ? [0, 4, 8] : x === 's4' ? [0, 5, 7] : x === 's2' ? [0, 2, 7] : m[2] === l ? [0, 3, 7] : [0, 4, 7]; if (x === '7') t.push(10); if (x === 'M7') t.push(11); if (x === '9') t.push(14); if (x === '6') t.push(9); return { r, t: t.map(q => (r + q) % 12) }; })();
/* ---------- the themes. Pitches are semitones above the key note; _ is a rest ---------- */
const T = (key, meter, ch, mel) => ({ key, meter, ch: ch.split('|').map(b => b.trim().split(' ')), mel: mel.split('|').map(b => b.trim().split(' ').map(n => { const [p, d] = n.split(':'); return [p === '_' ? null : +p, +d]; })) });
export const TH = {
  // the craft: a call across the dark. It stops on a question every time until the last scene of the game.
  pod: T(50, 4, 'i|bVI|iv|i|bVI|bIII|iv|Vs4 V', '0:1 7:3|8:1 7:1 3:2|5:1 8:3|7:1 5:1 3:2|3:1 8:1 12:2|10:3 7:1|8:1 7:1 5:2|5:2 2:2'),
  podM: T(50, 4, 'I|vi|IV|I|vi|iii|IV V|I', '0:1 7:3|9:1 7:1 4:2|5:1 9:3|7:1 5:1 4:2|4:1 9:1 12:2|11:3 7:1|9:1 7:1 5:1 2:1|0:4'),
  // Arden, Mira, Lio. The last bar is left out. ('You skip the last bit.')
  holt: T(55, 3, 'I|V|vi|IVM7|I|iii|ii|Vs4', '4:1.5 5:.5 7:1|2:3|0:1.5 2:.5 4:1|5:2 4:1|7:1.5 9:.5 12:1|11:2 7:1|9:1 5:1 2:1|_:3'),
  holtF: T(55, 3, 'I|V|vi|IVM7|I|iii|ii|V7|I|I', '4:1.5 5:.5 7:1|2:3|0:1.5 2:.5 4:1|5:2 4:1|7:1.5 9:.5 12:1|11:2 7:1|9:1 5:1 2:1|2:2 -1:1|0:3|0:3'),
  holtm: T(52, 3, 'i|v|bVI|iv|i|bIII|iio|V', '3:1.5 5:.5 7:1|2:3|0:1.5 2:.5 3:1|5:2 3:1|7:1.5 8:.5 12:1|10:2 7:1|8:1 5:1 2:1|_:3'),
  // Silas: a half step up, a half step back, and the wrong door
  silas: T(48, 4, 'i|bII|i|V|iv|bII|bVI|V7', '0:3 3:1|1:4|0:3 -1:1|-1:4|5:2 3:2|1:3 5:1|3:2 0:2|2:2 -1:2'),
  silasM: T(48, 4, 'I|IV|I|Vs4 V|IV|ii|vi|V', '0:3 4:1|5:4|4:3 2:1|0:2 -1:2|5:2 4:2|2:3 5:1|4:2 0:2|2:4'),
  // the two teams: horns
  oris: T(53, 4, 'I|bVII|IV|I|vi|IV|ii|Vs4 V', '0:1.5 0:.5 7:2|10:3 9:1|9:1.5 5:.5 12:2|7:4|9:1.5 7:.5 12:2|14:1 12:1 9:2|5:1 7:1 9:2|7:4'),
  orism: T(50, 4, 'i|bVII|iv|i|bVI|iv|iio|Vs4 V', '0:1.5 0:.5 7:2|10:3 8:1|8:1.5 5:.5 12:2|7:4|8:1.5 7:.5 12:2|14:1 12:1 8:2|5:1 7:1 8:2|7:4'),
  ellis: T(57, 4, 'I|IV|I|V|vi|IV|ii V|I', '4:.5 7:.5 9:1 7:2|5:.5 9:.5 12:1 9:2|7:.5 4:.5 2:1 0:2|2:4|0:.5 4:.5 9:1 7:2|5:1 9:1 12:2|14:1 12:1 11:1 9:1|7:4'),
  // Soren, Iris, and the friend they thought they had
  iris: T(52, 4, 'i|bVII|bVIM7|bIII|iv|i|iio|V', '7:2 3:1 2:1|2:3 -2:1|0:2 3:1 7:1|7:2 10:2|8:2 5:1 3:1|3:2 0:2|2:1 5:1 8:2|7:4'),
  rurik: T(45, 4, 'i|bVII|bVI|bVII|i|bIII|iv|is2 i', '0:1 7:1 12:2|10:2 5:2|8:1 7:1 3:2|5:4|12:2 7:2|10:1 7:1 3:2|5:1 3:1 0:2|0:4'),
  joss: T(50, 4, 'i|IV|bVII|i|bIII|IV|bVI|V', '0:.5 3:.5 5:.5 6:.5 7:2|9:1 7:1 5:2|5:.5 2:.5 -2:1 2:2|3:2 0:2|7:.5 10:.5 12:1 10:2|9:1.5 5:.5 9:2|8:1 7:1 3:2|2:4'),
  ilan: T(47, 4, 'i|iv|V|i|bVI|bIII|iv|V', '7:3 8:1|5:3 3:1|2:3 -1:1|0:4|8:3 7:1|7:2 3:2|5:1 3:1 0:2|-1:4'),
  sea: T(51, 4, 'I|II|I|vi|iii|II|bVII|I', '0:2 7:2|6:2 9:2|7:3 4:1|4:2 0:2|4:1 7:1 11:2|9:2 6:2|10:2 5:2|7:4'),
  basil: T(54, 4, 'i|bVI|bIII|bVII|bVI|iv|bVI|bVII', '0:1 3:1 7:2|8:4|7:1 10:1 15:2|14:4|12:2 8:2|5:4|3:2 0:2|2:4')
};
const MID = { fl: 79, ob: 73, cl: 69, vn: 76, va: 65, vc: 56, hn: 61, tp: 70, tb: 54, tu: 41, bn: 53, pn: 74, gl: 89, hp: 74, cb: 38, vz: 76 }, LO = { fl: 60, ob: 58, cl: 50, vn: 55, va: 48, vc: 36, hn: 38, tp: 53, tb: 36, tu: 28, bn: 34, pn: 40, gl: 79, hp: 28, cb: 28, vz: 55 }, HI = { fl: 93, ob: 88, cl: 88, vn: 95, va: 82, vc: 76, hn: 77, tp: 84, tb: 70, tu: 60, bn: 74, pn: 98, gl: 108, hp: 98, cb: 60, vz: 90 };
const near = (pc, c) => { let m = c + ((pc - c) % 12 + 12) % 12; return m - c > 6 ? m - 12 : m; };
const octFor = (th, k, key) => { const c = (th._o ||= {})[k + key]; if (c !== undefined) return c; let s = 0, n = 0, lo = 99, hi = -99; for (const b of th.mel) for (const [p, d] of b) if (p !== null) { s += p * d; n += d; lo = Math.min(lo, p); hi = Math.max(hi, p); } let o = Math.round((MID[k] - key - s / n) / 12) * 12; while (key + lo + o < LO[k]) o += 12; while (key + hi + o > HI[k]) o -= 12; return th._o[k + key] = o; };

/* ---------- playing a bar ---------- */
const V0 = { va: 62, vc: 50, cb: 36, vn: 74, v2: 67, hn: 60, tb: 50, tp: 67 };
function Bar(P, o) {   // everything an arranger needs to know about the bar it is laying down
  const { t, spb, cue, th, i, pass, I, G } = o, key = cue.key ?? th.key, n = th.meter, cs = th.ch[i % th.ch.length].map(chord), hum = () => rnd(-.009, .011); const B = {
    ...o, key, n, cs, at: b => cs[cs.length > 1 && b >= n / 2 ? 1 : 0], N: (k, m, b, d, v, x) => note(G, k, m, Math.max(Kit.ctx.currentTime, t + b * spb + hum()), d * spb, v * rnd(.94, 1.05), x),
    lead(k, v, x = {}) { const oc = octFor(th, k, key) + (x.oct || 0), arc = .88 + .16 * Math.sin((i % 4 + .5) / 4 * Math.PI); let b = 0; for (const [p, d] of th.mel[i % th.mel.length]) { if (p !== null) B.N(k, key + p + oc, b, d * (x.st ? .5 : 1.03), v * arc * (b ? .94 : 1), { a: x.st ? .02 : k === 'pn' || k === 'gl' ? undefined : .07, r: .28, sw: d >= 2 && !x.st ? .3 : 0, ring: k === 'pn' || k === 'hp' || k === 'gl', ...x }); b += d; } },
    root: c => near((key + c.r) % 12, 36), low: (c, m) => near((key + c.r) % 12, m), pc: (c, j) => (key + c.t[j % c.t.length]) % 12,
    voice(k, seat, j, c) { const was = P.last[seat] ?? V0[k] ?? 62, mid = V0[seat] ?? V0[k] ?? 62; let best = 0, bs = 99; for (const q of c.t) { const m = near((key + q) % 12, was * .6 + mid * .4), s = Math.abs(m - was) + (P.used.has(m) ? 6 : 0) + (P.pcs.has(m % 12) ? 2.2 : 0); if (s < bs) { bs = s; best = m; } } P.used.add(best); P.pcs.add(best % 12); P.last[seat] = best; return best; },
    pad(v, seats = ['cb', 'vc', 'va', 'v2', 'vn'], x = {}) { const m = cs.length; cs.forEach((c, j) => { P.used.clear(); P.pcs.clear(); const b0 = j * n / m, d = n / m; for (const s of seats) { const k = s === 'v2' ? 'vn' : s; const q = s === 'cb' ? near((key + c.r) % 12, 34) : s === 'vc' && !seats.includes('cb') ? near((key + c.r) % 12, 45) : B.voice(k, s, 0, c); B.N(k, q, b0, d * 1.04, v * (s === 'cb' ? .95 : s === 'vn' ? .85 : 1), { a: Math.min(.5, d * spb * .22), r: .7, sw: .35, ...x }); } }); }
  }; return B;
}
const PAT = [0, 3, 6, 8, 11, 14];   // three, three, two
const HOW = {
  // two or three low strings, hardly moving
  low(B) { const { i, pass, I, n, N } = B, c = B.at(0), rt = near((B.key + c.r) % 12, 33); if (i % 2 === 0) { N('cb', rt, 0, n * 2.02, .2 + I * .3, { a: 1.6, r: 2.2, sw: .5 }); N('vc', near((B.key + c.r + 7) % 12, 45), n * .5, n * 1.6, .13 + I * .25, { a: 1.8, r: 2, sw: .5 }); } if (pass && i % 4 === 3) N('vc', near(B.pc(c, 1), 50), 0, n, .12 + I * .2, { a: 1.2, r: 1.8, sw: .4 }); },
  // a tune somebody else used to have: the start of it, with notes gone, and it does not get to the end
  broken(B) { const { i, pass, n, N, th, key } = B; if (i === 0 && !pass) N('cb', near(key % 12, 33), 0, n * 3, .2, { a: 1.2, r: 3, sw: .3 }); if (pass || i > 2) return; const oc = octFor(th, 'vc', key); let b = 0, j = 0; for (const [p, d] of th.mel[i]) { const gone = i === 1 && j === 1 || i === 2 && j > 0; if (p !== null && !gone) N(i === 1 ? 'hn' : 'vc', key + p + (i === 1 ? octFor(th, 'hn', key) : oc), b, d * (i === 2 ? .55 : .9), .36 - i * .07, { a: .16, r: i === 2 ? .12 : .9, sw: 0 }); b += d; j++; } },
  // piano first, then a woodwind, then the strings remember it
  tender(B) {
    const { i, pass, I, cue, n, N } = B, L = [cue.lead || 'pn', cue.lead2 || 'ob', cue.lead3 || 'vn'], ph = pass % 4, wide = i % 2; const c = B.at(0), r = B.low(c, 43), v = .3 + I * .14;
    if (cue.arp !== 0) { const k = cue.arp || 'pn', seq = [r, near(B.pc(c, 2), r + 7), r + 12, near(B.pc(c, 1), r + 16), near(B.pc(c, 2), r + 19), near(B.pc(c, 1), r + 16), r + 12, near(B.pc(c, 2), r + 7)]; for (let b = 0; b < n; b += ph === 3 && wide ? 1 : .5) { const cc = B.at(b); const q = b * 2 | 0; let m = cc === c ? seq[q % 8] : near(B.pc(cc, q % 3), seq[q % 8]); N(k, m, b, 1.6, v * (b ? .78 : 1.05), { ring: 1, r: .5 }); } }
    if (ph === 3 && i < 4) { B.pad(.2 + I * .16, ['vc', 'va', 'vn']); return; }
    const l = L[ph % L.length]; B.lead(l, (l === 'pn' ? .5 : .42) + I * .16); if (ph > 0 || I > .4) B.pad(.17 + I * .2, ph > 1 ? ['cb', 'vc', 'va', 'v2'] : ['vc', 'va']); if (ph === 2) { const m = B.voice('hn', 'hn', 0, c); N('hn', m, 0, n, .2 + I * .15, { a: .3, sw: .3 }); } if (i === 0 && pass) { for (let j = 0; j < 5; j++) N('hp', near(B.pc(c, j), 55 + j * 5), j * .07, 3, .34, { ring: 1 }); } if (i === 4 && I > .3) N('gl', near(B.pc(c, 2), 91), n - 1, 2, .22, { ring: 1 });
  },
  // a cello, a long way down; then a violin, and then nothing for a bar
  grief(B) {
    const { i, pass, I, cue, n, N } = B, c = B.at(0), l = pass % 2 ? cue.lead2 || 'vn' : cue.lead || 'vc'; if (i === 7 && !cue.once) { N('cb', B.root(c), 0, 1.2, .2, { a: .3, r: 1.6 }); return; }
    if (i % 2 === 0 || I > .35) N('cb', near((B.key + c.r) % 12, 33), 0, n * 1.02, .26 + I * .15, { a: .6, r: 1, sw: .4 }); if (pass % 2 === 0 || i < 6) B.lead(l, .46 + I * .2, l === 'vn' ? { v: 0 } : {}); if (pass > 0 || i > 3) B.pad(.16 + I * .16, ['va', 'v2'], { a: .9, r: 1.2 }); if (cue.pn !== 0 && i % 2 === 0) { N('pn', B.low(c, 41), 0, n, .3, { ring: 1, r: 1 }); if (I > .2) N('pn', near(B.pc(c, 1), 64), 1, n, .22, { ring: 1, r: 1 }); }
  },
  // held low strings, a wrong note beside a right one, and somebody walking
  suspense(B) {
    const { i, pass, I, cue, n, N } = B, c = B.at(0); N('cb', near((B.key + (i % 4 < 3 ? 0 : c.r)) % 12, 33), 0, n * 1.03, .3 + I * .14, { a: .7, r: .9, sw: .35 }); if (i % 2 === 0) { const m = near(B.pc(c, 2), 62); N('va', m, 0, n * 1.9, .2 + I * .16, { a: 1.1, r: 1, sw: .6 }); if (cue.warm !== 1) N('va', m + 1, n * .5, n * 1.3, .15 + I * .14, { a: 1.2, r: 1, sw: .6 }); else N('va', near(B.pc(c, 1), 60), 0, n * 1.9, .18 + I * .14, { a: 1, r: 1, sw: .5 }); }
    for (const [b, m, p] of [[1.5, 0, .55], [2.5, 2, .4], [3.5, 1, .45]]) if (b < n && rnd() < p + I * .4) N('cz', near(B.pc(c, m), 45), b, 1, .3 + I * .25); const l = cue.lead || 'cl'; if (pass % 2 === 0 ? i < 2 || i === 4 || i === 5 : i > 5) B.lead(l, .34 + I * .16); if (pass % 2 && i % 4 === 1) N('vn', near(B.pc(c, 2), 88), 0, n * 2.4, .13 + I * .1, { a: 1.4, r: 1.4, sw: .5 }); if (i === 6 && I > .35) N('tr', 45, 0, n * 2, .16 + I * .2, { a: 1.5, sw: .8, r: .5 });
    if (I > .5) for (let b = 0; b < n; b += .5) N('sp', near((B.key + (b % 2 ? 7 : 0)) % 12, 40), b, .3, .2 + I * .25 + (b % 1 ? 0 : .06)); if (i === 0 && pass % 2) N('hp', near(B.key % 12, 33), 0, n, .4, { ring: 1 });
  },
  // sky and distance: harp, wide strings, a horn
  awe(B) {
    const { i, pass, I, cue, n, N } = B, c = B.at(0), r = B.low(c, 41); for (let b = 0; b < n; b += .5) { const cc = B.at(b), q = b * 2 | 0, up = [0, 1, 2, 3, 4, 5, 4, 3][q % 8]; N('hp', near(B.pc(cc, up), r + 7 + up * 5), b, 2, .26 + I * .16 + (q ? 0 : .08), { ring: 1 }); } B.pad(.25 + I * .3); const L = [cue.lead || 'hn', cue.lead2 || 'vn', cue.lead || 'hn', cue.lead3 || 'ob'], l = L[pass % 4]; if (!(pass % 4 === 3 && i < 4)) B.lead(l, .46 + I * .26); if (I > .5) B.lead('fl', .26 + I * .15, { oct: 0 }); if (I > .6 && l !== 'vn') B.lead('vn', .3 + I * .2);
    if (i === 0) { N('cy', null, 0, 4, .24 + I * .3, { x: 'soft', ring: 1 }); N('gl', near(B.pc(c, 2), 91), 0, 3, .22, { ring: 1 }); } if (i % 2 === 1) N('gl', near(B.pc(c, 1), 88), n - 1.5, 3, .16, { ring: 1 }); if (I > .4) { N('tu', B.root(c), 0, n, .3 + I * .2, { a: .3, sw: .3 }); N('hn', B.voice('hn', 'hn', 0, c), 0, n, .26 + I * .22, { a: .25, sw: .35 }); } if (i === 7 && I > .4) { N('tr', near((B.key + 7) % 12, 45), 0, n, .2 + I * .3, { a: .5, sw: .85 }); N('cy', null, n - 2.6, 4, .3 + I * .35, { x: 'swell', ring: 1 }); }
  },
  // Silas standing still: low brass, two violins a half step apart
  dark(B) {
    const { i, pass, I, cue, n, N } = B, c = B.at(0), rt = B.root(c); N('cb', rt, 0, n * 1.03, .42 + I * .2, { a: .15, sw: .3 }); N('tu', rt, 0, n * .95, .32 + I * .3, { a: .12, sw: .4 }); const m = near(B.pc(c, 0), 81); if (i % 2 === 0) { N('vn', m, 0, n * 1.95, .14 + I * .16, { a: 1.3, sw: .7, r: .8 }); N('vn', m + (c.t.includes(1) ? -1 : 1), n * .5, n * 1.4, .12 + I * .15, { a: 1.3, sw: .7, r: .8 }); }
    const l = pass % 3 === 2 ? 'vc' : 'tb'; B.lead(l, .44 + I * .3); if (I > .35 && l === 'tb') B.lead('hn', .3 + I * .3); if (l === 'vc') B.lead('bn', .3 + I * .15); B.pad(.17 + I * .22, ['vc', 'va']); N('ti', near((B.key + c.r) % 12, 47), 0, 2, .3 + I * .4, { ring: 1 }); if (I > .25) { N('ti', near((B.key + 7) % 12, 47), n - .5, 1, .18 + I * .3, { ring: 1 }); } if (i % 4 === 0) { N('bd', null, 0, 2, .34 + I * .4, { x: 'soft', ring: 1 }); N('hp', rt, 0, 3, .4, { ring: 1 }); } if (i === 7) N('cy', null, n - 2.6, 4, .22 + I * .4, { x: 'swell', ring: 1 }); if (i === 7 && I > .3) N('sr', null, n / 2, n / 2, .16 + I * .25, { x: 'roll', a: .8, sw: .8 });
  },
  // people moving fast: strings first, brass when it gets close, everything when it is bad
  action(B) {
    const { i, pass, I, cue, n, N } = B, S = n * 4, lead = cue.lead || 'hn', brk = pass % 3 === 2, light = cue.light, X = light ? 'cz' : 'sp', c0 = B.at(0);
    for (let s = 0; s < S; s += I > .3 && !light ? 1 : 2) { const b = s / 4, c = B.at(b), ac = PAT.includes(s), r = near((B.key + c.r) % 12, 41); if (s % 2 === 0) N(X, r + (s === 6 || s === 14 ? 12 : 0) - (0), b, .28, .3 + I * .3 + (ac ? .16 : 0)); if (I > .2 && !(brk && i % 4 === 3)) { const seq = i % 2 ? [2, 1, 0, 1] : [0, 1, 2, 1]; if (light ? s % 4 === 2 : 1) N(light ? 'vz' : 'sp', near(B.pc(c, seq[s % 4]), i % 4 === 3 ? 69 : 65), b, .22, .2 + I * .3 + (ac ? .14 : 0)); } }
    N('cb', near((B.key + c0.r) % 12, 33), 0, n, .3 + I * .3, { a: .05 }); if (I > .28) B.pad(.16 + I * .24, ['va', 'v2'], { a: .1 });
    if (I > .18) { N('ti', near((B.key + c0.r) % 12, 46), 0, 1, .3 + I * .4, { ring: 1 }); if (i % 2) N('ti', near((B.key + 7) % 12, 46), 2.75, 1, .22 + I * .35, { ring: 1 }); } if (I > .45) { N('bd', null, 0, 1, .3 + I * .45, { x: 'hit', ring: 1 }); N('bd', null, 1.5, 1, .2 + I * .3, { x: 'soft', ring: 1 }); }
    if (I > .5 && n === 4) for (const s of i % 4 === 3 ? [0, 3, 6, 8, 10, 12, 13, 14, 15] : [4, 12, 14]) N('sn', null, s / 4, .3, .16 + I * .22 + (s % 4 ? 0 : .08), { x: 'hit' });
    if (!brk) B.lead(lead, .4 + I * .34); else if (I > .4) B.lead('tb', .4 + I * .34); if (I > .6 && !brk) B.lead(lead === 'tp' ? 'hn' : 'tp', .28 + I * .34);
    if (I > .42) for (const s of (i % 2 ? [6, 14] : [3, 10])) { const c = B.at(s / 4); [['tb', near((B.key + c.r) % 12, 46)], ['hn', near(B.pc(c, 1), 60)], ['hn', near(B.pc(c, 2), 64)]].forEach(([k, m]) => N(k, m, s / 4, .3, .36 + I * .4, { a: .015, r: .16 })); } if (I > .5) N('tu', B.root(c0), 0, n * .9, .3 + I * .3, { a: .05 });
    if (I > .62 && i % 4 === 3) { const sc = B.th.ch[(i + 1) % 8].map(chord)[0]; for (let s = 0; s < 8; s++) N('vn', near(B.pc(sc, s % 3), 69 + s * 1.9), n - 2 + s / 4, .27, .3 + I * .3 + s * .02, { a: .015, r: .1 }); } if (i === 0 && I > .4) N('cy', null, 0, 4, .24 + I * .45, { x: 'crash', ring: 1 }); if (i === 7 && I > .35) N('cy', null, n - 2.6, 4, .25 + I * .4, { x: 'swell', ring: 1 });
  }
};
const BPM = { low: 52, broken: 50, tender: 74, grief: 56, suspense: 66, awe: 72, dark: 63, action: 138 };

/* ---------- what plays where ---------- */
const q = (th, how, o = {}) => ({ th, how, ...o });
const _ = null;   // silence, on purpose
export const CUES = {
  menu: { '*': q('pod', 'awe', { i: .2, lead: 'vc' }) },
  0: { '*': q('pod', 'action', { i: .72, bpm: 150, lead: 'hn' }) },
  1: { '*': q('joss', 'suspense', { i: .22, lead: 'cl', warm: 1 }) },
  2: { '*': q('joss', 'action', { i: .3, bpm: 126, lead: 'bn' }) }, 3: { '*': q('ilan', 'action', { i: .42, bpm: 132, lead: 'vc' }) }, 4: { '*': q('ilan', 'action', { i: .55, bpm: 140, lead: 'hn' }) }, 5: { '*': q('joss', 'action', { i: .48, bpm: 144, lead: 'hn' }) }, 6: { '*': q('ilan', 'suspense', { i: .5, lead: 'vc' }), '': _ }, 7: { '': _, '*': q('ilan', 'grief', { i: .35 }) }, 8: { '*': q('ilan', 'suspense', { i: .2, lead: 'bn' }), dread: q('ilan', 'grief', { i: .3 }) },
  9: { '*': q('iris', 'awe', { i: .25, lead: 'vc', lead2: 'fl' }) }, 10: { '*': q('holt', 'tender', { i: .15, lead: 'pn', lead2: 'fl', lead3: 'vn' }) }, 11: { '*': q('oris', 'tender', { i: .2, lead: 'hn', lead2: 'cl', arp: 'hp', bpm: 80 }) }, '11x': { '*': q('iris', 'tender', { i: .1, lead: 'ob', lead2: 'vc' }) }, 12: { '*': q('sea', 'awe', { i: .4, lead: 'hn', lead2: 'fl' }) }, 13: { '*': q('sea', 'awe', { i: .55, lead: 'hn', bpm: 78 }), dread: q('sea', 'suspense', { i: .5, lead: 'hn' }) },
  14: { '*': q('oris', 'action', { i: .3, bpm: 132, lead: 'hn', light: 1 }) }, 15: { '*': q('basil', 'tender', { i: .1, lead: 'fl', lead2: 'cl', arp: 'hp', bpm: 66 }) }, 16: { '*': q('ellis', 'tender', { i: .2, lead: 'cl', lead2: 'fl', arp: 'hp', bpm: 92 }), dread: q('ellis', 'tender', { i: .25, lead: 'cl', lead2: 'fl', arp: 'hp', bpm: 92 }) },
  17: { '*': q('rurik', 'awe', { i: .25, lead: 'vc', lead2: 'hn' }), '': q('rurik', 'grief', { i: .25, lead: 'vc', lead2: 'hn' }) }, 18: { '*': q('silas', 'suspense', { i: .3, lead: 'bn' }), '': _ }, 19: { '*': q('rurik', 'action', { i: .45, bpm: 138, lead: 'hn' }) }, '19x': { '*': q('silas', 'dark', { i: .4 }) },
  20: { '*': q('silas', 'action', { i: .5, bpm: 132, lead: 'tb' }) }, 21: { '*': q('silas', 'action', { i: .7, bpm: 126, lead: 'tb' }) }, 22: { '*': q('sea', 'action', { i: .5, bpm: 134, lead: 'hn' }) }, 23: { '*': _ }, '23x': { '*': q('holtm', 'suspense', { i: .5, lead: 'cl' }) }, 24: { '*': q('silas', 'dark', { i: .75, bpm: 72 }) }, 25: { '*': q('orism', 'suspense', { i: .4, lead: 'hn' }) }, 26: { '*': q('oris', 'action', { i: .65, bpm: 144, lead: 'hn' }), '': _ }, 27: { '*': _ },
  28: { '*': q('rurik', 'action', { i: .55, bpm: 128, lead: 'hn' }) }, 29: { '*': q('sea', 'action', { i: .55, bpm: 126, lead: 'hn' }) }, 30: { '*': q('basil', 'tender', { i: .1, lead: 'pn', lead2: 'fl', bpm: 62 }), awe: q('basil', 'awe', { i: .7, lead: 'hn', bpm: 72 }) }, '31x': { '*': q('iris', 'tender', { i: .15, lead: 'cl', lead2: 'vc', lead3: 'ob', bpm: 68 }) },
  32: { '*': q('oris', 'action', { i: .6, bpm: 146, lead: 'hn' }) }, 33: { '*': q('silas', 'action', { i: .5, bpm: 120, lead: 'tb' }) }, '34x': { '*': q('silas', 'action', { i: .55, bpm: 138, lead: 'hn' }) }, '35x': { '*': q('silas', 'dark', { i: .5 }) }, 36: { '*': q('iris', 'suspense', { i: .22, lead: 'ob' }) }, 37: { '*': q('silas', 'action', { i: .5, bpm: 116, lead: 'tb' }), silasveyr: q('silas', 'dark', { i: .5 }), dread: q('silas', 'dark', { i: .35 }), '': _ },
  '38x': { '*': q('silas', 'dark', { i: .45 }) }, 39: { '*': q('iris', 'action', { i: .6, bpm: 140, lead: 'hn' }) }, 40: { '*': q('rurik', 'action', { i: .65, bpm: 140, lead: 'hn' }), '': _ }, 41: { '*': q('holtm', 'action', { i: .6, bpm: 132, lead: 'hn' }), '': _ }, 42: { '*': q('sea', 'grief', { i: .5, lead: 'hn', lead2: 'vn' }) }, 43: { '*': q('silas', 'dark', { i: .7 }), '': _, awe: q('silasM', 'awe', { i: .5, lead: 'pn', lead2: 'hn' }) },
  44: { '*': q('silasM', 'awe', { i: .6, lead: 'hn', lead2: 'vn' }) }, 45: { '*': q('holtm', 'suspense', { i: .25, lead: 'vc', warm: 1 }), '': _ }
};
const MODE = { dread: q('pod', 'suspense', { i: .3 }), awe: q('pod', 'awe', { i: .3 }), warm: q('holt', 'tender', { i: .2 }), home: q('holt', 'tender', { i: .2 }), chase: q('oris', 'action', { i: .4 }), siege: q('silas', 'action', { i: .5 }), silasveyr: q('silas', 'dark', { i: .5 }), regent: q('silasM', 'awe', { i: .5 }) };
const P = { cue: null, G: null, t: 0, next: 0, bar: 0, t0: 0, bd: 1, spb: .5, last: {}, used: new Set(), pcs: new Set(), I: .3, sig: '', left: 0 };
export const Now = P;
// a scene can call its own tune: play('holt', 'tender', {i:.2}); play(null) for silence; it holds until the scene ends or sets a mode
export function play(th, how, o = {}) { Score._ov = th ? q(th, how, o) : 0; Score._ovN = (Score._ovN || 0) + 1; }
const sig = c => c ? [c.th, c.how, c.lead || '', c.bpm || '', c.once || '', c.n || ''].join() : '';
function wantCue() { if (Score._ov !== undefined && Score._ov !== null) return Score._ov || null; const C = CUES[Score.beat]; if (C) { if (Score.mode in C) return C[Score.mode]; if (Score.mode === '' && !('*' in C)) return null; if ('*' in C) return C['*']; } return MODE[Score.mode] || null; }
function sense() { const s = Score.sense || {}, c = P.cue; if (!c) return 0; let k = c.i ?? .3; if (c.how === 'action' || c.how === 'dark') k += Math.min(.24, (s.near || 0) * .08) + (s.hot || 0) * .16 + (s.low ? .14 : 0) + (s.last ? .12 : 0) - (s.foes === 0 && c.how === 'action' ? .1 : 0); if (s.shot && c.how === 'action') k -= .12; return clamp(k, .05, 1); }
function barAt(t, spb) { const th = TH[P.cue.th], len = th.ch.length, i = P.bar % len, pass = P.bar / len | 0; const B = Bar(P, { t, spb, cue: P.cue, th, i, pass, I: P.I, G: P.G }); HOW[P.cue.how](B); return th.meter * spb; }
function swap(c, t) { const G = P.G, k = c && P.cue && c.th === P.cue.th; if (G) { const x = c && c.cut ? .12 : k ? 1.4 : c ? 1.1 : 2.6; for (const n of [G.g, G.w]) { n.gain.cancelScheduledValues(t); n.gain.setValueAtTime(1, t); n.gain.setTargetAtTime(0, t, x / 3); } setTimeout(() => { G.g.disconnect(); G.w.disconnect(); }, (x * 2 + 7) * 1000); } P.G = c ? group() : null; if (!k) { P.bar = c?.from || 0; P.last = {}; } P.cue = c; if (c) P.I = c.i ?? .3; }
export function tick(ahead = .22) {
  const x = Kit.ctx; if (!x || !Orch.ready || A.sims) return; const t = x.currentTime, w = wantCue(), s = sig(w) + (w?.once ? Score._ovN : ''); const s0 = Score.sense || {};
  if (s !== P.sig) { const beat = P.cue ? t + .05 + ((P.spb - ((t + .05 - P.t0) % P.spb)) % P.spb) : t + .08; if (!P.cue || beat - t < .14 || w?.cut || !w) { P.sig = s; const at = w?.cut ? t + .03 : beat; swap(w, at); P.next = at + (w?.wait || 0); P.done = 0; } }
  const du = (s0.paused ? .4 : 1) * (s0.talk ? .56 : 1) * (Score.lift ?? 1); if (Math.abs(du - (P.du ?? 1)) > .01) { P.du = du; Kit.duck.gain.setTargetAtTime(du, t, s0.talk ? .18 : .7); } const lp = s0.slow ? 700 : 18000; if (lp !== P.lp) { P.lp = lp; Kit.lp.frequency.setTargetAtTime(lp, t, s0.slow ? .06 : .5); }
  if (!P.cue || P.done) return; const k = sense(); P.I += (k - P.I) * (k > P.I ? .02 : .004); if (P.next < t - .05) P.next = t + .06; let g = 0; while (t > P.next - ahead && g++ < 6) { P.spb = 60 / (P.cue.bpm || BPM[P.cue.how]); const L = barAt(P.next, P.spb); P.t0 = P.next; P.next += L; P.bar++; if (P.cue.once && P.bar >= TH[P.cue.th].ch.length) { finale(P.next); P.done = 1; break; } }
}
// the last chord of a tune that is allowed to finish
function finale(t) { const c = P.cue, th = TH[c.th], key = c.key ?? th.key, ch = chord(th.ch[th.ch.length - 1].slice(-1)[0]), big = P.I > .45, D = c.hold || 6; const N = (k, m, v, x) => note(P.G, k, m, t, D, v, { a: .12, r: 2.4, sw: .3, ...x }), n = (j, m) => near((key + ch.t[j]) % 12, m); if (c.how === 'tender') { N('pn', n(0, 43), .4, { ring: 1, sw: 0, a: .002 }); N('pn', n(1, 67), .3, { ring: 1, sw: 0, a: .002 }); N('vc', n(0, 48), .24); N('va', n(1, 60), .22); N('vn', n(2, 67), .2); N('vn', n(0, 79), .16); return; } N('cb', n(0, 33), .5); N('vc', n(0, 45), .5); N('va', n(1, 60), .5); N('vn', n(2, 67), .5); N('vn', n(0, 86), .46); N('fl', n(2, 91), .3); if (big) { N('hn', n(0, 57), .6); N('hn', n(1, 64), .5); N('tb', n(2, 50), .5); N('tu', n(0, 33), .55); N('tp', n(0, 74), .42); N('tr', n(0, 45), .5, { sw: .6 }); note(P.G, 'cy', null, t, 5, .6, { x: 'crash', ring: 1 }); note(P.G, 'bd', null, t, 3, .7, { x: 'hit', ring: 1 }); } note(P.G, 'ti', n(0, 45), t, 3, .6, { ring: 1 }); for (let j = 0; j < 8; j++) note(P.G, 'hp', near((key + ch.t[j % 3]) % 12, 48 + j * 5), t + j * .06, 4, .4, { ring: 1 }); }
// a mark over whatever is playing: 'win', 'fall', 'hit'
export function sting(kind, v = .7) { if (!Kit.ctx || !Orch.ready || A.sims) return; const G = P.S ||= group(), t = Kit.ctx.currentTime + .02, th = TH[P.cue?.th || 'pod'], key = P.cue?.key ?? th.key, c = chord(P.cue ? th.ch[Math.max(0, P.bar - 1) % th.ch.length].slice(-1)[0] : 'i'), n = (j, m) => near((key + c.t[j]) % 12, m); if (kind === 'fall') { note(G, 'bd', null, t, 3, v * .7, { x: 'soft', ring: 1 }); note(G, 'vc', n(0, 41), t + .05, 3.4, v * .6, { a: .3, r: 1.8, sw: .4 }); note(G, 'cb', n(0, 33), t + .05, 3.4, v * .5, { a: .3, r: 1.8 }); return; } note(G, 'ti', n(0, 45), t, 2, v, { ring: 1 }); note(G, 'bd', null, t, 2, v, { x: 'hit', ring: 1 }); for (const [k, j, m] of [['tu', 0, 33], ['tb', 0, 46], ['hn', 1, 58], ['hn', 2, 63], ['tp', 0, 70]]) note(G, k, n(j, m), t, kind === 'win' ? 1.5 : .3, v * .8, { a: .015, r: kind === 'win' ? .9 : .25, sw: kind === 'win' ? .3 : 0 }); if (kind === 'win') note(G, 'cy', null, t, 4, v * .8, { x: 'crash', ring: 1 }); }
// one note in the world rather than in the score; mostly in key with whatever is playing
export const snap = m => { const th = TH[P.cue?.th]; if (!th) return Math.round(m); const key = P.cue.key ?? th.key, c = chord(th.ch[Math.max(0, P.bar - 1) % th.ch.length].slice(-1)[0]); let b = m, bs = 9; for (const q of c.t) { const n = near((key + q) % 12, Math.round(m)); if (Math.abs(n - m) < bs) { bs = Math.abs(n - m); b = n; } } return b; };
export const reset = () => { P.sig = ''; P.cue = null; P.G = null; P.S = null; P.bar = 0; P.last = {}; P.next = 0; P.du = 1; P.lp = 0; };
export { barAt, swap };
/* ---------- the same players, out in the world ---------- */
export function foley(k, m, v = .5, at, o = {}) { if (!Orch.ready || !A.ctx || A.sims) return false; const s = pickS(k, m, v, o.x), b = s && Kit.buf.get(s.f); if (!b) return false; const c = A.ctx, t = c.currentTime + (o.delay || 0), n = o.snap ? snap(m) : m, src = c.createBufferSource(), g = c.createGain(), rate = (n == null ? 1 : Math.pow(2, (n - s.m) / 12 - (s.t || 0) / 1200)) * (o.rate || 1), d = o.dur ?? (s.d - .05) / rate; src.buffer = b; src.playbackRate.value = rate; if (o.to) src.playbackRate.exponentialRampToValueAtTime(rate * o.to, t + d); if (s.l && d * rate > 2.8) { src.loop = true; src.loopStart = s.l[0]; src.loopEnd = s.l[1]; } const e = Math.min(d, src.loop ? 99 : (s.d - .05) / rate); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.a || .002)); g.gain.setValueAtTime(v, t + Math.max(o.a || .002, e * .45)); g.gain.linearRampToValueAtTime(.0001, t + e); src.connect(g); g.connect(Orch.spat(at, 1)); src.start(t, s.o || 0); src.stop(t + e + .05); return true; }
// a held sound that follows a number (an engine, a field, a strain): bowed and blown, never an oscillator
export function drone(o) { const c = A.ctx, rough = o.type === 'sawtooth' || o.type === 'square', out = c.createGain(), ps = (o.parts || [1]).slice(0, 2), fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = rough ? 520 : 2600; fl.connect(out); const mid = f => 69 + 12 * Math.log2(Math.max(20, f) / 440), srcs = [], m0 = mid(o.f), rows = rough ? [['cb', 1, .8], ['tu', 1, .3]] : m0 < 47 ? [['cb', 1, .8], ['vc', ps[1] || 1.5, .4]] : m0 < 60 ? [['vc', 1, .8], ['va', ps[1] || 1.5, .4]] : [['va', 1, .7], ['vn', ps[1] || 1.5, .4]];
  for (const [k, r, g] of rows) { let m = m0 + 12 * Math.log2(r); while (m < LO[k] - 3) m += 12; while (m > HI[k]) m -= 12; const s = pickS(k, m, .5), b = s && Kit.buf.get(s.f); if (!b) continue; const x = c.createBufferSource(), h = c.createGain(); x.buffer = b; x.loop = true; x.loopStart = s.l[0]; x.loopEnd = s.l[1]; h.gain.value = g; x.connect(h); h.connect(fl); x.start(0, s.l[0] + Math.random()); srcs.push([x, s.m + (s.t || 0) / 100, k, r]); }
  let nz = null; if (rough) { nz = c.createBufferSource(); nz.buffer = Orch.noise; nz.loop = true; const bp = c.createBiquadFilter(), h = c.createGain(); bp.type = 'bandpass'; bp.Q.value = 2.2; bp.frequency.value = o.f * 2; h.gain.value = 1.1; nz.connect(bp); bp.connect(h); h.connect(out); nz.start(0, Math.random()); nz.bp = bp; }
  return { out, set(f) { const t = c.currentTime; for (const [x, m1, k, r] of srcs) { let m = mid(f) + 12 * Math.log2(r); while (m < LO[k] - 3) m += 12; while (m > HI[k] + 5) m -= 12; if (!rough) m = snap(m); x.playbackRate.setTargetAtTime(Math.pow(2, (m - m1) / 12), t, rough ? .08 : .05); } if (nz) nz.bp.frequency.setTargetAtTime(clamp(f * 2, 40, 4000), t, .08); }, stop() { srcs.forEach(s => s[0].stop()); nz && nz.stop(); } }; }
// strings and nothing else, for when a world has gone
export function hymn(freqs, dur, vol) { if (!Orch.ready || A.sims) return; const G = group(), t = Kit.ctx.currentTime + .05; freqs.forEach((f, i) => { const m = Math.round(69 + 12 * Math.log2(f / 440)), k = m < 50 ? 'vc' : m < 62 ? 'va' : 'vn'; note(G, k, m < LO[k] ? m + 12 : m, t + i * .5, dur - i * .5, Math.min(.5, vol * 3.4), { a: dur * .3, r: 2.5, sw: .7 }); }); }
Object.assign(Orch, { load: () => { setup(); return loadKit(); }, tick, foley, drone, hymn, sting, play });
