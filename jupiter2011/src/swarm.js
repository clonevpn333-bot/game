// Key swarms: hundreds of grinning gold keys pouring out of a vent or a breach.
// One THREE.Points per swarm, so it costs about as much as a single draw call.
import { THREE, G, rand } from './core.js';

let TEX = null;
// a fat golden key with a grin on its bow, with a soft glow baked in
export function keySwarmTex() {
  if (TEX) return TEX;
  const S = 128, c = document.createElement('canvas'); c.width = S; c.height = S; const x = c.getContext('2d');
  const gl = x.createRadialGradient(46, 64, 6, 52, 64, 60);
  gl.addColorStop(0, 'rgba(255,214,90,0.55)'); gl.addColorStop(0.5, 'rgba(255,170,40,0.18)'); gl.addColorStop(1, 'rgba(255,150,30,0)');
  x.fillStyle = gl; x.fillRect(0, 0, S, S);
  const gold = x.createLinearGradient(0, 36, 0, 96);
  gold.addColorStop(0, '#fff2a8'); gold.addColorStop(0.45, '#ffc93a'); gold.addColorStop(1, '#b06a10');
  x.lineJoin = 'round'; x.strokeStyle = '#4a2200'; x.lineWidth = 4; x.fillStyle = gold;
  // shaft and teeth
  x.beginPath(); x.rect(62, 58, 54, 12); x.rect(96, 70, 7, 13); x.rect(108, 70, 7, 9); x.fill(); x.stroke();
  // bow
  x.beginPath(); x.arc(44, 64, 27, 0, Math.PI * 2); x.fill(); x.stroke();
  // face: angry eyes and a wide toothy grin
  x.fillStyle = '#fff8e0'; x.fillRect(31, 50, 10, 9); x.fillRect(48, 50, 10, 9);
  x.fillStyle = '#2a1000'; x.fillRect(35, 53, 5, 5); x.fillRect(49, 53, 5, 5);
  x.strokeStyle = '#2a1000'; x.lineWidth = 3; x.beginPath(); x.moveTo(29, 46); x.lineTo(41, 50); x.moveTo(60, 46); x.lineTo(48, 50); x.stroke();
  x.fillStyle = '#2a1000'; x.beginPath(); x.moveTo(27, 66); x.quadraticCurveTo(44, 88, 62, 66); x.quadraticCurveTo(44, 74, 27, 66); x.fill();
  x.fillStyle = '#fff8e0'; for (let i = 0; i < 6; i++) x.fillRect(31 + i * 5, 68 + Math.abs(i - 2.5) * -0.6, 3, 4);
  // shine
  x.fillStyle = 'rgba(255,255,255,0.7)'; x.beginPath(); x.ellipse(34, 44, 7, 3, -0.6, 0, Math.PI * 2); x.fill();
  TEX = new THREE.CanvasTexture(c); TEX.colorSpace = THREE.SRGBColorSpace;
  return TEX;
}

const tmp = new THREE.Vector3();
// from: world point; dir: rough direction to pour; n keys emitted over `emit` seconds; each lives `life`
export function keySwarm(from, dir, { n = 40, emit = 1.2, life = 1.6, speed = [4, 9], spread = 0.6, size = 0.42, swirl = 1, gravity = 1.2, floor = 0.1, ceil = 3.3, red = false } = {}) {
  if (G.quality === 'low') n = Math.ceil(n * 0.5);
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), vel = new Float32Array(n * 3), age = new Float32Array(n);
  for (let i = 0; i < n; i++) { age[i] = -rand(0, emit); pos[i * 3 + 1] = -999; }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: keySwarmTex(), size, transparent: true, alphaTest: 0.04, depthWrite: false, sizeAttenuation: true, color: red ? 0xff6a50 : 0xffffff, toneMapped: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 3;
  (G.world || G.scene).add(pts);
  const d = dir.clone().normalize();
  let t = 0;
  return new Promise((res) => {
    const up = (dt) => {
      t += dt; let alive = 0;
      for (let i = 0; i < n; i++) {
        const j = i * 3;
        if (age[i] < 0) {
          age[i] += dt; alive++;
          if (age[i] >= 0) {
            pos[j] = from.x + rand(-0.25, 0.25); pos[j + 1] = from.y + rand(-0.2, 0.2); pos[j + 2] = from.z + rand(-0.25, 0.25);
            tmp.set(d.x + rand(-spread, spread), d.y + rand(-spread * 0.6, spread * 0.6), d.z + rand(-spread, spread)).normalize().multiplyScalar(rand(speed[0], speed[1]));
            vel[j] = tmp.x; vel[j + 1] = tmp.y; vel[j + 2] = tmp.z;
          }
          continue;
        }
        if (age[i] > life) continue;
        age[i] += dt; alive++;
        const s = Math.sin(t * 4 + i * 1.7) * 3 * swirl;
        vel[j] += -vel[j + 2] * 0.5 * swirl * dt + s * dt; vel[j + 2] += vel[j] * 0.5 * swirl * dt; vel[j + 1] -= gravity * dt;
        const k = 1 - dt * 0.6; vel[j] *= k; vel[j + 1] *= k; vel[j + 2] *= k;
        pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
        if (pos[j + 1] < floor) { pos[j + 1] = floor; vel[j + 1] = Math.abs(vel[j + 1]) * 0.5; }
        if (pos[j + 1] > ceil) { pos[j + 1] = ceil; vel[j + 1] = -Math.abs(vel[j + 1]) * 0.5; }
        if (age[i] > life) pos[j + 1] = -999;
      }
      geo.attributes.position.needsUpdate = true;
      if (!alive || !pts.parent) {
        const ix = G.updaters.indexOf(up); if (ix >= 0) G.updaters.splice(ix, 1);
        pts.removeFromParent(); geo.dispose(); mat.dispose(); res();
      }
    };
    G.updaters.push(up);
  });
}
