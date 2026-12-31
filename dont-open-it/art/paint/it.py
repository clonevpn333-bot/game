# The thing that comes for the burnt ones. Same underdrawing and same brush as everybody else: it's a body, stretched, with other bodies stuck in it.
#   it.py out.png frame|all [height]     frames: 1 stood, 2 3 walking, 4 it's seen you, 5 at the glass, 6 arms out of the hole
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from reveal import *
import everyone as EV_
TAR=[(0,'020203'),(.20,'0a090b'),(.42,'1c1819'),(.62,'3d3431'),(.82,'78695c'),(1.08,'c9b79c')]
ASH=[(0,'0a0908'),(.2,'221c1a'),(.42,'4c413a'),(.64,'84766a'),(.85,'b9ab97'),(1.05,'e4d9c2')]
X['it']=dict(X['karl'],rest={},wash=None,mask=None);CS.S['it']=dict(CS.S['karl'],mended=0)
CS.S['it']['bones']=[('neck01',2.1),('neck02',2.2),('neck03',2.0),('upperarm01.*',1.75),('upperarm02.*',1.75),('lowerarm01.*',2.1),('lowerarm02.*',2.1),('upperleg01.*',1.25),('upperleg02.*',1.25),('lowerleg01.*',1.35),('lowerleg02.*',1.35),('spine02',1.25),('spine03',1.2)]+[(f'finger{f}-{j}.*',1.55) for f in(2,3,4,5) for j in(1,2,3)]
CS.S['it']['girth']=[('upperarm01.*',.62),('upperarm02.*',.56),('lowerarm01.*',.62),('lowerarm02.*',.66),('spine01',1.02),('spine02',1.18),('spine03',1.16),('spine04',.98),('spine05',.86),('upperleg01.*',.62),('upperleg02.*',.58),('lowerleg01.*',.62),('lowerleg02.*',.62),('neck01',.55),('neck02',.52),('neck03',.55)]
X['burnt']=dict(X['karl'],rest={},wash=None,mask=None);CS.S['burnt']=dict(CS.S['karl'],mended=0,girth=[(b,f*.82) for b,f in CS.S['karl'].get('girth',[])]+[('upperarm01.*',.74),('lowerarm01.*',.74),('upperleg01.*',.76),('lowerleg01.*',.72),('spine02',.85)])
FB=BODYF[(BODYF<13380).all(1)]
class It(Rev):
    def __init__(s,t,seed=3):
        s.kind,s.t,s.seed='it',t,seed;POSES['_r']=s.pose;ex={'mouth-open':0.,'eye-*-closure':1.}
        ex=ex if t<8 else {'mouth-open':1.,'mouth-parling':.8};One.__init__(s,'it' if t<8 else 'burnt',ex,pose='_r');s.PAL={**s.PAL,15:TAR,16:VO,17:BO,18:ASH,19:[(0,'050404'),(.22,'151010'),(.45,'332b27'),(.66,'5f5248'),(.86,'93836f'),(1.06,'c8b89a')],14:FL};s.after();s.e=(s.S.JW['eye.L____head']+s.S.JW['eye.R____head'])/2
    def pose(s,P,turn,arm,all_):
        t=s.t;at=P.at;L='LR'
        if t>7: # what the sun leaves. the arms come up by themselves
            for sd,sg in(('L',1),('R',-1)):
                turn('upperleg01.'+sd,(1,0,0),(-.95,-.35)[t-8]-.25*sg);turn('lowerleg01.'+sd,(1,0,0),(1.5,.7)[t-8]+.3*sg);arm(sd,at('upperarm01.'+sd)+([sg*1.2,-.2+sg*.5,3.0] if t==8 else [sg*.7,(4.6,2.6)[sg>0],(.6,1.9)[sg>0]]),(sg*1.,-1.,.2),.9)
            turn('spine03',(1,0,0),.34);turn('spine02',(1,0,0),.22);all_(rot((0,0,1),1.5708),at('root'));all_(rot((1,0,0),(-.35,.75)[t-8]),at('root'));return
        if t in(1,4,5,6):
            all_(rot((1,0,0),.10),at('root'));turn('spine05',(1,0,0),.16);turn('spine03',(1,0,0),.26);turn('spine02',(1,0,0),.22);turn('spine01',(0,0,1),.12)
            turn('upperleg01.L',(0,0,1),.13);turn('upperleg01.R',(0,0,1),-.10);turn('upperleg01.L',(1,0,0),-.30);turn('lowerleg01.L',(1,0,0),.44);turn('upperleg01.R',(1,0,0),-.10);turn('lowerleg01.R',(1,0,0),.30)
            if t==1:arm('L',at('upperarm01.L')+[3.4,-13.5,3.0],(1.,.2,-.5),-.2);arm('R',at('upperarm01.R')+[-2.3,-15.,2.4],(-1.,.1,-.6),-.1)
            else:arm('L',at('upperarm01.L')+[7.6,-7.6,4.2],(.4,1.,-.5),.5);arm('R',at('upperarm01.R')+[-7.,-10.5,4.6],(-.6,1.,-.4),.4)
        else:
            sg=1 if t==2 else -1
            all_(rot((1,0,0),.30),at('root'));turn('spine04',(1,0,0),.22);turn('spine02',(1,0,0),.34);a,b=('L','R') if sg>0 else('R','L')
            turn('upperleg01.'+a,(1,0,0),-.66);turn('lowerleg01.'+a,(1,0,0),.42);turn('upperleg01.'+b,(1,0,0),.02);turn('lowerleg01.'+b,(1,0,0),.46);turn('foot.'+b,(1,0,0),.30)
            for sd,q in((a,-1),(b,1)):o=1 if sd=='L' else -1;arm(sd,at('upperarm01.'+sd)+[o*1.6,-14.2+(q>0)*1.8,(-2.6,7.4)[q>0]],(o*1.,.3,-.9),-.2)
    def after(s):
        S=s.S;t=s.t;R=np.random.RandomState(s.seed);V0=S.V.copy();J0=S.JW;S.ow+=[None]*(len(S.out)-len(S.ow))
        if t>7:
            q=(WT/np.maximum(WT.sum(1,keepdims=True),1e-6))[:,under('neck01')].sum(1)[:,None];p=S.JW['neck01____head'];R_=rot((1,0,0),(-.1,.55)[t-8])@rot((0,0,1),(1.25,1.45)[t-8]);V0=V0*(1-q)+((V0-p)@R_.T+p)*q;S.V=V0
            S.out=[(V0,FB,BASE,19)];S.ow=[None];s.st=[V0];return
        nk=np.zeros(len(BN));nk[BI['head']]=1;w=WT/np.maximum(WT.sum(1,keepdims=True),1e-6)
        rx,ry,rz={1:(.75,.1,.35),2:(.35,-.2,.30),3:(.45,.2,-.25),4:(-.40,-.25,.95),5:(-.42,-.35,.38)}.get(t,(0,0,0))
        ch=['neck01','neck02','neck03','head'];A=[np.eye(4)]
        for n,f in zip(ch,(.22,.24,.24,.30)):
            R_=rot((0,0,1),rz*f)@rot((0,1,0),ry*f)@rot((1,0,0),rx*f);p=J0[n+'____head'];c=(A[-1]@np.append(p,1))[:3];m=np.eye(4);m[:3,:3]=R_;m[:3,3]=c-R_@c;A.append(m@A[-1])
        und=[set(under(n)) for n in ch];H=np.append(V0,np.ones((len(V0),1)),1);V=np.zeros_like(V0);prev=np.ones(len(V0))
        for n in range(5):cur=w[:,list(und[n])].sum(1) if n<4 else np.zeros(len(V0));V+=np.clip(prev-cur,0,1)[:,None]*(H@A[n].T)[:,:3];prev=cur
        # it hasn't got a face. the skin's healed over where one would go
        x,y,z=BASE[:13380].T;hd=(w[:13380][:,under('head')].sum(1)>.5);b=V.copy();e=np.concatenate([FB[:,[0,1]],FB[:,[1,2]],FB[:,[2,0]]])
        from scipy.sparse import coo_matrix,diags
        M=coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(V),)*2).tocsr();M.data[:]=1;D=diags(1/np.maximum(np.asarray(M.sum(1)).ravel(),1));q=b.copy()
        for i in range(260):q=D@M@q
        k=np.zeros(len(V));k[:13380]=hd*sm(z,.1,.9)*sm(y,5.9,6.5)*.92;V=V*(1-k[:,None])+(q+vnorm(V,BODYF)*.10)*k[:,None]
        # ribs you could play, a stomach that isn't there
        N=vnorm(V,BODYF);tr=np.zeros(len(V));tr[:13380]=(np.abs(x)<1.75)*sm(y,1.5,2.6)*(1-sm(y,5.0,5.8));ys=BASE[:,1]+np.abs(BASE[:,0])*.42;V+=N*(tr*(np.maximum(0,np.sin(ys*7.6))**1.5*.17-.10))[:,None];be=np.exp(-((BASE[:,1]-1.0)/1.1)**2)*(np.abs(BASE[:,0])<1.5)*np.clip(BASE[:,2],0,1);V[:,2]-=be*.75
        n1=np.sin(BASE[:,0]*9+BASE[:,1]*3.1)*np.sin(BASE[:,1]*7.7+BASE[:,2]*5);V+=N*(n1*.035)[:,None]
        S.V=V;S.JW={n:V[i].mean(0) for n,i in BM['joints'].items()};J=S.JW;S.out=[(V,FB,BASE,15)];s.B0=V0
        # the ones it's already picked up
        P=One('karl',{'mouth-open':1.,'mouth-parling':.6,'eye-*-opened-up':1.,'eye-*-closure':0});Q=P.S.V.copy();QJ=P.S.JW;s.src=(Q,QJ);hw=WT[:13380][:,under('neck02')].sum(1);hf=FB[((hw>.5)&(BASE[:13380,2]>-.5))[FB].all(1)];hc=(QJ['eye.L____head']+QJ['eye.R____head'])/2-[0,.35,.75]
        def head(p,d,sc,roll,i=18):
            d=np.array(d,float);d/=np.linalg.norm(d);rr=between(np.array([0,0,1.]),d);W_=((Q-hc)*sc)@rot((0,0,1),roll).T@rr.T+p;s.S.out.append((W_,hf,BASE,i))
            c=(QJ['jaw____tail']-hc)*0;m=np.array([[a_*.20*sc,(-.46+b_*.26)*sc,(.70)*sc] for a_,b_ in[(np.cos(g),np.sin(g)) for g in np.linspace(0,6.28,13)[:-1]]]);m=m@rot((0,0,1),roll).T@rr.T+p
        la={sd:np.where(WT[:13380][:,under('upperarm02.'+sd)].sum(1)>.5)[0] for sd in'LR'}
        def limb(p,d,sc,tw,sd='L',i=18,droop=.0):
            q=np.zeros(13380,bool);q[la[sd]]=1;f=FB[q[FB].all(1)];a=QJ['upperarm02.'+sd+'____head'];b_=QJ[f'finger3-1.{sd}____head'];ax=b_-a;d=np.array(d,float);d/=np.linalg.norm(d);W_=(Q-a)@between(ax/np.linalg.norm(ax),d).T@rot(d,tw).T*sc;l=np.clip(W_@d,0,9);W_=W_+p;W_[:,1]-=droop*l**1.6*.1;s.S.out.append((W_,f,BASE,i))
        def on(bx,by,bz=1): # a place on its skin, and which way that faces
            j=np.argmin((BASE[:13380,0]-bx)**2+(BASE[:13380,1]-by)**2+((BASE[:13380,2]>0)!=(bz>0))*9+(w[:13380][:,under('upperarm01.L')].sum(1)+w[:13380][:,under('upperarm01.R')].sum(1)>.4)*9);return V[j],vnorm(V,BODYF)[j]
        fw=np.array([np.sin(-{2:.95,3:.95}.get(t,0.)),0,np.cos({2:.95,3:.95}.get(t,0.))])
        for bx,by,bz,sc,ro,up in[(-.30,5.0,1,.80,.45,.1),(.80,4.3,1,.66,-.8,.0),(-.85,3.6,1,.70,1.0,.0),(.25,3.0,1,.78,-.35,-.1),(-.45,1.9,1,.62,2.7,.0),(.75,1.6,1,.60,.7,.0)]:
            p,n=on(bx,by,bz);d=n*.35+fw*1.1+[0,up+.18,0];head(p-d/np.linalg.norm(d)*.12*sc,d,sc,ro,19)
        for bx,by,d,sc,tw,sd in[(-1.1,4.6,(-1,.5,.7),1.,.4,'R'),(1.2,4.2,(1,.15,.8),.95,1.,'L'),(-.9,3.2,(-.8,-.6,.9),.9,-.4,'R'),(1.0,2.6,(.9,-.8,.7),.95,.2,'L'),(.55,4.5,(.75,-.45,.9),.9,1.5,'L'),(-1.0,2.4,(-1,-.75,.5),.85,0.,'R'),(-.9,5.6,(-.7,1.,.1),1.05,.8,'R'),(.9,5.7,(.55,1.2,.0),1.1,-.6,'L'),(.3,5.9,(.1,1.4,-.4),1.,.3,'L')]:
            p,n=on(bx,by);k=1.35 if t==4 else 1.;limb(p-n*.35,np.array(d)+[0,(.45 if t==4 else 0),0],sc*k,tw,sd,droop=.0 if t==4 else .7)
        r=R
        for j in range(16): # what holds them on
            a,_=on(r.uniform(-1,1),r.uniform(1.,5.6));b_,_=on(r.uniform(-1,1),r.uniform(1.,5.6));c=(a+b_)/2+[0,-r.uniform(.2,.9),.35];s.tube(spline([a,c,b_],14),.030+.03*np.abs(np.linspace(-1,1,len(spline([a,c,b_],14)))),14)
        if t in(1,2,3): # one it's just found, by the ankle
            sd='L' if t!=3 else'R';h=(J[f'finger3-1.{sd}____head']+J[f'finger3-2.{sd}____head'])/2;sc=.38;Y=(Q-QJ['foot.L____head'])*sc@rot((0,0,1),np.pi+.14).T@rot((0,1,0),.6).T;Y+=h;s.S.out.append((Y,FB,BASE,18))
        if t in(4,5): # and there is a mouth. it only goes the wrong way
            fc=np.where(hd&(BASE[:13380,2]>.75)&(np.abs(BASE[:13380,0])<.45))[0];hx_=lambda bx,by:V[fc[np.argsort((BASE[fc,0]-bx)**2+(BASE[fc,1]-by)**2)[:6]]].mean(0);nn=vnorm(V,BODYF)[fc].mean(0);nn/=np.linalg.norm(nn);T=np.linspace(7.75,6.15,18);W_=.36*np.sin(np.linspace(0,np.pi,18))**.7*(1. if t==4 else 1.35);mid=np.array([hx_(0,yy) for yy in T]);mid=np.stack([np.convolve(np.pad(mid[:,q_],3,'edge'),np.ones(7)/7,'valid') for q_ in range(3)],1);sd_=np.cross(nn,mid[-1]-mid[0]);sd_/=np.linalg.norm(sd_);G_=[]
            for a,wv in zip(mid,W_):
                for k_ in np.linspace(-1,1,9):G_.append(a+sd_*k_*wv+nn*(.10-.08*(1-k_*k_)))
            F=[]
            for a in range(17):
                for j in range(8):q_=a*9+j;F+=[(q_,q_+1,q_+9),(q_+1,q_+10,q_+9)]
            s.S.out.append((np.array(G_),np.array(F),np.array([[9.,0,0]]*len(G_)),16))
            for side in(-1,1):
                s.tube([m_+sd_*side*(wv+.03)+nn*.05 for m_,wv in zip(mid,W_)],.05+.05*np.sin(np.linspace(0,np.pi,18)),15)
                for a in range(1,17):
                    for rw in(0,1):p0=mid[a]+sd_*side*W_[a]*(1.02-.18*rw)+nn*(.12-.03*rw)+(mid[1]-mid[0])*r.uniform(-.4,.4);l=W_[a]*r.uniform(.55,1.15);s.tube([p0,p0-sd_*side*l*.5+nn*.05,p0-sd_*side*l],[.036,.026,.005],17)
        if t>5: # only the arms. the rest of it's still underground
            S.out=[(V,np.zeros((1,3),int),BASE,15)];rr=np.random.RandomState(t)
            for a_,b_,sc,tw,sd,z_ in((-2.6,(-.25,1,.1),1.55,.3,'L',0),(-1.1,(-.55,.8,.5),1.35,1.4,'R',.6),(.4,(.12,1,-.1),1.85,-.5,'R',-.4),(1.7,(.5,.8,.4),1.4,.9,'L',.7),(2.9,(.3,1,.0),1.6,-1.1,'R',-.1),(-3.8,(-.8,.5,.6),1.25,.2,'R',.8),(3.9,(.9,.45,.6),1.2,.6,'L',.8)):limb(np.array([a_,-1.4,z_]),np.array(b_)+rr.randn(3)*[.22,.05,.15],sc*rr.uniform(.9,1.1),tw+rr.randn()*.5,sd,i=18 if rr.rand()<.6 else 15,droop=rr.uniform(0,.9))
        S.ow=[None]*len(S.out);s.st=[o[0] for o in S.out];s.st[0]=V
    def hair(s,img):s.hm=np.zeros((s.h,s.w,4),'f4')
    def hands(s,img):pass
    def dress(s,img):pass
    def region(s,i,x,y,r):pass
    def folds(s):s.fo=np.zeros((s.h,s.w),'f4');return s.fo
    def stain(s,T,i,x,y,L):
        h,w=s.h,s.w;r=s.M['rest'];X_,Y,Z=r[...,0],r[...,1],r[...,2];k=s.M['k'];n1=noise(h,w,.55*k+3,41);n2=noise(h,w,.18*k+2,42);n3=noise(h,w,.05*k+2,43);Lc=np.clip(L,0,1)[...,None]
        m=i==15;mix=lambda a,c:T.__setitem__(slice(None),T*(1-a[...,None])+c*a[...,None])
        if s.t>7:mix(np.clip(sm(n1+n2*.8,-.45,.2),0,1)*(i==19)*.80,hx('0a0707'));mix(np.clip(1-np.abs(n1*.8+n2*.7+n3*.3)/.06,0,1)*(i==19)*.9,hx('a8360e')*(.5+.7*Lc))
        # burnt skin: it's cracked like mud, and wet underneath
        c=np.abs(n1*.9+n2*.7);cr=np.clip(1-c/.085,0,1)*m;mix(cr*.85,hx('5a0f0c')*(.35+1.5*Lc));c2=np.abs(n2+n3*.5);mix(np.clip(1-c2/.05,0,1)*m*.55,hx('050303'))
        mix(np.clip(sm(n1+n3*.7,.34,.6),0,1)*m*.42,hx('b9aa92')*(.25+.9*Lc))
        sp=np.clip(s.M['n']@s.M['key'],0,1);mix(np.clip(sm(sp+n3*.25,.86,.99),0,1)*m*.6,hx('f2e6d0'))
        q=(i==18)|(i==19);mix(np.clip(sm(n1+n2*.6,.02,.25),0,1)*q*.62,hx('100b0a'));mix(np.clip(1-np.abs(n2*.9+n1*.4)/.07,0,1)*q*.6,hx('4a100c')*(.4+1.1*Lc))
        ey=np.exp(-(np.hypot(np.abs(X_)-.38,(Y-7.24)*1.25)/.21)**2)*(Z>.45)*q;mix(np.clip(ey*1.25,0,.97),hx('030202'))
        mo=np.exp(-(np.hypot(X_/.36,(Y-6.58)/.34))**4)*(Z>.6)*q;mix(np.clip(mo*1.1,0,.97),hx('050202'))
        mix((i==17)*np.clip(sm(n2,.0,.3),0,1)*.5,hx('5a2218'))
def frame_(t,H=1150):
    s=It(t);A=np.concatenate([o[0][np.unique(o[1])] for o in s.S.out[t in(6,7):]]);yaw={2:.95,3:.95}.get(t,0.);pit=.42 if t>7 else 0.
    if t==5:
        c=s.S.V[:13380][WT[:13380][:,under('head')].sum(1)>.6];m=c.mean(0);s.view((m[0],m[1]-.5,0),5.4,H,H,yaw=0,key=(-.70,.35,.55));return s,s.paint(face=False),dict(sp=5.4,asp=1.,lo=0)
    B=A@(rot((1,0,0),pit)@rot((0,1,0),yaw)).T;lo,hi=B.min(0),B.max(0);sp=(hi[1]-lo[1])*1.06;asp=max(.45,(hi[0]-lo[0])*1.10/sp);W=int(round(H*asp));c=np.array([(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,0])@(rot((1,0,0),pit)@rot((0,1,0),yaw))
    if t>7:H=int(H*.42);W=int(round(H*asp))
    s.view(c,sp,W,H,yaw=yaw,pitch=pit,key=(-.62,.55,.42));return s,s.paint(face=False),dict(sp=float(sp),asp=float(asp),h=float(hi[1]-lo[1]),lo=float(c[1]-(min(s.S.V[:13380][:,1]) if t<6 else lo[1]+(2.2 if t<8 else .3))))
def job(a):
    try:return a[0],*frame_(*a)[1:]
    except Exception:import traceback;traceback.print_exc();return a[0],None,None
if __name__=='__main__':
    import time;from multiprocessing import Pool;t0=time.time();o,k=sys.argv[1:3];H=int(sys.argv[3]) if len(sys.argv)>3 else 700
    with Pool(4) as p:R=p.map(job,[(int(c),H) for c in(k if k!='all' else'123456789')],1)
    if os.path.isdir(o):
        import json;from PIL import Image;from bake_people import bleed;J={}
        for a,im,m in R:Image.fromarray(bleed(im)).save(f'{o}/it_{a}.webp',quality=62,method=6,alpha_quality=70,exact=True);J[a]={k_:round(v,3) for k_,v in m.items()}
        json.dump(J,open(f'{o}/it.json','w'));print(J,round(time.time()-t0,1));sys.exit()
    out=[over(im,np.full((*im.shape[:2],3),(46,66,62),'f4'))[...,::-1] for _,im,m in R if im is not None];cv2.imwrite(o,np.hstack(out));print([(a,m) for a,_,m in R],round(time.time()-t0,1))
