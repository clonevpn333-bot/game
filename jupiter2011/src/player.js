// First-person controller, weapons, viewmodel animation, interaction and pickups.
import { THREE, G, clamp, damp, rand, lerp } from './core.js';
import { makeRifle, makeShotgun, makeGatling, makeDragHands } from './viewmodel.js';
import * as TX from './textures.js';
import { A } from './audio.js';
import { HUD } from './hud.js';
import { jolt } from './handheld.js';

const V3 = THREE.Vector3;
const tv = new V3(), tv2 = new V3(), fwd = new V3(), rgt = new V3();

function weaponDefs() {
  return [
    { id: 'rifle', name: 'M-11 CARBINE', model: makeRifle(), mag: 30, magSize: 30, reserve: 120, maxReserve: 300, rate: 0.088, dmg: 17, pellets: 1, spread: 0.014, adsSpread: 0.003, kick: 0.011, reloadTime: 1.5, auto: true, sound: 'rifle', cd: 0, reloading: false, rt: 0 },
    { id: 'shotgun', name: 'BREACHER 12G', model: makeShotgun(), mag: 6, magSize: 6, reserve: 18, maxReserve: 48, rate: 0.78, dmg: 12, pellets: 10, spread: 0.075, adsSpread: 0.055, kick: 0.05, reloadTime: 0.5, auto: false, sound: 'shotgun', cd: 0, reloading: false, rt: 0, pumpT: 1 },
    { id: 'gatling', name: 'M134 · "THE GUN"', model: makeGatling(), mag: 300, magSize: 300, reserve: 600, maxReserve: 900, rate: 0.042, dmg: 13, pellets: 1, spread: 0.032, adsSpread: 0.02, kick: 0.005, reloadTime: 2.8, auto: true, sound: 'rifle', cd: 0, reloading: false, rt: 0, spin: 0 },
  ];
}

export class Player {
  constructor() {
    this.pos = new V3(); this.vel = new V3();
    this.yaw = 0; this.pitch = 0; this.health = 100; this.alive = true;
    this.eye = 1.68; this.vy = 0; this.onGround = true;
    this.hasWeapon = false; this.owned = [false, false, false]; this.cur = 0;
    this.ads = false; this.adsT = 0; this.bobT = 0; this.bobAmt = 0; this.recoil = 0; this.recoilYaw = 0;
    this.lastHurt = -10; this.stepDist = 0; this.swayX = 0; this.swayY = 0; this.kick = 0; this.switchT = 0;
    this.holdT = 0; this.holdTarget = null; this.controls = true; this.roll = 0;
    this.weapons = weaponDefs();
    this.vm = new THREE.Group(); G.vmScene.add(this.vm);
    this.dragHands = makeDragHands(); G.vmScene.add(this.dragHands);
    const flashMat = new THREE.MeshBasicMaterial({ map: TX.flashTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    for (const w of this.weapons) {
      this.vm.add(w.model.root); w.model.root.visible = false;
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), flashMat); fl.visible = false; w.model.muzzle.add(fl);
      const fl2 = fl.clone(); fl2.rotation.y = Math.PI / 2; fl2.scale.set(1.6, 0.5, 1); fl2.position.z = -0.1; w.model.muzzle.add(fl2);
      w.flash = [fl, fl2];
    }
    this.flash = new THREE.SpotLight(0xfff1dc, 0, 45, 0.48, 0.55, 1.2);
    this.flash.castShadow = true; this.flash.shadow.mapSize.set(1024, 1024); this.flash.shadow.bias = -0.0008; this.flash.shadow.camera.near = 0.3;
    G.scene.add(this.flash); G.scene.add(this.flash.target);
    this.flashOn = false;
  }
  get weapon() { return this.hasWeapon ? this.weapons[this.cur] : null; }
  reset(pos, yaw = 0) {
    this.pos.copy(pos); this.pos.y = 0; this.vel.set(0, 0, 0); this.vy = 0; this.yaw = yaw; this.pitch = 0;
    this.health = 100; this.alive = true; this.crouch = false; this.eye = 1.68; this.recoil = 0; this.ads = false; this.lastHurt = -10; this.controls = true; this.roll = 0;
    for (const w of this.weapons) { w.reloading = false; w.cd = 0; }
  }
  give(i, silent) {
    this.owned[i] = true; this.hasWeapon = true;
    if (!silent) this.switchTo(i, true); else { this.cur = i; this.refreshVM(); }
  }
  refreshVM() { this.weapons.forEach((w, i) => { w.model.root.visible = this.hasWeapon && i === this.cur; }); }
  switchTo(i, force) {
    if (!this.owned[i] || (i === this.cur && !force)) return;
    this.weapon && (this.weapon.reloading = false);
    this.cur = i; this.switchT = 0.35; this.refreshVM(); A.play('magin', 0.5);
  }
  setFlashlight(on) { this.flashOn = on; this.flash.intensity = on ? 70 : 0; }

  hurt(dmg, from) {
    if (!this.alive || G.mode !== 'play' || G.godMode || G.scripted || G.drop) return;
    this.health -= dmg; this.lastHurt = G.gameTime;
    G.dmgFlash = Math.min(1, (G.dmgFlash || 0) + 0.6 + dmg / 60);
    G.shake = Math.max(G.shake, 0.25 + dmg / 60); jolt(0.02 + dmg / 900, (Math.random() - 0.5) * 0.04);
    A.play('hurt', 0.8);
    if (G.lens && (dmg >= 12 || Math.random() < 0.45)) G.lens.splat(Math.min(1, dmg / 30));
    G.glitchT = 0.25;
    if (from) {
      const dx = from.x - this.pos.x, dz = from.z - this.pos.z;
      const lx = Math.cos(this.yaw) * dx - Math.sin(this.yaw) * dz, lz = Math.sin(this.yaw) * dx + Math.cos(this.yaw) * dz;
      HUD.damageFrom(Math.atan2(lx, -lz));
    }
    if (this.health <= 0) { this.health = 0; this.alive = false; G.onDeath && G.onDeath(); }
  }

  // hitscan against level + all damageable things
  shoot(origin, dir, dmg) {
    const hit = G.level.raycast(origin, dir, 160);
    let tMax = hit.t, target = null, crit = false;
    for (const e of G.enemies) {
      if (e.dead || !e.rayHit) continue;
      const r = e.rayHit(origin, dir, tMax);
      if (r) { tMax = r.t; target = e; crit = r.crit; }
    }
    const point = tv.copy(origin).addScaledVector(dir, tMax).clone();
    if (target) {
      target.damage(dmg * (crit ? 2 : 1), dir, point, crit);
      HUD.hit(crit); A.play(crit ? 'crit' : 'hit', 0.7);
      G.fx.goldHit(point, tv2.copy(dir).negate());
    } else if (hit.kind) {
      const n = new V3(hit.nx, hit.ny, hit.nz);
      G.fx.impact(point, n, G.level.style === 'ice' && hit.kind !== 'prop' ? 'ice' : 'wall');
      if (Math.random() < 0.3) A.at('ping', point, 0.5);
    }
    return point;
  }

  fire(w) {
    w.mag--; w.cd = w.rate;
    const cam = G.camera;
    const spread = (this.ads ? w.adsSpread : w.spread) * (1 + Math.min(1, this.vel.length() / 6) * 0.8);
    cam.getWorldDirection(fwd);
    const right = rgt.set(1, 0, 0).applyQuaternion(cam.quaternion), up = new V3(0, 1, 0).applyQuaternion(cam.quaternion);
    const muzzleW = new V3();
    w.model.muzzle.getWorldPosition(muzzleW); // vm-space
    muzzleW.applyMatrix4(cam.matrixWorld);
    for (let i = 0; i < w.pellets; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * spread;
      const d = fwd.clone().addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize();
      const p = this.shoot(cam.position, d, w.dmg);
      if (i < 3) G.fx.tracer(muzzleW, p);
    }
    G.fx.muzzle(muzzleW);
    A.play(w.sound, w.id === 'rifle' ? 0.55 : w.id === 'gatling' ? 0.42 : 0.8);
    this.recoil += w.kick * (this.ads ? 0.6 : 1); this.recoilYaw += rand(-1, 1) * w.kick * 0.35;
    this.kick = 1;
    w.flash.forEach((f) => { f.visible = true; f.rotation.z = rand(0, 6.28); });
    this.flashT = 0.045;
    if (w.id === 'shotgun') w.pumpT = -0.15;
    G.noise = 1;
  }
  startReload(w) {
    if (w.reloading || w.mag >= w.magSize || w.reserve <= 0) return;
    w.reloading = true; w.rt = 0; w.stage = 0;
    if (w.id === 'rifle') { A.play('magout', 0.7, 0, 0.25); A.play('magin', 0.8, 0, 0.95); A.play('bolt', 0.7, 0, 1.3); }
    if (w.id === 'gatling') { A.play('magout', 0.8, 0, 0.3); A.play('hit', 0.5, 0, 1.2); A.play('magin', 0.9, 0, 2.0); A.play('bolt', 0.8, 0, 2.5); G.caption && G.caption('feeding a new belt', 0, 'belt'); }
  }

  update(dt) {
    if (!G.level) return;
    const inp = G.input, cam = G.camera;
    const playing = G.mode === 'play' && this.alive && this.controls;
    // ----- look -----
    if (G.mode === 'play' && this.alive) {
      const fl = G.forceLook;
      const sens = 0.0022 * G.settings.sens * (this.ads ? 0.65 : 1) * (fl ? 0.12 : 1);
      // the camera is pulled toward the event the way a person turns a camcorder: a beat late, a little too far,
      // then corrected; never dead centre, re-framed every second or two
      const op = this.op || (this.op = { fl: null, delay: 0, ey: 0, ep: 0, vy: 0, vp: 0, re: 0 });
      if (fl) {
        const tp = typeof fl.target === 'function' ? fl.target() : fl.target;
        const dx = tp.x - this.pos.x, dz = tp.z - this.pos.z, dy = tp.y - (this.pos.y + this.eye);
        const wy = Math.atan2(-dx, -dz), wp = Math.atan2(dy, Math.hypot(dx, dz));
        if (op.fl !== fl) { op.delay = op.fl ? rand(0.08, 0.22) : rand(0.14, 0.3); op.fl = fl; op.ey = rand(-0.03, 0.03); op.ep = rand(-0.02, 0.012); op.re = rand(0.9, 2.4); }
        const ddt = Math.min(dt, 0.05);
        op.delay -= ddt; op.re -= ddt;
        if (op.re < 0) { op.re = rand(0.9, 2.6); op.ey = op.ey * 0.35 + rand(-0.03, 0.03); op.ep = op.ep * 0.35 + rand(-0.02, 0.014); }
        if (op.delay <= 0) {
          const w = (fl.speed || 4) * 1.7, k = w * w, c = 2 * 0.58 * w;
          let dyaw = wy + op.ey - this.yaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
          op.vy += (k * dyaw - c * op.vy) * ddt; op.vp += (k * (wp + op.ep - this.pitch) - c * op.vp) * ddt;
          op.vy = clamp(op.vy, -7, 7); op.vp = clamp(op.vp, -5, 5);
        }
        this.yaw += op.vy * ddt; this.pitch += op.vp * ddt;
      } else if (op.fl) { op.fl = null; op.vy = 0; op.vp = 0; }
      this.yaw -= inp.dx * sens; this.pitch -= inp.dy * sens * (G.settings.invert ? -1 : 1);
      this.pitch = clamp(this.pitch, -1.45, 1.45);
      this.swayX = damp(this.swayX, clamp(inp.dx * 0.002, -0.06, 0.06), 8, dt); this.swayY = damp(this.swayY, clamp(inp.dy * 0.002, -0.06, 0.06), 8, dt);
    }
    // ----- move -----
    let mx = 0, mz = 0;
    if (playing) {
      if (inp.down.has('KeyW') || inp.down.has('ArrowUp')) mz += 1;
      if (inp.down.has('KeyS') || inp.down.has('ArrowDown')) mz -= 1;
      if (inp.down.has('KeyA')) mx -= 1;
      if (inp.down.has('KeyD')) mx += 1;
      if (inp.down.has('ArrowLeft')) this.yaw += dt * 2.2;
      if (inp.down.has('ArrowRight')) this.yaw -= dt * 2.2;
      mx += inp.stick.x; mz += inp.stick.y;
    }
    const len = Math.hypot(mx, mz); if (len > 1) { mx /= len; mz /= len; }
    if (playing && (inp.pressed.has('KeyC') || inp.pressed.has('ControlLeft'))) { this.crouch = !this.crouch; A.play('step', 0.2, 0, 0, 'metal'); }
    const sprint = playing && (inp.down.has('ShiftLeft') || inp.down.has('ShiftRight') || inp.sprint) && mz > 0.3 && !this.ads;
    if (sprint) this.crouch = false;
    this.sprinting = sprint;
    this.runT = damp(this.runT || 0, sprint && Math.hypot(this.vel.x, this.vel.z) > 3 ? 1 : 0, sprint ? 5 : 4, dt);   // how hard we're running, weapon or not
    this.eye = damp(this.eye, this.crouch ? 1.05 : 1.68, 10, dt);
    const speed = (this.drag ? 1.5 : sprint ? 5.2 : this.crouch ? 1.4 : 2.7) * (this.ads ? 0.6 : 1) * (G.lowGrav ? 0.92 : 1);   // drag: hauling a body
    fwd.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); rgt.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const wx = (fwd.x * mz + rgt.x * mx) * speed, wz = (fwd.z * mz + rgt.z * mx) * speed;
    const acc = this.onGround ? 11 : (G.lowGrav ? 2 : 4);
    this.vel.x = damp(this.vel.x, wx, acc, dt); this.vel.z = damp(this.vel.z, wz, acc, dt);
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    const g = G.lowGrav ? 4.2 : 16;
    if (playing && (inp.pressed.has('Space') || inp.jump) && this.onGround && !G.lineWait) { this.vy = G.lowGrav ? 5.2 : 5.0; this.onGround = false; inp.jump = false; }
    this.vy -= g * dt; this.pos.y += this.vy * dt;
    if (this.pos.y <= 0) { if (!this.onGround && this.vy < -3) { A.play('step', 0.6, 0, 0, G.level.style === 'ice' ? 'ice' : 'metal'); this.landKick = 0.08; jolt(0.03, 0.01); } this.pos.y = 0; this.vy = 0; this.onGround = true; }
    if (G.level.hasCeil && this.pos.y + this.eye > G.level.H - 0.15) { this.pos.y = G.level.H - 0.15 - this.eye; this.vy = Math.min(0, this.vy); }
    G.level.collide(this.pos, 0.42);
    // footsteps & bob
    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (this.onGround) {
      const stride = sprint ? 1.45 : this.crouch ? 0.55 : 0.8;   // metres per footfall; the bob does one dip per step
      this.bobT += hs * dt * 2.618 / stride; this.stepDist += hs * dt;
      if (this.stepDist > stride) { this.stepDist = 0; A.play('step', this.crouch ? 0.14 : sprint ? 0.7 : 0.45, 0, 0, G.level.style === 'ice' ? 'ice' : 'metal'); if (sprint) A.play('thud', rand(0.75, 1)); this.stepSide = -(this.stepSide || 1); if (sprint) jolt(0.036 * rand(0.7, 1.35), 0.018 * this.stepSide * rand(0.55, 1.6), 0.011 * this.stepSide * rand(0.5, 1.7) + rand(-0.006, 0.006));   // running: every footfall slams the lens
        else jolt(0.006 * rand(0.8, 1.2), 0.004 * this.stepSide * rand(0.7, 1.3), 0.002 * this.stepSide * rand(0.6, 1.4)); }
    }
    this.bobAmt = damp(this.bobAmt, this.onGround ? Math.min(1, hs / 2.7) : 0, 8, dt);
    // ----- weapon -----
    const w = this.weapon;
    if (w) {
      w.cd -= dt;
      if (this.switchT > 0) this.switchT -= dt;
      if (playing) {
        if (inp.pressed.has('Digit1')) this.switchTo(0);
        if (inp.pressed.has('Digit2')) this.switchTo(1);
        if (inp.pressed.has('Digit3')) this.switchTo(2);
        const next = () => { for (let k = 1; k <= 3; k++) { const n = (this.cur + k) % 3; if (this.owned[n]) return n; } return this.cur; };
        if (inp.wheel) { this.switchTo(next()); inp.wheel = 0; }
        if (inp.swap) { this.switchTo(next()); inp.swap = false; }
        if (inp.pressed.has('KeyR') || inp.reload) { this.startReload(w); inp.reload = false; }
      }
      if (!playing || sprint || this.drag) inp.aim = false;   // sprinting or hauling drops the aim
      this.ads = playing && inp.aim && !w.reloading && this.switchT <= 0;
      const trigger = playing && (inp.mouseL || inp.fire) && !sprint && !this.drag && this.switchT <= 0;
      // the gatling has to spin up before it fires, and whines while it does
      if (w.id === 'gatling') {
        const want = trigger && !w.reloading && w.mag > 0;
        const was = w.spin; w.spin = clamp(w.spin + (want ? dt / 0.45 : -dt / 0.8), 0, 1);
        if (want && was === 0) A.play('glitch', 0.18);
        if (w.spin > 0.05) { w.model.barrels.rotation.z += dt * (6 + w.spin * 40); if ((this.whirT = (this.whirT || 0) - dt) < 0) { this.whirT = 0.12; A.play('click', 0.06 + w.spin * 0.1); } }
      }
      if (trigger && w.cd <= 0 && (w.id !== 'gatling' || w.spin >= 1)) {
        if (w.reloading && w.id === 'shotgun' && w.mag > 0) { w.reloading = false; A.play('pump', 0.6); }
        if (!w.reloading) {
          if (w.mag > 0 && (w.auto || !this.triggerHeld)) this.fire(w);
          else if (w.mag <= 0 && !this.triggerHeld) { A.play('click', 0.6); this.startReload(w); w.cd = 0.25; }
        }
      }
      this.triggerHeld = trigger;
      // reload progress
      if (w.reloading) {
        w.rt += dt;
        if ((w.id === 'rifle' || w.id === 'gatling') && w.rt >= w.reloadTime) {
          const n = Math.min(w.magSize - w.mag, w.reserve); w.mag += n; w.reserve -= n; w.reloading = false;
        } else if (w.id === 'shotgun' && w.rt >= w.reloadTime) {
          w.rt = 0; w.mag++; w.reserve--; A.play('magin', 0.5);
          if (w.mag >= w.magSize || w.reserve <= 0) { w.reloading = false; A.play('pump', 0.7); }
        }
      }
      if (w.pumpT < 1) w.pumpT = Math.min(1, w.pumpT + dt * 2.2);
      if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) w.flash.forEach((f) => { f.visible = false; }); }
    }
    this.adsT = damp(this.adsT, this.ads ? 1 : 0, 14, dt);
    this.recoil = damp(this.recoil, 0, 9, dt); this.recoilYaw = damp(this.recoilYaw, 0, 9, dt);
    this.kick = damp(this.kick, 0, 16, dt);
    this.landKick = damp(this.landKick || 0, 0, 10, dt);
    // regen
    if (this.alive && G.gameTime - this.lastHurt > 4.5 && this.health < 100) this.health = Math.min(100, this.health + 10 * dt);

    // ----- camera -----
    if (G.mode === 'play' || G.mode === 'dead') {
      G.sprintAmt = this.runT || 0; const run = G.sprintAmt;
      const bob = Math.sin(this.bobT * 2.4) * (0.04 + run * 0.07) * this.bobAmt;
      const sh = G.shake;
      cam.position.set(this.pos.x, this.pos.y + this.eye + bob - this.landKick + (this.alive ? 0 : -1.2), this.pos.z);
      this.roll = damp(this.roll, this.alive ? -this.vel.dot(rgt) * 0.004 : 0.9, this.alive ? 6 : 2, dt);
      // handheld / helmet-cam drift: layered slow sines (no two frames identical), more when hurt or scared
      // a hand, not a formula: wandering noise that never repeats, a slow tilt that's never quite level,
      // breathing on an uneven rhythm, and every few seconds the grip shifts
      const fear = 1 + (G.fear || 0) * 2 + Math.max(0, (50 - this.health) / 25);
      const ou = this.ou || (this.ou = { x: 0, y: 0, r: 0, tilt: rand(-0.02, 0.02), br: 0, brT: rand(3.4, 5), grip: rand(2, 5) });
      const gs = () => (Math.random() + Math.random() + Math.random() - 1.5) * 2, sq = Math.sqrt(Math.min(dt, 0.05));
      ou.x += -ou.x * 1.5 * dt + gs() * sq; ou.y += -ou.y * 1.5 * dt + gs() * sq; ou.r += -ou.r * 0.9 * dt + gs() * sq * 0.7;
      ou.tilt = clamp(ou.tilt - ou.tilt * 0.03 * dt + gs() * sq * 0.002, -0.014, 0.014);
      ou.br += dt * 6.283 / ou.brT; if (ou.br > 6.283) { ou.br -= 6.283; ou.brT = rand(3, 5.6); }
      ou.grip -= dt; if (ou.grip < 0) { ou.grip = rand(2.5, 7); if (!this.controls || this.vel.lengthSq() < 0.05) jolt(rand(-0.003, 0.003), rand(-0.004, 0.004), rand(-0.0025, 0.0025)); }
      const hx = (ou.x * 0.0038 + Math.sin(ou.br) * 0.0022) * fear;
      const hy = ou.y * 0.0042 * fear;
      const hr = ou.r * 0.0035 * fear + ou.tilt;
      cam.rotation.set(this.pitch + this.recoil + hx + rand(-1, 1) * sh * 0.03 + Math.sin(this.bobT * 2.4) * (0.006 + run * 0.022) * this.bobAmt + ou.x * run * 0.007, this.yaw + this.recoilYaw + hy + rand(-1, 1) * sh * 0.03 + Math.sin(this.bobT * 1.2 + 0.6) * run * 0.03 * this.bobAmt + ou.y * run * 0.007, this.roll + hr + Math.cos(this.bobT * 1.2) * (0.012 + run * 0.06) * this.bobAmt, 'YXZ');
      const fov = lerp(74, 54, this.adsT) + (sprint ? 7 : 0) + (G.fovAdd || 0);
      if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = G.fovAdd ? fov : damp(cam.fov, fov, 12, dt); cam.updateProjectionMatrix(); }
    }
    cam.updateMatrixWorld();
    // flashlight follows the view
    this.flash.position.copy(cam.position).add(rgt.set(0.25, -0.25, 0).applyQuaternion(cam.quaternion));
    cam.getWorldDirection(tv); this.flash.target.position.copy(cam.position).addScaledVector(tv, 10);
    if (G.mode === 'play' && G.input.pressed.has('KeyF')) { this.setFlashlight(!this.flashOn); A.play('click', 0.5); }

    this.updateViewmodel(dt, sprint);
    if (playing) this.updateInteract(dt);
    else HUD.prompt(null);
    this.updatePickups(dt);
  }

  updateViewmodel(dt, sprint) {
    const w = this.weapon;
    // hauling a body: the gun goes away and both hands come up
    this.holsterT = damp(this.holsterT || 0, this.drag ? 1 : 0, 6, dt);
    const dh = this.dragHands; dh.visible = G.mode === 'play' && this.holsterT > 0.5;
    if (dh.visible) { const sp = this.vel ? Math.min(1, this.vel.length() / 2.4) : 0; dh.position.set(Math.sin(this.bobT * 1.2) * 0.012 * sp, -0.42 * (1 - this.holsterT) + Math.abs(Math.cos(this.bobT * 1.2)) * -0.015 * sp, 0); dh.rotation.x = -0.08 + Math.sin(G.time * 1.3) * 0.01 - sp * 0.05; }
    this.vm.visible = !!w && G.mode === 'play' && this.holsterT < 0.5;
    if (!w) return;
    const m = w.model, a = this.adsT, t = G.time;
    this.sprintT = damp(this.sprintT || 0, sprint ? 1 : 0, 8, dt);
    const bx = Math.sin(this.bobT * 1.2) * 0.014 * this.bobAmt * (1 - a * 0.85);
    const by = -Math.abs(Math.cos(this.bobT * 1.2)) * 0.012 * this.bobAmt * (1 - a * 0.85);
    const idle = Math.sin(t * 1.4) * 0.0025 * (1 - a);
    const x = lerp(0.12, 0, a) + bx - this.swayX * 0.6 * (1 - a * 0.7);
    this.lowerT = damp(this.lowerT || 0, G.forceLook ? 1 : 0, 3, dt);
    const y = lerp(-0.16, m.adsY, a) - this.lowerT * 0.22 - this.holsterT * 0.5 + by + idle + this.swayY * 0.6 - this.switchT * 0.9 - this.landKick * 0.4 - this.sprintT * 0.06;
    const z = lerp(-0.46, -0.34, a) + this.kick * (w.id === 'shotgun' ? 0.09 : 0.035);
    this.vm.position.set(x, y, z);
    let rx = this.kick * (w.id === 'shotgun' ? 0.22 : 0.06) + this.swayY * 2 - this.sprintT * 0.35;
    let ry = 0.1 * (1 - a) + this.swayX * 2 + this.sprintT * 0.6, rz = 0.04 * (1 - a) + this.swayX * 1.5 + this.sprintT * 0.25;
    // reload animation
    const g = m.gun;
    g.rotation.set(0, 0, 0); g.position.set(0, 0, 0);
    if (w.reloading) {
      if (w.id === 'rifle') {
        const k = w.rt / w.reloadTime;
        const tilt = Math.sin(Math.min(1, k * 1.15) * Math.PI);
        g.rotation.set(tilt * 0.3, tilt * 0.2, tilt * 0.6); g.position.y = -tilt * 0.04;
        let my = 0;
        if (k > 0.15 && k < 0.42) my = -((k - 0.15) / 0.27) * 0.4;
        else if (k >= 0.42 && k < 0.55) my = -0.4;
        else if (k >= 0.55 && k < 0.78) my = -0.4 + ((k - 0.55) / 0.23) * 0.4;
        m.mag.position.y = -0.06 + my; m.mag.visible = !(k >= 0.42 && k < 0.55);
        m.leftHand.position.y = k > 0.12 && k < 0.8 ? my * 0.9 - 0.03 : 0;
        if (k > 0.82) g.rotation.x += Math.sin((k - 0.82) / 0.18 * Math.PI) * 0.1;
      } else if (w.id === 'gatling') {
        const k = w.rt / w.reloadTime, tilt = Math.sin(Math.min(1, k * 1.1) * Math.PI);
        g.rotation.set(tilt * 0.25, -tilt * 0.3, -tilt * 0.5); g.position.y = -tilt * 0.06;
      } else {
        g.rotation.set(0.15, 0.1, 0.45); g.position.y = -0.03;
        const k = w.rt / w.reloadTime;
        m.pump.position.y = -0.028 - Math.sin(k * Math.PI) * 0.03;
      }
    } else if (w.id === 'rifle') { m.mag.position.y = -0.06; m.mag.visible = true; m.leftHand.position.y = 0; }
    if (w.id === 'shotgun') {
      const p = w.pumpT;
      m.pump.position.z = -0.36 + (p > 0 && p < 1 ? Math.sin(p * Math.PI) * 0.11 : 0);
      if (!w.reloading) m.pump.position.y = -0.028;
    }
    this.vm.rotation.set(rx, ry, rz);
  }

  updateInteract(dt) {
    const inp = G.input;
    let best = null, bd = 1e9;
    fwd.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    for (const it of G.interactables) {
      if (!it.enabled) continue;
      const dx = it.pos.x - this.pos.x, dz = it.pos.z - this.pos.z, d = Math.hypot(dx, dz);
      if (d > (it.r || 2.4)) continue;
      const dot = d > 0.01 ? (dx * fwd.x + dz * fwd.z) / d : 1;
      if (dot < 0.35 && d > 1.2) continue;
      if (d < bd) { bd = d; best = it; }
    }
    if (best !== this.holdTarget) { this.holdT = 0; this.holdTarget = best; }
    if (!best) { HUD.prompt(null); return; }
    const pressing = inp.down.has('KeyE') || inp.use;
    if (best.hold) {
      if (pressing) { this.holdT += dt; if (best.onHoldTick) best.onHoldTick(this.holdT / best.hold); } else this.holdT = Math.max(0, this.holdT - dt * 2);
      HUD.prompt(best.label, 'E', clamp(this.holdT / best.hold, 0, 1));
      if (this.holdT >= best.hold) { this.holdT = 0; best.enabled = false; HUD.prompt(null); best.use(); }
    } else {
      HUD.prompt(best.label, 'E');
      if (inp.pressed.has('KeyE') || inp.useTap) { best.enabled = !!best.repeat; inp.useTap = false; HUD.prompt(null); best.use(); }
    }
  }

  updatePickups(dt) {
    for (let i = G.pickups.length - 1; i >= 0; i--) {
      const p = G.pickups[i];
      p.t = (p.t || 0) + dt;
      p.mesh.rotation.y += dt * 1.6; p.mesh.position.y = (p.baseY || 0.5) + Math.sin(p.t * 3) * 0.1;
      if (!this.alive || G.mode !== 'play') continue;
      const d = Math.hypot(p.mesh.position.x - this.pos.x, p.mesh.position.z - this.pos.z);
      if (d > 1.4) continue;
      if (p.kind === 'health' && this.health >= 100) continue;
      if (p.kind === 'ammo') {
        const r = this.weapons[0], s = this.weapons[1];
        if (r.reserve >= r.maxReserve && (!this.owned[1] || s.reserve >= s.maxReserve)) continue;
        r.reserve = Math.min(r.maxReserve, r.reserve + 60); if (this.owned[1]) s.reserve = Math.min(s.maxReserve, s.reserve + 10);
      } else if (p.kind === 'health') this.health = Math.min(100, this.health + 45);
      if (p.onPick) p.onPick();
      A.play('pickup', 0.6);
      p.mesh.removeFromParent(); G.pickups.splice(i, 1);
    }
  }
}

// pickups
const PK = {};
export function spawnPickup(kind, pos, onPick) {
  let mesh;
  if (kind === 'ammo') {
    if (!PK.ammo) PK.ammo = { g: new THREE.BoxGeometry(0.55, 0.32, 0.35), m: new THREE.MeshStandardMaterial({ color: 0x3d4a2a, roughness: 0.6, metalness: 0.3, emissive: 0x2a2000 }), s: new THREE.MeshStandardMaterial({ color: 0xffb020, emissive: 0xff9000, emissiveIntensity: 1.5 }) };
    mesh = new THREE.Mesh(PK.ammo.g, PK.ammo.m);
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.36), PK.ammo.s); s.position.y = 0.06; mesh.add(s);
  } else if (kind === 'health') {
    if (!PK.health) PK.health = { g: new THREE.BoxGeometry(0.5, 0.36, 0.3), m: new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 }), c: new THREE.MeshStandardMaterial({ color: 0x0a3a20, emissive: 0x30ff80, emissiveIntensity: 2 }) };
    mesh = new THREE.Mesh(PK.health.g, PK.health.m);
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.32), PK.health.c), b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.32), PK.health.c);
    mesh.add(a); mesh.add(b);
  } else mesh = pos.mesh;
  mesh.castShadow = true;
  mesh.position.set(pos.x, 0.5, pos.z);
  G.scene.add(mesh);
  const p = { kind, mesh, onPick, baseY: 0.5 };
  G.pickups.push(p);
  return p;
}
