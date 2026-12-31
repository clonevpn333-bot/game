# Paints a whole person from every side, trims it and packs it. One process per person. bake_people.py <outdir> [names]
import sys,os,time,json,traceback;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));os.environ.setdefault('OPENCV_NUM_THREADS','1')
from people_paint import *
from multiprocessing import Pool
from PIL import Image
from scipy.ndimage import distance_transform_edt as EDT,binary_erosion
import bake_super as BS
cv2.setNumThreads(1);O=sys.argv[1] if len(sys.argv)>1 else 'art/painted/people'
DOOR={'pale','palew','prophet','mush','noon','ministry'} # only ever seen coming up the path, and going
A8=[0,45,90,135,180,225,270,315];A16=sorted(BS.ANG);HS=5.9
EX=dict(blink={'eye-*-closure':1.},ah={'mouth-open':.85},oo={'mouth-open':.62,'mouth-pursing':.8},ee={'mouth-parling':.7,'mouth-retraction':.6,'mouth-open':.42},grin={'mouth-corner-puller':1.3,'mouth-parling':1.1,'mouth-upward-retraction':.6,'mouth-open':.16})
def fresh(q): # a new sheet of paper
    if not hasattr(q,'_k'):q._k=None;q._k=set(q.__dict__)
    for k in set(q.__dict__)-q._k:delattr(q,k)
def make(who,ex=None,pose=None):
    if who!='super':
        if pose=='sit' and X[who].get('prim'):pose='sitp'
        return One(who,ex,pose=pose or {})
    return Super({**BS.REST,**(ex or {})},pose=pose or {})
def info(who):
    if who=='super':s=make(who);return s,dict(cut=6.86,nz=.6,hc=list(BS.HCEN),by=1.8,span=18.9,scale=.90,lo=float(min(o[0][:,1].min() for o in s.S.out if o[3]==6)))
    return meta(who)
def bleed(a):
    m=(a[...,3]>140).astype('u1')
    if not m.any():return a
    ix=EDT(1-m,return_distances=False,return_indices=True);a=a.copy();q=m==0;a[...,:3][q]=a[...,:3][ix[0][q],ix[1][q]];return a
def split(s,im,cut,head):
    M=s.M;cen,_,k,w,h=s.S.cam;y=cen[1]+(h/2-np.mgrid[0:h,0:w][0])/k;i=M['id'];rs=M['rest'];arm=((i==1)|(i==13)&bool(getattr(s,'X',{}).get('rubber')))&((np.abs(rs[...,0])>1.6)|(rs[...,1]<5.0));own=np.isin(i,(3,4,5,6,9,10,14))|arm;im=im.copy();hr=s.hm[...,3]>.3 if hasattr(s,'who') else np.zeros((h,w),bool)
    if head:q=(own|(y<cut-.05))&~hr
    else:
        q=(y>cut+.06)&~own;hd=q&(i>0);q|=(cv2.dilate(hd.astype('u1'),np.ones((5,5)))>0)&(i==0)&(y>cut+.06)
    im[...,3][q]=0;return im
def reach(s,m): # how far down the hair goes, so the frame holds all of it
    hc=m['hc'];lo=9.
    for a in(0,1.5708,3.1416):fresh(s);s.view(hc,12.,260,260,yaw=a);s.paint();ys=np.where((s.hm[...,3]>.3).any(1))[0];lo=min(lo,(130-ys.max())/260*12 if len(ys) else 0)
    fresh(s);return max(5.9,-lo*2+.25)
def opening(q,box): # where the mouth is open, inside its little picture: middle and half-size, y going up. so the game knows teeth from skin
    op=getattr(q,'op',None)
    if op is None or op.sum()/q.u**2<900:return None
    n,lb,st,_=cv2.connectedComponentsWithStats(op.astype('u1'),connectivity=8);k=1+int(np.argmax(st[1:,4]));x,y,w,h=st[k][:4];H,W=op.shape;X=lambda v:(v/W-box[0])/(box[2]-box[0]);Y=lambda v:1-(v/H-box[1])/(box[3]-box[1]);return[round(float(v),3) for v in((X(x)+X(x+w))/2,(Y(y)+Y(y+h))/2,(X(x+w)-X(x))/2,(Y(y)-Y(y+h))/2)]
def person(who):
    if who in('pale','palew'):import pale as PL;PL.export(O,(who,));return who,0,0 # he's a painting of his own
    t=time.time();D=f'{O}/{who}'
    try:
        os.makedirs(D,exist_ok=True);s,m=info(who);star=who=='super';HS=5.9 if star else reach(s,m);ANG=A16 if star else [0,45,180,315] if who in DOOR else A8;hc=m['hc'];bc=(0,m['by'],0);J=dict(cut=round(m['cut'],3),hc=[round(v,3) for v in hc],by=round(m['by'],3),span=round(m['span'],3),scale=round(m['scale'],4),hs=round(HS,3),poses={},eye={},mou={});asp=.6837
        x=X.get(who,{});hr=x.get('hair') or ('',);bd=x.get('beard');J['long']=int(who=='jonas')
        def sv(a,n,q):Image.fromarray(a).save(f'{D}/{n}.webp',quality=q,method=6,alpha_quality=70,exact=True)
        def dep(z,al,o,n):
            ok=binary_erosion(z['ok'])&(cv2.resize(al,z['z'].shape[::-1],interpolation=cv2.INTER_AREA)>110);d=np.where(z['ok'],z['z']+o,0.)
            if not ok.any():ok=z['ok']
            ix=EDT(~ok,return_distances=False,return_indices=True);d=cv2.GaussianBlur(d[ix[0],ix[1]].astype('f4'),(0,0),.8);Image.fromarray((np.clip((d+6.4)/12.8,0,1)*255).astype('u1')).save(f'{D}/{n}_z.webp',lossless=True,quality=100,method=6)
        def body(q,e,a,hh,q_,cut):
            H=int(hh*1.25);W=int(round(H*asp));w_=int(round(hh*asp));fresh(q);q.nohair=1;q.view(bc,m['span'],W,H,yaw=BS.YAW[str(a)]);im=split(q,q.paint(),cut,0);q.nohair=0;sv(cv2.resize(bleed(im),(w_,hh),interpolation=cv2.INTER_AREA),f'{e}{a}',q_);dep(q.S.maps(bc,m['span'],114,166,yaw=BS.YAW[str(a)]),im[...,3],0,f'{e}{a}')
        def head(q,a,e=None,box=None):
            R=(1000 if a in(0,45,315,22,337) else 800) if star else 780 if a in(0,45,315) else 560;R=int(R*HS/5.9);G=int(R*(.8 if a in(0,) else .72 if a in(45,315,22,337) else .62));y=BS.YAW[str(a)];fresh(q);q.view(hc,HS,R,R,yaw=y);im=split(q,q.paint(),m['cut'],1);b=bleed(im);f=G/R
            if e is None:sv(cv2.resize(b,(G,G),interpolation=cv2.INTER_AREA),f'h{a}',72);dep(q.S.maps(hc,HS,94,94,yaw=y),im[...,3],hc[2]*np.cos(y)-hc[0]*np.sin(y)*0,f'h{a}')
            else:
                o=opening(q,box) if e!='blink' else None
                if o:J.setdefault('tb',{})[f'{a}_{e}']=o
                x0,y0,x1,y1=[int(round(v*G)) for v in box];c=cv2.resize(b,(G,G),interpolation=cv2.INTER_AREA)[y0:y1,x0:x1];c[...,3]=255;Image.fromarray(c[...,:3]).save(f'{D}/{a}_{e}.webp',quality=72,method=6)
        # where the eyes and the mouth are on each side of the head
        L,Rr=s.S.JW['eye.L____head'],s.S.JW['eye.R____head'];bb=BASE[:13380];mv=s.S.V[:13380][(np.abs(bb[:,0])<.40)&(bb[:,1]>6.5)&(bb[:,1]<6.95)&(bb[:,2]>1.05)];mc=mv.mean(0)
        def box(a,k):
            y=BS.YAW[str(a)];Q=rot((0,1,0),y);P=np.array([L+[.62,.52,0],L+[.3,-.62,0],Rr+[-.62,.52,0],Rr+[-.3,-.62,0]]) if k=='e' else np.array([mc+[.85,.40,-.25],mc+[-.85,.40,-.25],mc+[.7,-1.05,-.3],mc+[-.7,-1.05,-.3],mc+[0,0,.25]]);p=(P-np.array(hc))@Q.T;u=.5+p[:,0]/HS;v=.5-p[:,1]/HS;return[max(0,u.min()-.012),max(0,v.min()),min(1,u.max()+.012),min(1,v.max())]
        for a in(0,45,315)+((22,337) if star else ()):J['eye'][a]=[round(v,4) for v in box(a,'e')];J['mou'][a]=[round(v,4) for v in box(a,'m')]
        for a in ANG:head(s,a);body(s,'n',a,1100 if star else 656 if a in(0,45,315) else 560,68,m['cut'])
        rest=dict(x.get('rest',{})) if not star else {}
        kd={'nell':.42,'robin':.7}.get(who,1.) # children have got smaller mouths
        for e,k in EX.items():
            if 'blink' not in e:k={a:b*kd for a,b in k.items()}
            q=make(who,{**rest,**k});bk='eye' if e=='blink' else 'mou'
            for a in(0,45,315)+((22,337) if star else ()):
                if a and e not in('blink','ah') and not star:continue
                head(q,a,e,J[bk][a])
        def pz(q,e):ft=[o[0] for o in q.S.out if o[3]==6][0];J['poses'][e]=dict(lift=round(float(-ft[:,1].min()),3),foot=round(float(ft[:,2].mean()),3),fx=round(float(ft[:,0].mean()),3),head=[round(float(v),3) for v in getattr(q.S,'shift',np.zeros(3))])
        pz(s,'n')
        for e,an,hh in (('wa',(0,180),600),('wc',(0,180),600)) if who in DOOR else (('sit',(0,45,315,90,270),560),('wa',A8,416),('wc',A8,416))+((('lean',(0,45,315,90,270),900),('wb',A8,600),('wd',A8,600)) if star else ()):
            q=make(who,rest,e);pz(q,e);c=m['cut']+getattr(q.S,'shift',np.zeros(3))[1]
            for a in an:body(q,e,a,int(hh*(1.4 if star and hh<600 else 1)),62,c)
        json.dump(J,open(D+'/meta.json','w'));return who,round(time.time()-t),round(sum(os.path.getsize(D+'/'+f) for f in os.listdir(D))/1e3)
    except Exception:
        return who,'FAILED',traceback.format_exc()
if __name__=='__main__':
    N=sys.argv[2:] or [n for n in ['super',*X] if not os.path.exists(f'{O}/{n}/meta.json')]
    with Pool(4) as p:
        for r in p.imap_unordered(person,N,1):print(*r,flush=True)
