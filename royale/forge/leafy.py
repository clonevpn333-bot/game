# python3 -I forge/leafy.py <downloads> assets/paint     arranges scanned leaves (CC0, ambientcg.com) into sprays for the trees: 4 x 4 pictures, stems at the bottom middle
import sys, math, random
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
src, out, S = sys.argv[1], sys.argv[2], 512; Image.MAX_IMAGE_PIXELS = None
def leaves(name, turn):
    b = f'{src}/acg/{name}/{name}_2K-JPG_'; c = Image.open(b + 'Color.jpg').convert('RGB'); a = Image.open(b + 'Opacity.jpg').convert('L'); W, H = c.size; k = 8; m = np.asarray(a.resize((W // k, H // k), Image.BOX)) > 60; seen = np.zeros(m.shape, bool); R = []
    for y, x in zip(*np.nonzero(m)):
        if seen[y, x]: continue
        q = [(y, x)]; seen[y, x] = 1; ys, xs = [], []
        while q:
            v, u = q.pop(); ys.append(v); xs.append(u)
            for dv in (-1, 0, 1):
                for du in (-1, 0, 1):
                    p, o = v + dv, u + du
                    if 0 <= p < m.shape[0] and 0 <= o < m.shape[1] and m[p, o] and not seen[p, o]: seen[p, o] = 1; q.append((p, o))
        if len(ys) > 260: R.append((min(xs) * k, min(ys) * k, (max(xs) + 1) * k, (max(ys) + 1) * k, len(ys)))
    out_ = []
    for x0, y0, x1, y1, _ in R:
        i = c.crop((x0, y0, x1, y1)).convert('RGBA'); i.putalpha(a.crop((x0, y0, x1, y1)).point(lambda v: 0 if v < 40 else v)); out_.append(i.rotate(turn, expand=True))
    return out_
def shade(i, f, t=(1, 1, 1)):
    a = np.asarray(i).astype(float); a[..., :3] = np.clip(a[..., :3] * f * np.array(t), 0, 255); return Image.fromarray(a.astype(np.uint8), 'RGBA')
def spray(L, n, size, seed, tint=(1, 1, 1), sat=1, twig=(74, 52, 38)):
    R = random.Random(seed); Z = S * 2; im = Image.new('RGBA', (Z, Z)); d = ImageDraw.Draw(im); pts = []; top = Z * .16
    def limb(x, y, a, l, w):
        for i in range(12):
            x2 = x + math.sin(a) * l / 12; y2 = y - math.cos(a) * l / 12; d.line((x, y, x2, y2), fill=twig + (255,), width=max(2, int(w * (1 - i / 14)))); x, y = x2, y2; a += R.uniform(-.10, .10); pts.append((x, y, a, i / 12))
    limb(Z / 2, Z * .995, 0, Z * .74, 13); mid = list(pts)
    for i, (x, y, a, t) in enumerate(mid[2:]):
        for s in ((1, -1) if i % 2 == 0 else ()): limb(x, y, a + s * R.uniform(.65, 1.05), Z * R.uniform(.24, .36) * (1 - t * .45), 7)
    for lay in range(3):
        for _ in range(n):
            x, y, a, t = R.choice(pts); s = R.choice((-1, 1)); a2 = a + s * R.uniform(.15, 1.35); i = R.choice(L); z = Z * size * R.uniform(.72, 1.2) / max(i.size); w = max(6, int(i.size[0] * z * R.uniform(.62, 1))), max(6, int(i.size[1] * z)); f = (.50, .74, 1.0)[lay] * R.uniform(.88, 1.08); j = shade(i.resize(w, Image.LANCZOS), f, tint); g = Image.new('RGBA', (w[1] * 2 + w[0], w[1] * 2 + w[0])); g.paste(j, (g.size[0] // 2 - w[0] // 2, g.size[1] // 2 - w[1])); g = g.rotate(-math.degrees(a2), Image.BICUBIC); im.alpha_composite(g, (0, 0)) if 0 else None; X, Y = int(x - g.size[0] / 2), int(y - g.size[1] / 2); box = (max(0, -X), max(0, -Y)); g = g.crop((box[0], box[1], min(g.size[0], Z - X), min(g.size[1], Z - Y)))
            if g.size[0] > 0 and g.size[1] > 0: im.alpha_composite(g, (max(0, X), max(0, Y)))
    return im
def tuft(L, n, seed, tint=(1, 1, 1), hmin=.45, spread=.5):
    R = random.Random(seed); Z = S * 2; im = Image.new('RGBA', (Z, Z))
    for k in range(n):
        i = R.choice(L); h = int(Z * R.uniform(hmin, .96)); w = max(5, int(i.size[0] * h / i.size[1] * R.uniform(.8, 1.3))); j = shade(i.resize((w, h), Image.LANCZOS), .55 + .45 * k / n, tint); a = R.uniform(-1, 1) * spread; g = Image.new('RGBA', (h * 2, h * 2)); g.paste(j, (h - w // 2, 0)); g = g.rotate(-math.degrees(a), Image.BICUBIC); x = int(Z / 2 + R.uniform(-.22, .22) * Z - h); y = Z - h; box = (max(0, -x), 0, min(g.size[0], Z - x), h); g = g.crop(box); im.alpha_composite(g, (max(0, x), y))
    return im
def bough(L, seed, n=9, tint=(1, 1, 1)):
    R = random.Random(seed); Z = S * 2; im = Image.new('RGBA', (Z, Z)); d = ImageDraw.Draw(im); d.line((Z / 2, Z, Z / 2, Z * .40), fill=(66, 46, 34, 255), width=14)
    for k in range(n * 2 + 1):
        t = (k // 2) / n; s = 1 if k % 2 else -1; top = k == n * 2; i = R.choice(L); l = Z * (.40 if top else .50 * (1 - t * .55)) * R.uniform(.92, 1.04); w = int(i.size[0] * l / i.size[1] * 1.12); j = shade(i.resize((w, int(l)), Image.LANCZOS), R.uniform(.68, 1.0), tint); a = 0 if top else s * R.uniform(.80, 1.02) * (1 - t * .35); g = Image.new('RGBA', (int(l) * 2, int(l) * 2)); g.paste(j, (int(l) - w // 2, 0)); g = g.rotate(-math.degrees(a), Image.BICUBIC); x = int(Z / 2 - l); y = int(Z * (.95 - t * .58) - l) if not top else int(Z * .42 - l); X, Y = max(0, -x), max(0, -y); g = g.crop((X, Y, min(g.size[0], Z - x), min(g.size[1], Z - y))); im.alpha_composite(g, (max(0, x), max(0, y)))
    return im
m28, m27, oak, bi, bee, okg, mpg = leaves('LeafSet028', 90), leaves('LeafSet027', 0), leaves('LeafSet030', -90), leaves('LeafSet007', 90), leaves('LeafSet024', 0), leaves('LeafSet016', 0), leaves('LeafSet010', 0); fir = leaves('LeafSet019', -90); gr, dry = leaves('Foliage001', 0), leaves('Foliage002', 0)
mean = lambda i: np.average(np.asarray(i)[..., :3].reshape(-1, 3), axis=0, weights=np.asarray(i)[..., 3].reshape(-1) + 1e-3)
warm = sorted(m28 + m27, key=lambda i: mean(i)[1] - mean(i)[0] * .4); print([len(x) for x in (m28, m27, oak, bi, bee, okg, mpg, fir, gr, dry)]); red, gold = warm[:len(warm) * 5 // 10], warm[len(warm) * 5 // 10:]
fir = [i for i in fir if i.size[1] > 200]
C = [spray(red, 190, .098, 1, (1.0, .98, 1)), spray(gold, 190, .098, 2, (.94, .92, .95)), spray(oak, 200, .10, 3, (.94, .92, .9)), spray(bi, 240, .070, 4, (.88, .84, .8)), spray(bee, 210, .082, 5, (.76, .78, .68)), spray(okg, 200, .088, 6, (.70, .68, .60)), spray(mpg, 190, .098, 7, (.78, .80, .74)), spray(red[:max(3, len(red) // 2)] + oak, 190, .098, 8, (.92, .9, .9)), bough(fir, 9, tint=(.92, .92, .95)), bough(fir, 10, 8, (.84, .90, .92)), bough(fir, 11, 10, (1, .98, .92)), spray(bi + gold, 220, .078, 12, (.86, .81, .8)), tuft(gr, 40, 13, (.95, .95, .8)), tuft(gr, 48, 14, (1.35, 1.05, .75), .25, .7), tuft(dry + gr[:3], 26, 15, (1.0, .92, .8), .4, .35), spray(bee, 260, .060, 16, (.62, .66, .55))]
A = Image.new('RGBA', (S * 4, S * 4))
for k, i in enumerate(C):
    e = i.resize((S, S), Image.LANCZOS); a = e.getchannel('A'); base = np.asarray(e).astype(float); w = (base[..., 3:] / 255); col = base[..., :3] * w; acc, ww = col.copy(), w.copy()
    for r in (2, 6, 20, 60): # carry leaf colour out into the clear part, so edges never go dark
        cb = np.stack([np.asarray(Image.fromarray((col[..., c]).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float) for c in range(3)], -1); wb = np.asarray(Image.fromarray((w[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float)[..., None] / 255; f = np.clip(1 - ww, 0, 1); acc += cb / np.maximum(wb, 1e-3) * f * (wb > .01); ww = np.minimum(1, ww + f * (wb > .01))
    e = Image.fromarray(np.dstack([np.clip(acc / np.maximum(ww, 1e-3), 0, 255), np.asarray(a)]).astype(np.uint8), 'RGBA'); A.paste(e, (k % 4 * S, k // 4 * S)); f = np.asarray(a) > 128; print(k, 'cover %.2f' % f.mean(), [round(((v / 255) ** 2.2), 3) for v in np.asarray(e)[f][:, :3].mean(0)])
A.save(f'{out}/leaves.webp', quality=82, alpha_quality=80, exact=True, method=6); B = Image.new('RGB', A.size, (150, 170, 200)); B.paste(A, (0, 0), A); B.resize((1200, 1200)).save(f'{src}/leaves.png')
