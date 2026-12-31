# The checks. One thing at a time, lit, and everything round it gone to dark: a mouth, an eye, two hands on a table, a cold glass, a bag. signs.py out.png|dir name...
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,cv2
from brush import *
G=lambda a,s:cv2.GaussianBlur(a.astype('f4'),(0,0),s)
S_=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
SK=[(0,'030607'),(.22,'0a1415'),(.45,'14282a'),(.68,'2b4648'),(.88,'56767a'),(1.05,'93aeb0')]   # skin nobody's looking at
def grid(h,w):y,x=np.mgrid[0:h,0:w].astype('f4');return x,y
def light(D,k=1.,l=(-.5,-.62,.62)):
    D=G(D,1.6);gx=cv2.Sobel(D,5,1,0)/8*k;gy=cv2.Sobel(D,5,0,1)/8*k;n=1/np.sqrt(1+gx*gx+gy*gy);l=np.array(l)/np.linalg.norm(l);L=np.clip((-gx*l[0]-gy*l[1]+l[2])*n,0,1);H=np.clip((-gx*l[0]-gy*l[1]+l[2])*n,0,1)**24;return L,H
def put(T,a,c):a=np.clip(a,0,1)[...,None];T[:]=T*(1-a)+(hx(c) if isinstance(c,str) else c)*a
def finish(T,F,reg,seed,fine=None,n=(1500,5200,9000),sz=(13,7,3.4)):
    img=T.copy()*.88
    for i,(q,m) in enumerate(zip(sz,n)):strokes(img,T,F,reg,q,m,seed+i,length=(4,10) if i else (5,10),jit=9)
    if fine is not None:img=img*(1-fine[...,None])+T*fine[...,None]
    return img
def end(img,seed,vig=1.):
    h,w=img.shape[:2];x,y=grid(h,w);r=np.hypot((x/w-.5)*1.7,(y/h-.5)*1.7);img=img*(1-.75*vig*S_(r,.45,1.25))[...,None];img=img+(noise(h,w,2.2,seed)*13)[...,None];return np.clip(img,0,255).astype('u1')
def teeth(g): # every tooth is its own shape: a flat pair in front, a smaller pair, two points, then the broad ones going back into the dark. 2: only front teeth, all the way round. 3: and another row behind
    w,h=1100,470;x,y=grid(h,w);r=np.random.RandomState([11,23,31,47][g]);u=(x-550)/470;au=np.abs(u);n1=noise(h,w,60,2);n2=noise(h,w,18,3);n3=noise(h,w,7,5);op=[0,0,0,34][g]
    yu=lambda u:88-26*np.cos(u*2.1)+74*np.abs(u)**2.5;yl=lambda u:366+op+22*np.cos(u*2.0)-120*np.abs(u)**2.5
    top,bot=yu(u)+n2*6+n1*7,yl(u)+n2*6-n1*7;ap=np.clip(np.minimum(y-top,bot-y)/5,0,1)*(au<1.02)
    D=np.zeros((h,w),'f4');d1=(top-y)/58;d2=(y-bot)/74;D+=64*np.exp(-((d1-.42)/.42)**2)*(1-.6*au**2)+80*np.exp(-((d2-.46)/.44)**2)*(1-.6*au**2)+n1*22+n2*9;D-=40*np.exp(-((au-1.04)/.09)**2);cr=np.abs(np.sin(u*58+n1*7+n2*3))**.6*6*((d1>0)&(d1<1)|(d2>0)&(d2<1.05));D-=cr
    L,H=light(D,.9);lipm=np.exp(-((d1-.4)/.5)**4)+np.exp(-((d2-.45)/.55)**4);T=ramp(np.clip(L*.72-.10+n2*.12,0,1),SK).astype('f4');put(T,lipm*.55,'3a2226');T*=(1+.55*lipm*(L-.35))[...,None];T+=(H*lipm*95)[...,None]*np.array([.9,1.,1.])
    # ---- the inside: how far forward everything is, and what colour it would be in daylight
    Z=np.full((h,w),-60.,'f4');A=np.zeros((h,w,3),'f4')+hx('1a0a0b');wet=np.zeros((h,w),'f4');reg=np.ones((h,w),'i4');tm=np.zeros((h,w),'f4')
    tg=np.exp(-(((x-550+n1*30)/250)**2+((y-(300+op))/62)**2)**2);Z=np.maximum(Z,-60+34*tg);put(A,tg*.8,'5a2628');wet+=tg*.4
    CO=[('c9ac6c','8a6a34','b7ad92'),('ddd2b4','b9a478','b4bcb8'),('e9e6da','d2cbb8','c3cdcd'),('d9d4c0','a89c7c','aeb6b2')][g];mid=lambda u:(226 if g<3 else 208)-12*np.abs(u)**2
    KU=[(100,'i'),(76,'l'),(84,'c'),(70,'p'),(66,'p'),(82,'m'),(70,'m')];KL=[(58,'j'),(62,'j'),(72,'c'),(68,'p'),(68,'p'),(84,'m'),(70,'m')]
    if g==2:KU=[(66,'i')]*9;KL=[(56,'j')]*11
    if g==3:KU=[(62,'i'),(60,'c'),(58,'i'),(58,'c'),(56,'i'),(56,'c'),(54,'i'),(50,'c'),(46,'i')];KL=[(50,'j'),(52,'c')]*5
    def row(K,up,back=0):
        nonlocal Z
        P=[];c=(r.randn()*5 if g==0 else 0)
        for sd in(1,-1):
            q=c*sd
            for i,(a,t) in enumerate(K):a*=1-.16*min(1,(q/470)**2)*1.;a*=1+r.randn()*[.05,.022,.004,.02][g];P.append((sd*(q+a/2),a,t,i,sd));q+=a*[.955,.945,.955,.94][g]
        base=np.full(w,0.);X1=np.arange(w)
        for cx,a,t,i,sd in sorted(P,key=lambda q:-abs(q[0])):
            uu=cx/470
            if abs(uu)>1.06:continue
            k=[1.,.35,0,.3][g];tw=r.randn()*.05*k;ty=r.randn()*6*k;rot=r.randn()*.35*k;X=x-550-cx-(y-mid(uu))*tw*(1 if up else -1);hw=a/2
            gum=((112 if up else 336+op) + (22 if up else -26)*abs(uu)**2+n2[:, int(np.clip(550+cx,0,w-1))].mean()*6+r.randn()*7*k)
            tip=mid(uu)+((4 if t in'i' else -6 if t=='l' else 5 if t=='c' else -5) if up else (op*1.5+(8 if t=='j' else 3 if t=='c' else 12)))+ty
            if g==2:tip=mid(uu)+(3 if up else 7);gum=(92 if up else 352)+(26 if up else -40)*abs(uu)**2
            if back:gum,tip=(gum+24,tip+30) if up else (gum-24,tip-30)
            if g==0 and up and t=='i' and sd==1:tip-=13
            v=(y-gum)/(tip-gum);vv=np.clip(v,-.2,1.05);neck={'i':.80,'l':.76,'c':.80,'p':.78,'m':.86,'j':.70}[t];W=neck+(1-neck)*S_(vv,-.05,.62)
            q=X/(hw*W);qa=np.abs(q);n_=n3*.05+n2*.03
            end_={'i':.05*qa**4+.012*np.cos(q*9),'l':.10*qa**3,'c':.24*(np.sqrt(qa**2+.07)-.265),'p':.12*(np.sqrt(qa**2+.10)-.316),'m':.022*np.cos(q*7)+.07*qa**3,'j':.03*qa**5}[t]
            m=S_(1-qa,0,.055)*S_(1-v-end_+n_*(.5 if g==0 else .15),0,.035)*S_(v+.10,0,.03)
            z=(1-np.clip(qa,0,1)**2.7)**.62*hw*.62+7*np.exp(-((vv-.26)/.3)**2)-10*S_(vv,.72,1.05)+q*rot*hw*.45
            if t in'ijl':z+=1.9*np.cos(q*np.pi*2.1)*S_(vv,.2,.8)*(1-qa**4)+.12*np.sin(vv*46+n2*5)*(1-qa**2)
            if t in'cpm':z+=5*np.exp(-(q/.30)**2)*S_(vv,.1,.6)
            if t=='m':z-=5*np.exp(-(q/.12)**2)*S_(vv,.45,.9)
            zz=z-46*abs(uu)**1.7-(20 if back else 0)+(0 if up else -7);on=(m>.02)&(zz*m+(1-m)*-60>Z-2)
            col=hx(CO[0])*np.ones((h,w,3),'f4');tn=r.randn()*.10*[1,.7,.15,.5][g];col*=1+tn;put(col,S_(.42-v+n2*.3,0,.4)*[.85,.6,.4,.6][g],CO[1]);put(col,S_(v,.70,1.)*[.35,.5,.6,.4][g]*(t in'ijl'),CO[2]);col*=(1+.07*noise(h,w,5,int(60+i+sd))[...,None]+.05*np.sin(q*21+n1*6)[...,None])
            if g==0:
                put(col,S_(.20-v+n2*.35+n3*.12,0,.18)*.8,'5b3a18');put(col,S_(qa,.66,1.)*.55,'4a3014');k=r.rand()
                if (i,sd,up)==(1,-1,1):col=col*.45+np.array([52,54,52],'f4')*.55
                if (i,sd,up)==(3,1,0) or (i,sd,up)==(5,-1,1):put(col,np.exp(-(((q+n3*.5)/.42)**2+((v-.80)/.20)**2)**2),'20262a')
                if k<.35:put(col,np.exp(-(((q-.7+n3*.5)/.3)**2+((v-.55)/.16)**2))*.9,'2a180c')
                if k>.62:cl=np.abs(q-.2*np.sin(v*7+i)-.1);put(col,np.exp(-(cl/.035)**2)*S_(v,.3,.5)*.5,'5a4326')
            if g in(1,3):put(col,S_(qa,.78,1.)*.35,'7a6a48')
            if back:col=col*.62
            a_=(m*on)[...,None];A[:]=A*(1-a_)+col*a_;Z=np.where(on,np.maximum(Z,-60)*(1-m)+zz*m,Z);reg[(m>.5)&on]=2+(i*2+(sd>0))+(40 if up else 80)+back*200;tm[:]=np.maximum(tm*(1-m*on),m*on);wet[:]=wet*(1-m*on)+m*on
            # the gum: comes down between the teeth in a point, thinner over the root
            if not back:
                qq=X/(hw*1.10);ed=[.02,.0,-.02,.03][g]+(.20 if g!=2 else .13)*np.abs(qq)**2.6+n2*.025-(.05*r.rand() if g==0 else 0);gm=S_(1-np.abs(qq),0,.10)*S_(ed-v,0,.035);over=gm>.02
                gz=(5+9*np.exp(-((v-ed+.10)/.11)**2)+5*np.exp(-(qq/.5)**2)*S_(-v,0,.5)-4*np.abs(qq)**3)-46*abs(uu)**1.7-(0 if up else 7)+n3*2.2;gc=ramp(np.clip(.60+n2*.22+n1*.10-.16*np.exp(-((v-ed+.04)/.05)**2)*(2.2 if g==0 else .7),0,1),[(0,'3a1013'),(.35,'7a3236'),(.7,'a85a58'),(1.,'c98a80')]).astype('f4')
                a_=gm[...,None];A[:]=A*(1-a_)+gc*a_;Z=np.where(over,Z*(1-gm)+gz*gm,Z);reg[gm>.5]=600+int(up);wet[:]=np.maximum(wet*(1-gm),gm*.75);tm[:]=tm*(1-gm)
    if g==3:row([(50,'c'),(48,'i')]*5,1,1);row([(44,'c')]*11,0,1)
    row(KL,0);row(KU,1)
    L2,_=light(Z,1.05,(-.42,-.60,.68));l=np.array((-.30,-.52,.80));l/=np.linalg.norm(l);Zs=G(Z,2.0);gx=cv2.Sobel(Zs,5,1,0)/8*.8;gy=cv2.Sobel(Zs,5,0,1)/8*.8;nn=1/np.sqrt(1+gx*gx+gy*gy);sp=np.clip((-gx*l[0]-gy*l[1]+l[2])*nn,0,1)**46*S_(n3+.45,0,.35)
    ao=np.clip((G(np.maximum(Z,-60),13)-Z)/26,0,1)*.55+np.clip((G(np.maximum(Z,-60),4)-Z)/12,0,1)*.45;sh=S_((y-top)/70,0,1)*S_((bot-y)/34,0,1)*(1-.80*S_(au,.30,1.0));dep=np.clip((Z+62)/46,0,1)
    In=A*((.16+1.02*L2)*(1-.75*ao)*(.16+.84*sh)*(.10+.90*dep))[...,None]*np.array([.98,1.0,.98]);In+=(sp*wet*(.25+.75*sh)*(1-.6*au)*[120,165,205,170][g])[...,None]*np.array([.92,1.,1.])
    a=ap[...,None];T=T*(1-a)+In*a;Fd=np.where(ap>.5,Z*.9,D);F=flow(G(Fd,3)/60,8,5);img=finish(T,F,reg,g*7+3,ap*.62,n=(1300,5200,12000),sz=(11,6,2.7))
    ink=Ink(h,w,5);X=np.linspace(-1.0,1.0,60)
    for f,a in((yu,6),(yl,4)):ink.line(np.stack([550+X*470,f(X)],1).astype('f4'),a,.95,'belly')
    ink.on(img,'020404',soft=1.6,mul=.95);q=Ink(h,w,8)
    for _ in range([5,2,1,3][g]):a=r.uniform(-.5,.5);yy=mid(a);q.line(np.array([[550+a*470,yy-10],[551+a*470+r.randn()*3,yy+16+op]],'f4'),1.4,.5)
    q.on(img,'cfe0dc',soft=1,mul=.4)
    return end(img,g+3)
def eye(g):
    w,h=720,640;x,y=grid(h,w);r=np.random.RandomState(5+g);cx,cy=356,318;n1=noise(h,w,80,2);n2=noise(h,w,24,3);n3=noise(h,w,8,4);A=232;u=(x-cx)/A
    up,lo=[(92,66),(124,78),(140,84),(158,100)][g];sk=np.clip(1-np.abs(u)**2.3,0,None);T_=cy-up*sk**.72+10*u;B_=cy+lo*sk**.80+10*u+14*u*u;m=np.clip(np.minimum(y-T_,B_-y)/3.5,0,1)*(np.abs(u)<1)
    # the face goes away from it on all sides
    D=np.zeros((h,w),'f4');dt=(T_-y);db=(y-B_);D+=46*np.exp(-((dt-26)/26)**2)+30*np.exp(-((db-16)/16)**2)+70*S_(dt,60,190)-34*np.exp(-((dt-62)/12)**2)*(np.abs(u)<1.1)+n1*40+n2*9+n3*2.5;D+=34*np.exp(-((db-74-18*u)/40)**2);D+=90*S_(-u,.95,1.7)
    for k in range(5):q=db-34-k*17-22*u*u+n1*18;D-=(7-k)*np.exp(-(q/4.5)**2)*(np.abs(u+.05*k)<1.05)
    L,H=light(D,.85);T=ramp(np.clip(L*.70-.15+n2*.12+n3*.06,0,1),SK).astype('f4');put(T,np.exp(-(np.minimum(np.abs(dt),np.abs(db))/20)**2)*(np.abs(u)<1.12)*.35,'4a2a2c' if g==0 else '2c2426');T+=(H*26)[...,None]
    # the ball
    R=np.hypot(x-cx,(y-cy)*1.02);z=np.clip(1-(R/300)**2,0,1);ls=np.clip(.30+.66*z-.0010*(x-cx)+n3*.03,0,1);S=ramp(ls,[(0,'151a1b'),(.4,'5c6664'),(.7,'aab2aa'),(.92,'dfe2d6'),(1.1,'fbfbf0')]).astype('f4')
    if g==0:put(S,S_(R,90,235)*.62+.10,'b0474a');put(S,np.clip(n2*1.6,0,1)*S_(R,100,200)*.6,'8f2226')
    elif g==1:put(S,S_(R,120,240)*.30,'b06a66')
    V=Ink(h,w,9)
    for i in range([64,16,3,0][g]):
        a=r.uniform(0,6.283);sd=1 if np.cos(a)>0 else -1;p=np.array([cx+sd*r.uniform(195,232),cy+r.uniform(-60,60)]);d=np.array([-sd*1.,r.uniform(-.35,.35)]);Q=[p.copy()]
        for _ in range(r.randint(4,9)):d=d+r.randn(2)*.45;d/=np.linalg.norm(d);d[0]=-sd*abs(d[0]);p=p+d*r.uniform(8,17);Q.append(p.copy())
        V.line(spline(np.array(Q,'f4')),r.uniform(1.3,3.2),.8,'in')
    V.on(S,'8c1a1e',soft=.9,mul=.85 if g==0 else .6)
    put(S,np.exp(-(np.hypot((x-cx+214)/26,(y-cy-6)/22))**2),'a8605c')
    ir=98;pr=[24,40,66,91][g];ang=np.arctan2(y-cy,x-cx);fb=np.interp((ang+np.pi)*57.3,np.arange(361),np.r_[(q:=np.random.RandomState(3).rand(360)),q[0]]).astype('f4');fb2=np.interp((ang+np.pi)*114.6%360,np.arange(361),np.r_[(q:=np.random.RandomState(8).rand(360)),q[0]]).astype('f4');t=R/ir
    I=ramp(np.clip(.26+.34*fb+.22*fb2+.34*np.exp(-((t-(pr/ir+.16))/.13)**2)-.45*S_(t,.80,1.)+.18*(y-cy)/ir,0,1),[(0,'0b1311'),(.3,'2f4538'),(.55,'5f7c5e'),(.8,'9db089'),(1.,'d8d9b0')]).astype('f4');a=S_(-(R-ir),-3,3);put(S,a,I);put(S,np.exp(-((R-ir)/5)**2)*.8,'0a1010');put(S,S_(-(R-pr-n3*3),-2.5,2.5),'020303')
    S*=(1-.72*np.exp(-np.clip(y-T_,0,None)/26))[...,None];S*=(1-.35*np.exp(-np.clip(B_-y,0,None)/12))[...,None]
    if g<3:
        for q,(dx,dy,rr,al) in enumerate(((-34,-38,17,1.),(30,34,8,.45))):
            k=S_(-np.maximum(np.abs(x-cx-dx)/rr,np.abs(y-cy-dy)/(rr*1.25)),-1.1,-.8)*al;put(S,k,'f4fffb')
    else:put(S,np.exp(-(np.hypot(x-cx+30,y-cy+40)/9)**2)*.25,'c0d0cc')
    T=T*(1-m[...,None])+S*m[...,None];reg=np.where(m>.5,2,1).astype('i4');F=flow(G(D,4)/60,8,5);img=finish(T,F,reg,g*5+2,G(m,1)*.9)
    ink=Ink(h,w,5);U=np.linspace(-1,1,60);c_=np.clip(1-np.abs(U)**2.3,0,None);tp=np.stack([cx+U*A,cy-up*c_**.72+10*U],1).astype('f4');bt=np.stack([cx+U*A,cy+lo*c_**.80+10*U+14*U*U],1).astype('f4');ink.line(tp,11,1.,'belly');ink.line(bt,4,.85,'belly')
    ft=tp.copy();ft[:,1]-=34+20*(1-U*U);ink.line(ft[3:-3],5,.7,'belly')
    for i in range(46):
        k=r.randint(4,56);p=tp[k];a=U[k]*1.0+r.randn()*.16;l=r.uniform(18,40)*(.7+.3*abs(U[k]));ink.line(spline(np.array([p,p+np.array([np.sin(a)*l*.5,-l*.35]),p+np.array([np.sin(a)*l*1.05,-l*.95])],'f4')),r.uniform(2,3.6),.9,'in')
    for i in range(26):
        k=r.randint(8,54);p=bt[k];a=U[k]+r.randn()*.2;l=r.uniform(8,19);ink.line(np.array([p,p+np.array([np.sin(a)*l,l])],'f4'),1.8,.7,'in')
    ink.on(img,'030506',soft=.8,mul=.95);wt=Ink(h,w,6);wb=bt.copy();wb[:,1]-=5;wt.line(wb[8:-8],3.4,.8);wt.on(img,'dff0ea',soft=1,mul=.6 if g else 1.)
    if g==0:tr=Ink(h,w,7);tr.line(spline(np.array([[cx-150,cy+62],[cx-158,cy+130],[cx-150,cy+210],[cx-160,cy+290]],'f4')),7,.8,wob=.4);tr.on(img,'a8c4c0',soft=2,mul=.55)
    return end(img,g+3)
def table(h,w,s=4):
    x,y=grid(h,w);n=cv2.resize(np.random.RandomState(s).rand(h//3,14).astype('f4'),(w,h),interpolation=cv2.INTER_CUBIC)-.5;L=.34+n*.34+noise(h,w,90,s)*.22+noise(h,w,14,s+1)*.12-.5*np.exp(-((y%(h/2.4))/3)**2)*.6;return ramp(np.clip(L,0,1),[(0,'05090a'),(.3,'111d20'),(.55,'22363a'),(.85,'41585b'),(1.,'6f8687')]).astype('f4')
def hands(g):
    from close import hand
    q=hand(g,1100,760);q=q[70:600];h,w=q.shape[:2];a=G(q[...,3]/255.,.8);C=q[...,:3].astype('f4');l=C@np.array([.3,.59,.11],'f4')/255;sat=(C-(C@np.array([.3,.59,.11],'f4'))[...,None]);P=ramp(np.clip(l*1.10,0,1),[(0,'060a0b'),(.25,'2a3838'),(.5,'6f7f7a'),(.75,'b9c2b6'),(.95,'eef0e2')]).astype('f4')+sat*.42
    T=table(h,w);im=T.copy();strokes(im,T,np.zeros((h,w),'f4'),np.ones((h,w),'i4'),9,3000,3,length=(6,12),jit=6)
    sh=np.roll(np.roll(G(a,14),16,0),12,1);im*=(1-.75*sh)[...,None];im=im*(1-a[...,None])+P*a[...,None];return end(im,g,.8)
def breath(g): # a cold glass, held up to the light
    w,h=720,640;x,y=grid(h,w);T=ramp(np.clip(.10+noise(h,w,120,2)*.2+.22*np.exp(-(np.hypot(x-360,y-300)/300)**2),0,1),SK).astype('f4');n1=noise(h,w,60,7+g);n2=noise(h,w,16,8);n3=noise(h,w,5,9)
    t=(y-60)/520;hw=182-34*t;q=(x-360)/hw;ins=S_(1-np.abs(q),0,.02)*S_(t,0,.01)*S_(1-t,0,.01);ed=np.exp(-((np.abs(q)-.965)/.028)**2)*S_(t,0,.01)*S_(1-t,0,.01);put(T,ins*.25,'2c4648')
    d=np.hypot((x-352)/[165,96,40,185][g],(y-255)/[150,84,30,215][g])+n1*.7+n2*.25;mi=S_(1.05-d,0,[.55,.6,.8,.35][g])*[.92,.66,.30,1.][g]*S_(1-np.abs(q),.05,.12)
    if g==3: # it's on the inside. something wiped at it
        for i,(fx,fy,fl,fw) in enumerate(((286,180,118,17),(326,150,140,18),(368,146,146,18),(408,166,128,16),(262,290,84,17))):
            X,Y=x-fx-(y-fy)*(.10*(i-1.5) if i<4 else -.5),y-fy;mi*=1-.93*np.exp(-(np.abs(X)/fw)**3)*S_(Y,-8,8)*S_(fl-Y,-10,20)
        mi*=1-.93*np.exp(-(np.hypot((x-342)/66,(y-352)/58))**4)
    put(T,mi*ins*(.86+n3*.5),np.array([176,204,200],'f4')*(1+n2*.3)[...,None]);dr=Ink(h,w,4);r=np.random.RandomState(g)
    for i in range([9,4,0,16][g]):X=r.uniform(270,440);Y=r.uniform(230,340);l=r.uniform(40,170);dr.line(spline(np.array([[X,Y],[X+r.randn()*4,Y+l/2],[X+r.randn()*6,Y+l]],'f4')),r.uniform(2.5,5),.9,wob=.4)
    F=np.zeros((h,w),'f4')+1.5;im=finish(T,F,(ins>.5).astype('i4')+1,g+4,ins*.55);dr.on(im,'0f2022',soft=1.4,mul=.75);im=im*(1-ed[...,None]*.75)+hx('c8dcd6')*ed[...,None]*.75
    for yy,rx,ry,al in((60,182,20,.9),(580,148,15,.7)):k=np.exp(-((np.hypot((x-360)/rx,(y-yy)/ry)-1)/.05)**2)*al;im=im*(1-k[...,None])+hx('b9cfca')*k[...,None]
    k=np.exp(-((q+.72)/.05)**2)*S_(t,.05,.2)*S_(.8-t,0,.2)*.5;im=im*(1-k[...,None])+hx('eafff8')*k[...,None];return end(im,g)
def bag(g): # 0: what people carry. 1: that, and pieces of other people's front doors
    w,h=900,600;T=table(h,w,9)*.9;x,y=grid(h,w);n1=noise(h,w,70,3);n2=noise(h,w,20,4);D=np.zeros((h,w),'f4');e=np.hypot((x-450)/370,(y-310)/215)+n1*.18;out=S_(1.12-e,0,.03);hole=S_(.80-e+n2*.05,0,.04);D+=70*np.exp(-((e-.95)/.13)**2)+n2*16+np.abs(np.sin(np.arctan2(y-310,x-450)*13+n1*6))*9
    L,H=light(D);C=ramp(np.clip(L*.8-.05+n2*.15,0,1),[(0,'0a0a08'),(.4,'2b2a22'),(.7,'5a5544'),(1.,'a09a80')]).astype('f4');C=C*(1-hole[...,None])+hx('070908')*hole[...,None];hole*=0
    U=np.zeros((h,w),'f4');nr=[1];rg=np.ones((h,w),'i4')
    def it(cx,cy,a,W,H_,col,z=16,rnd=6.,hol=0): # a lit lump of something
        X=(x-cx)*np.cos(a)+(y-cy)*np.sin(a);Y=-(x-cx)*np.sin(a)+(y-cy)*np.cos(a);q=(np.abs(X/W)**rnd+np.abs(Y/H_)**rnd)**(1/rnd);m=S_(1-q,0,.05)
        if hol:m*=1-S_(hol-q,0,.06)
        U[:]=np.maximum(U,m);nr[0]+=1;rg[m>.5]=nr[0];sh=np.roll(np.roll(G(m,7),9,0),6,1);T[:]=T*(1-.7*sh*(1-m))[...,None];l,s=light(z*np.clip(1-q**4,0,1)*3+n2*5,.6);T[:]=T*(1-m[...,None])+ramp(np.clip(l*.95+n2*.2,0,1.05),[(0,'060606'),(.45,col[0]),(.8,col[1]),(1.05,col[2])])*m[...,None]+(s*m*60)[...,None];return X,Y,m
    CL=('2f3d3f','6d807e','b4c4bc');X,Y,m=it(270,330,.10,150,112,CL,12,9)
    for k,(yy,b) in enumerate(((-66,.0),(-30,.05),(8,-.04),(46,.03),(80,.0))):q=np.exp(-((Y-yy-b*X-n1*10)/5)**2)*m;put(T,q*.55,'131c1d');put(T,np.exp(-((Y-yy-b*X-n1*10+9)/6)**2)*m*.25,'d8e4de')
    X,Y,m=it(700,440,-.18,86,58,('3a1d1a','7c4238','c08a74'),16,5);put(T,np.exp(-((Y+20)/2)**2)*m*.8,'160a08');it(700+4,440-20,-.18,13,9,('5a4218','b08c3e','f2dc92'),12,2)
    X,Y,m=it(600,220,.12,82,112,('5f5a48','b3ab90','ece6cc'),5,14);
    for k in range(7):put(T,np.exp(-((Y+72-k*20)/1.6)**2)*m*(np.abs(X)<64-(k%3)*9),'2b2a28')
    it(470,470,1.35,15,70,('5a5e5c','a9b0aa','f0f4ea'),14,4)
    BR=('5a4218','b08c3e','f2dc92')
    if g:
        for a,cx,cy in((.35,445,330),(-.55,560,430),(1.2,400,140)):
            for s in(-1,1):
                px,py=cx+s*32*np.cos(a),cy+s*32*np.sin(a);X,Y,m=it(px,py,a,28,50,BR,8,9)
                for yy in(-30,0,30):put(T,np.exp(-(np.hypot(X-4,Y-yy)/6)**2)*1.2,'0e0b06')
            it(cx,cy,a,8,54,BR,18,3)
        X,Y,m=it(790,270,0,40,40,BR,18,2);put(T,np.exp(-((np.hypot(X,Y)-24)/3)**2),'2a1d08');X,Y,m=it(790,270,0,15,15,('8a8878','d8d4c0','ffffff'),16,2)
        X,Y,m=it(180,495,.2,66,22,BR,10,7);put(T,np.exp(-(np.abs(X/40)**6+np.abs(Y/7)**6)),'0c0904')
    im=finish(T,n1*.25,rg,g+4,U*.7);return end(im,g)
N={**{f'teeth_{i}':(teeth,i) for i in range(4)},**{f'eye_{i}':(eye,i) for i in range(4)},**{f'palms_{i}':(hands,i) for i in range(4)},**{f'glass_{i}':(breath,i) for i in range(4)},'bag_0':(bag,0),'bag_1':(bag,1)}
def job(n):
    try:f,g=N[n];return n,f(g)
    except Exception:import traceback;traceback.print_exc();return n,None
if __name__=='__main__':
    from multiprocessing import Pool
    o=sys.argv[1];A=sys.argv[2:] or list(N)
    with Pool(4) as p:R=p.map(job,A,1)
    if os.path.isdir(o):
        from PIL import Image
        for n,im in R:Image.fromarray(im).resize((560,int(560*im.shape[0]/im.shape[1])),Image.LANCZOS).save(f'{o}/x_{n}.webp',quality=70,method=6)
        sys.exit()
    O=[cv2.copyMakeBorder(q,0,440-q.shape[0],0,600-q.shape[1],cv2.BORDER_CONSTANT) for q in(cv2.resize(im,None,fx=min(600/im.shape[1],440/im.shape[0]),fy=min(600/im.shape[1],440/im.shape[0]),interpolation=cv2.INTER_AREA)[...,::-1] for n,im in R if im is not None)]
    while len(O)%4:O.append(O[0]*0)
    cv2.imwrite(o,np.vstack([np.hstack(O[i:i+4]) for i in range(0,len(O),4)]))
