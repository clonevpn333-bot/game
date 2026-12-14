// Something you can do is always findable: every live interaction gets a small gold diamond bobbing over it,
// with its name under it, seen through walls (dimmer when it's behind one). Up to 10 at a time, nearest first.
import { THREE, G } from './core.js';

const N = 10;
let group = null, gems = [], tags = [], box = null;
const pv = new THREE.Vector3();
export function initBeacons(scene) {
  group = new THREE.Group(); scene.add(group);
  const geo = new THREE.OctahedronGeometry(0.11, 0); geo.scale(1, 1.6, 1);
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffd040, transparent: true, opacity: 0.9, depthTest: false, toneMapped: false }));
    m.renderOrder = 5; m.visible = false; group.add(m); gems.push(m);
  }
  box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:12'; document.body.appendChild(box);
  for (let i = 0; i < N; i++) { const t = document.createElement('div'); t.style.cssText = 'position:absolute;transform:translate(-50%,0);font:bold 12px monospace;color:#ffe08a;text-shadow:0 0 3px #000,0 0 6px #000;white-space:nowrap;display:none'; box.appendChild(t); tags.push(t); }
}
export function updateBeacons() {
  if (!group) return;
  const P = G.player, on = P && G.mode === 'play' && G.camera && G.settings.guide !== false && !G.forceLook && !G.tapePlaying;
  const list = on ? (G.interactables || []).filter((i) => i.enabled && !i.noMark && i.pos) : [];
  list.sort((a, b) => Math.hypot(a.pos.x - P.pos.x, a.pos.z - P.pos.z) - Math.hypot(b.pos.x - P.pos.x, b.pos.z - P.pos.z));
  const W = innerWidth, H = innerHeight;
  for (let i = 0; i < N; i++) {
    const it = list[i], g = gems[i], t = tags[i];
    if (!it) { g.visible = false; t.style.display = 'none'; continue; }
    const d = Math.hypot(it.pos.x - P.pos.x, it.pos.z - P.pos.z);
    const y = (it.pos.y > 0.3 ? it.pos.y + 0.5 : (it.markY || 2.05)) + Math.sin(G.time * 2.4 + i) * 0.06;
    g.visible = d > 1.0; g.position.set(it.pos.x, y, it.pos.z); g.rotation.y = G.time * 1.6;
    g.material.opacity = d < 14 ? 0.95 : 0.55;
    pv.set(it.pos.x, y - 0.22, it.pos.z).project(G.camera);
    const vis = pv.z < 1 && Math.abs(pv.x) < 1 && Math.abs(pv.y) < 1 && d < 22 && d > 1.0;
    t.style.display = vis ? '' : 'none';
    if (vis) { t.textContent = `${it.label} · ${Math.round(d)}m`; t.style.left = ((pv.x + 1) / 2 * W).toFixed(0) + 'px'; t.style.top = ((1 - pv.y) / 2 * H).toFixed(0) + 'px'; t.style.opacity = d < 12 ? '1' : '0.7'; }
  }
}
