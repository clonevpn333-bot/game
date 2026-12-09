// The Keys: swarm keys, Deadbolts, holo targets and the Master Key boss.
import { THREE, G, clamp, damp, rand, angDiff, pick } from './core.js';
import { makeKey, makeHoloTarget } from './models.js';
import { A } from './audio.js';
import { HUD } from './hud.js';
import { spawnPickup } from './player.js';

const V3 = THREE.Vector3;
const tv = new V3(), tv2 = new V3(), tv3 = new V3();

const live0 = () => G.enemies.filter((e) => !e.dead && e.cfg).length;
function raySphere(o, d, c, r, maxT) {
  const ox = o.x - c.x, oy = o.y - c.y, oz = o.z - c.z;
  const b = ox * d.x + oy * d.y + oz * d.z, cc = ox * ox + oy * oy + oz * oz - r * r;
  const h = b * b - cc; if (h < 0) return -1;
  const t = -b - Math.sqrt(h);
  return t > 0 && t < maxT ? t : -1;
}
const BLADE = [[0, -0.95, 0], [0, -1.35, 0], [0, -1.78, 0]];

const TYPES = {
  key: { variant: 'key', scale: 0.46, hp: 45, speed: 6.4, dmg: 11, hover: 1.5, r: 0.45, range: 2.8 },
  deadbolt: { variant: 'deadbolt', scale: 0.86, hp: 320, speed: 3.3, dmg: 22, hover: 2.25, r: 0.8, range: 2.6, ranged: true },
};

export class KeyEnemy {
  constructor(type, pos, from = 'none') {
    const c = this.cfg = TYPES[type]; this.type = type;
    this.model = makeKey(c.variant); this.model.group.scale.setScalar(c.scale);
    this.root = new THREE.Group(); this.root.add(this.model.group); G.scene.add(this.root);
    this.pos = pos.clone(); this.vel = new V3(); this.hp = c.hp; this.dead = false;
    this.t = 0; this.st = 0; this.seed = rand(0, 100); this.yaw = rand(0, 6); this.cool = rand(0.6, 1.6);
    this.orbit = rand(-1, 1); this.jT = rand(0.5, 3); this.from = from; this.state = 'spawn';
    // it wears the face of someone it already took; up close it puts on yours
    const taken = G.taken || [];
    this.worn = taken.length && Math.random() < 0.75 ? taken[Math.floor(Math.random() * taken.length)] : 'matteo';
    this.model.setFace(this.worn); this.closeT = 0;
    this.spawnDur = from === 'none' ? 0.01 : from === 'vent' ? 0.8 : 1.3;
    this.startY = from === 'vent' ? (pos.y > 2.5 ? pos.y - 0.2 : G.level.H - 0.2) : from === 'ice' ? -2.2 : pos.y || c.hover;
    this.pos.y = this.startY;
    if (from === 'ice') { G.fx.dust(new V3(pos.x, 0.3, pos.z), 25, 0.7); A.at('boom', this.pos, 0.25, 0.3); }
    A.at('jingle', this.pos, type === 'deadbolt' ? 1.4 : 0.9, type === 'deadbolt' ? 12 : 6);
    if (Math.random() < 0.6) A.at('keys', this.pos, 1.1, type === 'deadbolt' ? 0.6 : rand(0.95, 1.3));
    this.root.position.copy(this.pos);
  }
  get chest() { return tv3.set(G.player.pos.x, G.player.pos.y + 1.25, G.player.pos.z); }
  setState(s) { this.state = s; this.st = 0; }
  update(dt) {
    const c = this.cfg, P = G.player, L = G.level;
    this.t += dt; this.st += dt;
    const chest = this.chest;
    const dx = chest.x - this.pos.x, dz = chest.z - this.pos.z, dist = Math.hypot(dx, dz);
    let want = tv.set(0, 0, 0), speed = c.speed, mouth = 0, tiltX = 0, spin = 0;
    const los = dist < 40 && L.los(this.pos, chest);
    this.cool -= dt;
    const hoverY = c.hover + Math.sin(this.t * 2.6 + this.seed) * 0.12;
    switch (this.state) {
      case 'spawn': {
        const k = Math.min(1, this.st / this.spawnDur);
        this.pos.y = this.startY + (hoverY - this.startY) * (1 - Math.pow(1 - k, 3));
        spin = (1 - k) * 14;
        if (k >= 1) this.setState('chase');
        break;
      }
      case 'chase': {
        if (!P.alive) { want.set(Math.cos(this.t), 0, Math.sin(this.t)); speed *= 0.3; break; }
        if (los) {
          want.set(dx, 0, dz).normalize();
          if (dist > 3.2) { want.x += -dz / dist * this.orbit * 0.6; want.z += dx / dist * this.orbit * 0.6; }
          if (dist < c.range * 0.7) want.multiplyScalar(-0.5);
        } else {
          const wp = L.nextStep(this.pos.x, this.pos.z);
          if (wp) want.set(wp.x - this.pos.x, 0, wp.z - this.pos.z).normalize();
          else want.set(dx, 0, dz).normalize();
        }
        if (los && c.ranged && dist > 6 && this.cool <= 0) { this.setState('shoot'); break; }
        if (los && dist < c.range && this.cool <= 0 && Math.abs(this.pos.y - chest.y) < 2.2) { this.setState(this.type === 'deadbolt' ? 'spinUp' : 'windup'); A.at('whoosh', this.pos, 0.5); }
        break;
      }
      case 'windup': {
        want.set(-dx, 0, -dz).normalize().multiplyScalar(0.4); speed = 2.5;
        mouth = 1; tiltX = -0.7 * Math.min(1, this.st / 0.4);
        if (this.st > 0.42) { this.lunge = new V3(dx, chest.y - this.pos.y, dz).normalize(); this.setState('lunge'); A.at('jingle', this.pos, 0.7, 4); A.at('keys', this.pos, 1.2, rand(1.1, 1.4)); }
        break;
      }
      case 'lunge': {
        this.vel.copy(this.lunge).multiplyScalar(14); mouth = 1; tiltX = 0.7;
        if (this.pos.distanceTo(chest) < 1.15 + c.r * 0.5 && !this.hitDone) { this.hitDone = true; P.hurt(c.dmg, this.pos); this.vel.multiplyScalar(-0.3); this.setState('recover'); }
        if (this.st > 0.28) this.setState('recover');
        break;
      }
      case 'spinUp': {
        mouth = 0.6; spin = this.st * 30; speed = 1.5; want.set(dx, 0, dz).normalize();
        if (this.st > 0.45) {
          if (this.pos.distanceTo(chest) < 3.0) P.hurt(c.dmg, this.pos);
          G.shake = Math.max(G.shake, 0.2); A.at('whoosh', this.pos, 1);
          this.setState('recover');
        }
        break;
      }
      case 'shoot': {
        mouth = 1; speed = 0.5; this.model.glow = Math.min(1, this.st / 0.6);
        if (this.st > 0.65) {
          for (let i = -1; i <= 1; i++) {
            const d = new V3(dx, chest.y - this.pos.y, dz).normalize();
            d.applyAxisAngle(new V3(0, 1, 0), i * 0.14);
            G.enemyMgr.bolt(this.mouthPos(), d, 15, 10);
          }
          A.at('bolt_fire', this.pos, 1);
          this.model.glow = 0; this.cool = rand(2.2, 3.2); this.setState('chase');
        }
        break;
      }
      case 'recover': {
        this.hitDone = false; speed = 2; want.set(-dx, 0, -dz).normalize().multiplyScalar(0.6);
        if (this.st > 0.55) { this.cool = rand(1.0, 2.0); this.setState('chase'); }
        break;
      }
      case 'stagger': {
        if (this.st > 0.14) this.setState('chase');
        break;
      }
    }
    // separation
    for (const o of G.enemies) {
      if (o === this || o.dead || !o.cfg) continue;
      const sx = this.pos.x - o.pos.x, sz = this.pos.z - o.pos.z, d2 = sx * sx + sz * sz, rr = (c.r + o.cfg.r) * 1.3;
      if (d2 < rr * rr && d2 > 1e-4) { const d = Math.sqrt(d2); want.x += (sx / d) * (rr - d) * 1.6; want.z += (sz / d) * (rr - d) * 1.6; }
    }
    if (this.state !== 'lunge' && this.state !== 'spawn') {
      const k = this.state === 'stagger' ? 2 : 6;
      this.vel.x = damp(this.vel.x, want.x * speed, k, dt); this.vel.z = damp(this.vel.z, want.z * speed, k, dt);
      this.vel.y = damp(this.vel.y, (hoverY - this.pos.y) * 3, 4, dt);
    }
    if (this.state !== 'spawn') this.pos.addScaledVector(this.vel, dt);
    if (L.hasCeil) this.pos.y = clamp(this.pos.y, 0.9 + c.scale * 0.9, L.H - 0.45);
    else this.pos.y = Math.max(this.pos.y, 0.9 + c.scale * 0.9 - (this.state === 'spawn' ? 5 : 0));
    if (this.state !== 'spawn' || this.from !== 'vent') L.collide(this.pos, c.r);
    // orientation
    const tyaw = Math.atan2(dx, dz);
    this.yaw += angDiff(this.yaw, tyaw) * Math.min(1, dt * 8);
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw + spin * this.t * 0 + (spin ? (this.t * spin) % (Math.PI * 2) : 0);
    const b = this.model.body;
    const lat = this.vel.x * Math.cos(this.yaw) - this.vel.z * Math.sin(this.yaw);
    b.rotation.x = damp(b.rotation.x, tiltX + Math.hypot(this.vel.x, this.vel.z) * 0.03, 10, dt);
    b.rotation.z = damp(b.rotation.z, Math.sin(this.t * 1.9 + this.seed) * 0.12 - lat * 0.04, 6, dt);
    // about to kill you: it already has your face on
    const hunting = this.state === 'windup' || this.state === 'lunge' || this.state === 'spinUp' || this.state === 'shoot' || (los && dist < 4.5);
    if (hunting) this.closeT = 1.6; else this.closeT -= dt;
    const want2 = this.closeT > 0 && P.alive ? (G.playerFace || (G.campaign === 'joe' ? 'joe' : 'case')) : this.worn;
    if (want2 !== this.model.faceKey) {
      this.model.setFace(want2);
      if (want2 !== this.worn && G.gameTime - (G.faceCapT || -99) > 20) { G.faceCapT = G.gameTime; G.caption && G.caption("it's wearing YOUR face", 0, 'keys'); }
    }
    this.model.update(dt, mouth);
    this.root.updateMatrixWorld(true);
    // idle jingle
    this.jT -= dt; if (this.jT < 0) { this.jT = rand(2, 5); if (Math.random() < 0.45) A.at('keys', this.pos, 0.9, this.type === 'deadbolt' ? 0.6 : rand(0.9, 1.3)); else A.at('jingle', this.pos, 0.45, 4); }
  }
  mouthPos() { return this.model.group.localToWorld(new V3(0, -0.28, 0.3)); }
  rayHit(o, d, maxT) {
    const g = this.model.group, s = this.cfg.scale;
    let best = null;
    const c = g.localToWorld(tv2.set(0, 0, 0));
    let t = raySphere(o, d, c, 0.66 * s, maxT);
    if (t > 0) {
      const fn = new V3(0, 0, 1).transformDirection(g.matrixWorld);
      best = { t, crit: d.dot(fn) < -0.45 };
      maxT = t;
    }
    for (const p of BLADE) {
      const bc = g.localToWorld(tv2.set(p[0], p[1], p[2]));
      t = raySphere(o, d, bc, 0.27 * s, maxT);
      if (t > 0) { best = { t, crit: false }; maxT = t; }
    }
    return best;
  }
  damage(dmg, dir, point, crit) {
    if (this.dead) return;
    this.hp -= dmg; this.model.flash = 1;
    this.vel.addScaledVector(dir, (crit ? 3 : 1.6) * (this.type === 'deadbolt' ? 0.3 : 1));
    if (this.state === 'chase' || this.state === 'recover') this.setState('stagger');
    if (this.hp <= 0) this.die(dir);
  }
  die(dir) {
    this.dead = true;
    G.fx.shatter(this.model, this.vel.clone().addScaledVector(dir, 7), this.cfg.scale);
    G.fx.burst(this.pos, undefined, this.type === 'deadbolt' ? 70 : 35, this.type === 'deadbolt' ? 10 : 7);
    A.at('keydie', this.pos, this.type === 'deadbolt' ? 1.4 : 1);
    if (this.type === 'deadbolt') G.shake = Math.max(G.shake, 0.3);
    this.root.removeFromParent();
    G.kills = (G.kills || 0) + 1;
    const r = Math.random();
    if (G.dropsOn !== false) {
      if (r < (this.type === 'deadbolt' ? 0.9 : 0.22)) spawnPickup('ammo', this.pos);
      else if (r < (this.type === 'deadbolt' ? 1 : 0.32)) spawnPickup('health', this.pos);
    }
  }
  remove() { this.dead = true; this.root.removeFromParent(); }
}

// Holographic training target (chapter 1)
export class HoloTarget {
  constructor(pos) {
    this.model = makeHoloTarget(); this.root = new THREE.Group(); this.root.add(this.model.group);
    this.pos = pos.clone(); this.root.position.copy(pos); this.root.rotation.y = -Math.PI / 2; G.scene.add(this.root);
    this.dead = false; this.t = rand(0, 5);
  }
  update(dt) { this.t += dt; this.root.position.y = this.pos.y + Math.sin(this.t * 2) * 0.1; this.model.group.rotation.z = Math.sin(this.t) * 0.15; this.model.update(dt, 0); this.root.updateMatrixWorld(true); }
  rayHit(o, d, maxT) { const t = raySphere(o, d, this.model.group.localToWorld(tv2.set(0, -0.5, 0)), 0.75 * 0.4 * 1.6, maxT); return t > 0 ? { t, crit: false } : null; }
  damage() { if (this.dead) return; this.dead = true; G.fx.holo(this.root.position); A.play('glitch', 0.5); this.root.removeFromParent(); this.onKill && this.onKill(); }
  remove() { this.dead = true; this.root.removeFromParent(); }
}

// ---------------------------------------------------------------------
// THE MASTER KEY (boss)
// ---------------------------------------------------------------------
export class MasterKey {
  constructor(center) {
    this.scale = 3.6;
    this.model = makeKey('master'); this.model.group.scale.setScalar(this.scale);
    this.root = new THREE.Group(); this.root.add(this.model.group); G.scene.add(this.root);
    this.center = center.clone();
    this.pos = new V3(center.x, -14, center.z); this.vel = new V3();
    this.maxHp = 3400; this.hp = this.maxHp; this.dead = false; this.active = false;
    this.state = 'hidden'; this.st = 0; this.t = 0; this.theta = Math.PI / 2; this.cool = 3; this.phase = 1;
    this.yaw = Math.PI; this.light = new THREE.PointLight(0xffc040, 0, 26, 1.5); G.scene.add(this.light);
    this.tele = new THREE.Mesh(new THREE.RingGeometry(3.2, 4, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff5a20, transparent: true, opacity: 0, depthWrite: false }));
    this.tele.position.y = 0.06; G.scene.add(this.tele);
    this.cfg = null;
  }
  setState(s) { this.state = s; this.st = 0; }
  get frac() { return this.hp / this.maxHp; }
  update(dt) {
    this.t += dt; this.st += dt;
    const P = G.player, chest = tv3.set(P.pos.x, P.pos.y + 1.3, P.pos.z);
    const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z, dist = Math.hypot(dx, dz);
    let mouth = 0.15, tiltX = 0, target = null, spd = 4;
    this.model.glow = damp(this.model.glow, this.phase === 3 ? 1 : this.state === 'volley' || this.state === 'summon' ? 0.8 : 0.25, 3, dt);
    const newPhase = this.frac > 0.66 ? 1 : this.frac > 0.33 ? 2 : 3;
    if (newPhase !== this.phase && this.active) { this.phase = newPhase; A.play('roar', 1); A.play('keys', 1.3, 0, 0.5, 0.45); G.shake = 0.6; this.cool = 0.5; if (this.state === 'idle') this.setState('summon'); }
    switch (this.state) {
      case 'hidden': break;
      case 'rise': {
        const k = Math.min(1, this.st / 5);
        this.pos.y = -14 + (11 - -14) * (1 - Math.pow(1 - k, 3)); mouth = k > 0.7 ? 1 : 0.2;
        if (Math.random() < 0.5) G.fx.dust(new V3(this.center.x + rand(-8, 8), 0.5, this.center.z + rand(-2, 2)), 3, 1.2);
        G.shake = Math.max(G.shake, 0.35 * (1 - k));
        break;
      }
      case 'idle': {
        this.theta += dt * (this.phase === 3 ? 0.35 : 0.22);
        target = tv2.set(this.center.x + Math.cos(this.theta) * 13, 10.5 + Math.sin(this.t * 0.8) * 1.2, this.center.z - 2 + Math.sin(this.theta) * 7);
        this.cool -= dt;
        if (this.cool <= 0 && P.alive) {
          const opts = ['volley', 'volley', 'summon'];
          if (this.phase >= 2) opts.push('slam', 'slam');
          if (this.phase >= 3) opts.push('charge', 'charge');
          const live = G.enemies.filter((e) => !e.dead && e.cfg).length;
          let pickd = pick(opts); if (pickd === 'summon' && (live > 2 || this.t - (this.lastSummon || -99) < 18)) pickd = 'volley';   // a few helpers, not an army
          this.setState(pickd);
        }
        break;
      }
      case 'volley': {
        mouth = 1; target = tv2.copy(this.pos); spd = 1;
        const shots = this.phase === 1 ? 3 : 4;
        const idx = Math.floor((this.st - 0.6) / 0.55);
        if (this.st > 0.6 && idx < shots && idx !== this.lastShot) {
          this.lastShot = idx;
          const n = this.phase === 3 ? 7 : 5;
          for (let i = 0; i < n; i++) {
            const d = new V3(chest.x - this.mouthPos().x, chest.y - this.mouthPos().y, chest.z - this.mouthPos().z).normalize();
            d.applyAxisAngle(new V3(0, 1, 0), (i - (n - 1) / 2) * 0.12 + rand(-0.03, 0.03));
            G.enemyMgr.bolt(this.mouthPos(), d, 17, 9, 1.6);
          }
          A.at('bolt_fire', this.pos, 2);
        }
        if (this.st > 0.6 + shots * 0.55 + 0.4) { this.lastShot = -1; this.cool = rand(2.2, 3.4) / (this.phase === 3 ? 1.5 : 1); this.setState('idle'); }
        break;
      }
      case 'summon': {
        mouth = 1; target = tv2.copy(this.pos); spd = 1;
        if (this.st > 0.2 && !this.roared) { this.roared = true; A.play('roar', 0.8); }
        if (this.st > 1.0 && !this.summoned) {
          this.summoned = true; this.lastSummon = this.t;
          const n = this.phase === 3 ? 3 : 2;
          for (let i = 0; i < n; i++) {
            const e = G.enemyMgr.spawn('key', this.mouthPos().clone().add(new V3(rand(-2, 2), -1, rand(-2, 2))), 'none');
            e.vel.set(rand(-8, 8), rand(-2, 2), rand(4, 9));
          }
          if (this.phase === 3 && live0() === n) G.enemyMgr.spawn('deadbolt', this.mouthPos().clone().add(new V3(0, -2, 3)), 'none');
        }
        if (this.st > 2) { this.roared = false; this.summoned = false; this.cool = rand(2, 3); this.setState('idle'); }
        break;
      }
      case 'slam': {
        if (this.st < 1.1) { target = tv2.set(this.pos.x, 24, this.pos.z); spd = 10; }
        else if (this.st < 2.3) {
          if (!this.slamAt) this.slamAt = new V3();
          this.slamAt.set(P.pos.x, 0, P.pos.z);
          target = tv2.set(P.pos.x, 24, P.pos.z); spd = 9;
          this.tele.position.x = P.pos.x; this.tele.position.z = P.pos.z;
          this.tele.material.opacity = 0.4 + Math.sin(this.t * 20) * 0.3;
        } else if (this.st < 2.6) {
          this.pos.y = Math.max(8.6, this.pos.y - dt * 70); target = null; mouth = 1;
          if (this.pos.y <= 8.6 && !this.slammed) {
            this.slammed = true; this.tele.material.opacity = 0;
            G.shake = 1; A.play('boom', 1, 0, 0, 1.2); A.play('roar', 0.5);
            const ip = new V3(this.pos.x, 0, this.pos.z);
            G.fx.dust(ip, 60, 1.5); G.fx.burst(new V3(ip.x, 1, ip.z), new THREE.Color(0xdff2ff), 60, 12, 0.15, 1, 8);
            this.ring = G.fx.ring(ip, 30, 1.6); this.ringHit = false; this.ringAt = ip;
            if (Math.hypot(P.pos.x - ip.x, P.pos.z - ip.z) < 5.5) P.hurt(38, ip);
          }
        } else {
          target = null; mouth = 0.5;
          if (this.st > 4.4) { this.slammed = false; this.cool = rand(1.5, 2.5); this.setState('idle'); }
        }
        if (this.ring && !this.ringHit && this.ring.t < this.ring.dur) {
          const d = Math.hypot(P.pos.x - this.ringAt.x, P.pos.z - this.ringAt.z);
          if (Math.abs(d - this.ring.r) < 1.2 && P.pos.y < 0.6 && d > 5.5) { this.ringHit = true; P.hurt(22, this.ringAt); }
        }
        break;
      }
      case 'charge': {
        if (this.st < 1.2) {
          target = tv2.set(this.pos.x, 4.8, this.pos.z); spd = 6; tiltX = -0.4; mouth = 1;
          this.chargeDir = new V3(dx, 0, dz).normalize();
          if (this.st < 0.05) A.play('roar', 0.7);
        } else if (this.st < 2.3) {
          tiltX = 0.9; mouth = 1;
          this.pos.addScaledVector(this.chargeDir, dt * 34);
          this.pos.y = damp(this.pos.y, 4.8, 4, dt);
          if (!this.chargeHit && Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z) < 3.2) { this.chargeHit = true; P.hurt(32, this.pos); }
          G.fx.dust(new V3(this.pos.x, 0.3, this.pos.z), 2, 1);
        } else { this.chargeHit = false; this.cool = rand(1.5, 2.2); this.setState('idle'); }
        break;
      }
      case 'dying': {
        mouth = 1; tiltX = Math.sin(this.t * 30) * 0.08;
        this.pos.y = damp(this.pos.y, 9, 2, dt);
        this.model.flash = 0.5 + Math.random() * 0.5;
        if (Math.random() < 0.3) G.fx.burst(this.mouthPos(), undefined, 10, 10);
        break;
      }
    }
    if (target) {
      this.pos.x = damp(this.pos.x, target.x, spd * 0.25, dt);
      this.pos.y = damp(this.pos.y, target.y, spd * 0.25, dt);
      this.pos.z = damp(this.pos.z, target.z, spd * 0.25, dt);
    }
    if (this.active) { this.pos.x = clamp(this.pos.x, 24, 76); this.pos.z = clamp(this.pos.z, 14, 50); }
    const tyaw = Math.atan2(dx, dz);
    if (this.state !== 'charge' || this.st < 1.2) this.yaw += angDiff(this.yaw, tyaw) * Math.min(1, dt * 3);
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
    const b = this.model.body;
    b.rotation.x = damp(b.rotation.x, tiltX, 4, dt);
    b.rotation.z = Math.sin(this.t * 0.9) * 0.08;
    this.model.update(dt, mouth);
    this.light.position.copy(this.mouthPos()); this.light.intensity = this.state === 'hidden' ? 0 : 20 + this.model.glow * 40;
    this.root.updateMatrixWorld(true);
    if (this.active) HUD.boss(true, this.frac);
  }
  mouthPos() { return this.model.group.localToWorld(new V3(0, -0.28, 0.35)); }
  rayHit(o, d, maxT) {
    if (this.state === 'hidden' || this.state === 'rise') return null;
    const g = this.model.group, s = this.scale; let best = null;
    let t = raySphere(o, d, g.localToWorld(tv2.set(0, 0, 0)), 0.66 * s, maxT);
    if (t > 0) { const fn = new V3(0, 0, 1).transformDirection(g.matrixWorld); best = { t, crit: d.dot(fn) < -0.4 }; maxT = t; }
    for (const p of BLADE) { t = raySphere(o, d, g.localToWorld(tv2.set(p[0], p[1], p[2])), 0.28 * s, maxT); if (t > 0) { best = { t, crit: false }; maxT = t; } }
    return best;
  }
  damage(dmg, dir, point, crit) {
    if (!this.active || this.dead || this.state === 'dying') return;
    this.hp -= dmg; this.model.flash = Math.min(1, this.model.flash + 0.35);
    if (this.hp <= 0) { this.hp = 0; this.active = false; HUD.boss(true, 0); this.setState('dying'); this.onDefeat && this.onDefeat(); }
  }
  remove() { this.dead = true; this.root.removeFromParent(); this.light.removeFromParent(); this.tele.removeFromParent(); }
}

// ---------------------------------------------------------------------
export class EnemyManager {
  constructor() { this.bolts = []; this.boltGeo = new THREE.OctahedronGeometry(0.16, 0); this.boltMat = new THREE.MeshStandardMaterial({ color: 0xffc040, emissive: 0xffa020, emissiveIntensity: 4, metalness: 1, roughness: 0.3 }); }
  spawn(type, pos, from = 'none') { const e = new KeyEnemy(type, pos, from); G.enemies.push(e); return e; }
  bolt(pos, dir, speed = 15, dmg = 10, size = 1) {
    const m = new THREE.Mesh(this.boltGeo, this.boltMat); m.scale.set(size, size, size * 2.4); m.position.copy(pos); G.scene.add(m);
    this.bolts.push({ m, v: dir.clone().multiplyScalar(speed), dmg, life: 4 });
  }
  alive() { return G.enemies.filter((e) => !e.dead && e.cfg).length; }
  clear() {
    G.enemies.forEach((e) => e.remove && e.remove()); G.enemies.length = 0;
    this.bolts.forEach((b) => b.m.removeFromParent()); this.bolts = [];
  }
  update(dt) {
    for (const e of G.enemies) if (!e.dead) e.update(dt);
    for (let i = G.enemies.length - 1; i >= 0; i--) if (G.enemies[i].dead && !(G.enemies[i] instanceof MasterKey)) G.enemies.splice(i, 1);
    const P = G.player;
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i]; b.life -= dt;
      b.m.position.addScaledVector(b.v, dt); b.m.lookAt(tv.copy(b.m.position).add(b.v)); b.m.rotateZ(G.time * 20);
      const p = b.m.position;
      let gone = b.life <= 0;
      if (!gone && P.alive && Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 0.6 && p.y > P.pos.y && p.y < P.pos.y + 2) { P.hurt(b.dmg, p); gone = true; }
      if (!gone && (p.y < 0.05 || (G.level.hasCeil && p.y > G.level.H) || G.level.solid(G.level.cellX(p.x), G.level.cellX(p.z), true))) { G.fx.impact(p.clone(), new V3(0, 1, 0), G.level.style === 'ice' ? 'ice' : 'wall'); gone = true; }
      if (Math.random() < 0.5) G.fx.add.emit(p, new V3(0, 0, 0), new THREE.Color(0xffb040), 0.12, 0.25);
      if (gone) { b.m.removeFromParent(); this.bolts.splice(i, 1); }
    }
  }
}
