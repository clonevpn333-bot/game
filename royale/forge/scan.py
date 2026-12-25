# python3 -I forge/scan.py <downloads> assets/paint     packs real scanned materials (all CC0: polyhaven.com, ambientcg.com) into small sheets.
# colour.webp holds the colours; nx, ny (normal), hgt, rgh, occ are one channel each, because colour compression would smear them.
import sys, json, os
import numpy as np
from PIL import Image
src, out, S = sys.argv[1], sys.argv[2], 512
# id: [folder, target mean brightness (linear, None keeps the scan's own), turn 90 degrees]
L = [('rough_linen', None, 0), ('acg/Leather037', None, 0), ('oak_veneer_01', None, 0), ('acg/Metal038', None, 0), ('castle_wall_slates', None, 0), ('white_plaster_02', None, 0), ('leaves_forest_ground', .085, 0), ('pine_bark', .075, 0), ('rock_face_03', .20, 0), ('snow_02', .74, 0),
     ('leafy_grass', .105, 0), ('gravel_ground_01', .19, 0), ('acg/Ice002', .34, 0), ('red_brick', None, 0), ('cobblestone_floor_08', .17, 0), ('roof_slates_02', None, 0), ('wood_planks', None, 1), ('cliff_side', .19, 0), ('white_planks_clean', None, 1), ('forrest_ground_01', .10, 0),
     ('concrete_floor_02', .24, 0), ('corrugated_iron_02', None, 0), ('bark_willow', .085, 0), ('coast_sand_01', .36, 0), ('clay_roof_tiles_02', None, 0), ('acg/PaintedMetal004', None, 0), ('marble_01', None, 0), ('velour_velvet', None, 0), ('herringbone_parquet', None, 0), ('grey_roof_tiles_02', None, 0), ('stone_wall', .22, 0), ('red_brick_03', None, 0)]
N, W = len(L), 4; H = (N + W - 1) // W; lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); gam = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, 9) ** (1 / 2.4) - .055)
def load(d, k, mode):
    A = {'diff': '_Color', 'nor_gl': '_NormalGL', 'rough': '_Roughness', 'ao': '_AmbientOcclusion', 'disp': '_Displacement'}
    if d.startswith('acg/'):
        b = os.path.join(src, d); f = [x for x in os.listdir(b) if A[k] + '.jpg' in x]
        if not f: return None
        p = os.path.join(b, f[0])
    else: p = os.path.join(src, 'raw', d, k + '.jpg')
    if not os.path.exists(p): return None
    im = Image.open(p); a = np.asarray(im.convert('RGB') if mode == 'RGB' else im).astype(float)
    if mode == 'L' and a.ndim == 3: a = a[..., 0]
    return a / (65535 if a.max() > 255 else 255)
def shrink(a, linear=False):
    if linear: a = lin(a)
    k = a.shape[0] // S; a = a[:S * k, :S * k]; a = a.reshape(S, k, S, k, *a.shape[2:]).mean((1, 3)); return a
sheets = {k: np.zeros((H * S, W * S) + ((3,) if k == 'colour' else ())) for k in ('colour', 'nx', 'ny', 'hgt', 'rgh', 'occ')}; info = []
for i, (d, t, rot) in enumerate(L):
    c = shrink(load(d, 'diff', 'RGB'), True); n = load(d, 'nor_gl', 'RGB') * 2 - 1; n = shrink(n); r, o, h = (load(d, k, 'L') for k in ('rough', 'ao', 'disp')); r = shrink(r) if r is not None else np.full((S, S), .8); h = shrink(h) if h is not None else np.full((S, S), .5)
    if rot: c, n, r, h = (np.rot90(x) for x in (c, n, r, h)); n = np.stack([-n[..., 1], n[..., 0], n[..., 2]], -1)
    if o is not None: o = shrink(o); o = np.rot90(o) if rot else o
    h = h - h.min(); lo, hi = np.percentile(h, 1), np.percentile(h, 99); h = np.clip((h - lo) / max(1e-4, hi - lo), 0, 1)
    if o is None: o = np.clip(.72 + .45 * h, 0, 1)
    # flatten slow brightness drift so tiling does not show as blotches
    lum = c @ np.array([.2126, .7152, .0722]); f = np.fft.fft2(lum); fy, fx = np.meshgrid(np.fft.fftfreq(S) * S, np.fft.fftfreq(S) * S, indexing='ij'); slow = np.real(np.fft.ifft2(f * np.exp(-(fx ** 2 + fy ** 2) / 5.))); c = c * (lum.mean() / np.maximum(slow, .02))[..., None] ** .75; c = np.clip(c, 0, 1)
    m = (c @ np.array([.2126, .7152, .0722])).mean()
    if t: c = np.clip(c * t / m, 0, 1)
    x, y = i % W * S, i // W * S; q = (slice(y, y + S), slice(x, x + S)); sheets['colour'][q] = gam(c); l = np.maximum(1e-3, np.linalg.norm(n, axis=-1)); sheets['nx'][q] = n[..., 0] / l * .5 + .5; sheets['ny'][q] = n[..., 1] / l * .5 + .5; sheets['hgt'][q] = h; sheets['rgh'][q] = r; sheets['occ'][q] = o
    info.append([round(float(v), 4) for v in c.mean((0, 1))] + [round(float(r.mean()), 3)]); print(i, d, info[-1])
for k, a in sheets.items():
    b = (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8); Image.fromarray(b).save(f'{out}/{k}.webp', quality={'colour': 86, 'nx': 78, 'ny': 78, 'hgt': 64, 'rgh': 60, 'occ': 55}[k], method=6); print(k, os.path.getsize(f'{out}/{k}.webp') >> 10, 'kB')
json.dump({'w': W, 'n': N, 'avg': info}, open(f'{out}/scan.json', 'w'))
