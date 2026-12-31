# The superintendent. Every crease, lid, lip and strand here was placed by hand on a 1150 grid laid over the front sketch.
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from under import *
from brush import *
from scipy.spatial import cKDTree
SKIN=[(0,'211B22'),(.13,'2f2530'),(.24,'50404D'),(.38,'6d5a4b'),(.50,'8d7356'),(.64,'B18B70'),(.80,'c9a583'),(.93,'DCC39D'),(1.05,'ecdcb6')]
KNIT=[(0,'120b10'),(.25,'24121a'),(.45,'3d1d25'),(.68,'5c2d33'),(.9,'774545'),(1.05,'946457')]
SHIRT=[(0,'1d1a1c'),(.2,'3f3a38'),(.42,'6f6a58'),(.65,'a39a7c'),(.88,'c9bf9d'),(1.05,'dfd8ba')]
TROU=[(0,'0f0f12'),(.2,'201f22'),(.45,'39372f'),(.7,'59533f'),(.95,'7d7358'),(1.1,'958a6b')]
SHOE=[(0,'0c090a'),(.35,'20161a'),(.65,'3d2a28'),(.9,'7a5f50'),(1.1,'b9a58a')]
def _prim(P,turn,arm,all_):_sit(P,turn,arm,all_,-.03)
def _sit(P,turn,arm,all_,kn=None): # sunk in the couch, knees apart, hands left where they fell
    all_(rot((1,0,0),-.30),P.at('root'))
    for sd,sg in(('L',1),('R',-1)):turn('upperleg01.'+sd,(1,0,0),-1.18);turn('upperleg01.'+sd,(0,1,0),sg*(kn if kn is not None else .16 if sg>0 else .24));turn('lowerleg01.'+sd,(1,0,0),1.42 if sg>0 else 1.30);turn('foot.'+sd,(1,0,0),.02)
    turn('spine03',(1,0,0),.30);turn('spine01',(1,0,0),.22);k=P.at('lowerleg01.L');arm('L',k+[.35,1.05,-.35],(.9,.1,-.5),.3);k=P.at('lowerleg01.R');arm('R',k+[-.25,.98,.35],(.9,.1,-.5),.2)
def _lean(P,turn,arm,all_): # one long arm up along the top of the cabinet
    f=P.at('foot.L');all_(rot((0,0,1),.13),np.array([0,f[1],0]));turn('spine03',(0,0,1),-.10);turn('upperleg01.L',(0,0,1),-.20);turn('foot.L',(0,0,1),.08);turn('upperleg01.R',(0,0,1),-.10);a=P.at('upperarm01.R');arm('R',a+[-2.7,3.55,.45],(.5,1.,-.3),0);turn('wrist.R',(0,0,1),.9);a=P.at('upperarm01.L');arm('L',a+[.95,-6.4,.7])
def _legs(P,turn,b,l,r): # thigh and shin measured from straight down, whatever the body is doing
    for sd,(th,sh,ft) in(('L',l),('R',r)):turn('upperleg01.'+sd,(1,0,0),th-b);turn('lowerleg01.'+sd,(1,0,0),sh-th);turn('foot.'+sd,(1,0,0),ft-sh)
def _up(b,th,sh,sp,hands):
    def f(P,turn,arm,all_):
        all_(rot((1,0,0),b),P.at('root'));_legs(P,turn,b,(th,sh,0),(th+.06,sh-.08,0));turn('spine03',(1,0,0),sp)
        for sd,sg in(('L',1),('R',-1)):
            if hands:arm(sd,P.at('lowerleg01.'+sd)+[sg*.45,.75,-.1],(.9,.2,-.6),.3)
            else:arm(sd,P.at('upperarm01.'+sd)+[sg*.6,-6.3,.9],(.6,0,-1.))
    return f
def _walk(l,r,sw,tw): # he walks like someone who was told about it
    def f(P,turn,arm,all_):
        all_(rot((1,0,0),.07),P.at('root'));_legs(P,turn,.07,l,r);turn('spine03',(0,1,0),tw)
        for sd,sg in(('L',1),('R',-1)):arm(sd,P.at('upperarm01.'+sd)+[sg*.75,-6.4,.5+sg*sw],(.6,0,-1.))
    return f
POSES=dict(sit=_sit,sitp=_prim,lean=_lean,up1=_up(.42,-1.42,.04,.22,1),up2=_up(.72,-.95,.30,.18,1),up3=_up(.36,-.42,.20,.10,0),
 wa=_walk((-.46,-.36,-.22),(.30,.62,.42),-1.5,.10),wb=_walk((-.04,.03,0),(-.22,.62,.40),-.2,0),wc=_walk((.30,.58,.40),(-.40,-.32,-.18),1.3,-.10),wd=_walk((-.12,.36,.22),(-.02,.05,0),.2,0))
class Super:
    PAL={1:SKIN,3:KNIT,9:KNIT,4:SHIRT,5:TROU,6:SHOE};X=dict(cardi=1,collar=1);who='super'
    def tn(s,h):c=hx(h);return c*np.array(s.X['dark']) if s.X.get('dark') and c.mean()>66 else c
    def canon(s):
        f=os.environ['WORK']+'/canon.npz'
        if not os.path.exists(f):
            S=Sitter(SUPER);S.mesh();J=S.JW;e=(J['eye.L____head']+J['eye.R____head'])/2;m=S.maps((e[0],e[1]-.45,0),4.6,1150,1150);np.savez(f+str(os.getpid())+'.npz',rest=m['rest'],id=m['id']);os.replace(f+str(os.getpid())+'.npz',f)
        q=np.load(f);return dict(rest=q['rest'],id=q['id'])
    def __init__(s,ex={},gaze=(0,0),pose={},k=SUPER):
        s.S=Sitter(k);s.ex=ex;s.CAN=s.canon()
        s.S.mesh(ex,{},gaze)
        if s.X.get('collar'):s.collar()
        J=s.S.JW;s.st=[o[0] for o in s.S.out]
        if pose:s.S.repose(POSES[pose])
        J=s.S.JW;s.e=(J['eye.L____head']+J['eye.R____head'])/2
    def collar(s):
        c=(s.S.JW['neck01____head']+s.S.JW['neck02____head'])/2+np.array([0,-.02,.10]);n=72;a=np.linspace(0,2*np.pi,n);f=np.sin(a) # +1 at the front
        R=[];pt=np.exp(-((np.abs(((a-np.pi/2+np.pi)%(2*np.pi))-np.pi)-.42)/.20)**2) # two points
        for t in np.linspace(0,1,7):
            rx=.74+.30*t+.10*t*t;rz=.66+.34*t+.16*t*t*np.clip(f,0,1);y=.30-.16*np.clip(f,0,1)-t*(.42+.62*pt*np.clip(f,0,1));R.append(np.stack([rx*np.cos(a)*(1+.10*pt*t),y,rz*np.sin(a)],1)+c)
        V=np.concatenate(R);F=[]
        for i in range(6):
            for j in range(n-1):
                if abs(a[j]-np.pi/2)<.055+.05*i:continue
                q=i*n+j;F+=[(q,q+1,q+n),(q+1,q+n+1,q+n)]
        F=np.array(F);U=np.zeros_like(V);U[:,0]=np.tile(a,7);U[:,1]=np.repeat(np.linspace(0,1,7),n);s.S.out.append((V,F,U,4))
    def T2(s,c):return c
    def iT(s,x,y):return x,y
    # canonical drawing coordinates -> this view
    def view(s,cen,span,w,h,yaw=0,pitch=0,key=(-.45,.62,.70)):
        M=s.M=s.S.maps(cen,span,w,h,yaw,pitch,key);s.w,s.h=w,h;s.u=M['k']/250.;s.mend(M)
        # 1.0 = the size it was drawn at
        q=M['id']==1;ys,xs=np.where(q);st=max(1,int(len(ys)/250000));s.py,s.px=ys[::st],xs[::st];
        if not len(s.py):s.py=s.px=np.zeros(1,int);s.kd=cKDTree(np.full((1,3),99.)) # no face from here
        else:s.kd=cKDTree(M['rest'][s.py,s.px])
        ys,xs=np.where(M['id']==3);s.ty,s.tx=ys[::3],xs[::3];s.kt=cKDTree(M['rest'][s.ty,s.tx]) if len(s.ty) else None;s.opening(M);return M
    def mend(s,M): # little gaps in the sketch get filled from whatever is beside them
        n,lb,st,_=cv2.connectedComponentsWithStats((~M['ok']).astype('u1'),connectivity=4);k=[i for i in range(1,n) if st[i,4]<6000*s.u**2 and st[i,0]>0 and st[i,1]>0]
        if k:
            from scipy.ndimage import distance_transform_edt as E
            m=np.isin(lb,k);ix=E(m|~M['ok'],return_distances=False,return_indices=True)
            for q in('z','n','rest','pos','id','lit','ao'):M[q][m]=M[q][ix[0][m],ix[1][m]]
            M['ok'][m]=1
    def on(s,p,i,n=30,back=False): # a line drawn on the clothes, in plain x,y from the front (or the back)
        c=s.T2(spline(p,n)[:,:2])
        if not hasattr(s,'g3'):s.g3={}
        if not any(o[3]==i for o in s.S.out):return []
        if (i,back) not in s.g3:
            q_=[j for j,o in enumerate(s.S.out) if o[3]==i][0];V=s.st[q_];F=s.S.out[q_][1];s.S.now=getattr(s.S,'now',{});N=vnorm(V,F);k=np.where((N[:,2]<-.1) if back else (N[:,2]>.1))[0]
            if not len(k):return []
            s.g3[i,back]=(s.S.out[q_][0][k],cKDTree(V[k,:2]))
        V,t=s.g3[i,back];d,j=t.query(c,3);far=d[:,0]>.30;w=1/(d+.03);w/=w.sum(1,keepdims=True);z=(V[j]*w[...,None]).sum(1);z=cv2.GaussianBlur(z.astype('f4'),(1,0),1,sigmaY=2);z=z if len(s.S.__dict__.get('stand',[])) else np.column_stack([c,z[:,2]]);q=s.S.pt(z);X=np.clip(q[:,0],0,s.w-1).astype(int);Y=np.clip(q[:,1],0,s.h-1).astype(int);ok=(q[:,2]>s.M['z'][Y,X]-.22)&np.isin(s.M['id'][Y,X],[i])&~far;o=[];a=None
        for k in range(len(ok)+1):
            g=k<len(ok) and ok[k]
            if g and a is None:a=k
            elif not g and a is not None:
                if k-a>2:o.append(q[a:k,:2].astype('f4'))
                a=None
        return o
    def opening(s,M): # the gap between the lips, and nothing else
        g=np.isin(M['id'],(7,8));s.op=np.zeros_like(g);s.gap=0
        if not g.any():return
        g=cv2.morphologyEx(g.astype('u1'),cv2.MORPH_CLOSE,np.ones((5,5)));near=np.zeros(g.shape,'u1')
        for q in s.put([(500,818),(562,822),(626,818)],40,.12):
            for x,y in q:cv2.circle(near,(int(x),int(y)),int(26*s.u)+2,1,-1)
        n,lb,st,_=cv2.connectedComponentsWithStats(g)
        for i in range(1,n):
            if ((lb==i)&(near>0)).any() and st[i,4]>350*s.u**2 and st[i,3]>9*s.u:s.op|=lb==i
        M['id'][np.isin(M['id'],(7,8))&~s.op]=1;M['id'][s.op]=7;s.gap=s.op.sum()/s.u**2
    def teeth(s,img,ink): # upper row, lower row, set by hand and none of them straight
        if s.gap<900:return
        nc,lb,st,_=cv2.connectedComponentsWithStats(s.op.astype('u1'),connectivity=8)
        if nc>2:s.op=lb==1+int(np.argmax(st[1:,4])) # one mouth. a small chin can look like another one
        xs=np.where(s.op.any(0))[0];x0,x1=xs.min(),xs.max();top=np.array([np.argmax(s.op[:,x]) for x in range(x0,x1+1)],'f4');bot=np.array([s.h-1-np.argmax(s.op[::-1,x]) for x in range(x0,x1+1)],'f4');H=(bot-top).max();r=np.random.RandomState(6);u=s.u;grin=s.ex.get('mouth-corner-puller',0);W_=x1-x0;t=np.linspace(0,1,x1-x0+1)
        G=.30*grin if grin else .0;up=(.74 if grin else .30)*H;env=np.sin(np.pi*np.clip(t*.96+.02,0,1))**.45;gum=top+G*H*env;edge=np.minimum(top+(G*H+up*(1-G))*env,bot-1.5*u)
        def poly(a,b,i,j):return np.concatenate([np.column_stack([np.arange(i,j)+x0,a[i:j]]),np.column_stack([np.arange(i,j)+x0,b[i:j]])[::-1]])
        if grin:ink.fill(poly(top,gum+3*u,0,len(t)));ink.on(img,'743D43',.8*u,.95)
        w=np.ones(11) if s.X.get('teeth') else np.array([.55,.8,.95,1.0,1.25,1.35,1.2,.95,1.0,.8,.6])*(1+r.randn(11)*(.02 if s.X.get('teeth') else .10));c=np.concatenate([[0],np.cumsum(w)]);c=(c/c[-1]*(len(t)-1)).astype(int);cols=s.X.get('teeth') or ['8f7f52','a8986a','b9aa7b','C9BC8D','cbbf94','bfae7c','c9bb88','ab9a66','b3a474','8d7c50','77683f']
        lo_row=.20*H if not grin else 0
        for i in range(11):
            a,b=c[i],c[i+1]
            if b-a<3:continue
            q=np.arange(a,b);m=(q-a)/max(1,b-a-1);arch=gum[a:b]+(1-np.sin(np.pi*m))*.09*H*(1 if grin else .3);end=edge[a:b]+r.randn()*.045*H-(1-np.sin(np.pi*np.clip(m,.06,.94))**.4)*.07*H;P=np.concatenate([np.column_stack([q+x0,arch]),np.column_stack([q+x0,end])[::-1]]);ink.fill(P);ink.on(img,cols[i],.5*u,.96)
            ink.line(np.column_stack([q+x0,arch]),2.2*u,.9);ink.line(np.array([[a+x0,arch[0]],[a+x0,end[0]]]),2.6*u,1,'flat');ink.line(np.column_stack([q+x0,end]),2.4*u,.9);ink.on(img,'2c1a18',.4*u)
            for k in range(3):z=a+r.uniform(.2,.8)*(b-a)+x0;ink.line(np.array([[z,arch.mean()],[z+r.randn()*u,arch.mean()+.5*(end.mean()-arch.mean())]]),1.6*u,.45,'in')
            ink.on(img,'6d5a34',.5*u)
        if lo_row:
            for i in range(8):
                a=int(len(t)*(.12+.095*i));b=int(len(t)*(.12+.095*(i+1)))
                if b-a<3:continue
                q=np.arange(a,b);tp=bot[a:b]-lo_row*(1+r.randn()*.15);P=np.concatenate([np.column_stack([q+x0,tp]),np.column_stack([q+x0,bot[a:b]])[::-1]]);ink.fill(P);ink.on(img,cols[(i*3)%11],.5*u,.8);ink.line(np.concatenate([P[:1],[[a+x0,bot[a]]]]),2.4*u,1,'flat');ink.line(np.column_stack([q+x0,tp]),2*u,.8);ink.on(img,'2c1a18',.4*u)
        # shadow the lip throws on them
        sh=np.clip(1-(np.mgrid[0:s.h,0:s.w][0]-np.interp(np.arange(s.w),np.arange(x0,x1+1),top)[None])/(.20*H),0,1)*s.op;img*=(1-.34*sh)[...,None];ed=cv2.GaussianBlur((~s.op).astype('f4'),(0,0),.035*W_)*s.op;img*=(1-np.clip(ed*.85,0,.6))[...,None]
        img[:]=np.where(s.op[...,None],img,s.keep)
        for cs in cv2.findContours(s.op.astype('u1'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]:ink.line(np.concatenate([cs[:,0],cs[:2,0]])[::2],5*u,1,'flat',2,.2)
        ink.on(img,'1a0f13',.7*u)
    def rest(s,p):
        p=np.clip(np.asarray(p,int),0,1149);r=s.CAN['rest'][p[:,1],p[:,0]].copy();bad=s.CAN['id'][p[:,1],p[:,0]]!=1
        if bad.any() and not bad.all():
            i=np.arange(len(p));g=~bad
            for k in range(3):r[bad,k]=np.interp(i[bad],i[g],r[g,k])
        return r
    def put(s,p,n=48,tol=.045): # a hand-drawn line -> visible pieces of it in this view
        c=spline(p,n);d,i=s.kd.query(s.rest(c));P=np.stack([s.px[i],s.py[i]],1).astype('f4');ok=d<tol;o=[];a=None
        if len(P)>6:P=cv2.GaussianBlur(P,(1,0),1.2)
        for j in range(len(ok)+1):
            g=j<len(ok) and ok[j] and (a is None or np.hypot(*(P[j]-P[j-1]))<14*max(s.u,.4)+4)
            if g and a is None:a=j
            elif not g and a is not None:
                if j-a>2:o.append(P[a:j])
                a=None
        return o
    def zone(s,x,y,rx,ry=None): # soft patch round a drawn point
        r=s.rest(np.array([[x,y]]))[0];ry=ry or rx;d=(s.M['rest']-r)/np.array([rx,ry,.55]);return np.exp(-(d**2).sum(-1))*(s.M['id']==1)
    # ---- the drawing itself
    CREASE=[ # points, width, darkness, how
     ([(520,596),(500,640),(478,700),(458,765),(462,826)],9,.95,'belly'),([(628,600),(660,650),(684,712),(700,772),(690,836)],10,.95,'belly'),
     ([(486,636),(466,690),(446,742)],3,.5,'belly'),([(690,660),(712,720),(722,790)],3,.5,'belly'),
     ([(432,492),(456,508),(488,508),(520,492)],5,.85,'belly'),([(424,500),(446,530),(486,536),(524,512)],6,.8,'belly'),([(418,520),(440,556),(484,564),(520,540)],3,.5,'out'),
     ([(634,506),(660,522),(692,522),(724,504)],5,.85,'belly'),([(628,524),(654,552),(698,552),(730,522)],6,.8,'belly'),([(640,560),(676,580),(716,566)],3,.5,'belly'),
     ([(416,448),(440,436),(476,434),(514,452)],5,.8,'belly'),([(628,464),(654,456),(692,456),(728,474)],5,.8,'belly'),
     ([(410,470),(392,462),(376,448)],3,.6,'in'),([(410,478),(390,484),(372,484)],3,.6,'in'),([(412,488),(396,504),(384,516)],2.5,.5,'in'),([(730,490),(752,484),(768,472)],3,.6,'in'),([(730,498),(752,504),(768,506)],3,.6,'in'),([(728,506),(744,524),(752,538)],2.5,.5,'in'),
     ([(408,352),(452,340),(520,350),(566,342),(640,352),(716,346)],4,.55,'belly'),([(398,316),(460,304),(540,314),(626,306),(720,318)],3.5,.45,'belly'),([(436,276),(520,268),(606,276),(690,272)],3,.35,'belly'),([(420,384),(470,374),(520,384)],3,.45,'belly'),([(620,388),(668,380),(716,390)],3,.45,'belly'),
     ([(546,400),(550,424),(544,452)],4,.7,'belly'),([(586,402),(582,428),(590,456)],4,.6,'belly'),
     ([(556,672),(554,706),(552,740),(556,776)],3,.45,'out'),([(580,672),(582,706),(584,744),(580,778)],3,.40,'out'),
     ([(520,712),(516,750),(520,786)],2,.35,'belly'),([(612,716),(618,752),(616,788)],2,.35,'belly'),([(502,744),(500,776),(506,800)],2,.30,'belly'),
     ([(500,858),(530,872),(570,876),(612,866)],6,.65,'belly'),([(486,836),(478,856),(484,876)],5,.6,'belly'),([(632,842),(642,862),(636,880)],5,.6,'belly'),
     ([(356,690),(372,756),(400,826),(440,866)],4,.5,'belly'),([(376,640),(392,700),(414,760),(430,800)],3,.35,'belly'),([(770,700),(750,766),(724,830),(690,874)],4,.5,'belly'),
     ([(470,930),(476,980),(492,1040),(520,1090)],5,.55,'belly'),([(640,930),(634,980),(616,1040),(588,1090)],5,.55,'belly'),([(440,960),(520,972),(600,970),(676,958)],3.5,.45,'belly'),([(446,1006),(530,1020),(610,1016),(668,1002)],3.5,.4,'belly'),([(556,930),(562,990),(556,1050)],3,.35,'belly')]
    def head(s,face=True):
        M,u=s.M,s.u;I1=M['id']==1;h,w=s.h,s.w;Z=s.zone;d=np.clip(M['n']@M['key'],0,1);n=M['n']
        # the light, simplified the way a painter would: one lamp, a cold wall behind him, dirt in the corners
        L=.17+.84*d**.85*(.10+.90*cv2.GaussianBlur(M['lit'].astype('f4'),(0,0),4*max(u,.5)))+.06*n[...,1];L-=M['ao']*.23
        if face:
            for x,y,r,q,a in((470,472,.21,.13,-.24),(678,486,.21,.13,-.26),(468,520,.17,.07,-.12),(680,536,.17,.07,-.12),(566,800,.24,.05,-.10),(540,654,.05,.05,-.34),(598,652,.05,.05,-.34),(568,600,.07,.09,.16),(400,600,.16,.12,.07),(560,742,.16,.10,.08),(560,896,.18,.06,.09),(520,200,.35,.22,.06)):L+=Z(x,y,r,q)*a
        seed=7;ns=noise(h,w,34*u+3,seed)*.10+noise(h,w,9*u+2,seed+1)*.06;Lp=L+ns*(I1);k=7.;q=np.floor(Lp*k)+sm(Lp*k-np.floor(Lp*k),.38,.62);Lq=np.where(I1,.80*q/k+.20*L,L);he=sm(Lp,.475,.445)*I1;Lq=Lq-he*.13;hb=sm(Lp,.27,.25)*I1;Lq=Lq-hb*.07;Lq=np.where(I1,(Lq-.5)*1.16+.49,Lq)
        T=ramp(Lq,s.PAL[1])
        def tint(m,c,a):
            a*=s.X.get('tint',{}).get(c,1);m=np.clip(m*a+noise(h,w,26*u+3,int(a*977)+3)*.35*(m>.08),0,.92)[...,None];l=(T@np.array([.3,.59,.11],'f4'))[...,None];cc=hx(c);cc=cc*(l/ (cc@[.3,.59,.11]))**.85;T[:]=T*(1-m)+cc*m
        if face:
            for x,y,rx,ry,a in((428,596,.20,.15,.85),(716,600,.20,.15,.80),(570,596,.12,.12,.72),(566,866,.14,.05,.4),(300,480,.12,.3,.7),(850,480,.12,.3,.7),(500,250,.12,.1,.25),(640,216,.09,.09,.3)):tint(Z(x,y,rx,ry),'B76F62',a)
            for x,y,rx,ry,a in((470,478,.22,.15,.72),(680,492,.22,.15,.75),(560,470,.09,.14,.3)):tint(Z(x,y,rx,ry),'5f4a5e',a)
            for x,y,rx,ry,a in((470,780,.22,.24,.55),(660,790,.24,.24,.6),(556,740,.20,.13,.40),(560,890,.30,.09,.6),(400,760,.18,.22,.4),(740,760,.18,.22,.4),(560,1000,.5,.22,.35)):tint(Z(x,y,rx,ry),'777052',a)
        hw=I1&(M['rest'][...,1]<5) if True else 0
        tint(hw*np.clip(noise(h,w,40*u+3,55)*2+.35,0,1),'B76F62',.55)
        rim=np.clip(-(n@np.array([-.75,.1,.35])),0,1)**1.6*np.clip(1-L*1.5,0,1);T+=(hx('658C81')-T)*(np.clip(rim*1.25,0,.8)*I1)[...,None]
        r=M['rest'];s.cav=M['id']==7;t8=M['id']==8
        T[s.cav]=ramp(L*.6,[(0,'120a0e'),(.3,'2c1219'),(.6,'743D43'),(1,'93565a')])[s.cav];0
        if t8.any():
            y=r[...,1];x=r[...,0];ty=L*.9+noise(h,w,6*u+2,66)*.2;T[t8]=ramp(ty,[(0,'2a1c18'),(.3,'6b5a3c'),(.6,'a99a6c'),(.95,'C9BC8D')])[t8];gum=t8&((M['n'][...,2]>-2)&(np.abs(y-s.TY)>.125+.03*np.sin(x*38)));T[gum]=ramp(L,[(0,'1c0d12'),(.4,'4c262c'),(.8,'743D43'),(1.1,'9a6060')])[gum]
        s.L=L;return L,T
    TY=6.72
    def eyes(s,T):
        M=s.M;m=M['id']==2;uv=M['rest'];
        if not m.any():return
        r=np.minimum(np.hypot(uv[...,0]-.704,uv[...,1]-(1-.298)),np.hypot(uv[...,0]-.290,uv[...,1]-(1-.710)))/.115;top=cv2.GaussianBlur((~m).astype('f4'),(0,0),7*s.u);dy=np.clip(top*1.15,0,1);n=noise(s.h,s.w,5*s.u+2,5)
        c=hx(s.X.get('white','BDB6A0'))*(1-.62*dy[...,None]);c+=((hx('9a5a50')-c)*(np.clip((r-1.3)/2.2+n*.5,0,.55))[...,None])
        ir=hx(s.X.get('iris','6f7458'))*(.85+n[...,None]*.9);ir=ir*np.where((r>.70),.38,1)[...,None]*(1-.45*dy[...,None]);ir=np.where((r<s.X.get('pupil',.36))[...,None],hx('141013'),ir);c=np.where((r<.94)[...,None],ir,c);T[m]=c[m];s.ir=(r<.94)&m
    VB=2.75
    def vee(s,y):v=np.clip((y-s.VB)/(6.7-s.VB),0,1);return .02+.80*v**.85*(y>s.VB)
    def region(s,i,x,y,r):pass
    def stain(s,T,i,x,y,L):pass
    def garments(s,T):
        M=s.M;h,w,u=s.h,s.w,s.u;n=M['n'];L=.17+.80*np.clip(n@M['key'],0,1)*(.15+.85*cv2.GaussianBlur(M['lit'].astype('f4'),(0,0),5*max(u,.5)))-M['ao']*.24;r=M['rest'];i=M['id'];fold=noise(h,w,90*u+4,31)*.10+noise(h,w,22*u+3,32)*.07;L=L+fold
        x=r[...,0];y=r[...,1];x,y=s.iT(x,y);fr=(i==3)&(r[...,2]>.25)&(n[...,2]*0+1>0)&(np.abs(x)<1.5);jx=noise(h,w,30*u+3,77)*.03;op=s.vee(y);ca=bool(s.X.get('cardi'));s.sh=ca&fr&(np.abs(x-.02)+jx<op)&(y>s.VB);band=ca&fr&~s.sh&(np.abs(x-.02)+jx<op+.23)
        i=i.copy();i[s.sh]=4;i[band]=9;s.region(i,x,y,r);s.i=i;k=6.;L=L+s.folds();he=sm(L,.42,.36);L=L-he*.09;q=np.floor(L*k)+sm(L*k-np.floor(L*k),.3,.7);Lq=.6*q/k+.4*L
        for a,pal in s.PAL.items():
            if a==1:continue
            m=i==a
            if m.any():T[m]=ramp(Lq,pal)[m]
        cold=np.clip(-(n@np.array([-.8,.1,.3])),0,1)**1.8*(i>2);T+=(hx('4f6f6a')-T)*(cold*.45)[...,None];rib=ca*(i==9)*np.sin(y*46)*.10+bool(s.X.get('knit',ca))*(i==3)*(np.sin(x*40+np.sin(y*9)*.3)*.05+((y<1.0)|((np.abs(x)>1.5)&(y<-1.7)))*np.sign(np.sin(x*52))*.10);T*=(1+rib)[...,None];s.stain(T,i,x,y,L);s.GL=L
    def hair(s,img,comb=True):
        S=s.S;b=BASE[:13380];sc=np.where((b[:,1]>6.95)&(b[:,2]<1.35)&~((np.abs(b[:,0])>.80)&(b[:,1]<7.5)&(b[:,2]>-.1)&(b[:,2]<.6)))[0];kd=cKDTree(b[sc]);N=vnorm(S.V,BODYF);r=np.random.RandomState(11);z=s.M['z'];c0=np.array([0,7.45,.25])
        def surf(dirs,off):
            p=c0+dirs*np.array([.9,1.0,1.3]);d,i=kd.query(p,4);wt=1/(d+.02);wt/=wt.sum(1,keepdims=True);q=(S.V[sc[i]]*wt[...,None]).sum(1);nn=(N[sc[i]]*wt[...,None]).sum(1);nn/=np.linalg.norm(nn,axis=1,keepdims=True);q=cv2.GaussianBlur(q.astype('f4'),(1,0),2.2) if len(q)>8 else q;return q+nn*off
        def drw(ps,w,col,a=1.):
            q=s.S.pt(ps);X=np.clip(q[:,0],0,s.w-1).astype(int);Y=np.clip(q[:,1],0,s.h-1).astype(int);ok=q[:,2]>z[Y,X]-.10;ok&=(q[:,0]>-50)&(q[:,0]<s.w+50)
            for j in range(len(q)-1):
                if ok[j] and ok[j+1]:
                    t=j/len(q);cv2.line(s.hm,tuple(int(v*8) for v in q[j,:2]),tuple(int(v*8) for v in q[j+1,:2]),(*[float(v) for v in col],a),max(1,int(round(w*(1-.5*t)*min(1,.35+t*9)))),cv2.LINE_AA,3)
        s.hm=np.zeros((s.h,s.w,4),'f4');u=s.u
        def flush():
            a=np.clip(cv2.GaussianBlur(s.hm[...,3:],(0,0),.4),0,1);a=a[...,None] if a.ndim==2 else a;img[:]=img*(1-a)+s.hm[...,:3]*a;s.hm[:]=0
        # what's left at the sides and round the back: thin, greasy, combed down
        for k in range(2600):
            az=r.uniform(-np.pi,np.pi);# 0 = front
            if abs(az)<1.12:continue
            back=abs(az)>2.0;el=r.uniform(-.15,.50 if back else .42)-.05;n=12;t=np.linspace(0,1,n);A=az+t*np.sign(az)*(.32 if not back else .10)+r.randn()*.02;E=el-t*r.uniform(.25,.5);D=np.stack([np.sin(A)*np.cos(E),np.sin(E),np.cos(A)*np.cos(E)],1);g=r.rand();c=hx('241d1e')*(1-g)+hx('6d6455')*g
            if r.rand()<.10:c=hx('a89c86')
            drw(surf(D,.02),r.uniform(1,2.6)*u,c,r.uniform(.5,.95))
            if k%650==649:flush()
        # the comb-over: from a parting just above one ear, right over the top, stuck down
        if comb:
            for k in range(170):
                z0=r.uniform(-.75,.92)
                if r.rand()<.72:z0=round(z0*6.5)/6.5+r.randn()*.022 # it clumps
                n=46;t=np.linspace(0,1,n);th=(1-t)*(np.pi*(.86+r.uniform(-.05,.07)))+t*(np.pi*r.uniform(.10,.24));y=np.sin(th);x=np.cos(th);zz=z0+.10*np.sin(t*np.pi*1.3+z0*4)*(.5+r.rand()*.4)-.10*t+r.randn()*.008;f=np.sqrt(np.clip(1-zz**2*.75,.08,1));D=np.stack([x*f,y*f,zz],1);g=r.rand();c=hx('1c1618')*(1-g)+hx('5b4e42')*g
                if r.rand()<.14:c=hx('b7a486')
                e=n if r.rand()<.7 else r.randint(24,n);drw(surf(D,.035)[:e],r.uniform(1.2,3.6)*u,c,r.uniform(.7,1))
            flush()
    def features(s,img):
        M,u=s.M,s.u;ink=Ink(s.h,s.w,3);w=lambda x:x*u
        for p,wd,a,pr in s.CREASE: # light catches the edge of each fold, then the fold itself
            for q in s.put(p):ink.line(q+np.array([2.2,1.2])*u*wd*.36,w(wd*.8),a*.55,pr)
        ink.on(img,s.tn('e3cba2'),1.6*u+.2,.55)
        for p,wd,a,pr in s.CREASE:
            for q in s.put(p):ink.line(q-np.array([1.5,0])*u*wd*.3,w(wd*2.2),a*.6,pr)
        ink.on(img,s.tn('5d4245'),1.5*u+.2,.8)
        for p,wd,a,pr in s.CREASE:
            for q in s.put(p):ink.line(q,w(wd*.40),a,pr,4,.75)
        ink.on(img,s.tn('2a1d22'),.35*u,.9);s.scratch(img,ink)
        # nose
        for p in([(530,612),(520,632),(528,652),(542,646)],[(610,610),(622,630),(616,650),(600,646)]):
            for q in s.put(p):ink.line(q,w(5),.95,'belly',2,.3)
        for p in([(532,643),(541,636),(551,646),(549,658),(539,660)],[(606,641),(596,635),(587,647),(589,658),(599,660)]):
            for q in s.put(p+p[:1],30):ink.fill(q)
        ink.on(img,s.tn('1b1216'),.9*u)
        for q in s.put([(548,672),(566,682),(588,672)]):ink.line(q,w(4),.8)
        ink.on(img,s.tn('3a262a'),.8*u)
        s.mouth(img,ink);s.keep=img.copy();s.teeth(img,ink);s.lids(img,ink)
        for p in([(646,786),(658,776),(662,760)],[(656,800),(668,792)],[(478,800),(470,792)]):
            for q in s.put(p,14):ink.line(q,w(4),.75,'in',2,.4)
        ink.on(img,s.tn('3a2529'),.6*u)
        if 'brow' in s.X:s.brows(img,ink)
        else:
          # brows: sparse, and going off in different directions
          r=np.random.RandomState(4)
          for a,b,c,n in(((398,428),(440,404),(530,424),60),((606,436),(664,418),(746,446),60)):
              C=spline([a,b,c],n)
              for j in range(n):
                  x,y=C[j]+r.randn(2)*[2,5];an=(-.9 if x<566 else -2.2)+r.randn()*.42;l=r.uniform(12,30)
                  for q in s.put([(x,y),(x+np.cos(an)*l*.6,y+np.sin(an)*l*.5),(x+np.cos(an)*l*1.0,y+np.sin(an)*l*.6)],8,.06):ink.line(q,w(r.uniform(1.4,3)),.9,'in')
              ink.on(img,s.tn('2b2220') if a[0]<500 else '332824',.3)
        # stubble he missed, moles, veins, blotches
        reg=[];r=np.random.RandomState(5) if 'brow' in s.X else r
        for j in range(s.X.get('stub',1500)+1):
            x,y=r.uniform(380,760),r.uniform(690,940);k=np.exp(-((x-560)/170)**2-((y-850)/90)**2);
            if r.rand()<k and not(770<y<856 and 490<x<632):reg.append((x,y))
        reg=reg or [(560,850)];R=s.rest(np.array(reg));d,i=s.kd.query(R)
        for q,o in zip(i[d<.04],r.rand((d<.04).sum())):x,y=s.px[q],s.py[q];ink.line(np.array([[x,y],[x+(o*3-1.5)*u,y+(1.5+2*o)*u]]),max(1,w(1.2)),.35+.4*o,'flat')
        ink.on(img,s.tn('3f3a38'),.4,.8)
        for x,y,z,c in s.X.get('moles') or ((506,206,5,'5a4038'),(652,236,7,'6b4a3c'),(612,170,4,'5a4038'),(438,640,5,'3c2828'),(706,676,3.4,'4b3230'),(470,250,3,'6b4a3c'),(690,300,4,'6b4a3c'),(400,300,5,'6b4a3c')):
            for q in s.put([(x-1,y),(x,y),(x+1,y)],6):cv2.ellipse(ink.m,(int(q[0][0]),int(q[0][1])),(max(1,int(z*u)),max(1,int(z*.8*u))),20,0,360,200,-1,cv2.LINE_AA)
            ink.on(img,c,1.0*u,.8)
        for x,y in((418,590),(446,612),(700,596),(730,616),(560,586),(580,604)):
            for j in range(4):
                a=r.uniform(0,6.28);p=[(x+r.randn()*12,y+r.randn()*9)]
                for k in range(4):a+=r.randn()*.8;p.append((p[-1][0]+np.cos(a)*7,p[-1][1]+np.sin(a)*5))
                for q in s.put(p,14):ink.line(q,max(1,w(1.3)),.7,'in')
        ink.on(img,s.tn('8f3f40'),.5,.6)
    def scratch(s,img,ink): # the small marks: the needle, not the brush
        u=s.u;r=np.random.RandomState(17)
        def near(p,sp,n,col,l,wd,al,off=0): # families of short lines running alongside a drawn one
            C=spline(p,60)
            for j in range(int(n*s.X.get('scr',1))):
                i=r.randint(2,50);e=min(59,i+r.randint(6,20));o=r.randn(2)*sp;g=C[i:e]+o+np.array([off,0])
                if len(g)>3:
                    for q in s.put(g[::max(1,len(g)//5)],14):ink.line(q,max(1,wd*u*r.uniform(.5,1.2)),al*r.uniform(.4,1),['belly','in','out'][r.randint(3)])
            ink.on(img,col,.3,.85)
        for p in([(420,470),(446,502),(486,512),(522,494)],[(628,484),(658,520),(698,522),(732,500)]):near(p,(9,13),46,'4a3038',0,2.0,.85);near(p,(8,11),18,'e2cba4',0,1.8,.7)
        for p in([(518,610),(490,680),(462,750),(464,826)],[(630,610),(668,680),(700,760),(690,836)]):near(p,(15,12),44,'4b3534',0,2.2,.8);near(p,(13,10),20,'dcc39d',0,1.8,.6)
        for p in([(400,330),(480,316),(600,322),(722,330)],[(420,290),(520,276),(620,282),(700,290)]):near(p,(8,20),22,'6a4c44',0,1.8,.7);near(p,(8,20),12,'ecdcb6',0,1.8,.6)
        for p in([(440,940),(470,1010),(520,1080)],[(680,940),(650,1010),(600,1080)],[(450,960),(560,980),(670,960)]):near(p,(20,14),26,'2b2024',0,2.4,.8)
        for p in([(360,680),(384,760),(430,850)],[(770,690),(740,780),(690,870)]):near(p,(16,14),24,'54403c',0,2,.6)
        near([(500,700),(502,760),(500,800)],(8,16),14,'6d5a4b',0,1.8,.6);near([(618,700),(620,760),(618,800)],(8,16),14,'4a3a3c',0,1.8,.6);near([(560,690),(560,740),(560,790)],(26,12),22,'7d6a52',0,1.6,.5)
        for p,wd in(([(296,424),(290,470),(296,540),(310,606)],5),([(318,440),(308,480),(312,530),(326,560)],5),([(330,500),(322,520),(332,536)],6),([(858,430),(862,480),(852,550),(838,606)],5),([(838,450),(842,490),(834,540)],5)):
            for q in s.put(p,30,.08):ink.line(q,wd*u,.85,'belly',2,.4)
        ink.on(img,s.tn('4a2528'),.7*u,.85)
    MOUTH=dict(rest=dict(line=[(482,806),(500,818),(520,822),(546,817),(562,822),(586,818),(612,823),(632,812),(646,794)],up=[(490,812),(526,803),(552,800),(562,805),(574,800),(604,806),(634,818)],lo=[(500,828),(536,846),(570,850),(604,844),(626,830)]))
    def mouth(s,img,ink,k='rest'):
        m=s.MOUTH[k];u=s.u;r=np.random.RandomState(9)
        op=5 if getattr(s,'gap',0)>900 else 0
        for a,b,c,al in((m['up'],[(x,y-op) for x,y in m['line']],'7a4a48',.62),([(x,y+op) for x,y in m['line']],m['lo'],'9a6258',.55)):
            A=s.put(a,40);B=s.put(b,40)
            if A and B:ink.fill(np.concatenate([A[0],B[0][::-1]]))
            ink.on(img,c,1.6*u,al)
        for j in range(15): # dry vertical splits
            x=r.uniform(504,622)
            for q in s.put([(x,826+r.rand()*3),(x+r.randn()*3,830+r.rand()*5),(x+r.randn()*5,832+r.rand()*12)],8):ink.line(q,max(1,1.4*u),r.uniform(.2,.7),'in')
        ink.on(img,s.tn('5b3236'),.5,.7)
        for q in s.put([(520,836),(560,840),(590,837)],20):ink.line(q,3.2*u,.7)
        ink.on(img,s.tn('d8b094'),1.*u,.6)
        if getattr(s,'gap',0)<900:
            for q in s.put(m['line'],60):ink.line(q,7*u,1,'belly',2,.2)
        for x,y,z in((482,806,3.6),(647,793,4)):
            for q in s.put([(x-2,y-2),(x,y),(x+2,y+3)],6):cv2.ellipse(ink.m,(int(q[0][0]),int(q[0][1])),(max(1,int(z*u)),max(1,int(z*.7*u))),30,0,360,235,-1,cv2.LINE_AA)
        ink.on(img,s.tn('1c1115'),.7*u)
    LID=[([(424,462),(442,450),(470,446),(496,454),(516,474)],[(426,464),(446,479),(474,483),(500,479),(516,474)]),([(632,482),(652,470),(680,467),(706,474),(724,490)],[(632,482),(652,495),(684,500),(708,497),(724,490)])]
    def lids(s,img,ink):
        u=s.u;c=np.clip(s.ex.get('eye-*-closure',0),0,1)
        for a,b in s.LID:
            A=s.put(a,40);B=s.put(b,40)
            if not A or not B:continue
            A=A[0];B=B[0];x=np.linspace(0,1,40);f=lambda p:np.column_stack([np.interp(x,np.linspace(0,1,len(p)),p[:,i]) for i in(0,1)]).astype('f4');A,B=f(A),f(B);E=A*(1-c)+B*c
            ink.line(B+np.array([0,3.5*u]),5*u,.8);ink.on(img,s.tn('c98f7c'),1.*u,.8*(1-c*.6));ink.line(B,2.6*u,.9);ink.on(img,s.tn('4a2b2e'),.5*u)
            if c>.1:ink.fill(np.concatenate([A,E[::-1]]));ink.on(img,s.tn('76564f'),3.2*u,.66*c);G=A*.45+E*.55;ink.line(G,7*u,.8);ink.on(img,s.tn('a88470'),3.4*u,.45*c);ink.line(A,2.4*u,.8);ink.on(img,s.tn('4a343a'),1.2*u,.5*(1-c*.4))
            ink.line(E+np.array([0,2*u]),(9-3*c)*u,1,'flat',2,.15);ink.on(img,s.tn('1a1217'),.7*u)
            ink.line(A*(1-c*.5)+B*c*.5-np.array([0,7*u]),4*u,.6*(1-c));ink.on(img,s.tn('b98f7a'),1.4*u,.6)
            if c>.6:
                for j in range(4,38,3):ink.line(np.stack([E[j],E[j]+np.array([(j-20)*.18,6.5])*u]),1.8*u,.8,'in')
                ink.on(img,s.tn('1a1217'),.4)
    def glint(s,img):
        m=s.M['id']==2
        if s.ex.get('eye-*-closure',0)>.55:return
        for sx in(-1,1):
            q=m&((s.M['pos']@np.array([1,0,0])>0)==(sx>0))&s.ir if hasattr(s,'ir') else m
            if q.sum()>20:
                ys,xs=np.where(q);x=xs.mean()-(xs.max()-xs.min())*.17;y=ys.min()+(ys.max()-ys.min())*.34;cv2.ellipse(img,(int(x*8),int(y*8)),(int(3.4*s.u*8),int(2.6*s.u*8)),20,0,360,(226,220,190),-1,cv2.LINE_AA,3)
    def outline(s,img): # rough contour: heavy, broken, lost where the light eats it
        ink=Ink(s.h,s.w,21);r=np.random.RandomState(2);M=s.M;u=s.u;i=getattr(s,'i',M['id']).copy();i[s.cav]=8;z=np.where(M['ok'],M['z'],-9).astype('f4');dz=z-cv2.erode(z,np.ones((3,3)));sk=cv2.erode((M['id']==1).astype('u1'),np.ones((3,3)))>0;gr=1/max(M['k'],1);br=(dz>.22)|(sk&(dz>.05+gr*3.2)&(M['n'][...,2]>.42));br=cv2.dilate(br.astype('u1'),np.ones((2,2)))
        for a in np.unique(i[i>0]):
            if a==2:continue
            cs,_=cv2.findContours((i==a).astype('u1'),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
            for c in cs:
                c=c[:,0].astype('f4')
                if len(c)<40*u+12:continue
                c=cv2.GaussianBlur(np.concatenate([c,c[:1]]),(1,0),2*u+.6);k=0
                while k<len(c)-4:
                    l=int(r.uniform(40,190)*u)+6;q=c[k:k+l]
                    if r.rand()<.90:ink.line(q[::max(1,int(3*u))],r.uniform(2.6,6.2)*u,r.uniform(.7,1),'belly',2,.35)
                    k+=int(l*r.uniform(.8,1.02))
        ink.on(img,'17111a',.5*u,.92);e=cv2.GaussianBlur(br.astype('f4'),(0,0),1.3*u+.3);img[:]=img*(1-np.clip(e*1.5,0,.8)[...,None])+hx('1b141b')*np.clip(e*1.5,0,.8)[...,None]
    FOLD=[ # cloth: garment, line, how deep, how wide
     (5,[(-.28,.30),(-.75,-.10),(-1.35,-.35)],.9,.16),(5,[(.28,.30),(.75,-.05),(1.35,-.30)],.9,.16),(5,[(-.25,-.10),(-.70,-.75),(-1.2,-1.2)],.7,.16),(5,[(.25,-.05),(.70,-.7),(1.2,-1.1)],.7,.16),
     (5,[(-.55,-2.4),(-1.0,-2.62),(-1.7,-2.55)],.7,.14),(5,[(-.62,-2.8),(-1.1,-3.05),(-1.85,-2.95)],.6,.14),(5,[(.55,-2.3),(1.0,-2.55),(1.75,-2.5)],.7,.14),(5,[(.65,-2.75),(1.2,-3.0),(1.9,-2.85)],.6,.14),
     (5,[(-.80,-5.1),(-1.3,-5.35),(-2.0,-5.15)],.9,.15),(5,[(-.85,-5.55),(-1.4,-5.75),(-2.1,-5.6)],.8,.12),(5,[(.85,-5.0),(1.4,-5.3),(2.1,-5.05)],.9,.15),(5,[(.9,-5.5),(1.4,-5.72),(2.1,-5.55)],.8,.12),(5,[(-1.35,-.6),(-1.42,-2.2),(-1.45,-4.6)],.35,.10),(5,[(1.35,-.6),(1.42,-2.2),(1.5,-4.6)],.35,.10),
     (3,[(-1.35,5.3),(-1.05,4.6),(-.95,3.9)],.8,.18),(3,[(1.4,5.3),(1.1,4.6),(1.0,3.9)],.8,.18),(3,[(-1.25,2.2),(-.7,1.9),(-.15,2.25)],.55,.14),(3,[(1.3,2.2),(.75,1.85),(.2,2.2)],.55,.14),(3,[(-1.2,1.55),(-.7,1.35),(-.2,1.7)],.5,.12),(3,[(1.25,1.5),(.8,1.3),(.25,1.65)],.5,.12),
     (3,[(-1.62,3.6),(-1.85,3.3),(-2.15,3.35)],.7,.13),(3,[(-1.65,3.1),(-1.9,2.9),(-2.2,3.0)],.6,.12),(3,[(1.62,3.6),(1.85,3.25),(2.15,3.3)],.7,.13),(3,[(1.68,3.05),(1.9,2.85),(2.22,2.95)],.6,.12),(3,[(-1.75,-.9),(-2.0,-1.15),(-2.3,-1.0)],.7,.12),(3,[(-1.75,-1.4),(-2.0,-1.6),(-2.3,-1.5)],.6,.10),(3,[(1.75,-.9),(2.0,-1.15),(2.3,-1.0)],.7,.12),(3,[(1.75,-1.4),(2.0,-1.6),(2.3,-1.5)],.6,.10),
     (3,[(-.62,4.9),(-.9,5.5),(-1.2,5.9)],.4,.14),(3,[(.64,4.9),(.92,5.5),(1.2,5.9)],.4,.14)]
    def folds(s): # each one: a dark valley with a lit ridge above it
        k=s.M['k'];D=np.zeros((s.h,s.w),'f4');U=D.copy()
        for g,p,dp,wd in s.FOLD:
            for b in(False,True):
                for q in s.on(p,g,40,b):
                    for A,o in((D,0),(U,-wd*1.1*k)):
                        t=np.linspace(0,1,len(q))
                        for j in range(len(q)-1):cv2.line(A,tuple(int(v*8) for v in q[j]+[0,o]),tuple(int(v*8) for v in q[j+1]+[0,o]),float(dp*np.sin(np.pi*t[j])**.5),max(1,int(wd*k*.9)),cv2.LINE_AA,3)
        b=lambda A:cv2.GaussianBlur(A,(0,0),.05*k+.3);s.fo=b(D);return b(U)*.13-b(D)*.24
    def dress(s,img):
        u=s.u;ink=Ink(s.h,s.w,5);r=np.random.RandomState(8);k=s.M['k'];L=lambda p,g,w,a=1.,pr='belly',b=False,n=40,sc=2:[ink.line(q,max(.8,w*k),a,pr,sc,.4) for q in s.on(p,g,n,b)]
        for g,p,dp,wd in s.FOLD:
            for b in(False,True):L([(x+r.randn()*.02,y-wd*.35) for x,y in p],g,.022*dp+.008,.75*dp+.1,'belly',b)
        ink.on(img,'140f14',.004*k,.85)
        Y=np.linspace(s.VB,6.3,14);V=s.vee(Y)
        for sg in(-1,1):
            L([(sg*v+.02,y) for v,y in zip(V,Y)],3,.034,1,'flat');L([(sg*(v+.23)+.02,y) for v,y in zip(V,Y)],3,.018,.7,'flat')
            L([(sg*.25+.02,2.6),(sg*.25+.02,1.8),(sg*.25+.02,.75)],3,.018,.7,'flat')
        L([(.03,2.75),(.02,1.8),(.03,.7)],3,.036,1,'flat')
        for x in np.linspace(-1.3,1.3,30):L([(x,1.02),(x,.55)],3,.012,.5,'in',False,8,1)
        ink.on(img,'150a10',.006*k)
        L([(.03,6.2),(.05,5.0),(.04,3.9),(.04,3.0)],3,.020,.8,'flat');L([(-.10,6.1),(-.08,5.0),(-.06,4.0)],3,.012,.5);L([(-.55,5.7),(-.40,5.0),(-.30,4.4)],3,.02,.5);L([(.55,5.6),(.42,4.9),(.30,4.3)],3,.02,.5)
        ink.on(img,'3a3330',.004*k)
        L([(.02,.45),(.03,-.2),(.02,-.62)],5,.026,.9,'flat');L([(.16,.4),(.17,-.2),(.06,-.55)],5,.014,.6)
        ink.on(img,'100e10',.004*k)
        def but(x,y,g,rad,c,rim):
            for q in s.on([(x-.02,y),(x,y),(x+.02,y)],g,7):
                m=q[len(q)//2];cv2.circle(ink.m,(int(m[0]*8),int(m[1]*8)),int(rad*k*8*1.25),235,-1,cv2.LINE_AA,3);ink.on(img,'140c10',.004*k);cv2.circle(ink.m,(int((m[0]-.01*k)*8),int((m[1]-.012*k)*8)),int(rad*k*8),235,-1,cv2.LINE_AA,3);ink.on(img,c,.004*k)
                for o in(-.25,.25):cv2.circle(ink.m,(int((m[0]+o*rad*k)*8),int(m[1]*8)),max(4,int(rad*k*1.2)),230,-1,cv2.LINE_AA,3)
                ink.on(img,rim,.002*k)
        for y in(5.55,4.75,4.0,3.3):but(.05,y,3,.045,'b5ac8c','3a3330')
        for y in(2.45,1.75,1.05):but(.13,y,3,.075,'4a2a28','1a0d10')
    def hands(s,img):
        J=s.S.JW;u=s.u;k=s.M['k'];ink=Ink(s.h,s.w,31);V=s.S.V[:13380];z=s.M['z'];w1=WT[:13380]
        def proj(P):
            q=s.S.pt(P);X=np.clip(q[:,0],0,s.w-1).astype(int);Y=np.clip(q[:,1],0,s.h-1).astype(int);return q[:,:2].astype('f4'),(q[:,2]>z[Y,X]-.07)&(s.M['id'][Y,X]==1)
        for sd in'LR':
            hv=V[w1[:,under('wrist.'+sd)].sum(1)>.6];t=cKDTree(hv);ac=J[f'finger5-1.{sd}____head']-J[f'finger2-1.{sd}____head'];ac/=np.linalg.norm(ac);W0=J[f'wrist.{sd}____head']
            def line(P,w,a,pr='belly'):
                q,ok=proj(P)
                if ok.sum()>1:ink.line(q[ok],max(.8,w*k),a,pr,2,.3)
            for f in(1,2,3,4,5):
                j=[J[f'finger{f}-{i}.{sd}____head'] for i in(1,2,3)]+[J[f'finger{f}-3.{sd}____tail']];d0=j[1]-j[0];do=np.cross(ac,d0);do/=np.linalg.norm(do);do*=np.sign(do@np.array([1 if sd=='L' else -1,0,.2]))
                sf=lambda p,o:hv[t.query(p+o*.35)[1]]*.5+(p+o*(np.linalg.norm(hv[t.query(p+o*.35)[1]]-p)))*.5
                if f>1:line(np.array([sf(W0*.6+j[0]*.4+(j[0]-W0)*x*.55,do) for x in np.linspace(0,1,9)]),.022,.5)
                for i in(1,2) if f>1 else (1,):
                    ax=j[i+1]-j[i];ax/=np.linalg.norm(ax);sx=np.cross(ax,do)
                    for o in(-.05,0,.05):line(np.array([sf(j[i]+ax*o,do*np.cos(a)+sx*np.sin(a)) for a in np.linspace(-1.,1.,7)]),.014,.75)
                ax=j[3]-j[2];ln=np.linalg.norm(ax);ax/=ln;sx=np.cross(ax,do);P=[sf(j[2]+ax*(ln*.72+.42*ln*np.cos(a)),do*.9+sx*.62*np.sin(a)) for a in np.linspace(0,2*np.pi,13)];q,ok=proj(np.array(P))
                if ok.sum()>9:ink.fill(q);ink.on(img,'cdb890',.006*k,.9);ink.line(q,max(.8,.016*k),.9,'flat');ink.on(img,'3b2526',.003*k)
        ink.on(img,'4a2d2c',.004*k,.9)
    def paint(s,seed=1,face=True,detail=1.):
        M,u,h,w=s.M,s.u,s.h,s.w;L,T=s.head(face);s.eyes(T);s.garments(T);i=s.i;ok=M['ok'];T=np.where(ok[...,None],T,hx('211B22'));T=cv2.bilateralFilter(np.clip(T,0,255).astype('f4'),0,26,2.2*max(u,.5));Lm=np.where(i==1,L,s.GL)
        F=flow(Lm+.25*cv2.GaussianBlur(M['ao'].astype('f4'),(0,0),3),13*u+2,seed);F2=flow(s.GL-s.fo*.6,16*u+2,seed+1,.35);F=np.where(i==1,F,F2)
        img=T.copy();img*=(1+noise(h,w,5*u+2,seed+3)*.12+noise(h,w,60*u+3,seed+4)*.16)[...,None];reg=np.where(ok,i,0);gx=cv2.Sobel(cv2.cvtColor(T,cv2.COLOR_RGB2GRAY),5,1,0);gy=cv2.Sobel(cv2.cvtColor(T,cv2.COLOR_RGB2GRAY),5,0,1);D=cv2.GaussianBlur(np.hypot(gx,gy),(0,0),3*u+.5);D=D/np.percentile(D[ok],97);
        fz=np.zeros((h,w),'f4')
        if face:fz=np.clip(s.zone(566,640,.75,.62),0,1)
        CL=np.where(i==1,1.,np.where(np.isin(i,[4,9]),.45,.22))
        A=ok.sum()/max(u,.1)**2/1e5 # area at drawn size, in units of 100k
        for z,c,j,p in((36,900,16,None),(22,2100,13,None),(13,3300,11,.35+D+fz),(8,5200,10,(.10+D+fz*.9)*CL),(4.6,8200*detail,9,(.02+D*.7+fz*.75)*CL)):
            if z*u<1.5:continue
            strokes(img,T,F,reg,max(1.6,z*u),int(c*A),seed*31+int(z),p,jit=j,wild=.10 if z>10 else .2,over=.2 if z>20 else 0)
        # photograph left showing through the paint: pores and film grain, only on the lit skin
        po=noise(h,w,max(1.6,2.6*u),90)+noise(h,w,max(1.3,1.6*u),91);img*=(1+po*.16*((i==1)&(Lm>.45)))[...,None]
        hi=np.clip((L-.86)*3.5,0,1)*(i==1)*(noise(h,w,12*u+2,44)>-.12);img+=(s.tn('f3e6c4')-img)*(cv2.GaussianBlur(hi.astype('f4'),(0,0),1.2*u+.3)*.62)[...,None]
        s.dress(img);s.hands(img)
        if face:s.features(img);s.glint(img)
        s.outline(img);s.hair(img)
        a=ok.astype('f4');a=cv2.GaussianBlur(a,(0,0),.9*u+.3);n=noise(h,w,4*u+2,71)*.5;al=np.clip((a-.5+n*.35)*3+.5,0,1);al=np.maximum(al,np.clip(cv2.GaussianBlur((s.hm[...,3]>0).astype('f4'),(0,0),.5),0,1));return np.dstack([np.clip(img,0,255),al*255]).astype('u1')
def over(rgba,bg):a=rgba[...,3:].astype('f4')/255;return (rgba[...,:3]*a+bg*(1-a)).astype('u1')
def ground(h,w,seed=3): # the wall he was painted against
    L=noise(h,w,420,seed)*.5+noise(h,w,90,seed+1)*.10;T=ramp(.42+L*.55,[(0,'14161a'),(.35,'24281f'),(.6,'3a3d2b'),(1,'5c5a3c')]);F=noise(h,w,500,seed+5)*1.6+1.45;img=T.copy();strokes(img,T,F,np.ones((h,w),int),34*w/1150,2600,seed,jit=4);strokes(img,T,F,np.ones((h,w),int),18*w/1150,3000,seed+1,jit=3.5);y,x=np.mgrid[0:h,0:w];v=np.clip(1.15-((x/w-.5)**2*1.5+(y/h-.42)**2*1.2)*2.1,.25,1);return img*v[...,None]
if __name__=='__main__':
    import time;t=time.time();s=Super();n=int(sys.argv[2]) if len(sys.argv)>2 else 1150;yaw=float(sys.argv[3]) if len(sys.argv)>3 else 0
    s.view((s.e[0],s.e[1]-.42,0),5.3,n,n,yaw=yaw);im=s.paint();print(round(time.time()-t,1));cv2.imwrite(sys.argv[1],over(im,ground(n,n))[...,::-1])
