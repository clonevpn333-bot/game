// Helmet-camera lens: blood splatters that run and slowly clear, drawn on a small
// canvas that the found-footage shader samples. Cheap: only re-uploaded when it changes.
import { THREE, G, rand } from './core.js';

const W = 512, H = 288;
const c = document.createElement('canvas'); c.width = W; c.height = H;
const x = c.getContext('2d');
const tex = new THREE.CanvasTexture(c); tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
const drips = [];
let dirty = false, clearT = 0, level = 0;

function blob(px, py, r) {
  // irregular splat: core + satellite droplets + jagged rim
  x.fillStyle = `rgba(255,255,255,${0.75 + Math.random() * 0.25})`;
  x.beginPath();
  const n = 14 + Math.floor(Math.random() * 8);
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, rr = r * (0.65 + Math.random() * 0.55) * (i % 3 === 0 ? 1.35 : 1);
    const qx = px + Math.cos(a) * rr, qy = py + Math.sin(a) * rr * 0.9;
    i === 0 ? x.moveTo(qx, qy) : x.lineTo(qx, qy);
  }
  x.closePath(); x.fill();
  const sat = 6 + Math.floor(Math.random() * 14);
  for (let i = 0; i < sat; i++) {
    const a = Math.random() * Math.PI * 2, d = r * (1.1 + Math.random() * 2.6), s = Math.max(0.8, r * (0.04 + Math.random() * 0.14));
    x.beginPath(); x.arc(px + Math.cos(a) * d, py + Math.sin(a) * d, s, 0, Math.PI * 2); x.fill();
  }
  // streaks flung outward
  x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = Math.random() * Math.PI * 2, d = r * (1.4 + Math.random() * 1.8);
    x.lineWidth = Math.max(1, r * 0.12);
    x.beginPath(); x.moveTo(px + Math.cos(a) * r * 0.6, py + Math.sin(a) * r * 0.6); x.lineTo(px + Math.cos(a) * d, py + Math.sin(a) * d); x.stroke();
  }
  // drips that run down the glass
  const nd = 1 + Math.floor(Math.random() * 3);
  for (let i = 0; i < nd; i++) drips.push({ x: px + rand(-r * 0.6, r * 0.6), y: py + r * 0.5, w: Math.max(1.5, r * rand(0.1, 0.22)), v: rand(14, 40), life: rand(1.5, 4) });
}

export const Lens = {
  tex,
  get amount() { return level; },
  // big = 0..1 how violent the hit is
  splat(big = 0.5, side = 0) {
    const n = 1 + Math.floor(big * 3);
    for (let i = 0; i < n; i++) {
      const px = W * (0.5 + side * 0.3 + rand(-0.38, 0.38)), py = H * rand(0.08, 0.85);
      blob(px, py, rand(10, 26) * (0.6 + big));
    }
    level = Math.min(1, level + 0.35 + big * 0.4); clearT = 2.5; dirty = true;
  },
  // a heavy spray across the lens (capture scenes)
  spray() { for (let i = 0; i < 9; i++) blob(rand(0, W), rand(0, H * 0.9), rand(8, 34)); level = 1; clearT = 6; dirty = true; },
  clear() { x.clearRect(0, 0, W, H); drips.length = 0; level = 0; dirty = true; },
  update(dt) {
    if (drips.length) {
      x.fillStyle = 'rgba(255,255,255,0.9)';
      for (let i = drips.length - 1; i >= 0; i--) {
        const d = drips[i]; const y0 = d.y; d.y += d.v * dt; d.v *= 0.995; d.life -= dt;
        x.fillRect(d.x - d.w / 2, y0, d.w, d.y - y0 + 1);
        x.beginPath(); x.arc(d.x, d.y, d.w * 0.7, 0, Math.PI * 2); x.fill();
        d.x += rand(-0.3, 0.3);
        if (d.life <= 0 || d.y > H) drips.splice(i, 1);
      }
      dirty = true;
    }
    clearT -= dt;
    if (clearT < 0 && level > 0) {
      // the suit's visor wiper / condensation slowly clears it
      x.globalCompositeOperation = 'destination-out';
      x.fillStyle = `rgba(0,0,0,${Math.min(0.5, dt * 0.35)})`; x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'source-over';
      level = Math.max(0, level - dt * 0.18); dirty = true;
      if (level === 0) x.clearRect(0, 0, W, H);
    }
    if (dirty) { tex.needsUpdate = true; dirty = false; }
  },
};
G.lens = Lens;
