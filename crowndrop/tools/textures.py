"""Hand-painted style tiling detail layers: luminance + height, packed into two grey sheets."""
import numpy as np, sys
from PIL import Image
from scipy import ndimage as nd
S = 512
yy, xx = np.mgrid[0:S, 0:S]/S
def noise(cx, cy=None, seed=0, sm=True):
    cy = cy or cx; r = np.random.default_rng(seed); g = r.random((cy, cx))
    u = xx*cx; v = yy*cy; i = np.floor(u).astype(int); j = np.floor(v).astype(int); fu = u-i; fv = v-j
    if sm: fu = fu*fu*(3-2*fu); fv = fv*fv*(3-2*fv)
    G = lambda a, b: g[b % cy, a % cx]
    return (G(i, j)*(1-fu)+G(i+1, j)*fu)*(1-fv)+(G(i, j+1)*(1-fu)+G(i+1, j+1)*fu)*fv
def fbm(c, seed=0, o=4, cy=None): 
    cy = cy or c; return sum(noise(c*2**k, cy*2**k, seed+k)*.5**k for k in range(o))/sum(.5**k for k in range(o))
def blur(a, s): return nd.gaussian_filter(a, s, mode='wrap')
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def voronoi(n, seed, jitter=.9, sx=1, sy=1):
    r = np.random.default_rng(seed); nx, ny = n*sx, n*sy; o = r.random((ny, nx, 2))*jitter+(1-jitter)/2; h = r.random((ny, nx))
    u = xx*nx; v = yy*ny; i = np.floor(u).astype(int); j = np.floor(v).astype(int); d1 = np.full((S, S), 9.); d2 = d1.copy(); idm = np.zeros((S, S))
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            ii = (i+a) % nx; jj = (j+b) % ny; dx = i+a+o[jj, ii, 0]-u; dy = j+b+o[jj, ii, 1]-v; d = np.hypot(dx, dy); c = d < d1
            d2 = np.where(c, d1, np.minimum(d2, d)); idm = np.where(c, h[jj, ii], idm); d1 = np.where(c, d, d1)
    return d1, d2, idm
def blocks(cols, rows, gap, off=.5, seed=0, warp=.0, rd=.25):
    """bricks: returns bevelled mask 0..1, per-brick random"""
    w = (fbm(8, seed+50, 2)-.5)*warp; w2 = (fbm(8, seed+60, 2)-.5)*warp
    v = (yy+w)*rows; j = np.floor(v).astype(int); u = (xx+w2)*cols+(j % 2)*off; i = np.floor(u).astype(int); r = np.random.default_rng(seed); g = r.random((rows, cols))
    fu = np.abs(u-i-.5)*2; fv = np.abs(v-j-.5)*2; ex = (1-fu)/cols*.5; ey = (1-fv)/rows*.5; g1 = gap
    d = np.minimum(ex, ey)-g1; q = np.maximum(gap*rd*8, 1e-4); m = ss(0, 1, d/q); 
    return m, g[j % rows, i % cols], u-i, v-j
def paint(lum, h, edge=1., cav=1., amb=.0):
    """edge highlights and cavity shading from the height, the stylised bit"""
    c = h-blur(h, 5); c2 = h-blur(h, 1.6); return lum+np.clip(c, 0, 1)*.55*edge+np.clip(c, -1, 0)*.9*cav+np.clip(c2, 0, 1)*.7*edge+amb
L = {}
def flat(): f = fbm(5, 1, 3); return .5+(f-.5)*.10, f*.05
def fabric():
    n = 64; a = np.sin(xx*n*2*np.pi)*np.sin(yy*n*2*np.pi); f = fbm(5, 3); return .5+a*.035+(f-.5)*.16, a*.10+blur(fbm(6, 9), 6)*.5
def leather():
    d1, d2, r = voronoi(26, 4); e = ss(0, .22, d2-d1); f = fbm(4, 5); h = e*.22+f*.4; return paint(.5+(f-.5)*.25+(r-.5)*.05, h, .8, .8), h
def metal():
    f = fbm(4, 6); b = noise(6, 256, 7)*.5+noise(12, 256, 17)*.5; r = fbm(10, 8); sc = ss(.66, .7, noise(90, 14, 21))*ss(.5, .6, fbm(6, 22)); return .5+(f-.5)*.16+(b-.5)*.07+sc*.13, b*.04-sc*.05+f*.1
def planks(n=4, seed=10):
    j = np.floor(xx*n).astype(int); fx = xx*n-j; r = np.random.default_rng(seed); t = r.random(n); off = r.random(n)
    e = np.minimum(fx, 1-fx); m = ss(.0, .05, e-.012); cut = np.abs(((yy+off[j % n]) % 1)-.5); m2 = ss(0, .012, cut-.003); m = m*np.where(m2 < 1, m2, 1)
    gx = (xx*n*3+t[j % n]*7); w = noise(4*n, 3, seed+3)*2.6+noise(8*n, 6, seed+4)*.8; g = .5+.5*np.sin((gx*2.2+w*2.4)*2*np.pi); g = ss(.1, .9, g); fine = noise(128, 8, seed+5)
    h = m*.6+g*.07*m+fine*.03; return paint(.44+(t[j % n]-.5)*.18+(g-.5)*.12+(fine-.5)*.07+(fbm(4, seed+7)-.5)*.1, h, .9, .9), h
def siding():
    n = 8; f = (yy*n) % 1; j = np.floor(yy*n).astype(int); h = (1-f)*0+f*.55; lip = ss(.0, .07, f); h = h*lip; gr = noise(6, 200, 30); r = np.random.default_rng(3).random(n)
    sh = 1-ss(0, .22, f); return paint(.53-sh*.2+(gr-.5)*.05+(r[j % n]-.5)*.05+(fbm(4, 31)-.5)*.1, h*.6, .4, .3), h*.7+gr*.02
def brick():
    m, r, u, v = blocks(6, 14, .0042, seed=33, warp=.006); f = fbm(24, 34, 3); h = m*(.6+(r-.5)*.15)+f*.12*m; return paint(.34+m*(.17+(r-.5)*.22)+(f-.5)*.16, h, .8, .6), h
def stone():
    m, r, u, v = blocks(4, 6, .005, seed=40, warp=.022, rd=.5); f = fbm(12, 41, 4); ch = ss(.62, .7, fbm(9, 43)); h = m*(.62+(r-.5)*.18)+f*.2*m-ch*.05*m; return paint(.33+m*(.17+(r-.5)*.16)+(f-.5)*.2, h, 1., .7), h
def concrete():
    f = fbm(5, 50, 5); p = ss(.72, .8, noise(70, 70, 51)); d1, d2, r = voronoi(3, 52); cr = (1-ss(0, .018, d2-d1))*ss(.5, .62, fbm(4, 53)); h = f*.2-p*.05-cr*.25; return paint(.5+(f-.5)*.26-cr*.12, h, .6, .8), h
def shingle():
    rows = 8; cols = 6; v = yy*rows; j = np.floor(v).astype(int); u = xx*cols+(j % 2)*.5; i = np.floor(u).astype(int); r = np.random.default_rng(60).random((rows, cols))[j % rows, i % cols]
    fu = u-i; fv = v-j; ex = np.minimum(fu, 1-fu); m = ss(.0, .06, ex-.018); drop = r*.1; ln = ss(0, .06, fv-.02-drop*.6); h = (fv*.7)*m*ln+.1*r; sh = 1-ss(0, .3, fv-drop*.6); return paint(.5+(r-.5)*.2-sh*.22+(noise(40, 20, 61)-.5)*.08, h, .8, .5), h
def plaster(): f = fbm(6, 70, 5); g = blur(fbm(24, 71, 3), 1); h = f*.25+g*.12; return paint(.52+(f-.5)*.16, h, .5, .5), h
def tile():
    n = 4; fu = (xx*n) % 1; fv = (yy*n) % 1; e = np.minimum(np.minimum(fu, 1-fu), np.minimum(fv, 1-fv)); m = ss(.0, .035, e-.012); c = (np.floor(xx*n)+np.floor(yy*n)) % 2; f = fbm(4, 80); h = m*.35; return paint(.36+m*(.12+c*.10)+(f-.5)*.08, h, .8, .6), h
def carpet(): n = noise(170, 170, 85); f = fbm(5, 86); b = np.minimum(np.minimum(xx, 1-xx), np.minimum(yy, 1-yy)); return .5+(n-.5)*.18+(f-.5)*.12, n*.16
def corrugated(): n = 16; w = .5+.5*np.sin(xx*n*2*np.pi); f = fbm(5, 90); h = w*.7; r = ss(.6, .75, fbm(7, 91)); return paint(.40+w*.16+(f-.5)*.14-r*.06, h*.2, .5, .5), h
def asphalt(): n = noise(180, 180, 95); f = fbm(5, 96, 5); d1, d2, r = voronoi(4, 97); cr = (1-ss(0, .014, d2-d1))*ss(.5, .6, fbm(5, 98)); h = n*.10-cr*.2+f*.1; return paint(.5+(n-.5)*.10+(f-.5)*.18-cr*.16, h, .5, .6), h
def bark():
    w = (fbm(5, 100, 3)-.5)*.12; u = (xx+w)*9; i = np.floor(u).astype(int); f = u-i; e = np.minimum(f, 1-f); br = noise(18, 7, 101); m = ss(0, .28, e-.05)*ss(.2, .34, br+.1); h = m*.7+noise(40, 12, 102)*.15; return paint(.36+m*.17+(fbm(6, 103)-.5)*.16, h, .9, .8), h
def rock():
    d1, d2, r = voronoi(4, 110); e1, e2, r2 = voronoi(9, 111); f = fbm(7, 112, 5); h = d1*.45*1+(1-e1)*.16+f*.35+r*.2; h = blur(h, 1); return paint(.47+(r-.5)*.14+(f-.5)*.28+(r2-.5)*.05, h, 1.1, .8), h
def thatch(): a = noise(110, 10, 120)*.6+noise(200, 16, 121)*.4; f = fbm(5, 122); return paint(.5+(a-.5)*.34+(f-.5)*.15, a*.4, .5, .6), a*.5
def marble(): f = fbm(4, 130, 5); v = np.abs(np.sin((xx*2+f*3.2)*np.pi)); k = ss(.0, .12, v); return .4+k*.13+(f-.5)*.08, f*.03
def crate():
    n = 4; u = xx*n; j = np.floor(u).astype(int); f = u-j; m = ss(0, .05, np.minimum(f, 1-f)-.015); g = noise(60, 5, 140); b = np.minimum(np.minimum(xx, 1-xx), np.minimum(yy, 1-yy)); fr = b < .13; dg = np.abs(xx-yy) < .085
    h = np.where(fr | dg, .75+g*.05, m*.35+g*.05); h = blur(h, 1.2); d = np.where(fr | dg, .56, .40+(np.random.default_rng(3).random(n)[j % n]-.5)*.1); return paint(d+(g-.5)*.16, h, .9, .8), h
def panel():
    n = 2; fu = (xx*n) % 1; fv = (yy*n) % 1; e = np.minimum(np.minimum(fu, 1-fu), np.minimum(fv, 1-fv)); m = ss(0, .02, e-.01); bx = np.hypot(np.minimum(fu, 1-fu)-.07, np.minimum(fv, 1-fv)-.07); bo = 1-ss(.012, .02, bx); f = fbm(4, 150); h = m*.4+bo*.25; return paint(.42+m*.09+(f-.5)*.10, h, .8, .8), h
def snow(): f = fbm(4, 160, 5); s = ss(.86, .9, noise(200, 200, 161)); return .54+(f-.5)*.12+s*.07, blur(f, 3)*.6
def dirt():
    f = fbm(5, 170, 5); d1, d2, r = voronoi(12, 171); p = ss(.34, .2, d1)*(r > .72); h = f*.4+p*.35; return paint(.47+(f-.5)*.3+p*.08, h, 1., .8), h
def grass():
    a = np.zeros((S, S)); r = np.random.default_rng(180); lum = np.zeros((S, S)); 
    for k in range(5): 
        n = noise(90+k*13, 26+k*5, 181+k); a = np.maximum(a, n)
    f = fbm(5, 190, 4); return paint(.42+(a-.7)*.55+(f-.5)*.3, a*.5, .6, .7), a*.6
names = 'flat fabric leather metal planks siding brick stone concrete shingle plaster tile carpet corrugated asphalt bark rock thatch marble crate panel snow dirt grass'.split()
A = np.zeros((4*S, 6*S)); H = A.copy()
for i, n in enumerate(names):
    l, h = globals()[n](); h = (h-h.min())/(max(.75, h.max()-h.min())); l = l-(l.mean()-.5); r, c = divmod(i, 6); A[r*S:r*S+S, c*S:c*S+S] = l; H[r*S:r*S+S, c*S:c*S+S] = h
for a, n, q in ((A, 'lum', 82), (H, 'hgt', 88)): Image.fromarray((np.clip(a, 0, 1)*255).astype(np.uint8)).convert('RGB').save(f'{sys.argv[1]}/{n}.webp', quality=q, method=6)
if len(sys.argv) > 2: Image.fromarray((np.clip(A, 0, 1)*255).astype(np.uint8)).resize((1536, 1024)).save(sys.argv[2])
