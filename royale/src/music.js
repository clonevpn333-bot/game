// The band. Ten pieces, played with recorded instruments, that follow what is going on:
// alone with a bass in the lobby, on the run in a fight, and every boss brings a theme along.
import { ctx } from './sound.js';
const DIR = 'assets/music/', LEAD = .2; // every loop file carries a little of its own end before its start
const LEN = { lobby: 28 * 4 * 60 / 118, drop: 16 * 4 * 60 / 152, explore: 16 * 4 * 60 / 126, fight: 16 * 4 * 60 / 126, baron: 12 * 4 * 60 / 88, cracker: 16 * 4 * 60 / 116, rime: 32 * 3 * 60 / 156, final: 16 * 4 * 60 / 150 };
const GAIN = { lobby: 1, drop: .85, explore: .62, fight: .80, baron: 1, cracker: .95, rime: 1, final: .95, win: 1.1, lose: 1 };
export const mus = { v: .5 };
let bus = null, duck = 1, cue = '', wanted = '', rest = 0, laps = 0, heat = 0, bossT = 0, bossK = ''; const buf = {}, on = {}, used = {};
const start = () => { const C = ctx(); if (!C || C.state !== 'running') return null; if (!bus) { bus = C.createGain(); bus.gain.value = 0; bus.connect(C.destination); } return C; };
const need = k => { used[k] = performance.now(); return buf[k] ||= fetch(DIR + k + '.mp3').then(r => { if (!r.ok) throw Error(k + ' ' + r.status); return r.arrayBuffer(); }).then(b => ctx().decodeAudioData(b)).then(b => buf[k] = b).catch(e => { console.warn('music', e.message); setTimeout(() => { delete buf[k]; }, 20000); return null; }); };
const ready = k => { const b = need(k); return b && typeof b.duration === 'number' ? b : null; };
function voice(C, k, at = 0, t0 = C.currentTime + .03) { const s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = buf[k]; f.type = 'lowpass'; f.frequency.value = 18000; f.Q.value = .3; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(bus); if (LEN[k]) { s.loop = true; s.loopStart = LEAD; s.loopEnd = LEAD + LEN[k]; s.start(t0, LEAD + at); } else s.start(t0); return on[k] = { s, f, g, t0: t0 - at, v: 0 }; }
const fade = (C, k, v, t) => { const o = on[k]; if (!o || o.v === v) return; o.v = v; const n = C.currentTime; o.g.gain.cancelScheduledValues(n); o.g.gain.setTargetAtTime(v * (GAIN[k] || 1), n, t / 3); if (!v) { o.s.stop(n + t * 2 + .1); delete on[k]; } };
const only = (C, keep, t) => { for (const k in on) if (!keep.includes(k)) fade(C, k, 0, t); };
export const hot = (x = 1) => { heat = Math.max(heat, x * 8); };
export function sting(k) { const C = start(); if (!C) return; cue = k; only(C, [], .5); Promise.resolve(need(k)).then(b => { if (b && cue === k) { voice(C, k); on[k].v = 1; on[k].g.gain.value = GAIN[k]; } }); }
// w: where we are. { at: 'lobby' | 'air' | 'land' | 'over', last, talk, boss: { k, d, met, in } or null }
export function tune(dt, w) {
  const C = start(); if (!C) return; const vol = mus.v * mus.v * 1.5; bus.gain.setTargetAtTime(vol * (duck += ((w.talk ? .5 : 1) - duck) * Math.min(1, dt * 5)), C.currentTime, .08); if (vol < .001) { only(C, [], .3); cue = ''; return; } heat = Math.max(0, heat - dt);
  for (const k in buf) if (!on[k] && typeof buf[k].duration === 'number' && performance.now() - used[k] > 45000) delete buf[k];
  if (w.at === 'over') return; const b = w.boss; if (b?.met) { bossT = 9; bossK = b.k; } else bossT = b && b.k === bossK || !bossK ? bossT - dt : 0;
  let k = w.at === 'lobby' ? 'lobby' : w.at === 'air' ? 'drop' : w.last ? 'final' : bossT > 0 ? bossK : b?.in ? b.k : 'land'; if (w.at === 'air') { need('explore'); need('fight'); }
  if (k !== wanted) { wanted = k; laps = 0; rest = 0; }
  if (k === 'land') { // two layers of one piece; when nothing happens the island is left to itself for a while
    const f = heat > 0, e = ready('explore'), r = ready('fight'); if (!e || !r) { only(C, [], 2); return; } if (!f && rest > 0) { rest -= dt; only(C, [], 5); cue = ''; return; } if (f) { rest = 0; laps = 0; }
    only(C, ['explore', 'fight'], cue === 'drop' ? 3 : 2); cue = k; if (!on.explore && !on.fight) laps = 0; const other = on.explore || on.fight, ph = o => (C.currentTime + .05 - o.t0) % LEN.fight; for (const q of ['explore', 'fight']) if (!on[q] && (q === 'fight') === f) { const o = on.explore || on.fight; voice(C, q, o ? ph(o) : 0, C.currentTime + .05); } fade(C, 'fight', f ? 1 : 0, f ? .5 : 5); fade(C, 'explore', f ? 0 : 1, f ? .8 : 5);
    if (!f && on.explore && C.currentTime - on.explore.t0 > LEN.explore * 2 - 4) rest = 50; return; }
  const B = ready(k); if (!B) { if (cue !== k) only(C, [], 2); return; } cue = k; only(C, [k], k === bossK && b?.met ? .35 : 1.6); if (!on[k]) voice(C, k);
  // his music is already playing behind the walls before you ever see him
  const far = k !== 'lobby' && k !== 'drop' && k !== 'final' && bossT <= 0, o = on[k]; o.f.frequency.setTargetAtTime(far ? 240 + 500 * Math.max(0, 1 - b.d / 30) : 18000, C.currentTime, far ? .6 : .12); fade(C, k, far ? .5 : 1, k === 'lobby' ? 1.2 : .4); }
export const hush = t => { const C = start(); if (C) { only(C, [], t); cue = ''; } };
export const playing = () => Object.fromEntries(Object.entries(on).map(([k, o]) => [k, o.v]));
