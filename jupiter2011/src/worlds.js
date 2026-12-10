// Builds and tears down the environment for each chapter.
import { gloveTint } from './viewmodel.js';
import { THREE, G, rand } from './core.js';
import * as M from './models.js';
import * as TX from './textures.js';
import { buildShip, buildEuropa } from './maps.js';
import { dressShip, floaters } from './clutter.js';
import { resetHandheld } from './handheld.js';
import { A } from './audio.js';
import { HUD } from './hud.js';
import { tripReset } from './trip.js';

export function clearWorld() {
  tripReset();
  if (G.streamEnd) { G.streamEnd(); G.streamEnd = null; }
  G.enemyMgr.clear(); G.fx.reset(); HUD.lastWords(null); A.monsterQuiet(); A.deathSongEnd(0.3);
  G.pickups.forEach((p) => p.mesh.removeFromParent()); G.pickups.length = 0;
  G.interactables.length = 0; G.npcs.length = 0; G.updaters.length = 0; G.walkers = [];
  if (G.level) { G.level.dispose(); G.level = null; }
  if (G.world) G.scene.remove(G.world);
  G.world = new THREE.Group(); G.scene.add(G.world);
  G.scene.fog = null; G.scene.background = new THREE.Color(0); G.lowGrav = false; G.cradleNow = false; G.outside = false; G.scene.environmentIntensity = 0.35;
  G.player.setFlashlight(false); G.player.hasWeapon = false; G.player.owned = [false, false, false]; G.player.crouch = false; G.player.refreshVM();
  G.player.weapons.forEach((w) => { w.mag = w.magSize; w.reserve = w.id === 'rifle' ? 150 : w.id === 'gatling' ? 600 : 24; w.reloading = false; });
  G.boss = null; G.dropsOn = true;
  if (G.cam) { G.cam.nv = false; G.cam.batt = 1; } G.expoKick = 0;
  G.forceLook = null; G.fear = 0; G.glitchBase = 0; G.vmLightLevel = 0.95; if (G.lens) G.lens.clear();
  document.getElementById('logosd')?.classList.add('hide'); { const cw = document.getElementById('crew'); if (cw) { cw.style.display = 'none'; cw.innerHTML = ''; } const sk = document.getElementById('sneak'); if (sk) sk.style.display = 'none'; } { const rs = document.getElementById('recship'); if (rs) rs.textContent = 'THE BLACK BOX'; }
  A.stopAllLoops(); A.musicIntensity(0.1);
  HUD.setObjective(''); HUD.sub(null); HUD.prompt(null); HUD.boss(false); HUD.news(null); HUD.card(); HUD.letterbox(false); HUD.psa(null); HUD.lids(0); HUD.dreamTint(false); gloveTint(null);
  G.vhsBoost = 0; resetHandheld(); G.shipRef = null; G.scripted = false;
}

function starsAndJupiter(jpos, jr, lit) {
  const stars = TX.starField(3500, 900); G.world.add(stars); G.stars = stars;
  const j = M.makeJupiter(jr, lit); j.position.copy(jpos); G.world.add(j);
  return j;
}

export function shipWorld(opts = {}) {
  const ref = buildShip();
  dressShip(ref);
  G.level = ref.level; G.world.add(ref.level.root);
  G.scene.fog = new THREE.FogExp2(0x05070b, 0.01);
  ref.hemi = new THREE.HemisphereLight(0x9fb6d8, 0x2a2018, 0.2); G.world.add(ref.hemi);
  G.scene.environmentIntensity = 0.16;
  ref.jupiter = starsAndJupiter(new THREE.Vector3(46, 60, -700), 230, false);
  if (opts.europa) {
    ref.europa = new THREE.Mesh(new THREE.SphereGeometry(70, 48, 24), new THREE.MeshBasicMaterial({ map: TX.europaTex(), fog: false }));
    ref.europa.position.set(46, -20, -260); G.world.add(ref.europa);
  }
  // emergency lights (red), used during blackout / alarms
  ref.emergency = [[11.5, 2.5], [11.5, 8], [12.5, 13.5], [10.5, 19.5], [19.5, 20.5], [5, 8], [18, 8], [19.5, 13.5]].map(([cx, cz]) => {
    const l = new THREE.PointLight(0xff2a14, 0, 16, 1.5); l.position.set(cx * 4, 3.2, cz * 4); G.world.add(l); return l;
  });
  // zero-g: loose junk drifts through every room
  ref.float = floaters(ref.level, G.quality === 'low' ? 22 : 44); G.world.add(ref.float.root);
  G.updaters.push((dt) => ref.float.update(dt));
  ref.alarm = 0; ref.power = 1; ref.blackout = 0; G.shipRef = ref;
  G.updaters.push((dt) => {
    const L = ref.level;
    const pulse = 0.5 + 0.5 * Math.sin(G.gameTime * 5);
    if (ref.alarm) {
      L.stripMat.emissive.setRGB(1, 0.12, 0.05); L.stripMat.emissiveIntensity = 0.6 + pulse * 2.4;
      ref.emergency.forEach((l) => { l.intensity = (ref.power ? 4 : 10) * (0.35 + pulse * 0.65); });
    } else if (ref.power) {
      L.stripMat.emissive.setHex(0xbfe0ff); L.stripMat.emissiveIntensity = 2.2;
      ref.emergency.forEach((l) => { l.intensity = 0; });
    } else {
      L.stripMat.emissive.setRGB(0.5, 0.03, 0.02); L.stripMat.emissiveIntensity = 0.8;
      ref.emergency.forEach((l) => { l.intensity = 3.2; });
    }
    if (ref.flicker > 0) {
      ref.flicker -= dt;
      const on = Math.random() > 0.45;
      L.lights.forEach((l) => { l.intensity = on ? l.userData.base : l.userData.base * 0.05; });
      L.lampMat.emissiveIntensity = on ? 3 : 0.1; L.shaftMat.opacity = on ? 0.03 : 0.003;
      if (ref.flicker <= 0) setPower(ref, ref.power);
    }
    // the keys break in and everything dies: no lights, no strips, no emergency red. Then it stutters back.
    if (ref.blackout > 0) {
      ref.blackout -= dt;
      const back = ref.blackout < 0.9, on = back && Math.random() > 0.5;
      L.lights.forEach((l) => { l.intensity = on ? l.userData.base * 0.7 : 0; });
      L.lampMat.emissiveIntensity = on ? 2 : 0.02; L.shaftMat.opacity = 0;
      L.stripMat.emissiveIntensity = on ? 0.4 : 0.02;
      ref.emergency.forEach((l) => { l.intensity = on ? 2 : 0; });
      ref.hemi.intensity = 0.015; G.vmLightLevel = 0.12;
      if (ref.blackout <= 0) { setPower(ref, ref.power); ref.onLightsBack && ref.onLightsBack(); }
    }
    // reactor animation
    const r = ref.reactor;
    r.rings.forEach((g, i) => { g.rotation.z += dt * (i % 2 ? 1 : -1) * (0.6 + ref.power * 1.4); });
    r.coreM.emissiveIntensity = ref.power ? 2.5 + Math.sin(G.gameTime * 3) * 0.6 : 0.15;
    r.light.intensity = ref.power ? 30 : 0;
  });
  return ref;
}
export function setPower(ref, on) {
  if (ref.power !== undefined && ref.power !== (on ? 1 : 0)) G.expoKick = on ? 0.9 : -0.65; // the camera's exposure has to catch up
  ref.power = on ? 1 : 0; G.vmLightLevel = on ? 0.95 : 0.3;
  const L = ref.level;
  L.lights.forEach((l) => { l.intensity = on ? l.userData.base : 0; });
  L.lampMat.emissiveIntensity = on ? 3 : 0.05; L.shaftMat.opacity = on ? 0.03 : 0;
  ref.hemi.intensity = on ? 0.2 : 0.06;
}

export function europaWorld() {
  G.outside = true;   // off the ship: crew wear helmets and air
  const ref = buildEuropa();
  G.level = ref.level; G.world.add(ref.level.root);
  G.scene.background = new THREE.Color(0x020309);
  G.scene.fog = new THREE.FogExp2(0x0a1220, 0.0065);
  G.scene.environmentIntensity = 0.12;
  G.lowGrav = true;
  const hemi = new THREE.HemisphereLight(0x6f8bb5, 0x141a26, 0.38); G.world.add(hemi);
  const jshine = new THREE.DirectionalLight(0xff9a55, 0.75); jshine.position.set(70, 170, -480); G.world.add(jshine);
  const sun = new THREE.DirectionalLight(0xdfe8ff, 1.25);
  sun.castShadow = true; const sm = G.quality === 'low' ? 1024 : 2048; sun.shadow.mapSize.set(sm, sm);
  const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 300; sun.shadow.bias = -0.0006;
  G.world.add(sun); G.world.add(sun.target);
  ref.jupiter = starsAndJupiter(new THREE.Vector3(70, 170, -480), 260, true);
  ref.sun = sun;
  G.updaters.push((dt) => {
    const p = G.camera.position;
    sun.target.position.set(p.x, 0, p.z); sun.position.set(p.x + 110, 42, p.z + 70);
    ref.jupiter.rotation.y += dt * 0.004;
    if (Math.random() < 0.25) G.fx.norm.emit(new THREE.Vector3(p.x + rand(-25, 25), rand(0.05, 0.6), p.z + rand(-25, 25)), new THREE.Vector3(rand(1, 3), 0, rand(-0.5, 0.5)), new THREE.Color(0xe6f4ff), rand(0.3, 0.8), rand(2, 4), 0, 0, 0.4, 0.25);
    if (ref.fireLight) { ref.fireLight.intensity = 25 + Math.random() * 15; if (Math.random() < 0.4) G.fx.fire(new THREE.Vector3(59 + rand(-1, 1), 1.2, 155), 1, 0.7); if (Math.random() < 0.15) G.fx.smoke(new THREE.Vector3(59, 2, 155), 1, 1.2, undefined, 0.4, 4, 1.5, 0.35); }
    const pod = ref.pod; pod.beacon.visible = Math.sin(G.gameTime * 6) > 0; pod.light.intensity = pod.beacon.visible ? 12 : 2;
  });
  return ref;
}

export function padWorld() {
  const ref = {};
  G.scene.background = new THREE.Color(0x0a1530);
  G.scene.fog = new THREE.FogExp2(0x0d1a38, 0.0065);
  G.scene.environmentIntensity = 0.25;
  const stars = TX.starField(2000, 900); G.world.add(stars); G.stars = stars;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: TX.concreteTex(), roughness: 0.9 }));
  ground.receiveShadow = true; G.world.add(ground);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(46, 8, 40), M.MAT.concrete); pad.position.set(0, 4, -45); pad.receiveShadow = true; pad.castShadow = true; G.world.add(pad);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(14, 8, 40), M.MAT.concrete); ramp.position.set(0, 2.2, -12); ramp.rotation.x = 0.2; ramp.receiveShadow = true; G.world.add(ramp);
  ref.stack = M.makeShuttleStack(); ref.stack.root.position.set(0, 0, -45); G.world.add(ref.stack.root);
  ref.tower = M.makeTower(); ref.tower.root.position.set(-19, 8, -45); G.world.add(ref.tower.root);
  ref.floods = [];
  for (const [x, z] of [[-26, -8], [24, -6], [-40, -60], [40, -62]]) {
    const f = M.makeFloodlight(26); f.root.position.set(x, 0, z); f.head.lookAt(new THREE.Vector3(0, 20, -45)); f.root.add(f.head); G.world.add(f.root); ref.floods.push(f);
    f.head.rotation.y = Math.atan2(-x, -45 - z); f.head.rotation.x = -0.15;
  }
  const key = new THREE.SpotLight(0xfff2dc, 9000, 160, 0.5, 0.6, 1.6); key.position.set(-26, 26, -8); key.target.position.set(0, 18, -45); key.castShadow = true; key.shadow.mapSize.setScalar(G.quality === 'low' ? 1024 : 2048); G.world.add(key); G.world.add(key.target);
  const crewLight = new THREE.SpotLight(0xffe9cf, 1400, 60, 0.6, 0.7, 1.6); crewLight.position.set(6, 12, 18); crewLight.target.position.set(0, 1, 0); crewLight.castShadow = true; G.world.add(crewLight); G.world.add(crewLight.target);
  G.world.add(new THREE.HemisphereLight(0x5c74b8, 0x2a2520, 0.7));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 16), new THREE.MeshBasicMaterial({ color: 0xf3efe2, fog: false })); moon.position.set(160, 220, -600); G.world.add(moon);
  const blaze = new THREE.PointLight(0xffa040, 0, 300, 1.2); blaze.position.set(0, 4, -38); G.world.add(blaze); ref.blaze = blaze;
  // the Odyssey 9 crew of four, posing for the photo...
  ref.crew = ['darren', 'rakai', 'matteo', 'forest', 'case'].map((k, i) => {
    const a = M.makeAstronaut({ ...M.CREW[k], state: i === 0 ? 'poseL' : i === 4 ? 'poseR' : 'pose' });
    a.root.position.set((i - 2) * 0.9, 0, 0); G.world.add(a.root); G.npcs.push(a); a.key = k; return a;
  });
  // ...and, off to the side behind a rope line, the Odyssey 10 chase crew who launch four days later. Joe is one of THEM.
  ref.crew10 = [].map((k, i) => {
    const a = M.makeAstronaut({ ...M.CREW[k], suitColor: 0x34507e, state: i === 1 ? 'wave' : 'idle' });
    a.root.position.set(4.3 + i * 0.82, 0, -1.1 - Math.abs(i - 2) * 0.12); a.root.rotation.y = -0.35; G.world.add(a.root); G.npcs.push(a); a.key = k; return a;
  });
  { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d');
    x.fillStyle = '#122a52'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#fff'; x.font = 'bold 44px Oswald, Arial'; x.textAlign = 'center'; x.fillText('ODYSSEY 10 · CHASE CREW', 256, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.6), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })); sign.position.set(5.95, 0.45, -0.2); sign.rotation.y = -0.35; G.world.add(sign);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4.2, 6), new THREE.MeshStandardMaterial({ color: 0x8a1020 })); rope.rotation.z = Math.PI / 2; rope.rotation.y = -0.35; rope.position.set(5.95, 0.85, -0.25); G.world.add(rope); }
  G.updaters.push(() => { ref.tower.beacon.visible = Math.sin(G.gameTime * 4) > 0; });
  return ref;
}

export function spaceWorld() {
  const ref = {};
  G.scene.background = new THREE.Color(0x000000);
  G.scene.environmentIntensity = 0.5;
  ref.jupiter = starsAndJupiter(new THREE.Vector3(150, 25, -420), 190, true);
  const sun = new THREE.DirectionalLight(0xfff3e0, 3.4); sun.position.set(900, 160, -120); G.world.add(sun);
  G.world.add(new THREE.AmbientLight(0x404a60, 0.22));
  ref.europa = M.makeEuropa(18); ref.europa.position.set(230, -92, -230); G.world.add(ref.europa);
  ref.ship = M.makeShipExterior(); ref.ship.root.position.set(40, 16, -120); ref.ship.root.rotation.set(0.15, -0.6, 0.05); G.world.add(ref.ship.root);
  ref.key = M.makeKey('key'); ref.key.group.position.set(3.6, -0.4, -9); ref.key.group.scale.setScalar(1.1); G.world.add(ref.key.group);
  const kl = new THREE.PointLight(0xffd090, 20, 12, 1.5); kl.position.set(1.5, 1, -6); G.world.add(kl);
  G.updaters.push((dt) => {
    const t = G.time;
    ref.jupiter.rotation.y += dt * 0.01;
    ref.ship.root.position.x = 40 + Math.sin(t * 0.1) * 2; ref.ship.blink.visible = Math.sin(t * 5) > 0.6;
    ref.key.group.rotation.y = -0.15 + Math.sin(t * 0.4) * 0.25; ref.key.group.position.y = -0.4 + Math.sin(t * 0.9) * 0.15;
    ref.key.group.rotation.z = Math.sin(t * 0.6) * 0.1; ref.key.update(dt, Math.max(0, Math.sin(t * 0.7)) * 0.3);
    G.camera.position.set(Math.sin(t * 0.05) * 2, 0.6 + Math.sin(t * 0.07) * 0.5, 2); G.camera.lookAt(0, 0, -60);
  });
  return ref;
}
