# Everyone who isn't the superintendent. Same hand, different people: people_paint.py out.png name [yaw] [body|face] [expression]
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from super import *
import strangers as CS
def R(*c):x=np.linspace(0,1.05,len(c));return list(zip(x,c))
def comps(n,rule,at=3): # a garment cut into the pieces it was sewn from
    def f(s,out):
        from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
        for j,(V,F,U,i) in enumerate(list(out)):
            if i!=at:continue
            C=clo(n);P=fit(C,BASE)[0];F0=C['F'];e=np.concatenate([F0[:,:2],F0[:,1:]]);k,l=cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(P),)*2));T=CS.tex(n);h,w=T.shape[:2];u=C['uv'][C['G']].mean(1);c=T[np.clip(((1-u[:,1]%1)*h).astype(int),0,h-1),np.clip((u[:,0]%1*w).astype(int),0,w-1)].mean(1);ids=np.zeros(len(F0),int)
            for q in range(k):m=l==q;ids[m[F0[:,0]]]=rule(P[m],q)
            if n=='male_elegantsuit01' and at==3:
                ids[(ids==3)&(c>95)]=4
            first=1
            for q in np.unique(ids[ids>0]):
                kf=F0[ids==q]
                if first:out[j]=(V,kf,U,int(q));first=0
                else:out.append((V,kf,U,int(q)));s.ow.append(s.ow[j])
            return
    return f
def ball(c,r,bone='head',i=11): # hair pinned up: a lump on the skull
    def f(s,out):
        n,m=28,18;a=np.linspace(0,2*np.pi,n,endpoint=False);b=np.linspace(-1.5,1.5,m);A,B=np.meshgrid(a,b);v=np.column_stack([np.cos(A).ravel()*np.cos(B).ravel(),np.sin(B).ravel(),np.sin(A).ravel()*np.cos(B).ravel()])*r
        p=s.S0(np.array(c))-np.array([0,.55,.55]);V=v*s.hsc+p;F=[]
        for y in range(m-1):
            for x in range(n):q=y*n+x;w=y*n+(x+1)%n;F+=[(q,q+n,w),(w,q+n,w+n)]
        W=np.zeros((len(V),len(BN)));W[:,BI[bone]]=1;out.append((V,np.array(F),v+np.array(c),i));s.ow.append(W)
    return f
OLD=dict(scale=1.,skip=(),own=[])
ID=lambda *a:set(sum([list(range(x[0],x[1]+1)) if isinstance(x,tuple) else [x] for x in a],[]))
X={}
X['wren']=dict(pal={1:R('241c24','4f434c','85776a','b9a58c','d3c4a6','e6dcc0','f1ead2'),3:R('0e1114','1a2224','2a3737','3d4e4b','566a64','75867a'),9:R('17121a','2b2029','463440','65505a','89727a','a8979a'),6:R('0c090a','1c1416','352629','6a5650')},
 crease=dict(scale=.92,skip=ID((33,34)),own=[([(520,830),(516,850),(512,872)],3,.6,'belly'),([(560,836),(560,856),(558,878)],3,.55,'belly'),([(600,832),(604,852),(608,872)],3,.6,'belly'),([(540,800),(538,780),(536,764)],2.5,.5,'belly'),([(585,800),(588,780),(590,762)],2.5,.5,'belly'),([(470,880),(490,980),(500,1080)],6,.7,'belly'),([(640,880),(626,980),(612,1080)],6,.7,'belly'),([(420,600),(440,660),(470,700)],4,.6,'belly'),([(720,610),(700,668),(672,706)],4,.6,'belly')]),
 stub=0,scr=1.,moles=((640,700,4,'6b4a3c'),(420,250,5,'94735a'),(700,240,6,'94735a'),(560,180,5,'94735a')),brow=dict(n=26,col='8d8272',l=(9,18),w=(1,2),y=-10,flat=1),iris='7f95a0',pupil=.30,white='cfc8b4',tint={'B76F62':.75,'777052':.5,'5f4a5e':1.1},teeth=['e4e0d0']*11,lip='9a4f4c',rest={'eyebrows-left-up':.7,'eyebrows-right-up':.7,'eye-*-opened-up':.35},scale=.093)
X['dennis']=dict(collar=1,pal={1:R('22191f','4d3a42','7d6552','ab8a6b','c9a684','e0c6a0','efdfbf'),3:R('15130f','2b2718','4b4424','6f6434','94854a','b5a56c'),4:SHIRT,5:R('101114','23252a','3b3e42','585b5b','777a72'),6:R('0c0908','2b1710','5a2f1c','8e5a36','c79a68')},knit=1,
 crease=dict(scale=.7,skip=ID(2,3,(12,17),(25,29),(33,35),9,6),own=[([(540,560),(538,600),(536,630)],3,.4,'belly'),([(450,880),(480,950),(540,985)],5,.6,'belly'),([(690,880),(660,950),(600,985)],5,.6,'belly'),([(548,900),(552,930),(550,958)],4,.6,'belly')]),
 stub=700,scr=.7,moles=((690,660,5,'4b3230'),(450,560,3,'6b4a3c')),brow=dict(n=44,col='4a3626',l=(10,20),w=(1.2,2.2),y=-6,flat=.5),iris='6b5a3c',tint={'B76F62':1.25,'777052':.6},rest={'eyebrows-left-inner-up':.9,'eyebrows-right-inner-up':.9,'mouth-corner-puller':.1},scale=.0835)
X['mirek']=dict(pal={1:R('24171c','573a3e','8f5f50','bd8568','d6a37f','e6bf98','f3dcb8'),3:R('17171a','34343a','5d5d5c','8a887c','b3af9b','d1ccb4'),5:R('0f0f12','1d2228','323a40','4c5555','6d746c'),6:SHOE,10:R('241e1a','574c3e','8d8068','b9ab8c','d8ccab','e9dfc2')},
 crease=dict(scale=.85,skip=ID((12,17),(25,29),(33,35),36,37,(38,40)),own=[([(420,880),(500,930),(566,940),(640,930),(716,876)],7,.8,'belly'),([(410,940),(500,1000),(566,1010),(650,1000),(730,934)],6,.7,'belly'),([(556,392),(552,420),(556,446)],6,.8,'belly')]),
 stub=2600,scr=.8,moles=((620,640,5,'5a4038'),(690,300,6,'6b4a3c')),brow=dict(n=90,col='241a18',l=(16,34),w=(2,4),y=6,flat=.2),iris='4b5a62',tint={'B76F62':2.0,'777052':.7},tache='3a2a22',rest={'eyebrows-left-down':.8,'eyebrows-right-down':.8},scale=.1)
X['lena']=dict(pal={1:R('1c1d28','41434f','6f6d6b','9d9484','bcb29c','d3cbb4','e6e1cd'),3:R('0b1518','14272c','203f45','2f5a5e','4a7b7a','77a19a'),5:R('0f1014','1c1f27','2e333c','474d54','666c6e'),6:R('14120f','3b382f','75705e','a8a28a','cfc9b0')},
 crease=dict(scale=.55,skip=ID(0,1,2,3,5,6,8,9,(12,24),(27,29),(31,35),(38,40)),own=[([(512,650),(500,690),(492,730)],4,.4,'belly'),([(626,652),(644,694),(654,736)],4,.4,'belly')]),
 stub=0,scr=.35,moles=((640,690,3,'5a4038'),(470,610,3,'5a4038')),brow=dict(n=60,col='201c1c',l=(8,18),w=(1.2,2.4),y=0,flat=1),iris='87a3a6',pupil=.62,white='cbcabb',tint={'B76F62':.55,'777052':.7,'5f4a5e':1.5},wet=1,rest={'eye-*-opened-up':.5},scale=.0935)
X['percy']=dict(pal={1:R('1f1b20','423b40','6d6458','988a72','bcae90','d5cbab','e9e2c9'),3:R('08080a','111114','1d1c1f','2f2d2e','474443','66615c'),4:R('26262a','55555a','8f8d84','bfbba9','dcd8c4','eeeada'),5:R('08080a','121114','1f1d20','302d2f','4a4646'),6:R('060607','121114','2f2d30','77736e','c9c4b8'),9:R('070608','100d11','1d171e','332a32','54484f')},
 crease=dict(scale=1.12,skip=ID((33,34)),own=[([(400,560),(420,640),(450,720),(470,790)],9,.8,'belly'),([(736,570),(716,650),(690,730),(668,796)],9,.8,'belly'),([(486,806),(470,836),(466,868)],5,.8,'belly'),([(646,800),(660,834),(662,868)],5,.8,'belly')]),
 stub=500,scr=1.1,moles=((470,250,4,'6b4a3c'),),brow=dict(n=50,col='16131a',l=(12,26),w=(1.4,3),y=-14,flat=.7),iris='8a8f80',tint={'B76F62':.35,'777052':1.2,'5f4a5e':1.4},lip='7a5250',rest={'eyebrows-left-up':.5,'eyebrows-right-up':.9,'mouth-corner-puller':.15},scale=.0875)
X['ada']=dict(cardi=1,knit=1,dark=(.60,.45,.36),pal={1:R('150f15','2c1b1e','472b22','6b432e','8e6042','b18459','d2ad7e'),3:R('0b0d16','151a2b','232c44','36425c','53607a','7a869a'),9:R('0b0d16','151a2b','232c44','36425c','53607a','7a869a'),4:R('1f2624','4a5753','7f8f86','adb9a9','cfd6c3','e4e6d4'),5:R('1e2322','414a46','6b766d','939c8d','b7bda9'),6:R('1c1a17','55524a','98937f','c9c4ac','e6e1ca')},
 crease=dict(scale=.62,skip=ID(2,3,(12,17),(21,22),(27,29),(31,35)),own=[([(440,560),(476,584),(520,568)],5,.7,'belly'),([(640,574),(680,594),(722,574)],5,.7,'belly')]),
 stub=0,scr=.6,moles=((430,610,4,'1d100f'),(446,628,3,'1d100f'),(700,620,4,'1d100f'),(424,640,3,'1d100f'),(712,642,3,'1d100f')),brow=dict(n=70,col='120c0e',l=(8,16),w=(1.6,2.8),y=0,flat=1),iris='3a2519',white='c4b795',tint={'B76F62':.8,'777052':.35,'5f4a5e':.7},lip='5e2f30',rest={'eyebrows-left-inner-up':.4,'eyebrows-right-up':.3},scale=.0985)
CS.S['percy']['extra']=comps('male_elegantsuit01',lambda P,q:5 if P[:,1].max()<3 else 3)
CS.S['dennis']['extra']=comps('male_casualsuit02',lambda P,q:5 if P[:,1].max()<3 else 3)
CS.S['wren']['extra']=CS.many(comps('donitz_monk_robe',lambda P,q:0 if len(P)<700 else 9 if P[:,1].min()>3.5 else 3),ball((0,8.55,-.55),np.array([.62,.55,.62])))
LM=['foot.L____head','lowerleg01.L____head','upperleg01.L____head','spine03____head','upperarm01.L____head','neck01____head']
def marks():
    f=os.environ['WORK']+'/marks.npy'
    if not os.path.exists(f):S=Sitter(SUPER);S.mesh();np.save(f,np.array([S.JW[k][:2] for k in LM]))
    return np.load(f)
class One(Super):
    def __init__(s,who,ex=None,gaze=(0,0),pose={}):
        s.who=who;s.X=X[who];s.PAL=s.X['pal'];s.VB=2.75;s.key=s.X.get('key',(-.45,.62,.70));e=dict(s.X.get('rest',{}));e.update(ex or {});k=dict(CS.S[who]);Sitter.S0=lambda z,c:z.P.lbs(z.P.expr(e)[[np.argmin(((BASE[:13380]-c*[1,1,1])**2).sum(1))]],WT[[np.argmin(((BASE[:13380]-c)**2).sum(1))]])[0]+np.array([0,.30,-.35])*z.hsc;Sitter.hsc=k['pz']['headscale'];s.m0=marks();Super.__init__(s,e,gaze,pose,k);c=s.X['crease'];s.CREASE=[(p,w*(.8+.2*c['scale']),a*c['scale'],q) for i,(p,w,a,q) in enumerate(Super.CREASE) if i not in c['skip']]+c['own']
    def view(s,cen,span,w,h,yaw=0,pitch=0,key=None):
        M=Super.view(s,cen,span,w,h,yaw,pitch,key or s.key)
        if s.X.get('fill'):q=(M['id']==1)|(M['id']==2)|(bool(s.X.get('rubber'))&np.isin(M['id'],(13,19,20)));M['lit'][q]=np.maximum(M['lit'][q],s.X['fill']);M['ao'][q]*=.6
        return M
    def land(s):
        if not hasattr(s,'_l'):
            J={n:s.st[0][i].mean(0) for n,i in BM['joints'].items()};s._l=np.array([J[k][:2] for k in LM])
        return s._l
    def T2(s,c):a,b=s.m0,s.land();y=c[:,1];kx=np.interp(y,[a[2,1],a[4,1]],[b[2,0]/a[2,0],b[4,0]/a[4,0]]);return np.column_stack([c[:,0]*kx,np.interp(y,a[:,1],b[:,1])+np.where(y<a[0,1],y-a[0,1],0)+np.where(y>a[5,1],y-a[5,1],0)])
    def iT(s,x,y):b,a=s.m0,s.land();kx=np.interp(y,[a[2,1],a[4,1]],[b[2,0]/a[2,0],b[4,0]/a[4,0]]);return x*kx,np.interp(y,a[:,1],b[:,1])+np.where(y<a[0,1],y-a[0,1],0)+np.where(y>a[5,1],y-a[5,1],0)
    def region(s,i,x,y,r):
        if s.X.get('rubber'):i[(i==1)&(r[...,1]<5.)&(np.abs(r[...,0])>1.2)]=13 # gloves
        if s.who=='ministry':i[(i==1)|(i==2)|(i==7)|(i==8)]=13
        if s.X.get('mask'):q=(i==1)&(np.abs(r[...,0])<1.5)&(r[...,1]>6.0);i[q|(i==2)|(i==7)|(i==8)]=13
        if s.who=='percy':i[(i==4)&(np.abs(r[...,0])<np.clip(.10+(6.3-y)*.05,.09,.22))&(r[...,2]>.6)]=9
    def stain(s,T,i,x,y,L):
        h,w,u=s.h,s.w,s.u;EV.stain(s,T,i,x,y,L)
        if s.who=='mirek':
            m=i==10;n=noise(h,w,110*u+4,61)+.55*noise(h,w,34*u+3,62)+.3*noise(h,w,9*u+2,63)-.10*np.abs(y-1.2);
            for lo,c,a in((.10,'6b4a34',.45),(.22,'5a221d',.80),(.36,'3a1214',.75)):k=(sm(n,lo,lo+.07)*m*a)[...,None];T[:]=T*(1-k)+hx(c)*k
            hand=m&(np.abs(y-.2)<.5)&(np.abs(x-1.0)<.45);k=(hand*np.clip(np.sin(x*24)*1.3,0,1)*.55)[...,None];T[:]=T*(1-k)+hx('4a1716')*k
        if s.who in('pale','palew'): # hollows. he's lit from underneath and there isn't much of him
            r=s.M['rest'];X_=np.abs(r[...,0]);Y=5.1+(r[...,1]-5.78)/.66;m=(i==1)&(r[...,1]<6.35);g=lambda a,b,c,d:np.exp(-((X_-a)/c)**2-((Y-b)/d)**2);n=noise(h,w,40*u+3,71)*.16
            arm=X_>1.62;f=.60+.42*g(.62,4.05,.42,.52)+.22*g(1.5,5.25,.5,.28)-.42*g(0,4.0,.12,1.3)-.45*g(.75,3.18,.6,.13)-.35*g(.7,4.86,.55,.10)-.40*g(1.45,3.6,.22,1.6)-.30*g(.0,1.6,.9,.6)+.24*g(.32,2.0,.26,.9)-.30*g(1.3,1.6,.28,1.5)+.10*g(.3,.75,.3,.4)
            f=np.where(arm,.66+.10*np.sin(r[...,1]*2.1),f)+n;f=np.clip(f,.13,1.05);k=np.where(m,f,1.)[...,None];T[:]=T*k*np.where(m[...,None],np.array([.93,1.0,1.03]),1.)
            q=((i==1)&(r[...,1]>=6.35)&(r[...,1]<6.75)&(r[...,2]<.7));T[q]*=.62
        if s.who=='lena':
            m=i==3;k=(sm(noise(h,w,80*u+4,12)+(5.4-y)*-.22+.1,.0,.16)*m*.42)[...,None];T[:]=T*(1-k)
        if s.who=='dennis':
            m=i==3;k=(m*((np.abs(y%1.15-.55)<.09)|((np.abs((x+y*.0)%1.0-.5)<.06)))*.35)[...,None];T[:]=T*(1-k)+hx('3b2016')*k
    def brows(s,img,ink):
        b=s.X['brow'];r=np.random.RandomState(4);u=s.u
        for (a,bb,c),sg in((((398,428),(440,404),(530,424)),1),(((746,446),(664,418),(606,436)),-1)):
            C=spline([a,bb,c],b['n'])
            for x,y in C:
                x+=r.randn()*2;y+=r.randn()*4+b['y'];f=b['flat'];an=(-.35*f-.95*(1-f)+r.randn()*.3);an=an if sg>0 else np.pi-an;l=r.uniform(*b['l'])
                for q in s.put([(x,y),(x+np.cos(an)*l*.6,y+np.sin(an)*l*.45),(x+np.cos(an)*l,y+np.sin(an)*l*.6)],8,.06):ink.line(q,r.uniform(*b['w'])*u,.9,'in')
            ink.on(img,b['col'],.3)
    def dress(s,img):
        if s.X.get('cardi'):
            Super.dress(s,img)
        k=s.M['k'];ink=Ink(s.h,s.w,5);r=np.random.RandomState(8);L=lambda p,g,w,a=1.,pr='belly',b=False,n=40,sc=2:[ink.line(q,max(.8,w*k),a,pr,sc,.4) for q in s.on(p,g,n,b)]
        if not s.X.get('cardi'):
            for g,p,dp,wd in s.FOLD:
                if s.who=='wren' or s.X.get('nofold'):continue
                for b in(False,True):L([(x+r.randn()*.02,y-wd*.35) for x,y in p],g,.018*dp+.006,.65*dp+.1,'belly',b)
            ink.on(img,'140f14',.004*k,.8)
        def but(x,y,g,rad,c,rim):
            for q in s.on([(x-.02,y),(x,y),(x+.02,y)],g,7):
                m=q[len(q)//2];cv2.circle(ink.m,(int(m[0]*8),int(m[1]*8)),int(rad*k*8*1.25),235,-1,cv2.LINE_AA,3);ink.on(img,'140c10',.004*k);cv2.circle(ink.m,(int((m[0]-.01*k)*8),int((m[1]-.012*k)*8)),int(rad*k*8),235,-1,cv2.LINE_AA,3);ink.on(img,c,.004*k);cv2.circle(ink.m,(int((m[0]-.3*rad*k)*8),int((m[1]-.35*rad*k)*8)),max(6,int(rad*k*2.4)),230,-1,cv2.LINE_AA,3);ink.on(img,rim,.002*k)
        if s.who in('pale','palew'): # nothing on him to keep the bones in
            W=lambda ps,w,a=.9,pr='belly':[L([(x,5.78+(y-5.1)*.66) for x,y in p],1,w,a,pr) for p in ps]
            m=lambda p:[p,[(-x,y) for x,y in p]]
            W(m([(.16,5.60),(.5,5.76),(.9,5.80),(1.24,5.92)]),.075)
            W([[(0,4.86),(.02,4.2),(-.01,3.4)]],.05,.75);W(m([(.08,3.30),(.55,3.12),(1.05,3.22),(1.42,3.62)]),.08);W(m([(1.36,4.4),(1.44,3.9),(1.36,3.5)]),.06,.8)
            W([[(0,2.7),(.01,1.7),(0,.9)]],.035,.55);W([[(-.07,.62),(0,.52),(.07,.62)]],.06);W(m([(.45,.18),(.75,.08),(1.0,.18)]),.03,.5);W(m([(.10,2.35),(.42,2.28)]),.03,.4);W(m([(.10,1.62),(.42,1.56)]),.03,.4)
            ink.on(img,'2a3038',.010*k,.85)
        if s.who=='percy':
            for y in(3.55,2.55):but(.05,y,3,.085,'19171a','6d6963')
            L([(.05,4.2),(.05,2.2),(.10,1.0)],3,.03,.9,'flat');L([(-1.1,2.15),(-.5,2.1)],3,.02,.8);L([(.6,2.1),(1.15,2.15)],3,.02,.8);L([(.75,4.75),(1.1,4.8)],3,.02,.8);ink.on(img,'060507',.004*k)
            L([(.70,4.95),(.92,5.18),(1.12,4.92)],3,.10,1,'flat');ink.on(img,'d9d2ba',.006*k)
        if s.who=='wren':
            for q in s.on([(-.02,5.05),(0,5.05),(.02,5.05)],9,7):
                m=q[len(q)//2];cv2.ellipse(ink.m,(int(m[0]),int(m[1])),(max(1,int(.15*k)),max(1,int(.19*k))),0,0,360,235,-1,cv2.LINE_AA);ink.on(img,'a58a4a',.006*k);cv2.ellipse(ink.m,(int(m[0]),int(m[1])),(max(1,int(.10*k)),max(1,int(.14*k))),0,0,360,235,-1,cv2.LINE_AA);ink.on(img,'1d2a2a',.004*k)
        if s.who=='mirek':
            for sg in(-1,1):L([(sg*.88,4.4),(sg*.80,5.2),(sg*.62,6.0)],3,.13,1,'flat');L([(sg*.6,6.0),(sg*.1,4.6),(-sg*.7,3.2)],3,.11,1,'flat',True)
            ink.on(img,'9b8d70',.006*k)
            for sg in(-1,1):L([(sg*.95,4.4),(sg*.87,5.2),(sg*.69,6.0)],3,.02,.9,'flat')
            L([(-.8,4.38),(0,4.34),(.8,4.38)],10,.02,.8,'flat');L([(-1.0,1.2),(-.9,.2),(-.2,.05),(.6,.1),(.9,1.2)],10,.025,.8,'flat');ink.on(img,'2a1f1a',.004*k)
        if s.who=='dennis':
            for y,b in((5.2,0),):L([(.01,6.1),(.02,5.7)],3,.02,.6)
            ink.on(img,'1a1610',.004*k)
        if s.who=='ada':
            L([(-.95,4.6),(-.95,4.35)],3,.05,1,'flat');ink.on(img,'b7ac8a',.004*k);but(-.95,4.2,3,.13,'cfc8ae','3b3a3a')
    def features(s,img):
        Super.features(s,img)
        ink=Ink(s.h,s.w,13);u=s.u;r=np.random.RandomState(21)
        if s.X.get('lip'):
            m=s.MOUTH['rest']
            for a,b in((m['up'],m['line']),(m['line'],m['lo'])):
                A=s.put(a,40);B=s.put(b,40)
                if A and B:ink.fill(np.concatenate([A[0],B[0][::-1]]));ink.on(img,s.X['lip'],2*u,.42)
        if s.X.get('tache'):
            for c,n,w in(('1d1412',260,(3,5)),(s.X['tache'],420,(1.6,3.2)),('7a5f49',150,(1,2.2))):
                for j in range(n):
                    x=r.uniform(478,654);sg=np.sign(x-566) or 1;f=abs(x-566)/88;y=700+f*22+r.rand()*50;l=r.uniform(50,86)*(1-.15*f);g=sg*(8+46*f)
                    for q in s.put([(x,y),(x+g*.45,y+l*.55),(x+g,y+l)],10,.09):ink.line(q,r.uniform(*w)*u,r.uniform(.7,1),'in')
                ink.on(img,c,.35)
        EV.face(s,img,ink)
    def folds(s):
        if s.X.get('nofold'):s.fo=np.zeros((s.h,s.w),'f4');return s.fo
        return Super.folds(s)
    def paint(s,*a,**k):
        im=Super.paint(s,*a,**k)
        if s.X.get('wash'):
            c,am=s.X['wash'];f=im[...,:3].astype('f4');l=f@np.array([.3,.59,.11],'f4');c=hx(c);t=ramp(l/255,[(0,'%02x%02x%02x'%tuple(int(v) for v in c*.10)),(.5,'%02x%02x%02x'%tuple(int(v) for v in c*.92)),(1,'%02x%02x%02x'%tuple(int(v) for v in np.minimum(c*.45+145,255)))]);im[...,:3]=np.clip(f*(1-am)+t*am,0,255)
        return im
    # ---- hair: strands that grow out of the scalp, fall, and lie on whatever is underneath
    def grow(s,P,D,L,n,grav,off,stiff=.75,stick=0):
        if not hasattr(s,'_kb'):
            V=s.S.V[:13380];N=vnorm(s.S.V,BODYF)[:13380];Q=[V];M_=[N]
            for v,f,_,i in s.S.out:
                if i in(3,4,9,11):Q.append(v);M_.append(vnorm(v,f))
            s._kv=np.concatenate(Q);s._kn=np.concatenate(M_);s._kb=cKDTree(s._kv)
        o=[P.copy()];p=P.copy();d=D/np.linalg.norm(D,axis=1,keepdims=True);dl=(L/(n-1))[:,None]
        for k in range(n-1):
            q=p+d*dl;ds,i=s._kb.query(q);sd=((q-s._kv[i])*s._kn[i]).sum(1);pu=np.where(ds<.8,np.clip(off-sd,0,.5)-stick*np.clip(sd-off,0,.3),0);q=q+s._kn[i]*pu[:,None];e=q-p;e/=np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-6);d=d*stiff+e*(1-stiff)+np.array([0,-grav,0]);d/=np.linalg.norm(d,axis=1,keepdims=True);o.append(q);p=q
        return np.stack(o,1)
    def strand(s,img,G,nr,w,cols,a=(.7,1),seed=1,flat=0,tol=.10):
        r=np.random.RandomState(seed);z=s.M['z'];key=s.M['key'];R_=s.S.cam[1];q=s.S.pt(G.reshape(-1,3)).reshape(*G.shape);od=np.argsort(q[:,:,2].mean(1));nk=(nr@R_.T)@key;X_=np.clip(q[...,0],0,s.w-1).astype(int);Y=np.clip(q[...,1],0,s.h-1).astype(int);ok=(q[...,2]>z[Y,X_]-tol);ok&=(q[...,0]>-40)&(q[...,0]<s.w+40)&(q[...,1]>-40)&(q[...,1]<s.h+40);u=s.u;n=G.shape[1]
        N_=len(G);g=np.clip(.27+.50*np.clip(nk,-.12,1)+r.randn(N_)*.13,0,1);c=ramp(g,cols).astype('f4');al=r.uniform(*a,N_).astype('f4');ww=(r.uniform(*w,N_)*u).astype('f4');p_=lambda x:x.ctypes.data_as(ctypes.c_void_p);A=[np.ascontiguousarray(q[...,:2],'f4'),np.ascontiguousarray(ok,'u1'),c,al,ww,np.ascontiguousarray(od,'i4')]
        LIB.hairs(p_(s.hm),s.w,s.h,*[p_(x) for x in A],N_,n,int(flat))
        s.flush(img)
    def flush(s,img):a=np.clip(s.hm[...,3:],0,1);img[:]=img*(1-a)+s.hm[...,:3]*a;s.ha=np.maximum(s.ha,s.hm[...,3]);s.hm[:]=0
    def scalp(s,n,*a,**k): # nothing grows where there's a hat
        p,N,b=s.scalp_(n*(2 if any(o[3]==12 for o in s.S.out) else 1),*a,**k);H=[o[0] for o in s.S.out if o[3]==12]
        if not H:return p,N,b
        t=cKDTree(H[0]);d,i=t.query(p);q=H[0][i]-p;c=(d<.42)&((q*N).sum(1)>-.03);j=np.where(~c)[0];j=np.resize(j,n) if len(j) else np.arange(n);return p[j],N[j],b[j]
    def scalp_(s,n,front=8.05,side=7.55,back=6.75,seed=3,tmp=.78): # places hair grows from, on the resting head
        r=np.random.RandomState(seed);b=BASE[:13380];x,y,z=b.T;fr=front-.55*np.clip(np.abs(x)/tmp-.55,0,1)*0;ok=(y>6.3)&np.where(z>.55,y>front-np.clip((np.abs(x)-.38)*.9,0,.3),np.where(z>-.15,y>side,y>back))&(z<1.45);F=BODYF[(BODYF<13380).all(1)];F=F[ok[F].all(1)];V=s.S.V;A=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1);A/=A.sum();i=r.choice(len(F),n,p=A);w=r.dirichlet([1,1,1],n);N=vnorm(V,BODYF);return (V[F[i]]*w[...,None]).sum(1),(N[F[i]]*w[...,None]).sum(1),(b[F[i]]*w[...,None]).sum(1)
    def hair(s,img):
        s.hm=np.zeros((s.h,s.w,4),'f4');s.ha=np.zeros((s.h,s.w),'f4');W=s.who
        if getattr(s,'nohair',0):return
        r=np.random.RandomState(9)
        def tan(N,d):t=d-(d*N).sum(1,keepdims=True)*N;return t/np.maximum(np.linalg.norm(t,axis=1,keepdims=True),1e-6)
        if 'hair' in s.X:EV.hair(s,img,tan,r)
        elif W=='wren': # everything pulled up and back into a knot, so tight that it helps with the face
            c=R('2b2624','5d564e','8f8676','b9b09b','dcd5c0','f0ebda');p,N,b=s.scalp(3200,front=8.02,side=7.35,back=6.9);bun=[o[0] for o in s.S.out if o[3]==11][0].mean(0)
            for k,(n,w,a,sd) in enumerate(((1500,(6,10),(.9,1),1),(3200,(1.4,3),(.6,1),2))):
                q=p[:n];d=tan(N[:n],bun-q)+r.randn(n,3)*.05;l=np.linalg.norm(bun-q,axis=1)*r.uniform(.85,1.05,n);s.strand(img,s.grow(q,d,l*.8,12,0,.05+.03*k,.6,1.),N[:n],w,c,a,sd)
            n=1100;v=r.randn(n,3);v/=np.linalg.norm(v,axis=1,keepdims=True);rad=np.array([.62,.55,.62])*s.S.hsc;q=bun+v*rad*1.02;ax=np.array([.3,1,.2]);d=np.cross(np.tile(ax,(n,1)),v);s.strand(img,s.grow(q,d,np.full(n,.9),10,0,.03),v,(2,5),c,(.7,1),4)
            q,N2,_=s.scalp(70,front=7.95,side=7.2,back=6.6,seed=8);s.strand(img,s.grow(q,N2+r.randn(70,3)*.6+[0,.2,0],r.uniform(.4,1.1,70),12,.10,.03),N2,(1,1.6),c,(.6,.9),5)
        elif W=='dennis': # combed flat, parted with a ruler, by somebody who was shown a picture of a parting
            c=R('17100e','2f2119','4d3727','70533a','957553','b7976d');p,N,b=s.scalp(4200,front=8.25,side=7.45,back=6.65);o=b[:,0]>.32
            d=np.where(o[:,None],np.array([.9,-.5,-.25]),np.array([-1,.0,-.28]))+np.where((b[:,2]<-.1)[:,None],np.array([0,-1.6,0]),0)
            for k,(n,w,a) in enumerate(((1700,(6,10),(.9,1)),(4200,(1.3,3),(.6,1)))):s.strand(img,s.grow(p[:n],tan(N[:n],d[:n]+r.randn(n,3)*.10),r.uniform(.5,1.25,n),10,.06,.05+.03*k,.6,.85),N[:n],w,c,a,k+1)
            q,N2,_=s.scalp(26,front=8.2,side=8.6,back=8.1,seed=5);s.strand(img,s.grow(q,N2*1.3+r.randn(26,3)*.3,r.uniform(.35,.8,26),10,.05,.02),N2,(1.2,2),c,(.8,1),7)
        elif W=='mirek':
            p,N,b=s.scalp(9000,front=8.0,side=7.35,back=6.4);s.strand(img,s.grow(p,N*.4+r.randn(9000,3)*.5+[0,-.5,0],r.uniform(.05,.10,9000),3,0,.0),N,(1.2,2.2),R('1b1517','352b2b','574a46','7b6d64'),(.35,.75),1,1)
        elif W=='lena': # still wet
            c=R('0c0b0e','161418','27221f','3f372f','6a6152','b5b09e');n=2600;p,N,b=s.scalp(n,front=8.12,side=7.5,back=6.8);sg=np.where(b[:,0]>.12,1,-1)[:,None];d=np.concatenate([sg*.9,np.full((n,1),-.7),np.where(b[:,2:]>.2,-.15,-.5)],1);cl=r.randint(0,150,n);ctr=r.randn(150,3)*.32
            for k,(m,w,a) in enumerate(((1500,(9,15),(.95,1)),(2600,(1.6,4),(.7,1)))):
                s.strand(img,s.grow(p[:m],tan(N[:m],d[:m])+ctr[cl[:m]]*.8,r.uniform(1.5,2.3,m)+ctr[cl[:m],0]*.6,16,.26,.05+.04*k,.5,.45),N[:m],w,c,a,k+1,tol=.16)
            q,N2,b2=s.scalp(900,front=8.12,side=8.9,back=9.,seed=12);kk=np.argsort(np.abs(b2[:,0]+.42))[:26];kk=np.concatenate([kk,np.argsort(np.abs(b2[:,0]-.62))[:16]]);m=len(kk);d2=np.tile([-.10,-1,.45],(m,1))+r.randn(m,3)*.10;s.strand(img,s.grow(q[kk],d2,r.uniform(1.3,2.3,m),16,.16,.03,.6),N2[kk],(2,5),c,(.85,1),5,tol=.14)
        elif W=='percy': # painted on
            c=R('060508','0f0d12','1b181e','2f2c33','5a5862','a9a8a8');n=4600;p,N,b=s.scalp(n,front=8.12,side=7.55,back=6.75);wp=~((b[:,2]>.5)&(np.abs(b[:,0])>.30)&(b[:,1]<8.42));p,N,b=p[wp],N[wp],b[wp];n=len(p);sg=np.where(b[:,0]>0,1,-1)[:,None];d=np.concatenate([sg*.42,np.where(b[:,1:2]>8.6,.0,-.35),np.full((n,1),-1.)],1)+np.where((b[:,2]<-.3)[:,None],np.array([0,-1.4,.5]),0)
            for k,(m,w,a) in enumerate(((1900,(8,13),(.95,1)),(n,(1.2,2.8),(.6,1)))):s.strand(img,s.grow(p[:m],tan(N[:m],d[:m]+r.randn(m,3)*.03),r.uniform(.7,1.5,m),12,.03,.03+.02*k,.45,1.),N[:m],w,c,a,k+1)
        elif W=='ada': # cropped close, greying at the front, and a crease from the cap she took off three days ago
            c=R('070507','110c0d','1f1716','342824','574a42','8d8172');n=6500;p,N,b=s.scalp(n,front=8.02,side=7.42,back=6.6)
            for k,(m,w,a,l) in enumerate(((2600,(7,11),(.95,1),.20),(6500,(1.4,2.8),(.7,1),.30))):
                q=p[:m];G=s.grow(q,N[:m]+r.randn(m,3)*.5,np.full(m,l),4,0,.04)
                if k:t=np.linspace(0,6,9);A=r.randn(m,3);A/=np.linalg.norm(A,axis=1,keepdims=True);B=np.cross(A,N[:m]);G=(q+N[:m]*r.uniform(.05,.30,m)[:,None])[:,None]+.055*(np.cos(t)[None,:,None]*A[:,None]+np.sin(t)[None,:,None]*B[:,None])
                s.strand(img,G,N[:m],w,c,a,k+1,1,tol=.12)
        s.hm[...,3]=s.ha
import everyone as EV
EV.load(X,CS.S,comps,ball)
def meta(who): # where the frame goes for this body
    s=One(who);J=s.S.JW;e=s.e;V=s.S.V[:13380];lo=min(o[0][:,1].min() for o in s.S.out if o[3]==6);hi=V[:,1].max()+.35;cut=min(J['neck01____head'][1]+.06,J['jaw____tail'][1]-.45)
    return s,dict(cut=float(cut),nz=float(J['neck02____head'][2]),hc=[float(e[0]),float(e[1]-.40),float(e[2]-.94)],by=float((lo+hi)/2),span=float((hi-lo)*1.05),scale=float(X[who]['m']/(V[:,1].max()-lo)) if 'm' in X[who] else X[who]['scale'],lo=float(lo))
if __name__=='__main__':
    import time;t=time.time();o,who=sys.argv[1:3];yaw=float(sys.argv[3]) if len(sys.argv)>3 else 0;k=sys.argv[4] if len(sys.argv)>4 else 'face';s,m=meta(who)
    if k=='face':s.view((m['hc'][0]+m['hc'][2]*np.sin(yaw)*0,m['hc'][1],m['hc'][2]),5.3,900,900,yaw=yaw);im=s.paint()
    else:s.view((0,m['by'],0),m['span'],700,1024,yaw=yaw);im=s.paint()
    cv2.imwrite(o,over(im,ground(*im.shape[:2]))[...,::-1]);print(who,round(time.time()-t,1),m)
