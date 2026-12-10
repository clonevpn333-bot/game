// Painted faces, the way the reference sheets do it: a chunky, hand-shaded pixel portrait projected
// flat onto the front of the block head. Eye sockets, cheekbones, the shadow under the nose, lips and
// tired lower lids are all painted, so the face reads as a real person even at a few hundred lines.
// Four frames in one 2x2 sheet (eyes open/shut x mouth shut/open) let it blink and talk by shifting UVs.
import { THREE } from './core.js';

export const SPAN = 0.3, YB = -0.05;   // head units covered by the sheet (x: -0.15..0.15, y: -0.05..0.25)
const N = 96;                            // pixels per frame
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gs = (dx, dy, rx, ry) => Math.exp(-((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry)));
function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
const rgb = (hex) => { const c = new THREE.Color(); c.setHex(hex, THREE.SRGBColorSpace); const o = {}; c.getRGB(o, THREE.SRGBColorSpace); return [o.r, o.g, o.b]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function segD(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)));
  return Math.hypot(px - ax - vx * t, py - ay - vy * t);
}

// Each person's own features, painted. Keys are blockhead faces. All optional, 1 = average:
// noseW/noseL/tip: width, length, bulb of the nose · lipU/lipL: lip fullness · grin: teeth showing at rest ·
// round: rounder, more open eyes · tilt: outer corners up (+) or down (-) · hood: heavy upper lids ·
// arch/bthick/bgap: brow arch, thickness, how far apart · bags: eye bags · lines: smile lines and crow's feet ·
// freckles, dimples, chub (soft, full cheeks), mous (a thin painted moustache), sheen (shine on dark skin)
export const LOOK = {
  kai: { noseW: 1.4, noseL: 0.95, tip: 1.3, lipU: 1.25, lipL: 1.4, grin: 1, round: 0.1, tilt: 0.15, arch: 0.6, bthick: 1.35, bgap: 0.9, bags: 0.9, mous: 0.7, dimples: 0.5 },
  darren: { noseW: 1.3, noseL: 1.0, tip: 1.2, lipU: 1.1, lipL: 1.3, grin: 1, round: -0.1, tilt: 0.05, arch: 0.9, bthick: 1.0, bags: 0.5, dimples: 0.3 },
  rakai: { noseW: 1.35, tip: 1.25, lipU: 1.2, lipL: 1.35, grin: 0.75, round: 0.3, arch: 0.8, bthick: 1.0, bags: 0.5 },
  dax: { noseW: 1.3, noseL: 1.0, tip: 1.2, lipU: 1.15, lipL: 1.3, hood: 0.3, tilt: 0.05, arch: 0.5, bthick: 1.05, bags: 0.8, mous: 0.8 },
  myron: { noseW: 1.3, noseL: 1.1, tip: 1.2, lipU: 1.0, lipL: 1.35, round: 0.2, tilt: 0.05, arch: 0.45, bthick: 1.5, bgap: 0.85, bags: 0.9, lines: 0.2 },
  case: { noseW: 1.15, tip: 1.35, lipU: 0.85, lipL: 1.0, round: -0.1, hood: 0.3, arch: 0.6, bags: 1.2, chub: 1, freckles: 0.15, rosy: 1.9 },
  algo: { noseW: 1.25, tip: 1.4, lipU: 1.0, lipL: 1.15, hood: 0.25, arch: 0.6, bags: 1.5, chub: 1, lines: 0.3 },
  nickeh: { noseW: 1.05, noseL: 1.15, tip: 1.15, lipU: 0.85, lipL: 1.1, grin: 1, round: -0.25, tilt: 0.05, arch: 0.8, bthick: 1.2, bags: 0.6, lines: 0.6, dimples: 0.3 },
  nick: { noseW: 1.2, noseL: 1.05, tip: 1.3, lipU: 0.9, lipL: 1.1, grin: 1, round: -0.2, tilt: 0.05, arch: 0.9, bthick: 0.85, bags: 0.8, lines: 0.7, dimples: 0.4, chub: 0.5, rosy: 1.5 },
  ohne: { noseW: 0.95, noseL: 1.2, tip: 1.0, lipU: 0.7, lipL: 0.85, round: -0.05, hood: 0.15, tilt: -0.12, arch: 0.5, bthick: 0.85, bags: 1.1, lines: 0.3, stubK: 1.1 },
  ron: { noseW: 0.9, noseL: 1.1, tip: 0.9, lipU: 0.85, lipL: 1.05, round: -0.1, hood: 0.45, tilt: -0.05, arch: 0.45, bthick: 1.35, bags: 0.8, smirk: 0.6 },
  jason: { noseW: 1.15, noseL: 0.85, tip: 1.1, lipU: 0.85, lipL: 1.15, grin: 1, round: -0.35, mono: 1, tilt: 0.08, arch: 0.5, bthick: 0.85, bags: 0.5, dimples: 0.2, lines: 0.6, chub: 0.35 },
  lacy: { noseW: 1.05, noseL: 1.15, tip: 1.05, lipU: 0.9, lipL: 1.1, hood: 0.15, arch: 0.25, bthick: 1.65, bgap: 0.8, bags: 0.8, stubK: 0.45 },
  donut: { noseW: 0.9, noseL: 1.0, tip: 0.95, lipU: 0.95, lipL: 1.15, round: -0.05, hood: 0.2, tilt: -0.04, arch: 0.8, bthick: 1.0, bags: 0.6, chub: 0.2, smirk: 0.25, rosy: 1.3 },
  fair: { noseW: 1.2, noseL: 1.2, tip: 1.4, round: 1, tilt: 0, arch: 0.6, bthick: 0.8, bags: 0.2 },
  pollos: { noseW: 1.05, noseL: 1.05, tip: 1.15, lipU: 0.85, lipL: 1.05, hood: 0.25, tilt: -0.05, arch: 0.4, bthick: 1.45, bags: 0.8, chub: 0.4 },
  joe: { noseW: 1.0, noseL: 1.2, tip: 1.1, lipU: 0.85, lipL: 1.2, round: -0.15, hood: 0.35, tilt: -0.08, arch: 0.3, bthick: 1.2, bgap: 0.85, bags: 1.1, freckles: 0.35, stubK: 0.8, rosy: 1.2 },
  forest: { noseW: 0.95, noseL: 1.1, tip: 1.0, lipU: 0.8, lipL: 0.95, round: 0.25, tilt: -0.05, arch: 1.0, bthick: 0.8, bags: 0.6, smirk: 0.4 },
  mercer: { noseW: 1.05, noseL: 1.15, lipU: 0.8, lipL: 0.9, hood: 0.2, tilt: -0.1, arch: 0.3, bthick: 1.2, bags: 1.1, lines: 0.8 },
  hollis: { noseW: 1.05, noseL: 1.2, tip: 1.1, lipU: 0.75, lipL: 0.9, hood: 0.3, arch: 0.6, bthick: 1.2, bags: 1.5, lines: 1 },
  pratt: { noseW: 0.85, noseL: 1.1, tip: 0.85, lipU: 0.9, lipL: 1.0, round: 0.2, arch: 1.4, bthick: 0.8, bags: 0.9, lines: 0.5, freckles: 0.4 },
  vance: { noseW: 0.9, noseL: 1.15, lipU: 0.8, lipL: 0.9, hood: 0.25, arch: 0.5, bags: 1.0 },
};

// F: { face, w, EX, EY, my, mw, smile, nw, lids, esx, esy, tilt, browY, thick, thin, stub, skin, brow, iris, seed }
function cell(ctx, ox, oy, F, shut, open) {
  const P = { noseW: 1, noseL: 1, tip: 1, lipU: 1, lipL: 1, grin: 0, round: 0, tilt: 0, hood: 0, mono: 0, smirk: 0, stubK: 1, rosy: 1, arch: 1, bthick: 1, bgap: 1, bags: 1, lines: 0, freckles: 0, dimples: 0, chub: 0, mous: 0, ...(LOOK[F.face] || {}) };
  const im = ctx.createImageData(N, N), d = im.data;
  const skin = rgb(F.skin), lum = skin[0] * 0.3 + skin[1] * 0.59 + skin[2] * 0.11, dark = lum < 0.42;
  const lip = dark ? mix(skin, rgb(0x3a1a1e), 0.45) : mix(skin, rgb(0xa8524c), 0.38), brow = rgb(F.brow), iris = rgb(F.iris);
  const lash = mix(brow, [0.05, 0.03, 0.03], 0.6), white = [0.86, 0.82, 0.76], blush = mix(skin, rgb(dark ? 0x8a3a30 : 0xd0605a), 0.5);
  const freck = mix(skin, rgb(0x7a4428), 0.4), teeth = [0.88, 0.84, 0.76];
  const { EX, EY, my, mw } = F, nw = F.nw * P.noseW, hw = F.w / 2, L = 0.021 * mw * (1 + (P.grin * 0.15));
  const nTop = 0.105 + 0.016 * (P.noseL - 1), nTip = 0.079 - 0.006 * (P.noseL - 1);
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const xu = ((px + 0.5) / N - 0.5) * SPAN, yu = YB + (1 - (py + 0.5) / N) * SPAN, ax = Math.abs(xu);
    let c = skin.slice(), m = 1, red = 0, sheen = 0;
    // ---- form: lit from above and a little left, turning away at the sides, dark under the jaw
    m *= 1 + 0.06 * (yu - 0.11) / 0.11 - 0.025 * xu / hw;
    m *= 1 - 0.2 * sm(hw * 0.55, hw * 1.02, ax);
    m *= 1 - 0.14 * sm(0.03, -0.01, yu);
    if (P.chub) m *= 1 - 0.1 * P.chub * gs(xu, yu + 0.004, hw * 0.7, 0.008);              // the fold of a double chin
    for (const s of [1, -1]) {
      const ex = s * EX;
      m *= 1 - 0.16 * gs(xu - ex, yu - EY - 0.003, 0.034 * F.esx, 0.024);                  // eye sockets
      m *= 1 + 0.05 * gs(xu - ex, yu - EY - 0.032, 0.03, 0.007);                           // brow bone catching light
      m *= 1 - 0.1 * P.bags * gs(xu - ex * 0.95, yu - EY + 0.021, 0.019, 0.005);           // bags under the eyes
      if (P.chub) m *= 1 + 0.06 * P.chub * gs(xu - s * 0.058, yu - 0.07, 0.03, 0.022);      // full round cheeks
      else m *= 1 + 0.055 * gs(xu - s * 0.064, yu - 0.084, 0.024, 0.013);                  // cheekbones
      m *= 1 - (F.thin ? 0.1 : 0.06) * (1 - P.chub) * gs(xu - s * 0.068, yu - 0.056, 0.02, 0.02);   // hollow under them
      const nl = segD(xu, yu, s * nw * 0.62, 0.072, s * L * 1.2, my + 0.002);              // the fold from nose to mouth
      m *= 1 - (0.06 + 0.06 * P.lines + 0.05 * P.grin) * Math.exp(-((nl / 0.0035) ** 2)) * (yu < 0.074 ? 1 : 0);
      if (P.lines) for (let k = 0; k < 3; k++) {                                            // crow's feet
        const cx = ex + s * (0.03 * F.esx), cy = EY - 0.004 + k * 0.005;
        if (Math.abs(yu - cy - (xu - cx) * s * 0.4 * (k - 1)) < 0.0011 && s * (xu - cx) > 0 && s * (xu - cx) < 0.012) m *= 1 - 0.1 * P.lines;
      }
      m *= 1 - 0.38 * gs(xu - s * nw * 0.27, yu - 0.068, 0.0042 * P.noseW, 0.0026);        // nostrils
      m *= 1 - 0.09 * gs(xu - s * nw * 0.52, yu - 0.071, 0.005 * P.noseW, 0.006);          // the wings of the nose
      if (P.dimples) m *= 1 - 0.18 * P.dimples * gs(xu - s * L * 1.32, yu - my + 0.001, 0.0028, 0.0045);
      red += 0.5 * gs(xu - s * 0.06, yu - 0.07, 0.022, 0.016);
      sheen += gs(xu - s * 0.06, yu - 0.086, 0.012, 0.007);
      if (P.freckles && hash(px, py, F.seed + 23) < 0.18 * P.freckles * gs(xu - s * 0.048, yu - 0.084, 0.03, 0.014)) c = freck.slice();
    }
    // ---- nose: a lit bridge, a shadowed side, a bright tip, a shadow under it
    m *= 1 + 0.07 * gs(xu + 0.002, yu - (nTop + nTip) / 2 - 0.012, 0.006, 0.02 * P.noseL);
    m *= 1 - 0.13 * gs(xu - nw * 0.55, yu - 0.09, 0.006, 0.022 * P.noseL) - 0.05 * gs(xu + nw * 0.55, yu - 0.09, 0.006, 0.022 * P.noseL);
    m *= 1 + 0.08 * gs(xu + 0.002, yu - nTip, 0.009 * P.tip, 0.006 * P.tip);
    m *= 1 - 0.16 * gs(xu, yu - nTip + 0.016, nw * 0.5, 0.0045);
    red += 0.45 * gs(xu, yu - nTip, 0.012, 0.008);
    sheen += gs(xu, yu - nTip, 0.006, 0.005) + gs(xu, yu - 0.165, 0.03, 0.012) * 0.7;
    m *= 1 - 0.05 * gs(xu, yu - my - 0.016, 0.004, 0.006);                                   // philtrum
    m *= 1 - 0.12 * gs(xu, yu - my + 0.017 * P.lipL, L * 0.9, 0.005);                        // shadow under the lower lip
    m *= 1 + 0.05 * gs(xu, yu - 0.012, 0.02, 0.01);                                          // chin
    m *= 1 + (hash(px, py, F.seed) - 0.5) * 0.06;                                            // painted skin, not plastic
    c = mix(c, blush, Math.min(0.6, red * (dark ? 0.15 : 0.35) * P.rosy));
    if (F.stub != null) {   // stubble: a grain of dark hair over the jaw, chin and top lip
      const jaw = sm(0.075, 0.05, yu) * sm(hw * 1.02, hw * 0.7, ax) * (1 - 0.8 * gs(xu, yu - 0.075, nw * 0.9, 0.012));
      const k = jaw * (0.22 + 0.3 * hash(px, py, F.seed + 11)) * P.stubK;
      if (k > 0.02) c = mix(c, rgb(F.stub), Math.min(0.7, k));
    }
    if (F.buzz != null) {   // a buzz cut, painted: a grain of short hair above a soft hairline that dips at the middle and recedes at the temples
      const hl = F.top - 0.042 - 0.004 * Math.exp(-xu * xu / 0.0008) + 0.006 * sm(0.03, 0.06, ax);
      const k = sm(hl - 0.003, hl + 0.008, yu) * (0.7 + 0.3 * hash(px, py, F.seed + 29));
      if (k > 0.02) c = mix(c, rgb(F.buzz), Math.min(0.92, k));
    }
    c = [c[0] * m, c[1] * m, c[2] * m];
    if (dark) c = c.map((v) => v + sheen * 0.07);                                            // dark skin shines where light hits
    // ---- lips
    if (ax < L * 1.08) {
      const t = xu / L, yc = my + 0.002 + ((F.smile || 0) + P.grin * 0.6) * 0.006 * t * t - 0.001 + P.smirk * 0.005 * Math.max(0, -t) ** 2;
      const up = 0.0085 * P.lipU * (1 - 0.55 * t * t), lo = 0.009 * P.lipL * (1 - t * t), fade = sm(L * 1.05, L * 0.7, ax);
      const gt = P.grin * 0.0085 * (1 - t * t * 0.8);                                         // a grin parts the lips over the teeth
      if (open && yu < yc + up * 0.55 && yu > yc - lo * 0.75 && ax < L * 0.9) {
        c = yu > yc + up * 0.1 ? teeth : [0.16, 0.06, 0.06];                                 // teeth over a dark mouth
      } else if (!open && gt > 0.0012 && yu < yc + gt * 0.5 && yu > yc - gt * 0.5 && ax < L * 0.88) {
        c = Math.abs(yu - yc + gt * 0.1) < 0.0007 ? mix(teeth, [0.4, 0.3, 0.28], 0.3) : teeth;
      } else if (yu >= yc + gt * 0.5 * (open ? 0 : 1) && yu < yc + up + gt * 0.5) c = mix(c, mix(lip, [0, 0, 0], 0.18), 0.85 * fade);
      else if (yu < yc - gt * 0.5 * (open ? 0 : 1) && yu > yc - lo - gt * 0.5) c = mix(c, mix(lip, dark ? [0.62, 0.4, 0.4] : [1, 0.9, 0.85], (dark ? 0.35 : 0.1) * (yu - yc + lo) / lo), 0.8 * fade);
      if (!open && !(gt > 0.0012) && Math.abs(yu - yc) < 0.0016 && ax < L) c = mix(lip, [0.1, 0.03, 0.03], 0.7);
      if (P.mous && yu > yc + up + 0.0005 && yu < yc + up + 0.0045 && ax < L * 1.02 && hash(px, py, F.seed + 5) < 0.75 * P.mous) c = mix(brow, [0, 0, 0], 0.2);
    }
    // ---- eyes
    for (const s of [1, -1]) {
      const ex = s * EX, ey = EY, a = 0.0225 * F.esx, b = 0.0118 * F.esy * (1 + 0.25 * P.round), dx = xu - ex, t = dx / a;
      const dy = yu - ey - s * t * P.tilt * b * 0.6;
      if (Math.abs(t) < 1.15) {
        const k = Math.max(0, 1 - t * t), top0 = b * Math.pow(k, 0.65 - 0.2 * P.round) * (1 + 0.18 * s * t), bot = -b * 0.72 * Math.pow(k, 0.8 - 0.25 * P.round);
        const top = top0 - (F.lids + P.hood) * b * 1.1 * k;
        if (shut) {
          if (dy < top0 && dy > bot) c = mix(c, [c[0] * 0.92, c[1] * 0.88, c[2] * 0.86], 1);
          if (Math.abs(dy - bot * 0.45) < 0.0022 && Math.abs(t) < 1.05) c = lash;
        } else {
          if (!P.mono && Math.abs(dy - (top0 + 0.0085 - P.hood * 0.004)) < 0.0014 + P.hood * 0.001 && Math.abs(t) < 0.85) c = [c[0] * 0.84, c[1] * 0.8, c[2] * 0.8];   // lid crease
          if (dy < top && dy > bot && Math.abs(t) < 1) {
            let e = white.map((v) => v * (1 - 0.18 * sm(0.55, 1, Math.abs(t))) * (dy > top - 0.003 ? 0.72 : 1));
            const ix = dx + s * 0.0006, iy = dy + 0.0006, r = Math.hypot(ix / F.esx, iy / F.esy), ri = 0.0102;
            if (r < ri) {
              e = iris.map((v) => v * (r > ri * 0.78 ? 0.55 : 1) * (iy < -0.002 ? 1.25 : 0.95));
              if (r < 0.0042) e = [0.05, 0.035, 0.03];
            }
            if (Math.hypot(dx + 0.0035, dy - 0.0035) < 0.002) e = [0.97, 0.96, 0.92];   // catchlight
            c = e;
          }
          if (dy >= top - 0.0016 && dy < top + 0.0032 && Math.abs(t) < 1.06) c = lash;     // upper lash line
          if (dy > top && dy < top + 0.0045 && s * t > 0.8 && s * t < 1.25) c = lash;      // the little wing at the outer corner
          if (Math.abs(dy - bot) < 0.0011 && Math.abs(t) < 0.9) c = mix(c, dark ? [0.32, 0.2, 0.2] : [0.62, 0.42, 0.4], 0.45);   // wet lower lid
        }
      }
      // ---- brows: strands, thicker at the inner end, arched to taste
      const bx = s * (EX + 0.004 * (1 - P.bgap) * -1), by = EY + 0.038 + (F.browY || 0), u = (xu - bx) / 0.025;
      if (Math.abs(u) < 1) {
        const yl = by - F.tilt * s * (xu - bx) + 0.0035 * P.arch * (1 - (u + s * 0.25) ** 2), th = (F.thick ? 0.0095 : 0.0068) * P.bthick * (1 - 0.45 * Math.max(0, s * u));
        if (Math.abs(yu - yl) < th / 2 && hash(px, py, F.seed + 7) > 0.12) c = mix(brow, [0, 0, 0], hash(px, py, F.seed + 3) * 0.3);
      }
    }
    const i = (py * N + px) * 4;
    d[i] = Math.max(0, Math.min(255, c[0] * 255)); d[i + 1] = Math.max(0, Math.min(255, c[1] * 255)); d[i + 2] = Math.max(0, Math.min(255, c[2] * 255)); d[i + 3] = 255;
  }
  ctx.putImageData(im, ox, oy);
}

const CACHE = new Map();
export function paintFace(F) {
  const key = JSON.stringify(F);
  if (!CACHE.has(key)) {
    const cv = document.createElement('canvas'); cv.width = cv.height = N * 2;
    const ctx = cv.getContext('2d');
    for (let f = 0; f < 4; f++) cell(ctx, (f % 2) * N, (f >> 1) * N, F, f & 1, f & 2);
    CACHE.set(key, cv);
  }
  const tex = new THREE.CanvasTexture(CACHE.get(key));
  tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
  tex.repeat.set(0.5, 0.5);
  return tex;
}
// frame: eyes shut (bit 1), mouth open (bit 2); cells run left to right, top to bottom
export function setFaceFrame(tex, shut, open) {
  const f = (shut ? 1 : 0) + (open ? 2 : 0);
  tex.offset.set((f % 2) * 0.5, 0.5 - (f >> 1) * 0.5);
}

// the front-facing triangles of the skin pieces, with flat front-on UVs: the face is painted on these
export function faceShell(geo, S, Y0) {
  const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, Nn = g.attributes.normal;
  const pos = [], nor = [], uv = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < P.count; i += 3) {
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2);
    n.subVectors(b, a).cross(c.clone().sub(a)).normalize();
    if (n.z < -0.1 || a.z + b.z + c.z < 0) continue;   // everything of the skin that faces forward at all: no unpainted slivers
    // lit like one painted surface: normals keep their turn to the sides but lose the up/down of the layers,
    // so the steps between cranium, cheeks and jaw don't stripe the face (the paint has its own shading)
    for (let j = 0; j < 3; j++) {
      const v = [a, b, c][j]; pos.push(v.x, v.y, v.z);
      const nx = Nn.getX(i + j), nz = Math.max(0.35, Nn.getZ(i + j)), l = Math.hypot(nx, 0.08, nz); nor.push(nx / l, 0.08 / l, nz / l);
      uv.push(v.x / S / SPAN + 0.5, ((v.y - Y0) / S - YB) / SPAN);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out;
}
