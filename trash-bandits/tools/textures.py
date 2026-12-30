"""Packs scanned surfaces (ambientCG, CC0) into what the shader reads. Usage: textures.py <folder of unzipped 1K-JPG sets>
<k>c.webp  colour divided by its own mean, stored as sqrt(ratio/4): the game's palette supplies the hue, the scan supplies everything else
<k>n.webp  normal x, normal y, roughness around .5
<k>h.webp  occlusion, mask, height"""
import sys, glob, numpy as np; from PIL import Image, ImageFilter
R = sys.argv[1]; N = 1024
def load(k, m, size=N, mode='RGB'):
    f = glob.glob(f'{R}/{k}/*_{m}.jpg')
    return None if not f else np.asarray(Image.open(f[0]).convert(mode).resize((size, size), Image.LANCZOS)).astype(np.float32) / 255
def blur(a, r):
    P = int(r * 3) + 1; b = np.pad(a, P, mode='wrap'); im = Image.fromarray((np.clip(b, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)); return (np.asarray(im).astype(np.float32) / 255)[P:-P, P:-P]
def joints(nx, ny, w, off=0):
    y, x = np.mgrid[0:N, 0:N] / N; r = np.floor(y * ny); fx = (x * nx + (r % 2) * off) % 1; fy = (y * ny) % 1
    d = np.minimum(np.minimum(fx, 1 - fx) / nx, np.minimum(fy, 1 - fy) / ny); cid = (np.floor(x * nx + (r % 2) * off) % nx) * 7 + r * 13
    return np.clip(d / w, 0, 1), cid
def save(k, c, nr, hh, qc=78, qn=74, s=N):
    for n, a, q, z in (('c', c, qc, s), ('n', nr, qn, s), ('h', hh, 70, 512)): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).resize((z, z), Image.LANCZOS).save(f'src/tex/{k}{n}.webp', quality=q, method=6)
def pack(k, src, con=1, hue=1, flat=0, j=None, tone=.10, jd=.42, ns=1, mask=None, qc=78, qn=74, s=N, clip=2.6):
    c = load(src, 'Color') ** 2.2; n = load(src, 'NormalGL') * 2 - 1; ro = load(src, 'Roughness', mode='L'); h = load(src, 'Displacement', mode='L'); ao = load(src, 'AmbientOcclusion', mode='L')
    if flat: # take the slow light-to-dark drift out, so the repeat does not show
        l = c.mean(2); c = c * (l.mean() / np.maximum(blur(l / l.max(), 90) * l.max(), 1e-3))[..., None] ** flat
    m = c.reshape(-1, 3).mean(0); q = c / m; g = q.mean(2, keepdims=True); q = g + (q - g) * hue; q = np.clip(q, 0.02, clip) ** con; q /= q.mean()
    if ao is None: ao = np.clip(1 - (blur(h, 9) - h) * 2.2, .45, 1)
    n = n * [ns, ns, 1]; mk = h
    if j is not None:
        d, cid = joints(*j); e = np.clip(d, 0, 1); e = e * e * (3 - 2 * e); rng = np.random.RandomState(4).rand(256); q = q * (1 - tone + 2 * tone * rng[(cid.astype(int)) % 256])[..., None] * (jd + (1 - jd) * e)[..., None]; hh = blur(e, 1.5); gx = (np.roll(hh, 1, 1) - np.roll(hh, -1, 1)) * 2.2; gy = -(np.roll(hh, 1, 0) - np.roll(hh, -1, 0)) * 2.2; n = n + np.dstack([gx, gy, gx * 0]); ao = ao * (.5 + .5 * e); mk = 1 - e
    if mask: mk = mask(load(src, 'Color'), h)
    r = np.clip((ro - ro.mean()) + .5, 0, 1); save(k, np.sqrt(np.clip(q / 4, 0, 1)), np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, r]), np.dstack([ao, mk, h]), qc, qn, s); print(k, src)
low = lambda c, h: np.clip((np.percentile(h, 24) - h) / (h.std() * .5) + .5, 0, 1)
pack('brick', 'Bricks059', hue=.9, mask=low); pack('brickb', 'Bricks097', hue=.9, flat=.5, mask=low)
pack('slab', 'Concrete042A', con=1.15, hue=.7, flat=.7, j=(2, 2, .006), tone=.07); pack('road', 'Asphalt031', con=1.05, hue=.5, flat=.8)
pack('wood', 'Planks037A', hue=.8, flat=.6); pack('plaster', 'Plaster001', con=1.6, flat=.4); pack('stone', 'Travertine009', con=1.5, hue=.8, j=(2, 2, .006, .5), tone=.09)
pack('cloth', 'Fabric030', s=512); pack('leather', 'Leather026', s=512); pack('tile', 'Tiles107', con=1.4); pack('steel', 'Metal009', con=1.3, s=512); pack('marble', 'Marble012', con=1.35, j=(2, 2, .0022), jd=.5, tone=.03)
pack('grass', 'Grass004', hue=.85, flat=.8); pack('rust', 'Rust004', hue=.8, s=512); pack('stain', 'Concrete036', con=1.1, hue=.7)
