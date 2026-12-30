# usage: MH=.. TRACE=.. WORK=.. bake.py <outdir> [quality 1|0] [names]  -> every photograph the game uses
from shoot import *
from cast import C
import multiprocessing as mp,time
O=sys.argv[1] if len(sys.argv)>1 else 'art/out';Q=int(sys.argv[2]) if len(sys.argv)>2 else 1;os.makedirs(O,exist_ok=True)
POSE['mouth']=dict(wrL=(-.31,.25,.46),wrR=(-.30,-.52,.32),pole=(.9,-1.,.1),curl=.5)
CK=[((-.42,.62,1.),(1.42,1.37,1.26),.07),((1.,.2,-.5),(.2,.5,.47),.3)];FLASH=[((.05,.12,1.),(1.15,1.12,1.04),.05)]
def save(a,n,q,exp=1.,grain=.035,seed=1):
    c=tone(a,exp);al=a[...,3];r=np.random.RandomState(seed);g=r.randn(*al.shape)*grain;c=c+g[...,None]*(.4+.6*c);l=(c*[.3,.59,.11]).sum(-1,keepdims=True);c=c+(c-.45)*.16*np.clip(l*2,0,1) # printed, not rendered
    al=np.clip((al-.3)*2.2,0,1);b=(np.dstack([np.clip(c,0,1),al])*255).astype('u1');b[al<=0]=0;Image.fromarray(b,'RGBA').save(f'{O}/{n}.webp',quality=q,alpha_quality=70,method=6)
def body_scale(S):e=eyemid(S,S.P);f=S.V[:13380,1].min();return (e[1]-f)/14.2,e,f
def one(id):
    t=time.time();k=dict(C[id]);sp=(16 if Q else 4);k['_P']=Person(**k);pl=id[0]=='p' and id[1:].isdigit()
    ex=['n','t','c','s','f','g','m','z']
    if id=='soldier':ex=['n']
    elif id=='landlord':ex=['n','t','g','c']
    elif pl:ex=['n','t','c','f','z']
    elif 'harrow' in id:ex=['n','t','f']
    mk0=None;sd=zlib.crc32(id.encode())%999
    for e in ex:
        S=build(k,'c' if e=='z' else e,pose=None);u,ey,ft=body_scale(S);wh=(384,384);cam=(S.P.neck[0]*0+0,ey[1]-.1*u*0-.0,3.5*u,60,0,0,0,ey[2]);cam=(0,ey[1],3.5*u,60,0,0,0,ey[2]) # quad centre = y .1, eyes on it
        # the head goes over the body: whatever cloth is in front of the neck has to be a hole
        H=build(k,'c' if e=='z' else e,hide=('clothes',));cutneck(H);a=H.render(cam,CK,AMB,wh,sp);mk=marks(S,cam,wh)
        if id!='soldier':
            if e=='z':a=blank(a,mk,sd)
            else:a=collage(a,mk,k['cut'],sd)
        save(a,f'{id}_{e}',66,seed=sd)
    S=build(k,'n');u,ey,ft=body_scale(S);h=(448,904);cy=ey[1]-7.1*u;B=build(k,'n',hide=('hair','eyes'));cutneck(B,1);B.t=[x for x in B.t];a=B.render((0,cy,7.4*u,150,0,.0,0,0),CK,AMB,h,sp if Q else 4);save(a,id+'_b',62,seed=sd)
    if id not in('soldier','landlord','harrow','mrsharrow'):
        a=S.render((0,ey[1]-6.3*u,7.4*u,150,np.pi,0,0,0),[((.42,.62,-1.),(1.9,1.84,1.7),.07),((-1.,.2,.5),(.2,.5,.47),.3)],AMB,(448,1000),sp if Q else 4);save(a,id+'_k',60,seed=sd)
        if not pl:close(id,k,sp,sd)
    for f in glob.glob(W+'/tx_*'):
        try:
            if time.time()-os.path.getmtime(f)>200:os.remove(f)
        except OSError:pass
    return id,time.time()-t
def cutneck(S,body=0): # scissors along the collar line
    ny=S.P.neck[1];
    for i,a in enumerate(S.t):
        m=a.view('<i4')[:,24];ty=np.array([struct.unpack('<i',q[:4])[0] for q in S.m])[m];y=a[:,[1,4,7]].min(1);z=a[:,[2,5,8]].mean(1);x=np.abs(a[:,[0,3,6]].mean(1));sk=(ty==0)
        S.t[i]=a[~(sk&(y>ny+.05)&(x<1.25))] if body else a[~(sk&((y<ny-.55-.25*np.clip(z-S.P.neck[2],-1,1))|(x>1.35)))]
def blank(a,mk,seed): # a face that hasn't been filled in: the skin of the cheeks and forehead, all the way across
    o=a.copy();h,w=a.shape[:2];Y,X=np.mgrid[0:h,0:w].astype('f4');c=(mk['eL']+mk['eR'])/2*.45+mk['m']*.55;u=w/3.5;q=np.sqrt(((X-c[0])/(.60*u))**2+((Y-c[1]+.02*u)/(.80*u))**2);m=(a[...,3]>.9);W=(1-smooth(q,.72,1.02))*m
    ks=[c+np.array(p)*u for p in((-.52,.12),(.52,.12),(0,-.62),(-.3,.62),(.3,.62),(-.45,-.45),(.45,-.45))];s=np.zeros((h,w,3));t=np.zeros((h,w,1))
    for p in ks:
        x,y=np.clip(p.astype(int),6,w-7);col=np.median(a[y-6:y+7,x-6:x+7,:3].reshape(-1,3),0);d=1/(((X-p[0])**2+(Y-p[1])**2)/(u*u)+.05)[...,None];s+=col*d;t+=d
    f=s/t*(1+nzmap(h,w,seed,10)[...,None]*.16+nzmap(h,w,seed+1,3)[...,None]*.10)*(1-.35*np.exp(-(((X-mk['eL'][0])/(.2*u))**2+((Y-mk['eL'][1])/(.12*u))**2))-.35*np.exp(-(((X-mk['eR'][0])/(.2*u))**2+((Y-mk['eR'][1])/(.12*u))**2))-.2*np.exp(-(((X-mk['m'][0])/(.28*u))**2+((Y-mk['m'][1])/(.05*u))**2)))[...,None]
    o[...,:3]=a[...,:3]*(1-W[...,None])+f*W[...,None];return o
def close(id,k,sp,sd):
    wh=(420,315);k=dict(k);k['hat']=[]
    # the mouth, by torch
    for i,(tw,ex) in enumerate(((k.get('teeth','teeth_base'),{}),('teeth_shape01',dict(tooth='e8e0cc')),('teeth_shape03',dict(tooth='e6dec6',rows=1)))):
        q=dict(k,teeth=tw,**ex);q['X']={'m':dict(e={'mouth-open':.75,'mouth-parling':.55,'mouth-upward-retraction':.45,'mouth-part-later':.35})}
        S=build(q,'m')
        if ex.get('rows'):extrateeth(S,q)
        m=S.V[:13380][np.argmin(((BASE[:13380]-[0,6.70,1.5])**2).sum(1))];a=S.render((m[0],m[1]-.12,1.25,14,0,.04,0,m[2]),FLASH,AMB,wh,sp);save(a,f'{id}_m{i}',62,1.05,.05,sd)
    for i,pu in enumerate((.85,-.75,(.85,-.6))):
        q=dict(k);q['X']={'n':dict(pup=pu,e={'eye-*-opened-up':.55})};S=build(q,'n');e=eyemid(S,S.P);a=S.render((0,e[1]-.02,1.75,16,0,0,0,e[2]),FLASH,AMB,wh,sp);save(a,f'{id}_e{i}',62,1.05,.05,sd)
    for i,T in enumerate(({},{'armslegs/*-hand-fingers-length-incr':.9,'armslegs/*-hand-fingers-diameter-decr':.6},{'armslegs/*-hand-fingers-length-incr':1.9,'armslegs/*-hand-fingers-diameter-decr':1.})):
        q=dict(k);q.pop('_P',0);t=dict(k['t']);t.update(T);q['t']=t
        if i:
            im=np.asarray(S.P.skin_).copy();q['_skin']=nailless(im,i)
        # held out, palms down, under the light
        S=build(q,'n',pose=dict(wrL=(-.30,-.34,.62),wrR=(-.30,-.34,.62),pole=(1.,-1.,-.2),curl=.10 if i<2 else .02,hand=[],twist=1.25,abs=0));a0=(S.P.at('finger3-1.L')+S.P.at('finger3-1.R'))/2;S.t=[x[(x[:,[2,5,8]].min(1)>a0[2]-2.9)] for x in S.t];a=S.render((a0[0],a0[1],4.1,24,0,.95,0,a0[2]+.05),FLASH,AMB,wh,sp);save(a,f'{id}_h{i}',62,1.,.05,sd)
_nail=None
def nailless(im,i):
    global _nail
    N=im.shape[0]
    if _nail is None: # nails: texels at the finger tips on the back of the hand
        w=WT[:, [BI[f'finger{f}-3.{s}'] for f in range(1,6) for s in'LR']].max(1);W=Image.new('L',(1024,1024));from PIL import ImageDraw;d=ImageDraw.Draw(W);NB=vnorm(BASE,BODYF)
        for f,g in zip(BODYF,BODYG):
            if w[f].min()>.5:d.polygon([(UV[j,0]*1024,1024-UV[j,1]*1024) for j in g],fill=255)
        _nail=np.asarray(W.resize((N,N)).filter(ImageFilter.GaussianBlur(3))).astype('f4')/255
    b=np.asarray(Image.fromarray(im).filter(ImageFilter.GaussianBlur(26 if i==2 else 7))).astype('f4');w=_nail[...,None]*(1. if i==2 else .7);return Image.fromarray((im*(1-w)+b*w*(1.02 if i==2 else 1.06)).clip(0,255).astype('u1'))
def extrateeth(S,k): # another row, behind the first
    for a,q in list(zip(S.t,range(len(S.t)))):
        m=a.view('<i4')[:,24]
        ty=[struct.unpack('<i',x[:4])[0] for x in S.m]
        if ty[m[0]]==4 and len(a)>4000:
            for d,s in((.13,.86),(.26,.72)):
                b=a.copy();c=a[:,:9].reshape(-1,3).mean(0);p=(b[:,:9].reshape(-1,3)-c)*[s,1.02,s]+c+[0,.012,-d];b[:,:9]=p.reshape(-1,9);b.view('<i4')[:,24]=m;S.t.append(b)
            break
if __name__=='__main__':
    names=sys.argv[3:] or [n for n in C if not os.path.exists(f'{O}/{n}_h2.webp')]
    with mp.Pool(4,maxtasksperchild=2) as p:
        for i,t in p.imap_unordered(one,names,1):print(i,round(t),flush=True)
