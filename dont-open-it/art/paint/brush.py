# The brush: bristles, loaded with slightly mixed paint, dragged along the form until they run dry.
import numpy as np,cv2
def hx(h):return np.array([int(h[i:i+2],16) for i in(0,2,4)],'f4')
def noise(h,w,c,seed):r=np.random.RandomState(seed);return cv2.resize(r.rand(max(3,int(h/c)+2),max(3,int(w/c)+2)).astype('f4'),(w,h),interpolation=cv2.INTER_CUBIC)-.5
def ramp(L,stops):
    x=[s[0] for s in stops];c=np.array([hx(s[1]) for s in stops]);return np.stack([np.interp(L,x,c[:,i]) for i in range(3)],-1).astype('f4')
def flow(L,sig,seed,down=.0): # brush direction: around the form, not across it
    g=cv2.GaussianBlur(L.astype('f4'),(0,0),sig*.6);gx=cv2.Sobel(g,cv2.CV_32F,1,0);gy=cv2.Sobel(g,cv2.CV_32F,0,1);b=lambda q:cv2.GaussianBlur(q,(0,0),sig*1.6)
    a,c,d=b(gx*gx),b(gy*gy),b(gx*gy);t=.5*np.arctan2(2*d,a-c)+np.pi/2;co=np.sqrt((a-c)**2+4*d*d)/(a+c+1e-9);n=noise(*L.shape,sig*9,seed)*1.5+np.pi/2
    x=np.cos(2*t)*co+np.cos(2*n)*(.25+down);y=np.sin(2*t)*co+np.sin(2*n)*(.25+down);return .5*np.arctan2(y,x)
def strokes(img,T,F,reg,size,n,seed,prob=None,length=(4,9),jit=9,dry=.35,tol=60,over=.0,wild=.12):
    """img painted in place (float32 RGB). T: colours wanted. F: direction. reg: region numbers, a stroke stays inside its own."""
    H,W=reg.shape;r=np.random.RandomState(seed)
    ys,xs=np.where(reg>0)
    if not len(ys):return
    p=None
    if prob is not None:p=prob[ys,xs].astype('f8');p/=p.sum()
    i=r.choice(len(ys),n,p=p);x=xs[i]+r.rand(n);y=ys[i]+r.rand(n);x0,y0=x.astype(int),y.astype(int);rg=reg[y0,x0];col=T[y0,x0];K=9;L=size*r.uniform(*length,n);st=L/(K-1);a=F[y0,x0]+r.randn(n)*wild;dx,dy=np.cos(a),np.sin(a)
    P=np.zeros((n,K,2),'f4');live=np.ones(n,bool);cnt=np.ones(n,int);P[:,0]=np.stack([x,y],1);bend=r.randn(n)*.05
    for k in range(1,K):
        X=np.clip(x,0,W-1).astype(int);Y=np.clip(y,0,H-1).astype(int);a=F[Y,X]+bend*k;ex,ey=np.cos(a),np.sin(a);s=np.where(ex*dx+ey*dy<0,-1,1);dx=.6*dx+.4*ex*s;dy=.6*dy+.4*ey*s;q=np.hypot(dx,dy);dx/=q;dy/=q;nx=x+dx*st;ny=y+dy*st
        X=np.clip(nx,0,W-1).astype(int);Y=np.clip(ny,0,H-1).astype(int);ok=live&(reg[Y,X]==rg)&(np.abs(T[Y,X]-col).sum(-1)<tol*(1+over*3));x=np.where(ok,nx,x);y=np.where(ok,ny,y);live=ok;cnt+=ok;P[:,k]=np.stack([x,y],1)
    u=np.ascontiguousarray(np.clip(img,0,255).astype('u1'));nb=max(3,int(size/1.7));sh=4;lit=r.randn(n)*jit;tint=r.randn(n,3)*jit*.55
    for j in r.permutation(n):
        c=cnt[j]
        if c<3:
            if size>5:continue
            c=2
        q=P[j,:c];d=np.gradient(q,axis=0) if c>2 else np.repeat(q[1:]-q[:1],2,0);m=np.maximum(np.hypot(d[:,0],d[:,1]),1e-3);nn=np.stack([-d[:,1],d[:,0]],1)/m[:,None];t=np.linspace(0,1,c);wd=size*.5*np.minimum(1,.45+t*4)*(1-.35*t**3);base=col[j]+lit[j]+tint[j];o=np.linspace(-1,1,nb)+r.randn(nb)*.12;bl=r.randn(nb)*jit*.7;bl+=o*lit[j]*.5
        for b in range(nb):
            e=c if r.rand()>dry else max(2,int(c*r.uniform(.45,1)));z=q[:e]+nn[:e]*(wd[:e]*o[b])[:,None];cc=base+bl[b];cv2.polylines(u,[np.round(z*(1<<sh)).astype(np.int32)],False,(float(cc[0]),float(cc[1]),float(cc[2])),2 if size>9 else 1,cv2.LINE_AA,sh)
    img[:]=u
def spline(p,n=40):
    p=np.array(p,'f4')
    if len(p)<3:t=np.linspace(0,1,n)[:,None];return p[0]*(1-t)+p[-1]*t
    q=np.concatenate([[2*p[0]-p[1]],p,[2*p[-1]-p[-2]]]);o=[]
    for i in range(1,len(q)-2):
        t=np.linspace(0,1,max(3,n//(len(p)-1)),endpoint=i==len(q)-3)[:,None];a,b,c,d=q[i-1:i+3];o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.concatenate(o)
class Ink:
    def __init__(s,h,w,seed=1):s.m=np.zeros((h,w),'u1');s.r=np.random.RandomState(seed)
    def line(s,p,w,a=1.,prof='belly',scr=1,wob=.0): # one drawn line; scr>1 goes over it again, not quite on top
        p=np.asarray(p,'f4');n=len(p)
        if n<2:return
        for k in range(scr):
            q=p+s.r.randn(2)*wob*(k>0)*w+cv2.GaussianBlur(s.r.randn(n,2).astype('f4'),(1,0),max(1,n/12))*wob*w*1.5;t=np.linspace(0,1,n);f={'belly':np.sin(np.pi*np.clip(t*.94+.03,0,1))**.6,'in':(1-t)**.7,'out':t**.7,'flat':np.ones(n)}[prof]*(1+.25*np.interp(t*9,np.arange(10),s.r.randn(10)));lo,hi=(0,n) if k==0 else sorted(s.r.randint(0,n,2))
            for i in range(lo,min(hi,n-1)):
                v=max(1,int(round(w*max(f[i],.12)/(1+.5*k))));v0=w*max(f[i],.12);aa=int(255*a*min(1,v0 if v0<1 else 1)*(1 if k==0 else .7));l=np.zeros(1);cv2.line(s.m,tuple(int(z*8) for z in q[i]),tuple(int(z*8) for z in q[i+1]),max(aa,int(0)),v,cv2.LINE_AA,3)
    def fill(s,p,a=1.):cv2.fillPoly(s.m,[np.round(np.asarray(p)*8).astype(np.int32)],int(255*a),cv2.LINE_AA,3)
    def on(s,img,col,soft=.5,mul=1.):m=(cv2.GaussianBlur(s.m,(0,0),soft) if soft else s.m).astype('f4')[...,None]/255*mul;img[:]=img*(1-m)+(hx(col) if isinstance(col,str) else col)*m;s.m[:]=0
