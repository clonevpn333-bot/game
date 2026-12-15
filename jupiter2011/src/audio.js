// Procedural WebAudio: every sound in the game is synthesized here.
import { G, clamp, rand, THREE } from './core.js';
import MAIN_B64 from './assets/main.ogg';
import DEATH_B64 from './assets/death.ogg';
import SCREAM_B64 from './assets/scream.ogg';
import HORDE_B64 from './assets/horde.ogg';
import OUTRO_B64 from './assets/outro.ogg';
import MUSH_B64 from './assets/mushroom.ogg';   // dreams
import CAM_B64 from './assets/camcorder.ogg';   // the original camcorder-tape track
import CREDITS_B64 from './assets/credits.ogg';   // Mission 2's ending
import MENU_B64 from './assets/menu.ogg';
// THE MOTHER's voice (sea-monster recordings): growls, two roars, a call, and the wet rumble you hear when she's close
import MO_GROWL from './assets/mo_growl.ogg';
import MO_ROAR from './assets/mo_roar.ogg';
import MO_ROAR2 from './assets/mo_roar2.ogg';
import MO_CALL from './assets/mo_call.ogg';
import MO_NEAR from './assets/mo_near.ogg';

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
let clipC = null;
function clipCurve() { if (!clipC) { clipC = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 255.5 - 1; clipC[i] = Math.tanh(x * 4) * 0.8; } } return clipC; }
// ---------- running: wind buffeting the mic, the operator panting, all of it clipping ----------
const RUN = { on: false, amt: 0, breath: 0, bT: 0, inh: false, nodes: null, runFor: 0 };
function runNodes() {
  const ws = ctx.createWaveShaper(); ws.curve = clipCurve();
  const outG = ctx.createGain(); outG.gain.value = 0.55; ws.connect(outG); outG.connect(sfx);
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true; src.playbackRate.value = 0.5;
  const lp = filt('lowpass', 520, 0.7), hp = filt('highpass', 40); src.connect(hp); hp.connect(lp);
  const wind = ctx.createGain(); wind.gain.value = 0; lp.connect(wind); wind.connect(ws);
  const src2 = ctx.createBufferSource(); src2.buffer = noiseBuf; src2.loop = true; src2.playbackRate.value = 0.83;
  const bp = filt('bandpass', 1100, 1.6), bp2 = filt('peaking', 2400, 2); bp2.gain.value = 6; src2.connect(bp); bp.connect(bp2);
  const breath = ctx.createGain(); breath.gain.value = 0; bp2.connect(breath); breath.connect(ws);
  src.start(); src2.start();
  return { wind, lp, breath, bp };
}
function filt(type, f, q = 1) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }

// ---- gunshots: baked once into stereo samples (crack + blast + chest thump + bolt + metal-hull tail) ----
// cheaper than building a node graph per shot, and much meatier
function biq(x, type, f, q) {
  const w = 2 * Math.PI * f / ctx.sampleRate, cs = Math.cos(w), al = Math.sin(w) / (2 * q);
  let b0, b1, b2;
  if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; } else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; } else { b0 = al; b1 = 0; b2 = -al; }
  const a0 = 1 + al, a1 = -2 * cs / a0, a2 = (1 - al) / a0; b0 /= a0; b1 /= a0; b2 /= a0;
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
function hullVerb(x, delays, fb, damp) {
  const sr = ctx.sampleRate, out = new Float32Array(x.length), pre = Math.floor(sr * 0.009);
  for (const ms of delays) {
    const d = Math.floor(sr * ms / 1000), buf = new Float32Array(d); let p = 0, lp = 0;
    for (let i = 0; i < x.length; i++) { const o = buf[p]; lp = o * (1 - damp) + lp * damp; buf[p] = (i >= pre ? x[i - pre] : 0) + lp * fb; p = (p + 1) % d; out[i] += o; }
  }
  for (const [ms, g] of [[5.1, 0.6], [1.7, 0.6]]) {
    const d = Math.floor(sr * ms / 1000), buf = new Float32Array(d); let p = 0;
    for (let i = 0; i < out.length; i++) { const b = buf[p], v = out[i]; buf[p] = v + b * g; out[i] = b - v * g; p = (p + 1) % d; }
  }
  return out;
}
const GUN = {
  rifle: { dur: 0.95, crack: 0.0022, bf: 1150, bq: 0.8, bt: 0.03, f0: 58, f1: 150, tt: 0.05, drive: 2.4, fb: 0.8, wet: 0.3, damp: 0.38, ring: 390, bolt: [0.042, 0.07] },
  shotgun: { dur: 1.6, crack: 0.0034, bf: 640, bq: 0.7, bt: 0.07, f0: 40, f1: 112, tt: 0.12, drive: 3.2, fb: 0.85, wet: 0.42, damp: 0.32, ring: 300, bolt: [] },
};
const gunBufs = {};
function bakeGun(kind) {
  const P = GUN[kind], sr = ctx.sampleRate, n = Math.floor(sr * P.dur), out = [];
  for (let v = 0; v < 3; v++) {
    const j = 1 + (v - 1) * 0.07, nz = new Float32Array(n);
    for (let i = 0; i < n; i++) nz[i] = Math.random() * 2 - 1;
    const hi = biq(nz, 'hp', 2600, 0.7), body = biq(nz, 'bp', P.bf * j, P.bq), mid = biq(nz, 'lp', 4200, 0.7), clk = biq(nz, 'bp', 3300, 6);
    const dry = new Float32Array(n); let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let x = hi[i] * Math.exp(-t / P.crack) * 1.5;                                   // supersonic crack
      if (t < 0.0014) x += Math.sin(Math.PI * 2 * t / 0.0014) * 1.2;                 // N-wave snap
      x += body[i] * Math.exp(-t / (P.bt * j)) * 3.2 + mid[i] * Math.exp(-t / (P.bt * 0.45)) * 1.1;   // the blast
      const f = P.f0 * j + (P.f1 - P.f0) * Math.exp(-t / 0.016); ph += 2 * Math.PI * f / sr;
      x += Math.sin(ph) * Math.exp(-t / P.tt) * Math.min(1, t / 0.0008) * 1.3;         // the thump you feel in your chest
      for (const b of P.bolt) if (t >= b) x += clk[i] * Math.exp(-(t - b) / 0.006) * 0.9;   // bolt cycling
      dry[i] = x;
    }
    const td = Math.tanh(P.drive); let pk = 0;
    for (let i = 0; i < n; i++) { dry[i] = Math.tanh(dry[i] * P.drive) / td; pk = Math.max(pk, Math.abs(dry[i])); }
    for (let i = 0; i < n; i++) dry[i] /= pk;
    const src = biq(dry, 'lp', 3000, 0.7), buf = ctx.createBuffer(2, n, sr);
    const L = hullVerb(src, [31.7, 37.1, 41.3, 44.9], P.fb, P.damp), R = hullVerb(src, [33.3, 38.9, 42.7, 46.1], P.fb, P.damp);
    const rL = biq(L, 'bp', P.ring, 5), rR = biq(R, 'bp', P.ring * 1.06, 5);
    let m = 0; const ch = [new Float32Array(n), new Float32Array(n)];
    for (let i = 0; i < n; i++) {
      ch[0][i] = dry[i] + (L[i] + rL[i] * 0.6) * P.wet * 0.25; ch[1][i] = dry[i] + (R[i] + rR[i] * 0.6) * P.wet * 0.25;
      m = Math.max(m, Math.abs(ch[0][i]), Math.abs(ch[1][i]));
    }
    const fo = Math.floor(n * 0.25);
    for (let c = 0; c < 2; c++) { const d = ch[c]; for (let i = 0; i < n; i++) d[i] *= (0.95 / m) * (i > n - fo ? (n - i) / fo : 1); buf.getChannelData(c).set(d); }
    out.push(buf);
  }
  gunBufs[kind] = out;
}
let lastShot = -1;
function shot(kind, t, o) {
  if (!gunBufs[kind]) bakeGun(kind);
  const b = gunBufs[kind]; let k = (Math.random() * b.length) | 0; if (k === lastShot) k = (k + 1) % b.length; lastShot = k;
  const s = ctx.createBufferSource(); s.buffer = b[k]; s.playbackRate.value = rand(0.95, 1.05); s.connect(o); s.start(t);
}

// closed captions for sound effects
const CAPS = {
  jingle: 'kies jingling', keys: '"kies... kies..."', roar: 'metallic roar', glitch: 'signal distortion', boom: 'explosion',
  heartbeat: 'heartbeat', keydie: 'kie shatters', door: 'door hisses', hurt: 'Case grunts in pain', whoosh: 'something rushes past',
  radio: 'radio crackle', crit: 'metal cracks', pump: 'shotgun pumps', shatter: 'glass SHATTERS', fumble: 'the camera fumbles · hands scrambling for grip', ring: 'a high whine in your ears', creak: 'the hull groans',
};
const LOOPCAPS = { runwind: 'wind roaring in the mic · footsteps pounding', panting: 'heavy breathing', alarm: 'alarm blaring', wind: 'wind howling', rumble: 'deep rumbling', dread: 'low droning', hum: 'reactor humming', lullaby: 'a lullaby, sung in everyone\'s voices at once', cradle: 'the ring hums · air recyclers' };
const capT = {};
function caption(name, pan, loop) {
  const txt = (loop ? LOOPCAPS : CAPS)[name]; if (!txt || !G.caption) return;
  const now = performance.now(); if (capT[name] && now - capT[name] < (name === 'heartbeat' ? 6000 : 1600)) return; capT[name] = now;
  G.caption(txt, pan < -0.3 ? -1 : pan > 0.3 ? 1 : 0, name);
}

const S = {
  rifle(t, o) { shot('rifle', t, o); },
  shotgun(t, o) { shot('shotgun', t, o); S.pump(t + 0.36, o, 0.55); },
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
  shatter(t, o) {   // a window going: one crack, then a spray of glass
    const g0 = ctx.createGain(); env(g0, t, 0.001, 1.1, 0.25); g0.connect(o); const lp = filt('lowpass', 500); lp.connect(g0); noise(t, 0.3, lp, 0.6);
    for (let i = 0; i < 16; i++) {
      const tt = t + Math.random() * 0.7, g = ctx.createGain(); env(g, tt, 0.001, rand(0.15, 0.5), rand(0.02, 0.08)); g.connect(o);
      const bp = filt('bandpass', rand(3500, 9000), 8); bp.connect(g); noise(tt, 0.1, bp);
    }
  },
  ring(t, o) {      // tinnitus after the impact
    const g = ctx.createGain(); env(g, t, 0.05, 0.16, 5.5); g.connect(o); osc('sine', 6400, t, 5.6, g); osc('sine', 6430, t, 5.6, g);
  },
  creak(t, o) {     // the hull bending: a slow metal groan
    const g = ctx.createGain(); env(g, t, 0.3, 0.6, 1.6); g.connect(o);
    const bp = filt('bandpass', 180, 6); bp.connect(g);
    const os = osc('sawtooth', rand(55, 80), t, 2, bp); os.frequency.linearRampToValueAtTime(rand(35, 50), t + 1.9);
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
  // a running footfall picked up through the camera body: a low slam, clipped by the mic
  thud(t, o) {
    const ws = ctx.createWaveShaper(); ws.curve = clipCurve(); ws.connect(o);
    const g = ctx.createGain(); env(g, t, 0.002, 0.9, 0.11); g.connect(ws);
    const s = osc('sine', 85, t, 0.16, g); s.frequency.exponentialRampToValueAtTime(38, t + 0.12);
    const g2 = ctx.createGain(); env(g2, t, 0.001, 0.5, 0.06); g2.connect(ws); const lp = filt('lowpass', 380); lp.connect(g2); noise(t, 0.09, lp);
    const g3 = ctx.createGain(); env(g3, t + 0.01, 0.002, 0.12, 0.05); g3.connect(o); const bp = filt('bandpass', 2600, 2); bp.connect(g3); noise(t + 0.01, 0.06, bp);   // the strap and the gear rattling
  },
  // the camera nearly dropped: a grab thump on the body, the plastic rattling, hands rubbing the mic
  fumble(t, o) {
    S.thud(t, o);
    for (let i = 0; i < 5; i++) { const tt = t + 0.04 + i * (0.05 + Math.random() * 0.06); const g = ctx.createGain(); env(g, tt, 0.001, 0.25 * (1 - i * 0.15), 0.03); g.connect(o); const b = filt('bandpass', 1800 + Math.random() * 2200, 3); b.connect(g); noise(tt, 0.04, b); }
    const g = ctx.createGain(); env(g, t + 0.05, 0.03, 0.3, 0.4); g.connect(o); const lp = filt('lowpass', 700); lp.connect(g); noise(t + 0.05, 0.5, lp, 0.6);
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
  } else if (name === 'lullaby') {
    // a music box and a choir of everyone it has copied, one of them always a little flat
    const mel = [69, 72, 71, 69, 67, 69, 64, 0, 65, 69, 67, 65, 64, 62, 64, 0], beat = 0.62, N = mel.length * 18;
    const box = ctx.createOscillator(); box.type = 'sine'; const bg = ctx.createGain(); bg.gain.value = 0; box.connect(bg); bg.connect(g); box.start(); nodes.push(box);
    const vf = filt('bandpass', 820, 1.4); vf.connect(g);
    const vs = [[0, 0.16, 'triangle'], [7, 0.12, 'triangle'], [-0.6, 0.1, 'sawtooth']].map(([det, v, ty]) => {
      const o = ctx.createOscillator(); o.type = ty; const og = ctx.createGain(); og.gain.value = 0; o.connect(og); og.connect(vf); o.start(); nodes.push(o);
      const vib = ctx.createOscillator(); vib.frequency.value = 5 + det * 0.1; const vg = ctx.createGain(); vg.gain.value = 4; vib.connect(vg); vg.connect(o.frequency); vib.start(); nodes.push(vib);
      return { o, og, det, v };
    });
    for (let i = 0; i < N; i++) {
      const m = mel[i % mel.length], tt = t + 0.5 + i * beat; if (!m) continue;
      box.frequency.setValueAtTime(mtof(m + 12), tt); bg.gain.setValueAtTime(0.0001, tt); bg.gain.linearRampToValueAtTime(0.22, tt + 0.01); bg.gain.exponentialRampToValueAtTime(0.0001, tt + beat * 0.95);
      for (const vv of vs) {
        const drift = vv.det < 0 ? vv.det * (1 + (i / N) * 2) : vv.det;   // the flat one gets flatter
        vv.o.frequency.setValueAtTime(mtof(m - 12 + drift), tt);
        vv.og.gain.setValueAtTime(0.0001, tt); vv.og.gain.linearRampToValueAtTime(vv.v, tt + beat * 0.35); vv.og.gain.linearRampToValueAtTime(0.0001, tt + beat * 0.98);
      }
    }
    g.gain.setTargetAtTime(0.5, t, 2);
  } else if (name === 'cradle') {
    // the ring: a soft rotating whoosh and a warm low hum. Meant to be calming.
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = 0.6; const lp = filt('lowpass', 420); s.connect(lp); lp.connect(g); s.start(); nodes.push(s);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09; const lg = ctx.createGain(); lg.gain.value = 140; lfo.connect(lg); lg.connect(lp.frequency); lfo.start(); nodes.push(lfo);
    for (const [f, v] of [[73.4, 0.12], [110, 0.05]]) { const o = ctx.createOscillator(); o.frequency.value = f; const og = ctx.createGain(); og.gain.value = v; o.connect(og); og.connect(g); o.start(); nodes.push(o); }
    g.gain.setTargetAtTime(0.16, t, 2);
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

// ---- background tracks: menu theme, camcorder logs, dreams (one at a time, looped, decoded on demand) ----
const BG = { want: null, name: null, src: null, g: null, bufs: {}, loading: {}, pos: {}, t0: 0, off: 0 };
const BG_DEF = {
  menu: [MENU_B64, 0.5, 'eerie synth music'],
  cam: [CAM_B64, 0.8, 'uneasy music, like an old home video'],
  credits: [CREDITS_B64, 0.6, 'slow, sad credits music'],
  dream: [MUSH_B64, 0.6, 'warped, dreamlike music'],
};
function bgApply() {
  if (!ctx) return;
  const w = BG.want;
  if (BG.name === w && (BG.src || !w)) return;
  if (BG.src) {
    const { src, g } = BG; g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.35);
    // remember where it was, so a song interrupted by another (log -> dream -> log) picks up where it left off
    if (w) BG.pos[BG.name] = (BG.off + ctx.currentTime - BG.t0) % src.buffer.duration; else BG.pos = {};
    setTimeout(() => { try { src.stop(); } catch (e) { } g.disconnect(); }, 1600);
    BG.src = null; BG.g = null;
  }
  if (!w) BG.pos = {};
  BG.name = w;
  if (!w) return;
  // keep memory low on cheap laptops: the menu theme and the in-game tracks are never both held
  for (const k of Object.keys(BG.bufs)) if ((k === 'menu') !== (w === 'menu')) delete BG.bufs[k];
  const buf = BG.bufs[w];
  if (!buf) {
    if (!BG.loading[w]) { BG.loading[w] = 1; decode(BG_DEF[w][0]).then((b) => { BG.loading[w] = 0; if (b) BG.bufs[w] = b; if (BG.want === w && !BG.src) { BG.name = null; bgApply(); } }); }
    return;
  }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const g = ctx.createGain(); g.gain.value = 0.0001; g.gain.setTargetAtTime(BG_DEF[w][1], ctx.currentTime, 0.5);
  src.connect(g); g.connect(music); BG.off = BG.pos[w] || 0; BG.t0 = ctx.currentTime; src.start(0, BG.off); BG.src = src; BG.g = g;
  if (G.caption) G.caption('♪ ' + BG_DEF[w][2], 0, 'bgm');
}
// ---- recorded tracks: main theme (seamless loop), death song, the scream ----
const TR = { horde: null, main: null, death: null, scream: null, mainSrc: null, mainGain: null, mainLp: null, dSrc: null, duck: 0, screams: {} };
const MAIN_LEN = 2892548 / 48000;          // exact loop length of main.ogg (the original walking-around theme, both missions)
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
  Promise.all([MO_GROWL, MO_ROAR, MO_ROAR2, MO_CALL, MO_NEAR].map(decode)).then(([g, r, r2, c, n]) => { TR.mo = { growl: g, roar: r, roar2: r2, call: c, near: n }; });
  if (M.on) startMainTrack();
}
function startMainTrack() {
  if (!TR.main || TR.mainSrc) return;
  const src = ctx.createBufferSource(); src.buffer = TR.main; src.loop = true;
  src.loopStart = 0; src.loopEnd = Math.min(TR.main.duration, MAIN_LEN);
  TR.mainLp = filt('lowpass', 900, 0.4); TR.mainGain = ctx.createGain(); TR.mainGain.gain.value = 0.0001;
  TR.shaper = ctx.createWaveShaper(); TR.shaper.curve = distCurve(0); TR.distLv = 0; TR.dist = 0;
  src.connect(TR.shaper); TR.shaper.connect(TR.mainLp); TR.mainLp.connect(TR.mainGain); TR.mainGain.connect(music); src.start(); TR.mainSrc = src;
  if (M.padGain) M.padGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.5);   // the synth score bows out
}
// the more keys (and the bigger they are), the more the theme tears itself apart
const DCURVES = [];
function distCurve(lv) {
  if (DCURVES[lv]) return DCURVES[lv];
  const n = 2048, c = new Float32Array(n), dr = 1 + lv * lv * 0.9, td = Math.tanh(dr), q = lv >= 4 ? Math.pow(2, 12 - lv) : 0;
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1) * 2 - 1; let y = Math.tanh(x * dr) / td;
    if (q) y = Math.round(y * q) / q;                       // bit-crush at the top end
    if (lv >= 6) y = y * 0.8 + Math.sin(x * 9 * lv) * 0.06 * (lv - 5);   // grit/foldback
    c[i] = y;
  }
  return (DCURVES[lv] = c);
}
let CRUSH = null;
function crushCurve() {   // a cheap speaker driven too hard: soft clip, then quantised
  if (CRUSH) return CRUSH;
  const n = 1024; CRUSH = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; CRUSH[i] = Math.round(Math.tanh(x * 5) / Math.tanh(5) * 9) / 9; }
  return CRUSH;
}
function threat() {
  if (G.mode !== 'play' || !G.enemies) return 0;
  let t = 0;
  for (const e of G.enemies) { if (e.dead) continue; if (e.cfg) t += e.cfg.scale * e.cfg.scale; else if (e.active) t += 2.2; }
  return Math.min(1, t / 3.2);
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
    const duck = TR.duck || BG.src, now = ctx.currentTime, g = duck ? 0.0001 : (0.32 + I * 0.68) * 0.8;
    TR.mainGain.gain.setTargetAtTime(g, now, duck ? 0.5 : 1.2);
    TR.mainLp.frequency.setTargetAtTime(650 + Math.pow(I, 1.4) * 15000, now, 0.8);
    TR.dist += (threat() - TR.dist) * 0.03;
    const lv = Math.round(TR.dist * 8);
    if (lv !== TR.distLv) { TR.distLv = lv; TR.shaper.curve = distCurve(lv); }
    // warped tape: the pitch sags and wobbles under a swarm
    TR.mainSrc.playbackRate.setTargetAtTime(1 - TR.dist * 0.07 + Math.sin(now * (2 + TR.dist * 5)) * TR.dist * 0.025, now, 0.1);
    if (TR.dist > 0.05) TR.mainGain.gain.setTargetAtTime(g * (1 - TR.dist * 0.3), now, 0.6);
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
  get bgmNow() { return BG.src ? BG.name : null; },
  get bgmWant() { return BG.want; },
  get guns() { return gunBufs; },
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
    loadTracks(); bgApply();
    setTimeout(() => { try { bakeGun('rifle'); bakeGun('shotgun'); } catch (e) { } }, 400);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  },
  raw() { return ctx ? { ctx, amb, sfx, noiseBuf } : null; },
  // someone talking over the radio: not words, a voice-shaped murmur squeezed through a cheap speaker.
  // Syllables of a buzzing glottal source through two moving formants, band-limited, clipped, hissing.
  murmur(dur, who = '', vol = 0.5, whisper = false) {
    if (!ctx || !noiseBuf || dur <= 0) return { stop() {} };
    let h = 0; for (const ch of String(who)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const f0 = 95 + (h % 90), t0 = ctx.currentTime + 0.05, end = t0 + dur;
    const o = out(vol, 0);
    const ws = whisper ? ctx.createGain() : ctx.createWaveShaper(); if (!whisper) ws.curve = clipCurve();
    const hp = filt('highpass', whisper ? 900 : 420, 0.8), lp = filt('lowpass', whisper ? 7000 : 2700, 0.9); ws.connect(hp); hp.connect(lp); lp.connect(o);
    const src = ctx.createOscillator(); src.type = 'sawtooth'; src.frequency.value = f0;
    const amp = ctx.createGain(); amp.gain.value = 0;
    const F1 = filt('bandpass', 500, 4), F2 = filt('bandpass', 1500, 6), mix = ctx.createGain(); mix.gain.value = 2.2;
    if (!whisper) src.connect(amp); amp.connect(F1); amp.connect(F2); F1.connect(mix); F2.connect(mix); mix.connect(ws);
    // breathy consonants and the carrier hiss
    const nz = ctx.createBufferSource(); nz.buffer = noiseBuf; nz.loop = true;
    const nf = filt('bandpass', 3000, 1.2), ng = ctx.createGain(); ng.gain.value = 0; nz.connect(nf); nf.connect(ng); ng.connect(ws);
    if (whisper) { const wn = filt('highpass', 300); nz.connect(wn); wn.connect(amp); F1.Q.value = 2; F2.Q.value = 3; mix.gain.value = 4; }
    const hiss = ctx.createGain(); hiss.gain.value = whisper ? 0 : 0.035; const hf = filt('bandpass', 2200, 0.5); nz.connect(hf); hf.connect(hiss); hiss.connect(hp);
    let t = t0, word = 0;
    while (t < end - 0.1) {
      const syl = 0.08 + Math.random() * 0.14, pk = 0.35 + Math.random() * 0.65;
      amp.gain.setTargetAtTime(pk, t, 0.015); amp.gain.setTargetAtTime(0.04, t + syl * 0.75, 0.02);
      src.frequency.setTargetAtTime(f0 * (0.85 + Math.random() * 0.35) * (word === 0 ? 1.08 : 1), t, 0.03);
      F1.frequency.setTargetAtTime(300 + Math.random() * 520, t, 0.02); F2.frequency.setTargetAtTime(900 + Math.random() * 1400, t, 0.02);
      if (Math.random() < 0.3) { ng.gain.setTargetAtTime(0.35, t, 0.008); ng.gain.setTargetAtTime(0, t + 0.05, 0.015); }
      t += syl; word++;
      if (word > 2 + Math.random() * 4) { word = 0; t += 0.08 + Math.random() * (Math.random() < 0.2 ? 0.45 : 0.15); }   // gaps between words, now and then a breath
    }
    amp.gain.setTargetAtTime(0, end, 0.03); hiss.gain.setTargetAtTime(0, end, 0.03);
    src.start(t0); nz.start(t0); src.stop(end + 0.3); nz.stop(end + 0.3);
    if (!whisper) S.radio(end + 0.02, out(vol * 0.7, 0));   // the key comes off: squelch
    return { stop() { try { const n = ctx.currentTime; amp.gain.cancelScheduledValues(n); amp.gain.setTargetAtTime(0, n, 0.02); hiss.gain.setTargetAtTime(0, n, 0.02); ng.gain.cancelScheduledValues(n); ng.gain.setTargetAtTime(0, n, 0.02); src.stop(n + 0.15); nz.stop(n + 0.15); } catch (e) { } } };
  },
  // called every frame with how hard the operator is running (0..1)
  running(amt, dt) {
    if (!ctx || !noiseBuf) return;
    RUN.amt += (amt - RUN.amt) * Math.min(1, dt * (amt > RUN.amt ? 5 : 2.5));
    RUN.runFor = amt > 0.5 ? RUN.runFor + dt : Math.max(0, RUN.runFor - dt * 0.5);
    const tired = Math.min(1, RUN.runFor / 2.5);                 // panting builds up, and lingers after you stop
    RUN.breath += ((amt > 0.5 ? 0.4 + tired * 0.6 : tired * 0.8) - RUN.breath) * Math.min(1, dt * 1.5);
    if (RUN.amt < 0.01 && RUN.breath < 0.02) { if (RUN.on && RUN.nodes) { RUN.nodes.wind.gain.setTargetAtTime(0, ctx.currentTime, 0.05); RUN.nodes.breath.gain.setTargetAtTime(0, ctx.currentTime, 0.05); } RUN.on = false; RUN.capd = false; return; }
    if (!RUN.nodes) RUN.nodes = runNodes();
    RUN.on = true;
    if (RUN.amt > 0.4 && !RUN.capd) { RUN.capd = true; caption('runwind', 0, true); } else if (RUN.amt < 0.1) RUN.capd = false;
    const n = RUN.nodes, t = ctx.currentTime, gust = 0.55 + 0.45 * Math.sin(t * 2.3) * Math.sin(t * 0.9 + 1) + Math.random() * 0.25;
    n.wind.gain.setTargetAtTime(RUN.amt * 0.9 * gust, t, 0.04);
    n.lp.frequency.setTargetAtTime(380 + 500 * gust * RUN.amt, t, 0.06);
    // in, out: ragged, faster when running
    RUN.bT -= dt; if (RUN.bT <= 0) { RUN.inh = !RUN.inh; RUN.bT = (amt > 0.5 ? 0.32 : 0.55) * (0.8 + Math.random() * 0.45); if (RUN.breath > 0.35 && !RUN.inh) caption('panting', 0, true); }
    n.breath.gain.setTargetAtTime(RUN.breath * 0.32 * (RUN.inh ? 0.55 : 1) * (RUN.bT > 0.08 ? 1 : 0.2), t, 0.05);
    n.bp.frequency.setTargetAtTime(RUN.inh ? 1500 : 950, t, 0.05);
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
    this.bgm(null);
    this.outroEnd(0.05); this.deathSongEnd(0.3); TR.duck = 1;
    const src = ctx.createBufferSource(); src.buffer = TR.outro; const g = ctx.createGain(); g.gain.value = vol;
    src.connect(g); g.connect(music); src.start();
    const o = { src, g, t0: ctx.currentTime }; TR.oSrc = o; src.onended = () => { if (TR.oSrc === o) { TR.oSrc = null; TR.duck = 0; } };
    G.caption && G.caption('outro song: "Jupiter 2011 Incident (Christmas Kids Remix)"', 0, 'outro');
    return TR.outro.duration;
  },
  // seconds into the outro song, or -1 when it isn't playing
  outroTime() { const o = TR.oSrc; return o && ctx ? ctx.currentTime - o.t0 : -1; },
  outroEnd(fade = 2) {
    const o = TR.oSrc; if (!o || !ctx) return; TR.oSrc = null; TR.duck = 0;
    o.g.gain.setTargetAtTime(0.0001, ctx.currentTime, Math.max(0.03, fade / 4));
    setTimeout(() => { try { o.src.stop(); } catch (e) { } o.g.disconnect(); }, fade * 1000 + 400);
  },
  // THE MOTHER. kind: growl | roar | roar2 | call. A slice of the growl reel each time, so it never repeats the same way.
  monster(kind = 'growl', vol = 1, len = 0) {
    if (!ctx || !TR.mo || !TR.mo[kind]) return;
    const b = TR.mo[kind], src = ctx.createBufferSource(); src.buffer = b; src.playbackRate.value = 0.9 + Math.random() * 0.15;
    const g = ctx.createGain(); g.gain.value = vol; src.connect(g); g.connect(sfx);
    const off = kind === 'growl' ? Math.random() * Math.max(0, b.duration - 3) : 0, dur = len || (kind === 'growl' ? 2.2 + Math.random() * 1.6 : b.duration);
    const t = ctx.currentTime; src.start(t, off, dur); g.gain.setValueAtTime(vol, t + Math.max(0, dur - 0.3)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    G.caption && G.caption({ growl: 'a huge wet growl', roar: 'a deafening ROAR', roar2: 'a ROAR · closer', call: 'a long low call echoes through the cave' }[kind], 0, 'mo' + kind);
  },
  // how close she is, 0..1: the wet rumble swells, and past halfway the death song comes in
  monsterNear(k) {
    if (!ctx || !TR.mo) return;
    if (!TR.moN) { const src = ctx.createBufferSource(); src.buffer = TR.mo.near; src.loop = true; const g = ctx.createGain(); g.gain.value = 0; src.connect(g); g.connect(sfx); src.start(); TR.moN = { src, g }; }
    TR.moN.g.gain.setTargetAtTime(Math.min(1, k) * 1.1, ctx.currentTime, 0.4);
    if (k > 0.5 && !TR.dSrc && !TR.moSong) { TR.moSong = 1; this.deathSong(); }
    if (k < 0.15 && TR.moSong) { TR.moSong = 0; this.deathSongEnd(4); }
    if (k > 0.05 && Math.random() < 0.0022 * (0.3 + k)) this.monster('growl', 0.4 + k * 0.6);
    if (k > 0.3 && !TR.moCap) { TR.moCap = 1; G.caption && G.caption('a wet rumble · close · something very big breathing', 0, 'monear'); } else if (k < 0.15) TR.moCap = 0;
  },
  monsterQuiet() { if (TR.moN) { const n = TR.moN; TR.moN = null; n.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3); setTimeout(() => { try { n.src.stop(); } catch (e) { } }, 1500); } if (TR.moSong) { TR.moSong = 0; this.deathSongEnd(3); } },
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
  // somebody dying on the radio, heard through the old suit speakers: a scream crushed to mid-band and clipping, the mic
  // thumping with each blow, the signal dropping in and out, then a squelch and static. Never shown, only heard.
  radioDeath({ pitch = 1, stabs = 4, dur = 4.4, vol = 0.85, who = '' } = {}) {
    if (!ctx) return dur;
    const t = ctx.currentTime + 0.05, o = out(vol, 0);
    const hp = filt('highpass', 480, 0.7), pk = filt('peaking', 1600, 1.4), lp = filt('lowpass', 2900, 1.1); pk.gain.value = 10;
    const ws = ctx.createWaveShaper(); ws.curve = crushCurve(); const gate = ctx.createGain();
    hp.connect(pk); pk.connect(ws); ws.connect(lp); lp.connect(gate); gate.connect(o);
    for (let k = 0.4; k < dur - 0.5; k += rand(0.12, 0.45)) gate.gain.setValueAtTime(Math.random() < 0.22 ? 0.04 : 1, t + k);   // dropouts
    gate.gain.setValueAtTime(1, t + dur - 0.5); gate.gain.setValueAtTime(0.0001, t + dur);
    if (TR.scream) { const sc = ctx.createBufferSource(); sc.buffer = TR.scream; sc.playbackRate.value = pitch; const g = ctx.createGain(); g.gain.value = 1.8; sc.connect(g); g.connect(hp); sc.start(t + 0.1); sc.stop(t + dur - 0.3); }
    let ts = t + 0.7;
    for (let i = 0; i < stabs; i++) {   // the blows, through the mic: dull wet thuds that overload it
      const g = ctx.createGain(); env(g, ts, 0.002, 2.2, 0.2); g.connect(pk);
      const b = filt('lowpass', 700, 0.9); b.connect(g); noise(ts, 0.24, b, 0.35); osc('sine', 140, ts, 0.14, g).frequency.exponentialRampToValueAtTime(60, ts + 0.14);
      ts += rand(0.42, 0.7);
    }
    for (let k = 0; k < 14; k++) { const tc = t + rand(0, dur), g = ctx.createGain(); env(g, tc, 0.001, rand(0.3, 0.9), 0.03); g.connect(pk); const b = filt('bandpass', rand(2000, 4200), 3); b.connect(g); noise(tc, 0.05, b); }   // crackle
    { const g = ctx.createGain(); env(g, t + dur, 0.004, 0.35, 0.9); g.connect(o); const b = filt('bandpass', 2400, 0.6); b.connect(g); noise(t + dur, 1, b); S.radio(t + dur + 0.95, o); }   // static, then squelch
    if (G.caption) {
      G.caption(`over your suit speakers · ${who ? who + ' ' : ''}screaming · the mic clipping`, 0, 'radiodeath');
      setTimeout(() => G.caption('heavy, wet thuds over the radio · again · again', 0, 'radiodeath2'), 900);
      setTimeout(() => G.caption('the channel cuts to static', 0, 'radiodeath3'), dur * 1000);
    }
    return dur + 1.2;
  },
  // background track: 'menu' | 'cam' | 'dream' | null
  bgm(name) { BG.want = name || null; bgApply(); },
  music(on) { if (!ctx) return; if (on) musicStart(); },
  musicIntensity(v) { M.target = v; },
  musicBpm(b) { M.bpm = b; },
  update() { if (ctx) musicTick(); },
};
