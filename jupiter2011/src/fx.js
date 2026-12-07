// Visual effects: particles, tracers, bullet holes, key debris, shockwave rings.
import { THREE, G, rand } from './core.js';
import * as TX from './textures.js';

const PVS = `attribute float size; attribute float alpha; attribute vec3 pcol; varying float vA; varying vec3 vC; uniform float uScale;
void main(){ vA=alpha; vC=pcol; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*uScale/max(0.1,-mv.z); gl_Position=projectionMatrix*mv; }`;
const PFS = `uniform sampler2D map; varying float vA; varying vec3 vC; void main(){ vec4 t=texture2D(map, gl_PointCoord); gl_FragColor=vec4(vC*t.rgb, t.a*vA); }`;

class Particles {
  constructor(max, additive) {
    this.max = max; this.n = 0;
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max); this.alpha = new Float32Array(max);
    this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.maxLife = new Float32Array(max);
    this.grav = new Float32Array(max); this.drag = new Float32Array(max); this.grow = new Float32Array(max); this.a0 = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('pcol', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo = g;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: TX.dotTex() }, uScale: { value: 600 } }, vertexShader: PVS, fragmentShader: PFS,
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false;
  }
  emit(p, v, color, size, life, grav = 0, drag = 0, grow = 0, alpha = 1) {
    if (this.n >= this.max) return;
    const i = this.n++;
    this.pos.set([p.x, p.y, p.z], i * 3); this.vel.set([v.x, v.y, v.z], i * 3);
    this.col.set([color.r, color.g, color.b], i * 3);
    this.size[i] = size; this.life[i] = life; this.maxLife[i] = life; this.grav[i] = grav; this.drag[i] = drag; this.grow[i] = grow; this.a0[i] = alpha; this.alpha[i] = alpha;
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.copy(this.n - 1, i); this.n--; i--; continue; }
      const k = i * 3, dr = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[k] *= dr; this.vel[k + 1] = this.vel[k + 1] * dr - this.grav[i] * dt; this.vel[k + 2] *= dr;
      this.pos[k] += this.vel[k] * dt; this.pos[k + 1] += this.vel[k + 1] * dt; this.pos[k + 2] += this.vel[k + 2] * dt;
      if (this.pos[k + 1] < 0.02 && this.grav[i] > 0) { this.pos[k + 1] = 0.02; this.vel[k + 1] *= -0.3; this.vel[k] *= 0.6; this.vel[k + 2] *= 0.6; }
      this.size[i] += this.grow[i] * dt;
      const f = this.life[i] / this.maxLife[i];
      this.alpha[i] = this.a0[i] * Math.min(1, f * 2.5);
    }
    this.geo.setDrawRange(0, this.n);
    for (const a of ['position', 'pcol', 'size', 'alpha']) this.geo.attributes[a].needsUpdate = true;
  }
  copy(a, b) {
    if (a === b) return;
    for (let j = 0; j < 3; j++) { this.pos[b * 3 + j] = this.pos[a * 3 + j]; this.vel[b * 3 + j] = this.vel[a * 3 + j]; this.col[b * 3 + j] = this.col[a * 3 + j]; }
    for (const arr of [this.size, this.alpha, this.life, this.maxLife, this.grav, this.drag, this.grow, this.a0]) arr[b] = arr[a];
  }
  clear() { this.n = 0; this.geo.setDrawRange(0, 0); }
}

const C = (h) => new THREE.Color(h);
const GOLD = C(0xffc04a), SPARK = C(0xffe0a0), WHITE = C(0xffffff), SMOKE = C(0x6b6f75), ICE = C(0xdff2ff), FIRE = C(0xff8a3a), CYAN = C(0x6fe8ff);
const v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
const BLOOD = [C(0x5a0505), C(0x760909), C(0x8e0e0e), C(0x3a0202)];
const bl = () => BLOOD[(Math.random() * BLOOD.length) | 0];
// splat textures: a wet pool and a directional spatter, drawn once
const bloodTex = {};
function bloodCanvas(kind) {
  if (bloodTex[kind]) return bloodTex[kind];
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
  const blob = (px, py, r, a) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(70,2,2,${a})`); g.addColorStop(0.7, `rgba(92,5,5,${a})`); g.addColorStop(1, 'rgba(60,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 6.283); x.fill(); };
  if (kind === 'pool') {
    for (let i = 0; i < 26; i++) { const a = rand(0, 6.283), d = rand(0, 62); blob(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, rand(28, 56), 0.95); }
    for (let i = 0; i < 30; i++) { const a = rand(0, 6.283), d = rand(80, 120); blob(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, rand(2, 7), 0.9); }
    // wet sheen
    const g = x.createRadialGradient(110, 108, 0, 110, 108, 70); g.addColorStop(0, 'rgba(255,90,90,0.18)'); g.addColorStop(1, 'rgba(255,90,90,0)');
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'source-over';
  } else {
    blob(128, 128, 40, 0.95);
    for (let i = 0; i < 60; i++) { const a = rand(-0.9, 0.9) - 1.57, d = rand(30, 125), r = rand(2, 12) * (1 - d / 160); blob(128 + Math.cos(a) * d * rand(0.3, 1), 128 + Math.sin(a) * d, Math.max(1.5, r), 0.95); }
    for (let i = 0; i < 6; i++) { const px = 128 + rand(-30, 30); x.fillStyle = 'rgba(70,3,3,0.85)'; x.fillRect(px, 128, rand(2, 4), rand(40, 120)); blob(px + 1.5, 128 + rand(60, 120), 4, 0.9); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; bloodTex[kind] = t; return t;
}
const UP = new THREE.Vector3(0, 1, 0);

export class FX {
  constructor(scene) {
    this.scene = scene;
    this.add = new Particles(2500, true); this.norm = new Particles(1500, false);
    scene.add(this.add.points); scene.add(this.norm.points);
    // tracers
    this.tracers = [];
    const tm = new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const tg = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, -0.5);
    for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(tg, tm.clone()); m.visible = false; scene.add(m); this.tracers.push({ m, life: 0 }); }
    // decals
    this.decals = []; this.di = 0;
    const dg = new THREE.PlaneGeometry(0.16, 0.16), dm = new THREE.MeshBasicMaterial({ map: TX.holeTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(dg, dm); m.visible = false; scene.add(m); this.decals.push(m); }
    this.debris = []; this.rings = []; this.blood = []; this.drips = [];
    this.flashLight = new THREE.PointLight(0xffc070, 0, 12, 1.8); scene.add(this.flashLight);
  }
  reset() {
    this.add.clear(); this.norm.clear();
    this.tracers.forEach((t) => { t.m.visible = false; t.life = 0; });
    this.decals.forEach((d) => { d.visible = false; });
    this.debris.forEach((d) => d.obj.removeFromParent()); this.debris = [];
    this.rings.forEach((r) => r.m.removeFromParent()); this.rings = [];
    this.flashLight.intensity = 0;
    this.blood.forEach((b) => { b.m.removeFromParent(); b.m.geometry.dispose(); b.m.material.dispose(); }); this.blood = []; this.drips = [];
  }
  setScale(h, fov) { const s = h / (2 * Math.tan((fov * Math.PI) / 360)); this.add.mat.uniforms.uScale.value = s; this.norm.mat.uniforms.uScale.value = s; }

  tracer(a, b) {
    const t = this.tracers.find((x) => x.life <= 0); if (!t) return;
    const d = v3.subVectors(b, a).length();
    t.m.position.copy(a); t.m.lookAt(b); t.m.scale.set(0.025, 0.025, d); t.m.visible = true; t.life = 0.06; t.m.material.opacity = 0.9;
  }
  muzzle(p) { this.flashLight.position.copy(p); this.flashLight.intensity = 22; }
  impact(p, n, kind = 'wall') {
    const ice = kind === 'ice';
    for (let i = 0; i < 9; i++) {
      v4.set(n.x + rand(-0.7, 0.7), n.y + rand(-0.4, 0.9), n.z + rand(-0.7, 0.7)).multiplyScalar(rand(2, 6));
      this.add.emit(p, v4, ice ? ICE : SPARK, rand(0.04, 0.08), rand(0.15, 0.45), 9, 1.5);
    }
    for (let i = 0; i < 3; i++) {
      v4.set(n.x * 0.8 + rand(-0.3, 0.3), n.y * 0.8 + rand(0, 0.5), n.z * 0.8 + rand(-0.3, 0.3));
      this.norm.emit(p, v4, ice ? ICE : SMOKE, rand(0.15, 0.3), rand(0.5, 1.0), -0.2, 1.5, 0.6, 0.45);
    }
    if (kind !== 'enemy') {
      const d = this.decals[this.di++ % this.decals.length];
      d.position.copy(p).addScaledVector(n, 0.012); d.lookAt(v3.copy(d.position).add(n)); d.rotation.z = rand(0, 6.28); d.visible = true;
    }
  }
  goldHit(p, n) {
    for (let i = 0; i < 12; i++) {
      v4.set(n.x + rand(-1, 1), n.y + rand(-0.5, 1), n.z + rand(-1, 1)).multiplyScalar(rand(2, 7));
      this.add.emit(p, v4, GOLD, rand(0.05, 0.1), rand(0.2, 0.5), 9, 1);
    }
  }
  burst(p, color = GOLD, n = 40, speed = 8, size = 0.1, life = 0.8, grav = 6) {
    for (let i = 0; i < n; i++) {
      v4.set(rand(-1, 1), rand(-0.6, 1), rand(-1, 1)).normalize().multiplyScalar(rand(0.3, 1) * speed);
      this.add.emit(p, v4, color, size * rand(0.6, 1.4), life * rand(0.5, 1), grav, 1);
    }
  }
  smoke(p, n = 10, size = 0.6, color = SMOKE, spread = 1, life = 2, rise = 0.8, alpha = 0.5) {
    for (let i = 0; i < n; i++) {
      v4.set(rand(-spread, spread), rand(0.2, 1) * rise, rand(-spread, spread));
      this.norm.emit(v3.copy(p).add(new THREE.Vector3(rand(-0.3, 0.3), rand(-0.2, 0.2), rand(-0.3, 0.3))), v4, color, size * rand(0.7, 1.3), life * rand(0.6, 1), -0.05, 0.6, size * 0.8, alpha);
    }
  }
  fire(p, n = 3, size = 0.6) {
    for (let i = 0; i < n; i++) this.add.emit(v3.set(p.x + rand(-0.4, 0.4), p.y, p.z + rand(-0.4, 0.4)), v4.set(rand(-0.3, 0.3), rand(1, 2.5), rand(-0.3, 0.3)), FIRE, size * rand(0.6, 1.2), rand(0.3, 0.7), -1, 0.5, -0.4);
  }
  dust(p, n = 20, size = 0.5) { this.smoke(p, n, size, ICE, 2.5, 1.6, 1.2, 0.4); }
  holo(p) { this.burst(p, CYAN, 30, 5, 0.08, 0.6, 2); }
  white(p, n = 30) { this.burst(p, WHITE, n, 10, 0.12, 0.6, 0); }

  // break a key model into flying pieces
  shatter(key, vel, scale = 1) {
    const parts = [key.bow, key.blade];
    for (const part of parts) {
      const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), ws = new THREE.Vector3();
      part.updateWorldMatrix(true, false); part.matrixWorld.decompose(wp, wq, ws);
      part.removeFromParent();
      part.position.copy(wp); part.quaternion.copy(wq); part.scale.copy(ws);
      this.scene.add(part);
      const v = vel.clone().multiplyScalar(0.35).add(new THREE.Vector3(rand(-3, 3), rand(2, 5), rand(-3, 3)).multiplyScalar(Math.sqrt(scale)));
      this.debris.push({ obj: part, v, w: new THREE.Vector3(rand(-8, 8), rand(-8, 8), rand(-8, 8)), life: 4, s0: ws.x, r: 0.4 * ws.x });
    }
  }
  ring(p, maxR = 20, dur = 1.2, color = 0xffc04a) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = Math.PI / 2; m.position.copy(p); m.position.y = 0.3; this.scene.add(m);
    const r = { m, t: 0, dur, maxR, r: 0 }; this.rings.push(r); return r;
  }
  // ---------- gore ----------
  // a decal of blood on any surface: grows in over `grow` seconds
  bloodDecal(p, n = UP, size = 1, kind = 'pool', grow = 0.6) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: bloodCanvas(kind), color: 0xb8a0a0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 - this.blood.length * 0.01 }));
    m.position.copy(p).addScaledVector(n, 0.012 + this.blood.length * 0.0004); m.lookAt(v3.copy(m.position).add(n)); m.rotateZ(rand(0, 6.28));
    if (kind === 'spatter' && Math.abs(n.y) < 0.5) { m.rotation.set(0, 0, 0); m.lookAt(v3.copy(m.position).add(n)); m.rotateZ(Math.PI + rand(-0.4, 0.4)); }
    m.scale.setScalar(0.001); this.scene.add(m);
    this.blood.push({ m, t: 0, grow, size }); if (this.blood.length > 60) { const o = this.blood.shift(); o.m.removeFromParent(); o.m.geometry.dispose(); o.m.material.dispose(); }
    return m;
  }
  pool(p, r = 1, grow = 3) { return this.bloodDecal(v3.set(p.x, (p.y || 0) + 0.005, p.z).clone(), UP, r * 2, 'pool', grow); }
  // a body gives way: spray, mist, and blood thrown onto every surface in reach
  gore(p, amt = 1, dir = null) {
    const n = Math.round(160 * amt);
    for (let i = 0; i < n; i++) {
      v4.set(rand(-1, 1), rand(-0.4, 1), rand(-1, 1)).normalize();
      if (dir) v4.addScaledVector(dir, 1.2).normalize();
      v4.multiplyScalar(rand(2, 10) * Math.sqrt(amt));
      this.norm.emit(p, v4, bl(), rand(0.03, 0.11), rand(0.7, 1.6), 9.8, 0.4, 0, 1);
    }
    for (let i = 0; i < 18 * amt; i++) { v4.set(rand(-1.5, 1.5), rand(-0.5, 1.5), rand(-1.5, 1.5)); this.norm.emit(p, v4, BLOOD[3], rand(0.15, 0.32), rand(0.5, 1.1), 1.2, 1.5, 0.5, 0.3); }
    // throw it at the walls, floor and ceiling around
    const L = G.level;
    if (L && L.raycast) for (let i = 0; i < 10 * amt; i++) {
      v4.set(rand(-1, 1), rand(-0.7, 0.8), rand(-1, 1)).normalize(); if (dir) v4.addScaledVector(dir, 0.8).normalize();
      const h = L.raycast(p, v4, 4.5); if (h.t >= 4.5) continue;
      const hp = p.clone().addScaledVector(v4, h.t), nn = new THREE.Vector3(h.nx, h.ny, h.nz);
      if (nn.lengthSq() < 0.5) nn.copy(v4).negate();
      this.bloodDecal(hp, nn, rand(0.5, 1.3) * (1.2 - h.t / 6), nn.y > 0.5 ? 'pool' : 'spatter', rand(0.05, 0.25));
    } else for (let i = 0; i < 5 * amt; i++) this.bloodDecal(v3.set(p.x + rand(-2.5, 2.5), 0.005, p.z + rand(-2.5, 2.5)).clone(), UP, rand(0.3, 0.9), 'pool', rand(0.1, 0.4));
    this.flashLight.color.setHex(0xff2020); this.flashLight.position.copy(p); this.flashLight.intensity = 6;
    setTimeout(() => this.flashLight.color.setHex(0xffc070), 200);
  }
  // blood running down out of something (a vent, a hatch) for a while
  drip(p, dur = 10, rate = 14) { this.drips.push({ p: p.clone(), t: dur, acc: 0, rate }); }
  // a smear dragged along the floor from a to b
  smear(a, b, w = 0.5) {
    const d = b.clone().sub(a).setY(0), len = d.length(), steps = Math.max(2, Math.ceil(len / 0.45));
    for (let i = 0; i <= steps; i++) { const q = a.clone().lerp(b, i / steps); q.y = 0.004; q.x += rand(-0.08, 0.08); q.z += rand(-0.08, 0.08); this.bloodDecal(q, UP, w * rand(0.7, 1.2), 'pool', 0.2 + i * 0.04); }
  }
  update(dt) {
    this.add.update(dt); this.norm.update(dt);
    for (const b of this.blood) if (b.t < b.grow) { b.t += dt; const k = Math.min(1, b.t / b.grow); b.m.scale.setScalar(Math.max(0.001, b.size * (1 - Math.pow(1 - k, 3)))); }
    for (let i = this.drips.length - 1; i >= 0; i--) {
      const d = this.drips[i]; d.t -= dt; d.acc += dt * d.rate;
      while (d.acc > 1) { d.acc--; this.norm.emit(v3.set(d.p.x + rand(-0.25, 0.25), d.p.y, d.p.z + rand(-0.25, 0.25)), v4.set(0, -rand(0, 1), 0), bl(), rand(0.03, 0.07), 1.2, 9.8, 0, 0, 1); }
      if (d.t <= 0) this.drips.splice(i, 1);
    }
    for (const t of this.tracers) if (t.life > 0) { t.life -= dt; t.m.material.opacity = Math.max(0, t.life / 0.06); if (t.life <= 0) t.m.visible = false; }
    this.flashLight.intensity *= Math.exp(-dt * 40);
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i]; d.life -= dt;
      d.v.y -= 9.8 * (G.lowGrav ? 0.35 : 1) * dt;
      d.obj.position.addScaledVector(d.v, dt);
      d.obj.rotation.x += d.w.x * dt; d.obj.rotation.y += d.w.y * dt; d.obj.rotation.z += d.w.z * dt;
      if (d.obj.position.y < d.r) { d.obj.position.y = d.r; d.v.y *= -0.35; d.v.x *= 0.6; d.v.z *= 0.6; d.w.multiplyScalar(0.6); }
      if (d.life < 0.6) d.obj.scale.setScalar(d.s0 * Math.max(0.001, d.life / 0.6));
      if (d.life <= 0) { d.obj.removeFromParent(); this.debris.splice(i, 1); }
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]; r.t += dt; const k = r.t / r.dur; r.r = r.maxR * k;
      r.m.scale.set(r.r, r.r, 1 + k * 4); r.m.material.opacity = 0.9 * (1 - k);
      if (k >= 1) { r.m.removeFromParent(); r.m.geometry.dispose(); this.rings.splice(i, 1); }
    }
  }
}
