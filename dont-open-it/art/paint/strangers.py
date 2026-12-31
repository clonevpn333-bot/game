# The people who knock. Each one is a different wrong skeleton with the clothes, skin and hair that go with it; the drawing itself is in people_paint.py
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from under import *
_T={}
def tex(n):
    if n not in _T:_T[n]=np.asarray(Image.open(clo(n)['dif']).convert('RGB')).astype('f4')
    return _T[n]
def split(n,at,rule): # one garment that is really a jacket, a shirt and a tie: told apart by the colour it was dyed
    def f(s,out):
        for j,(V,F,U,i) in enumerate(list(out)):
            if i!=at:continue
            C=clo(n);T=tex(n);h,w=T.shape[:2];F0=C['F'];u=C['uv'][C['G']].mean(1);c=T[np.clip(((1-u[:,1]%1)*h).astype(int),0,h-1),np.clip((u[:,0]%1*w).astype(int),0,w-1)]
            ids=rule(c,V[F0].mean(1),fit(C,BASE)[0][F0].mean(1));first=1
            for q in np.unique(ids):
                k=F0[ids==q]
                if first:out[j]=(V,k,U,int(q));first=0
                else:out.append((V,k,U,int(q)));s.ow.append(s.ow[j])
            return
    return f
def apron(y1,y0,w1,w0,i=10,gap=.10): # a sheet hung on the front of him
    def f(s,out):
        nx,ny=26,60;B=np.concatenate([o[0] for o in out if o[3] in(3,4,5)]+[s.V[:13380]]);W=np.concatenate([w for o,w in zip(out,s.ow) if o[3] in(3,4,5)]+[WT[:13380]]);B_=B[(B[:,2]>-.3)];W=W[(B[:,2]>-.3)];P=[];Z=np.zeros((ny,nx),'f4')
        for a in range(ny):
            for b in range(nx):
                y=y1+(y0-y1)*a/(ny-1);w=np.interp(a/(ny-1),[0,.22,.30,1],[w1,w1*1.05,w0*.95,w0]);x=(b/(nx-1)*2-1)*w;k=(np.abs(B_[:,0]-x)<.22)&(np.abs(B_[:,1]-y)<.3);Z[a,b]=B_[k,2].max() if k.any() else -1;P.append((x,y))
        for a in range(1,ny):Z[a]=np.maximum(Z[a],Z[a-1]-.035)
        Z=cv2.GaussianBlur(Z,(0,0),2.2);r=np.linspace(0,1,ny)[:,None];Z+=gap+np.sin(np.linspace(0,1,nx)*17+r*2)*.10*np.clip(r-.4,0,1);P=np.column_stack([np.array(P),Z.ravel()]);F=[]
        for a in range(ny-1):
            for b in range(nx-1):q=a*nx+b;F+=[(q,q+nx,q+1),(q+1,q+nx,q+nx+1)]
        F=np.array(F);wt=np.zeros((len(P),len(BN)));
        for j,p in enumerate(P):wt[j,BI['spine03' if p[1]>3 else 'spine05' if p[1]>.5 else 'root']]=1
        out.append((P,F,P.copy(),i));s.ow.append(wt)
    return f
def many(*f):
    def g(s,out):
        for q in f:q(s,out)
    return g
EYES=((.36,7.27,1.2),(-.36,7.27,1.2))
def pair(c,r,d):return[((c[0],c[1],c[2]),r,d),((-c[0],c[1],c[2]),r,(-d[0],d[1],d[2]))]
arms=lambda u,l:[('upperarm01.*',u),('upperarm02.*',u),('lowerarm01.*',l),('lowerarm02.*',l)]
legs=lambda u,l:[('upperleg01.*',u),('upperleg02.*',u),('lowerleg01.*',l),('lowerleg02.*',l)]
neck=lambda a:[('neck01',a),('neck02',a),('neck03',a)]
S={}
# taught piano for forty years. all neck and eyelids, and somebody else's teeth
S['wren']=dict(sex=0.,age=1.,mus=.15,wt=.12,h=.35,longlip=.10,t={'head/head-scale-vert-incr':.25,'head/head-diamond':.6,'eyes/*-eye-scale-incr':1.,'eyes/*-eye-bag-incr':.6,'nose/nose-scale-horiz-decr':.7,'nose/nose-hump-incr':.8,'nose/nose-scale-vert-incr':.5,'mouth/mouth-scale-horiz-decr':.7,'cheek/*-cheek-volume-decr':1.,'chin/chin-width-decr':.8,'neck/neck-double-incr':.4},
 push=[*pair((.36,7.35,1.1),(.30,.26,.6),(.09,.02,0)),((0,6.35,.8),(.5,.3,.7),(0,.05,-.04))],
 bones=[*neck(1.75),*arms(1.05,1.35),*legs(.86,.82),('spine03',1.1),('clavicle.*',.62),('shoulder01.*',.7),('finger2-1.*',1.35),('finger3-1.*',1.4),('finger4-1.*',1.35),('finger5-1.*',1.3)],
 girth=[*neck(.72),*arms(.72,.72),('spine01',1.05),('spine03',.98)],teeth=1,wear=[('donitz_monk_robe',3,.05),('toigo_ankle_boots_female',6,0)],drape={3:14},pz=dict(headscale=1.30,curl=.30,legs=.0,lean=.22,shrug=-.18,wrL=(.02,-.80,0.23),wrR=(.02,-.82,0.23),head=[((0,0,1),.07)]))
# sells shoes. there is far too much of him above the eyes and below the mouth, and he hasn't sat down since Tuesday
S['dennis']=dict(sex=1.,age=.58,mus=.25,wt=.22,h=.8,longlip=.08,t={'head/head-scale-vert-incr':1.,'head/head-scale-horiz-decr':.8,'head/head-rectangular':.6,'eyes/*-eye-scale-decr':.7,'eyes/*-eye-trans-in':.8,'nose/nose-scale-horiz-decr':.6,'nose/nose-scale-vert-incr':.7,'chin/chin-height-incr':1.,'chin/chin-prominent-decr':.8,'ears/*-ear-scale-incr':.9,'ears/*-ear-wing-incr':1.,'mouth/mouth-scale-horiz-decr':.35,'mouth/mouth-upperlip-volume-decr':.6},
 push=[((0,8.3,.2),(.8,.6,1.2),(0,.18,0)),((0,6.2,.8),(.6,.35,.8),(0,-.16,-.05))],
 bones=[*neck(1.35),*arms(1.15,1.45),*legs(1.12,1.22),('spine03',.86),('spine02',.9),('clavicle.*',.60),('shoulder01.*',.6)],girth=[*neck(.78),*arms(.74,.74),*[(a,.80) for a,_ in legs(1,1)],('spine02',.9),('spine03',.90),('spine04',.92)],
 teeth=1,wear=[('male_casualsuit02',3,.05),('shoes01',6,0)],drape={3:4},pz=dict(headscale=1.22,curl=.55,legs=.03,lean=.10,shrug=.16,wrL=(.05,-.98,0.12),wrR=(.05,-.98,0.14),head=[((1,0,0),.08)]))
# butcher. the face is a small thing in the middle of a wide thing
S['mirek']=dict(sex=1.,age=.70,mus=.85,wt=.95,h=.45,longlip=.05,t={'head/head-square':.9,'head/head-scale-horiz-incr':1.,'head/head-scale-vert-decr':.6,'head/head-fat-incr':.8,'eyes/*-eye-scale-decr':.8,'eyes/*-eye-trans-in':.55,'nose/nose-volume-incr':.9,'nose/nose-scale-vert-decr':.4,'nose/nose-flaring-incr':.8,'mouth/mouth-scale-horiz-decr':.3,'mouth/mouth-lowerlip-volume-incr':.8,'chin/chin-width-incr':1.,'cheek/*-cheek-volume-incr':1.,'neck/neck-double-incr':1.},
 push=[*pair((.95,6.6,.5),(.5,.55,.8),(.16,-.08,.05)),((0,7.62,1.2),(.7,.16,.7),(0,-.05,.07))],
 bones=[*neck(.62),*arms(.95,1.22),*legs(.74,.70),('clavicle.*',1.05),('spine02',1.05)],girth=[*neck(1.25),('upperarm01.*',1.12),('upperarm02.*',1.10),('lowerarm01.*',1.45),('lowerarm02.*',1.40),('wrist.*',1.25),('spine03',1.12),('spine04',1.12),('spine05',1.08)],
 teeth=1,wear=[('elvs_crude_t-shirt_male',3,.05),('toigo_wool_pants',5,.10),('shoes03',6,0)],drape={3:6,5:12},bare=1,chest=4.7,extra=apron(4.5,-3.7,.95,2.05),pz=dict(headscale=1.24,curl=.75,legs=.10,lean=.12,shrug=.06,wrL=(.28,-.90,0.26),wrR=(.30,-.90,0.22),head=[((1,0,0),-.02),((0,0,1),.05)]))
# a swimmer. shoulders like a door, eyes out at the corners, hair that hasn't dried in three days
S['lena']=dict(sex=.12,age=.52,mus=.70,wt=.38,h=.62,t={'head/head-invertedtriangular':.8,'head/head-scale-horiz-incr':.25,'eyes/*-eye-scale-incr':.55,'eyes/*-eye-trans-out':1.,'nose/nose-scale-vert-decr':.35,'nose/nose-scale-horiz-incr':.25,'nose/nose-base-up':.6,'mouth/mouth-scale-horiz-incr':.55,'mouth/mouth-upperlip-volume-decr':.5,'chin/chin-height-decr':.7,'chin/chin-width-decr':.5},
 push=[*pair((.40,7.3,1.1),(.3,.28,.6),(.11,.02,-.04)),((0,7.05,1.4),(.25,.3,.5),(0,0,-.10))],
 bones=[*neck(1.25),*arms(1.15,1.25),*legs(.95,.92),('clavicle.*',1.28),('shoulder01.*',1.2)],girth=[('neck01',1.05),*arms(1.0,.95),('spine01',1.12),('spine02',1.10),('spine05',.9)],teeth=1,
 bare=1,chest=4.9,wear=[('toigo_basic_tucked_t-shirt',3,.07),('toigo_wool_pants',5,.08),('shoes02',6,0)],drape={3:8,5:10},pz=dict(headscale=1.24,curl=.25,legs=.02,lean=.10,shrug=-.06,wrL=(.20,-.97,0.10),wrR=(.20,-.97,0.10),head=[((1,0,0),.05),((0,0,1),-.08)]))
# undertaker. dressed four thousand people and looks like the one who got away
S['percy']=dict(sex=1.,age=.86,mus=.15,wt=.10,h=.75,longlip=.36,t={'head/head-scale-vert-incr':.6,'head/head-oval':.5,'head/head-scale-horiz-decr':.3,'eyes/*-eye-push1-in':.8,'eyes/*-eye-bag-incr':.8,'cheek/*-cheek-bones-incr':1.,'cheek/*-cheek-volume-decr':1.,'cheek/*-cheek-inner-decr':.6,'nose/nose-scale-vert-incr':.8,'nose/nose-hump-incr':.6,'nose/nose-width1-decr':.5,'mouth/mouth-scale-horiz-incr':.5,'mouth/mouth-upperlip-volume-decr':1.,'mouth/mouth-lowerlip-volume-decr':.7,'chin/chin-width-incr':.4},
 push=[*pair((.62,6.75,.8),(.24,.35,.5),(-.09,0,-.10)),*pair((.75,7.6,.7),(.25,.3,.6),(-.05,0,-.05))],
 bones=[*neck(1.5),*arms(1.28,1.5),*legs(1.04,1.05),('clavicle.*',.72),('shoulder01.*',.8),('finger2-1.*',1.4),('finger3-1.*',1.5),('finger4-1.*',1.4),('finger2-2.*',1.2),('finger3-2.*',1.25),('finger4-2.*',1.2)],girth=[*neck(.72),*arms(.86,.86),('spine02',1.0),('spine05',.92)],teeth=1,
 wear=[('male_elegantsuit01',3,.05),('shoes01',6,0)],drape={3:3},pz=dict(headscale=1.30,curl=.18,legs=.0,lean=.16,shrug=-.12,wrL=(.02,-.84,0.23),wrR=(.02,-.86,0.23),head=[((1,0,0),.06),((0,0,1),.03)]))
# a nurse. one eye sits higher than the other, and neither of them has been closed since the ward went quiet
S['ada']=dict(sex=0.,age=.66,mus=.4,wt=.72,h=.42,race={'african':1.},t={'head/head-round':.7,'head/head-scale-horiz-incr':.4,'eyes/*-eye-scale-incr':.6,'eyes/*-eye-bag-incr':1.,'nose/nose-scale-horiz-incr':.35,'nose/nose-scale-vert-decr':.3,'mouth/mouth-scale-horiz-decr':.25,'mouth/mouth-lowerlip-volume-incr':.35,'cheek/*-cheek-volume-incr':.8,'chin/chin-height-decr':.6,'neck/neck-double-incr':.6},
 push=[((.40,7.3,1.1),(.34,.30,.7),(.02,.11,0)),((-.40,7.3,1.1),(.34,.30,.7),(-.02,-.06,0)),((0,8.4,.1),(.9,.5,1.2),(0,.10,0))],
 bones=[*neck(1.1),*arms(1.05,1.2),*legs(.82,.78),('clavicle.*',.85)],girth=[*neck(.92),('spine04',1.05)],teeth=1,mended=1,hem=(.04,.5),wear=[('toigo_fisherman_sweater',3,.10),('toigo_wool_pants',5,.10),('shoes02',6,0)],drape={3:30,5:12},pz=dict(headscale=1.27,curl=.40,legs=.02,lean=.12,shrug=-.12,wrL=(.12,-.97,0.14),wrR=(.12,-.97,0.14),head=[((0,0,1),.05)]))
if __name__=='__main__':
    from multiprocessing import Pool
    def look(m):d=np.clip((m['n']@m['key']),0,1)*m['lit']*.8+.25;d*=1-m['ao']*.5;c=np.array([[60,60,60],[255,220,190],[255,255,255],[200,120,120],[230,230,200],[130,130,200],[120,90,60],[90,20,20],[255,255,220],[200,100,60],[240,240,240],[160,60,160]],'f4')[np.clip(m['id'],0,11)];return np.where(m['ok'][...,None],d[...,None]*c,30).clip(0,255).astype('u1')
    def one(n):
        try:
            s=Sitter(S[n]);s.mesh();J=s.JW;e=(J['eye.L____head']+J['eye.R____head'])/2;lo=min(o[0][:,1].min() for o in s.out if o[3]!=1);hi=s.V[:13380,1].max();fr=((0,(lo+hi)/2,0),(hi-lo)*1.04);b=np.hstack([look(s.maps(*fr,300,620,yaw=y)) for y in(0,-1.2)]);h=np.hstack([look(s.maps((e[0],e[1]-.42,0),5.3,620,620,yaw=y)) for y in(0,-.785)]);print(n,'lo',round(lo,2),'hi',round(hi,2),'eye',e.round(2),'neck',[J[f'neck0{i}____head'].round(2).tolist() for i in(1,2,3)],flush=True);r=np.hstack([b,h]);cv2.putText(r,n,(8,30),0,1,(255,255,0),2);return r[...,::-1]
        except Exception as x:
            import traceback;traceback.print_exc();return None
    N=sys.argv[2:] or list(S)
    with Pool(4) as p:R=[r for r in p.map(one,N,1) if r is not None]
    cv2.imwrite(sys.argv[1],np.vstack(R))
