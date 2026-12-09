// Hallucinations. When Joe's grip slips, the footage stops being trustworthy:
// the colours sicken and dither, the frame swims, the room breathes, words get written over everything,
// and faces the size of a room look at him out of the dark.
import { THREE, G, rand, tween, wait, ease } from './core.js';
import { A } from './audio.js';
import { blockHead } from './blockhead.js';
import * as M from './models.js';

const $ = (id) => document.getElementById(id);
function layer() {
  let el = $('trip');
  if (!el) { el = document.createElement('div'); el.id = 'trip'; document.body.appendChild(el); }
  return el;
}

// set the trip level (0..1) over `dur` seconds
export function tripTo(v, dur = 1.5) {
  const v0 = G.trip || 0;
  return tween(dur, (k) => { G.trip = v0 + (v - v0) * k; }, ease.inOut);
}
export function tripReset() {
  G.trip = 0; G.tripHue = 0; G.fovAdd = 0;
  const el = $('trip'); if (el) el.innerHTML = '';
  if (G.world) { G.world.scale.set(1, 1, 1); G.world.position.set(0, 0, 0); }
}

// a word scrawled over the footage: jitters, smears, gone
export function intrusive(text, { x = rand(12, 72), y = rand(14, 70), size = rand(5, 11), dur = 1.6, color = '#e8e0d0', rot = rand(-8, 8), sound = true } = {}) {
  const w = document.createElement('div'); w.className = 'iw'; w.textContent = text;
  w.style.left = x + 'vw'; w.style.top = y + 'vh'; w.style.fontSize = size + 'vw'; w.style.color = color; w.style.setProperty('--r', rot + 'deg');
  layer().appendChild(w);
  if (sound) { A.play('glitch', 0.25); A.play('radio', 0.15, rand(-0.6, 0.6)); }
  if (G.caption && G.settings && G.settings.captions !== false) G.caption(`written over everything: ${text}`, 0);
  setTimeout(() => w.classList.add('out'), dur * 1000); setTimeout(() => w.remove(), dur * 1000 + 700);
  return w;
}
// the same words, over and over, faster
export async function intrusiveBurst(words, { n = 10, gap = 0.18, color } = {}) {
  for (let i = 0; i < n; i++) { intrusive(words[i % words.length], { dur: 0.9 + rand(0, 0.8), sound: i % 3 === 0, color }); await wait(gap * rand(0.6, 1.4)); }
}

// a hard cut to a single title on black: BEFORE / AFTER
export async function hardCut(top, big, sub = '', dur = 2.2) {
  const el = document.createElement('div'); el.className = 'hcut';
  el.innerHTML = '<i></i><b></b><s></s>';
  el.querySelector('i').textContent = top; el.querySelector('b').textContent = big; el.querySelector('s').textContent = sub;
  document.body.appendChild(el);
  A.play('boom', 0.7, 0, 0, 0.25); A.play('click', 1);
  await wait(dur);
  el.classList.add('out'); await wait(0.25); el.remove();
}

// a head the size of a room, made of the same blocks as the crew, out in the dark.
// Its eyes follow the camera; the mouth hangs open a little more every second.
export function bigFace(key, pos, scale = 18, { stare = true, open = 0.4 } = {}) {
  const g = new THREE.Group(); g.position.copy(pos); g.scale.setScalar(scale);
  const head = new THREE.Group(); g.add(head);
  const pm = new THREE.MeshBasicMaterial({ color: 0x050505 });
  const VH = blockHead({ ...M.CREW[key] }, head, pm);
  head.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  const lamp = new THREE.PointLight(0xffe0c0, 4 * scale, scale * 3, 1.2); lamp.position.set(0, 0.4, 0.8); g.add(lamp);
  (G.world || G.scene).add(g);
  let t = 0;
  const up = (dt) => {
    t += dt;
    if (stare && G.camera) g.lookAt(G.camera.position);
    VH.mouth.scale.y = VH.mouth.userData.base.y * (1 + open * 6 * Math.min(1, t / 8) + Math.sin(t * 9) * 0.1);
    VH.eyes.scale.y = Math.sin(t * 0.7) > 0.985 ? 0.1 : 1;
  };
  G.updaters.push(up);
  return { g, VH, lamp, remove() { const i = G.updaters.indexOf(up); if (i >= 0) G.updaters.splice(i, 1); g.removeFromParent(); } };
}

// the world breathes: everything swells and shrinks around the camera
export function breathe(amount = 0.04, rate = 0.9) {
  let t = 0;
  const piv = new THREE.Vector3();
  const up = (dt) => {
    t += dt; if (!G.world || !G.camera) return;
    const s = 1 + Math.sin(t * rate * Math.PI * 2) * amount * (G.trip || 0);
    piv.copy(G.camera.position);
    G.world.scale.set(s, 1 + (s - 1) * 0.5, s); G.world.position.set(piv.x * (1 - s), 0, piv.z * (1 - s));
    G.fovAdd = Math.sin(t * rate * 0.5 * Math.PI * 2) * 9 * (G.trip || 0);
  };
  G.updaters.push(up);
  const prev = A.bgmWant; A.bgm('dream');   // the world breathing is a dream: the dream track plays under it
  return () => { const i = G.updaters.indexOf(up); if (i >= 0) G.updaters.splice(i, 1); if (G.world) { G.world.scale.set(1, 1, 1); G.world.position.set(0, 0, 0); } G.fovAdd = 0; if (A.bgmWant === 'dream') A.bgm(prev === 'dream' ? null : prev); };
}

// a dialogue choice that isn't one. Options marked {struck:true} can't be picked.
// Resolves with the index picked. 1/2/3, arrows + E/SPACE/ENTER, or click/tap.
export function choice(prompt, opts) {
  return new Promise((res) => {
    const el = document.createElement('div'); el.className = 'choice';
    const h = document.createElement('div'); h.className = 'q'; h.textContent = prompt; el.appendChild(h);
    let sel = opts.findIndex((o) => !o.struck); if (sel < 0) sel = 0;
    const items = opts.map((o, i) => {
      const b = document.createElement('div'); b.className = 'o' + (o.struck ? ' st' : ''); b.textContent = `${i + 1}. ${o.text}`;
      b.onclick = (e) => { e.stopPropagation(); pick(i); }; el.appendChild(b); return b;
    });
    const draw = () => items.forEach((b, i) => b.classList.toggle('on', i === sel));
    draw(); document.body.appendChild(el);
    A.play('ui', 0.4);
    let done = false;
    function pick(i) {
      if (done) return;
      if (opts[i].struck) { A.play('glitch', 0.4); items[i].classList.add('no'); setTimeout(() => items[i].classList.remove('no'), 400); if (opts[i].onTry) opts[i].onTry(); return; }
      done = true; A.play('click', 0.8); document.removeEventListener('keydown', key, true); el.classList.add('out'); setTimeout(() => el.remove(), 300); res(i);
    }
    function key(e) {
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= opts.length) { pick(n - 1); e.preventDefault(); return; }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') { sel = (sel + 1) % opts.length; draw(); A.play('ui', 0.2); e.preventDefault(); }
      else if (e.code === 'ArrowUp' || e.code === 'KeyW') { sel = (sel + opts.length - 1) % opts.length; draw(); A.play('ui', 0.2); e.preventDefault(); }
      else if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { pick(sel); e.preventDefault(); }
    }
    document.addEventListener('keydown', key, true);
    if (G.skipping || G.autoChoice) setTimeout(() => pick(opts.findIndex((o) => !o.struck)), 50);
  });
}
