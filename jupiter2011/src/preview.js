import { THREE, G } from './core.js';
import { makeAstronaut, CREW, makeKey } from './models.js';
import { makeRifle, makeShotgun } from './viewmodel.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
const r = new THREE.WebGLRenderer({ antialias: true }); r.setSize(1600, 900); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true;
document.body.style.margin = 0; document.body.appendChild(r.domElement);
const s = new THREE.Scene(); s.background = new THREE.Color(0x0b1020);
s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.5;
const cam = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 100);
const [mode, args] = (location.hash.slice(1) || 'crew').split(':'); const A = (args || '').split('_').map(Number);
s.add(new THREE.HemisphereLight(0xcfe0ff, 0x302820, 1.2));
const d = new THREE.DirectionalLight(0xffffff, 2.5); d.position.set(3, 6, 5); d.castShadow = true; s.add(d);
const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x30343a })); fl.receiveShadow = true; s.add(fl);
if (mode === 'heads' || mode === 'headslo') {
  G.quality = mode === 'headslo' ? 'low' : 'high';
  const keys = ['case', 'darren', 'forest', 'matteo', 'joe', 'nick', 'kai', 'lacy', 'pollos'];
  const ast = keys.map((k, i) => { const a = makeAstronaut({ ...CREW[k], state: 'idle' }); a.root.position.set(i * 3, 0, 0); s.add(a.root); for (let j = 0; j < 30; j++) a.update(1 / 30); a.root.updateMatrixWorld(true); return a; });
  const key = makeKey('key'); key.group.position.set(30, 1.6, 0); key.group.scale.setScalar(0.5); s.add(key.group); key.update(0.1, 0);
  const kl = new THREE.PointLight(0xfff0d0, 8, 6); kl.position.set(31, 2.4, 1.6); s.add(kl);
  for (let i = 0; i < 9; i++) { const pl = new THREE.PointLight(0xffe6cc, 4, 5); pl.position.set(i * 3 + 0.9, 2.3, 1.4); s.add(pl); }
  r.setScissorTest(true);
  const hp = new THREE.Vector3();
  const cells = ast.map((a) => { a.head.getWorldPosition(hp); return hp.clone().add(new THREE.Vector3(0, 0.2, 0)); }).concat([new THREE.Vector3(30, 1.55, 0)]);
  cam.fov = 18; cam.aspect = (1600 / 5) / 450; cam.updateProjectionMatrix();
  cells.forEach((c, i) => {
    const x = (i % 5) * 320, y = (1 - Math.floor(i / 5)) * 450;
    r.setViewport(x, y, 320, 450); r.setScissor(x, y, 320, 450);
    const side = A[0] || 0;
    cam.position.set(c.x + side, c.y + 0.05, c.z + (i === 9 ? 2.6 : 1.55)); cam.lookAt(c.x, c.y, c.z);
    r.render(s, cam);
  });
  window.DONE = true;
} else if (mode === 'crew') {
  const order = [['joe', 'poseL'], ['darren', 'pose'], ['matteo', 'pose'], ['forest', 'pose'], ['case', 'pose'], ['nick', 'poseR']];
  order.forEach(([k, st], i) => { const a = makeAstronaut({ ...CREW[k], state: st }); a.root.position.set((i - 2.5) * 0.86, 0, 0); s.add(a.root); for (let j = 0; j < 60; j++) a.update(1 / 30); });
  cam.position.set(0, 1.45, 5.6); cam.lookAt(0, 1.05, 0);
} else if (mode === 'faces') {
  ['joe','darren','matteo','forest','case','nick'].forEach((k, i) => { const a = makeAstronaut({ ...CREW[k], state: 'idle' }); a.root.position.set((i - 2.5) * 0.62, 0, 0); s.add(a.root); for (let j = 0; j < 30; j++) a.update(1 / 30); });
  cam.fov = 22; cam.updateProjectionMatrix(); cam.position.set(0, 1.85, 4.6); cam.lookAt(0, 1.78, 0);
  const fl2 = new THREE.PointLight(0xffe0c0, 6, 10); fl2.position.set(1, 2.4, 2); s.add(fl2);
} else if (mode === 'vm' || mode === 'vm2' || mode === 'side' || mode === 'side2') {
  fl.visible = false; s.background = new THREE.Color(0x1a1d22);
  const w = (mode === 'vm2' || mode === 'side2') ? makeShotgun() : makeRifle();
  s.add(w.root);
  if (mode.startsWith('side')) { cam.fov = 30; cam.updateProjectionMatrix(); w.root.rotation.y = Math.PI / 2; cam.position.set(0.0, 0.05, 2.1); cam.lookAt(0, -0.05, 0); }
  else { cam.fov = A[6] || 60; cam.updateProjectionMatrix(); cam.position.set(0, 0, 0); cam.lookAt(0, 0, -1); w.root.position.set(A[0] ?? 0.17, A[1] ?? -0.19, A[2] ?? -0.42); w.root.rotation.set(A[3] || 0, A[4] || 0, A[5] || 0); }
} else {
  [['key', -2.2], ['deadbolt', 0], ['master', 2.3]].forEach(([v, x]) => { const k = makeKey(v); k.group.position.set(x, 2.1, 0); k.group.scale.setScalar(0.85); k.group.rotation.y = -x * 0.08; s.add(k.group); k.update(0.016, v === 'master' ? 0.6 : 0); });
  const l = new THREE.PointLight(0xffe0b0, 30, 20); l.position.set(0, 3, 4); s.add(l);
  cam.position.set(0, 1.6, 7.5); cam.lookAt(0, 1.3, 0);
}
r.render(s, cam); window.DONE = true;
