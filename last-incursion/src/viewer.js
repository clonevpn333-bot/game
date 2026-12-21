import * as rig from './rig.js'; import { fuv } from './rig.js'; window.__rig = { fuv };
import { THREE, V, initRenderer, camera, draw, R } from './core.js';
import { mat, sky, planet } from './tex.js';
import { fetchModel } from './model.js';
const { make, CAST } = await import('./cast.js');
initRenderer(document.querySelector('canvas')); R.fade = 0; const s = new THREE.Scene(); const q = new URLSearchParams(location.search); const ids = (q.get('c') || Object.keys(CAST).join()).split(',');
s.background = new THREE.Color('#5a6470'); s.add(new THREE.HemisphereLight('#bcd0e6', '#54463a', 1.6)); const d = new THREE.DirectionalLight('#ffe8c8', 3.2); d.position.set(-4, 7, 6); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); d.shadow.camera.left = -8; d.shadow.camera.right = 8; d.shadow.camera.top = 6; d.shadow.camera.bottom = -4; s.add(d); const b = new THREE.DirectionalLight('#8fb8ff', 1.6); b.position.set(4, 4, -6); s.add(b);
const f = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), mat('concrete')); f.receiveShadow = true; s.add(f);
await Promise.all(ids.map(i => fetchModel(i).catch(e => console.log('no model', i)))); const n = ids.length, W = +(q.get('w') || 1.05); const A = ids.map((id, i) => { const a = make(id); a.pos.set((i - (n - 1) / 2) * W, 0, 0); a.yaw = +(q.get('y') || .25); if (q.get('p')) a.pose(q.get('p')); if (q.get('v')) a.vel.set(0, 0, +q.get('v')); s.add(a.g); a.cloth.forEach(c => s.add(c.m)); return a; });
for (let i = 0; i < +(q.get('t') || 60); i++) A.forEach(a => { a.tick(1 / 60); a.g.updateMatrixWorld(true); a.clothTick(1 / 60); a.anim2 && a.anim2(i / 60, 1 / 60); if (a.vel.z) a.g.updateMatrixWorld(true); });
if (q.get('k')) { A.forEach(a => { a.play(q.get('k')); for (let i = 0; i < +(q.get('kt') || 12); i++) { a.tick(1 / 60); } a.g.updateMatrixWorld(true); a.clothTick(1 / 60); }); }
if (q.get('clay')) A.forEach(a => { const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = '#b9aca0'; g.fillRect(0, 0, 4, 4); a.mat.map = new THREE.CanvasTexture(c); a.mat.map.colorSpace = 'srgb'; a.mat.bumpMap = a.mat.metalnessMap = a.mat.roughnessMap = null; a.mat.metalness = 0; a.mat.roughness = .7; a.mat.needsUpdate = true; if (q.get('clay') > 1) a.gearMesh && (a.gearMesh.visible = false); });
camera.position.set(+(q.get('cx') || 0), +(q.get('cy') || 1.35), +(q.get('cz') || 4.2)); camera.fov = +(q.get('fov') || 38); camera.updateProjectionMatrix(); camera.lookAt(0, +(q.get('ly') || .95), 0); draw(s, 0); window.ready = 1; window.A = A;
