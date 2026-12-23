// Side (upper half) and top (lower half) projected decals: numbers, stripes, rally graphics.
import * as THREE from 'three';
const W = 1024, H = 1024;
export const NUMPOS = { alder: [.12, .68, .74], pip: [-.02, .70, .72], marshal: [.02, .62, .76], kestrel: [.20, .76, .70], vela: [.18, .56, .62], comet: [.10, .50, .56] }; // z, y, width
export function liveryTexture(id, color, num, stripe = 0) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); const X = z => (.5 + z / 5.2) * W, Y = y => H - (.5 + y / 3.2) * H; // side: nose to the right
  const lum = (() => { const n = parseInt(color.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; })(), ink = lum > .55 ? '#15161a' : '#f4efe2';
  const poly = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([z, y], i) => i ? g.lineTo(X(z), Y(y)) : g.moveTo(X(z), Y(y))); g.fill(); };
  if (id === 'kestrel') { const R = '#c8281c', D = '#4a1216'; poly([[-.2, .30], [.05, .30], [-.55, .86], [-.80, .86]], R); poly([[-.27, .30], [-.45, .30], [-1.05, .86], [-.87, .86]], D); poly([[.62, .30], [.82, .30], [.60, .50], [-.02, .50], [.14, .40], [.52, .40]], R); poly([[-.55, .86], [-.62, .94], [-2.2, .94], [-2.2, .86]], R); poly([[-.80, .72], [-2.2, .72], [-2.2, .80], [-.86, .80]], D); }
  if (id === 'marshal') { g.fillStyle = '#e9e4d6'; }
  const top = f => { g.save(); f((z) => (.5 - z / 5.2) * W, (x) => H - .5 * (.5 + x / 2.2) * H); g.restore(); };
  if (stripe === 1) { top((ZX, XY) => { g.fillStyle = ink; for (const s of [-1, 1]) { const a = XY(s * .10), b = XY(s * .27); g.fillRect(0, Math.min(a, b), W, Math.abs(b - a)); } }); }
  if (stripe === 2) { poly([[-2.6, .34], [2.6, .34], [2.6, .40], [-2.6, .40]], ink); poly([[-2.6, .42], [2.6, .42], [2.6, .435], [-2.6, .435]], ink); }
  if (stripe === 3) { top((ZX, XY) => { g.fillStyle = ink; const a = XY(-.32), b = XY(-.56); g.fillRect(0, Math.min(a, b), W, Math.abs(b - a)); }); poly([[-.9, .30], [-.55, .30], [-1.15, .95], [-1.5, .95]], ink); }
  // the number lives in its own strip (roof heights never use side decals) so it reads correctly on both flanks
  g.clearRect(0, 0, W, 140); if (num != null) { g.save(); g.translate(128, 74); g.font = `900 italic 138px "Barlow Condensed", Anton, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; g.fillText(String(num).padStart(2, '0'), 0, 0); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; return t;
}
