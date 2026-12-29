# Paints the food: tiling colour, normal + height, and ao/roughness/metal maps in the same layout as the scans. python3 tools/paint.py
import numpy as np, os; from PIL import Image
N = 512; OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tex'); rng = np.random.default_rng(7)
fx = np.fft.fftfreq(N)[:, None] * N; fy = np.fft.fftfreq(N)[None, :] * N; F = np.hypot(fx, fy)
def band(lo, hi, p=0.0, ax=1.0, ay=1.0):  # noise whose features are N/hi .. N/lo pixels, tiles by construction
    f = np.hypot(fx * ax, fy * ay); m = np.exp(-(np.log(np.maximum(f, .5) / np.sqrt(lo * hi)) / (.5 * np.log(hi / lo) + .2)) ** 2) * np.maximum(f, 1) ** -p; a = np.fft.ifft2(np.fft.fft2(rng.normal(size=(N, N))) * m).real; return a / a.std()
def blur(a, s): return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * F / N * s) ** 2)).real
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
Y, X = np.mgrid[0:N, 0:N].astype(float)
def spots(n, r0, r1, sq=1.6):  # round-ish hollows with wobbly edges: (depth 0..1, edge 0..1)
    d = np.zeros((N, N)); w = band(6, 30) * .10
    for _ in range(n):
        x, y = rng.random(2) * N; r = r0 + (r1 - r0) * rng.random() ** 3; dx = (X - x + N / 2) % N - N / 2; dy = (Y - y + N / 2) % N - N / 2; a = rng.random() * 3.14; e = 1 + (sq - 1) * rng.random(); u = (dx * np.cos(a) + dy * np.sin(a)) / e; v = -dx * np.sin(a) + dy * np.cos(a); q = np.hypot(u, v) / r * (1 + w); d = np.maximum(d, np.clip(1 - q ** 2.2, 0, 1) ** .5 * min(1, r / r1 + .45))
    return d
def lines(n, seed_len, wid, bend=.10):  # hair cracks
    a = np.zeros((N, N))
    for _ in range(n):
        x, y = rng.random(2) * N; h = rng.random() * 6.28; L = int(seed_len * (.4 + rng.random()))
        for k in range(L):
            h += rng.normal() * bend; x = (x + np.cos(h)) % N; y = (y + np.sin(h)) % N; a[int(y), int(x)] = 1 - k / L * .6
    return np.clip(blur(a, wid) * wid * 3.4, 0, 1)
def save(name, col, h, rough, ao=None, k=6.0):
    h = h - h.min(); h /= h.max(); g = (blur(h, 1.1) * .75 + blur(h, 3) * .6) * N * .011 * k; gx = (np.roll(g, -1, 1) - np.roll(g, 1, 1)) / 2; gy = (np.roll(g, -1, 0) - np.roll(g, 1, 0)) / 2; l = np.sqrt(gx ** 2 + gy ** 2 + 1); n = np.stack([-gx / l * .5 + .5, gy / l * .5 + .5, h], -1)
    if ao is None: ao = np.clip(1 - 2.2 * np.clip(blur(h, 9) - h, 0, 1), 0, 1)
    im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8')); im(col).save(f'{OUT}/{name}_c.webp', quality=88, method=6); im(n).save(f'{OUT}/{name}_n.jpg', quality=84, subsampling=0); im(np.stack([ao, np.clip(rough, 0, 1), np.zeros((N, N))], -1)).save(f'{OUT}/{name}_o.webp', quality=82, method=6)
def mix(a, b, t): return a * (1 - t[..., None]) + np.asarray(b, float) * t[..., None]
def flat(c): return np.ones((N, N, 3)) * np.asarray(c, float)
# rind: natural, rubbed with oil. Weave of the cloth it was pressed in, pits, dry cracks, bloom, bruises. Grey-gold so the game can dye it
big, mid, fine, gr = band(1, 4), band(5, 18), band(24, 70), band(90, 220); w = (np.sin(X * 2 * np.pi * 64 / N + mid * .35) * np.sin(Y * 2 * np.pi * 64 / N + big * .4)); pits = spots(90, 1.6, 13); cr = lines(7, 120, .8, .12) * .8
h = .5 + .05 * big + .05 * mid + .012 * fine + .003 * gr + .018 * w * sm(-.6, .8, mid) - .34 * pits - .16 * cr
c = flat([.86, .80, .70]) * (1 + .055 * big + .06 * mid + .018 * fine + .008 * gr + .01 * w)[..., None]; c = mix(c, [.42, .30, .17], sm(.05, .9, pits) * .62); c = mix(c, [.40, .27, .15], cr * .7); c = mix(c, [.97, .95, .90], sm(.8, 2.0, band(8, 40)) * .38); c = mix(c, [.60, .42, .24], sm(.6, 2.2, big + .5 * mid) * .45)
save('food_rind', c, h, .50 + .10 * mid * .5 + .07 * fine * .5 + .25 * pits + .15 * cr)
# wax: poured and polished. Only slow, soft change in it
big, mid = band(1, 4), band(5, 16); h = .5 + .06 * big + .05 * mid + .006 * band(24, 50); c = flat([.955, .950, .940]) * (1 + .014 * big + .014 * mid)[..., None]
save('food_wax', c, h, .46 + .05 * mid * .6 + .04 * big * .5, ao=np.ones((N, N)))
# paste: the inside. Close, a little oily, with crumbly breaks and small eyes
big, mid, fine = band(1, 5), band(6, 24), band(30, 120); eyes = spots(26, 1.5, 9); br = np.abs(band(4, 14)); br = sm(.10, 0, br) * sm(-.2, 1, big)
h = .5 + .06 * mid + .05 * fine + .03 * big - .30 * eyes - .10 * br; c = flat([.93, .88, .74]) * (1 + .03 * big + .035 * mid + .03 * fine)[..., None]; c = mix(c, [.70, .52, .28], sm(.1, 1, eyes) * .55); c = mix(c, [.78, .62, .36], br * .30); c = mix(c, [1, .98, .93], sm(1.4, 2.2, band(50, 120)) * .5)
save('food_paste', c, h, .44 + .05 * mid + .05 * fine + .2 * br)
# meat: seared crumb of mince with sauce sitting in the hollows
l = np.abs(band(10, 26)); m2 = np.abs(band(22, 60)); fat = sm(1.2, 1.9, band(20, 60)); h = .5 + .14 * np.minimum(l, 1.6) + .08 * np.minimum(m2, 1.6) + .03 * band(80, 200); hh = (h - h.min()) / np.ptp(h); c = mix(flat([.30, .15, .08]), [.60, .34, .19], sm(.15, .75, hh)); c = c * (1 + .10 * band(3, 12) * .5 + .08 * band(60, 200) * .5)[..., None]; c = mix(c, [.80, .62, .44], fat * .5); sc = sm(.35, .05, hh) * sm(-.4, .8, band(1, 5)); c = mix(c, [.62, .10, .03], sc * .8)
save('food_meat', c, h, .62 - .38 * sc + .08 * band(20, 80) * .5, k=9)
# bread: crust that has blistered and split, flour in the lows
bl = spots(120, 2, 12, 1.3); h = .5 + .06 * band(2, 8) + .05 * band(10, 40) + .04 * band(60, 200) + .14 * blur(bl, 1.5) - .16 * lines(18, 150, 1.4, .2); c = mix(flat([.62, .34, .13]), [.86, .58, .27], sm(-1.2, 1.4, band(2, 9) + .6 * band(12, 40))); c = mix(c, [.33, .15, .05], sm(.5, 2, bl * 1.4 + band(8, 30) * .5) * .6); c = c * (1 + .07 * band(50, 200) * .7)[..., None]; c = mix(c, [.95, .90, .82], sm(.9, 2.1, band(14, 60)) * .6)
save('food_bread', c, h, .74 + .06 * band(20, 80), k=8)
# crumb: open, torn bread
cel = np.maximum(spots(420, 1.5, 7, 2.0), spots(60, 5, 20, 2.0) ); h = .6 - .5 * cel + .04 * band(40, 200); c = flat([.93, .84, .66]) * (1 + .03 * band(40, 200))[..., None]; c = mix(c, [.70, .53, .31], sm(.2, 1, cel) * .8)
save('food_crumb', c, h, .86 + 0 * h, k=9)
# pasta: smooth, floury bite, sauce drying on it in streaks along the strand (v runs along)
st = band(1.5, 9, 0, 1.0, .5); sa = sm(.7, 1.9, st); h = .5 + .02 * band(20, 60) + .05 * sa + .03 * band(90, 220); c = flat([.93, .78, .49]) * (1 + .03 * band(4, 20) + .02 * band(80, 220))[..., None]; c = mix(c, [.80, .30, .08], sa * .7); c = mix(c, [.40, .08, .02], sm(2.3, 3, st) * .5); hb = sm(2.2, 2.7, band(40, 90)); c = mix(c, [.12, .22, .05], hb * .8)
save('food_pasta', c, h, .30 + .10 * band(20, 80) * .4 + .1 * (1 - sa), k=5)
# card: white board, fibres, grease coming through, creased corners rubbed grey
fib = np.maximum(lines(700, 26, .7, .12), 0); h = .5 + .03 * band(30, 90) + .05 * fib + .03 * band(100, 240) + .02 * band(2, 6); c = flat([.90, .87, .80]) * (1 + .012 * band(1, 5) + .015 * band(30, 100) + .015 * band(100, 240))[..., None]; c = mix(c, [.70, .62, .48], fib * .30); g = sm(1.0, 2.0, band(1, 5)); c = mix(c, [.74, .62, .44], g * .32)
save('card_board', c, h, .72 - .32 * g + .04 * band(30, 100), k=3)
print({f: os.path.getsize(f'{OUT}/{f}') // 1024 for f in sorted(os.listdir(OUT)) if f.startswith(('food', 'card'))})
