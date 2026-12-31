# What's under them. Three ways a person stops being one, four paintings each: reveal.py out.png name kind [stage]
#  peel: they tear their own face open from the mouth and what's inside stands up out of the skin
#  gut:  the belly rips, there's nothing in there but dark, and other people's arms
#  break: every joint goes the wrong way until they're on the floor on all fours, upside down
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from people_paint import *
FL=[(0,'0c0305'),(.18,'24060a'),(.36,'4a0d11'),(.54,'74191a'),(.72,'9c2f27'),(.88,'be5a44'),(1.1,'dc9a7c')]
VO=[(0,'000000'),(.45,'020102'),(.75,'0a0405'),(1.1,'1c0a0a')]
BO=[(0,'1d1210'),(.25,'5a4030'),(.5,'a08a68'),(.75,'d8c8a0'),(1.05,'f4ecd2')]
DE=[(0,'0e0f12'),(.2,'23262a'),(.42,'4e5450'),(.62,'868a78'),(.84,'bdbca0'),(1.05,'e2dfc6')]
G=lambda d,w:np.exp(-(d/w)**2)
def rag(y,seed,f=3.): # a torn edge: big wanders, small snags
    r=np.random.RandomState(seed);g=np.linspace(-9,10,int(19*f*3));return np.interp(y,g,np.convolve(r.randn(len(g)),[.2,.6,.2],'same'))
def frame(P,turn,arm,all_):pass
class Rev(One):
    def __init__(s,who,kind,t,seed=1):
        s.kind,s.t,s.seed=kind,t,seed;ex=dict(X[who].get('rest',{}));o={'peel':(.9,1.,.6,.3),'gut':(.35,.8,1.,1.),'break':(.1,.5,.9,1.)}[kind][t-1]
        ex.update({'mouth-open':o,'eye-*-opened-up':1.,'eye-*-closure':0,'mouth-corner-puller':0})
        if kind=='peel' and t==1:ex.update({'mouth-open':1.,'mouth-retraction':1.4,'mouth-parling':1.})
        if kind=='break' and t>2:ex.update({'mouth-retraction':.8,'mouth-parling':1.})
        POSES['_r']=s.pose;s.roll=[];One.__init__(s,who,ex,pose='_r');s.PAL={**s.PAL,15:FL,16:VO,17:BO,18:DE};s.after();s.e=(s.S.JW['eye.L____head']+s.S.JW['eye.R____head'])/2
    # ---- the poses. the painter's own repose keeps heads level, so the head is broken afterwards
    def pose(s,P,turn,arm,all_):
        k,t=s.kind,s.t;at=P.at
        if k=='peel':
            all_(rot((1,0,0),(.04,.10,.0,-.06)[t-1]),at('root'));m=(P.at('head')+[0,-.15,.9])
            sp,dy,dz=((1.45,-.55,.6),(1.75,-.45,.75),(2.7,-2.2,.7),(2.9,-4.6,.5))[t-1]
            for sd,sg in(('L',1),('R',-1)):arm(sd,m+[sg*sp,dy+(.25 if sg>0 else -.1)*(t>1),dz],(1.,-.5,-.2),-.5 if t<3 else .2) if t<4 else arm(sd,at('upperarm01.'+sd)+[sg*(1.5+.5*(sg>0)),-6.6,.9+.5*(sg<0)],(1.,.1,-.7),-.3)
            for sd,sg in(('L',1),('R',-1)):turn('upperleg01.'+sd,(0,0,1),sg*.05*t);turn('lowerleg01.'+sd,(1,0,0),.10*t);turn('upperleg01.'+sd,(1,0,0),-.06*t)
        if k=='gut':
            all_(rot((1,0,0),(.16,.02,-.12,-.20)[t-1]),at('root'));turn('spine03',(1,0,0),(.24,.0,-.20,-.30)[t-1]);turn('spine03',(0,0,1),(.0,.05,-.12,.16)[t-1])
            b=P.at('spine03')+[0,.55,1.1]
            for sd,sg in(('L',1),('R',-1)):
                if t<4 :arm(sd,b+[sg*(.55,.95,1.5)[t-1],(-.2,0,.2)[t-1]+sg*.35,.75],(1.,-.1,-.4),-.4)
                else:arm(sd,P.at('upperarm01.'+sd)+[sg*4.2,-1.2+sg*1.6,-.4],(.2,1.,-.6),.9)
                turn('lowerleg01.'+sd,(1,0,0),.12*t);turn('upperleg01.'+sd,(1,0,0),-.08*t);turn('upperleg01.'+sd,(0,0,1),sg*.05*t)
        if k=='break':
            if t==1:
                turn('spine02',(0,0,1),-.10);turn('clavicle.L',(0,0,1),.55);turn('upperarm01.L',(0,0,1),-.25);turn('lowerarm01.L',(0,0,1),-.9);turn('wrist.L',(0,0,1),-1.2);turn('lowerleg01.R',(0,0,1),.22)
            if t==2:
                all_(rot((0,0,1),.12),at('root'));turn('spine04',(0,0,1),-.45);turn('spine02',(0,0,1),-.55);turn('spine01',(1,0,0),.25)
                turn('upperarm01.L',(0,0,1),2.5);turn('lowerarm01.L',(0,0,1),1.7);turn('wrist.L',(0,0,1),1.2);turn('upperarm01.R',(0,0,1),-.95);turn('lowerarm01.R',(0,0,1),1.95);turn('wrist.R',(0,0,1),-1.5)
                turn('upperleg01.L',(0,0,1),.32);turn('lowerleg01.L',(0,0,1),-.75);turn('upperleg01.R',(0,0,1),.18);turn('lowerleg01.R',(0,0,1),.42);turn('foot.L',(0,1,0),1.7)
            if t==3: # folded over backwards, still on its feet, looking at you from under itself
                all_(rot((0,1,0),np.pi),at('root'))
                for sd,sg in(('L',1),('R',-1)):turn('upperleg01.'+sd,(1,0,0),.50);turn('lowerleg01.'+sd,(1,0,0),-1.05);turn('foot.'+sd,(1,0,0),.55);turn('upperleg01.'+sd,(0,0,1),-sg*.34)
                for n,a in(('spine05',.40),('spine04',.50),('spine03',.62),('spine02',.62),('spine01',.55)):turn(n,(1,0,0),a)
                for sd,sg in(('L',-1),('R',1)):arm(sd,P.at('upperarm01.'+sd)+[sg*3.3,(-.6,1.6)[sg>0],1.2],(-1.,2.,-.2),.6)
            if t==4: # down on hands and feet, belly to the ceiling
                all_(rot((0,1,0),np.pi),at('root'));all_(rot((1,0,0),1.35),at('root'))
                for n,a in(('spine04',.16),('spine03',.20),('spine02',.24)):turn(n,(1,0,0),a)
                for sd,sg in(('L',-1),('R',1)):
                    turn('upperleg01.'+sd,(1,0,0),.35);turn('upperleg01.'+sd,(0,1,0),sg*.95);turn('upperleg01.'+sd,(0,0,1),sg*1.0);turn('lowerleg01.'+sd,(0,0,1),-sg*1.75)
                    arm(sd,P.at('upperarm01.'+sd)+[sg*2.5,-3.9+sg*.3,1.0],(-1.6,3.,-.2),1.1)
        s.P_=P;s.turn_=turn
    HEAD={'peel':((0,0,.05),(-.10,0,-.10),(-.45,0,.25),(-.2,0,-.3)),'gut':((.25,0,.10),(-.05,.2,-.25),(-.55,0,.35),(-.75,0,-.45)),'break':((.1,.3,1.75),(.1,-.4,-2.35),(0,0,3.35),(.15,0,2.85))}
    def after(s):
        S=s.S;k,t=s.kind,s.t;S.ow+= [None]*(len(S.out)-len(S.ow));nk=np.zeros(len(BN));nk[BI['head']]=1
        # break the neck: the turn is shared out along it so it wrings instead of folding
        rx,ry,rz=s.HEAD[k][t-1];w1=[np.tile(nk,(len(o[0]),1)) if w is None else w/np.maximum(w.sum(1,keepdims=True),1e-6) for o,w in zip(S.out,S.ow)]
        J=S.JW;ch=['neck01','neck02','neck03','head'];piv=[J[n+'____head'].copy() for n in ch];share=(.22,.24,.24,.30);A=[np.eye(4)];
        for n,(p,f) in enumerate(zip(piv,share)):
            R=rot((0,0,1),rz*f)@rot((0,1,0),ry*f)@rot((1,0,0),rx*f);c=(A[-1]@np.append(p,1))[:3];m=np.eye(4);m[:3,:3]=R;m[:3,3]=c-R@c;A.append(m@A[-1])
        und=[set(under(n)) for n in ch];o2=[]
        lift={('peel',3):.35,('peel',4):.0,('gut',4):.2}.get((k,t),0)
        def bend(V,w):
            H=np.append(V,np.ones((len(V),1)),1);out=np.zeros_like(V);prev=np.ones(len(V))
            for n in range(5):
                cur=w[:,list(und[n])].sum(1) if n<4 else np.zeros(len(V));out+=np.clip(prev-cur,0,1)[:,None]*(H@A[n].T)[:,:3];prev=cur
            return out
        for (V,F,U,i),w in zip(S.out,w1):o2.append((bend(V,w),F,U,i))
        S.out=o2;S.V=o2[0][0];S.JW={n:S.V[i].mean(0) for n,i in BM['joints'].items()}
        ar=sum(WT[:,under('upperarm01.'+q)].sum(1) for q in'LR') if 0 else None;ui=[*under('upperarm01.L'),*under('upperarm01.R')];s.AW={id(o[0]):w[:,ui].sum(1)>.35 for o,w in zip(S.out,w1)};s.ST={id(o[0]):a for o,a in zip(S.out,s.st)};s.held=[o[0] for o in S.out]
        if k=='peel':s.peel()
        if k=='gut':s.gut()
        if k=='break':s.bones()
        S.ow+=[None]*(len(S.out)-len(S.ow));s.st=[s.ST.get(id(o[0]),o[0]) for o in S.out]
    # ---- torn open
    def tear(s,wd,c0,out,ids,fall=None):
        """wd(y): half width of the rip at that height on the resting body; c0(y): where its middle runs; out: how far the edges stand apart"""
        S=s.S;s.rip=(wd,c0);n=[]
        for V,F,U,i in S.out:
            if i not in ids or not len(F):n.append((V,F,U,i));continue
            B=U if len(U)==len(V) else V;x,y,z=B[:,0],B[:,1],B[:,2];g=wd(y);d=x-c0(y);fr=sm(z,-.55,.35) if i!=11 else 1.;sg=np.where(d>0,1.,-1.);on=g>.004;am=s.AW.get(id(V),np.abs(x)>1.75)
            e=sg*out(y)*np.exp(-np.maximum(np.abs(d)-g,0)/.75)*on*fr*~am;V0_=V;V=V.copy();s.held.append(V);s.ST[id(V)]=s.ST.get(id(V0_),V0_);s.AW[id(V)]=am;V[:,0]+=e;V[:,2]+=np.abs(e)*.28*(1+rag(y,s.seed+4)*.35);
            if fall is not None:fall(V,B,e,i)
            cut=(np.abs(d)<g*(.72+.22*rag(y,s.seed+(sg[0]>0),5.)))&(fr>.3)&on&~am
            keep=~cut[F].any(1);sd=sg[F];cr=(sd.max(1)!=sd.min(1))&(g[F].max(1)>.02)&(fr[F].min(1)>.3) if i!=11 else np.zeros(len(F),bool);n.append((V,F[keep&~cr],U,i))
        S.out=n;S.V=n[0][0]
    def raw(s,off,i=15): # the same body, without the skin
        V=s.S.V.copy();N=vnorm(V,BODYF);return V+N*off
    def peel(s):
        S=s.S;t=s.t;b=BASE;V=S.V;hw=WT[:,under('neck01')].sum(1);jw=WT[:,BI['jaw']]
        # what's inside: them, a size too big, no lids, and a jaw that goes down to the chest
        In=s.raw((-.05,-.05,.02,.05)[t-1]);dj=(.10,.62,1.25,1.7)[t-1];gr=(0,.0,.22,.62)[t-1];x,y,z=b.T
        fr=sm(z,.1,1.0);a_=np.sqrt(np.clip(1-(x/.52)**2,0,1));dr=np.where(y>6.735,.5*(1-a_)*(1-sm(y,6.735,7.35)),(.5*(1-a_)+a_)*sm(y,6.3,6.735)+(1-sm(y,6.3,6.735)));In[:,1]-=dj*dr*(hw>.5)*sm(z,-.2,.9)*np.clip(1.4-np.abs(x)*.8,0,1)*sm(y,5.2,6.1);In[:,0]*=1-.0*x;bw=WT[:,[BI['breast.L'],BI['breast.R']]].sum(1);In[:,2]-=bw*.95;In[:,0]-=(np.sign(x)*bw*.1);ns=G(x,.24)*G(y-7.0,.26)*(z>1.2)*(t>1);In[:,2]-=ns*np.clip(z-1.42,0,1)*1.1;lo=G(y-6.6,.35)*fr*(hw>.5);In[:,0]+=np.sign(x)*lo*.10*t
        pv=S.JW['spine03____head'];up=sm(y,2.0,8.8);In[:,1]+=up*gr*2.6;In[:,0]=pv[0]+(In[:,0]-pv[0])*(1+.10*(t-2)*(hw>.5)*(t>2));In[:,2]+=up*gr*1.1*sm(y,5,8)+(t>1)*.03
        In[:,0]+=np.sin(y*.8+.6)*gr*.35*sm(y,2.5,5)
        if t==1: # fingers in the corners, pulling
            j=(hw>.5)*sm(z,.2,.9);e=np.sign(x)*sm(np.abs(x),.05,.45)*np.exp(-np.maximum(np.abs(x)-.45,0)/.4)*G(y-6.70,.26)*j;S.out=[((V+np.column_stack([e*.42,-.16*np.where(y<6.73,1,0)*j*np.clip(1.2-np.abs(x),0,1),-np.abs(e)*.2])) if len(o[0])==len(V) else o[0],*o[1:]) for o in S.out];S.V=S.out[0][0];s.held+=[o[0] for o in S.out];s.st=[*s.st];s.ST.update({id(o[0]):a for o,a in zip(S.out,s.st)});return
        if 0:
            wd=lambda y:(G(y-6.74,.13)*.52);out=lambda y:G(y-6.72,.24)*.42
        else:
            top={2:7.9,3:9.6,4:9.8}[t];bt={2:4.6,3:2.2,4:-.6}[t];m={2:.26,3:.62,4:.85}[t];wd=lambda y:m*np.clip(sm(y,bt,bt+1.4)*(1-sm(y,top-.9,top)),0,1)**.7*(1+.8*G(y-6.7,.35)*(t==2));out=lambda y:(0,0,.46,1.05,1.25)[t]*sm(y,bt,bt+1.6)*(1-sm(y,top-.7,top+.1)*(t<3))
        c0=lambda y:.05*rag(y,s.seed+9,1.2)
        def fall(V,B,e,i): # the skin of the head comes down over the shoulders like a wet hood, then to the waist
            if t<3:return V
            y=B[:,1];h=sm(y,5.2,8.6);d=(1.9,5.6)[t-3];V[:,1]-=h*d+(sm(y,2.2,5.4)*(0,2.7)[t-3]*(np.abs(B[:,0])<1.75));V[:,2]-=h*(1.1,1.2)[t-3];V[:,0]+=np.sign(B[:,0])*h*(.45,.75)[t-3];V[:,1]+=.12*np.sin(B[:,0]*7+y*3)*h;return V
        eye=[o for o in S.out if o[3]==2];tee=[o for o in S.out if o[3]==8];rest=[o if t<3 or o[3] not in(11,12,13) else (o[0]-[0,(2.2,6.)[t-3],1.3],np.zeros((1,3),int),o[2],o[3]) for o in S.out if o[3] not in(2,8,7)];S.out=rest+([o for o in S.out if o[3] in(7,)] if t==1 else []);ow=S.ow;S.ow=[None]*len(S.out);d_in=In-V;kd=cKDTree(V[:13380])
        s.tear(wd,c0,out,(1,3,4,9,10) if t>1 else(1,),fall)
        f=BODYF[(BODYF<13380).all(1)];keep=np.ones(len(f),bool)
        am=s.AW[id(V)][:13380];c_=(y[:13380]>5.4) if t==1 else ((y[:13380]>5.2)|((np.abs(x[:13380]-c0(y[:13380]))<wd(y[:13380])+.12)&(y[:13380]>1.5)&~am)) if t<4 else (y[:13380]>-.2)
        keep=c_[f].all(1)
        lid=~INSIDE[f].all(1);er=(np.hypot(np.abs(x)-.38,y-7.24)<.13)&(z>.6);keep&=~er[f].any(1)
        st_=(np.ptp(In[f][...,1],axis=1)>.30)&(hw[f].min(1)>.5);S.out.append((In,f[keep&lid&~st_],BASE,15));Bk=In-[0,0,.62];Bk[:,0]*=1.0;S.out.append((Bk,f[keep&(st_|~lid)],np.zeros_like(BASE)+[9,0,0],16))
        for V_,F,U,i in eye:
            j=kd.query(V_)[1];c=[(V_[q].mean(0)) for q in(V_[:,0]>np.median(V_[:,0]),V_[:,0]<=np.median(V_[:,0]))];nv=V_.copy()
            for q,cc in zip((V_[:,0]>np.median(V_[:,0]),V_[:,0]<=np.median(V_[:,0])),c):jj=kd.query(cc,40)[1];nv[q]=cc+(V_[q]-cc)*(1+.10*t)+d_in[jj].mean(0)+[0,0,.05*(t>1)]
            S.out.append((nv,F,U,2))
        if t==2:
            for V_,F,U,i in tee:
                a=U[:,1]<6.62;nv=V_.copy();nv+=d_in[kd.query(V_[~a].mean(0),60)[1]].mean(0);nv[a,1]-=dj*.8;S.out.append((nv,F[a[F].all(1)|(~a[F]).all(1)],U,8))
        else: # it knew there were teeth. it didn't know how many
            r=np.random.RandomState(s.seed+5);fx=np.where((z>.9)&(hw>.5))[0];q=np.column_stack([x,y]);
            for row,(n,ln) in enumerate(((15,.40),(13,.52),(11,.45))):
                for up_ in(1,0):
                    for x_ in np.linspace(-.47,.47,n)+r.randn(n)*.012:
                        j_=fx[np.argmin((x[fx]-x_)**2+(y[fx]-(6.775 if up_ else 6.69))**2*2)];P0=In[j_]+[0,.03 if up_ else -.03,-.05-.24*row];c=1-(x_/.55)**2;l=ln*r.uniform(.45,1.25)*(.35+.65*c)*(.75,1.)[t-3];d=np.array([-x_*.35+r.randn()*.10,-1. if up_ else 1.,.12-.10*row]);s.tube([P0,P0+d*l*.4+[0,0,.03],P0+d*l*.8,P0+d*l],[.058,.05,.026,.006],17)
    def tube(s,P,r,i): # a bone, or a string of something
        P=np.asarray(P,float);n,m=len(P),9;a=np.linspace(0,2*np.pi,m,endpoint=False);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);u=np.cross(T,[.31,.2,1.]);u/=np.linalg.norm(u,axis=1,keepdims=True);v=np.cross(T,u);r=np.broadcast_to(r,(n,));V=(P[:,None]+r[:,None,None]*(np.cos(a)[None,:,None]*u[:,None]+np.sin(a)[None,:,None]*v[:,None])).reshape(-1,3);F=[]
        for y in range(n-1):
            for x in range(m):q=y*m+x;w=y*m+(x+1)%m;F+=[(q,w,q+m),(w,w+m,q+m)]
        s.S.out.append((V,np.array(F),V.copy(),i))
    def gut(s):
        S=s.S;t=s.t;x,y,z=BASE.T;V0=S.V.copy();bt,top=((2.0,3.1),(1.1,4.1),(.5,5.1),(.1,5.9))[t-1];m=(.08,.36,.66,.84)[t-1];r=s.seed
        sl=(-1)**r;c0=lambda y:sl*(y-3.)*.20+.10*np.sin(y*1.9+r)+.13*rag(y,r+9,1.3);wd=lambda y:m*np.clip(sm(y,bt,bt+1.7)*(1-sm(y,top-2.1,top)),0,1)**.75*(1+.30*rag(y,r+2,2.6));out=lambda y:(.05,.20,.38,.52)[t-1]*sm(y,bt-.3,bt+1.4)*(1-sm(y,top-1.7,top+.2))
        W=[o for o in S.out if o[3] in(3,4,9,10)];In=s.raw(-.02);S.out=[o for o in S.out];S.ow=[None]*len(S.out)
        s.tear(wd,c0,out,(3,4,9,10));b0=s.rip
        f=BODYF[(BODYF<13380).all(1)];tor=(np.abs(x)<1.7)&(y>-.6)&(y<6.0);tor&=~s.AW.get(id(V0),np.zeros(len(x),bool)) if 0 else (np.abs(x-c0(y))<wd(y)+.30);f=f[tor[f].all(1)]
        # the body under the clothes tears a little narrower, so there's a wet rim, and past that there's nothing
        d=x-c0(y);g=wd(y);fr=z>0;e=np.sign(d)*out(y)*np.exp(-np.maximum(np.abs(d)-g,0)/.6)*(z>-.3);M=In.copy();M[:,0]+=e*.75;M[:,2]+=np.abs(e)*.42;cut=(np.abs(d)<g*(.62+.24*rag(y,r+31,6.)))&fr;S.out.append((M,f[~cut[f].any(1)],BASE,15))
        # the dark: a sheet deep behind the rip, black all the way
        N=np.linspace(bt-.2,top+.2,26);kd=cKDTree(BASE[:13380][:,:2]-0);mid=[]
        for yy in N:
            q=np.where((np.abs(y-yy)<.16)&(np.abs(x)<.7)&(z>0)&(np.arange(len(x))<13380))[0];mid.append(V0[q].mean(0) if len(q) else [np.nan]*3)
        mid=np.array(mid);ok=~np.isnan(mid[:,0]);mid=np.stack([np.interp(N,N[ok],mid[ok,j]) for j in range(3)],1);wv=np.maximum(wd(N)*.98+out(N)*.55,.02);K=np.linspace(-1,1,13);V=np.array([[mid[a,0]+c0(N[a])+k_*wv[a],mid[a,1],mid[a,2]-.42-.25*(1-k_*k_)] for a in range(26) for k_ in K]);F=[]
        for a in range(25):
            for j in range(12):q=a*13+j;F+=[(q,q+1,q+13),(q+1,q+14,q+13)]
        S.out.append((V,np.array(F),np.array([[k_,yy,0] for yy in N for k_ in K]),16));at=lambda yy,xx,zz=0:np.array([np.interp(yy,N,mid[:,0])+c0(np.array([yy]))[0]+xx,np.interp(yy,N,mid[:,1]),np.interp(yy,N,mid[:,2])+zz])
        if t>1: # ribs, snapped and pushed outwards
            R=np.random.RandomState(r)
            for j,yy in enumerate(np.linspace(max(2.7,bt+1.1),min(top-.35,5.2),(0,2,4,5)[t-1])):
                for sg in(-1,1):
                    w=(wd(np.array([yy]))+out(np.array([yy])))[0];l=R.uniform(.5,1.)*(.55,.8,1.1)[t-2];a=at(yy,sg*(w+.12),-.25);b=at(yy-.12+R.randn()*.1,sg*(w-.1),.25);c=at(yy-.3+R.randn()*.25,sg*(w+l*.25),.45+l*.6);e_=at(yy-.45+R.randn()*.3,sg*(w+l*.95-.2),.35+l*.6);s.tube(spline([a,b,c,e_],16),np.linspace(.105,.035,len(spline([a,b,c,e_],16))),17)
            for j in range((0,5,9,12)[t-1]): # strings between the two sides
                yy=R.uniform(bt+.4,top-.5);w=(wd(np.array([yy]))+out(np.array([yy])))[0];a=at(yy,-w,.12);b=at(yy+R.randn()*.5,w,.12);
                if R.rand()<.45:b=a+[R.randn()*.1,-R.uniform(.5,1.6),.25]
                p=spline([a,(a+b)/2-[0,R.uniform(.1,.6),-.12],b],14);s.tube(p,.022+.03*np.abs(np.linspace(-1,1,len(p))),15)
        # and they aren't alone in there
        Ar=[] if t<2 else [(.1,2.4,-1.9,1.1,.95)] if t==2 else [(-.2,1.9,-2.5,1.7,1.05),(.25,2.9,-.55,1.7,1.),(-.1,3.5,2.6,1.4,.95)] if t==3 else [(-.3,1.5,-2.5,2.3,1.15),(.3,1.9,-.85,2.2,1.1),(-.35,2.9,-3.35,2.4,1.12),(.35,3.3,.12,2.4,1.15),(-.15,4.0,2.2,2.3,1.05),(.1,2.3,-1.6,2.5,1.1),(.2,4.1,.95,2.1,1.)]
        la=[(sd,np.where(WT[:13380][:,under('lowerarm01.'+sd)].sum(1)>.5)[0]) for sd in'LR'];JJ=s.S.JW
        for j,(ox,oy,an,ln,sc) in enumerate(Ar):
            sd,ix=la[j%2];q=np.zeros(13380,bool);q[ix]=1;f=BODYF[(BODYF<13380).all(1)];f=f[q[f].all(1)];w0=JJ[f'lowerarm01.{sd}____head'];w2=JJ[f'finger3-1.{sd}____head'];A=w2-w0;L=np.linalg.norm(A);tip=at(oy,ox,.0);D=np.array([np.cos(an),np.sin(an),.75]);D/=np.linalg.norm(D);R_=between(A,D);tw=rot(D,(j*1.7)%3-1.2);sc=sc*.86
            P_=(V0-w0)@R_.T@tw.T*sc;ro=tip+[0,0,-.55]-D*max(0,L*sc-ln*1.6);P_=P_+ro;P_[:,1]-=.10*np.clip(((P_-tip)@D),0,3)**1.5;S.out.append((P_,f,BASE,18))
    def bones(s): # nothing's torn. it's only that the bones aren't where the skin expects them
        S=s.S;t=s.t
        if t<2:return
        R=np.random.RandomState(s.seed)
        for V_ix in(('lowerarm01.L',.8),('lowerarm01.R',.7),('lowerleg01.L',.6),('spine02',.5)): # bone ends pushing out through it
            J=S.JW[V_ix[0]+'____head'];w=S.V[:13380];
            if V_ix[0].startswith('spine') or t<3:continue
            d=J-S.JW[V_ix[0].replace('lowerarm01','upperarm01').replace('lowerleg01','upperleg01')+'____head'];d/=np.linalg.norm(d);p=spline([J-d*.4,J+d*.25,J+d*V_ix[1]+[0,.05,.25]],10);s.tube(p,np.linspace(.17,.05,len(p)),17);q=spline([J-d*.1,J+d*.05,J+d*.22],8);s.tube(q,np.linspace(.36,.18,len(q)),15)
    # ---- the paint for all that
    def view(s,*a,**k):
        M=One.view(s,*a,**k);return M
    def stain(s,T,i,x,y,L):
        One.stain(s,T,i,x,y,L);h,w,u=s.h,s.w,s.u;r=s.M['rest'];X_,Y,Z=r[...,0],r[...,1],r[...,2];k=s.M['k'];n1=noise(h,w,.55*k+3,41);n2=noise(h,w,.16*k+2,42);n3=noise(h,w,.05*k+2,43)
        m=i==15
        if m.any(): # meat: long fibres, white where they're tied down, black where they part
            an=np.arctan2(X_,Z+.3);hd=Y>5.6;f=np.where(hd,np.sin((np.hypot(np.abs(X_)-.36,(Y-7.2))*13+n1*3)*2.),np.sin(an*22+Y*1.6*np.sign(X_)+n1*5));g=np.sin(np.where(hd,np.abs(X_)*9+Y*7,an*5+Y*.9*np.sign(X_))+n1*4)
            T[m]=(T*(1+.16*f[...,None]+n3[...,None]*.35))[m];q=np.clip(sm(-g,.62,.95),0,1)*.75*m;T[:]=T*(1-q[...,None])+hx('16040a')*q[...,None];q=np.clip(sm(g+n2*.9,.72,1.05),0,1)*.34*m*np.clip(L*1.5,0,1);T[:]=T*(1-q[...,None])+hx('e6c4a0')*q[...,None]
            q=np.clip(sm(np.clip(s.M['n']@s.M['key'],0,1)+n3*.5,.90,1.02),0,1)*m*.5;T[:]=T*(1-q[...,None])+hx('fff0e4')*q[...,None]
            ey=G(np.hypot(np.abs(X_)-.38,Y-7.24),.26)*(Z>.5)*m*.85;T[:]=T*(1-ey[...,None])+hx('120306')*ey[...,None]
            tr=m*(Y<5.3)*(Y>1.2)*(np.abs(X_)<1.6);rb=np.clip(sm(np.sin((Y+np.abs(X_)*.45)*8.2+n1*.6),.35,.8),0,1)*tr*sm(np.abs(X_),.12,.3)*.36;T[:]=T*(1-rb[...,None])+(hx('c9a888')*(.25+.85*np.clip(L,0,1))[...,None])*rb[...,None]
            no=np.clip(1.3-np.hypot((np.abs(X_)-.10)/.085,(Y-6.98)/.17)**2,0,1)*(Z>1.)*m*.95;T[:]=T*(1-no[...,None])+hx('0a0204')*no[...,None]
        q=(i==16)&(np.abs(X_)<=1.001)&(s.kind=='gut')
        if q.any():a=(np.clip(sm(np.abs(X_)+n1*.35,.62,1.05),0,1)*q)[...,None];T[:]=T*(1-a)+hx('3c0a0d')*a
        # blood, soaked out from the edge of the rip and run down
        z=((i==15)|(i==16)).astype('u1')
        if s.kind=='break':z=((i==15)|(i==17)).astype('u1')
        if z.any():
            d=cv2.distanceTransform(1-z,cv2.DIST_L2,5)/k;dn=cv2.GaussianBlur(z.astype('f4'),(0,0),.05*k+.1);run=np.zeros((h,w),'f4');cols=z.astype('f4')
            Lr=int(2.2*k);ker=np.zeros((2*Lr+1,1),'f4');ker[Lr:]=np.linspace(1,0,Lr+1)[:,None];ker/=ker.sum();run=cv2.filter2D(cols,-1,ker[::-1] if False else np.flipud(ker));st=np.clip(noise(1,w,.12*k+2,47)[0]*2.4+.15,0,1)[None]
            a=np.clip(G(d+n2*.16,.20)*1.05+np.clip(run*2.6,0,1)*st*.95,0,.94)*np.isin(i,(1,3,4,5,9,10,14,18));a=np.where(i==1,a*.9,a)[...,None];T[:]=T*(1-a)+(hx('4a0a0e')*(.35+.95*np.clip(L,0,1))[...,None])*a
        q=(i==17)*np.clip(sm(n2+n1*.4,.02,.3),0,1)*(.45 if s.kind=='peel' else .6);T[:]=T*(1-q[...,None])+hx('7a2018')*q[...,None]
        q=(i==18)*np.clip(sm(n1+n2*.5,.02,.22),0,1)*.55;T[:]=T*(1-q[...,None])+hx('3a1216')*q[...,None]
KIND={k:v for v,l in dict(
 break_='rita percy june dennis ada pauline eli vera marlow leon felix ida viktor mavis edith clara',
 gut='wren tomas hannah boris nora theo olga hank jasper roland axel bea walt dot renata samuel lena cole fenn coat',
 peel='mirek ansel otis greta ruth bruno silas gus petra karl mina tilda igor sonia jonas hugo ellis').items() for k in l.split()}
def kind_of(w):return KIND[w].strip('_')
def shot(who,kind,t,H=700,asp=.76,sd=None,wide=1.22):
    s=Rev(who,kind,t,sd or (abs(hash_(who))%50+1));m=meta(who)[1];W=int(round(H*asp));lo=min(o[0][:,1].min() for o in s.S.out if o[3] in((6,1) if kind=='break' else(6,)));sp=m['span']*wide;cy=lo+sp*(.5-.03)
    s.view((0,cy,0),sp,W,H);im=s.paint(face=kind!='peel' or t<3);m.update(cy=cy,sp=sp,lo=lo,asp=asp);return s,m,im
def hash_(n):return sum(ord(c)*(j+3) for j,c in enumerate(n))
def bake(j): # what the game gets: four frames and how big they are
    import json;from PIL import Image;from bake_people import bleed
    O,who=j
    try:
        k=kind_of(who);J=dict(kind=k,f=[])
        for t in(1,2,3,4):
            s,m,im=shot(who,k,t,860);h=690;w=int(round(h*m['asp']));b=cv2.resize(bleed(im),(w,h),interpolation=cv2.INTER_AREA);Image.fromarray(b).save(f'{O}/{who}/r{t}.webp',quality=50,method=6,alpha_quality=60,exact=True);J['f'].append([round(float(m['sp']),3),round(float(m['cy']-m['lo']),3)])
        J['asp']=m['asp'];json.dump(J,open(f'{O}/{who}/rev.json','w'));return who,k,round(sum(os.path.getsize(f'{O}/{who}/r{t}.webp') for t in(1,2,3,4))/1e3)
    except Exception:
        import traceback;return who,'FAILED',traceback.format_exc()
if __name__=='__main__':
    import time
    if sys.argv[1]=='bake':
        from multiprocessing import Pool
        O=sys.argv[2];N=sys.argv[3:] or [w for w in KIND if os.path.exists(f'{O}/{w}') and not os.path.exists(f'{O}/{w}/rev.json')]
        with Pool(int(os.environ.get('JOBS',4))) as p:
            for r in p.imap_unordered(bake,[(O,w) for w in N],1):print(*r,flush=True)
    else:
        o,who,kind=sys.argv[1:4];T=[int(sys.argv[4])] if len(sys.argv)>4 else[1,2,3,4];t0=time.time();R=[]
        for t in T:s,m,im=shot(who,kind,t);R.append(over(im,ground(*im.shape[:2]))[...,::-1])
        cv2.imwrite(o,np.hstack(R));print(who,kind,round(time.time()-t0,1))
