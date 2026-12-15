// The dread director: small, unpredictable unease while you walk around on your own (Mission One only).
// Every effect here comes from a research finding:
//  - uncertainty: de Berker et al. 2016 (Nature Communications). Stress peaked when a threat was a coin flip, and was
//    lowest when it was certain either way. So the timing is random, and about half of the "events" are only build-up.
//  - feeling of a presence: Blanke et al. 2014 (Current Biology). Feedback from your own movement, arriving a moment late,
//    made people feel somebody was standing behind them. So: footsteps that follow yours half a second late, and one more
//    step after you stop.
//  - nonlinear sound: Blumstein et al. 2010/2012 (Biology Letters). Abrupt frequency jumps, subharmonics and noise, like
//    an animal's alarm scream, are hard to ignore. So: the ship's hum sometimes breaks.
//  - looming: Neuhoff. A sound that gets louder feels like it's coming at you, faster than it really is. So: a swell that
//    cuts to dead silence before it arrives.
//  - false heartbeat: Ehlers et al. 1988, and later work. Hearing your own heart speed up raises anxiety. So the HUD heart
//    rate and the heartbeat climb before something happens (and sometimes nothing happens).
//  - near-infrasound: the 2003 Angliss / NPL 17 Hz concert. Evidence is mixed and laptop speakers can't play it, so this
//    is only a faint 19 Hz beat between two low tones, at the higher levels.
//  - the sweet spot: Andersen, Clasen et al. 2020 (Psychological Science). Enjoyment peaks at moderate fear, so the
//    director backs off after a busy stretch instead of piling on.
import { G, rand, clamp } from './core.js';
import { A } from './audio.js';
import { HUD } from './hud.js';

const D = { level: 0, heat: 0, next: 30, pre: 0, plan: null, echo: 0, stepPrev: 0, lastStep: 0, bed: null, bedLvl: 0, told: false };
export const Dread = D;
const NAME = { case: 'Case', darren: 'Darren', forest: 'Forrest', matteo: 'Mateo', joe: 'Joe' };

// how uneasy each Mission One chapter is (the prologue and launch day: none at all)
const LEVEL = { 0: 0, 1: 0, 2: 0.15, 3: 0.35, 4: 0.3, 5: 0.6, 6: 0.55, 7: 0.75, 8: 0.85, 9: 0.7 };
export function dreadChapter(n) { D.level = LEVEL[n] ?? 0; D.heat = 0; D.pre = 0; D.plan = null; D.echo = 0; D.told = false; D.next = rand(25, 45); }

const free = () => G.mode === 'play' && G.campaign === 'main' && G.player && G.player.controls && !G.forceLook && !G.skipping && !G.paused
  && G.gameTime - (G.lastLineT || -99) > 3.5;

// ---- the effects
function knock() {
  const P = G.player.pos, a = rand(0, 6.28), d = rand(6, 11), p = P.clone(); p.x += Math.cos(a) * d; p.z += Math.sin(a) * d; p.y = 1.3;
  const n = Math.random() < 0.4 ? 2 : 3;                   // sometimes it stops one short
  for (let i = 0; i < n; i++) setTimeout(() => A.at('door', p, 0.55), i * 520);
  if (D.level >= 0.5 && G.fumble) setTimeout(() => G.fumble(0.25 + D.level * 0.2), 120);   // a flinch at the first one
  HUD.caption(n === 3 ? 'three knocks, somewhere inside the wall' : 'two knocks inside the wall... and no third', 0, 'dk' + n);
}
function humBreak() {
  const r = A.raw(); if (!r) return; const { ctx, amb } = r, t = ctx.currentTime;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + 0.04); g.gain.setValueAtTime(0.16, t + 1.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6); g.connect(amb);
  const o = ctx.createOscillator(); o.type = 'sawtooth';      // the hum's own pitch, jumping: a frequency break
  o.frequency.setValueAtTime(55, t); o.frequency.setValueAtTime(83, t + 0.32); o.frequency.setValueAtTime(52, t + 0.55); o.frequency.setValueAtTime(110, t + 0.8); o.frequency.setValueAtTime(55, t + 1.0);
  const sub = ctx.createOscillator(); sub.frequency.setValueAtTime(27.5, t + 0.32); const sg = ctx.createGain(); sg.gain.value = 0.7; sub.connect(sg); sg.connect(g);   // a subharmonic
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; o.connect(lp); lp.connect(g);
  const n = ctx.createBufferSource(); n.buffer = r.noiseBuf; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.8;
  const ng = ctx.createGain(); ng.gain.setValueAtTime(0, t); ng.gain.setValueAtTime(0.5, t + 0.55); ng.gain.setValueAtTime(0, t + 0.75); n.connect(bp); bp.connect(ng); ng.connect(g);   // a chaotic noise burst
  for (const s of [o, sub, n]) { s.start(t); s.stop(t + 1.7); }
  HUD.caption('the ship\'s hum stutters, like something choking', 0, 'dhum');
}
function loomCut() {
  const r = A.raw(); if (!r) return; const { ctx, amb } = r, t = ctx.currentTime, up = rand(3, 5);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + up); g.gain.setValueAtTime(0.0001, t + up + 0.01);
  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (pan) { pan.pan.value = rand(-0.9, 0.9); g.connect(pan); pan.connect(amb); } else g.connect(amb);
  const n = ctx.createBufferSource(); n.buffer = r.noiseBuf; n.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(220, t); bp.frequency.exponentialRampToValueAtTime(1400, t + up); n.connect(bp); bp.connect(g);
  const o = ctx.createOscillator(); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(140, t + up); const og = ctx.createGain(); og.gain.value = 0.3; o.connect(og); og.connect(g);
  n.start(t); o.start(t); n.stop(t + up + 0.05); o.stop(t + up + 0.05);
  setTimeout(() => G.fumble && G.fumble(0.3), up * 1000);   // the silence lands; the hands jump
  // then the room goes dead quiet for a moment: the hum drops out too
  amb.gain.setValueAtTime(amb.gain.value, t + up); amb.gain.setValueAtTime(0.0001, t + up + 0.02); amb.gain.setTargetAtTime(1, t + up + 2.2, 0.6);
  HUD.caption('a sound, getting louder, coming closer', 0, 'dloom');
  setTimeout(() => HUD.caption('...then nothing. Even the hum stops.', 0, 'dloom2'), up * 1000);
}
function whisper() {
  const r = A.raw(); if (!r) return; const { ctx, sfx } = r, t = ctx.currentTime + 0.05;
  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null, g = ctx.createGain(); g.gain.value = 0;
  if (pan) { pan.pan.value = Math.random() < 0.5 ? -0.85 : 0.85; g.connect(pan); pan.connect(sfx); } else g.connect(sfx);
  const n = ctx.createBufferSource(); n.buffer = r.noiseBuf; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3; n.connect(bp); bp.connect(g);
  // two breathy syllables, shaped like a name
  bp.frequency.setValueAtTime(1800, t); bp.frequency.setValueAtTime(5200, t + 0.2); bp.frequency.setValueAtTime(1500, t + 0.42); bp.frequency.setValueAtTime(4400, t + 0.6);
  for (const [a, b] of [[0, 0.3], [0.42, 0.75]]) { g.gain.setValueAtTime(0, t + a); g.gain.linearRampToValueAtTime(0.09, t + a + 0.05); g.gain.linearRampToValueAtTime(0, t + b); }
  n.start(t); n.stop(t + 0.8);
  HUD.caption(`a whisper, right next to your ear: "${NAME[G.odyPov] || 'Case'}"`, 0, 'dwh');
}
function hudLie() { G.clockBase = (G.clockBase || 0) - rand(3, 9); G.glitchT = Math.max(G.glitchT || 0, 0.25); }   // the REC clock skips back

// the low bed: two low tones 18.9 Hz apart, so they beat at near-infrasound
function bed(on, lvl) {
  const r = A.raw(); if (!r) return; const { ctx, amb } = r;
  if (on && !D.bed) {
    const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(amb); const nodes = [];
    for (const f of [41, 59.9]) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(g); o.start(); nodes.push(o); }
    D.bed = { g, nodes };
  }
  if (D.bed) D.bed.g.gain.setTargetAtTime(on ? 0.05 * lvl : 0.0001, ctx.currentTime, 2);
  if (!on && D.bed && lvl === 0) { const b = D.bed; D.bed = null; setTimeout(() => b.nodes.forEach((o) => o.stop()), 6000); }
}

const EVENTS = [
  { k: 'knock', min: 0.1, w: 3, run: knock },
  { k: 'hud', min: 0.1, w: 1.5, run: hudLie },
  { k: 'hum', min: 0.2, w: 2, run: humBreak },
  { k: 'echo', min: 0.3, w: 3, run: () => { D.echo = rand(8, 14); D.echoTold = false; } },
  { k: 'loom', min: 0.3, w: 2, run: loomCut },
  { k: 'whisper', min: 0.45, w: 1.2, run: whisper },
];

export function updateDread(dt) {
  const on = D.level > 0 && G.mode === 'play' && G.campaign === 'main';
  // the low bed only from the middle of the story on, and only while it's quiet
  const want = on && D.level >= 0.5 ? D.level : 0;
  if (want !== D.bedLvl) { D.bedLvl = want; bed(want > 0, want); if (want > 0 && !D.told) { D.told = true; HUD.caption('a low pressure in the air, felt more than heard', 0, 'dbed'); } }
  D.heat = Math.max(0, D.heat - dt / 25);
  // the heartbeat you hear: a little anticipation, a little after-shock
  G.dreadFear = on ? clamp(D.pre * 0.45 + D.heat * 0.35, 0, 0.55) : 0;
  if (!on) { D.echo = 0; return; }
  // the echo: someone walking half a step behind you
  if (D.echo > 0) {
    D.echo -= dt;
    const P = G.player, sd = P ? P.stepDist || 0 : 0;
    if (P && sd < D.stepPrev - 0.5) {   // you just took a step
      D.lastStep = G.gameTime;
      A.play('step', 0.075, rand(-0.5, 0.5), rand(0.42, 0.58), 'metal');
      if (!D.echoTold) { D.echoTold = true; HUD.caption('footsteps behind you, half a step after yours', 0, 'decho'); }
    }
    D.stepPrev = sd;
    // you stop. It takes one more step.
    if (D.echoTold && G.gameTime - D.lastStep > 0.9 && D.lastStep > 0) { A.play('step', 0.09, rand(-0.3, 0.3), 0.05, 'metal'); HUD.caption('one more step behind you. Then it stops too.', 0, 'decho2'); D.echo = 0; D.lastStep = 0; }
    if (D.echo <= 0) D.lastStep = 0;
    return;
  }
  if (!free()) return;
  // anticipation: the heart climbs before something (or nothing) happens
  if (D.plan) {
    D.pre = Math.min(1, D.pre + dt / 4);
    if (D.pre >= 1) {
      const ev = D.plan; D.plan = null; D.pre = 0;
      if (ev.k !== 'none') { ev.run(); D.heat = Math.min(1, D.heat + 0.45); }
      D.next = rand(0.6, 1.4) * (75 - D.level * 50) * (1 + D.heat * 1.5);   // a busy stretch buys a longer rest
    }
    return;
  }
  D.pre = Math.max(0, D.pre - dt / 6);
  D.next -= dt;
  if (D.next > 0) return;
  // a coin flip whether anything happens at all
  if (Math.random() < 0.45) { D.plan = { k: 'none' }; return; }
  const ok = EVENTS.filter((e) => D.level >= e.min && e.k !== D.lastK);
  let r = Math.random() * ok.reduce((s, e) => s + e.w, 0), pick = ok[0];
  for (const e of ok) { r -= e.w; if (r <= 0) { pick = e; break; } }
  D.lastK = pick.k; D.plan = pick;
}
if (typeof window !== 'undefined') window.__dread = { D, EVENTS, A, updateDread };
