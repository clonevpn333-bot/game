# Assembles a person out of the CC0 MakeHuman body, skins, hair and clothes, poses them, and hands the scene to tools/trace.c
import numpy as np,json,struct,gzip,os,glob,re,subprocess,hashlib
from PIL import Image,ImageFilter,ImageEnhance
MH=os.environ['MH'];TRACE=os.environ['TRACE'];W=os.environ['WORK'];os.makedirs(W,exist_ok=True)
A=MH+'/a/'
def pack(p):
    b=gzip.open(p).read();n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n]);o=(8+n+3)//4*4;o=min((x for x in range(8+n,8+n+8) if (len(b)-x)>=max(a['offset']+a['length']*{'Uint32Array':4,'Float32Array':4,'Uint8Array':1}[a['type']] for a in h['arrays']) and x%4==0),default=o)
    return h['meta'],{a['name']:np.frombuffer(b,{'Uint32Array':'<u4','Float32Array':'<f4','Uint8Array':'u1'}[a['type']],a['length'],o+a['offset']) for a in h['arrays']}
BM,BA=pack(MH+'/dr/ara3d-data-1.4.0/package/assets/base.pack')
BASE=BA['positions'].reshape(-1,3).astype('f8');FV=BA['faceVerts'].reshape(-1,4).astype(int);FU=BA['faceUVs'].reshape(-1,4).astype(int);UV=BA['uvs'].reshape(-1,2)
BONES=BM['skeleton'] if 'skeleton' in BM else BM['bones'];BN=[b['name'] for b in BONES];BI={n:i for i,n in enumerate(BN)}
WT=np.zeros((len(BASE),len(BN)),'f4')
for i in range(len(BASE)):
    a,b=BA['wOff'][i],BA['wOff'][i+1];np.add.at(WT[i],BA['wBone'][a:b],BA['wVal'][a:b])
WT/=np.maximum(WT.sum(1,keepdims=True),1e-6)
KIDS={i:[j for j,b in enumerate(BONES) if b['parent']==BN[i]] for i in range(len(BN))}
def under(n):
    r=[];s=[BI[n]]
    while s:
        k=s.pop();r.append(k);s+=KIDS[k]
    return r
class _TZ: # one open file per process
    def __init__(s):s.p=None;s.c={}
    def z(s):
        if s.p!=os.getpid():s.f=np.load(MH+'/w/makehuman/data/targets.npz',allow_pickle=True);s.p=os.getpid()
        return s.f
    def __getitem__(s,n):
        if n not in s.c:s.c[n]=s.z()[n]
        return s.c[n]
TZ=_TZ();TN=set(TZ.z().files)
def tgt(v,n,k=1.):
    n='targets/'+n
    if n+'.index' not in TN:raise KeyError(n)
    v[TZ[n+'.index'].astype(int)]+=TZ[n+'.vector'].astype('f8')*(1e-3*k)
# ---- clothes, hair, eyes: a .mhclo is points pinned to the body
def find(n):
    g=[p for p in glob.glob(A+'*/*/*/*.mhclo') if os.path.basename(os.path.dirname(p))==n]
    if not g:raise KeyError(n)
    return g[0]
_c={}
def clo(n):
    if n in _c:return _c[n]
    p=find(n);d=os.path.dirname(p);R=[];K=[];O=[];sc={};dele=[];mode=0;obj=mat=None
    for l in open(p,errors='replace'):
        q=l.split()
        if not q or q[0][0]=='#':continue
        if q[0] in('x_scale','y_scale','z_scale'):sc['xyz'.index(q[0][0])]=(int(q[1]),int(q[2]),float(q[3]))
        elif q[0]=='obj_file':obj=' '.join(q[1:])
        elif q[0]=='material':mat=' '.join(q[1:])
        elif q[0]=='verts':mode=1
        elif q[0]=='weights':mode=0
        elif q[0]=='delete_verts':mode=2
        elif mode==2:
            t=[x for x in q];i=0
            while i<len(t):
                if i+2<len(t) and t[i+1]=='-':dele+=range(int(t[i]),int(t[i+2])+1);i+=3
                else:dele.append(int(t[i]));i+=1
        elif mode==1 and re.match(r'^\d+$',q[0]):
            if len(q)==1:R.append([int(q[0])]*3);K.append([1,0,0]);O.append([0,0,0])
            elif len(q)>=9:R.append([int(x) for x in q[:3]]);K.append([float(x) for x in q[3:6]]);O.append([float(x) for x in q[6:9]])
            elif len(q)>=6:R.append([int(x) for x in q[:3]]);K.append([float(x) for x in q[3:6]]);O.append([0,0,0])
    def fi(x):
        for r,_,f in os.walk(d):
            for y in f:
                if y.lower()==os.path.basename(x).lower():return r+'/'+y
    op=fi(obj) or glob.glob(d+'/*.obj')[0];vt=[];F=[];G=[]
    for l in open(op,errors='replace'):
        if l[:3]=='vt ':q=l.split();vt.append((float(q[1]),float(q[2])))
        elif l[:2]=='f ':
            q=[x.split('/') for x in l.split()[1:]];a=[int(x[0])-1 for x in q];b=[int(x[1])-1 if len(x)>1 and x[1] else 0 for x in q]
            for i in range(1,len(a)-1):F.append((a[0],a[i],a[i+1]));G.append((b[0],b[i],b[i+1]))
    mp=(fi(mat) if mat else None) or (glob.glob(d+'/*.mhmat') or [None])[0];dif=None
    if mp:
        for l in open(mp,errors='replace'):
            if l.strip().lower().startswith('diffusetexture'):dif=fi(l.strip().split(None,1)[1].replace('\\','/'))
    if not dif:dif=([x for x in glob.glob(d+'/*.png')+glob.glob(d+'/*.jpg') if 'norm' not in x.lower() and '_ao' not in x.lower() and 'spec' not in x.lower()] or [None])[0]
    if not vt:vt=[(0,0)]
    F=np.array(F);nv=len(R);r=dict(R=np.array(R),K=np.array(K),O=np.array(O),sc=sc,dele=[x for x in dele if x<len(BASE)],F=F,G=np.array(G),uv=np.array(vt),dif=dif,n=n)
    assert F.max()<nv,(n,F.max(),nv);_c[n]=r;return r
def fit(c,v):
    s=np.ones(3)
    for a,(i,j,k) in c['sc'].items():s[a]=abs(v[i,a]-v[j,a])/k
    p=(v[c['R']]*c['K'][:,:,None]).sum(1)+c['O']*s
    k=np.clip(c['K'],0,None);k=k/np.maximum(k.sum(1,keepdims=True),1e-6);return p,(WT[c['R']]*k[:,:,None]).sum(1)
def skin(n):
    if '/' in n:return A+n
    g=glob.glob(A+f'*/skins/{n}/*.*');g=[x for x in g if x.lower().endswith(('.png','.jpg')) and 'NRM' not in x and 'SPEC' not in x];return g[0]
# ---- textures land on disk as raw RGBA so the tracer can map them
_rw={}
def raw(im):
    if id(im) in _rw and _rw[id(im)][0] is im and os.path.exists(_rw[id(im)][1][0]):os.utime(_rw[id(im)][1][0]);return _rw[id(im)][1]
    r=raw_(im)
    if len(_rw)>40:_rw.clear()
    _rw[id(im)]=(im,r);return r
def raw_(im):
    im=im.convert('RGBA');b=im.tobytes();p=f'{W}/tx_{hashlib.md5(b).hexdigest()[:16]}_{im.size[0]}x{im.size[1]}.raw'
    if os.path.exists(p):os.utime(p)
    else:open(p+f'.{os.getpid()}','wb').write(b);os.replace(p+f'.{os.getpid()}',p)
    return p,im.size
def rgb(h):return np.array([int(h[i:i+2],16) for i in(0,2,4)])/255.
def lin(h):return rgb(h)**2
def dye(im,h,keep=.0,gain=1.):
    a=np.asarray(im.convert('RGBA')).astype('f4');l=(a[...,:3]*[.3,.59,.11]).sum(-1);m=a[...,3]>40;me=np.median(l[m]) if m.any() else 128
    k=np.clip(l/max(me,8),0,2.6)[...,None];c=rgb(h)[None,None]*255*k*gain;a[...,:3]=np.clip(c*(1-keep)+a[...,:3]*keep,0,255);return Image.fromarray(a.astype('u1'),'RGBA')
def fixalpha(im): # hair colour bleeds to black at its edges
    a=np.asarray(im.convert('RGBA')).copy();m=a[...,3]>60
    if m.any():
        me=a[m][:,:3].mean(0);b=a.astype('f4');k=np.clip(b[...,3:]/90,0,1);b[...,:3]=b[...,:3]*k+me*(1-k);b[...,3]=a[...,3];a=b.astype('u1')
    return Image.fromarray(a,'RGBA')
def rot(ax,t):
    ax=np.array(ax,'f8');ax/=np.linalg.norm(ax);x,y,z=ax;c,s=np.cos(t),np.sin(t);C=1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
def between(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);x=np.cross(a,b);s=np.linalg.norm(x)
    return np.eye(3) if s<1e-6 else rot(x,np.arctan2(s,a@b))
class Person:
    def __init__(s,**k):s.k=k;s.shape()
    def shape(s):
        k=s.k;v=BASE.copy();g=k.get('sex',1.);age=k.get('age',.5) # .1875 child .5 young 1 old
        ages={}
        if age<.1875:ages={'baby':1-age/.1875,'child':age/.1875}
        elif age<.5:q=(age-.1875)/.3125;ages={'child':1-q,'young':q}
        else:q=(age-.5)*2;ages={'young':1-q,'old':q}
        def tri(x,n):
            return {n[0]:max(0,1-2*x),n[1]:1-abs(2*x-1),n[2]:max(0,2*x-1)}
        mu=tri(k.get('mus',.5),('minmuscle','averagemuscle','maxmuscle'));wt=tri(k.get('wt',.5),('minweight','averageweight','maxweight'));h=k.get('h',.5);race=k.get('race',{'caucasian':1.})
        for gn,gw in(('female',1-g),('male',g)):
            for an,aw in ages.items():
                if gw*aw<1e-4:continue
                for r,rw in race.items():tgt(v,f'macrodetails/{r}-{gn}-{an}',gw*aw*rw)
                for mn,mw in mu.items():
                    for wn,ww in wt.items():
                        q=gw*aw*mw*ww
                        if q<1e-4:continue
                        tgt(v,f'macrodetails/universal-{gn}-{an}-{mn}-{wn}',q);hn='maxheight' if h>.5 else 'minheight'
                        if abs(h-.5)>.01:tgt(v,f'macrodetails/height/{gn}-{an}-{mn}-{wn}-{hn}',q*abs(h-.5)*2)
        for n,w in k.get('t',{}).items():
            for m in([n.replace('*','l'),n.replace('*','r')] if '*' in n else [n]):tgt(v,m,w)
        s.race=max(race,key=race.get);s.v0=v
    def expr(s,e):
        v=s.v0.copy()
        for n,w in e.items():
            for m in([n.replace('*','left'),n.replace('*','right')] if '*' in n else [n]):tgt(v,f'expression/units/{s.race}/{m}',w)
        return v
    def joints(s,v):return {n:v[i].mean(0) for n,i in BM['joints'].items()}
    def pose(s,v,P):
        J=s.joints(v);R=[np.eye(3)]*len(BN);T=[np.zeros(3)]*len(BN);M=np.tile(np.eye(4),(len(BN),1,1))
        def ap(names,r,c):
            m=np.eye(4);m[:3,:3]=r;m[:3,3]=c-r@c
            for i in names:M[i]=m@M[i]
        def at(n):b=BONES[BI[n]];p=J[b['head']];return (M[BI[n]]@np.append(p,1))[:3]
        def tail(n):b=BONES[BI[n]];p=J[b['tail']];return (M[BI[n]]@np.append(p,1))[:3]
        def turn(n,ax,a):ap(under(n),rot(ax,a),at(n))
        for sd,sg in(('L',1),('R',-1)):
            if P.get('legs'):turn('upperleg01.'+sd,(0,0,1),-sg*P['legs']);turn('foot.'+sd,(0,0,1),sg*P['legs'])
        hs=P.get('headscale',1.10);H=under('neck02')
        ln=P.get('lean',0)
        if ln:turn('spine03',(1,0,0),ln*.5);turn('spine01',(1,0,0),ln*.6);turn('neck01',(1,0,0),-ln*.7)
        if P.get('sway'):turn('spine03',(0,0,1),P['sway'])
        top=at('head')[1];sh=at('clavicle.L')[1];C=J['spine01____head'];
        for sd,sg in(('L',1),('R',-1)):
            if P.get('shrug'):turn('clavicle.'+sd,(0,0,1),sg*P['shrug'])
            tg=P.get('wr'+sd);a=at('upperarm01.'+sd);e=at('lowerarm01.'+sd);w=at('wrist.'+sd);l1=np.linalg.norm(e-a);l2=np.linalg.norm(w-e);L=l1+l2
            t=np.array(tg if tg is not None else (.32*sg*0+.30,-.955,.10),'f8');t=np.array([sg*t[0],t[1],t[2]])*L+a if tg is None or not P.get('abs') else t
            pole=np.array(P.get('pole',(.55,-.2,-1.)),'f8')*[sg,1,1];d=t-a;D=min(np.linalg.norm(d),L*.995);d/=np.linalg.norm(d);co=(l1*l1+D*D-l2*l2)/(2*l1*D);co=np.clip(co,-1,1);pp=pole-d*(pole@d);pp/=np.linalg.norm(pp);el=a+d*l1*co+pp*l1*np.sqrt(1-co*co)
            ap(under('upperarm01.'+sd),between(e-a,el-a),a);e=at('lowerarm01.'+sd);w=at('wrist.'+sd);ap(under('lowerarm01.'+sd),between(w-e,a+d*D-e),e)
            f=(at('lowerarm01.'+sd)-at('wrist.'+sd));tw=P.get('twist',.0)
            if tw:turn('lowerarm02.'+sd,-f,sg*tw)
            for ax,an in P.get('hand'+sd,P.get('hand',[])):turn('wrist.'+sd,np.array(ax,'f8')*[1,1,1],an*(sg if ax[1] or ax[2] else 1))
            cu=P.get('curl',.35)
            for fg in range(1,6):
                for j in(1,2,3):
                    n=f'finger{fg}-{j}.{sd}'
                    if fg==1:turn(n,np.cross(tail(n)-at(n),at('finger5-1.'+sd)-at('finger2-1.'+sd)),-cu*.25);continue
                    ax=at('finger5-1.'+sd)-at('finger2-1.'+sd);turn(n,ax,cu*(.8 if j==1 else 1.)*sg*(1+.08*(fg-2)))
        for ax,a in P.get('head',[]):turn('neck02',ax,a*.4);turn('head',ax,a*.6)
        c=at('neck02');m=np.eye(4);m[:3,:3]*=hs;m[:3,3]=c*(1-hs)
        for i in H:M[i]=m@M[i]
        s.M=M;s.neck=(M[BI['neck03']]@np.append(J['neck03____head'],1))[:3];s.J=J;s.at=at;s.tail=tail
        return M
    def lbs(s,p,w):m=np.tensordot(w,s.M,1);return (m[:,:3,:3]@p[:,:,None])[:,:,0]+m[:,:3,3]
def vnorm(p,F):
    n=np.zeros_like(p);f=np.cross(p[F[:,1]]-p[F[:,0]],p[F[:,2]]-p[F[:,0]])
    for i in range(3):np.add.at(n,F[:,i],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
class Scene:
    def __init__(s):s.m=[];s.t=[]
    def mat(s,ty,im=None,col=(1,1,1),bump=0,spec=.5,rough=.4,cut=0):
        p,(w,h)=raw(im) if im is not None else('',(1,1));s.m.append(struct.pack('<4i8f',ty,0,w,h,*col,bump,spec,rough,cut,0)+struct.pack('<i',len(p))+p.encode());return len(s.m)-1
    def mesh(s,p,F,uv,G,m,n=None):
        n=vnorm(p,F) if n is None else n;a=np.zeros((len(F),25),'<f4');a[:,:9]=p[F].reshape(-1,9);a[:,9:18]=n[F].reshape(-1,9);a[:,18:24]=uv[G].reshape(-1,6);b=a.view('<i4');b[:,24]=m;s.t.append(a)
    def render(s,cam,lights,amb,wh,spp):
        a=np.concatenate(s.t);p=f'{W}/s{os.getpid()}';f=open(p+'.in','wb');f.write(struct.pack('<12f',*(list(cam)+[0]*12)[:12]));f.write(struct.pack('<i',len(lights)))
        for d,c,z in lights:f.write(struct.pack('<7f',*d,*c,z))
        f.write(struct.pack('<6f',*amb[0],*amb[1]));f.write(struct.pack('<i',len(s.m)));[f.write(x) for x in s.m];f.write(struct.pack('<i',len(a)));f.write(a.tobytes());f.close()
        subprocess.run([TRACE,p+'.in',p+'.out',str(wh[0]),str(wh[1]),str(spp)],check=True);o=np.fromfile(p+'.out','<f4').reshape(wh[1],wh[0],4);os.remove(p+'.in');os.remove(p+'.out');return o
BODYF=np.concatenate([FV[:,[0,1,2]],FV[:,[0,2,3]]]);BODYG=np.concatenate([FU[:,[0,1,2]],FU[:,[0,2,3]]])
print('assembler ready',len(BASE),len(BN),len(FV)) if __name__=='__main__' else None
