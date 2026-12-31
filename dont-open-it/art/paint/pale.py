# The pale man. pale.py outdir. He only ever stands and faces you, so he's a painting of his own: black first, then the light, a shape at a time, then the brush, then the ink.
# Page: 900 across. y runs from the top of his hair (110) to his feet (2150)
import sys,os,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from brush import *
from PIL import Image
from scipy.ndimage import distance_transform_edt as EDT
W,H,Z=900,2180,2
class Page:
    def __init__(s,y1,seed=3):
        s.h,s.w=y1*Z,W*Z;s.V=np.zeros((s.h,s.w),'f4');s.A=np.zeros((s.h,s.w),'f4');s.reg=np.zeros((s.h,s.w),'i4');s.D=np.zeros((s.h,s.w),'f4');s.seed=seed
        s.n1=noise(s.h,s.w,60*Z,seed);s.n2=noise(s.h,s.w,16*Z,seed+1);s.n3=noise(s.h,s.w,5*Z,seed+2)
    def mask(s,p,blur=0,closed=True):
        m=np.zeros((s.h,s.w),'u1');P=np.array(p,'f4');Q=spline(np.concatenate([P[-1:],P,P[:2]]),24*(len(P)+2))[24:-24] if closed else P;cv2.fillPoly(m,[np.round(Q*Z*16).astype('i4')],255,cv2.LINE_AA,4);m=m.astype('f4')/255
        return cv2.GaussianBlur(m,(0,0),blur*Z) if blur else m
    def tube(s,p,w,blur=0): # a stroke that gets thinner
        m=np.zeros((s.h,s.w),'u1');P=spline(p,90);r=np.interp(np.linspace(0,1,len(P)),np.linspace(0,1,len(w)),w)
        for i in range(len(P)-1):cv2.line(m,tuple(int(v*Z*16) for v in P[i]),tuple(int(v*Z*16) for v in P[i+1]),255,max(1,int(r[i]*2*Z)),cv2.LINE_AA,4)
        m=m.astype('f4')/255;return cv2.GaussianBlur(m,(0,0),blur*Z) if blur else m
    def part(s,m,r,v,bulge=60): # a part of him: how light it is before any light gets to it
        q=m>.5;s.V=s.V*(1-m)+v*m;s.A=np.maximum(s.A,m);s.reg[q]=r;d=cv2.distanceTransform(q.astype('u1'),cv2.DIST_L2,5)/Z;b=np.sqrt(np.clip(1-(1-np.clip(d/bulge,0,1))**2,0,1))*bulge;s.D[q]=b[q]
    def lay(s,m,v,a=1.,only=None,rough=.35): # put a value down through a shape, with a rough edge
        m=np.clip(m*(1+s.n2*rough*2*(m>.02)*(m<.98))+s.n3*rough*.5*(m>.05)*(m<.95),0,1)*a
        if only is not None:m=m*np.isin(s.reg,only)
        s.V=s.V*(1-m)+v*m
mir=lambda p:[(900-x,y) for x,y in p]
def ramp3(V): # black-green, sea blue, cold white
    k=np.array([0,.12,.30,.50,.72,.90,1.]);c=np.stack([hx(q) for q in('050a09','0a1a18','154045','2f7a80','6fb9b6','bfe6da','eefaee')]);return np.stack([np.interp(V,k,c[:,i]) for i in range(3)],-1).astype('f4')
def pale(mouth='rest',eyes='open',hat=False,full=True,seed=3):
    y1=H if full else 700;g=Page(y1,seed);M,T,L,P=g.mask,g.tube,g.lay,g.part;SK=(1,2,3,4,5,6)
    if full: # ---- trousers, and he stands with his feet together
        P(M([(262,1190),(640,1190),(668,1340),(640,1700),(612,2080),(640,2140),(560,2150),(486,2140),(486,1700),(452,1420),(420,1700),(410,2140),(330,2150),(262,2138),(292,2080),(262,1700),(236,1340)]),9,.05,60);L(T([(270,1300),(290,1700),(308,2060)],[16,10,6],10),.16,1,(9,));L(T([(640,1300),(612,1700),(590,2060)],[18,12,6],10),.18,1,(9,));L(T([(452,1430),(446,1750),(430,2080)],[8,5,3],4),.0,.9,(9,))
        # ---- the body. too wide, and it goes in at the bottom
        P(M([(430,500),(320,540),(210,560),(130,610),(150,760),(196,900),(236,1060),(262,1200),(450,1240),(640,1200),(664,1060),(704,900),(750,760),(770,610),(690,560),(580,540),(470,500)]),2,.30,120)
        L(M([(250,640),(440,620),(446,800),(330,886),(214,830),(196,700)],22),.47,1,(2,));L(M([(650,640),(464,620),(458,800),(574,886),(690,830),(706,700)],22),.45,1,(2,)) # chest
        L(M([(330,860),(450,840),(576,860),(596,1010),(560,1160),(450,1200),(344,1160),(308,1010)],30),.44,1,(2,)) # belly
        L(M([(180,700),(214,860),(262,980),(276,1150),(236,1100),(190,900),(160,760)],16),.07,.95,(2,));L(M([(724,700),(690,860),(640,980),(626,1150),(668,1100),(712,900),(744,760)],16),.06,.95,(2,)) # the sides fall away
        for i in range(4):y=905+i*46;L(T([(222+i*12,y),(262+i*10,y+26),(318+i*3,y+30)],[3,7,2],5),.40-.03*i,.8,(2,));L(T(mir([(222+i*12,y),(262+i*10,y+26),(318+i*3,y+30)]),[3,7,2],5),.42-.03*i,.8,(2,))
        L(M([(450,800),(500,850),(560,892),(450,880),(338,894),(398,852)],9),.08,.95,(2,)) # the hollow under it
        L(T([(446,812),(392,852),(318,866),(236,836),(188,750)],[2,6,4,7,4],6),.12,.9,(2,));L(T([(456,812),(512,852),(584,866),(666,836),(714,750)],[2,6,4,7,4],6),.11,.9,(2,))
        for x,y,rx,ry,v in((268,792,46,24,.70),(628,770,54,34,.80),(250,700,60,34,.58),(660,690,56,34,.60),(420,910,46,14,.62),(520,930,50,12,.60),(390,1010,26,50,.60),(530,1040,24,44,.58),(450,1120,60,26,.56)):L(M([(x-rx,y),(x,y-ry),(x+rx,y),(x,y+ry)],9),v,.9,(2,))
        for i in range(5):y=628+i*36;L(T([(410,y+8),(450,y),(492,y+9)],[2,5,2],3),.17,.95,(2,));L(T([(414,y-7),(450,y-13),(488,y-7)],[2,5,2],4),.58,.75,(2,)) # you can count them
        L(T([(450,900),(452,1000),(449,1100)],[4,3,3],5),.20,.8,(2,));L(T([(442,1098),(450,1112),(459,1098)],[4,5,4],2),.04,1,(2,))
        L(M([(262,1170),(450,1200),(640,1170),(640,1240),(262,1240)],14),.06,.9,(2,))
        # ---- shoulders: the light sits on them
        L(T([(438,606),(360,580),(260,572),(168,596)],[5,10,9,5],4),.80,.95,(2,));L(T([(464,606),(540,580),(642,572),(734,596)],[5,10,9,5],4),.84,.95,(2,));L(T([(424,630),(350,612),(264,610),(200,640)],[5,14,16,8],7),.08,.9,(2,));L(T([(478,630),(552,612),(638,610),(700,640)],[5,14,16,8],7),.07,.9,(2,))
        # ---- arms. long ones
        def arm(f,lit):
            P(M(f([(196,574),(128,590),(84,660),(70,790),(74,930),(66,1040),(96,1110),(150,1100),(172,1010),(176,880),(196,760),(206,660)])),3,.34,56);L(M(f([(150,592),(108,640),(96,760),(130,800),(168,730),(184,640)]),12),lit,1,(3,));L(T(f([(102,810),(100,920),(92,1040)]),[16,14,10],8),lit-.12,.95,(3,));L(T(f([(190,650),(178,800),(168,960),(160,1080)]),[10,14,12,8],7),.05,.95,(3,));L(T(f([(142,800),(140,900),(128,1010)]),[5,9,4],5),.18,.8,(3,))
            P(M(f([(70,1030),(84,1000),(140,1010),(230,1110),(340,1200),(420,1250),(400,1310),(290,1276),(180,1200),(92,1108)])),4,.33,40);L(T(f([(96,1040),(180,1130),(290,1218),(392,1268)]),[10,20,16,9],7),lit-.02,1,(4,));L(T(f([(150,1030),(240,1130),(340,1210),(412,1254)]),[5,9,7,5],5),.06,.95,(4,));L(T(f([(110,1096),(200,1186),(300,1258)]),[4,5,3],4),.13,.8,(4,))
        arm(lambda p:p,.82);arm(mir,.88)
        # ---- one hand holding the other
        P(M([(392,1246),(440,1226),(500,1236),(540,1270),(520,1330),(470,1364),(410,1350),(382,1300)]),5,.42,40)
        for i,(a,b,c,r) in enumerate((((520,1268),(440,1284),(376,1322),13),((524,1292),(448,1312),(384,1356),13),((516,1316),(452,1340),(398,1384),12),((500,1338),(456,1362),(414,1402),10))):
            L(T([(a[0],a[1]+13),(b[0],b[1]+14),(c[0],c[1]+12)],[6,6,3],2),.03,1,(4,5,6,9));q=T([a,b,c],[r+2,r+1,r-4]);P(q,6,.60-.03*i,14);L(T([(a[0]-10,a[1]-4),(b[0],b[1]-5),(c[0]+6,c[1]-4)],[5,6,2],2),.90-.04*i,1,(6,));L(T([(b[0]-5,b[1]-9),(b[0]+5,b[1]+8)],[2,2],1),.30,.8,(6,));L(M([(c[0]-7,c[1]-3),(c[0]+4,c[1]-7),(c[0]+4,c[1]+4),(c[0]-6,c[1]+6)],1),.80,.9,(6,))
        L(M([(440,1238),(500,1240),(532,1268),(480,1268)],7),.86,.95,(5,))
    # ---- the neck: two cords and a hole
    P(M([(386,400),(380,480),(372,540),(330,566),(450,612),(570,566),(528,540),(520,480),(514,400)]),7,.14,50);NK=(7,)
    L(T([(396,456),(408,520),(436,596)],[10,11,6],5),.66,1,NK);L(T([(506,456),(494,520),(465,596)],[11,12,6],5),.74,1,NK);L(T([(450,486),(450,540),(451,574)],[13,14,6],7),.44,1,NK);L(T([(426,470),(436,530),(446,590)],[5,6,4],3),.04,1,NK);L(T([(476,470),(466,530),(455,590)],[5,6,4],3),.04,1,NK);L(M([(436,582),(450,574),(466,582),(451,606)],3),.01,1,NK)
    L(T([(384,520),(350,552),(300,566)],[4,8,4],5),.55,.8,NK);L(T([(518,520),(552,552),(600,566)],[4,8,4],5),.60,.8,NK);L(M([(380,400),(520,400),(522,470),(450,506),(378,470)],10),.015,1,NK) # his chin's shadow
    # ---- the face
    HD=(1,)
    for f in(lambda p:p,mir):P(M(f([(358,296),(338,292),(336,330),(350,364),(362,362)])),1,.30,12);L(T(f([(345,302),(342,330),(352,354)]),[3,4,2],1.5),.62,.9,HD)
    P(M([(364,200),(348,280),(347,340),(354,392),(378,436),(418,463),(450,468),(484,462),(522,436),(546,390),(554,338),(553,280),(536,200),(450,160)]),1,.40,80)
    L(M([(382,214),(520,206),(536,270),(520,284),(450,276),(384,286),(366,270)],7),.86,1,HD) # forehead
    L(M([(356,300),(384,316),(388,400),(372,404),(356,360)],6),.20,.95,HD);L(M(mir([(356,300),(384,316),(388,400),(372,404),(356,360)]),6),.10,.95,HD)
    up=0 if mouth in('rest','ee') else 3
    L(M([(374,336-up),(404,326-up),(432,340),(424,364),(396,380),(374,368)],5),.97,1,HD);L(M([(526,336-up),(496,326-up),(468,340),(476,364),(504,380),(526,368)],5),.95,1,HD) # the apples of his cheeks
    L(M([(398,424),(450,416),(502,424),(488,452),(450,461),(412,452)],5),.94,1,HD);L(M([(372,392),(392,424),(410,440),(396,436),(376,410)],3),.72,.9,HD);L(M(mir([(372,392),(392,424),(410,440),(396,436),(376,410)]),3),.62,.9,HD)
    # the dark goes straight across his eyes
    L(M([(354,284),(400,280),(450,290),(500,280),(546,284),(544,322),(500,326),(468,318),(450,322),(432,318),(400,326),(356,322)],3.5),.045,1,HD)
    L(M([(441,300),(459,300),(464,342),(474,356),(450,364),(426,356),(436,342)],3),.93,1,HD);L(T([(434,322),(428,344),(420,356)],[4,5,3],2.5),.06,.95,HD);L(T([(466,322),(472,344),(480,356)],[4,6,4],2.5),.04,.95,HD) # nose, lit from under
    L(M([(428,352),(438,350),(442,359),(431,361)],1),.01,1,HD);L(M([(472,352),(462,350),(458,359),(469,361)],1),.01,1,HD)
    ink=Ink(g.h,g.w,seed);LN=lambda p,w,a=1.,k='belly':ink.line(spline(np.array(p,'f4')*Z),w*Z,a,k)
    E=[];
    for f,sg in((lambda p:p,-1),(mir,1)):
        if eyes=='open':
            L(M(f([(377,307),(392,301),(410,301),(426,309),(409,313),(391,313)]),1),.60,1,HD,.1);L(M(f([(368,318),(392,321),(424,318),(406,329),(386,330)]),2),.55,.9,HD);L(T(f([(373,298),(398,293),(428,302)]),[1.5,3.2,1.5],1.2),.46,.95,HD)
        else:L(M(f([(376,302),(400,292),(426,305),(402,315)]),1.5),.50,1,HD)
    # the grin. he keeps it shut to begin with
    cx=450;o=dict(rest=(68,0,11,.0),ee=(66,-1,14,5),ah=(62,-1,14,26),oo=(46,1,12,16),grin=(76,-5,15,4))[mouth];hw,cy,th,gap=o
    top=lambda t:(cx+hw*t,386+cy-15*abs(t)**2.2*(1.0 if hw>50 else .5)+5*(1-t*t));tt=np.linspace(-1,1,25);ten=lambda t:th*(1-abs(t)**2.6)
    up_=[top(t) for t in tt];lo=[(x,y+ten(t)+gap*(1-t*t)) for (x,y),t in zip(up_,tt)]
    L(M([(x,y-5) for x,y in up_[::3]]+[(x,y+7) for x,y in lo[::-3]],3),.10,1,HD);m=g.mask([(x*1.,y) for x,y in up_]+lo[::-1],.6,False);L(m,.02,1,HD,.0)
    tm=g.mask(up_+[(x,y+ten(t)) for (x,y),t in zip(up_[::-1],tt[::-1])],.5,False);L(tm,.93,1,HD,.12)
    if gap>12:L(M([(cx-hw*.5,404+gap*.72),(cx,398+gap*.72),(cx+hw*.5,404+gap*.72),(cx,411+gap*.8)],2),.20,1,HD)
    L(T([(cx-hw*.7,lo[4][1]+6),(cx,lo[12][1]+8),(cx+hw*.7,lo[4][1]+6)],[2,4.5,2],1.6),.72,.9,HD);L(T([(cx-hw*.55,lo[4][1]+15),(cx,lo[12][1]+17),(cx+hw*.55,lo[4][1]+15)],[2,5,2],2.5),.07,.95,HD)
    for f in(lambda p:p,mir): # and the folds it makes
        ex=cx-hw;L(T(f([(430,352),(404,366),(ex-4,384+cy),(ex-9,404),(ex+6,428)]),[2,4.5,6,5,2],1.8),.03,1,HD);L(T(f([(376,344),(361,372),(362,404),(382,436)]),[2,5.5,6,2.5],2.2),.04,1,HD);L(T(f([(384,372),(374,392),(380,414)]),[2,4,2],2),.80,.8,HD)
        L(T(f([(362,326),(378,336),(398,332)]),[1.5,2.5,1.5],1),.25,.8,HD)
    # ---- hair, wet, over to one side
    HR=[(350,318),(337,262),(342,200),(382,152),(446,130),(514,140),(560,188),(567,250),(554,314),(543,262),(526,214),(500,196),(470,214),(440,240),(404,262),(372,274),(360,300)];hm=M(HR);P(hm,8,.05,40)
    r=np.random.RandomState(5)
    if not hat:
        for i in range(34):
            t=i/33;a=(506-6*t+r.randn()*3,136+t*62);b=(440-60*t+r.randn()*8,150+t*76);c=(366+(1-t)*10+r.randn()*7,226+t*56+r.randn()*8);LN([a,b,c],r.uniform(1.4,3),r.uniform(.3,.8))
        ink.on(g.V,.30*0+0 if 0 else '000000',0) if 0 else None;q=cv2.GaussianBlur(ink.m,(0,0),.6).astype('f4')/255;ink.m[:]=0;hl=np.exp(-((np.mgrid[0:g.h,0:g.w][1]/Z-430)/50)**2-((np.mgrid[0:g.h,0:g.w][0]/Z-178)/30)**2);g.V=np.where(g.reg==8,g.V+q*(.08+.55*hl),g.V)
    if hat: # Walt's
        P(M([(322,250),(332,190),(380,138),(452,118),(530,132),(572,186),(580,246),(520,226),(450,220),(380,228)]),10,.17,50);P(M([(326,246),(380,226),(450,219),(522,225),(578,246),(540,276),(450,262),(362,276)]),10,.10,20);L(T([(360,180),(420,142),(500,140)],[8,12,8],8),.42,.9,(10,));L(T([(340,250),(450,232),(562,250)],[3,5,3],2.5),.30,.9,(10,));L(T([(350,270),(450,258),(552,270)],[4,6,4],3),.01,1,(10,1))
    # ---- paint
    V=np.clip(g.V+(g.n1*.05+g.n2*.07+g.n3*.03)*(g.A>.4),0,1);C=ramp3(V);warm=np.isin(g.reg,(9,10));C[warm]=C[warm]*np.array([1.1,.92,.86],'f4') if not hat else C[warm]*np.array([1.25,.98,.72],'f4')
    img=ramp3(np.clip(cv2.GaussianBlur(V,(0,0),3*Z)*.9,0,1));dd=cv2.GaussianBlur(g.D,(0,0),5*Z);F=flow(dd/60.,7*Z,seed,down=.15);n=.45 if full else .2
    strokes(img,C,F,g.reg,13*Z,int(5200*n),seed);strokes(img,C,F,g.reg,7*Z,int(20000*n),seed+1);strokes(img,C,F,g.reg,3.4*Z,int(52000*n),seed+2,length=(4,10),jit=10)
    f=np.isin(g.reg,(1,)).astype('f4');f[:int(200*Z)]=0;f=cv2.GaussianBlur(f,(0,0),2*Z)[...,None]*.58;img=img*(1-f)+C*f # the face is drawn, not brushed
    # ---- ink
    K='030706'
    if full:
        for p,w in(([(446,816),(410,846),(368,862)],2.4),([(456,816),(494,846),(536,862)],2.4),([(252,850),(218,820),(196,768)],2.),([(652,850),(688,820),(708,768)],2.),([(196,660),(184,760),(196,880)],3),([(706,660),(718,760),(706,880)],3),([(436,612),(350,594),(250,592)],2.2),([(466,612),(552,594),(654,592)],2.2),([(150,1100),(240,1184),(380,1262)],2),(mir([(150,1100),(240,1184),(380,1262)]),2)):LN(p,w,.9)
        for i in range(26):x,y=r.uniform(330,570),r.uniform(930,1130);LN([(x,y),(x+r.randn()*5,y+r.uniform(8,26))],1.,.5,'in')
        ink.on(img,K,.7)
        for i in range(30):x,y=r.uniform(320,590),r.uniform(900,1090);LN([(x,y),(x+r.randn()*12,y+r.uniform(-4,14))],1.4,.6,'in')
        ink.on(img,'8fd2cc',.8,.6)
    for f,sg in((lambda p:p,-1),(mir,1)):
        [LN(f([(362+i*8+r.randn(),289-i*.7),(368+i*8,285-i*.5+r.randn()),(376+i*8,286+r.randn())]),1.6,.7,'in') for i in range(8)];LN(f([(371,308),(390,301),(410,301),(430,311)]),3.4,1);LN(f([(368,300),(396,290),(430,300)]),1.4,.8)
        if eyes=='open':
            x,y=f([(403,307)])[0];cv2.ellipse(ink.m,(int(x*Z),int(y*Z)),(int(6.4*Z),int(5.6*Z)),0,0,360,255,-1,cv2.LINE_AA);LN(f([(378,310),(394,314.5),(410,314.5),(426,310)]),1.6,.9)
        else:LN(f([(374,306),(400,314),(428,308)]),2.6,1)
        for i in range(3):LN(f([(366-i*2,300+i*7),(358-i,298+i*9)]),1.2,.7,'in')
        LN(f([(374,322),(396,331),(424,322)]),1.3,.8);LN(f([(380,328),(398,336),(416,331)]),1.,.6)
    ink.on(img,K,.6)
    if eyes=='open':
        for x in(403,497):cv2.circle(ink.m,(int((x-2)*Z),int(305.5*Z)),int(1.5*Z),255,-1,cv2.LINE_AA)
        ink.on(img,'f2fff4',.5)
    for i in range(1,18): # his teeth. small ones, and a couple too many
        t=-1+2*i/18+r.randn()*.008;x,y=top(t);LN([(x,y+.5),(x+r.randn()*.5,y+ten(t))],.9,.62,'flat')
    ink.on(img,'1a3a3a',.4)
    LN(up_,2.,1);LN([(x,y+ten(t)) for (x,y),t in zip(up_,tt)],1.6 if gap else 2.2,1);LN(lo,1.6,.9)
    for f in(lambda p:p,mir):LN(f([(430,350),(404,365),(cx-hw-4,384+cy),(cx-hw-8,406)]),2.2,1);LN(f([(cx-hw+2,378+cy),(cx-hw-7,373+cy)]),2.4,1)
    pass
    if not hat: # some of it's stuck to his forehead
        for i in range(17):
            x=520-i*9+r.randn()*3;y=206+i*2.6;LN([(x,y-22),(x-10+r.randn()*3,y+8),(x-22+r.randn()*7,y+r.uniform(22,46))],r.uniform(1.4,3.4),1,'in')
    ink.on(img,K,.6);edge=cv2.morphologyEx((g.A>.5).astype('u1'),cv2.MORPH_GRADIENT,np.ones((3,3),'u1'));e=cv2.GaussianBlur(edge.astype('f4'),(0,0),1.6*Z)[...,None];e=np.clip(e*2.2,0,.9);img=img*(1-e)+hx(K)*e
    al=cv2.GaussianBlur(g.A,(0,0),.8*Z);wis=Ink(g.h,g.w,9)
    if not hat:
        for i in range(9):t=r.uniform(.15,.8);x=350+t*200;y=200-66*np.sin(np.pi*t);wis.line(spline(np.array([(x+16,y+8),(x,y-1),(x-18,y+1+r.randn()*3)],'f4')*Z),.8*Z,.8,'in')
        w=wis.m.astype('f4')/255;img=img*(1-w[...,None])+hx(K)*w[...,None];al=np.maximum(al,w)
    return np.dstack([np.clip(img,0,255),al*255]).astype('f4'),dd
# ---- cut into the two cards everybody's made of: a body, and a head that can move. .012577 of a unit to a dot, feet at -8.8
U0,FT=.012577,2150
def card(im,cx,cy,w,h,W2,H2):
    k=1/U0*Z;x0=450*Z+(cx-w/2)*k;y0=(FT*Z)-(cy+h/2+8.8)*k;M=np.array([[w*k/W2,0,x0],[0,h*k/H2,y0]],'f4');s_=max(1.,w*k/W2);b=cv2.GaussianBlur(im,(0,0),.42*s_) if s_>1.2 else im
    return cv2.warpAffine(b,M,(W2,H2),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderValue=0)
def bleed(c):
    ix=EDT(c[...,3]<140,return_distances=False,return_indices=True);c=c.copy();c[...,:3]=c[ix[0],ix[1]][...,:3];return c.clip(0,255).astype('u1')
def dep(z,a,o):
    ix=EDT(a<128,return_distances=False,return_indices=True);z=cv2.GaussianBlur(z[ix[0],ix[1]],(0,0),1.1);return Image.fromarray((np.clip((z+6.4)/12.8,0,1)*255).astype('u1'))
def job(a):
    who,m,e=a;return a,pale(m,e,who=='palew',m=='rest' and e=='open')
def stepping(im,sd): # one knee comes up and that foot leaves the ground; the hips tip the other way. sd: which leg
    h,w=im.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype('f4');x,y=xx/Z,yy/Z;c=np.clip((sd*(x-450)+7)/14,0,1);t=np.clip((y-1290)/850,0,1);up=95*c
    Y=np.where(y>1290,1290+(y-1290)*850/(850-up),y);X=x+(x-(450+sd*92))*-.13*c*np.sin(np.pi*np.clip(t*1.1,0,1))+sd*c*14*t # it comes at you, so it's wider and crosses in
    a=sd*.016;dx,dy=X-450,Y-1200;k=np.clip((1500-Y)/300,0,1);X=X+k*(-dy*a)-sd*5;Y=Y+k*(dx*a)
    o=cv2.remap(im,(X*Z).astype('f4'),(Y*Z).astype('f4'),cv2.INTER_LINEAR,borderValue=0);sh=(1-.45*c*np.clip((y-1700)/300,0,1))[...,None];o[...,:3]*=sh;return o
def walk(D,b):
    import shutil
    for n,sd in(('wa',1),('wc',-1)):
        Image.fromarray(bleed(card(stepping(b,sd),0,4.008,27.042*.6837,27.042,656,960))).save(f'{D}/{n}0.webp',quality=76,method=6);shutil.copy(D+'/n0_z.webp',f'{D}/{n}0_z.webp')
def export(o,only=('pale','palew')):
    import multiprocessing;from multiprocessing import Pool
    J=[(w,m,e) for w in only for m,e in(('rest','open'),('ah','open'),('ee','open'),('oo','open'),('grin','open'),('rest','shut'))]
    if multiprocessing.current_process().daemon:R=dict(map(job,J))
    else:
        with Pool(3) as p:R=dict(p.map(job,J,1))
    HC=(0.,14.146,2.184);HS=5.9;SP=27.042;BY=4.008;CUT=12.013;ye=lambda y:(y*1.-(FT-(HC[1]+HS/2+8.8)/U0))/(HS/U0);xe=lambda x:.5+(x-450)*U0/HS
    eb=[xe(346),ye(276),xe(554),ye(340)];mb=[xe(352),ye(340),xe(548),ye(474)]
    for w in only:
        D=f'{o}/{w}';os.makedirs(D,exist_ok=True)
        for f in os.listdir(D):os.remove(f'{D}/{f}')
        im,dd=R[(w,'rest','open')];yy=np.mgrid[0:im.shape[0],0:im.shape[1]][0]/Z;b=im.copy();b[...,3]*=np.clip((yy-482)/6,0,1);h=im.copy();h[...,3]*=np.clip((512-yy)/6,0,1)
        Image.fromarray(bleed(card(b,0,BY,SP*.6837,SP,656,960))).save(D+'/n0.webp',quality=80,method=6);Image.fromarray(bleed(card(h,0,HC[1],HS,HS,900,900))).save(D+'/h0.webp',quality=82,method=6)
        z=(1.0+dd*U0*1.1);dep(card(np.dstack([z]),0,BY,SP*.6837,SP,114,166),card(b,0,BY,SP*.6837,SP,114,166)[...,3],0).save(D+'/n0_z.webp',lossless=True);walk(D,b)
        yy2,xx2=np.mgrid[0:im.shape[0],0:im.shape[1]]/Z;z=1.35+dd*U0*1.15+.35*np.exp(-((xx2-450)/14)**2-((yy2-340)/26)**2);dep(card(np.dstack([z.astype('f4')]),0,HC[1],HS,HS,94,94),card(h,0,HC[1],HS,HS,94,94)[...,3],0).save(D+'/h0_z.webp',lossless=True)
        for m,e,n,bx in(('ah','open','ah',mb),('ee','open','ee',mb),('oo','open','oo',mb),('grin','open','grin',mb),('rest','shut','blink',eb)):
            q=R[(w,m,e)][0];full=np.zeros((H*Z,W*Z,4),'f4');full[:q.shape[0]]=q;c=bleed(card(full,0,HC[1],HS,HS,900,900));x0,y0,x1,y1=[int(round(v*900)) for v in bx];Image.fromarray(c[y0:y1,x0:x1,:3]).save(f'{D}/0_{n}.webp',quality=82,method=6)
        json.dump(dict(cut=CUT,hc=list(HC),by=BY,span=SP,scale=.0929,hs=HS,poses={p:dict(lift=8.869,foot=.808,fx=0.,head=[0.,0.,0.]) for p in('n','wa','wc')},eye={'0':[round(v,4) for v in eb]},mou={'0':[round(v,4) for v in mb]},long=0,own=1),open(D+'/meta.json','w'))
if __name__=='__main__':
    if len(sys.argv)>2:
        im,_=pale(*(sys.argv[2:4]));o=cv2.resize(im,(W,im.shape[0]//Z),interpolation=cv2.INTER_AREA);Image.fromarray(o.clip(0,255).astype('u1'),'RGBA').save(sys.argv[1])
    else:export(sys.argv[1])
