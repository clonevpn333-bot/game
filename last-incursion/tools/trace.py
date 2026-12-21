# Traces costume panels from a reference photo onto the character sheets.
# Each region is a ladder of rows (left edge, right edge, sheet height); colours are split, then contoured into polygons.
import sys, json, math, numpy as np, cv2
SRC, CFG, OUT, DBG = sys.argv[1:5]
cfg = json.load(open(CFG)); out = {}; W, H = 150, 260
def lab(c): return cv2.cvtColor(np.float32([[c]]) / 255, cv2.COLOR_RGB2LAB)[0, 0]
def warp(img, rows, v0, v1, u0=.25, u1=.75):
    r = np.array(rows, np.float32); vs = np.linspace(v0, v1, H); mx = np.zeros((H, W), np.float32); my = mx.copy(); us = np.linspace(u0, u1, W); s = (np.sin((us - .5) * 2 * math.pi) * .975 + 1) / 2
    for j, v in enumerate(vs):
        q = [np.interp(v, r[:, 4], r[:, k]) for k in range(4)]; mx[j] = q[0] + (q[2] - q[0]) * s; my[j] = q[1] + (q[3] - q[1]) * s
    return cv2.remap(img, mx, my, cv2.INTER_AREA if 0 else cv2.INTER_LINEAR)
sheets = []
for name, c in cfg.items():
    im = cv2.cvtColor(cv2.imread(SRC + '/' + c['photo']), cv2.COLOR_BGR2RGB); im = cv2.GaussianBlur(im, (0, 0), c.get('blur', 1.2)); out[name] = {}
    for reg, g in c['regions'].items():
        rows = [[p * c.get('scale', 1) + (c.get('off', [0, 0])[k % 2] if k < 4 else 0) if k < 4 else p for k, p in enumerate(r)] for r in g['rows']]; v0, v1 = rows[0][4], rows[-1][4]; w = warp(im, rows, v0, v1); L = cv2.cvtColor(np.float32(w) / 255, cv2.COLOR_RGB2LAB); L = cv2.bilateralFilter(L, 9, 18, 7)
        names = g.get('use', list(c['colors'])); P = np.array([lab(c['colors'][n]) for n in names]); d = L[:, :, None, :] - P[None, None]; d[..., 0] *= c.get('lw', .45); k = np.argmin((d ** 2).sum(-1), -1).astype(np.uint8); k = cv2.medianBlur(k, g.get('med', 7))
        if g.get('mirror'): # keep the clearer half
            half = k[:, W // 2:] if g['mirror'] > 0 else k[:, :W // 2][:, ::-1]; k = np.concatenate([half[:, ::-1], half], 1)
        cnt = np.bincount(k.ravel(), minlength=len(names)); base = int(np.argmax(cnt)); polys = []
        for n in np.argsort(-cnt):
            if n == base or cnt[n] < 40: continue
            m = cv2.copyMakeBorder((k == n).astype(np.uint8), 1, 1, 1, 1, cv2.BORDER_REPLICATE); m = cv2.copyMakeBorder(m, 1, 1, 1, 1, cv2.BORDER_CONSTANT); big = cv2.resize(m * 255, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC); big = cv2.GaussianBlur(big, (0, 0), 5); cs, hr = cv2.findContours((big > 127).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
            for i, q in enumerate(cs):
                if cv2.contourArea(q) / 16 < g.get('min', 45): continue
                q = cv2.approxPolyDP(q, g.get('eps', 3.6), True)[:, 0] / 4. - 2
                if len(q) < 3: continue
                pts = [[round(.25 + .5 * float(np.clip(x, 0, W)) / W, 3), round(v0 + (v1 - v0) * float(np.clip(y, 0, H)) / H, 3)] for x, y in q]; polys.append([names[base] if hr[0][i][3] >= 0 else names[n], pts, float(cv2.contourArea(np.float32(q)))])
        # seams: thin dark lines cut into the suit
        G = cv2.GaussianBlur(cv2.cvtColor(w, cv2.COLOR_RGB2GRAY), (0, 0), .9); bh = cv2.morphologyEx(G, cv2.MORPH_BLACKHAT, np.ones((9, 9), np.uint8)); ln = (bh > g.get('seam', 26)).astype(np.uint8); ln[:, :6] = ln[:, -6:] = 0
        if g.get('mirror'): h2 = ln[:, W // 2:] if g['mirror'] > 0 else ln[:, :W // 2][:, ::-1]; ln = np.concatenate([h2[:, ::-1], h2], 1)
        b2 = cv2.GaussianBlur(cv2.resize(ln * 255, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC), (0, 0), 3); cs, _ = cv2.findContours((b2 > 118).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); seams = []
        for q in cs:
            x, y, ww, hh = cv2.boundingRect(q)
            if max(ww, hh) < 4 * g.get('slen', 22) or cv2.contourArea(q) > .5 * ww * hh and min(ww, hh) > 40: continue
            q = cv2.approxPolyDP(q, 3, True)[:, 0] / 4.
            if len(q) > 3: seams.append([[round(.25 + .5 * float(x) / W, 3), round(v0 + (v1 - v0) * float(y) / H, 3)] for x, y in q])
        polys.sort(key=lambda p: -p[2]); out[name][reg] = {'base': names[base], 'v': [v0, v1], 'p': [[a, b] for a, b, _ in polys], 's': seams}
        vis = np.zeros((H, W, 3), np.uint8); vis[:] = c['colors'][names[base]]
        for a, b, _ in polys: cv2.fillPoly(vis, [np.int32([[(x - .25) * 2 * W, (y - v0) / (v1 - v0) * H] for x, y in b])], c['colors'][a])
        for b in seams: cv2.fillPoly(vis, [np.int32([[(x - .25) * 2 * W, (y - v0) / (v1 - v0) * H] for x, y in b])], (0, 0, 0))
        t = np.concatenate([w, vis], 1); cv2.putText(t, name + ' ' + reg, (4, 12), 0, .4, (255, 255, 255), 1); sheets.append(t)
json.dump(out, open(OUT, 'w'), separators=(',', ':')); n = 7
while len(sheets) % n: sheets.append(np.zeros_like(sheets[0]))
cv2.imwrite(DBG, cv2.cvtColor(np.concatenate([np.concatenate(sheets[i:i + n], 1) for i in range(0, len(sheets), n)], 0), cv2.COLOR_RGB2BGR)); print(len(json.dumps(out)), 'bytes', {a: {r: len(q['p']) for r, q in b.items()} for a, b in out.items()})
