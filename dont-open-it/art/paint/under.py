# The underdrawing. A mannequin with a wrong skeleton, lit, and reduced to maps that the painter looks at. It is never shown.
import sys,os,subprocess,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from human import *
import human as hm
import cv2
RAST=os.environ.get('RASTER',os.path.dirname(os.environ['TRACE'])+'/raster')
sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
FM=np.array([0,6.72,1.55])
def stretch(v,b,f): # lengthen a bone; everything past it moves along
    J={n:v[i].mean(0) for n,i in BM['joints'].items()};q=BONES[BI[b]];a=J[q['head']];e=J[q['tail']];ax=e-a;L=np.linalg.norm(ax);ax/=L
    t=np.clip((v-a)@ax/L,0,1);w0=WT[:,BI[b]];w1=WT[:,[i for i in under(b) if i!=BI[b]]].sum(1);v+=((f-1)*L*(t*w0+w1))[:,None]*ax
def face(v,F): # push the face about by hand. every entry: centre, radius, shift
    for c,r,d in F:w=np.exp(-(((BASE-np.array(c))/np.array(r))**2).sum(1));v+=w[:,None]*np.array(d)
def drape(q,F,n): # cloth hangs across hollows instead of sinking into them
    if not n:return q
    from scipy.sparse import coo_matrix,diags
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]]);u,inv=np.unique(np.round(q,4),axis=0,return_inverse=True);inv=inv.ravel();A=coo_matrix((np.ones(len(e)),(inv[e[:,0]],inv[e[:,1]])),shape=(len(u),)*2).tocsr();A.data[:]=1;D=diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1));p=u.copy()
    for i in range(n):p=p+.5*(D@A@p-p);p=p-(.44 if i%2 else .52)*(D@A@p-p)
    return p[inv]
def inside(): # which bits of the body are the inside of the mouth: anything hidden behind the closed lips
    b=BASE;box=(np.abs(b[:,0])<.62)&(b[:,1]>6.3)&(b[:,1]<7.05)&(b[:,2]>-.2);box[13380:]=0;box&=~((np.abs(b[:,0])>.34)&(b[:,2]<1.05));F=BODYF[(BODYF<13380).all(1)];n=np.cross(b[F[:,1]]-b[F[:,0]],b[F[:,2]]-b[F[:,0]]);k=160.;H=np.full((200,260),-9.)
    c=b[F];q=(np.abs(c[:,:,0])<.8).all(1)&(c[:,:,1]>6.2).all(1)&(c[:,:,1]<7.3).all(1)
    for t in c[q]:
        for w in np.random.RandomState(1).dirichlet([1,1,1],60):p=w@t;x,y=int((p[0]+.8)*k),int((p[1]-6.15)*k);H[y,x]=max(H[y,x],p[2]) if 0<=y<200 and 0<=x<260 else 0
    H=cv2.dilate(H.astype('f4'),np.ones((3,3)));I=np.zeros(len(b),bool)
    for i in np.where(box)[0]:x,y=int((b[i,0]+.8)*k),int((b[i,1]-6.15)*k);I[i]=b[i,2]<H[y,x]-.13
    return I
INSIDE=inside()
class Sitter:
    def __init__(s,k):
        s.k=k;P=s.P=Person(**k);v=P.v0;y=BASE[:,1]
        ll=k.get('longlip',0)
        if ll:
            hw=WT[:,under('neck02')].sum(1);fr=sm(BASE[:,2],-.35,.75)*hw;g=np.where(y>6.80,sm(y,6.90,6.775),1-.55*sm(y,6.55,6.0));v[:,1]-=ll*fr*np.clip(g,0,1)*sm(y,5.55,6.1)
        face(v,k.get('push',[]))
        for b,f in k.get('bones',[]):
            for n in ([b.replace('*','L'),b.replace('*','R')] if '*' in b else [b]):stretch(v,n,f)
        if k.get('girth'): # (bone, factor) thicker or thinner
            J={n:v[i].mean(0) for n,i in BM['joints'].items()}
            for b,f in k['girth']:
                for n in ([b.replace('*','L'),b.replace('*','R')] if '*' in b else [b]):
                    q=BONES[BI[n]];a=J[q['head']];ax=J[q['tail']]-a;ax/=np.linalg.norm(ax);d=v-a;r=d-(d@ax)[:,None]*ax;v+=WT[:,BI[n]][:,None]*r*(f-1)
    def mesh(s,ex={},pose={},gaze=(0,0)):
        P=s.P;k=s.k;v=P.expr(ex);P.pose(v,{**k.get('pz',{}),**pose});V=P.lbs(v,WT);out=[];dele=np.zeros(len(BASE),bool);W=[]
        for n,i,g in k['wear']:C=clo(n);dele[C['dele']]=1;W.append((C,i,g))
        hw=WT[:,under('neck01')].sum(1);ha=WT[:,under('lowerarm02.L')].sum(1)+WT[:,under('lowerarm02.R')].sum(1);ar=sum(WT[:,under('upperarm01.'+z)].sum(1) for z in'LR');dele|=(hw<.12)&(ha<.5)&~((ar>.3)&bool(k.get('bare')))&~(BASE[:,1]>k.get('chest',99))
        lg=np.zeros(len(BODYF),bool)
        if k.get('legs'):lw=sum(WT[:,under('upperleg01.'+z)].sum(1) for z in'LR')>.5;lg=lw[BODYF].all(1)&(BODYF<13380).all(1);s.lg=lg
        f=~dele[BODYF].any(1)&~lg;im=INSIDE[BODYF].all(1);out.append((V,BODYF[f&~im],BASE,1));out.append((V,BODYF[f&im],BASE,7));s.V=V;s.v=v;s.ow=[WT,WT];s.JW={n:V[i].mean(0) for n,i in BM['joints'].items()}
        if lg.any():out.append((V,BODYF[lg],BASE,14));s.ow.append(WT)
        C=clo('high-poly');p,w=fit(C,v);L=p[:,0]>0
        for q in(L,~L):c=(p[q].min(0)+p[q].max(0))/2;R=rot((0,1,0),gaze[0])@rot((1,0,0),-gaze[1]);p[q]=(p[q]-c)@R.T+c
        ou=C['uv'][C['G']].mean(1);ok=~((ou[:,0]>.86)&(ou[:,1]<.14));uvv=np.zeros((len(p),3));uvv[C['F'].ravel(),:2]=C['uv'][C['G'].ravel()];p=P.lbs(p,w);out.append((p,C['F'][ok],uvv,2));s.ow.append(w)
        if k.get('teeth'):C=clo('teeth_base');p,w=fit(C,v);out.append((P.lbs(p,w),C['F'],fit(C,BASE)[0],8));s.ow.append(w)
        for C,i,g in W:
            p,w=fit(C,v);q=P.lbs(p,w)
            q=drape(q,C['F'],k.get('drape',{}).get(i,0))
            if g:q=q+vnorm(q,C['F'])*g
            if i==3 and k.get('hem'):
                y0,dy=k['hem'];ax=np.abs(q[:,0]);am=sum(w[:,under('upperarm01.'+z)].sum(1) for z in'LR');to=(ax<2.6)&(am<.5);lo=q[to,1].min();hw_=sm(q[:,1],lo+2.6,lo)*to;q[:,1]-=hw_*dy;q[:,[0,2]]*=1+(hw_*y0)[:,None]
            Fc=C['F']
            if i==3 and k.get('hem'):tr=sum(w[:,under('upperarm01.'+z)].sum(1) for z in'LR')<.5;at_=np.arctan2(q[:,0],q[:,2]+.35);B_=np.linspace(-np.pi,np.pi,25);s.hb=np.array([q[tr&(np.abs((at_-b_+np.pi)%(2*np.pi)-np.pi)<.2),1].min() for b_ in B_]);s.hB=B_;s.hemy=q[(np.abs(q[:,0])<1.75)&(sum(w[:,under('upperarm01.'+z)].sum(1) for z in'LR')<.5),1].min()
            if i==5 and k.get('hem'):lh=np.interp(np.arctan2(q[:,0],q[:,2]+.35),s.hB,s.hb);hi=q[:,1]>lh+.45;Fc=Fc[~hi[Fc].any(1)];q[:,[0,2]]=(q[:,[0,2]]-[0,-.35])*(1-.20*sm(q[:,1],lh-.05,lh+.2))[:,None]+[0,-.35]
            out.append((q,Fc,q.copy() if i in(3,5,6) else p,i));s.ow.append(w)
        if k.get('extra'):k['extra'](s,out)
        if k.get('mended'): # the jumper it was drawn from has a hole at the chest. they'd have had it mended
            j=[n for n,o in enumerate(out) if o[3]==3][0];V,F,U,_=out[j];w,inv=np.unique(np.round(V,3),axis=0,return_inverse=True);inv=inv.ravel();G=inv[F];e=np.concatenate([G[:,[0,1]],G[:,[1,2]],G[:,[2,0]]]);se=np.sort(e,1);q,ct=np.unique(se,axis=0,return_counts=True);bd=q[ct==1]
            from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
            n,l=cc(coo_matrix((np.ones(len(bd)),(bd[:,0],bd[:,1])),shape=(len(w),)*2));first={g:i for i,g in reversed(list(enumerate(inv)))}
            for g in np.unique(l[bd[:,0]]):
                r=np.where(l==g)[0];P=w[r];c=P.mean(0)
                if len(r)<4 or np.ptp(P[:,0])>1.6 or abs(c[0])>.4 or c[2]<.2:continue
                r=r[np.argsort(np.arctan2(P[:,1]-c[1],P[:,0]-c[0]))];ix=[first[x] for x in r];m=len(ix);Q=np.vstack([c,V[ix]]);out.append((Q,np.array([(0,i+1,(i+1)%m+1) for i in range(m)]),Q.copy(),3));s.ow.append(s.ow[j][[ix[0]]+ix])
        s.out=out;return out
    # sit him down, lean him on something. the head stays dead level whatever the rest of him does
    def repose(s,f):
        P=s.P;M=P.M;M1=M.copy()
        def ap(ns,m):
            for i in ns:M[i]=m@M[i]
        def rt(r,c):m=np.eye(4);m[:3,:3]=r;m[:3,3]=c-r@c;return m
        turn=lambda n,ax,a:ap(under(n),rt(rot(ax,a),P.at(n)))
        def arm(sd,to,pole=(.55,-.2,-1.),hand=0):
            sg=1 if sd=='L' else -1;a=P.at('upperarm01.'+sd);e=P.at('lowerarm01.'+sd);w=P.at('wrist.'+sd);l1=np.linalg.norm(e-a);l2=np.linalg.norm(w-e);d=np.array(to,'f8')-a;D=min(np.linalg.norm(d),(l1+l2)*.995);d/=np.linalg.norm(d);co=np.clip((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1);pole=np.array(pole,'f8')*[sg,1,1];pp=pole-d*(pole@d);pp/=np.linalg.norm(pp);el=a+d*l1*co+pp*l1*np.sqrt(1-co*co)
            ap(under('upperarm01.'+sd),rt(between(e-a,el-a),a));e=P.at('lowerarm01.'+sd);w=P.at('wrist.'+sd);ap(under('lowerarm01.'+sd),rt(between(w-e,a+d*D-e),e))
            if hand:turn('wrist.'+sd,(1,0,0),hand)
        n0=P.at('neck01').copy();f(P,turn,arm,lambda r,c:ap(range(len(M)),rt(r,c)));d=P.at('neck01')-n0;T=np.eye(4);T[:3,3]=d
        for i in under('neck01'):M[i]=T@M1[i]
        s.shift=d;inv=np.linalg.inv;o2=[];nk=np.zeros(len(M));nk[BI['neck01']]=1
        for k,(V,F,U,i) in enumerate(s.out):
            w=s.ow[k] if k<len(s.ow) and s.ow[k] is not None else np.tile(nk,(len(V),1));w=w/np.maximum(w.sum(1,keepdims=True),1e-6);A=np.tensordot(w,M1,1);B=np.tensordot(w,M,1);X=B@inv(A);q=(X[:,:3,:3]@V[:,:,None])[:,:,0]+X[:,:3,3]
            if i in(3,5) and len(V)>100:
                q=drape(q,F,10)
            o2.append((q,F,U,i))
        s.stand=[o[0] for o in s.out];s.out=o2;s.V=o2[0][0];s.JW={n:s.V[i].mean(0) for n,i in BM['joints'].items()}
    # cam: centre, units tall, yaw, pitch. everything is flat-on, like a long lens
    def maps(s,cen,span,w,h,yaw=0,pitch=0,key=(-.45,.62,.70)):
        R=rot((1,0,0),pitch)@rot((0,1,0),yaw);k=h/span;T=[];cen=np.array(cen,float);s.cam=(cen,R,k,w,h);kd=np.array(key,float);kd/=np.linalg.norm(kd)
        up=np.array([0,1,0.]);lx=np.cross(up,kd);lx/=np.linalg.norm(lx);ly=np.cross(kd,lx);SN=1400;LS=[];al=[]
        for V,F,U,i in s.out:
            N=vnorm(V,F);a=(V-cen)@R.T;n=N@R.T;scr=np.stack([w/2+a[:,0]*k,h/2-a[:,1]*k,a[:,2]],1)
            at=np.concatenate([scr,n,U,a],1);t=at[F].astype('f4');T.append(np.concatenate([t,np.full((*t.shape[:2],1),i,'f4')],2).reshape(len(F),3*(at.shape[1]+1)));al.append(a)
        T=np.concatenate(T);K=10;m=s.rast(T,w,h,K);z=m[...,0];ok=z>-1e8
        lo=np.concatenate(al);P2=np.stack([lo@lx,lo@ly],1);a0=P2.min(0);sc=(SN-4)/(P2.max(0)-a0).max();L=[]
        for a,(V,F,U,i) in zip(al,s.out):q=np.stack([(a@lx-a0[0])*sc+2,(a@ly-a0[1])*sc+2,a@kd],1).astype('f4');L.append(q[F].reshape(len(F),9))
        sh=s.rast(np.concatenate(L),SN,SN,0)[...,0];p=m[...,7:10];u=((p@lx-a0[0])*sc+2).astype('f4');vv=((p@ly-a0[1])*sc+2).astype('f4');d=p@kd;lit=np.zeros((h,w),'f4')
        for jx,jy in[(0,0),(-2,1),(2,-1),(1,3),(-1,-3),(4,2),(-4,-2)]:
            q=cv2.remap(sh.astype('f4'),u+jx,vv+jy,cv2.INTER_NEAREST);lit+=(q<d+.13)
        lit/=7;n=m[...,1:4];n=n/np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-6)
        zz=np.where(ok,z,z[ok].min()-3).astype('f4');ao=np.zeros_like(zz)
        for r,g in((.05,.9),(.13,.8),(.35,.5)):b=cv2.GaussianBlur(zz,(0,0),r*k);ao+=np.clip((b-zz)/r,0,1)*g
        return dict(ok=ok,z=z,n=n,rest=m[...,4:7],pos=p,id=np.where(ok,np.round(m[...,10]),0).astype(int),lit=lit*ok,ao=np.clip(ao,0,1.6)*ok,key=kd,k=k)
    def rast(s,T,w,h,K):
        p=f"{W}/r{os.getpid()}";f=open(p,'wb');np.array([w,h,len(T),K],'<i4').tofile(f);T.astype('<f4').tofile(f);f.close();subprocess.run([RAST,p,p+'o'],check=True);o=np.fromfile(p+'o','<f4').reshape(h,w,1+K);os.remove(p);os.remove(p+'o');return o
    def pt(s,p):cen,R,k,w,h=s.cam;a=(np.atleast_2d(p)-cen)@R.T;return np.stack([w/2+a[:,0]*k,h/2-a[:,1]*k,a[:,2]],1)
    def near(s,r,front=True): # the painted body point nearest a place on the resting face
        r=np.atleast_2d(r);b=BASE[:13380];return s.V[[np.argmin(((b-q)**2*np.array([1,1,.15 if front else 1])).sum(1)) for q in r]]
SUPER=dict(sex=1.,age=.80,mus=.30,wt=.58,h=.5,longlip=.27,
 t={'head/head-scale-vert-incr':.5,'head/head-invertedtriangular':.45,'nose/nose-scale-vert-decr':.55,'nose/nose-volume-incr':.5,'nose/nose-point-down':.35,'mouth/mouth-scale-horiz-decr':.45,'mouth/mouth-upperlip-volume-decr':.8,'mouth/mouth-lowerlip-volume-decr':.3,'cheek/*-cheek-bones-incr':.3,'chin/chin-height-decr':.6},
 push=[((.36,7.40,1.2),(.26,.22,.7),(0,-.055,0)),((0,8.35,.2),(.8,.55,1.2),(0,.10,0)),((.62,6.55,.7),(.25,.3,.5),(.05,-.05,.03)),((-.62,6.5,.7),(.25,.3,.5),(-.07,-.09,.05))],
 bones=[('breast.*',.75),('spine02',1.10),('spine03',1.12),('neck01',1.5),('neck02',1.5),('neck03',1.35),('upperarm01.*',1.42),('upperarm02.*',1.42),('lowerarm01.*',1.55),('lowerarm02.*',1.55),('clavicle.*',.55),('shoulder01.*',.62),('upperleg01.*',.86),('upperleg02.*',.86),('lowerleg01.*',.80),('lowerleg02.*',.80),('finger2-1.*',1.2),('finger3-1.*',1.25),('finger4-1.*',1.2)],
 girth=[('upperarm01.*',.80),('upperarm02.*',.74),('lowerarm01.*',.76),('lowerarm02.*',.82),('spine01',.92),('spine02',1.04),('spine03',1.14),('spine04',1.20),('spine05',1.06),('upperleg01.*',.92),('neck01',.80),('neck02',.80),('neck03',.88)],
 teeth=1,wear=[('toigo_fisherman_sweater',3,.14),('toigo_wool_pants',5,.16),('shoes03',6,0)],drape={3:40,5:16},mended=1,hem=(.10,1.05),pz=dict(headscale=1.36,curl=.42,legs=.075,lean=.16,shrug=-.24,wrL=(.12,-.98,.16),wrR=(.10,-.99,.10),head=[((1,0,0),.02),((0,0,1),-.04)]))
if __name__=='__main__':
    s=Sitter(SUPER);s.mesh();J=s.JW
    ys=np.concatenate([o[0][:,1] for o in s.out if o[3]!=1]+[s.V[:13380,1]]);lo=min(o[0][:,1].min() for o in s.out if o[3]!=1);print(lo,ys.max(),J['eye.L____head'],J['eye.R____head'])
    def look(m):d=np.clip((m['n']@m['key']),0,1)*m['lit']*.8+.25;d*=1-m['ao']*.5;return np.where(m['ok'],d*255*(1-.08*(m['id']-1)),20).clip(0,255).astype('u1')
    cv2.imwrite(sys.argv[1],np.hstack([look(s.maps((0,(lo+ys.max())/2,0),(ys.max()-lo)*1.05,380,900,yaw=a)) for a in(0,.8,1.57,3.14)]))
    e=(J['eye.L____head']+J['eye.R____head'])/2;m=s.maps((e[0],e[1]-.45,0),4.6,1150,1150);f=cv2.cvtColor(look(m),8)
    for i in range(0,1150,50):
        for q,r in(((i,0),(i,1150)),((0,i),(1150,i))):cv2.line(f,q,r,(90,70,0) if i%100 else (0,140,255),1)
        if i%100==0:cv2.putText(f,str(i),(i+2,12),0,.42,(0,255,255),1);cv2.putText(f,str(i),(2,i+12),0,.42,(0,255,255),1)
    cv2.imwrite(sys.argv[1].replace('.png','_h.png'),f)
