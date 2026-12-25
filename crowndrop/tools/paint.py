"""Hand-paint every model: unwrap, ray-trace occlusion and edges, then lay down folds, stitches, strands and brush strokes.
usage: paint.py rawdir facedir outdir size name[:size] ..."""
import sys, numpy as np, xatlas, time, os
from numba import njit, prange
from PIL import Image
L = {n: i for i, n in enumerate('flat fabric leather metal planks siding brick stone concrete shingle plaster tile carpet corrugated asphalt bark rock thatch marble crate panel snow dirt grass knit fur hair skin denim quilt icing plate'.split())}
@njit(cache=True, inline='always')
def hsh(x, y, z):
    h = (x * 374761393 + y * 668265263 + z * 2147483647 + 1013904223) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; return ((h ^ (h >> 16)) & 0xffffff) / 16777215.0
@njit(cache=True)
def vn(x, y, z):
    ix = int(np.floor(x)); iy = int(np.floor(y)); iz = int(np.floor(z)); fx = x - ix; fy = y - iy; fz = z - iz
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz); r = 0.0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r += hsh(ix + a, iy + b, iz + c) * (fx if a else 1 - fx) * (fy if b else 1 - fy) * (fz if c else 1 - fz)
    return r
@njit(cache=True)
def fbm(x, y, z): return (vn(x, y, z) + .5 * vn(x * 2.03 + 7, y * 2.03, z * 2.03) + .25 * vn(x * 4.1, y * 4.1 + 3, z * 4.1)) / 1.75
@njit(cache=True)
def ridge(x, y, z): v = 1 - abs(vn(x, y, z) * 2 - 1); return v * v
@njit(cache=True)
def v3(a, b, c):
    r = np.empty(3); r[0] = a; r[1] = b; r[2] = c; return r
# ---- bvh
@njit(cache=True)
def build(P, T):
    n = len(T); C = np.zeros((n, 3)); lo = np.zeros((n, 3)); hi = np.zeros((n, 3))
    for i in range(n):
        for k in range(3):
            a, b, c = P[T[i, 0], k], P[T[i, 1], k], P[T[i, 2], k]; lo[i, k] = min(a, b, c); hi[i, k] = max(a, b, c); C[i, k] = (a + b + c) / 3
    order = np.arange(n); B = np.zeros((2 * n + 2, 6), np.float64); N = np.zeros((2 * n + 2, 3), np.int64); cnt = 1; st = [(0, 0, n)]
    while len(st):
        nd, s, e = st.pop(); l = np.full(3, 1e9); h = np.full(3, -1e9)
        for q in range(s, e):
            i = order[q]
            for k in range(3): l[k] = min(l[k], lo[i, k]); h[k] = max(h[k], hi[i, k])
        B[nd, :3] = l; B[nd, 3:] = h
        if e - s <= 4: N[nd, 0] = -1; N[nd, 1] = s; N[nd, 2] = e; continue
        ax = 0; d = h - l
        if d[1] > d[ax]: ax = 1
        if d[2] > d[ax]: ax = 2
        sub = order[s:e].copy(); sub = sub[np.argsort(C[sub, ax])]; order[s:e] = sub; m = (s + e) // 2; N[nd, 0] = cnt; cnt += 2; st.append((N[nd, 0], s, m)); st.append((N[nd, 0] + 1, m, e))
    return B, N, order
@njit(cache=True)
def hit(P, T, B, N, O, ox, oy, oz, dx, dy, dz, tmax):
    ix = 1 / (dx if abs(dx) > 1e-9 else 1e-9); iy = 1 / (dy if abs(dy) > 1e-9 else 1e-9); iz = 1 / (dz if abs(dz) > 1e-9 else 1e-9); st = np.zeros(48, np.int64); sp = 1; best = tmax
    while sp > 0:
        sp -= 1; nd = st[sp]; a = (B[nd, 0] - ox) * ix; b = (B[nd, 3] - ox) * ix; t0 = min(a, b); t1 = max(a, b); a = (B[nd, 1] - oy) * iy; b = (B[nd, 4] - oy) * iy; t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b)); a = (B[nd, 2] - oz) * iz; b = (B[nd, 5] - oz) * iz; t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b))
        if t1 < max(t0, 0) or t0 > best: continue
        if N[nd, 0] >= 0: st[sp] = N[nd, 0]; st[sp + 1] = N[nd, 0] + 1; sp += 2; continue
        for q in range(N[nd, 1], N[nd, 2]):
            t = O[q]; p0 = T[t, 0]; p1 = T[t, 1]; p2 = T[t, 2]; e1x = P[p1, 0] - P[p0, 0]; e1y = P[p1, 1] - P[p0, 1]; e1z = P[p1, 2] - P[p0, 2]; e2x = P[p2, 0] - P[p0, 0]; e2y = P[p2, 1] - P[p0, 1]; e2z = P[p2, 2] - P[p0, 2]
            px = dy * e2z - dz * e2y; py = dz * e2x - dx * e2z; pz = dx * e2y - dy * e2x; de = e1x * px + e1y * py + e1z * pz
            if abs(de) < 1e-14: continue
            iv = 1 / de; tx = ox - P[p0, 0]; ty = oy - P[p0, 1]; tz = oz - P[p0, 2]; u = (tx * px + ty * py + tz * pz) * iv
            if u < 0 or u > 1: continue
            qx = ty * e1z - tz * e1y; qy = tz * e1x - tx * e1z; qz = tx * e1y - ty * e1x; v = (dx * qx + dy * qy + dz * qz) * iv
            if v < 0 or u + v > 1: continue
            w = (e2x * qx + e2y * qy + e2z * qz) * iv
            if w > 1e-5 and w < best: best = w
    return best
@njit(cache=True)
def raster(UV, T, S):
    tri = np.full((S, S), -1, np.int32); ba = np.zeros((S, S, 2), np.float32)
    for pas in (0, 1):
        for t in range(len(T)):
            a = UV[T[t, 0]] * S; b = UV[T[t, 1]] * S; c = UV[T[t, 2]] * S; de = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
            if abs(de) < 1e-9: continue
            pad = 0 if pas == 0 else 1.5
            x0 = max(0, int(min(a[0], b[0], c[0]) - pad)); x1 = min(S - 1, int(max(a[0], b[0], c[0]) + pad)); y0 = max(0, int(min(a[1], b[1], c[1]) - pad)); y1 = min(S - 1, int(max(a[1], b[1], c[1]) + pad))
            for y in range(y0, y1 + 1):
                for x in range(x0, x1 + 1):
                    if tri[y, x] >= 0: continue
                    px = x + .5; py = y + .5; u = ((px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1])) / de; v = ((b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1])) / de
                    if pas == 0:
                        if u < -1e-6 or v < -1e-6 or u + v > 1 + 1e-6: continue
                    else:
                        u2 = max(0., min(1., u)); v2 = max(0., min(1. - u2, v)); qx = a[0] + (b[0] - a[0]) * u2 + (c[0] - a[0]) * v2; qy = a[1] + (b[1] - a[1]) * u2 + (c[1] - a[1]) * v2
                        if (qx - px) ** 2 + (qy - py) ** 2 > 2.6: continue
                        u = u2; v = v2
                    tri[y, x] = t; ba[y, x, 0] = u; ba[y, x, 1] = v
    return tri, ba
@njit(parallel=True, cache=True)
def occl(tri, ba, P, Nr, T, B, N, O, rad, erad, nr, skinny):
    S = tri.shape[0]; out = np.ones((S, S, 3), np.float32)
    for y in prange(S):
        for x in range(S):
            t = tri[y, x]
            if t < 0: continue
            u = ba[y, x, 0]; v = ba[y, x, 1]; w = 1 - u - v; a = T[t, 0]; b = T[t, 1]; c = T[t, 2]; p = P[a] * w + P[b] * u + P[c] * v; n = Nr[a] * w + Nr[b] * u + Nr[c] * v; n = n / (np.sqrt((n * n).sum()) + 1e-9)
            if abs(n[1]) < .9: q = v3(n[2], 0., -n[0])
            else: q = v3(0., -n[2], n[1])
            q = q / np.sqrt((q * q).sum()); r = v3(n[1] * q[2] - n[2] * q[1], n[2] * q[0] - n[0] * q[2], n[0] * q[1] - n[1] * q[0]); ao = 0.; cr = 0.; ed = 0.; ro = hsh(x, y, 5)
            for i in range(nr):
                h = (i + .5) / nr; ph = (i * .61803 + ro) * 6.28318; s = np.sqrt(h); z = np.sqrt(1 - h); d = q * (np.cos(ph) * s) + r * (np.sin(ph) * s) + n * z; o = p + n * 1.5e-3 * (rad / .3)
                k = hit(P, T, B, N, O, o[0], o[1], o[2], d[0], d[1], d[2], rad) / rad; ao += k ** .5; cr += min(1., k * rad / (erad * 1.3))
                if i % 2 == 0: o2 = p - n * erad * .12; d2 = d - n * (2 * z); k2 = hit(P, T, B, N, O, o2[0], o2[1], o2[2], d2[0], d2[1], d2[2], erad); ed += k2 / erad
            out[y, x, 0] = ao / nr; out[y, x, 1] = cr / nr; out[y, x, 2] = ed / ((nr + 1) // 2)
    return out
@njit(cache=True)
def height(l, p0, p1, p2, a0, a1, a2, u, v, sc):
    t = p0 * a0 + p1 * a1 + p2 * a2; q0 = p0 - a0 * t; q1 = p1 - a1 * t; q2 = p2 - a2 * t
    if l == 1 or l == 28 or l == 2: # cloth: big drapes + compression folds round the limb
        w = fbm(p0 * 7 * sc, p1 * 7 * sc, p2 * 7 * sc) * 1.6; k = .55 if l == 2 else 1.
        h = ridge(q0 * 9 * sc + w, t * 21 * sc + w * 1.3 + 3, q2 * 9 * sc + q1 * 9 * sc) * .55 + ridge(q0 * 14 * sc + 9 + q1 * 14 * sc, t * 11 * sc + w * 2, q2 * 14 * sc) * .45 + .16 * vn(p0 * 60 * sc, p1 * 60 * sc, p2 * 60 * sc)
        return h * k * .0052 / sc
    if l == 24: # knit: chevron ribs
        th = np.arctan2(q2, q0 + q1); r = np.sqrt(q0 * q0 + q1 * q1 + q2 * q2) + 1e-6; g = th * r; c = g * 62 * sc; f = c - np.floor(c); f = abs(f * 2 - 1); s = np.sin((t * 95 * sc + f * 1.1) * 6.283); return ((1 - f * f) * .6 + s * .32 * (1 - f)) * .0030 / sc + ridge(q0 * 9 * sc, t * 14 * sc, q2 * 9 * sc) * .002 / sc
    if l == 25: # fur tufts
        w = fbm(p0 * 30 * sc, p1 * 30 * sc, p2 * 30 * sc); return (ridge(p0 * 55 * sc + w * 2, p1 * 22 * sc + w, p2 * 55 * sc) * .6 + ridge(p0 * 105 * sc, p1 * 40 * sc + w * 2, p2 * 105 * sc) * .4) * .0085 / sc
    if l == 26: # hair strands run along v
        w = vn(u * 5, v * 1.2, 1.) * .5; return (ridge(u * 9 + w, v * .8, 3.) * .5 + ridge(u * 21 + w * 2, v * 1.5, 7.) * .35 + ridge(u * 46 + w * 3, v * 2.5, 9.) * .15) * .0065 / sc
    if l == 3 or l == 31 or l == 20: return (vn(p0 * 14 * sc, p1 * 14 * sc, p2 * 14 * sc) * .3 + (1. if vn(p0 * 40 * sc + 3, p1 * 90 * sc, p2 * 40 * sc) > .8 else 0.) * .1) * .0016 / sc
    if l == 27: return vn(p0 * 40 * sc, p1 * 40 * sc, p2 * 40 * sc) * .0004 / sc
    if l == 4 or l == 5 or l == 19: w = fbm(p0 * 5 * sc, p1 * 5 * sc, p2 * 5 * sc); return ridge((p0 + p2) * 40 * sc + w * 5, p1 * 6 * sc, w * 4) * .002 / sc
    if l == 21 or l == 30: return fbm(p0 * 18 * sc, p1 * 18 * sc, p2 * 18 * sc) * .006 / sc
    return fbm(p0 * 11 * sc, p1 * 11 * sc, p2 * 11 * sc) * .003 / sc
@njit(cache=True, inline='always')
def ss(a, b, x): x = max(0., min(1., (x - a) / (b - a))); return x * x * (3 - 2 * x)
@njit(parallel=True, cache=True)
def paint(tri, ba, oc, P, Nr, C, M, U, A, T, faces, sc, ylo, yhi, ssr):
    S = tri.shape[0]; out = np.zeros((S, S, 4), np.float32); so = oc.shape[0]
    for y in prange(S):
        for x in range(S):
            t = tri[y, x]
            if t < 0: continue
            u = ba[y, x, 0]; v = ba[y, x, 1]; w = 1 - u - v; a = T[t, 0]; b = T[t, 1]; c = T[t, 2]; p = P[a] * w + P[b] * u + P[c] * v; n = Nr[a] * w + Nr[b] * u + Nr[c] * v; n = n / (np.sqrt((n * n).sum()) + 1e-9); col = C[a] * w + C[b] * u + C[c] * v; uv = U[a] * w + U[b] * u + U[c] * v; ax = A[a]; l = int(M[a, 0]) % 64; em = M[a, 3]; al = 1.
            if em > .02: g = .86 + .14 * vn(p[0] * 30 * sc, p[1] * 30 * sc, p[2] * 30 * sc); out[y, x, :3] = (col * g).astype(np.float32); out[y, x, 3] = 1; continue
            face = l >= 32; 
            if face:
                f = faces[l - 32]; F = f.shape[0]; fx = uv[0] * F - .5; fy = (1 - uv[1]) * F - .5; ix = int(max(0, min(F - 2, np.floor(fx)))); iy = int(max(0, min(F - 2, np.floor(fy)))); tx = max(0., min(1., fx - ix)); ty = max(0., min(1., fy - iy)); s4 = (f[iy, ix] * (1 - tx) + f[iy, ix + 1] * tx) * (1 - ty) + (f[iy + 1, ix] * (1 - tx) + f[iy + 1, ix + 1] * tx) * ty
                if s4[3] < .5: out[y, x, 0] = s4[0]; out[y, x, 1] = s4[1]; out[y, x, 2] = s4[2]; out[y, x, 3] = 0; continue
                col = v3(s4[0], s4[1], s4[2]) * 1.; l = 27
            # occlusion lookup (bilinear at texel centres of the smaller map; same layout so nearest is fine after its blur)
            oy = min(so - 1, y * so // S); oxx = min(so - 1, x * so // S); ao = oc[oy, oxx, 0]; cv = oc[oy, oxx, 1]; ed = oc[oy, oxx, 2]
            # painted relief: compare height a little up the light
            Lx = .35; Ly = .8; Lz = .48; dn = Lx * n[0] + Ly * n[1] + Lz * n[2]; d0 = Lx - n[0] * dn; d1 = Ly - n[1] * dn; d2 = Lz - n[2] * dn; dl = np.sqrt(d0 * d0 + d1 * d1 + d2 * d2) + 1e-6; e = .0035 / sc; h0 = height(l, p[0], p[1], p[2], ax[0], ax[1], ax[2], uv[0], uv[1], sc)
            if l == 26: slope = (h0 * sc / .0065 - .5) * 1.0; cav = 0.
            else: h1 = height(l, p[0] + d0 / dl * e, p[1] + d1 / dl * e, p[2] + d2 / dl * e, ax[0], ax[1], ax[2], uv[0], uv[1], sc); slope = (h0 - h1) / e; cav = 0.
            k = 1. 
            if l == 27: k = .5
            sl = max(-1., min(1., slope * 1.05 * k))
            stroke = fbm(p[0] * 26 * sc + n[0] * 2, p[1] * 9 * sc, p[2] * 26 * sc + n[2] * 2) - .5; patch = fbm(p[0] * 4.2 * sc + 5, p[1] * 4.2 * sc, p[2] * 4.2 * sc) - .5
            g = (p[1] - ylo) / (yhi - ylo + 1e-6)
            lit = .20 * n[1] + .07 * n[2] + sl * .50 + stroke * .24 + patch * .20 + (g - .5) * .16 - .02
            dark = (1 - ao) * 1.15 + (1 - cv) * .55; 
            if l == 27: dark = (1 - ao) * 1.0 + (1 - cv) * .2; lit *= .72
            val = lit - dark * .85
            # brushy steps: pull the value towards soft bands with ragged borders
            qn = 5.; vv = (val + stroke * .1) * qn; fl = np.floor(vv); fr = ss(.32, .68, vv - fl); val = val * .45 + (fl + fr) / qn * .55
            sh = max(0., min(1., -val * 1.05)); hi = max(0., min(1., val * 1.15)); lum = .3 * col[0] + .59 * col[1] + .11 * col[2]; mx = max(col[0], col[1], col[2]) + 1e-4
            # shadows: deeper, more saturated, drifting to cool violet (skin drifts to warm red); lights: lifted, warm
            if l == 27: t0 = v3(.70, .36, .33); hw = v3(1., .93, .80)
            elif l == 25 or l == 21 or lum > .72: t0 = v3(.52, .60, .86); hw = v3(1., .99, .95)
            else: t0 = v3(.42, .33, .52); hw = v3(1., .95, .80)
            dk = col * t0 * (.75 + .5 * col / mx * .5); r = col * (1 - sh) + dk * sh; hl = 1 - (1 - r) * (1 - .50 * hw); hl = np.minimum(1., hl * .6 + r * 1.32 * .4); r = r * (1 - hi) + hl * hi
            # worn, light-catching edges
            es = 0.
            if l == 27 or l == 26: es = 0.
            else:
                j = (1 - ed - .16) * 2.6 + (vn(p[0] * 50 * sc, p[1] * 50 * sc, p[2] * 50 * sc) - .5) * .55; es = ss(.12, .62, j) * (.62 if (l == 3 or l == 31 or l == 2) else .4)
            if cv < .8: es *= max(0., (cv - .5) / .3)
            r = r * (1 - es) + (1 - (1 - r) * (1 - .62 * hw)) * es
            if l == 3: # painted reflection bands
                rf = np.sin((n[1] * 2.3 + n[0] * 1.1 + patch * 1.5) * 3.1); r = r * (1 + .20 * ss(-.1, .9, rf) - .13 * ss(.1, .9, -rf))
            if l == 28: r = r * (1 + .1 * (vn(p[0] * 210 * sc, p[1] * 60 * sc, p[2] * 210 * sc) - .5)); 
            # contact line
            ln = ss(.52, .22, cv) if False else (1 - ss(.22, .60, cv)); r = r * (1 - ln * (.30 if l != 27 else .16))
            for i in range(3): out[y, x, i] = max(0., min(1., r[i]))
            out[y, x, 3] = 1
    return out
@njit(cache=True)
def dilate(im, mask, it):
    S = im.shape[0]
    for _ in range(it):
        m2 = mask.copy()
        for y in range(S):
            for x in range(S):
                if mask[y, x]: continue
                s = np.zeros(4, np.float32); k = 0
                for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
                    yy = y + dy; xx = x + dx
                    if 0 <= yy < S and 0 <= xx < S and mask[yy, xx]: s += im[yy, xx]; k += 1
                if k: im[y, x] = s / k; m2[y, x] = True
        mask[:] = m2
@njit(parallel=True, cache=True)
def smooth(o, tri):
    S = o.shape[0]; r = o.copy()
    for y in prange(S):
        for x in range(S):
            if tri[y, x] < 0: continue
            s = np.zeros(3); k = 0.
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy = y + dy; xx = x + dx
                    if 0 <= yy < S and 0 <= xx < S and tri[yy, xx] >= 0: w = 1. / (1 + abs(dx) + abs(dy)); s += o[yy, xx] * w; k += w
            r[y, x] = (s / k).astype(np.float32)
    return r
def load(f):
    b = open(f, 'rb').read(); n, m, sk = np.frombuffer(b, np.uint32, 3); F = np.frombuffer(b, np.float32, n * 26, 12).reshape(n, 26); I = np.frombuffer(b, np.uint32, m, 12 + n * 104).reshape(-1, 3); return F, I.astype(np.int64), sk
def main():
    raw, fdir, out, size, *names = sys.argv[1:]; size = int(size); os.makedirs(out, exist_ok=True)
    fs = sorted([f for f in os.listdir(fdir) if f.startswith('f')], key=lambda s: int(s[1:-4])) if os.path.isdir(fdir) else []; faces = np.stack([np.asarray(Image.open(f'{fdir}/{f}').convert('RGBA'), np.float32) / 255 for f in fs]) if fs else np.ones((1, 4, 4, 4), np.float32)
    for nm in names:
        S = size
        if ':' in nm: nm, s = nm.split(':'); S = int(s)
        t0 = time.time(); F, I, sk = load(f'{raw}/{nm}.raw'); P = F[:, :3].astype(np.float64); ext = P.max(0) - P.min(0); sc = 1. if sk else 1.6 / max(ext.max(), .15)
        # heads get more texels
        Mt = F[:, 9] % 64; big = np.zeros(len(I), bool)
        if sk: big = (Mt[I[:, 0]] >= 32) | ((F[I[:, 0], 18] == 4) & (Mt[I[:, 0]] == 27))
        at = xatlas.Atlas(); co = xatlas.ChartOptions(); co.max_iterations = 2; co.normal_deviation_weight = 1.2; co.max_cost = 4; po = xatlas.PackOptions(); po.resolution = S; po.padding = 2 if S >= 1024 else 1; po.bilinear = True; po.bruteForce = False
        parts = []; 
        for sel, s in ((~big, 1.), (big, 1.75)):
            if sel.any(): J = I[sel]; used, inv = np.unique(J, return_inverse=True); at.add_mesh((P[used] * s * 10).astype(np.float32), inv.reshape(-1, 3).astype(np.uint32), F[used, 3:6].copy()); parts.append(used)
        at.generate(co, po); mxs = max(at.width, at.height); V = []; Ix = []; UV = []; off = 0
        for i, used in enumerate(parts): vm, ix, uv = at[i]; V.append(used[vm]); Ix.append(ix.astype(np.int64) + off); UV.append(uv * np.array([at.width, at.height]) / mxs); off += len(vm)
        V = np.concatenate(V); T = np.concatenate(Ix); UV = np.concatenate(UV).astype(np.float64); G = F[V]
        P2 = G[:, :3].astype(np.float64); N2 = G[:, 3:6].astype(np.float64); B, N, O = build(P2, T); D = S // 2; tr, ba = raster(UV, T, D); R = .32 / sc; oc = occl(tr, ba, P2, N2, T, B, N, O, R, .013 / sc, 40, 0); oc = smooth(smooth(oc, tr), tr); o4 = np.dstack([oc, np.ones((D, D), np.float32)]); dilate(o4, tr >= 0, 3)
        H = S * 2; tr, ba = raster(UV, T, H); oc2 = np.stack([np.asarray(Image.fromarray(o4[:, :, i]).resize((H, H), Image.BILINEAR)) for i in range(3)], 2)
        im = paint(tr, ba, oc2, P2, N2, G[:, 6:9].astype(np.float64), G[:, 9:13].astype(np.float64), G[:, 13:15].astype(np.float64), G[:, 15:18].astype(np.float64), T, faces, sc, P2[:, 1].min(), P2[:, 1].max(), 2); m = tr >= 0; cov = m.mean(); dilate(im, m, 10)
        im = im.reshape(S, 2, S, 2, 4).mean((1, 3)); a = (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8); a[..., 3] = np.where(a[..., 3] > 127, 255, 0) if sk else 255
        Image.fromarray(a).save(f'{out}/{nm}.png', compress_level=1); hd = np.array([len(V), T.size, sk, S], np.uint32); G2 = np.concatenate([G[:, :6], UV.astype(np.float32), G[:, 9:13], G[:, 18:26]], 1).astype(np.float32); open(f'{out}/{nm}.msh', 'wb').write(hd.tobytes() + G2.tobytes() + T.astype(np.uint32).tobytes()); print(f'{nm} v{len(V)} t{len(T)} charts-fill {cov:.2f} {time.time() - t0:.1f}s', flush=True)
main()
