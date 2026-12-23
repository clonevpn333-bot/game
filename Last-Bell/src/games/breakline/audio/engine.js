// Engine voices rendered once per engine type as steady loops at five revs, on and off throttle, then crossfaded and pitched.
import { audio } from '../../../core/audio.js'; import { clamp, lerp, rng, sat } from '../../../core/math.js';
const cache = new Map(), PTS = [.12, .30, .52, .76, 1.0];
function render(e) {
  const key = JSON.stringify(e); if (cache.has(key)) return cache.get(key); const c = audio.ctx, sr = c.sampleRate, out = [];
  for (const load of [1, 0]) for (const f of PTS) {
    const rpm = Math.max(e.idle, e.red * f), cyc = 120 / rpm, M = Math.max(4, Math.round(.55 / cyc)), n = Math.round(M * cyc * sr), x = new Float32Array(n), r = rng(e.cyl * 31 + f * 100 | 0); if (e.cyl > 0 && !e.ev) {
      const amp = [...Array(e.cyl)].map(() => 1 + (r() - .5) * .32 * (e.growl + .25)), mx = e.cyl; for (let m = 0; m < M; m++) for (let k = 0; k < e.cyl; k++) { const t0 = (m + (e.off[k] ?? k) / mx) * cyc * sr, jit = 1 + (r() - .5) * .10, dur = sr * (.0011 + .0042 / (1 + rpm / 2600)) * (1.3 - e.rasp * .5), a = amp[k] * jit * (load ? 1 : .55 + (r() < .06 ? .8 : 0)); const N = dur * 7 | 0; for (let i = 0; i < N; i++) { const q = i / dur, v = (q < .35 ? q / .35 : Math.exp(-(q - .35) * 1.35) * Math.cos((q - .35) * 1.9)) * a + (r() - .5) * .5 * e.rasp * Math.exp(-q * 1.1) * a; const j = (Math.floor(t0) + i) % n; x[j] += v; } }
      // pipe resonances: short comb plus two body formants, run twice so the loop is seamless
      const T = [Math.round(sr / (92 * e.tone)), Math.round(sr / (236 * e.tone))], y = new Float32Array(n); let l1 = 0, b1 = 0, b2 = 0, d1 = 0, d2 = 0, hp = 0; const w1 = 2 * Math.sin(Math.PI * 230 * e.tone / sr), w2 = 2 * Math.sin(Math.PI * (850 + 900 * e.rasp) * e.tone / sr), cut = clamp((load ? .16 : .06) + e.rasp * .16 + f * .14, .04, .5); for (let p = 0; p < 2; p++) for (let i = 0; i < n; i++) { const s = x[i] + y[(i - T[0] + n * 2) % n] * .34 * (.6 + e.growl * .5) - y[(i - T[1] + n * 2) % n] * .22; hp += (s - hp) * .004; const u = s - hp; b1 += w1 * d1; d1 += w1 * (u - b1 - d1 * .55); b2 += w2 * d2; d2 += w2 * (u - b2 - d2 * .7); const v = u * .55 + d1 * (.7 + e.growl * .5) + d2 * (.35 + e.rasp * .6); l1 += (Math.tanh(v * 1.1) - l1) * cut; y[i] = l1; } x.set(y);
    } else { for (let i = 0; i < n; i++) { const t = i / n; x[i] = Math.sin(t * M * 9 * 6.283) * .5 + Math.sin(t * M * 23 * 6.283) * .25 * (.4 + f) + Math.sin(t * M * 47 * 6.283) * .12 * f; } }
    let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(x[i])); const b = c.createBuffer(1, n, sr), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = x[i] / pk * .8; out.push({ b, rpm, load });
  }
  cache.set(key, out); return out;
}
export class EngineVoice {
  constructor(e, { full = true, vol = 1 } = {}) { this.e = e; this.L = render(e).filter((l, i) => full || (i < 5 && i % 2 === 0)).map(l => ({ ...l, n: audio.loop(l.b, 'engine') })); this.vol = vol; this.full = full; this.pts = full ? PTS : [PTS[0], PTS[2], PTS[4]]; if (full && (e.whine || 0) > .04) { this.w = audio.ctx.createOscillator(); this.wg = audio.ctx.createGain(); this.w.type = 'triangle'; this.wg.gain.value = 0; this.w.connect(this.wg); this.wg.connect(audio.engine); this.w.start(); } this.load = 0; }
  // rpm 0..1.05, thr 0..1
  set(rpm, thr, vol = 1, pan = 0, dop = 1, cut = 0) {
    const P = this.pts, e = this.e, r = clamp(rpm, P[0], 1.05), R = Math.max(e.idle, e.red * r); this.load += (thr - this.load) * .25; const lf = this.full ? .25 + .75 * this.load : 1; for (let i = 0; i < this.L.length; i++) { const l = this.L[i], k = i % P.length, a = P[k], lo = P[k - 1] ?? -1, hi = P[k + 1] ?? 9; let w = r < a ? (k ? sat((r - lo) / (a - lo)) : 1) : (k < P.length - 1 ? sat((hi - r) / (hi - a)) : 1); w = Math.sqrt(w); if (this.full) w *= l.load ? Math.sqrt(lf) : Math.sqrt(1 - lf) * .8; const v = w * vol * this.vol * lerp(.42, .85, r) * (.72 + .28 * thr); l.n.set(v < .003 ? 0 : v, R / l.rpm * dop, pan, cut || (3200 + 9500 * r) * (.55 + .45 * thr)); }
    if (this.w) { const t = audio.ctx.currentTime; this.w.frequency.setTargetAtTime(R / 60 * (e.induct === 'super' ? 7.5 : 11) * dop, t, .03); this.wg.gain.setTargetAtTime(vol * e.whine * .075 * r * (.3 + .7 * thr), t, .05); }
  }
  stop() { this.L.forEach(l => l.n.stop()); if (this.w) { this.wg.gain.setTargetAtTime(0, audio.ctx.currentTime, .05); this.w.stop(audio.ctx.currentTime + .3); } }
}
