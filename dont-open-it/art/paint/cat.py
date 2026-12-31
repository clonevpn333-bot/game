# The cat, from eight sides. cat.py outdir [pose...]. It's built out of lumps in centimetres, looked at from one side at a time, and then painted over with the same brush as the people.
# x: its left, y: up, z: the way it's facing. Each painting comes with a _z: how near every bit of it is, so it isn't a flat card
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('OPENCV_NUM_THREADS','1')
from brush import *
from PIL import Image
from scipy.ndimage import distance_transform_edt as EDT
from multiprocessing import Pool
cv2.setNumThreads(1);WC,HC,PX,Z=72.,58.,6.,2;Y0=-2.;ZC=-3. # centimetres across, up, dots in each, twice as big while painting
FUR,DARK,PALE,PINK='6b5a48','3a2f27','a89478','8a5a4c'
def lumps(mode):
    L=[];wk=int(mode[4:]) if mode.startswith('walk') else None;his=mode=='hiss'
    def e(c,r,col=FUR,g=1,pitch=0.,roll=0.):L.append((np.array(c,'f4'),np.array(r,'f4'),col,g,pitch,roll))
    def s(p,rs,col=FUR,g=1,n=26):
        P=np.array(p,'f4');t=np.linspace(0,1,len(P));q=np.linspace(0,1,n)
        from scipy.interpolate import make_interp_spline as M
        C=M(t,P,k=min(3,len(P)-1))(q)
        for i in range(n):r=float(np.interp(q[i],np.linspace(0,1,len(rs)),rs));e(C[i],(r,r,r),col,g)
    if wk is None and not his: # sitting
        e((0,9,-8),(7,8.6,7.4));s([(0,10,-6),(0,18,-1.5),(0,26,2)],[8,7.2,5.8]);e((0,23.5,3.4),(5.4,8.5,5.2))
        for x in(-1,1):e((x*4.7,7.6,-4.6),(4.2,7.4,8.4),FUR,2+x);s([(x*2.7,22,4.6),(x*2.7,11,6.6),(x*2.6,2.4,7.2)],[3.3,2.2,1.75],FUR,5+x);e((x*2.6,1.7,8.6),(2.1,1.7,2.7),PALE,5+x);e((x*5.8,1.6,3.6),(2.1,1.6,4.2),PALE,2+x)
        s([(0,28,3.2),(0,32,5.2)],[5.7,5.3]);H=(0,36.4,7.2);s([(0,4,-14),(9,2.2,-13),(14,2.1,-4),(11.5,2.1,5)],[2.7,2.4,2.2,1.5],DARK,9)
    elif his:
        s([(0,24,10),(0,33.5,0),(0,25,-12)],[6.8,6.6,7.2]);e((0,25,-12.5),(6.8,8,7.));H=(0,29,18.);s([(0,26,12),(0,28.5,16)],[5.8,5.2])
        for x in(-1,1):s([(x*3.4,23,10),(x*3.9,12,11),(x*4,2.4,12)],[3.5,2.2,1.7],FUR,5+x);e((x*4,1.7,13.2),(2.1,1.7,2.8),PALE,5+x);s([(x*4,22,-13),(x*4.4,14,-9.5),(x*4.2,8,-15),(x*4.2,2.4,-13)],[5.6,3.4,1.9,1.7],FUR,2+x);e((x*4.2,1.7,-12),(2.1,1.7,2.9),PALE,2+x)
        s([(0,29,-18),(0,37,-23),(0,46,-22),(0,52,-19)],[3,4.4,4.6,2.2],DARK,9)
    else:
        f=wk*np.pi/2;b=.5*np.cos(2*f);H=(0,36.2+b*.6,19.5)
        e((0,25+b,8),(6.2,7.4,8));e((0,25+b,-2),(5.9,6.3,13));e((0,25.4+b,-12),(6.4,7.4,7.4));s([(0,27.5+b,12),(0,33+b,17)],[5.9,5.1])
        for x in(-1,1):
            for back in(0,1): # hind left, front left, hind right, front right: the way they do it
                ph=f+(0 if x>0 else np.pi)+(0 if back else np.pi/2);z=np.cos(ph)*6.2;up=max(0,-np.sin(ph))*4.2 # on the floor it goes back, in the air it comes forward
                if back:s([(x*3.9,22+b,-12.5),(x*4.3,14+up*.4,-9+z*.45),(x*4,8+up,-16.4+z),(x*3.8,2.4+up,-13+z)],[5.4,3.5,1.9,1.65],FUR,2+x);e((x*3.8,1.7+up,-12+z),(2.,1.6,2.8),PALE,2+x)
                else:s([(x*3.5,22+b,9.5),(x*3.6,12.5+up*.5,7.6+z*.4),(x*3.3,2.4+up,10+z)],[3.6,2.3,1.65],FUR,5+x);e((x*3.3,1.7+up,11+z),(2.,1.6,2.7),PALE,5+x)
        s([(0,29+b,-18),(0,32+b,-26),(1.2*np.sin(f),42,-30),(2*np.sin(f),50,-27)],[2.4,2.2,1.9,1.3],DARK,9)
    h=np.array(H,'f4')
    e(h,(7.2,6.3,6.4),FUR,10);e(h+(0,-1.2,4.),(3.4,3.6,3.),FUR,10)
    for x in(-1,1):
        e(h+(x*1.9,-2.9,5.9),(2.5,1.9,2.),PALE,10);b_=h+np.array((x*4.4,4.,-.6));t=h+np.array((x*6.4,13.2,-1.) if not his else (x*12.,5.2,-3.6))
        for q in np.linspace(0,1,26):c=b_+(t-b_)*q;r=3.2*(1-q)**.8+.25;e(c,(r,r,1.1*(1-q)+.12),DARK,7)
        for q in np.linspace(.08,.86,20):c=b_+(t-b_)*q+np.array((-x*.15,-.2,.75));r=2.*(1-q)**.9+.1;e(c,(r,r,.6),PINK,8)
    e(h+(0,-4.6-(1.6 if his else 0),4.7),(2.1,1.5,2.1),PALE,10)
    return L,h
def field(seed): # the same patches whichever side you look from
    r=np.random.RandomState(seed);V=r.rand(18,18,18).astype('f4')
    def f(P,c):
        q=np.mod(P/c+40.,17.);i=q.astype(int);t=q-i;t=t*t*(3-2*t);o=0
        for a in(0,1):
            for b in(0,1):
                for d in(0,1):o=o+V[i[...,0]+a,i[...,1]+b,i[...,2]+d]*(t[...,0] if a else 1-t[...,0])*(t[...,1] if b else 1-t[...,1])*(t[...,2] if d else 1-t[...,2])
        return o-.5
    return f
def cat(mode,ang,seed=4):
    k=PX*Z;w,h=int(WC*k),int(HC*k);a=np.radians(ang);ca,sa=np.cos(a),np.sin(a);R=np.array([[ca,0,-sa],[0,1,0],[sa,0,ca]],'f4');off=np.array([0,0,ZC],'f4') # view = R*(p-off)
    yy,xx=np.mgrid[0:h,0:w].astype('f4');X=(xx+.5)/k-WC/2;Y=HC+Y0-(yy+.5)/k;D=np.full((h,w),-1e3,'f4');reg=np.zeros((h,w),'i4');base=np.zeros((h,w,3),'f4');n2=noise(h,w,4*Z,seed+1)
    Ls,H=lumps('sit' if mode=='blink' else mode)
    for c,r,col,g,_,_ in Ls:
        o=R@(c-off);m=float(r.max())+.3;x0,x1=int((o[0]-m+WC/2)*k),int((o[0]+m+WC/2)*k)+1;y0,y1=int((HC+Y0-o[1]-m)*k),int((HC+Y0-o[1]+m)*k)+1;x0,y0=max(x0,0),max(y0,0)
        if x1<=x0 or y1<=y0:continue
        S=np.s_[y0:y1,x0:x1];u,v=X[S]-o[0],Y[S]-o[1];B=(1/r)[:,None]*R.T # view offset -> unit ball
        p=u[...,None]*B[:,0]+v[...,None]*B[:,1];d=B[:,2];A=float(d@d);b=p@d;q=b*b-A*((p*p).sum(-1)-1+n2[S]*.10);ok=q>0;z=o[2]+(-b+np.sqrt(np.maximum(q,0)))/A;t=ok&(z>D[S]);D[S][t]=z[t];reg[S][t]=g;base[S][t]=hx(col)
    m=reg>0;P=np.stack([X,Y,np.where(m,D,0)],-1)@R+off # where on the cat each dot is
    wt=cv2.GaussianBlur(m.astype('f4'),(0,0),.42*k)+1e-4;G=cv2.GaussianBlur(np.where(m,D,0),(0,0),.42*k)/wt;gx=cv2.Sobel(G,cv2.CV_32F,1,0)*k/8;gy=cv2.Sobel(G,cv2.CV_32F,0,1)*k/8;nz=1/np.sqrt(1+gx*gx+gy*gy);L=np.clip((gx*.45+gy*.62+.66)*nz,0,1.15)
    f1,f2=field(seed),field(seed+7);n1=f1(P,5.);n3=f2(P,1.8);C=base*(1+(n1+n3*.6)[...,None]*.55)
    along=np.where(np.isin(reg,[1,2,3]),P[...,2]*.8+P[...,1]*.35,np.where(reg==10,P[...,1]*1.1+np.abs(P[...,0])*.5,P[...,1]*1.0+P[...,2]*.2));st=np.sin(along*1.25+n1*7.);C[(st>.35)&(reg!=8)&(base.sum(-1)<330)]*=.52
    sit=mode in('sit','blink');bp=(P[...,2]<(-3 if sit else -6)+n1*9)&(P[...,0]>.4+n3*3)&np.isin(reg,[1,3]);C[bp]=hx('64402f')*(1+n3[bp][:,None]*1.7);ed=cv2.dilate(bp.astype('u1'),np.ones((7,7)))-bp.astype('u1');C[(ed>0)&m]=hx('1d1511') # its left side has been in the sun
    dm=np.where(m,D,D[m].min());ao=np.clip((cv2.GaussianBlur(dm,(0,0),2.2*k)-dm)/7,0,1);T=C*(.24+1.05*L[...,None])*(1-.55*ao[...,None]);T=T*(1-.18*(1-L[...,None]))+hx('1c3b38')*.18*(1-L[...,None]);T=np.clip(T,0,255)
    img=T*.8;F=flow(dm/20.,5*Z,seed,down=.25);strokes(img,T,F,reg,8*Z,2300,seed);strokes(img,T,F,reg,4.4*Z,7000,seed+1);strokes(img,T,F,reg,2.3*Z,15000,seed+2,length=(4,10),jit=13)
    I=Ink(h,w,seed);q=P-H
    def pj(p): # points on the head, to dots. and whether you can see them
        p=np.array(p,'f4')+H;v=(p-off)@R.T;px=np.column_stack([(v[:,0]+WC/2)*k,(HC+Y0-v[:,1])*k]);i=np.clip(px[:,1].astype(int),0,h-1);j=np.clip(px[:,0].astype(int),0,w-1);return px,v[:,2]>D[i,j]-.55
    def ln(p,wd,s=1,kind=None):
        px,ok=pj(p)
        if ok.mean()>.55:I.line(spline(px),wd*Z,s,*([kind] if kind else []))
    front=(q[...,2]>2.2)&(reg==10)
    for x in(-1,1): # eyes. they're on the head, so from the side you only see one
        cx=x*3.05;ex,ey=q[...,0]-cx,q[...,1]-.35;r=(ex/(1.62 if mode!='blink' else 1.8))**2+((ey-ex*x*.17)/(1.32 if mode!='blink' else .0001))**2;e=(r<1)&front;zf=4.9
        if mode!='blink':
            img[e]=hx('c2b24a')*(1.08-.45*r[e][:,None]);img[(r>.74)&e]=hx('130d06');pu=((ex/(.36 if mode!='hiss' else .95))**2+(ey/1.14)**2<1)&front;img[pu]=hx('050404');g=((ex+.5)**2+(ey-.5)**2<.06)&front;img[g]=hx('f1efda')
            ln([(cx-2.1,.35+(-.45 if x<0 else .5)*-1*-1 if 0 else .35+(.6 if x<0 else -.4),zf-.4),(cx,1.75,zf+.7),(cx+2.1,.35+(-.4 if x<0 else .6),zf-.4)],3.2)
        else:ln([(cx-1.9,.4,zf-.1),(cx,-.3,zf+.9),(cx+1.9,.4,zf-.1)],3.6)
    I.on(img,'0d0908');no=((q[...,0]/.95)**2+((q[...,1]+1.75)/.62)**2<1)&(q[...,2]>5.6)&(reg==10);img[no]=hx('8a4f46')
    if mode=='hiss':
        mo=((q[...,0]/1.9)**2+((q[...,1]+4.9)/1.7)**2<1)&(q[...,2]>4.2)&(reg==10);img[mo]=hx('240808')
        for x in(-1,1):px,ok=pj([(x*1.1-.3,-3.5,7.2),(x*1.1+.3,-3.5,7.2),(x*1.,-5.1,7.2)]);ok.all() and I.fill(px)
        I.on(img,'e8dfc2')
    else:
        for x in(-1,1):ln([(0,-2.3,7.6),(x*.2,-3.1,7.9),(x*1.7,-3.7,7.4)],2.)
        I.on(img,'140d0a')
    al=cv2.GaussianBlur(m.astype('u1')*255,(0,0),.9*Z)
    for x in(-1,1): # whiskers. most of one side has gone
        for i in range(5 if x<0 else 2):
            p=[(x*2.6,-2.7-i*.3,7.3),(x*6.,-2.1-i*.6,7.2),(x*(8.6+i*.3),-2.7-i*1.2,6.2)];px,ok=pj(p)
            if ok[0]:I.line(spline(px),1.2*Z,.8,'in')
    al=np.maximum(al,I.m);I.on(img,'d8d0bb',soft=.4)
    out=np.dstack([np.clip(img,0,255),al]).astype('f4');W2,H2=w//Z,h//Z;out=cv2.resize(out,(W2,H2),interpolation=cv2.INTER_AREA)
    ix=EDT(out[...,3]<150,return_distances=False,return_indices=True);out[...,:3]=out[ix[0],ix[1]][...,:3];d=cv2.resize(np.where(m,D,-1e3),(W2,H2),interpolation=cv2.INTER_NEAREST);jx=EDT(d<-900,return_distances=False,return_indices=True);d=cv2.GaussianBlur(d[jx[0],jx[1]],(0,0),1.)
    d=cv2.resize(d,(W2//2,H2//2),interpolation=cv2.INTER_AREA);return Image.fromarray(out.clip(0,255).astype('u1'),'RGBA'),Image.fromarray((np.clip((d+36)/72,0,1)*255).astype('u1'))
def job(a):
    o,m,g=a;c,z=cat(m,g);c.save(f'{o}/cat_{m}{g}.webp' if not m.startswith('walk') else f'{o}/cat_{m}_{g}.webp',quality=84);z.save((f'{o}/cat_{m}{g}_z.webp' if not m.startswith('walk') else f'{o}/cat_{m}_{g}_z.webp'),lossless=True);return m,g
if __name__=='__main__':
    o=sys.argv[1];os.makedirs(o,exist_ok=True);J=[(o,m,g) for m in(sys.argv[2:] or('sit','blink','hiss','walk0','walk1','walk2','walk3')) for g in((0,45,315) if m=='blink' else range(0,360,45))]
    with Pool(4) as p:print(len(p.map(job,J,1)),'done')
