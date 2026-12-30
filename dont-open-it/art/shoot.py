# One person -> all the photographs the game needs of them.
import sys,os,numpy as np,zlib
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import human as hm
from human import *
VUV=np.zeros((len(BASE),2));VUV[FV.ravel()]=UV[FU.ravel()]
EYE={'L':BM['joints']['eye.L____head'],'R':BM['joints']['eye.R____head']}
BHEAD=[i for i,n in enumerate(BN) if n in[BN[j] for j in hm.__dict__['BI'] and []]]
def region(c,r):return np.where((np.abs(BASE[:13380]-c)/r<1).all(1))[0]
def feat():
    e={k:BASE[EYE[k]].mean(0) for k in EYE};m=np.array([0,6.72,1.55]);mid=(e['L']+e['R'])/2
    return e,m,mid
FE,FM,FMID=feat()
def smooth(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def nzmap(h,w,seed,c=24):
    r=np.random.RandomState(seed);a=Image.fromarray((r.rand(max(2,h//c),max(2,w//c))*255).astype('u1')).resize((w,h),3);return np.asarray(a).astype('f4')/255-.5
_uvpos={}
def uvpos(n=1024): # position on the resting body for every texel of the head
    if n in _uvpos:return _uvpos[n]
    pos=np.full((n,n,3),1e3,'f4');hw=BASE[:,1]>5.4
    for f,g in zip(BODYF,BODYG):
        if not hw[f].all():continue
        u=UV[g]*[n,-n]+[0,n];lo=np.floor(u.min(0)).astype(int);hi=np.ceil(u.max(0)).astype(int)+1
        lo=np.clip(lo,0,n-1);hi=np.clip(hi,0,n)
        X,Y=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5);d=(u[1,1]-u[2,1])*(u[0,0]-u[2,0])+(u[2,0]-u[1,0])*(u[0,1]-u[2,1])
        if abs(d)<1e-9:continue
        a=((u[1,1]-u[2,1])*(X-u[2,0])+(u[2,0]-u[1,0])*(Y-u[2,1]))/d;b=((u[2,1]-u[0,1])*(X-u[2,0])+(u[0,0]-u[2,0])*(Y-u[2,1]))/d;c=1-a-b;m=(a>=-.05)&(b>=-.05)&(c>=-.05)
        P=a[...,None]*BASE[f[0]]+b[...,None]*BASE[f[1]]+c[...,None]*BASE[f[2]];pos[lo[1]:hi[1],lo[0]:hi[0]][m]=P[m]
    _uvpos[n]=pos;return pos
def loadskin(n):return np.asarray(Image.open(skin(n)).convert('RGB')).astype('f4')
def mkskin(k,seed):
    a=loadskin(k['skin']);N=a.shape[0];p=uvpos(1024).repeat(N//1024,0).repeat(N//1024,1);ns=nzmap(N,N,seed,40)*.5+nzmap(N,N,seed+1,9)*.25
    def dist(c,r):return np.sqrt((((p-c)/r)**2).sum(-1))+ns*.45
    msk={'eL':dist(FE['L']+[0,.02,.0],[.42,.30,1]),'eR':dist(FE['R']+[0,.02,0],[.42,.30,1]),'m':dist(FM,[.46,.24,1]),'n':dist((FMID*.48+FM*.52),[.25,.36,1])}
    for part,src in k.get('mix',{}).items(): # somebody else's eyes, somebody else's mouth
        b=loadskin(src)
        for q in(['eL','eR'] if part=='e' else [part]):
            w=1-smooth(msk[q],.86,1.0);ring=(msk[q]>.8)&(msk[q]<1.25)
            c=b*(a[ring].mean(0)/np.maximum(b[ring].mean(0),1))**k.get('match',.72);a=a*(1-w[...,None])+c*w[...,None]
    tn=k.get('tone')
    if tn:
        f=dist(FMID,[1.2,1.5,2])<1.1;a*=(rgb(tn)*255/np.maximum(a[f].mean(0),1))[None,None]
    bl=nzmap(N,N,seed+3,120);a*=1+bl[...,None]*np.array([.10,-.10,-.10])*k.get('blotch',1)
    ring=np.minimum(msk['eL'],msk['eR']);w=np.exp(-((ring-1.)/.42)**2)*k.get('tired',.35);a*=1-w[...,None]*np.array([.42,.62,.52])
    if k.get('stub'):
        lo=(p[...,1]<FM[1]+.20)&(p[...,1]>FM[1]-.8)&(p[...,2]>.2);r=np.random.RandomState(seed);j=smooth(np.sqrt(((p-(FM+[0,-.18,-.2]))/[.95,.62,1.4])**2).sum(-1)+ns*.6,1.0,.72)*lo*(1-(np.abs(p[...,0]-FM[0])/.30)**2+0*ns<0+1)*(1-smooth(msk['m']*1.7,1.0,.8)*1)
        g=r.rand(N,N)*.75+.25;a*=1-(j*k['stub']*.62*g)[...,None]*np.array([.9,.85,.8])
    if k.get('dirt'):a*=1-(np.clip(nzmap(N,N,seed+7,60)+nzmap(N,N,seed+8,14)*.7+.05,0,1)*k['dirt'])[...,None]*np.array([.9,1.,1.1])
    return Image.fromarray(np.clip(a,0,255).astype('u1'))
from functools import lru_cache
@lru_cache(12)
def mkeye(col,pup=0.,red=0.): # pup -1..1, by stretching the iris
    im=np.asarray(Image.open(A+f'makehuman_system_assets/eyes/materials/{col}_eye.png').convert('RGB')).astype('f4');N=im.shape[0];Y,X=np.mgrid[0:N,0:N]
    o=im.copy()
    for cx,cy in((704/1000*N,298/1000*N),(290/1000*N,710/1000*N)):
        dx,dy=X-cx,Y-cy;r=np.sqrt(dx*dx+dy*dy);R=.115*N;r0=.035*N;r1=r0*np.exp(pup*(1.0 if pup>0 else 1.1));m=r<R
        q=np.where(r<r1,r*r0/r1,r0+(r-r1)*(R-r0)/(R-r1));sx=np.clip(cx+dx*q/np.maximum(r,1e-3),0,N-1).astype(int);sy=np.clip(cy+dy*q/np.maximum(r,1e-3),0,N-1).astype(int);t=im[sy,sx]*np.where(q>r0*1.05,1.35,1)[...,None];o[m]=t[m]
        w=smooth(r,.12*N,.22*N)*red;o*=1-w[...,None]*np.array([.05,.45,.45])
    return Image.fromarray(np.clip(o,0,255).astype('u1'))
@lru_cache(12)
def cloth(p,col,keep):
    im=Image.open(p).convert('RGBA')
    if max(im.size)>1024:im=im.resize((1024*im.width//max(im.size),1024*im.height//max(im.size)),1)
    im=dye(im,col,keep) if col else im;return im,bool(np.asarray(im)[...,3].min()<100)
@lru_cache(4)
def hairtex(p,col):
    im=Image.open(p)
    if max(im.size)>1024:im=im.convert('RGBA').resize((1024*im.width//max(im.size),1024*im.height//max(im.size)),1)
    im=fixalpha(im);return dye(im,col,0) if col else im
def build(k,ex='n',pose=None,hide=()):
    k=dict(k);seed=zlib.crc32(k['id'].encode())%9999;E=dict(k.get('rest',{}));X=k.get('X',{}).get(ex,EX[ex]);
    for a,b in X.get('e',{}).items():E[a]=E.get(a,0)+b
    P=k.get('_P') or Person(**k);v=P.expr(E);pz=dict(POSE[k.get('pose','side')]);pz.update(k.get('px',{}));pz.update(pose or {});P.pose(v,pz);S=Scene();dele=np.zeros(len(BASE),bool);wear=[]
    for c in k.get('wear',[]):
        c=c if isinstance(c,tuple) else (c,None,0);C=clo(c[0]);wear.append((C,c[1] if len(c)>1 else None,c[2] if len(c)>2 else 0));dele[C['dele']]=1
    sk=k.get('_skin') or getattr(P,'skin_',None) or mkskin(k,seed);P.skin_=P.__dict__.get('skin_') or sk;V_=P.lbs(v,WT);N_=vnorm(V_,BODYF)
    msk=S.mat(0,sk,bump=k.get('pore',1.1),spec=k.get('oil',.75),rough=.42);f=~dele[BODYF].any(1);cut=k.get('_cut');y=V_[:,1];ny=P.neck[1]
    if 'body' not in hide:S.mesh(V_,BODYF[f],UV,BODYG[f],msk,N_)
    def put(C,m,grow=0):
        p,w=fit(C,v);p=P.lbs(p,w);S.mesh(p,C['F'],C['uv'],C['G'],m);return p
    if 'eyes' not in hide:
        C=clo('high-poly');p,w=fit(C,v)
        L=p[:,0]>0;gz=X.get('gaze',k.get('gaze',(0,0)))
        for s_ in(L,~L):
            c=(p[s_].min(0)+p[s_].max(0))/2;d=k.get('drift',0)*(1 if s_[0]==L[0] else 0);R=rot((0,1,0),gz[0]+d)@rot((1,0,0),-gz[1]);p[s_]=(p[s_]-c)@R.T+c
        p=P.lbs(p,w);ou=C['uv'][C['G']].mean(1);ok=~((ou[:,0]>.86)&(ou[:,1]<.14));pu=X.get('pup',k.get('pup',0));pu=pu if isinstance(pu,tuple) else (pu,pu)
        for sd_,pq in zip((L,~L),pu):
            q_=ok&sd_[C['F'][:,0]];S.mesh(p,C['F'][q_],C['uv'],C['G'][q_],S.mat(3,mkeye(k.get('eye','brown'),pq,k.get('red',.3)),spec=2.2,rough=.10,col=(.62,.60,.56)))
        C=clo('eyelashes02');put(C,S.mat(5,dye(Image.open(C['dif']),k.get('lash','1a1210')),cut=.5,spec=0))
        if k.get('brow'):
            C=clo(k['brow']);put(C,S.mat(5,dye(Image.open(C['dif']),k.get('browc',k.get('hairc','2a1c12'))),cut=.5,spec=.1))
    if ex in('t','g','m','f') or k.get('teethshow'):
        C=clo(k.get('teeth','teeth_base'));tt=k.get('tooth','d8c8a0');im=np.asarray(Image.open(C['dif']).convert('RGB')).astype('f4');r=(im[...,0]-im[...,1])>38;im[~r]*=rgb(tt)*1.05;im[r]*=.8;put(C,S.mat(4,Image.fromarray(np.clip(im,0,255).astype('u1')),spec=1.6,rough=.22,col=(.8,.8,.8)))
        C=clo('tongue01');put(C,S.mat(4,Image.open(C['dif']).convert('RGB') if C['dif'] else None,spec=1.2,rough=.25,col=(.6,.5,.5)))
    hold=6 if 'clothes' in hide else 1
    for C,col,keep in wear:
        im,hole=cloth(C['dif'],col,keep or 0) if C['dif'] else(None,0)
        put(C,S.mat(hold,im,bump=1.3,spec=.22,rough=.6,cut=.4 if hole else 0,col=(1,1,1) if im is not None else lin(col or '555555')))
    if k.get('hair') and 'hair' not in hide:
        C=clo(k['hair']);im=hairtex(C['dif'],k.get('hairc'));put(C,S.mat(2,im,cut=k.get('hcut',.42),spec=.5,rough=.38))
    for h in k.get('hat',[]):
        h=h if isinstance(h,tuple) else (h,None);C=clo(h[0]);im=Image.open(C['dif']) if C['dif'] else None
        if im is not None and h[1]:im=dye(im,h[1])
        put(C,S.mat(1,im,bump=1.2,spec=.2,rough=.6,cut=.4 if im is not None and im.mode in('RGBA','LA') else 0))
    if k.get('beard') and 'hair' not in hide:whiskers(S,P,k,V_,N_,seed)
    if k.get('prop'):k['prop'](S,P,k)
    S.P=P;S.V=V_;return S
def whiskers(S,P,k,V_,N_,seed):
    b=k['beard'];r=np.random.RandomState(seed);c=BASE[BODYF].mean(1);d=c-FM;n=b.get('n',9000)
    ch=(d[:,2]>-1.55)&(np.abs(d[:,0])<1.05);jaw=ch&(d[:,1]<-.12)&(d[:,1]>-.62)&(d[:,2]>-1.)&((d[:,1]<-.19)|(np.abs(d[:,0])>.24));side=ch&(d[:,1]<.62-.75*np.clip((d[:,2]+1.1)/.9,0,1))&(np.abs(d[:,0])>.40)&(d[:,1]>-.55)&(d[:,2]<-.12);tash=(np.abs(d[:,0])<.36)&(d[:,1]>.055)&(d[:,1]<.185)&(d[:,2]>-.3)
    w=np.zeros(len(BODYF));w[jaw]=b.get('chin',1);w[side]=np.maximum(w[side],b.get('side',.8));w[tash]=b.get('tash',1)*1.6
    ar=np.linalg.norm(np.cross(V_[BODYF[:,1]]-V_[BODYF[:,0]],V_[BODYF[:,2]]-V_[BODYF[:,0]]),axis=1);w*=ar;w/=w.sum();t=r.choice(len(w),n,p=w);a=r.rand(n,2);q=a.sum(1)>1;a[q]=1-a[q];f=BODYF[t]
    p=V_[f[:,0]]*(1-a.sum(1))[:,None]+V_[f[:,1]]*a[:,:1]+V_[f[:,2]]*a[:,1:];nn=N_[f[:,0]];L=b.get('len',.35)*(.5+r.rand(n))*np.where(tash[t],.55,1);g=np.array([0,-1.,.12]);wd=.006*b.get('w',1);dn=nn*.55+g*.8+r.randn(n,3)*.22;dn/=np.linalg.norm(dn,axis=1)[:,None]
    pts=[];K=5
    cur=p-nn*.01
    for i in range(K):pts.append(cur);cur=cur+dn*(L/K)[:,None];dn=dn+g*.22+r.randn(n,3)*.12;dn/=np.linalg.norm(dn,axis=1)[:,None]
    sx=np.cross(dn,nn);sx/=np.maximum(np.linalg.norm(sx,axis=1)[:,None],1e-6);vs=[];F=[]
    for i,q in enumerate(pts):h=wd*(1-i/(K-.4));vs+=[q-sx*h,q+sx*h]
    vs=np.concatenate(vs)
    for i in range(K-1):
        a0=np.arange(n)+2*i*n;F+=[np.stack([a0,a0+n,a0+2*n],1),np.stack([a0+n,a0+3*n,a0+2*n],1)]
    F=np.concatenate(F);cl=lin(b.get('c',k.get('hairc','2a1c12')));S.mesh(vs,F,np.zeros((1,2)),np.zeros_like(F),S.mat(2,None,col=tuple(cl),spec=.35,rough=.4),np.tile(nn,(2*K,1)))
EX={'n':{},'t':dict(e={'mouth-open':.30,'mouth-part-later':.25}),'c':dict(e={'eye-*-closure':1.}),
'f':dict(e={'eye-*-opened-up':1.,'eyebrows-*-inner-up':.9,'eyebrows-*-up':.7,'mouth-open':.32,'mouth-retraction':.5},pup=-.5),
'g':dict(e={'eye-*-opened-up':.8,'mouth-corner-puller':1.25,'mouth-upward-retraction':.75,'mouth-parling':1.,'mouth-open':.12,'eyebrows-*-up':.35},pup=-.9),
'm':dict(e={'mouth-open':1.,'mouth-parling':.5,'eyebrows-*-up':.3}),
's':dict(gaze=(.62,.05),e={'eyebrows-left-up':.5})}
POSE={'side':dict(curl=.45),'clasp':dict(wrL=(-.10,-.58,.42),wrR=(-.13,-.63,.36),pole=(1.,-.5,-.6),curl=.7,hand=[((0,0,1),-.5)]),
'hug':dict(wrL=(-.42,-.40,.36),wrR=(-.36,-.50,.30),pole=(1.,-1.,-.1),curl=.6,shrug=.10),'behind':dict(wrL=(-.05,-.72,-.34),wrR=(-.05,-.72,-.34),pole=(1.,.2,-.7),curl=.8),
'hold':dict(wrL=(-.02,-.46,.50),wrR=(-.02,-.46,.50),pole=(1.,-.8,-.4),curl=.9),'chin':dict(wrL=(-.33,-.02,.42),wrR=(-.30,-.52,.32),pole=(.7,-1.,-.1),curl=1.),'long':dict(curl=.15,wrL=(.12,-1.,.10),wrR=(.12,-1.,.10)),'pockets':dict(wrL=(.10,-.80,.16),wrR=(.10,-.80,.16),pole=(1.,-.2,-.9),curl=1.)}
NIGHT=[((-.42,.62,1.),(1.75,1.70,1.58),.07),((1.,.2,-.5),(.22,.55,.52),.3)]
AMB=((.02,.032,.032),(.05,.075,.075))
def tone(o,exp=1.,sat=.82):
    c=o[...,:3]*exp;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=np.sqrt(np.clip(c,0,1));l=(c*[.3,.59,.11]).sum(-1,keepdims=True);c=l+(c-l)*sat;return c
def eyemid(S,P):return (P.at('eye.L')+P.at('eye.R'))/2
def headcam(S,span=3.6):e=eyemid(S,S.P);return (S.P.neck[0]*.3+e[0]*.7,e[1]-.12,span,45,0,.0,0,e[2])

def proj(S,cam,p,wh): # world -> pixel in a head/body photograph (yaw 0)
    cy,sp=np.cos(cam[4]),np.sin(cam[4]);cp,s_=np.cos(cam[5]),np.sin(cam[5]);fw=np.array([-sp*cp,-s_,-cy*cp]);rt=np.array([cy,0,-sp]);up=np.cross(rt,fw);t=np.array([cam[0],cam[1],cam[7]]);d=p-(t-fw*cam[3]);z=d@fw;return np.array([(d@rt)*cam[3]/z/cam[2]*wh[0]+wh[0]/2,wh[1]/2-(d@up)*cam[3]/z/cam[2]*wh[0]])
def marks(S,cam,wh):
    P=S.P;e={q:proj(S,cam,P.at('eye.'+q),wh) for q in'LR'};m=S.V[:13380];b=BASE[:13380];g=lambda y,z:m[np.argmin(np.abs(b[:,0])*3+np.abs(b[:,1]-y)+np.abs(b[:,2]-z))]
    return dict(eL=e['L'],eR=e['R'],m=proj(S,cam,g(6.71,1.57),wh),n=proj(S,cam,g(7.0,1.62),wh))
def warp(a,c,q,sc,ro): # sample a around c+offset
    H,W_=a.shape[:2];Y,X=np.mgrid[0:H,0:W_].astype('f4');dx,dy=X-(c[0]+q[0]),Y-(c[1]+q[1]);co,si=np.cos(-ro),np.sin(-ro);sx=(dx*co-dy*si)/sc[0]+c[0];sy=(dx*si+dy*co)/sc[1]+c[1]
    x0=np.clip(np.floor(sx).astype(int),0,W_-2);y0=np.clip(np.floor(sy).astype(int),0,H-2);fx=np.clip(sx-x0,0,1)[...,None];fy=np.clip(sy-y0,0,1)[...,None];o=(a[y0,x0]*(1-fx)+a[y0,x0+1]*fx)*(1-fy)+(a[y0+1,x0]*(1-fx)+a[y0+1,x0+1]*fx)*fy;return o,dx,dy
def collage(a,mk,cuts,seed): # the photograph is cut up and put back slightly wrong
    H,W_=a.shape[:2];u=W_/3.6 # pixels per unit
    o=a.copy()
    for i,(part,c) in enumerate(cuts.items()):
        src=c.get('from',part);sc=c.get('s',1.);sc=sc if isinstance(sc,tuple) else (sc,sc);sc=(sc[0]*(-1 if c.get('flip') else 1),sc[1]);off=np.array(c.get('o',(0,0)),'f4')*u;C=mk[src];D=mk[part]
        b,dx,dy=warp(c.get('img',a),C,D-C+off,sc,c.get('r',0));R={'eL':(.31,.215),'eR':(.31,.215),'m':(.42,.21),'n':(.23,.38)}[src];R=(R[0]*c.get('w',1)*abs(sc[0]),R[1]*c.get('h',1)*sc[1])
        th=np.arctan2(dy,dx);r=np.random.RandomState(seed+i);n=r.randint(6,9);kn=np.sort(r.rand(n)*2*np.pi-np.pi);kv=.92+r.rand(n)*.22;e=np.interp(th,np.r_[kn-2*np.pi,kn,kn+2*np.pi],np.r_[kv,kv,kv]);q=(np.abs(dx/(R[0]*u))**2.6+np.abs(dy/(R[1]*u))**2.6)**(1/2.6)/e
        f=c.get('soft',.24);w=(1-smooth(q,1-f,1.))*(a[...,3]>.5)*(b[...,3]>.5);edge=np.exp(-((q-.97)/.05)**2)*(a[...,3]>.5);o[...,:3]*=(1-edge*.13*c.get('edge',1))[...,None]
        o[...,:3]=o[...,:3]*(1-w[...,None])+b[...,:3]*np.array(c.get('g',(1,1,1)))*w[...,None]
    return o
