// Procedural WebAudio: every sound in the game is synthesized here.
import { G, clamp, rand, THREE } from './core.js';
import MAIN_B64 from './assets/main.ogg';
import DEATH_B64 from './assets/death.ogg';
import SCREAM_B64 from './assets/scream.ogg';
import HORDE_B64 from './assets/horde.ogg';
import OUTRO_B64 from './assets/outro.ogg';

let ctx = null, master, sfx, music, amb, noiseBuf, comp;
const tmp = new THREE.Vector3();

function env(g, t, a, peak, d, end = 0.0001) {
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
  g.gain.exponentialRampToValueAtTime(end, t + a + d);
}
function out(vol, pan, bus) {
  const g = ctx.createGain(); g.gain.value = vol;
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(bus || sfx); }
  else g.connect(bus || sfx);
  return g;
}
function noise(t, dur, dest, rate = 1) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = rate; s.loop = true;
  s.connect(dest); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05); return s;
}
function osc(type, f, t, dur, dest) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  o.connect(dest); o.start(t); o.stop(t + dur + 0.05); return o;
}
function filt(type, f, q = 1) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }

// closed captions for sound effects
const CAPS = {
  jingle: 'keys jingling', keys: '"keys... keys..."', roar: 'metallic roar', glitch: 'signal distortion', boom: 'explosion',
  heartbeat: 'heartbeat', keydie: 'key shatters', door: 'door hisses', hurt: 'Case grunts in pain', whoosh: 'something rushes past',
  radio: 'radio crackle', crit: 'metal cracks', pump: 'shotgun pumps',
};
const LOOPCAPS = { alarm: 'alarm blaring', wind: 'wind howling', rumble: 'deep rumbling', dread: 'low droning', hum: 'reactor humming' };
const capT = {};
function caption(name, pan, loop) {
  const txt = (loop ? LOOPCAPS : CAPS)[name]; if (!txt || !G.caption) return;
  const now = performance.now(); if (capT[name] && now - capT[name] < (name === 'heartbeat' ? 6000 : 1600)) return; capT[name] = now;
  G.caption(txt, pan < -0.3 ? -1 : pan > 0.3 ? 1 : 0, name);
}

const S = {
  rifle(t, o) {
    const g = ctx.createGain(); env(g, t, 0.002, 1, 0.14); g.connect(o);
    const bp = filt('bandpass', 1400, 0.6); bp.connect(g); noise(t, 0.2, bp, 1.2);
    const g2 = ctx.createGain(); env(g2, t, 0.002, 0.9, 0.12); g2.connect(o);
    const os = osc('sine', 160, t, 0.15, g2); os.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    const g3 = ctx.createGain(); env(g3, t, 0.001, 0.4, 0.03); g3.connect(o);
    const hp = filt('highpass', 4000); hp.connect(g3); noise(t, 0.05, hp);
  },
  shotgun(t, o) {
    const g = ctx.createGain(); env(g, t, 0.002, 1.2, 0.38); g.connect(o);
    const lp = filt('lowpass', 2600); lp.connect(g); noise(t, 0.45, lp, 0.8);
    const g2 = ctx.createGain(); env(g2, t, 0.002, 1.2, 0.3); g2.connect(o);
    const os = osc('sine', 110, t, 0.35, g2); os.frequency.exponentialRampToValueAtTime(30, t + 0.3);
    S.pump(t + 0.32, o, 0.5);
  },
  pump(t, o, v = 1) {
    for (const [dt, f] of [[0, 1800], [0.14, 1200]]) {
      const g = ctx.createGain(); env(g, t + dt, 0.001, 0.35 * v, 0.05); g.connect(o);
      const bp = filt('bandpass', f, 3); bp.connect(g); noise(t + dt, 0.08, bp);
    }
  },
  click(t, o) { const g = ctx.createGain(); env(g, t, 0.001, 0.3, 0.03); g.connect(o); osc('square', 2200, t, 0.04, g); },
  magout(t, o) { const g = ctx.createGain(); env(g, t, 0.001, 0.4, 0.08); g.connect(o); const bp = filt('bandpass', 2600, 4); bp.connect(g); noise(t, 0.1, bp); },
  magin(t, o) {
    const g = ctx.createGain(); env(g, t, 0.001, 0.6, 0.1); g.connect(o); const bp = filt('bandpass', 900, 3); bp.connect(g); noise(t, 0.12, bp);
    const g2 = ctx.createGain(); env(g2, t + 0.05, 0.001, 0.3, 0.04); g2.connect(o); osc('square', 1600, t + 0.05, 0.05, g2);
  },
  bolt(t, o) { S.pump(t, o, 0.9); },

  // the keys speak: a whispered, many-throated "keys". arg = pitch multiplier
  keys(t, o, pitch = 1) {
    const voices = 3;
    for (let v = 0; v < voices; v++) {
      const tt = t + v * rand(0.02, 0.09), pm = pitch * rand(0.82, 1.25), vol = v === 0 ? 1 : 0.45;
      const sum = ctx.createGain(); sum.gain.value = vol; sum.connect(o);
      // k: dry plosive
      const gk = ctx.createGain(); env(gk, tt, 0.002, 0.5, 0.05); gk.connect(sum);
      const bk = filt('bandpass', 2300 * pm, 1.4); bk.connect(gk); noise(tt, 0.07, bk, 1.3);
      // ee: whispered vowel (noise through formants) + a ghost of a voice
      const t1 = tt + 0.05, dur = 0.34;
      const gv = ctx.createGain(); gv.gain.setValueAtTime(0.0001, t1); gv.gain.exponentialRampToValueAtTime(0.9, t1 + 0.05); gv.gain.setValueAtTime(0.9, t1 + dur - 0.08); gv.gain.exponentialRampToValueAtTime(0.0001, t1 + dur); gv.connect(sum);
      const src = ctx.createGain(); src.gain.value = 1;
      noise(t1, dur, src, 1);
      const vo = ctx.createOscillator(); vo.type = 'sawtooth'; vo.frequency.setValueAtTime(92 * pm, t1); vo.frequency.linearRampToValueAtTime(70 * pm, t1 + dur);
      const vg = ctx.createGain(); vg.gain.value = 0.12; vo.connect(vg); vg.connect(src); vo.start(t1); vo.stop(t1 + dur + 0.05);
      for (const [f, q, a] of [[290, 9, 1.3], [2300, 12, 1], [3050, 12, 0.6]]) { const b = filt('bandpass', f * (0.9 + pm * 0.1), q); const ga = ctx.createGain(); ga.gain.value = a * 2.2; src.connect(b); b.connect(ga); ga.connect(gv); }
      // z: hiss with a buzz under it
      const t2 = t1 + dur - 0.04, zd = 0.26;
      const gz = ctx.createGain(); env(gz, t2, 0.03, 0.45, zd); gz.connect(sum);
      const hz = filt('bandpass', 5200 * pm, 1.6); hz.connect(gz); noise(t2, zd + 0.05, hz, 1);
      const zb = ctx.createOscillator(); zb.type = 'sawtooth'; zb.frequency.value = 70 * pm; const zg = ctx.createGain(); env(zg, t2, 0.03, 0.04, zd); zb.connect(zg); zg.connect(sum); zb.start(t2); zb.stop(t2 + zd + 0.05);
    }
  },
  jingle(t, o, n = 6) {
    // a real horde of keys for anything bigger than a handful
    if (TR.horde && n >= 9) {
      const s = ctx.createBufferSource(); s.buffer = TR.horde; s.playbackRate.value = rand(0.88, 1.08) * (n > 20 ? 0.92 : 1);
      const g = ctx.createGain(); g.gain.value = Math.min(1.4, 0.55 + n * 0.025); s.connect(g); g.connect(o);
      const off = n < 14 ? rand(0, 2.2) : 0; s.start(t, off, n < 14 ? 1.6 : undefined); return;
    }
    for (let i = 0; i < n; i++) {
      const tt = t + Math.random() * 0.28;
      const f = rand(2300, 5600);
      const g = ctx.createGain(); env(g, tt, 0.002, rand(0.05, 0.16), rand(0.12, 0.4)); g.connect(o);
      osc('sine', f, tt, 0.45, g); osc('sine', f * 2.76, tt, 0.2, g);
    }
  },
  keydie(t, o) {
    const f0 = rand(420, 700);
    for (const [m, v, d] of [[1, 0.35, 0.9], [2.41, 0.22, 0.6], [3.93, 0.15, 0.45], [5.4, 0.1, 0.3]]) {
      const g = ctx.createGain(); env(g, t, 0.002, v, d); g.connect(o); osc('sine', f0 * m, t, d + 0.1, g);
    }
    const g = ctx.createGain(); env(g, t, 0.001, 0.5, 0.18); g.connect(o); const hp = filt('highpass', 2500); hp.connect(g); noise(t, 0.2, hp);
    S.jingle(t + 0.05, o, 8);
  },
  whoosh(t, o) {
    const g = ctx.createGain(); env(g, t, 0.08, 0.35, 0.25); g.connect(o);
    const bp = filt('bandpass', 400, 2); bp.frequency.exponentialRampToValueAtTime(2200, t + 0.3); bp.connect(g); noise(t, 0.4, bp);
  },
  hit(t, o) { const g = ctx.createGain(); env(g, t, 0.001, 0.22, 0.05); g.connect(o); osc('triangle', 2600, t, 0.06, g); },
  crit(t, o) { const g = ctx.createGain(); env(g, t, 0.001, 0.25, 0.09); g.connect(o); osc('triangle', 3400, t, 0.1, g); osc('sine', 5100, t, 0.08, g); },
  ping(t, o) { const g = ctx.createGain(); env(g, t, 0.001, 0.18, 0.12); g.connect(o); const b = filt('bandpass', 3000, 6); b.connect(g); noise(t, 0.1, b); },
  hurt(t, o) {
    const g = ctx.createGain(); env(g, t, 0.003, 0.9, 0.25); g.connect(o); const lp = filt('lowpass', 500); lp.connect(g); noise(t, 0.3, lp);
    const g2 = ctx.createGain(); env(g2, t, 0.003, 0.6, 0.2); g2.connect(o); const os = osc('sine', 120, t, 0.25, g2); os.frequency.exponentialRampToValueAtTime(50, t + 0.2);
  },
  step(t, o, kind = 'metal') {
    const g = ctx.createGain(); env(g, t, 0.002, kind === 'ice' ? 0.16 : 0.2, kind === 'ice' ? 0.12 : 0.07); g.connect(o);
    const f = kind === 'ice' ? filt('highpass', 2200) : filt('bandpass', rand(700, 1000), 2.5); f.connect(g); noise(t, 0.14, f, kind === 'ice' ? 0.7 : 1);
    if (kind !== 'ice') { const g2 = ctx.createGain(); env(g2, t, 0.002, 0.15, 0.05); g2.connect(o); const lp = filt('lowpass', 220); lp.connect(g2); noise(t, 0.08, lp); }
  },
  door(t, o) {
    const g = ctx.createGain(); env(g, t, 0.05, 0.3, 0.4); g.connect(o); const bp = filt('bandpass', 600, 1); bp.frequency.exponentialRampToValueAtTime(250, t + 0.45); bp.connect(g); noise(t, 0.5, bp);
    const g2 = ctx.createGain(); env(g2, t + 0.42, 0.002, 0.35, 0.12); g2.connect(o); const lp = filt('lowpass', 300); lp.connect(g2); noise(t + 0.42, 0.15, lp);
  },
  pickup(t, o) {
    [660, 880, 1320].forEach((f, i) => { const g = ctx.createGain(); env(g, t + i * 0.06, 0.003, 0.2, 0.15); g.connect(o); osc('triangle', f, t + i * 0.06, 0.2, g); });
  },
  radio(t, o) {
    const g = ctx.createGain(); env(g, t, 0.001, 0.1, 0.07); g.connect(o); osc('sine', 1300, t, 0.08, g);
    const g2 = ctx.createGain(); env(g2, t, 0.005, 0.12, 0.18); g2.connect(o); const bp = filt('bandpass', 2000, 0.8); bp.connect(g2); noise(t, 0.22, bp);
  },
  beep(t, o) { const g = ctx.createGain(); env(g, t, 0.002, 0.15, 0.1); g.connect(o); osc('square', 880, t, 0.12, g); },
  ui(t, o) { const g = ctx.createGain(); env(g, t, 0.001, 0.12, 0.06); g.connect(o); osc('triangle', 1200, t, 0.07, g); },
  boom(t, o, big = 1) {
    const g = ctx.createGain(); env(g, t, 0.005, 1.4 * big, 1.6 * big); g.connect(o);
    const lp = filt('lowpass', 900); lp.frequency.exponentialRampToValueAtTime(80, t + 1.5); lp.connect(g); noise(t, 2.2 * big, lp, 0.6);
    const g2 = ctx.createGain(); env(g2, t, 0.005, 1.2 * big, 1.1 * big); g2.connect(o); const os = osc('sine', 70, t, 1.3 * big, g2); os.frequency.exponentialRampToValueAtTime(25, t + 1.2);
  },
  bolt_fire(t, o) {
    const g = ctx.createGain(); env(g, t, 0.002, 0.25, 0.2); g.connect(o);
    const os = osc('sawtooth', 900, t, 0.22, g); os.frequency.exponentialRampToValueAtTime(300, t + 0.2);
    S.jingle(t, o, 3);
  },
  roar(t, o) {
    // the Master Key's metallic bellow
    for (let i = 0; i < 5; i++) {
      const g = ctx.createGain(); env(g, t + i * 0.03, 0.15, 0.25, 1.6); g.connect(o);
      const os = osc('sawtooth', 70 + i * 23, t, 1.9, g); os.frequency.exponentialRampToValueAtTime(40 + i * 11, t + 1.8);
      const lp = filt('lowpass', 900); os.disconnect(); os.connect(lp); lp.connect(g);
    }
    S.jingle(t, o, 18);
    S.jingle(t + 0.4, o, 14);
  },
  heartbeat(t, o) {
    for (const dt of [0, 0.22]) { const g = ctx.createGain(); env(g, t + dt, 0.005, 0.5, 0.15); g.connect(o); const os = osc('sine', 55, t + dt, 0.2, g); os.frequency.exponentialRampToValueAtTime(35, t + dt + 0.15); }
  },
  glitch(t, o) {
    for (let i = 0; i < 6; i++) { const g = ctx.createGain(); env(g, t + i * 0.04, 0.001, 0.18, 0.03); g.connect(o); osc('square', rand(200, 3000), t + i * 0.04, 0.04, g); }
  },
};

// ---- loops ----
const loops = {};
function startLoop(name) {
  if (!ctx || loops[name]) return;
  const t = ctx.currentTime;
  const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(amb);
  const nodes = [];
  if (name === 'hum') {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const lp = filt('lowpass', 180); s.connect(lp); lp.connect(g); s.start(); nodes.push(s);
    for (const [f, v] of [[55, 0.35], [110, 0.12], [165.5, 0.05]]) { const o = ctx.createOscillator(); o.frequency.value = f; const og = ctx.createGain(); og.gain.value = v; o.connect(og); og.connect(g); o.start(); nodes.push(o); }
    g.gain.setTargetAtTime(0.18, t, 1);
  } else if (name === 'wind') {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const bp = filt('bandpass', 350, 0.7); s.connect(bp); bp.connect(g); s.start(); nodes.push(s);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13; const lg = ctx.createGain(); lg.gain.value = 180; lfo.connect(lg); lg.connect(bp.frequency); lfo.start(); nodes.push(lfo);
    const o = ctx.createOscillator(); o.frequency.value = 41; const og = ctx.createGain(); og.gain.value = 0.25; o.connect(og); og.connect(g); o.start(); nodes.push(o);
    g.gain.setTargetAtTime(0.3, t, 1.5);
  } else if (name === 'alarm') {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; const lp = filt('lowpass', 1500); o.connect(lp); lp.connect(g); o.start(); nodes.push(o);
    for (let i = 0; i < 400; i++) o.frequency.setValueAtTime(i % 2 ? 620 : 830, t + i * 0.45);
    g.gain.setTargetAtTime(0.05, t, 0.1);
  } else if (name === 'dread') {
    // detuned low drone that slowly beats against itself, plus a far-off metallic shimmer
    for (const [f, v] of [[43.6, 0.5], [44.9, 0.4], [65.4, 0.18], [92.5, 0.08]]) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; const og = ctx.createGain(); og.gain.value = v; o.connect(og); og.connect(g); o.start(); nodes.push(o); }
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = 0.3; const bp = filt('bandpass', 3400, 18); const sg = ctx.createGain(); sg.gain.value = 0.5; s.connect(bp); bp.connect(sg); sg.connect(g); s.start(); nodes.push(s);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 900; lfo.connect(lg); lg.connect(bp.frequency); lfo.start(); nodes.push(lfo);
    g.gain.setTargetAtTime(0.22, t, 3);
  } else if (name === 'rumble') {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = 0.5; const lp = filt('lowpass', 160); s.connect(lp); lp.connect(g); s.start(); nodes.push(s);
    const s2 = ctx.createBufferSource(); s2.buffer = noiseBuf; s2.loop = true; const bp = filt('bandpass', 700, 0.5); const g2 = ctx.createGain(); g2.gain.value = 0.25; s2.connect(bp); bp.connect(g2); g2.connect(g); s2.start(); nodes.push(s2);
    g.gain.setTargetAtTime(1.0, t, 1.2);
  }
  loops[name] = { g, nodes };
}
function stopLoop(name, fade = 0.6) {
  const l = loops[name]; if (!l) return;
  delete loops[name];
  const t = ctx.currentTime;
  l.g.gain.setTargetAtTime(0.0001, t, fade / 3);
  setTimeout(() => { l.nodes.forEach((n) => { try { n.stop(); } catch (e) { } }); l.g.disconnect(); }, fade * 1000 + 300);
}

// ---- adaptive music ----
const M = { on: false, intensity: 0, target: 0, nextT: 0, step: 0, bpm: 100, chordIdx: 0, pads: [], padGain: null, style: 'ambient' };
const CHORDS = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]]; // Am F Dm E
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function musicStart() {
  if (M.on) return; M.on = true;
  if (TR.main) { startMainTrack(); return; }
  M.padGain = ctx.createGain(); M.padGain.gain.value = 0.0001; M.padLp = filt('lowpass', 900, 0.5);
  M.padLp.connect(M.padGain); M.padGain.connect(music);
  for (let i = 0; i < 6; i++) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = (i % 2 ? 7 : -7); o.connect(M.padLp); o.start(); M.pads.push(o); }
  setChord(0, ctx.currentTime);
  M.padGain.gain.setTargetAtTime(0.05, ctx.currentTime, 2);
  M.nextT = ctx.currentTime + 0.1;
}
function setChord(i, t) {
  const ch = CHORDS[i % CHORDS.length];
  M.pads.forEach((o, k) => o.frequency.setTargetAtTime(mtof(ch[k % 3] - (k >= 3 ? 12 : 0)), t, 0.4));
}
// ---- recorded tracks: main theme (seamless loop), death song, the scream ----
const TR = { horde: null, main: null, death: null, scream: null, mainSrc: null, mainGain: null, mainLp: null, dSrc: null, duck: 0, screams: {} };
const MAIN_LEN = 2892548 / 48000;          // exact loop length of main.ogg
function b64buf(b) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
function decode(b) {
  return new Promise((res) => {
    try { const p = ctx.decodeAudioData(b64buf(b), (x) => res(x), () => res(null)); if (p && p.catch) p.catch(() => res(null)); } catch (e) { res(null); }
  });
}
async function loadTracks() {
  const [m, d, s, h] = await Promise.all([decode(MAIN_B64), decode(DEATH_B64), decode(SCREAM_B64), decode(HORDE_B64)]);
  TR.main = m; TR.death = d; TR.scream = s; TR.horde = h;
  decode(OUTRO_B64).then((o) => { TR.outro = o; });       // only needed at the very end
  if (M.on) startMainTrack();
}
function startMainTrack() {
  if (!TR.main || TR.mainSrc) return;
  const src = ctx.createBufferSource(); src.buffer = TR.main; src.loop = true;
  src.loopStart = 0; src.loopEnd = Math.min(TR.main.duration, MAIN_LEN);
  TR.mainLp = filt('lowpass', 900, 0.4); TR.mainGain = ctx.createGain(); TR.mainGain.gain.value = 0.0001;
  src.connect(TR.mainLp); TR.mainLp.connect(TR.mainGain); TR.mainGain.connect(music); src.start(); TR.mainSrc = src;
  if (M.padGain) M.padGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.5);   // the synth score bows out
}
// the scream gets worse every time somebody dies: lower, reversed, shredded, crushed
function screamVariant(n) {
  const lv = Math.max(0, Math.min(6, n));
  if (TR.screams[lv]) return TR.screams[lv];
  const src = TR.scream, sr = src.sampleRate, inp = src.getChannelData(0);
  const rate = [1, 0.93, 0.85, 0.78, 0.7, 0.62, 0.55][lv];
  let len = Math.floor(Math.min(inp.length, sr * 7.5) / rate), a = new Float32Array(len);
  for (let i = 0; i < len; i++) { const x = i * rate, j = x | 0, f = x - j; a[i] = (inp[j] || 0) * (1 - f) + (inp[j + 1] || 0) * f; }
  if (lv === 2) { const h = len >> 1; a.subarray(h).reverse(); }
  if (lv >= 3 && lv < 5) a.reverse();
  if (lv >= 5) { const b = Float32Array.from(a).reverse(); for (let i = 0; i < len; i++) a[i] = a[i] * 0.75 + b[i] * 0.75; }
  if (lv >= 4) {                                     // stutter: grains snag and repeat
    const g = Math.floor(sr * 0.07);
    for (let s0 = g * 4; s0 < len - g * 3; s0 += g * (6 + ((Math.random() * 8) | 0))) for (let r = 1; r <= lv - 2; r++) a.copyWithin(s0 + g * r, s0, Math.min(len, s0 + g));
  }
  if (lv >= 3) { const fm = 24 + lv * 14, m = 0.25 + lv * 0.1; for (let i = 0; i < len; i++) a[i] *= (1 - m) + m * Math.sin(6.2832 * fm * i / sr); }
  const drive = 1 + lv * 2.4, td = Math.tanh(drive);
  for (let i = 0; i < len; i++) a[i] = Math.tanh(a[i] * drive) / td;
  if (lv >= 4) { const q = Math.pow(2, 11 - lv), hold = lv - 2; let v = 0; for (let i = 0; i < len; i++) { if (i % hold === 0) v = Math.round(a[i] * q) / q; a[i] = v; } }
  if (lv >= 1) {                                     // a metal room that keeps answering
    const dl = Math.floor(sr * (0.11 + lv * 0.035)), fb = 0.22 + lv * 0.07, ext = Math.floor(sr * (0.8 + lv * 0.3));
    const b = new Float32Array(len + ext); b.set(a);
    for (let i = dl; i < b.length; i++) b[i] += b[i - dl] * fb;
    a = b; len = b.length;
  }
  let pk = 0; for (let i = 0; i < len; i++) pk = Math.max(pk, Math.abs(a[i]));
  const k = 0.92 / Math.max(1e-4, pk), fo = Math.floor(sr * 0.6);
  for (let i = 0; i < len; i++) a[i] *= k * (i > len - fo ? (len - i) / fo : 1);
  const buf = ctx.createBuffer(1, len, sr); buf.getChannelData(0).set(a);
  return (TR.screams[lv] = buf);
}
const SCREAMCAPS = ['screaming', 'screaming, warped', 'screaming, half of it backwards', 'screaming, played backwards', 'reversed, stuttering screams', 'screaming, no longer human', 'something wearing his scream'];
function musicTick() {
  if (!M.on) return;
  M.intensity += (M.target - M.intensity) * 0.02;
  const I = M.intensity;
  if (TR.mainSrc) {
    // the theme is always there: muffled and low while exploring, wide open in a fight, gone while someone dies
    const now = ctx.currentTime, g = TR.duck ? 0.0001 : (0.32 + I * 0.68) * 0.8;
    TR.mainGain.gain.setTargetAtTime(g, now, TR.duck ? 0.5 : 1.2);
    TR.mainLp.frequency.setTargetAtTime(650 + Math.pow(I, 1.4) * 15000, now, 0.8);
    return;
  }
  M.padLp.frequency.setTargetAtTime(500 + I * 1600, ctx.currentTime, 0.5);
  const spb = 60 / M.bpm / 4; // 16ths
  while (M.nextT < ctx.currentTime + 0.15) {
    const t = M.nextT, s = M.step % 64;
    if (s % 16 === 0) { M.chordIdx = Math.floor(M.step / 16) % 4; setChord(M.chordIdx, t); }
    const root = CHORDS[M.chordIdx][0] - 24;
    if (I > 0.25 && s % 2 === 0) { // bass
      const g = ctx.createGain(); env(g, t, 0.005, 0.22 * I, spb * 1.6); g.connect(music);
      const lp = filt('lowpass', 300 + I * 500, 4); lp.connect(g);
      osc('sawtooth', mtof(root + (s % 8 === 6 ? 7 : 0)), t, spb * 2, lp);
    }
    if (I > 0.45 && s % 4 === 0) { // kick
      const g = ctx.createGain(); env(g, t, 0.002, 0.7 * I, 0.25); g.connect(music);
      const o = osc('sine', 120, t, 0.3, g); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    }
    if (I > 0.6 && s % 8 === 4) { // snare-ish clank
      const g = ctx.createGain(); env(g, t, 0.002, 0.25 * I, 0.16); g.connect(music);
      const bp = filt('bandpass', 1800, 1); bp.connect(g); noise(t, 0.2, bp);
    }
    if (I > 0.7 && s % 2 === 1) { // hats
      const g = ctx.createGain(); env(g, t, 0.001, 0.05 * I, 0.04); g.connect(music);
      const hp = filt('highpass', 7000); hp.connect(g); noise(t, 0.05, hp);
    }
    if (I < 0.5 && s % 8 === 0 && Math.random() < 0.6) { // sparse bell arpeggio (eerie, like distant keys)
      const n = CHORDS[M.chordIdx][Math.floor(Math.random() * 3)] + 12;
      const g = ctx.createGain(); env(g, t, 0.003, 0.05, 1.4); g.connect(music);
      osc('sine', mtof(n), t, 1.5, g); osc('sine', mtof(n) * 2.76, t, 0.5, g);
    }
    M.nextT += spb; M.step++;
  }
}

export const A = {
  get ready() { return !!ctx; },
  get tracks() { return TR; },
  init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master = ctx.createGain(); master.gain.value = G.settings.vol;
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.12;
    master.connect(comp); comp.connect(lim); lim.connect(ctx.destination);
    sfx = ctx.createGain(); sfx.connect(master);
    amb = ctx.createGain(); amb.connect(master);
    music = ctx.createGain(); music.gain.value = G.settings.music; music.connect(master);
    loadTracks();
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  },
  setVolume(v) { if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.05); },
  setMusicVolume(v) { if (music) music.gain.setTargetAtTime(v, ctx.currentTime, 0.05); },
  play(name, vol = 1, pan = 0, delay = 0, arg) {
    if (!ctx || !S[name]) return;
    S[name](ctx.currentTime + delay, out(vol, pan), arg);
    if (vol > 0.08) caption(name, pan);
  },
  // positional: attenuate + pan relative to the listener camera
  at(name, pos, vol = 1, arg) {
    if (!ctx || !G.camera) return;
    const cam = G.camera;
    tmp.copy(pos).sub(cam.position);
    const d = tmp.length();
    const v = vol / (1 + d * d * 0.012);
    if (v < 0.01) return;
    tmp.normalize();
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
    this.play(name, v, tmp.dot(right) * 0.8, 0, arg);
  },
  loop(name, on) { if (!ctx) return; if (on && !loops[name]) caption(name, 0, true); on ? startLoop(name) : stopLoop(name); },
  stopAllLoops() { Object.keys(loops).forEach((k) => stopLoop(k, 0.3)); this.outroEnd(0.4); },
  // the outro song, over the epilogue
  outro(vol = 0.95) {
    if (!ctx || !TR.outro) return 0;
    this.outroEnd(0.05); this.deathSongEnd(0.3); TR.duck = 1;
    const src = ctx.createBufferSource(); src.buffer = TR.outro; const g = ctx.createGain(); g.gain.value = vol;
    src.connect(g); g.connect(music); src.start();
    const o = { src, g }; TR.oSrc = o; src.onended = () => { if (TR.oSrc === o) { TR.oSrc = null; TR.duck = 0; } };
    G.caption && G.caption('outro song: "Jupiter 2011 Incident (Christmas Kids Remix)"', 0, 'outro');
    return TR.outro.duration;
  },
  outroEnd(fade = 2) {
    const o = TR.oSrc; if (!o || !ctx) return; TR.oSrc = null; TR.duck = 0;
    o.g.gain.setTargetAtTime(0.0001, ctx.currentTime, Math.max(0.03, fade / 4));
    setTimeout(() => { try { o.src.stop(); } catch (e) { } o.g.disconnect(); }, fade * 1000 + 400);
  },
  // the death song: the theme drops out and this swells in under the capture
  deathSong() {
    if (!ctx || !TR.death) return;
    this.deathSongEnd(0.3); TR.duck = 1;
    const src = ctx.createBufferSource(); src.buffer = TR.death; const g = ctx.createGain(); g.gain.value = 0.95;
    src.connect(g); g.connect(music); src.start();
    const d = { src, g }; TR.dSrc = d; src.onended = () => { if (TR.dSrc === d) { TR.dSrc = null; TR.duck = 0; } };
    G.caption && G.caption('a slow, mournful song begins', 0, 'deathsong');
  },
  deathSongEnd(fade = 3) {
    const d = TR.dSrc; TR.duck = 0; if (!d) return; TR.dSrc = null;
    d.g.gain.setTargetAtTime(0.0001, ctx.currentTime, Math.max(0.05, fade / 4));
    setTimeout(() => { try { d.src.stop(); } catch (e) { } d.g.disconnect(); }, fade * 1000 + 400);
  },
  // nth death of the story (0 = first): each one is creepier than the last
  scream(n = 0, vol = 1) {
    if (!ctx || !TR.scream) return;
    const s = ctx.createBufferSource(); s.buffer = screamVariant(n); s.playbackRate.value = 1;
    const g = ctx.createGain(); g.gain.value = vol; s.connect(g); g.connect(sfx); s.start();
    G.caption && G.caption(SCREAMCAPS[Math.min(6, n)], 0, 'scream');
  },
  music(on) { if (!ctx) return; if (on) musicStart(); },
  musicIntensity(v) { M.target = v; },
  musicBpm(b) { M.bpm = b; },
  update() { if (ctx) musicTick(); },
};
