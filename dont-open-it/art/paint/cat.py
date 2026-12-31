# The cat. cat.py outdir [bristle.so via BRISTLE]. Same brush as the people: forms first, then light, then paint over it
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from brush import *
from PIL import Image
W,H,Z=420,560,2
def cat(mode,seed=4):
    w,h=W*Z,H*Z;y,x=np.mgrid[0:h,0:w].astype('f4')/Z;D=np.full((h,w),-1e3,'f4');reg=np.zeros((h,w),'i4');base=np.zeros((h,w,3),'f4')
    n1=noise(h,w,14*Z,seed);n2=noise(h,w,5*Z,seed+1)
    def ell(cx,cy,rx,ry,depth,z,r,col,a=0.,soft=.05):
        c,s=np.cos(a),np.sin(a);u=(x-cx)*c+(y-cy)*s;v=-(x-cx)*s+(y-cy)*c;q=(u/rx)**2+(v/ry)**2+n2*soft*2;m=q<1;d=z+depth*np.sqrt(np.clip(1-q,0,1));k=m&(d>D);D[k]=d[k];reg[k]=r;base[k]=hx(col)
    def limb(p,rs,z,r,col): # tapered: a string of balls
        P=spline(p,60)
        for i,(a,b) in enumerate(P):
            rr=np.interp(i/len(P),np.linspace(0,1,len(rs)),rs);ell(a,b,rr,rr,rr,z,r,col,soft=.02)
    fur,dark,pale='6b5a48','3a2f27','a89478'
    limb([(300,500),(372,515),(392,470),(360,430)] if mode!='hiss' else [(290,480),(350,440),(385,340),(372,240)],[13,14,13,9] if mode!='hiss' else [15,22,26,16],0,1,dark)
    if mode=='hiss':ell(222,360,96,118,70,10,2,fur,.12);ell(262,330,80,92,60,8,2,fur,-.3);ell(202,250,44,66,40,60,3,fur,-.2);hy=6
    else:ell(226,430,92,98,70,10,2,fur,.05);ell(206,318,58,110,56,26,3,fur,.10);hy=0
    limb([(268,430),(292,480),(262,512)],[44,34,20],30,4,fur);ell(250,520,34,15,18,46,4,pale)
    limb([(182,330),(176,420),(172,508)],[25,16,13],92,5,fur);limb([(226,332),(224,420),(222,510)],[25,16,13],90,6,fur);ell(166,516,21,13,15,106,5,pale);ell(218,518,21,13,15,104,6,pale)
    ell(200,292,34,56,30,44,3,pale,.05) # bib
    hx_,hy_=192,172+hy
    for s in(-1,1): # ears
        b=(hx_+s*44,hy_-40);t=(hx_+s*(60 if mode!='hiss' else 96),hy_-(116 if mode!='hiss' else 48));P=np.linspace(0,1,30)
        for q in P:rr=30*(1-q)**.8+2;ell(b[0]+(t[0]-b[0])*q,b[1]+(t[1]-b[1])*q,rr,rr,8,60-6*q,7 if s<0 else 8,dark,soft=.0)
        for q in P[4:-3]:rr=17*(1-q)**.9+1;ell(b[0]-s*2+(t[0]-b[0])*q,b[1]+6+(t[1]-b[1])*q,rr,rr,6,68-6*q,9,'8a5a4c',soft=.0)
    ell(hx_,hy_,70,62,56,62,10,fur);ell(hx_-28,hy_+34,28,20,18,104,10,pale);ell(hx_+24,hy_+34,28,20,18,104,10,pale);ell(hx_-2,hy_+54,20,14,12,100,10,pale);ell(hx_-2,hy_+2,15,32,14,108,10,fur)
    G=cv2.GaussianBlur(D,(0,0),2.4*Z);m=reg>0;G=np.where(m,D,0);wt=cv2.GaussianBlur(m.astype('f4'),(0,0),3*Z)+1e-4;G=cv2.GaussianBlur(G,(0,0),3*Z)/wt
    gx=cv2.Sobel(G,cv2.CV_32F,1,0)*Z/8;gy=cv2.Sobel(G,cv2.CV_32F,0,1)*Z/8;nz=1/np.sqrt(1+gx*gx+gy*gy);L=np.clip((gx*.55+-gy*-.62+.62)*nz,0,1);L=np.clip((-(-gx)*.5+gy*.6+.65)*nz,0,1.15)
    # stripes run round the body; one side has been in the sun
    st=np.sin((y*.9+x*.25+n1*26)/7.5);stripe=(st>.35)&np.isin(reg,[1,2,3,4,10,5,6]);C=base*(1+n1[...,None]*.5);C[stripe]*=.56
    burn=((x-300-n1*60)>0)&np.isin(reg,[2,4]);C[burn]=hx('7d4c3e')*(1+n2[burn][:,None]*.9);edge=cv2.dilate(burn.astype('u1'),np.ones((9,9)))-burn.astype('u1');C[(edge>0)&m]=hx('1d1511')
    ao=np.clip((cv2.GaussianBlur(np.where(m,D,0),(0,0),16*Z)-np.where(m,D,0))/60,0,1)
    T=C*(.22+1.05*L[...,None])*(1-.55*ao[...,None]);T=T*(1-.18*(1-L[...,None]))+hx('1c3b38')*.18*(1-L[...,None]);T=np.clip(T,0,255)
    img=T.copy()*.8;F=flow(D/200.,5*Z,seed,down=.25)+np.pi/2*0
    strokes(img,T,F,reg,9*Z,2600,seed);strokes(img,T,F,reg,5*Z,7000,seed+1);strokes(img,T,F,reg,2.6*Z,15000,seed+2,length=(4,10),jit=13)
    I=Ink(h,w,seed);S=lambda p:np.array(p,'f4')*Z
    # face
    ey=hy_+2
    for s in(-1,1):
        cx=hx_+s*31-2;rx,ry=(16,13) if mode!='blink' else (18,3)
        q=((x-cx)/rx)**2+((y-ey-(x-cx)*s*-.18)/ry)**2;e=q<1
        if mode=='blink':
            I.line(spline(S([(cx-19,ey-2),(cx,ey+6),(cx+19,ey-3)])),4*Z,1,'belly');I.on(img,'120d0b');continue
        img[e]=(hx('b9a944')*(1.05-.45*q[e][:,None])*(1+n2[e][:,None]*.5));img[(q>.78)&e]=hx('171008')
        pw=3.6 if mode!='hiss' else 9.5;pq=((x-cx)/pw)**2+((y-ey)/11.5)**2;img[pq<1]=hx('060505');g=((x-cx+5)/2.4)**2+((y-ey+5)/2.6)**2;img[g<1]=hx('f1efda')
        I.line(spline(S([(cx-21*1,ey+(-4 if s>0 else 4)),(cx,ey-14),(cx+21,ey+(4 if s>0 else -4))])),3.4*Z,1);I.line(spline(S([(cx-17,ey+9),(cx,ey+14),(cx+17,ey+8)])),2*Z,.8);I.on(img,'0d0908')
    nx,ny=hx_-2,hy_+28;k=((x-nx)/9)**2+((y-ny)/6)**2<1;img[k]=hx('7c4a42')*(1.1-.02*(y[k]-ny+4))[:,None]
    if mode=='hiss':
        q=((x-nx)/21)**2+((y-ny-29)/19)**2;img[q<1]=hx('2a0a0a')*(1.3-q[q<1][:,None]);t=((x-nx)/12)**2+((y-ny-37)/9)**2<1;img[t]=hx('8c4642')
        for s in(-1,1):I.fill(S([(nx+s*13-4,ny+14),(nx+s*13+4,ny+14),(nx+s*12,ny+28)]));I.on(img,'e8dfc2')
        for i in range(3):
            for s in(-1,1):I.line(spline(S([(nx+s*8,ny+4-i*7),(nx+s*24,ny-2-i*9)])),2*Z,.7);I.on(img,'1a110d')
    else:
        I.line(spline(S([(nx,ny+5),(nx,ny+14),(nx-15,ny+21)])),2.2*Z,.9);I.line(spline(S([(nx,ny+14),(nx+14,ny+20)])),2.2*Z,.9);I.on(img,'140d0a')
    for s in(-1,1): # whiskers. most of one side has gone
        for i in range(5 if s<0 else 2):
            I.line(spline(S([(nx+s*17,ny+9+i*3),(nx+s*50,ny+3+i*6),(nx+s*(78+i*3),ny+8+i*12)])),1.3*Z,.8,'in')
    a=m.astype('u1')*255;a=cv2.GaussianBlur(a,(0,0),1.2*Z);a=np.maximum(a,I.m);I.on(img,'d8d0bb',soft=.4)
    for q,k in((3,.5),(8,.35)): # toes
        pass
    for cx,cy in((166,520),(218,522),(250,524)):
        for d in(-6,4):I.line(S([(cx+d,cy-2),(cx+d-1,cy+7)]),2*Z,.8)
    I.on(img,'120c09');o=np.dstack([np.clip(img,0,255),a]).astype('u1');return Image.fromarray(o,'RGBA').resize((W,H),Image.LANCZOS)
if __name__=='__main__':
    o=sys.argv[1];os.makedirs(o,exist_ok=True)
    for m in(sys.argv[2:] or('sit','blink','hiss')):cat(m).save(f'{o}/cat_{m}.webp',quality=86)
