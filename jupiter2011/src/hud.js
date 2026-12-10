// DOM overlay: HUD, subtitles, cards, news, menus helpers.
import { THREE, G, clamp } from './core.js';

const $ = (id) => document.getElementById(id);
const pv = new THREE.Vector3(), pc = new THREE.Vector3();
// lines type themselves out, a couple of letters a frame, like the text in Mouthwashing
let typer = 0;
function typeOut(s, text) {
  clearInterval(typer);
  const tn = document.createTextNode(''); s.insertBefore(tn, s.firstChild);
  let i = 0;
  typer = setInterval(() => { i = Math.min(text.length, i + 2); tn.data = text.slice(0, i); if (i >= text.length) clearInterval(typer); }, 26);
}

export const SPEAKERS = {
  CASE: '#ffb347', DARREN: '#4fd1ff', FORREST: '#9be564', MATEO: '#ff8fe0', JOE: '#ffe14d', NICK: '#c9a0ff', RAKAI: '#7dffb0', 'MISSION CONTROL': '#c9a0ff',
  'O9 COMPUTER': '#9fb3c8', 'SHIP COMPUTER': '#9fb3c8', 'POD COMPUTER': '#9fb3c8', ANCHOR: '#ffffff', '???': '#ffcf6b',
  STARLING: '#c6f08a', GRANDPA: '#e6d2a0', RAY: '#e6d2a0', DAD: '#e6d2a0', BOUZE: '#ffb89a', COOK: '#9ad0ff', CAPSULE: '#9fb3c8', CHAIR: '#d8d8d8',
  KAI: '#9cc4ea', LACY: '#e0b080', POLLOS: '#ffd27a', 'DR DONUT': '#f07aa8', FAIR: '#7ad05a', NANNY: '#f6c8e8', HOLLIS: '#b0b8c0', 'DR. PRATT': '#a8e0c8', VANCE: '#a8c0e0', 'LAB TECH': '#d8e4ea', GUARD: '#c0c0c0', CHAT: '#b48cff', RON: '#f2c230', OHNE: '#e8a020', JASON: '#6ad0ff', MERCER: '#9aa4b0', MYRON: '#e84a3a', DAX: '#e8d8b0',
};
// who they are online (or would be, a few years after this tape)
export const HANDLE = {
  CASE: 'caseoh', DARREN: 'ishowspeed', JOE: 'joe bartolozzi', MATEO: 'meximutt', FORREST: 'kreekcraft',
  KAI: 'kai cenat', RAKAI: 'rakai', LACY: 'lacy', POLLOS: 'los pollos tv', NICK: 'jynxzi', 'DR DONUT': 'dr donut', RON: 'stable ronaldo', OHNE: 'ohnepixel', JASON: 'jasontheween', MYRON: 'WNX NEWS', DAX: 'dax',
};
// full names, shown big on the caption label (the handle goes small beside it). Only names these people use publicly;
// anyone without a well-known public name keeps the name they go by. Story-only characters get invented full names.
export const FULLNAME = {
  DARREN: 'DARREN WATKINS JR.', JOE: 'JOE BARTOLOZZI', KAI: 'KAI CENAT', NICK: 'NICK STEWART', RON: 'RANI NETZ', OHNE: 'MARK ZIMMERMAN',
  HOLLIS: 'CMDR. HOLLIS REYES', 'DR. PRATT': 'DR. IMOGEN PRATT', VANCE: 'TEO VANCE', MERCER: 'LT. DANA MERCER', FORREST: 'FORREST WALDRON', MATEO: 'MATEO O. ALGO', MYRON: 'MYRON GAINES',
};
const ALIAS = { JOSEPH: 'JOE', BARTOLOZZI: 'JOE', NICHOLAS: 'NICK', MATTEO: 'MATEO', FOREST: 'FORREST' };
const handleOf = (name) => { let n = (name || '').toUpperCase(); for (const a in ALIAS) n = n.replace(a, ALIAS[a]); const k = Object.keys(HANDLE).find((h) => n === h || n.includes(h)); return k ? HANDLE[k] : ''; };
const smallTag = (txt, cls = 'hn') => { const sm = document.createElement('small'); sm.className = cls; sm.textContent = txt; return sm; };

export const HUD = {
  objective: '', wpPos: null, wpLabel: '', hitT: 0, dmgT: [], floats: [],
  show(on) { $('hud').classList.toggle('hide', !on); },
  setObjective(text, pos = null, label = '') {
    this.objective = text; $('objt').textContent = text || '';
    $('obj').style.visibility = text ? 'visible' : 'hidden';
    this.wpPos = pos; this.wpLabel = label; this.wpT = 7;
  },
  // closed caption for a sound: [keys jingling ▶]
  caption(text, dir = 0, name = '') {
    if (G.settings.captions === false) return;
    const box = $('ccap'); if (!box) return;
    const i = document.createElement('i'); i.textContent = `${dir < 0 ? '◀ ' : ''}[${text}]${dir > 0 ? ' ▶' : ''}`;
    if (name === 'keys' || name === 'jingle') i.className = 'k';
    box.appendChild(i); while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => i.classList.add('out'), 2200); setTimeout(() => i.remove(), 2900);
  },
  setLoc(t) { $('loc').textContent = t; },
  // comms panel: portrait, channel tag, live waveform, name, line
  sub(who, text, wait = false, kind = '') {
    const el = $('subs');
    if (!text) { clearInterval(typer); el.innerHTML = ''; el.className = ''; return; }
    el.innerHTML = '';
    const box = document.createElement('div'); box.className = 'cm';
    if (who) {
      const mim = who[0] === '"';
      const k = mim ? 'mimic' : kind || 'room';
      el.className = 'k-' + k;
      const pic = document.createElement('div'); pic.className = 'pic';
      const src = !mim && G.portraitOf ? G.portraitOf(who) : null;
      if (src) { const c = document.createElement('canvas'); c.width = 60; c.height = 68; c.getContext('2d').drawImage(src, 0, 0, 60, 68); pic.appendChild(c); } else pic.textContent = mim ? '?' : (who.match(/[A-Z0-9]/) || ['·'])[0];
      box.appendChild(pic);
      const body = document.createElement('div'); body.className = 'bd';
      const top = document.createElement('div'); top.className = 'tp';
      const tag = document.createElement('em'); tag.textContent = { room: 'IN ROOM', radio: 'RADIO // CREW CH', mimic: 'UNKNOWN SOURCE', sys: 'SYSTEM' }[k] || 'NEARBY'; top.appendChild(tag);
      const wv = document.createElement('i'); wv.className = 'wv'; for (let n = 0; n < 9; n++) { const b = document.createElement('u'); b.style.animationDelay = (-Math.random()).toFixed(2) + 's'; wv.appendChild(b); } top.appendChild(wv);
      body.appendChild(top);
      const b = document.createElement('b'); b.style.color = SPEAKERS[who] || (mim ? '#b8b890' : '#fff'); b.appendChild(document.createTextNode(FULLNAME[who] || who)); const h = HANDLE[who]; if (h) b.appendChild(smallTag(' @' + h.replace(/ /g, ''))); body.appendChild(b);
      const s = document.createElement('span'); typeOut(s, text); body.appendChild(s);
      if (wait) { const n = document.createElement('i'); n.className = 'nx'; n.textContent = G.touch ? ' ▸ tap' : ' ▸ SPACE'; s.appendChild(n); }
      box.appendChild(body);
    } else {
      el.className = 'k-none';
      const s = document.createElement('span'); typeOut(s, text); box.appendChild(s);
      if (wait) { const n = document.createElement('i'); n.className = 'nx'; n.textContent = G.touch ? ' ▸ tap' : ' ▸ SPACE'; s.appendChild(n); }
    }
    el.appendChild(box);
  },
  // floating "-3 KEYS" style numbers pinned to a point in the world
  floatText(pos, text, cls = '') {
    const e = document.createElement('div'); e.className = 'ft ' + cls; e.textContent = text;
    $('floats').appendChild(e);
    const f = { el: e, p: pos.clone(), t: 0, life: 1.4 };
    this.floats.push(f); if (this.floats.length > 8) { const o = this.floats.shift(); o.el.remove(); }
    return f;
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
  // the edit cuts away from the footage to the person's last words, over the frame where it happened
  // blackbox transcript: portraits in two columns, lines appear next to whoever is speaking
  blackbox(o) {
    const el = $('bb'); if (!o) { el.classList.remove('on'); el.innerHTML = ''; return; }
    el.innerHTML = ''; this.bbRows = {};
    for (const [side, list] of [['l', o.left], ['r', o.right]]) {
      const c = document.createElement('div'); c.className = 'c ' + side; el.appendChild(c);
      for (const m of list) {
        const r = document.createElement('div'); r.className = 'row';
        const cv = document.createElement('canvas'); cv.width = m.pic.width; cv.height = m.pic.height; cv.getContext('2d').drawImage(m.pic, 0, 0); r.appendChild(cv);
        const t = document.createElement('div'); t.className = 't'; r.appendChild(t); c.appendChild(r); this.bbRows[m.key] = r;
      }
    }
    const tag = document.createElement('div'); tag.className = 'tag'; tag.innerHTML = 'Blackbox Audio<br>(Disturbing Content, Be Advised)'; el.appendChild(tag);
    el.classList.add('on');
  },
  // the crew strip: a little live portrait per crewmate, top left. When a body cam drops off, it goes dark.
  crew(list) {
    const el = $('crew'); if (!el) return; el.innerHTML = ''; this.crewEls = {};
    if (!list) { el.style.display = 'none'; return; }
    G.taken = list.filter((m) => m.dark && m.key !== 'joe').map((m) => m.key);   // (Joe's cam went dark. Joe didn't.)
    el.style.display = 'flex';
    for (const m of list) {
      const d = document.createElement('div'); d.className = 'cm' + (m.dark ? ' dark' : '');
      const cv = document.createElement('canvas'); cv.width = m.pic.width; cv.height = m.pic.height; cv.getContext('2d').drawImage(m.pic, 0, 0); d.appendChild(cv);
      const s = document.createElement('span'); s.textContent = m.dark ? (m.label || 'SIGNAL LOST') : m.name; d.appendChild(s);
      el.appendChild(d); this.crewEls[m.key] = d;
    }
  },
  // Joe's tapes: how close anybody is to noticing you. v 0..1, null hides it.
  sneak(v, who = '') {
    const el = $('sneak'); if (!el) return;
    if (v == null) { el.style.display = 'none'; return; }
    el.style.display = 'block';
    const st = v >= 1 ? 'SEEN' : v > 0.5 ? 'SUSPICIOUS' : v > 0.02 ? 'NOTICING' : 'HIDDEN';
    el.className = st.toLowerCase();
    el.querySelector('i').style.width = Math.round(Math.min(1, v) * 100) + '%';
    el.querySelector('b').textContent = st + (who && v > 0.02 ? ' · ' + who : '');
    el.querySelector('s').textContent = G.player && G.player.crouch ? 'CROUCHED' : '';
  },
  crewDark(key, label = 'SIGNAL LOST') {
    const d = this.crewEls && this.crewEls[key]; if (!d || d.classList.contains('dark')) return false;
    d.classList.add('dark', 'blink'); d.querySelector('span').textContent = label;
    // the keys keep the faces of the ones they take
    G.taken = G.taken || []; if (key !== 'joe' && !G.taken.includes(key)) G.taken.push(key); setTimeout(() => d.classList.remove('blink'), 1800); return true;
  },
  bbLine(key, text, dead) { const r = this.bbRows && this.bbRows[key]; if (!r) return; r.querySelector('.t').textContent = text || ''; if (dead) r.classList.add('dead'); },
  // a government broadcast that very much wants you to stay calm
  psa(o) {
    const el = $('psa'); if (!o) { el.classList.remove('on'); el.innerHTML = ''; return; }
    el.innerHTML = '<div><div class="seal"><b>★</b>DEPT. OF<br>PUBLIC<br>REASSURANCE</div><div class="h"></div><div class="big"></div><div class="sm"></div></div><div class="stripe"></div><div class="fine"></div>';
    el.querySelector('.h').textContent = o.h || 'A MESSAGE FROM YOUR GOVERNMENT';
    el.querySelector('.big').textContent = o.big || ''; el.querySelector('.sm').textContent = o.sm || '';
    el.querySelector('.fine').textContent = o.fine || '';
    el.classList.add('on');
  },
  memorial(list) {
    const el = $('bb'); if (!list) { el.classList.remove('on'); el.innerHTML = ''; return; }
    el.innerHTML = '<div class="mem"><h2>To those who we\'ve lost...</h2><div class="ppl"></div></div>'; el.classList.add('on');
    const ppl = el.querySelector('.ppl'); const items = [];
    for (const m of list) { const d = document.createElement('div'); d.className = 'p'; const cv = document.createElement('canvas'); cv.width = m.pic.width; cv.height = m.pic.height; cv.getContext('2d').drawImage(m.pic, 0, 0); d.appendChild(cv); d.appendChild(document.createTextNode(m.name)); const h = handleOf(m.name); if (h) { d.appendChild(document.createElement('br')); d.appendChild(smallTag(h)); } ppl.appendChild(d); items.push(d); }
    return { title: el.querySelector('h2'), items };
  },
  lastWords(o) {
    const el = $('lw');
    if (!o) { el.classList.remove('on'); return; }
    const col = $('lwcol'); col.innerHTML = ''; let me = null;
    for (const c of o.crew) {
      const t = document.createElement('div'); t.className = 'tile';
      const pic = document.createElement('div'); pic.className = 'pic'; const cv = document.createElement('canvas'); cv.width = c.pic.width; cv.height = c.pic.height; cv.getContext('2d').drawImage(c.pic, 0, 0); pic.appendChild(cv);
      const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = c.name; const h = handleOf(c.key); if (h) { nm.appendChild(document.createElement('br')); nm.appendChild(smallTag(h)); } pic.appendChild(nm); t.appendChild(pic);
      if (c.key === o.who) { const q = document.createElement('div'); q.className = 'qt'; q.id = 'lwq'; t.appendChild(q); me = t; }
      col.appendChild(t);
    }
    el.classList.add('on');
    // the page scrolls down to whoever just died
    col.style.transition = 'none'; col.style.transform = 'translateY(4vh)'; void col.offsetWidth;
    const off = me ? me.offsetTop + me.offsetHeight / 2 : 0;
    col.style.transition = 'transform 1.2s cubic-bezier(.3,.7,.3,1)'; col.style.transform = `translateY(calc(50vh - ${off}px))`;
  },
  lastWordsType(t) { $('lwq').textContent = t; },
  lastWordsNext(on) { const q = $('lwq'); if (!q) return; let n = q.parentNode.querySelector('.lwn'); if (on && !n) { n = document.createElement('div'); n.className = 'lwn'; n.textContent = G.touch ? '▸ tap to continue' : '▸ SPACE to continue'; q.parentNode.appendChild(n); } else if (!on && n) n.remove(); },
  redFlash() { const r = $('redflash'); r.style.transition = 'none'; r.style.opacity = 1; void r.offsetWidth; r.style.transition = 'opacity 1.4s'; r.style.opacity = 0; },
  card(c1, c2, c3) { $('c1').textContent = c1 || ''; $('c2').textContent = c2 || ''; $('c3').textContent = c3 || ''; const h = /CREW OF|LAST WORDS/.test(c1 || '') ? handleOf(c2) : ''; $('c4').textContent = h; $('card').classList.toggle('on', !!(c1 || c2 || c3)); },
  news(h1, h2, tick) {
    const n = $('news');
    if (!h1) { n.classList.add('hide'); document.body.classList.remove('newson'); return; }
    n.classList.remove('hide'); $('nh1').textContent = h1; $('nh2').textContent = h2; $('ntick').textContent = tick;
    document.body.style.setProperty('--newsH', (n.offsetHeight + 34) + 'px'); document.body.classList.add('newson');
  },
  boss(on, frac = 1) { $('boss').classList.toggle('hide', !on); $('bossi').style.width = (clamp(frac, 0, 1) * 100).toFixed(1) + '%'; },
  fade(v) { $('fade').style.opacity = v; },
  // 0 = eyes open, 1 = shut
  lids(k) { const h = (Math.max(0, Math.min(1, k)) * 58).toFixed(2) + 'vh'; const l = $('lids'); l.children[0].style.height = h; l.children[1].style.height = h; },
  dreamTint(on) { $('dreamtint').style.opacity = on ? 1 : 0; },
  skip(on) { $('skip').classList.toggle('hide', !on); },
  update(dt) {
    const p = G.player;
    if (p) {
      $('hp').style.width = Math.max(0, p.health) + '%';
      $('hpbar').classList.toggle('low', p.health < 35);
      // suit telemetry instead of a health bar
      const bpm = Math.round((G.heartRate || 1.1) * 60 + (100 - p.health) * 0.35);
      this.bpmT = (this.bpmT || 0) - dt;
      if (this.bpmT < 0) { this.bpmT = 0.5; $('bpm').textContent = 'HR ' + String(bpm).padStart(3, '0'); $('o2').textContent = 'O₂ ' + Math.max(12, Math.round(90 + p.health * 0.08 - (G.fear || 0) * 6)) + '%'; }
      $('bpmh').style.transform = `scale(${1 + 0.35 * Math.max(0, Math.sin(G.time * (G.heartRate || 1.1) * Math.PI * 2))})`;
      $('vit').classList.toggle('crit', p.health < 35);
      const c = G.cam;
      if (c) {
        $('batti').style.width = (c.batt * 88) + '%'; $('battp').textContent = Math.round(c.batt * 100) + '%';
        $('batt').classList.toggle('low', c.batt < 0.2); $('nvlab').classList.toggle('on', c.nv);
        $('nvlab').textContent = c.nv ? 'NIGHT SHOT ON' : 'NIGHT SHOT [N]';
        const cr = $('cross'); cr.classList.toggle('hunt', c.hunt > 0); cr.classList.toggle('lock', c.lockT > 0);
        $('aflab').classList.toggle('on', c.lockT > 0); $('aflab').textContent = c.hunt > 0 ? 'AF ···' : 'AF';
      }
      // ammo only surfaces when it matters (firing, reloading, switching, running low)
      const w = p.weapon;
      if (w) {
        const key = w.mag + '/' + w.reserve + w.name + w.reloading;
        if (key !== this.ammoKey) { this.ammoKey = key; this.ammoT = 2.2; }
        $('ammon').innerHTML = `${w.mag}<small> / ${w.reserve}</small>`; $('ammow').textContent = w.reloading ? 'RELOADING…' : w.name;
      }
      this.ammoT = (this.ammoT || 0) - dt;
      $('ammo').style.visibility = p.hasWeapon ? 'visible' : 'hidden';
      $('ammo').classList.toggle('fade', !(this.ammoT > 0 || (w && w.mag <= Math.ceil(w.magSize * 0.25))));
      $('cross').style.display = p.hasWeapon && !p.ads ? '' : 'none';
    }
    this.hitT -= dt; $('hitm').style.opacity = this.hitT > 0 ? 1 : 0;
    for (let i = this.dmgT.length - 1; i >= 0; i--) { const d = this.dmgT[i]; d.t -= dt; d.el.style.opacity = Math.max(0, d.t); if (d.t <= 0) { d.el.remove(); this.dmgT.splice(i, 1); } }
    // waypoint
    const wp = $('wp');
    if (this.floats.length && G.camera) {
      const W = innerWidth, H = innerHeight;
      for (let i = this.floats.length - 1; i >= 0; i--) {
        const f = this.floats[i]; f.t += dt;
        if (f.t > f.life) { f.el.remove(); this.floats.splice(i, 1); continue; }
        pv.copy(f.p); pv.y += 0.4 + f.t * 0.7; pv.project(G.camera);
        const vis = pv.z < 1 && Math.abs(pv.x) < 1.2 && Math.abs(pv.y) < 1.2;
        f.el.style.display = vis ? '' : 'none';
        if (vis) { const pop = f.t < 0.12 ? 1.5 - f.t * 4 : 1; f.el.style.transform = `translate(${((pv.x + 1) / 2 * W).toFixed(0)}px,${((1 - pv.y) / 2 * H).toFixed(0)}px) translate(-50%,-50%) scale(${pop.toFixed(2)})`; f.el.style.opacity = Math.min(1, (f.life - f.t) * 3).toFixed(2); }
      }
    }
    if (this.wpPos && G.mode === 'play' && G.camera) {
      pv.copy(this.wpPos); pv.y += 1.2;
      const dist = G.player ? Math.hypot(this.wpPos.x - G.player.pos.x, this.wpPos.z - G.player.pos.z) : 0;
      // where it is relative to the camera (the camera looks down -z). Projecting a point that's behind you flips
      // it through the lens, so off screen we steer by the camera-space direction instead: behind you, the marker
      // sits on the bottom edge on the side you should turn toward.
      pc.copy(pv).applyMatrix4(G.camera.matrixWorldInverse);
      pv.project(G.camera);
      let x = pv.x, y = pv.y;
      const back = pc.z > -0.2, off = back || Math.abs(x) > 0.92 || Math.abs(y) > 0.85;
      if (off) {
        if (back) { x = pc.x === 0 ? 0.001 : pc.x; y = -Math.max(Math.abs(pc.z), 0.5); }
        const m = Math.max(Math.abs(x) / 0.92, Math.abs(y) / 0.85) || 1; x /= m; y /= m;
      }
      const W = innerWidth, H = innerHeight, wa = $('wpa');
      wa.style.display = off ? 'block' : 'none';
      if (off) wa.style.transform = `translate(-50%,-50%) rotate(${(-Math.atan2(y, x)).toFixed(3)}rad) translate(20px)`;
      wp.style.left = ((x * 0.5 + 0.5) * W) + 'px'; wp.style.top = ((-y * 0.5 + 0.5) * H) + 'px';
      $('wpd').textContent = (this.wpLabel ? this.wpLabel + ' ' : '') + Math.round(dist) + 'm';
      wp.classList.toggle('hide', dist < 2.5);
      this.wpT = (this.wpT || 0) - dt;
      wp.classList.toggle('fade', !(this.wpT > 0 || (G.input && G.input.down.has('Tab'))));
    } else wp.classList.add('hide');
    // mission clock
    const base = G.clockBase || 0;
    const s = Math.floor(base + G.gameTime);
    const hh = String(Math.floor(s / 3600) % 24).padStart(2, '0'), mm = String(Math.floor(s / 60) % 60).padStart(2, '0'), ss = String(s % 60).padStart(2, '0');
    $('clock').textContent = `${G.clockDate || 'AUG 29 2011'} ${hh}:${mm}:${ss}`;
    // the camcorder's own date stamp, bottom corner, the way every home video looked
    if ((this.stT = (this.stT || 0) - dt) <= 0) {
      this.stT = 0.5; const h24 = Math.floor(s / 3600) % 24, h12 = h24 % 12 || 12;
      const d = (G.clockDate || 'AUG 29 2011').split(' ');
      $('stampT').textContent = `${h24 < 12 ? 'AM' : 'PM'} ${h12}:${mm}`; $('stampD').textContent = d.length === 3 ? `${d[0]}.${d[1]} ${d[2]}` : (G.clockDate || '');
    }
  },
};

G.caption = (t, d, n) => HUD.caption(t, d, n);
