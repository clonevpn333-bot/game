# What you see when you ask to see their hands, and what's left when somebody's been shot. close.py out.png|dir [height]
#   hand_0 bitten and dirty, 1 too clean, 2 all the same, 3 full of soil
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from reveal import *
FB=BODYF[(BODYF<13380).all(1)]
class Hands(Rev):
    def __init__(s,g):
        s.kind,s.t,s.g,s.seed='it',1,g,3;POSES['_h']=lambda P,turn,arm,all_:None;One.__init__(s,'karl',{},pose='_h');s.after()
        s.X=dict(s.X,wash=None)
    def after(s):
        S=s.S;V=BASE.copy();J={n:V[i].mean(0) for n,i in BM['joints'].items()};S.out=[];s.nl=[];s.kn=[];s.co=[];w=WT[:13380]
        for sd,o in(('L',1),('R',-1)):
            k=w[:,under('lowerarm01.'+sd)].sum(1)>.55;f=FB[k[FB].all(1)];c=J['wrist.'+sd+'____head'];tip=J[f'finger3-3.{sd}____tail'];ax=J[f'finger3-1.{sd}____head']-c;ax/=np.linalg.norm(ax);lat=J[f'finger5-1.{sd}____head']-J[f'finger2-1.{sd}____head'];lat-=ax*(lat@ax);lat/=np.linalg.norm(lat);nr=np.cross(ax,lat)
            bk=V[np.argmin(((V[:13380]-(c+ax*.6))**2).sum(1))]
            # back of the hand to you, fingers up, thumbs in the middle: 5th finger is on the outside
            A=np.stack([lat,ax,nr]);G=np.array([[o*1.,.0,0],[0,1.,0],[0,0,1.]]);
            if np.linalg.det(A)*o<0:G[2,2]=-1
            R_=rot((0,0,1),-o*.13)@rot((1,0,0),-.12)@(G.T@A);p=np.array([o*.93,-.72,0]);T=lambda q:(q-c)@R_.T+p
            Y=T(V[:13380]);wr=w[:,under('wrist.'+sd)].sum(1);arm=f[(wr[f]<.4).all(1)];S.out.append((Y,f,BASE[:13380],1));al=wr<.35;Z=Y.copy();N=np.zeros_like(Y);Nn=vnorm(np.r_[Y,np.zeros((len(V)-13380,3))],f)[:13380];Z+=Nn*.10;S.out.append((Z,arm,BASE[:13380],3))
            s.co+=[(T(J[f'finger{j}-1.{sd}____head']),T(c)) for j in(2,3,4,5)]
            for j in range(1,6):a,b=T(J[f'finger{j}-3.{sd}____head']),T(J[f'finger{j}-3.{sd}____tail']);s.nl.append((a,b,j,o));s.kn+=[(T(J[f'finger{j}-{q}.{sd}____head']),T(J[f'finger{j}-{q}.{sd}____tail']),j) for q in((2,3) if j>1 else(3,))]
        S.ow=[None]*len(S.out);s.st=[q[0] for q in S.out];S.V=V
    def hair(s,img):s.hm=np.zeros((s.h,s.w,4),'f4')
    def dress(s,img):pass
    def region(s,i,x,y,r):pass
    def garments(s,T):
        M=s.M;h,w=s.h,s.w;L=.20+.85*np.clip(M['n']@M['key'],0,1)*(.25+.75*M['lit'])-M['ao']*.22;s.GL=L.astype('f4');s.i=M['id'].copy();s.fo=np.zeros((h,w),'f4');m=M['id']==3;T[m]=ramp(L+noise(h,w,14,5)*.12,[(0,'0b0a0b'),(.3,'1d1a1a'),(.6,'3a322c'),(.9,'5d5142')])[m]
        m=M['id']==1;n=noise(h,w,40,7)*.10+noise(h,w,9,8)*.05;K=ramp(L*.92+n,[(0,'1c0f0d'),(.22,'4a2b22'),(.45,'8a5a44'),(.66,'bf8d69'),(.88,'e3bd92'),(1.05,'f4dcb8')]);T[m]=K[m]
    def hands(s,img):
        h,w,g=s.h,s.w,s.g;r=np.random.RandomState(g+5);ink=Ink(h,w,31);k=s.M['k'];dirt=(.42,.03,0,.72)[g];n=noise(h,w,.12*k,3)+noise(h,w,.04*k,4)
        sk=(s.M['id']==1);gr=np.zeros((h,w),'f4')
        for a,b,j,o in s.nl:
            d=(b-a)/np.linalg.norm(b-a);sd=np.array([d[1],-d[0],0]);P=lambda u,v:s.S.pt((a+(b-a)*u+sd*v)[None])[0,:2];W_=(.070 if j==1 else .044 if j==5 else .056);l0,l1=(.40,1.04) if g!=2 else(.40,1.22);
            if g==0:l1=.90+r.rand()*.06
            if g==3:l1=1.10+r.rand()*.12
            gone=(g==1 and j==4 and o==1);th=np.linspace(0,np.pi,9)
            # nail: a round cuticle, straight sides, an end that depends on who it is
            base=[P(l0+.14-.30*np.sin(t),-W_*np.cos(t)) for t in th];tipn=[P(l1+(0 if g==2 else .07*np.sin(t))+(r.randn()*.030 if g in(0,3) else 0),W_*np.cos(t)*.94) for t in th];Q=np.array(base+tipn,'f4')
            m=Ink(h,w,1);m.fill(Q);mm=(m.m/255.).astype('f4')[...,None];col=hx({0:'c79a7c',1:'e6cdb8',2:'efe8d6',3:'a89a80'}[g]) if not gone else hx('b77f68');lx=np.clip(s.GL,.2,1.)[...,None];img[:]=img*(1-mm)+(col*(.35+.75*lx))*mm
            if not gone:
                hl=Ink(h,w,2);hl.line(spline(np.array([P(.55,-W_*.45),P(.78,-W_*.5),P(l1-.1,-W_*.4)],'f4')),.028*k,.7);hl.on(img,'fff4dc',soft=1.5,mul=(.3,.6,.9,.12)[g])
                lu=Ink(h,w,2);lu.fill(np.array([P(l0+.12-.26*np.sin(t),-W_*.8*np.cos(t)) for t in th]+[P(l0+.10,0)],'f4'));lu.on(img,'f6e6d2',soft=2,mul=(.25,.5,.0,.1)[g])
            ink.line(spline(np.array(base,'f4')),.013*k,.85);ink.line(np.array([base[0],tipn[-1]],'f4'),.011*k,.8);ink.line(np.array([base[-1],tipn[0]],'f4'),.011*k,.8);ink.line(spline(np.array(tipn,'f4')),(.022,.010,.010,.02)[g]*k,1.)
            if g in(0,3):
                di=Ink(h,w,3);di.line(spline(np.array(tipn,'f4')),(.035,.085)[g==3]*k,1.,scr=2,wob=.8);di.line(spline(np.array(base,'f4')),(.018,.045)[g==3]*k,.9,scr=2,wob=.6);di.on(img,'17120f' if g==0 else '2a2724',soft=1.2,mul=.92)
            if g==3: # roots
                for q in range(3):
                    p0=P(l1,r.uniform(-1,1)*W_);pt=[p0];an=r.uniform(-.9,.9)
                    for z in range(4):an+=r.randn()*.6;pt.append(pt[-1]+np.array([np.sin(an)*o,-np.cos(an)*.6+.45*z*.4])*.07*k)
                    ink.line(spline(np.array(pt,'f4')),.022*k,.9,'in')
            c0=P(.5,0);yy,xx=np.mgrid[0:h,0:w];gr+=np.exp(-(((xx-c0[0])**2+(yy-c0[1])**2)/(.34*k)**2))
        a=np.clip((n*1.3+gr*.9-.62)*2.2,0,1)*sk*dirt;a=a.astype('f4')[...,None];img[:]=img*(1-a*.8)+hx('2b211b')*(a*.8)
        if g==0: # a plaster
            a,b,j,o=s.nl[1];d=(b-a)/np.linalg.norm(b-a);sd=np.array([d[1],-d[0],0]);P=lambda u,v:s.S.pt((a+(b-a)*u+sd*v)[None])[0,:2];q=Ink(h,w,1);q.fill(np.array([P(-.55,-.19),P(.12,-.18),P(.16,.18),P(-.5,.19)],'f4'));q.on(img,'c9a07c',soft=1.2,mul=.95);ink.line(np.array([P(-.55,-.19),P(.12,-.18),P(.16,.18),P(-.5,.19),P(-.55,-.19)],'f4'),.018*k,.7)
        # knuckles and the lines over them
        kn=Ink(h,w,33)
        for a,b,j in s.kn:
            d=(b-a)/np.linalg.norm(b-a);sd=np.array([d[1],-d[0],0]);P=lambda u,v:s.S.pt((a+d*u+sd*v)[None])[0,:2]
            for q in(-.03,.0,.03):e=r.uniform(.03,.055);kn.line(spline(np.array([P(q,-e),P(q*1.7+r.randn()*.008,0),P(q,e*r.uniform(.7,1))],'f4')),.007*k,.8,'belly')
        kn.on(img,'4a261a',soft=1.2,mul=.62)
        # the cords in the back of it
        for a,b in s.co:
            for o_,c_,m_ in((.0,'f6dcb4',.30),(.045,'5a3022',.34)):
                q=Ink(h,w,9);d=(b-a)/np.linalg.norm(b-a);sd=np.array([d[1],-d[0],0])*o_;q.line(spline(np.array([s.S.pt((a+(b-a)*u+sd+np.array([r.randn()*.008,0,0]))[None])[0,:2] for u in(0,.3,.6,.9)],'f4')),.030*k,.9,'belly');q.on(img,c_,soft=2.2,mul=m_)
        J=s.S.JW;ink.on(img,'140c0a',soft=.7)
class Heap(Rev): # what comes out of one of them. it goes on moving, so there are two of it
    def __init__(s,g):s.kind,s.t,s.g,s.seed='it',1,g,3;POSES['_h']=lambda P,turn,arm,all_:None;One.__init__(s,'karl',{'mouth-open':1.,'mouth-parling':.8,'eye-*-opened-up':1.},pose='_h');s.PAL={**s.PAL,15:FL,18:DE,17:BO};s.after()
    def after(s):
        S=s.S;Q=S.V.copy();QJ=S.JW;S.out=[(Q,np.zeros((1,3),int),BASE,15)];r=np.random.RandomState(4);g=s.g;s.X=dict(s.X,rest={},wash=None,mask=None)
        U,W_=70,40;P=[]
        for a in range(W_):
            for b in range(U):
                th=b/(U-1)*np.pi*2;v=a/(W_-1);rad=2.5*np.sin(v*np.pi/2)**.8*(1+.13*np.sin(th*3+g*.5)+.09*np.sin(th*7+v*9));P.append([rad*np.cos(th)*1.25,1.55*np.cos(v*np.pi/2)**1.2+.16*np.sin(th*5+v*13+g)*np.sin(v*np.pi)+.10*np.sin(th*11-v*21),rad*np.sin(th)*.7])
        F=[]
        for a in range(W_-1):
            for b in range(U-1):q=a*U+b;F+=[(q,q+1,q+U),(q+1,q+U+1,q+U)]
        P=np.array(P);F=np.array(F);S.out.append((P,F,np.array([[9.,0,0]]*len(P)),15));S.out.append((P*[1.02,.999,1.02],F[:,::-1],np.array([[9.,0,0]]*len(P)),15))
        w=WT[:13380];hw=w[:,under('neck02')].sum(1);hf=FB[((hw>.5)&(BASE[:13380,2]>-.5))[FB].all(1)];hc=(QJ['eye.L____head']+QJ['eye.R____head'])/2
        for p,d,sc,ro in(((-1.75,.78,1.0),(-.55,.35,1),.60,.7+g*.12),((.15,1.05,1.15),(.05,.22-.08*g,1),.72,-.35),((1.75,.70,1.0),(.55,.25,1.),.56,1.7-g*.2),((-.75,1.62,.45),(-.2,.55,1.),.52,.3+g*.2),((1.0,1.62,.3),(.35,.6,.9),.50,-.9)):
            d=np.array(d,float);d/=np.linalg.norm(d);W1=((Q-hc)*sc)@rot((0,0,1),ro).T@between(np.array([0,0,1.]),d).T+p;S.out.append((W1,hf,BASE,18))
        for p,d,sc,tw,sd in(((-2.3,.5,.6),(-1.,.55+.15*g,.4),.52,.3,'R'),((.45,1.75,.2),(.25,1.,.1),.55,-.4+g*.3,'L'),((2.5,.45,.7),(1.,.25,.5),.50,1.,'L'),((-1.5,1.35,.2),(-.65,1.,.0),.50,.8,'R'),((-.65,.55,1.4),(-.35,-.15,1.),.46,.2,'L')):
            q=w[:,under('lowerarm01.'+sd)].sum(1)>.5;f=FB[q[FB].all(1)];a=QJ['lowerarm01.'+sd+'____head'];ax=QJ[f'finger3-1.{sd}____head']-a;d=np.array(d,float);d/=np.linalg.norm(d);S.out.append(((Q-a)@between(ax/np.linalg.norm(ax),d).T@rot(d,tw).T*sc+p,f,BASE,18))
        for j in range(44):
            a=np.array([r.uniform(-2.6,2.6),r.uniform(.1,1.4),r.uniform(.3,1.1)]);b=a+[r.uniform(-1.4,1.4),-r.uniform(.1,.9),r.uniform(.2,.9)];b[1]=max(.02,b[1]);c=(a+b)/2+[0,.35,.2];q=spline([a,c,b],14);s.tube(q,.07*np.linspace(1,.3,len(q)),15)
        S.ow=[None]*len(S.out);s.st=[o[0] for o in S.out]
    def hair(s,img):s.hm=np.zeros((s.h,s.w,4),'f4')
    def hands(s,img):pass
    def dress(s,img):pass
    def region(s,i,x,y,r):pass
    def folds(s):s.fo=np.zeros((s.h,s.w),'f4');return s.fo
    def stain(s,T,i,x,y,L):
        h,w=s.h,s.w;r=s.M['rest'];X_,Y,Z=r[...,0],r[...,1],r[...,2];k=s.M['k'];n1=noise(h,w,.55*k+3,41);n2=noise(h,w,.18*k+2,42);Lc=np.clip(L,0,1)[...,None];mix=lambda a,c:T.__setitem__(slice(None),T*(1-a[...,None])+c*a[...,None]);q=i==18;m=i==15
        mix(m*.35,hx('a2382c')*(.25+1.1*Lc));mix(np.clip(sm(n1+n2*.6,.10,.4),0,1)*m*.7,hx('3a261b')*(.4+1.*Lc));mix(np.clip(sm(n1+n2*.6,.0,.3),0,1)*q*.7,hx('2a1c15')*(.4+.9*Lc))
        ey=np.exp(-(np.hypot(np.abs(X_)-.38,(Y-7.24)*1.25)/.21)**2)*(Z>.45)*q;mix(np.clip(ey*1.2,0,.96),hx('030202'));mo=np.exp(-(np.hypot(X_/.36,(Y-6.58)/.34))**4)*(Z>.6)*q;mix(np.clip(mo*1.1,0,.97),hx('050202'))
        sp=np.clip(s.M['n']@s.M['key'],0,1);mix(np.clip(sm(sp+n2*.2,.88,1.),0,1)*m*.7,hx('ffe9d2'))
def heap(g,W=900,H=520):s=Heap(g);s.view(np.array([0,1.45,0]),4.3,W,H,pitch=.12,key=(-.5,.7,.5));return s.paint(face=False)
def bags(g=0,W=900,H=560): # what's left when it was a person. you did it yourself, and you tied the tops
    Z=1;w,h=W,H;y,x=np.mgrid[0:h,0:w].astype('f4');D=np.full((h,w),-1e3,'f4');reg=np.zeros((h,w),'i4');n1=noise(h,w,46,3);n2=noise(h,w,17,4);n3=noise(h,w,7,5)
    def fold(cx,cy): # everything's pulled toward the knot
        a=np.arctan2(y-cy,x-cx);d=np.hypot(x-cx,y-cy);return (np.abs(np.sin(a*9+n1*5+d*.012))**.6-.6)*np.clip(1.3-d/260,0,1)*26
    for i,(cx,cy,rx,ry,z) in enumerate(((610,352,205,165,0),(300,368,215,160,30),(470,250,165,150,-40),(455,440,190,98,95),(735,452,120,72,80))):
        q=((x-cx)/rx)**2+((y-cy)/ry)**2+n1*.22+n2*.06;m=q<1;d=z+120*np.sqrt(np.clip(1-q,0,1))+fold(cx+20*(-1)**i,cy-ry*.86)+(np.abs(n1)*70+np.abs(n2)*34+np.abs(n3)*9);k=m&(d>D);D[k]=d[k];reg[k]=i+1
        kx,ky=cx+20*(-1)**i,cy-ry*.90
        if i in(0,1,2):
            for s_,rr in((-1,1),(1,1)):
                q=((x-kx-s_*24)/30)**2+((y-ky+20+s_*4)/(26))**2+n2*.3;m=q<1;d=z+100+40*np.sqrt(np.clip(1-q,0,1))+np.abs(np.sin((x-kx)*.35))*8;k=m&(d>D);D[k]=d[k];reg[k]=10+i
    m=reg>0;G=cv2.GaussianBlur(np.where(m,D,0),(0,0),2.2);gx=cv2.Sobel(G,5,1,0)/8;gy=cv2.Sobel(G,5,0,1)/8;nz=1/np.sqrt(1+gx*gx+gy*gy);L=np.clip((-gx*-.55+gy*.62+.45)*nz,0,1);sp=np.clip(L-.62,0,1)*2.4+np.clip(n2*.2,0,1)
    ao=np.clip((cv2.GaussianBlur(np.where(m,D,0),(0,0),20)-np.where(m,D,0))/70,0,1);T=ramp(np.clip(L*.62+sp*.5-ao*.35,0,1.05),[(0,'040506'),(.35,'101214'),(.6,'23272a'),(.8,'59605f'),(.95,'b4b8ab'),(1.05,'f0efdc')]).astype('f4')
    bl=np.clip(sm(n1+n3*.5,.18,.4),0,1)*np.clip((y-400)/110,0,1)*m;T=T*(1-bl[...,None]*.6)+hx('5a100d')*(.4+L[...,None])*bl[...,None]*.6
    img=T.copy()*.85;F=flow(np.where(m,D,0)/160.,6,3,down=.1);strokes(img,T,F,reg,13,1500,3);strokes(img,T,F,reg,7,5200,4);strokes(img,T,F,reg,3.6,9000,5,length=(4,10),jit=11)
    e=cv2.Canny((reg*20).astype('u1'),5,15);e=cv2.GaussianBlur(cv2.dilate(e,np.ones((3,3))),(0,0),.8).astype('f4')[...,None]/255;img=img*(1-e)+hx('050505')*e
    a=cv2.GaussianBlur(m.astype('u1')*255,(0,0),1.2);return np.dstack([np.clip(img,0,255),a]).astype('u1')
def hand(g,W=900,H=620):
    s=Hands(g);s.view(np.array([0,.16,0.]),2.62,W,H,key=(-.45,.62,.66));return s.paint(face=False)
def job(g):
    try:return g,hand(g) if g<4 else heap(g-4) if g<6 else bags()
    except Exception:import traceback;traceback.print_exc();return g,None
if __name__=='__main__':
    from multiprocessing import Pool
    o=sys.argv[1];G=[int(c) for c in(sys.argv[2] if len(sys.argv)>2 else'0123456')]
    with Pool(4) as p:R=p.map(job,G,1)
    if os.path.isdir(o):
        from PIL import Image
        for g,im in R:Image.fromarray(im).resize((720,496) if g<4 else (600,int(600*im.shape[0]/im.shape[1])),Image.LANCZOS).save(f'{o}/'+(f'hand_{g}' if g<4 else ('heap_0','heap_1','bags_0')[g-4])+'.webp',quality=66,method=6,alpha_quality=70)
        sys.exit()
    out=[over(im,np.full((*im.shape[:2],3),(46,40,30),'f4'))[...,::-1] for _,im in R if im is not None];cv2.imwrite(o,np.vstack([np.hstack([cv2.resize(q,(900,600)) for q in out[i:i+2]]) for i in range(0,len(out)-len(out)%2,2)]))
