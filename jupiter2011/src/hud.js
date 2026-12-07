// DOM overlay: HUD, subtitles, cards, news, menus helpers.
import { THREE, G, clamp } from './core.js';

const $ = (id) => document.getElementById(id);
const pv = new THREE.Vector3();

export const SPEAKERS = {
  CASE: '#ffb347', DARREN: '#4fd1ff', FOREST: '#9be564', MATTEO: '#ff8fe0', JOE: '#ffe14d', NICK: '#c9a0ff',
  'O9 COMPUTER': '#9fb3c8', ANCHOR: '#ffffff', '???': '#ffcf6b',
};

export const HUD = {
  objective: '', wpPos: null, wpLabel: '', hitT: 0, dmgT: [],
  show(on) { $('hud').classList.toggle('hide', !on); },
  setObjective(text, pos = null, label = '') {
    this.objective = text; $('objt').textContent = text || '';
    $('obj').style.visibility = text ? 'visible' : 'hidden';
    this.wpPos = pos; this.wpLabel = label;
  },
  setLoc(t) { $('loc').textContent = t; },
  sub(who, text) {
    const el = $('subs');
    if (!text) { el.innerHTML = ''; return; }
    el.innerHTML = '';
    const s = document.createElement('span');
    if (who) { const b = document.createElement('b'); b.textContent = who + ': '; b.style.color = SPEAKERS[who] || '#fff'; s.appendChild(b); }
    s.appendChild(document.createTextNode(text));
    el.appendChild(s);
  },
  prompt(text, key = 'E', hold = -1) {
    const p = $('prompt');
    if (!text) { p.classList.add('hide'); return; }
    p.classList.remove('hide'); $('pt').textContent = text; $('pk').textContent = key;
    $('hold').classList.toggle('hide', hold < 0); if (hold >= 0) $('holdi').style.width = (hold * 100).toFixed(0) + '%';
  },
  hit(crit) { const h = $('hitm'); h.classList.toggle('crit', !!crit); this.hitT = 0.18; },
  damageFrom(angle) {
    const d = $('dmgdir'); const i = document.createElement('i'); i.style.transform = `rotate(${angle}rad)`; i.style.opacity = 1;
    d.appendChild(i); this.dmgT.push({ el: i, t: 0.9 });
  },
  letterbox(on) { $('letter').classList.toggle('on', on); },
  card(c1, c2, c3) { $('c1').textContent = c1 || ''; $('c2').textContent = c2 || ''; $('c3').textContent = c3 || ''; $('card').classList.toggle('on', !!(c1 || c2 || c3)); },
  news(h1, h2, tick) {
    const n = $('news');
    if (!h1) { n.classList.add('hide'); return; }
    n.classList.remove('hide'); $('nh1').textContent = h1; $('nh2').textContent = h2; $('ntick').textContent = tick;
  },
  boss(on, frac = 1) { $('boss').classList.toggle('hide', !on); $('bossi').style.width = (clamp(frac, 0, 1) * 100).toFixed(1) + '%'; },
  fade(v) { $('fade').style.opacity = v; },
  skip(on) { $('skip').classList.toggle('hide', !on); },
  update(dt) {
    const p = G.player;
    if (p) {
      $('hp').style.width = Math.max(0, p.health) + '%';
      $('hpbar').classList.toggle('low', p.health < 35);
      const w = p.weapon;
      if (w) { $('ammon').innerHTML = `${w.mag}<small> / ${w.reserve}</small>`; $('ammow').textContent = w.reloading ? 'RELOADING…' : w.name; }
      $('ammo').style.visibility = p.hasWeapon ? 'visible' : 'hidden';
      $('cross').style.opacity = p.hasWeapon && !p.ads ? 1 : 0.15;
    }
    this.hitT -= dt; $('hitm').style.opacity = this.hitT > 0 ? 1 : 0;
    for (let i = this.dmgT.length - 1; i >= 0; i--) { const d = this.dmgT[i]; d.t -= dt; d.el.style.opacity = Math.max(0, d.t); if (d.t <= 0) { d.el.remove(); this.dmgT.splice(i, 1); } }
    // waypoint
    const wp = $('wp');
    if (this.wpPos && G.mode === 'play' && G.camera) {
      pv.copy(this.wpPos); pv.y += 1.2;
      const dist = G.player ? Math.hypot(this.wpPos.x - G.player.pos.x, this.wpPos.z - G.player.pos.z) : 0;
      pv.project(G.camera);
      let x = pv.x, y = pv.y;
      if (pv.z > 1) { x = -x; y = -y; }
      const W = innerWidth, H = innerHeight;
      const behind = pv.z > 1 || Math.abs(x) > 1 || Math.abs(y) > 1;
      if (behind) { const m = Math.max(Math.abs(x), Math.abs(y)) || 1; x /= m; y /= m; x *= 0.92; y *= 0.85; }
      wp.style.left = ((x * 0.5 + 0.5) * W) + 'px'; wp.style.top = ((-y * 0.5 + 0.5) * H) + 'px';
      $('wpd').textContent = (this.wpLabel ? this.wpLabel + ' ' : '') + Math.round(dist) + 'm';
      wp.classList.toggle('hide', dist < 2.5);
    } else wp.classList.add('hide');
    // mission clock
    const base = G.clockBase || 0;
    const s = Math.floor(base + G.gameTime);
    const hh = String(Math.floor(s / 3600) % 24).padStart(2, '0'), mm = String(Math.floor(s / 60) % 60).padStart(2, '0'), ss = String(s % 60).padStart(2, '0');
    $('clock').textContent = `${G.clockDate || 'AUG 29 2011'} ${hh}:${mm}:${ss}`;
  },
};
