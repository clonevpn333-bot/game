# Forty-four more people. One line each for the bones, the clothes, the hair and whatever is wrong with them.
from strangers import *
from brush import *
f6=lambda c:'%02x%02x%02x'%tuple(int(np.clip(v,0,255)) for v in c)
def ram(m,ks):c=hx(m);return[(x,f6(c*a+b)) for x,a,b in ks]
skin=lambda m:[(0,'211b22'),(.14,f6(hx(m)*.22+[18,10,20])),(.32,f6(hx(m)*.50+[6,0,4])),(.52,f6(hx(m)*.78)),(.68,m),(.86,f6(hx(m)*1.15+8)),(1.05,f6(hx(m)*1.22+24))]
cloth=lambda m:ram(m,[(0,.10,4),(.22,.28,4),(.45,.52,3),(.68,.84,0),(.9,1.12,4),(1.05,1.25,16)])
strand=lambda m:ram(m,[(0,.10,4),(.2,.30,4),(.42,.58,2),(.64,.95,0),(.84,1.25,8),(1.05,1.6,30)])
SK=dict(pale='cdb99c',pink='cf9c80',red='c4806a',olive='b09a68',sallow='c2ad78',grey='a9a596',tan='b78b60',brown='8f6243',dark='6a4430',deep='4d3228',green='a5ab80',blue='9aa7ab',ash='b8b0a4',chalk='b9bcb6',ice='a3b0b8',pallid='b7a5ae',drown='7d8bae',burnt='c97a68',scorch='b4584a')
CODE=dict(hv='head/head-scale-vert',hh='head/head-scale-horiz',sq='head/head-square',rd='head/head-round',ov='head/head-oval',dm='head/head-diamond',tr='head/head-triangular',iv='head/head-invertedtriangular',rc='head/head-rectangular',ft='head/head-fat',es='eyes/*-eye-scale',et='eyes/*-eye-trans',eb='eyes/*-eye-bag',ep='eyes/*-eye-push1',nw='nose/nose-scale-horiz',nv='nose/nose-scale-vert',no='nose/nose-volume',nh='nose/nose-hump',nu='nose/nose-base',nf='nose/nose-flaring',np='nose/nose-point',mw='mouth/mouth-scale-horiz',ul='mouth/mouth-upperlip-volume',ll='mouth/mouth-lowerlip-volume',cv='cheek/*-cheek-volume',cb='cheek/*-cheek-bones',ci='cheek/*-cheek-inner',ch='chin/chin-height',cw='chin/chin-width',cp='chin/chin-prominent',rs='ears/*-ear-scale',rw='ears/*-ear-wing',nd='neck/neck-double')
def morph(s):
    t={}
    for q in s.split():
        c=CODE[q[:2]];v=float(q[2:])
        if q[:2] in('sq','rd','ov','dm','tr','iv','rc'):t[c]=v
        elif q[:2]=='et':t[c+('-out' if v>0 else '-in')]=abs(v)
        elif q[:2]=='ep':t[c+('-out' if v>0 else '-in')]=abs(v)
        elif q[:2] in('nu','np'):t[c+('-up' if v>0 else '-down')]=abs(v)
        else:t[c+('-incr' if v>0 else '-decr')]=abs(v)
    return t
# what they've got on: meshes, then which piece is which by where it starts and stops
def sew(*r):
    def f(P,q):
        a,b=P[:,1].min(),P[:,1].max()
        for (lo0,lo1,hi0,hi1,i) in r:
            if lo0<=a<=lo1 and hi0<=b<=hi1:return i
        return 0
    return f
PT=(-9,-6,0,2.2,5)
WEAR=dict(bare=([('toigo_wool_pants',5,.10)],None,dict(bare=1,chest=-1.2,drape={5:12}),{}),
 jumper=([('toigo_fisherman_sweater',3,.12),('toigo_wool_pants',5,.10)],None,dict(mended=1,hem=(.06,.6),drape={3:34,5:12}),dict(knit=1)),
 cardi=([('toigo_fisherman_sweater',3,.12),('toigo_wool_pants',5,.10)],None,dict(mended=1,hem=(.08,.9),drape={3:34,5:12}),dict(cardi=1,knit=1,collar=1)),
 suit=([('toigo_male_suit_3',3,.05)],('toigo_male_suit_3',sew((-1.5,0,5,7,3),PT,(2.8,3.2,6,7,4),(3.5,4,5.5,6.2,9))),dict(drape={3:3}),{}),
 dbl=([('toigo_male_double-breasted_suit',3,.05)],('toigo_male_double-breasted_suit',sew((-1.5,0,5,7,3),PT,(5,5.4,5.8,7,4),(4.3,4.9,5.4,5.8,9))),dict(drape={3:3}),{}),
 parka=([('male_casualsuit05',3,.08)],('male_casualsuit05',sew((-.6,0,5,7,3),PT,(.05,.6,5.8,6.4,4),(3,4,5.8,7,9))),dict(drape={3:4}),{}),
 overalls=([('male_worksuit01',3,.05)],('male_worksuit01',sew((-9,-6,5,7,3),(1.5,2.5,5.5,7,4))),dict(bare=1,chest=4.9,drape={3:3,4:3}),{}),
 coverall=([('male_casualsuit01',3,.06)],None,dict(chest=4.9,drape={3:3}),{}),
 shirt=([('male_casualsuit03',3,.06)],('male_casualsuit03',sew(PT,(-1,1,5,7,3))),dict(chest=4.9,drape={3:4,5:4}),dict(button=1)),
 tee=([('male_casualsuit06',3,.06)],('male_casualsuit06',sew(PT,(-1,1,5,7,3))),dict(bare=1,chest=4.9,drape={3:4,5:4}),{}),
 polo=([('namuhekam_male_polo_shirt',3,.06),('toigo_wool_pants',5,.08)],('namuhekam_male_polo_shirt',sew((-.5,.5,5,7,3),(-.5,.5,0,1,3),(5,5.4,5.8,6.4,9))),dict(bare=1,chest=4.9,drape={3:4,5:10}),{}),
 tunic=([('rehmanpolanski_viking_tunic',3,.06),('toigo_wool_pants',5,.08)],('rehmanpolanski_viking_tunic',sew((-3,-1,5,7,3),(-1,1,1,2,9))),dict(chest=4.9,drape={3:4,5:10}),{}),
 skirt=([('female_elegantsuit01',3,.05)],('female_elegantsuit01',sew((.5,1.5,5,7,3),(-4,-2,1,3,5))),dict(legs=1,chest=4.6,drape={3:4}),dict(button=1)),
 dress=([('aethelraed_flapper_dress',3,.05)],('aethelraed_flapper_dress',sew((-8,-6,5,7,3))),dict(legs=1,bare=1,chest=4.9,drape={3:4}),dict(nofold=1)),
 gown=([('mindfront_kimono',3,.05)],('mindfront_kimono',sew((-10,-8,5,7,3),(-3,-1,1,3,9))),dict(chest=2.5,drape={3:4}),dict(nofold=1)),
 robe=([('donitz_monk_robe',3,.05)],('donitz_monk_robe',lambda P,q:0 if len(P)<700 else 9 if P[:,1].min()>3.5 else 3),dict(chest=4.9,drape={3:10}),dict(nofold=1)),
 leggings=([('female_casualsuit01',3,.06)],('female_casualsuit01',sew(PT,(.3,1.2,5,7,3))),dict(bare=1,chest=4.9,drape={3:4}),{}))
HAT=dict(beanie=('joepal_xmas_cap',.05,sew((6.7,7,8,9,12),(6.4,6.65,6.7,7,13))),cap=('toigo_maga_hat',.03,sew((7.35,7.46,8,9,12),(7.2,7.45,7.4,7.8,13))),news=('jujube_newsboy_cap',.04,None),fedora=('fedora01',.04,None),cloche=('aethelraed_unraed_cloche_hat',.05,sew((6.5,6.7,8,9,12),(7,7.3,8,8.5,13))),hood=('donitz_monk_robe_hood',.05,None))
ARM=dict(down=((.12,-.98,.14),(.12,-.98,.12)),clasp=((.0,-.84,.22),(.0,-.87,.20)),prayer=((-.08,-.62,.30),(-.08,-.64,.28)),hug=((-.12,-.72,.26),(-.18,-.60,.25)),wide=((.30,-.93,.16),(.30,-.93,.14)),mouth=((.02,-.80,.36),(-.07,.20,.40)),back=((.10,-.86,-.36),(.10,-.86,-.36)),chest=((.10,-.98,.12),(-.24,-.34,.28)))
def Q(X,S,comps,ball,id,sex,age,mus,wt,h,m,t,sk,wear,cols,hr=None,body={},cre=.8,arm='down',hat=None,beard=None,glass=None,wash=None,brow=('30241f',55,(9,20),(1.2,2.6),0,.6),iris='6f7458',lip=None,stub=0,pat=(),race=None,push=(),hs=1.25,lean=.12,shrug=-.08,head=(),curl=.4,shoes='shoes01',key=None,rest={},eyeup=0,cran=0,jaw=0,hollow=0,tint={},pupil=.36,white='BDB6A0',moles=((640,700,4,'5a4038'),(450,560,3,'6b4a3c')),teeth=None,scr=.8,extra=None,bits=(),own={},lines=(),apr=None):
    W,cut,sk_,st=WEAR[wear];b=dict(neck=1.1,nkg=.9,au=1.1,al=1.25,ag=.85,lu=.92,ll=.9,lg=1.,cl=.8,tor=1.);b.update(body);P=list(push)
    if eyeup:P+=[((.40,7.3,1.1),(.32,.28,.7),(0,eyeup*.6,0)),((-.40,7.3,1.1),(.32,.28,.7),(0,-eyeup*.5,0))]
    if cran:P+=[((0,8.4,.1),(.9,.6,1.2),(0,cran,0))]
    if jaw:P+=[((0,6.2,.8),(.6,.35,.8),(0,-jaw,0))]
    if hollow:P+=pair((.62,6.75,.8),(.24,.35,.5),(-hollow,0,-hollow))
    wr=list(W)+[(shoes,6,0)];ex=[]
    if hat:n,g,rule=HAT[hat[0]];wr.append((n,12,g))
    if cut:ex.append(comps(cut[0],cut[1]))
    if id=='robin': # pulled down, not stood up
        def flat_(s,out):
            for j,o in enumerate(out):
                if o[3]==12:V=o[0];y0=np.percentile(V[:,1],45);V[:,1]=np.where(V[:,1]>y0,y0+.75*np.tanh((V[:,1]-y0)/.95),V[:,1])
        ex.append(flat_)
    if hat and HAT[hat[0]][2]:ex.append(comps(HAT[hat[0]][0],HAT[hat[0]][2],12))
    if hr and hr[0]=='bun':ex.append(ball((0,8.45,-.55),np.array(hr[2] if len(hr)>2 else (.5,.45,.5))))
    if apr:ex.append(apron(*apr))
    ex+=list(bits)
    AR=[(v[0],v[1],v[2]+(.12*max(0,wt-.4) if v[2]>.18 and arm!='mouth' else 0)) for v in ARM[arm]]
    S[id]=dict(sex=sex,age=age,mus=mus,wt=wt,h=h,t=morph(t),push=P,teeth=1,wear=wr,bones=[*neck(b['neck']),*arms(b['au'],b['al']),*legs(b['lu'],b['ll']),('clavicle.*',b['cl']),('shoulder01.*',b['cl']),*b.get('bones',[])],girth=[*neck(b['nkg']),*arms(b['ag'],b['ag']),*[(a,b['lg']) for a,_ in legs(1,1)],('spine02',b['tor']),('spine03',b['tor']),('spine04',b['tor'])],
      extra=many(*ex) if ex else None,pz=dict(headscale=hs,curl=curl,legs=.03,lean=lean,shrug=shrug,wrL=AR[0],wrR=AR[1],head=list(head)),**sk_)
    if arm=='mouth':S[id]['pz']['pole']=(.35,-1.,.15)
    if race:S[id]['race']={race:1.}
    c=dict(zip((3,5,4,9,6,12,13,10),list(cols)+['8b8468']*8));pal={1:skin(SK.get(sk,sk)),3:cloth(c[3]),5:cloth(c[5]),4:cloth(c[4]),9:cloth(c[9]),6:cloth(c[6]),14:cloth(f6(hx(SK.get(sk,sk))*.72)),10:cloth('cdbf9f')}
    if hat:pal[12]=cloth(hat[1]);pal[13]=cloth(hat[2] if len(hat)>2 else hat[1])
    if hr and hr[0]=='bun':pal[11]=strand(hr[1])
    dk=hx(SK.get(sk,sk)).mean();skip=set() if cre>.95 else {33,34} if cre>.75 else {2,3,12,13,14,15,16,17,27,28,29,33,34} if cre>.5 else {2,3,5,6,8,9,*range(12,25),27,28,29,31,32,33,34,35,38,39,40}
    X[id]={**st,'pal':pal,'crease':dict(scale=cre,skip=skip,own=list(lines)),'stub':stub,'scr':scr,'moles':moles,'brow':dict(col=brow[0],n=brow[1],l=brow[2],w=brow[3],y=brow[4],flat=brow[5]),'iris':iris,'pupil':pupil,'white':white,'tint':tint,'rest':rest,'m':m,'hair':hr or ('bald',),'beard':beard,'glass':glass,'wash':wash,'pat':pat}
    if dk<115:X[id]['dark']=(.60,.46,.38) if dk>75 else (.46,.34,.30)
    if hat:X[id]['fill']=.62 if id=='silas' else .47
    if W and WEAR[wear][2].get('legs') and wear!='gown':X[id]['prim']=1
    if lip:X[id]['lip']=lip
    for k_,v_ in own.items():pal[k_]=v_ if isinstance(v_,list) else cloth(v_)
    if key:X[id]['key']=key
    if teeth:X[id]['teeth']=[teeth]*11
def tin(c,r,l,d,i,bone='head',r2=None,o=0.): # a can, pointing somewhere: gas mask parts, a rifle barrel
    def f(s,out):
        n=26;D=np.array(d,float);D/=np.linalg.norm(D);A=np.cross(D,[0,1,.13]);A/=np.linalg.norm(A);B=np.cross(D,A);a=np.linspace(0,2*np.pi,n,endpoint=False);ring=lambda q,R:q*D+(np.cos(a)[:,None]*A+np.sin(a)[:,None]*B)*R
        k=[(o,.001),(o,r),(o+l*.18,r*1.03),(o+l*.82,r2 or r),(o+l,(r2 or r)*.94),(o+l,.001)];v=np.concatenate([ring(q,R) for q,R in k]);hs=s.hsc if bone=='head' else 1.;V=v*hs+s.S0(np.array(c,float))-np.array([0,.30,-.35])*s.hsc;F=[]
        for y in range(len(k)-1):
            for x in range(n):q=y*n+x;w=y*n+(x+1)%n;F+=[(q,w,q+n),(w,w+n,q+n)]
        W=np.zeros((len(V),len(BN)));W[:,BI[bone]]=1;out.append((V,np.array(F),v+np.array([0,40.,0]),i));s.ow.append(W)
    return f
def GAS():
    o=[tin((0,6.42,1.3),.52,.95,(0,-.05,1),13,r2=.30,o=-.12),tin((0,6.42,1.3),.23,.10,(0,-.02,1),20,o=.82),tin((0,6.30,1.3),.22,.95,(-.10,-.62,.75),13,r2=.18),tin((.20,6.4,1.25),.19,.75,(.72,-.12,.65),13),tin((.28,6.4,1.25),.36,.52,(.80,-.14,.55),20,o=.66)]
    for x in(-1,1):o+=[tin((x*.36,7.02,1.2),.37,.56,(x*.14,.02,1),13,r2=.34,o=.02),tin((x*.36,7.02,1.2),.285,.06,(x*.14,.02,1),19,o=.58)]
    return o
RT=(.45,.62,.70);LOW=(-.30,.15,.94);TOP=(-.12,.90,.42)
def load(X,S,comps,ball):
    X['wren']['hair']=('bun','dcd5c0',8.02);X['lena']['hair']=('long','5b5142',8.05,2.0,.4)
    q=lambda *a,**k:Q(X,S,comps,ball,*a,**k)
    q('tomas',1.,.68,.35,.62,.5,1.76,'hv.3 ov.5 es-.2 eb.9 no.5 nv.4 mw.2 cv.4 ch.3','sallow','shirt',('7f9bb0','23283a','7f9bb0','23283a','1a1614'),('side','6b6156',8.0),dict(neck=1.2,al=1.35,cl=.62),1.,hat=('news','23283a'),beard=('tache','7c7264',1.),wash=('7a92ab',.22),iris='5b6b74',rest={'eyebrows-left-up':.5,'eyebrows-right-up':.5,'eye-*-closure':.22},stub=900)
    q('june',0.,.53,.2,.25,.45,1.66,'iv.6 es.8 et.3 nw-.5 mw-.6 ch-.4 cw-.5','green','cardi',('5e7a55','3a3f38','b9bfa4','5e7a55','2a2320'),('curtain','1d1b17',8.1,3.3),dict(neck=1.45,nkg=.75,au=1.15,al=1.4,ag=.7,cl=.6),.45,arm='hug',wash=('88a878',.34),iris='4a5a40',pupil=.6,head=[((1,0,0),.22)],rest={'eyebrows-left-inner-up':1.,'eyebrows-right-inner-up':1.},lean=.2)
    q('ansel',1.,.78,.2,.35,.7,1.92,'hv.8 rc.5 hh-.3 es-.3 ep-.5 eb.6 nh.8 nv.6 mw.4 ul-.7 cv-.7 cb.7 ch.5 rs.5','grey','robe',('201f26','17161a','d8d3bf','1a191f','0f0e10'),('sides','8d887b'),dict(neck=1.3,nkg=.8,al=1.45,cl=.7),1.1,arm='prayer',wash=('8f8f9c',.25),brow=('8d887b',50,(12,28),(1.4,3),0,.4),iris='76858a',curl=.12,key=TOP)
    q('cole',1.,.52,.8,.45,.65,1.86,'sq.9 hv.1 es-.5 et-.3 no.3 nw.4 mw.3 ul-.6 cw.9 cp.6 cb.4','tan','parka',('5a5c3a','3f4130','7d7a5c','6d6c48','1d1812'),('buzz','3a2c20'),dict(neck=.95,nkg=1.15,cl=1.1,ag=1.05,al=1.2,tor=1.08),.62,wash=('8a8a55',.24),stub=1700,brow=('2a1f18',70,(9,18),(1.6,3),5,.8),iris='7b8a80',rest={'eyebrows-left-down':.7,'eyebrows-right-down':.7},lines=[([(706,430),(716,520),(700,600),(716,660)],6,.95,'belly')],key=RT)
    q('pauline',0.,.62,.3,.5,.5,1.70,'rd.6 hh.3 es.6 et.4 np.8 nw-.3 mw.9 ul-.4 ch-.5 cv.6','pink','skirt',('c49a2f','7a3f28','e2d8b8','c49a2f','5a2018'),('bob','a8481e',7.9),dict(neck=1.35,nkg=.72,al=1.3,cl=.7),.6,arm='chest',glass=('2a1c18',0),wash=('d3a04a',.22),lip='b0392f',iris='5f8a6a',rest={'mouth-corner-puller':.95,'eyebrows-left-up':1.,'eyebrows-right-up':1.,'eye-*-opened-up':.6},teeth='ddd6bb')
    q('otis',1.,1.,.15,.25,.4,1.62,'hv.4 tr.4 es.3 eb1. no.7 np-.6 mw-.3 ul-.9 ll.4 cv-.8 ch.8 cp.6 rs1. rw.7','pink','gown',('8f9db5','8f9db5','c9c3ae','5f6c86','7a4a3a'),('wild','dcd6c4',8.3),dict(neck=1.3,nkg=.72,al=1.3,cl=.66,ag=.7),1.15,wash=('b0a8b8',.15),stub=1800,brow=('d0c9b5',70,(16,36),(1.4,3),-4,.2),iris='8fa3ad',lean=.26,shoes='toigo_ankle_boots_male',pat=[(3,'stripev',7.,'5b6a88',.55)],rest={'eyebrows-left-inner-up':.7})
    q('vera',0.,.6,.35,.3,.6,1.78,'hv.5 dm.6 es.3 et-.2 nw-.6 nv.5 nh.4 mw1. ul-.3 cw-.4 cb.8 cv-.4','ash','gown',('d6d8cb','4a5a5a','6f9a8e','d6d8cb','e0dccb'),('bun','2a1c1a',(.36,.34,.40)),dict(neck=1.55,nkg=.68,al=1.4,ag=.72,cl=.72),.75,arm='clasp',wash=('9fbdb2',.24),lip='8c3b3a',iris='4f6a62',rest={'mouth-corner-puller':.75,'eyebrows-left-up':.7},teeth='efeadb',curl=.15)
    q('eli',1.,.5,.25,.15,.6,1.80,'hv.3 ov.6 es.7 et.5 no.4 nu.4 mw-.2 ch-.8 cw-.6 rs.6 rw.9','blue','tee',('8c96a0','2b3344','8c96a0','8c96a0','3a3a3a'),('mop','2b241f',7.9,.9),dict(neck=1.5,nkg=.66,al=1.45,ag=.62,cl=.66,ll=1.05),.4,arm='hug',wash=('6e93b8',.36),iris='7fa0b0',rest={'eyebrows-left-inner-up':1.,'eyebrows-right-inner-up':1.,'eye-*-opened-up':.5},pat=[(3,'wet',0,0,.4)],lean=.2)
    q('greta',0.,.72,.45,.45,.7,1.84,'rc.5 hv.6 es-.3 et.6 nv.7 nh.6 mw.2 ul-.6 ch.7 cw.3','sallow','overalls',('5d7a6b','5d7a6b','c9b98a','c9b98a','3a2c20'),('bun','b7a074',(.55,.62,.55)),dict(neck=1.4,nkg=.8,al=1.4,ag=.85,cl=.9),.95,wash=('a9a35a',.26),brow=('b0986a',30,(8,16),(1,2),-6,.9),iris='93a07a',pat=[(4,'floral',2.6,'7a4a2a',.7),(3,'grime',0,'d8cfae',.55)],key=RT)
    q('marlow',1.,.6,.3,.4,.6,1.82,'iv.6 hv.3 es.2 et-.3 nh.5 np-.5 nv.4 mw1. ul-.7 cp.9 cw-.3 cb.5','tan','suit',('a8812f','8a6a26','e2d9bd','7a2230','5a2c18'),('slick','2a1a12',8.0),dict(neck=1.25,al=1.4,cl=.85),.85,arm='chest',beard=('pencil','2a1a12',1.),wash=('cf9a3a',.24),rest={'mouth-corner-puller':1.1,'eyebrows-left-up':1.,'eye-*-opened-up':.3},teeth='e2dabd',pat=[(3,'plaid',1.0,'5e2c1a',.5),(5,'plaid',1.0,'5e2c1a',.4)],iris='5a6a3a')
    q('hannah',0.,.56,.3,.35,.4,1.63,'ov.7 es.7 eb1. nw-.2 mw-.3 ch-.3 cv-.4','pale','parka',('b9a13a','3b3a44','c9c2ae','b9a13a','2a2a2e'),('long','6a4a2e',8.02,2.2,.7),dict(neck=1.15,al=1.25,cl=.66),.6,arm='clasp',wash=('c2ad4d',.18),iris='6a7f8a',rest={'eyebrows-left-inner-up':1.,'eyebrows-right-inner-up':1.},tint={'5f4a5e':1.8,'B76F62':1.4},lean=.2,head=[((0,0,1),.14)])
    q('leon',1.,.55,.2,.3,.55,1.79,'hv.7 hh-.5 es-.5 et-.6 no.6 nv.6 mw-.5 ch-1. cp-.9 rs.8 rw1.','pink','coverall',('b8682c','b8682c','b8682c','b8682c','2a241e'),('side','6a3f22',8.0),dict(neck=1.9,nkg=.62,al=1.35,cl=.58,ag=.74),.55,hat=('cap','37506a','2a3c50'),glass=('1a1a1c',0),wash=('d07a3a',.22),iris='5a7080',rest={'eyebrows-left-inner-up':.9,'eyebrows-right-inner-up':.9},pat=[(3,'band',0,'d9d3a0',.8)],lean=.22,moles=((620,690,4,'8a4a3a'),(500,700,4,'8a4a3a'),(660,560,3,'8a4a3a'),(440,640,4,'8a4a3a')))
    q('ruth',0.,.6,.3,.4,.5,1.70,'ov.9 es.1 nw-.2 mw-.1','ash','cardi',('6d6a74','3f3d47','c9c5bb','6d6a74','2a272c'),('bob','5a4a42',8.0),dict(neck=1.2,nkg=.85,al=1.2,cl=.8),.3,arm='clasp',wash=('9a98a6',.42),iris='8a8a8a',brow=('4a3c36',40,(8,14),(1.2,2),0,1),scr=.2,rest={'mouth-corner-puller':.3})
    q('boris',1.,.64,.6,1.,.6,1.88,'rd.7 hh.6 ft.7 es-.5 no1. nw.5 mw.4 ll.6 cv.8','red','jumper',('38506e','26242a','38506e','38506e','1c1512'),('mop','4a3020',7.9,.5),dict(neck=.7,nkg=1.2,au=.9,al=1.05,ag=1.2,cl=1.,lu=.8,ll=.75,tor=1.12),.8,arm='wide',hat=('beanie','6b2320','8a3a30'),beard=('full','4a3020',1.1),wash=('c06a48',.18),rest={'mouth-corner-puller':1.},iris='4a5a4a',tint={'B76F62':1.8},apr=(4.4,-3.2,.95,1.9))
    q('felix',1.,.5,.25,.25,.65,1.83,'hv.6 hh-.4 iv.5 es.2 et-.3 nv1. np-.4 nw-.3 mw.3 ch.4 cp-.5','pale','parka',('355063','2a2f3a','8f9a8a','28404f','2a1f18'),('curls','a4552a',8.05,.55),dict(neck=1.5,nkg=.68,al=1.4,ag=.7,cl=.68),.5,wash=('6f98a0',.28),iris='7f9a8a',brow=('8a4a26',50,(8,16),(1.2,2.2),0,.8),pat=[(3,'wet',0,0,.35)],moles=tuple((x,y,3,'9a5a3a') for x,y in((430,600),(452,618),(476,602),(690,610),(712,626),(668,624),(560,560),(580,590),(540,600))))
    q('ida',0.,1.,.1,.2,.2,1.44,'rd.4 hv-.3 es.5 eb.8 no.3 np-.3 mw-.7 ul-.9 ll-.5 cv.2 ch-.6 nd.4','pink','cardi',('a77f93','5a5360','d9cfc0','a77f93','3a2a2c'),('perm','e4dfd4',7.95,.34),dict(neck=.9,nkg=.72,au=.95,al=1.1,ag=.66,cl=.58,lu=.72,ll=.7),1.1,arm='clasp',glass=('6d5a40',0),wash=('c0a0ae',.18),iris='92a6b4',brow=('cfc7b8',20,(6,12),(1,1.6),-6,.6),rest={'eyebrows-left-inner-up':1.2,'eyebrows-right-inner-up':1.2,'mouth-corner-puller':.15},lean=.34,hs=1.34)
    q('bruno',1.,.55,1.,.75,.9,2.02,'sq1. hh.7 hv-.2 es-.8 et-.2 nw.9 no.6 nh-.4 mw.4 ll.5 cw1. cp.5 rs-.4','brown','tee',('3a3d44','2c2a30','3a3d44','3a3d44','1a1a1c'),('buzz','1a1412'),dict(neck=.75,nkg=1.35,au=1.1,al=1.25,ag=1.25,cl=1.35,tor=1.2,lu=.9,ll=.82),.62,arm='wide',wash=('a0604a',.16),race='african',iris='2c1c14',lines=[([(420,420),(470,404),(520,420)],7,.9,'belly'),([(610,560),(650,600),(640,650)],5,.7,'belly')],hs=1.08,key=TOP,brow=('120c0c',60,(8,14),(1.8,3),6,1))
    q('silas',1.,.88,.3,.3,.6,1.80,'hv.5 rc.4 es-.2 eb.6 nh.7 nv.6 mw.1 cv-.6 cb.6 rs.6','tan','shirt',('c9b98c','6a5b40','c9b98c','c9b98c','4a3422'),('long','d3c9ac',8.2,1.5,.9),dict(neck=1.2,al=1.35,cl=.78),1.1,hat=('fedora','c9ab62'),beard=('full','d8cfb4',1.9),wash=('c8a452',.26),iris='6a7a4a',brow=('cfc4a6',60,(14,30),(1.4,3),0,.4),key=TOP)
    q('nora',0.,.55,.35,.3,.45,1.64,'tr.6 hh.3 es-.1 et-.5 nw.2 mw-.2 ul-.4 cw.7 cb.4','olive','parka',('4a4038','2a2a30','7a2a2a','2e2824','1a1614'),('mop','17131a',7.75,1.1),dict(neck=1.05,al=1.45,cl=.95,lu=.85),.62,wash=('8f7a50',.2),iris='3a2c1c',brow=('17131a',80,(9,18),(1.6,3),7,.9),rest={'eyebrows-left-down':1.,'eyebrows-right-down':1.,'eye-*-opened-up':.5},tint={'5f4a5e':1.8},key=LOW,arm='hug')
    q('viktor',1.,.82,.15,.2,.8,1.96,'hv.9 hh-.6 ov.5 es-.4 et-.2 ep-.6 nv.9 nh.5 nw-.5 mw-.4 ul-.7 ch.6','ash','dbl',('5c4a38','3f3328','d8d0b8','2f4a44','1e1612'),('side','b9b2a4',8.1),dict(neck=1.5,nkg=.68,au=1.2,al=1.5,ag=.7,cl=.62,lu=1.05,ll=1.1),1.,arm='clasp',glass=('b59a5a',0),wash=('a08a60',.2),beard=('goatee','b9b2a4',.8),iris='6f7f86',curl=.12)
    q('gus',1.,.72,.75,.7,.5,1.78,'sq.6 hh.5 es-.6 eb.9 no.9 nw.4 mw.3 cv.3 cw.8','red','overalls',('4a4636','4a4636','7a6a50','7a6a50','1c1510'),('side','6f675a',7.95),dict(neck=.8,nkg=1.1,al=1.4,ag=1.15,cl=1.05,lu=.82,ll=.78),1.,arm='wide',hat=('news','4a4238'),beard=('full','7f776a',.7),wash=('8a7a50',.28),pat=[(3,'grime',0,'2a1f14',.8),(4,'grime',0,'2a1f14',.6)],iris='5a6a6a',rest={'eyebrows-left-down':.6,'eyebrows-right-down':.6},key=RT)
    q('mavis',0.,.74,.2,.95,.3,1.55,'rd1. hh.7 ft.8 es.4 et-.3 no.4 np.6 mw.3 cv1. ch-.8 nd1.','red','dress',('b9608a','b9608a','b9608a','b9608a','7a2a4a'),('perm','a898b4',7.85,.42),dict(neck=.65,nkg=1.05,au=.9,al=.98,ag=1.1,cl=.8,lu=.7,ll=.68,tor=1.1),.75,arm='chest',wash=('cf7aa0',.24),lip='b02848',iris='4f7f9a',rest={'mouth-corner-puller':1.2,'eyebrows-left-up':1.,'eyebrows-right-up':1.,'eye-*-opened-up':.4},pat=[(3,'floral',1.8,'e8d0a0',.8)],teeth='d9cfae')
    q('theo',1.,.5,.25,.2,.6,1.80,'ov.6 hv.3 es.6 et.2 nw.3 mw.5 ch-.2 rs.4','brown','jumper',('4f6e3e','4a4038','4f6e3e','4f6e3e','5a3a22'),('curls','1c1412',8.05,.7),dict(neck=1.45,nkg=.7,al=1.4,ag=.68,cl=.68),.4,arm='chest',glass=('1a1612',0),wash=('8aa050',.2),race='african',iris='2c1c14',rest={'mouth-corner-puller':.7,'eyebrows-left-up':.8,'eyebrows-right-up':.8},brow=('140e0c',60,(8,15),(1.6,2.6),0,1),teeth='e0d9c0')
    q('olga',0.,.84,.6,.85,.35,1.58,'sq.7 hh.6 es-.5 et.2 no.7 nw.3 mw.1 ul-.7 cv.5 cb.5 cw.7 nd.6','pink','robe',('5a3f34','5a3f34','7a2f2c','8a3a30','2a1c16'),None,dict(neck=.8,al=1.25,ag=1.05,cl=.95,lu=.75,ll=.72),1.12,arm='clasp',hat=('hood','8f3a34'),wash=('b05a40',.22),iris='6a8494',brow=('8a7a68',30,(8,16),(1.2,2.2),0,.7),pat=[(12,'floral',2.6,'d8b46a',.8)],curl=.6)
    q('hank',1.,.62,.55,.9,.6,1.84,'rc.5 hh.4 ft.4 es-.4 eb.5 nw.4 no.4 mw.2 cv.5 ch.4','red','shirt',('8a2f28','3a4458','8a2f28','8a2f28','4a3020'),('long','7a5a3a',8.0,1.3,.8),dict(neck=.8,nkg=1.15,al=1.25,ag=1.1,cl=1.,tor=1.12,lu=.82,ll=.8),.8,arm='wide',hat=('cap','4d6b3c','d0c8a8'),beard=('stache','8a6a46',1.),wash=('c0502e',.2),stub=2200,pat=[(3,'plaid',.8,'14100f',.75)],iris='6a8a94')
    q('petra',0.,.52,.25,.25,.6,1.76,'hv.4 dm.5 es.9 et.3 nw-.7 nv.3 mw-.3 ll.5 cw-.7 cb.6','pale','dress',('cfcabb','cfcabb','cfcabb','cfcabb','d8d3c5'),('long','15110f',8.15,3.0,.6),dict(neck=1.6,nkg=.64,al=1.4,ag=.64,cl=.72,lu=1.,ll=.98),.4,wash=('a9b8b4',.34),lip='7a2a32',iris='4a5a5a',pupil=.55,pat=[(3,'grime',0,'5a4a3a',.6)],lines=[([(450,500),(452,560),(444,620),(450,680)],6,.95,'in'),([(486,500),(492,570),(484,640)],5,.9,'in'),([(660,510),(664,590),(656,660),(662,720)],6,.95,'in'),([(700,512),(708,570)],5,.9,'in')],rest={'eyebrows-left-inner-up':1.},arm='clasp')
    q('samuel',1.,.86,.3,.4,.6,1.82,'ov.5 hv.4 nw.7 no.4 mw.5 ll.6 ul.3 cb.5 cv-.3 ch.3','deep','suit',('6a6a62','55554e','d3ccb4','3a2f4a','1a1614'),('afro','b9b4aa',8.15,.16),dict(neck=1.2,nkg=.85,al=1.35,cl=.85),1.,arm='clasp',glass=('0c0a0c',1),beard=('full','c2bdb2',.32),wash=('9a8a6a',.18),race='african',iris='6a6a6a',rest={'mouth-corner-puller':.5},key=RT,teeth='d9d0b2')
    q('rita',0.,.6,.35,.45,.5,1.69,'iv.6 hh.2 es.4 et.2 nh.3 np.4 mw.7 ll.5 cb.5 cw-.3','tan','skirt',('cf7f86','cf7f86','ece2cc','cf7f86','d8d0c0'),('bun','b0381e',(.78,.95,.78)),dict(neck=1.25,nkg=.75,al=1.25,cl=.76),.72,arm='chest',wash=('d07a6a',.22),lip='c02a2a',iris='4a7a5a',rest={'mouth-corner-puller':.7,'eyebrows-left-up':.9},brow=('7a2a16',36,(8,16),(1.4,2.2),-10,.9))
    q('jasper',1.,.56,.25,.25,.6,1.84,'iv.9 hv.4 es.3 et-.2 nh.5 nw-.5 np-.6 mw.6 ul-.6 cp.8 cw-.7 cb.7','pale','dbl',('4a2a5a','2a1a34','d8d0c0','c0a030','141016'),('slick','0f0c12',8.12),dict(neck=1.3,nkg=.72,al=1.45,cl=.8,ag=.76),.8,arm='chest',beard=('goatee','0f0c12',.6),wash=('8a62b0',.32),iris='8aa03a',rest={'mouth-corner-puller':.9,'eyebrows-left-up':1.3,'eyebrows-right-down':.4},curl=.08,key=LOW,teeth='e2dcc6')
    q('edith',0.,.9,.15,.15,.5,1.67,'hv.6 hh-.5 es-.2 et-.5 nw-.7 nv.7 np-.4 mw-1. ul-.8 cv-.6 ch-.5','sallow','cardi',('4a6a5a','4a4438','cfc6aa','4a6a5a','2a2018'),('bun','8f887a',(.40,.36,.42)),dict(neck=1.65,nkg=.62,al=1.3,ag=.64,cl=.54),1.05,arm='prayer',glass=('5a2a2a',0),wash=('7fa08a',.28),iris='5a6a5a',brow=('8f887a',26,(8,14),(1,1.8),-8,.8),rest={'mouth-pursing':.5,'eyebrows-left-up':.6,'eyebrows-right-up':.6},lean=.26)
    q('karl',1.,.63,.75,.55,.7,1.88,'rc.8 hv.3 es-.5 nh.6 nv.3 no.3 mw.2 cw.7 ch.5 cb.3','tan','coverall',('3a3a34','3a3a34','3a3a34','3a3a34','14120f'),('buzz','5a5046'),dict(neck=1.,nkg=1.05,al=1.3,cl=1.05,tor=1.08),.9,beard=('tache','5a4a3a',1.2),wash=('c87a3a',.26),pat=[(3,'band',0,'d8cf6a',.95),(3,'grime',0,'0f0d0c',.6),(1,'soot',0,'14100f',.75)],iris='7a93a0',stub=1200,rest={'eyebrows-left-down':.5,'eyebrows-right-down':.5},key=LOW)
    q('mina',0.,.52,.2,.2,.4,1.60,'rd.5 es1. et.2 eb1. nw-.3 np.3 mw-.5 ch-.7','grey','jumper',('8a4a4a','33333a','8a4a4a','8a4a4a','2a2a2c'),('mop','3a2620',8.1,1.25),dict(neck=1.2,nkg=.7,al=1.55,ag=.72,cl=.6,lu=.86,ll=.82),.62,arm='hug',wash=('9a6a7a',.26),iris='6a5a4a',pupil=.55,white='c9a898',tint={'5f4a5e':2.4,'B76F62':1.6},rest={'eye-*-opened-up':1.,'eyebrows-left-inner-up':.7,'eyebrows-right-up':.4},key=LOW,curl=.7)
    q('roland',1.,.74,.3,.9,.5,1.74,'rd.6 ft.8 hh.5 es-.6 et-.4 no.6 np.3 mw.1 ll.9 cv.9 ch-.2 cw.8 nd1.','red','suit',('2c3348','2c3348','e4ddc8','a02a28','16120f'),('sides','a39a88'),dict(neck=.62,nkg=1.2,al=1.08,ag=1.,cl=.9,tor=1.14,lu=.76,ll=.72),.8,arm='back',wash=('c06a5a',.16),iris='6a7a8a',rest={'eyebrows-left-down':.7,'eyebrows-right-down':.7,'mouth-corner-puller':.1},tint={'B76F62':2.4},head=[((1,0,0),-.10)])
    q('tilda',0.,.7,.2,.15,.6,1.76,'hv.7 hh-.4 es.2 eb.7 nh.7 nv.5 mw-.1 ul-.6 cv-.9 cb.9 ch.3','pale','parka',('6a4a5a','3a3440','a89a8a','4a3440','2a2024'),('long','c2b48c',8.1,3.2,.8),dict(neck=1.4,nkg=.68,al=1.35,ag=.7,cl=.7),1.,wash=('a890b0',.24),iris='8aa0b4',hollow=.08,rest={'eyebrows-left-inner-up':.8,'eyebrows-right-inner-up':.8},arm='clasp',key=RT)
    q('axel',1.,.54,.85,.4,.6,1.82,'dm.5 hv.2 es-.4 ep-.5 nh.8 no.3 mw.3 cb.8 cv-.6 cw.5','ash','coverall',('8f8a78','8f8a78','8f8a78','8f8a78','1c1a18'),('buzz','4a3a2c'),dict(neck=1.1,nkg=1.1,al=1.3,cl=1.05,ag=1.05),.72,arm='back',wash=('93a08a',.3),iris='9ab0b8',stub=1500,lines=[([(446,930),(470,960),(500,940),(530,980),(560,950)],7,.95,'flat'),([(640,940),(610,980),(650,1010)],7,.95,'flat'),([(700,560),(702,574)],6,.95,'flat')],pat=[(3,'number',0,'1c1a18',.9)],key=TOP)
    q('bea',0.,.88,.2,.55,.3,1.56,'ov.4 hh.3 es.4 et-.6 np-.7 nv.6 nh.7 mw.1 ul-.7 ch-.9 cp-.6 nd.7','pink','gown',('a8706a','a8706a','d8cdb4','7a4440','8a5a5a'),('perm','bdb8ae',7.9,.32),dict(neck=1.5,nkg=.72,al=1.15,cl=.68,lu=.78,ll=.74),1.05,arm='chest',glass=('3a5a7a',0),wash=('c08a78',.18),iris='5a7a9a',lean=.36,pat=[(3,'quilt',1.4,'6a3a38',.5)],rest={'eyebrows-left-up':1.,'eyebrows-right-up':1.})
    q('walt',1.,.94,.2,.2,.6,1.79,'hv.4 rc.4 es-.2 eb.9 no.5 nv.5 np-.4 mw.1 cv-.6 rs1. rw.6 ch.3','pink','shirt',('6f7f90','333a48','6f7f90','6f7f90','2a2018'),('sides','d8d3c8'),dict(neck=1.45,nkg=.7,al=1.35,ag=.7,cl=.7),1.12,hat=('news','333a48'),beard=('tache','e0dbce',1.1),wash=('8f9fae',.24),iris='7f9ab0',brow=('dcd6c8',60,(14,28),(1.4,2.8),0,.4),pat=[(3,'strap',0,'4a3424',.9)],lean=.24)
    q('clara',0.,.55,.2,.15,.8,1.88,'hv.7 ov.8 hh-.5 es.3 et.2 nw-.6 nv.8 mw-.3 ul.2 cw-.5','ash','dress',('1d1c24','1d1c24','1d1c24','1d1c24','121014'),('slick','241816',8.1),dict(neck=2.0,nkg=.58,al=1.6,au=1.2,ag=.62,cl=.7,lu=1.05,ll=1.02,bones=[('finger2-1.*',1.35),('finger3-1.*',1.4),('finger4-1.*',1.35)]),.4,arm='clasp',wash=('7f86a8',.34),lip='5a2a34',iris='5a6a8a',head=[((0,0,1),.20)],curl=.15,brow=('241816',44,(8,15),(1.2,2),-4,1),key=RT)
    q('igor',1.,.66,.7,.95,.45,1.75,'sq.6 hh.6 ft.6 es-.7 et-.4 nw.6 no.7 mw.2 ll.5 cv.7 cw1. nd.8','olive','overalls',('35506a','35506a','8a8470','8a8470','2a1e16'),('bald',),dict(neck=.62,nkg=1.25,al=1.2,ag=1.2,cl=1.05,tor=1.14,lu=.76,ll=.74),.82,arm='wide',beard=('full','1a1412',.75),wash=('8a9a6a',.2),pat=[(3,'grime',0,'14120f',.6),(4,'grime',0,'2a2418',.6)],brow=('140f0e',100,(12,24),(2,3.6),8,.9),iris='3a3020',key=RT)
    q('sonia',0.,.78,.2,.4,.6,1.74,'hv.2 iv.6 es.5 et.2 nw-.6 np.6 mw.6 ul.7 ll.7 cb1. cv-.4 cw-.4','tan','gown',('b08a4a','b08a4a','2a1a1a','5a1a24','1a1012'),('long','d6b45a',8.12,2.6,1.),dict(neck=1.45,nkg=.7,al=1.3,ag=.72,cl=.78),1.,arm='chest',wash=('d8a050',.2),lip='a81828',iris='3a7a8a',brow=('5a3a1a',30,(10,18),(1.4,2.2),-16,1),pat=[(3,'spots',1.,'2a1810',.85)],rest={'eyebrows-left-up':1.4,'eyebrows-right-up':1.4,'mouth-corner-puller':.7},teeth='ece6d2',lines=[([(446,444),(420,436),(400,420)],7,.95,'in'),([(708,470),(736,462),(756,448)],7,.95,'in')])
    q('dot',0.,1.,.1,.12,.1,1.32,'rd.6 hv-.4 es.7 et.2 eb.6 no.2 np-.4 mw.2 ul-1. ll-.7 cv.3 ch-.9 nd.3 rs.8','pink','robe',('6a7a94','6a7a94','c9c2b4','b8b0a8','3a2a2a'),('perm','f0ece2',8.0,.36),dict(neck=.8,nkg=.70,au=.9,al=1.05,ag=.62,cl=.52,lu=.66,ll=.62),1.15,arm='clasp',wash=('b0b4cc',.2),iris='7fa8c8',hs=1.5,lean=.36,rest={'mouth-corner-puller':1.,'eyebrows-left-up':.7,'eyebrows-right-up':.7},brow=('d8d2c4',16,(6,12),(1,1.6),-6,.6),teeth='8f7f5a')
    q('jonas',1.,.5,.3,.3,.6,1.80,'hv.4 rc.4 es.6 et.3 nv.4 mw.7 ll.7 ul.5 ch.4 rw.6','pale','jumper',('6a2f2a','2f3138','6a2f2a','6a2f2a','2a1c14'),('mop','5a4226',7.95,.75),dict(neck=1.7,nkg=.66,al=1.4,ag=.72,cl=.66),.5,arm='mouth',wash=('a04a40',.2),iris='4a6a5a',rest={'eye-*-opened-up':1.,'eyebrows-left-inner-up':1.,'eyebrows-right-inner-up':1.},curl=.05)
    q('renata',0.,.6,.3,.3,.5,1.68,'ov.5 hh.2 es-.1 nw.1 mw.1 cb.6 cw-.2','sallow','dbl',('4a5a4e','3a463e','ddd6c2','8a2f2a','1a1614'),('bob','0f0d10',7.8),dict(neck=1.3,nkg=.74,al=1.25,cl=.72),.6,arm='clasp',race='asian',wash=('7a9a86',.3),lip='8a3434',iris='2a1c14',brow=('17121a',40,(8,15),(1.2,2),0,1))
    q('hugo',1.,.7,.7,.65,.7,1.92,'rc.6 hv.3 es-.6 ep-.6 nh.7 no.5 mw.1 cb.6 cw.5','red','parka',('5a4428','3a3a2c','6a2a20','8a7450','20180f'),('long','3f2c1c',8.0,1.8,.7),dict(neck=.95,nkg=1.05,al=1.35,ag=1.05,cl=1.1,tor=1.08),.95,arm='down',hat=('beanie','5a5a34','6a6a44'),beard=('full','3f2c1c',2.3),wash=('9a7a3a',.26),iris='8a9a6a',brow=('2a1c12',90,(14,28),(1.8,3.4),4,.6),key=TOP)
    # the four of you. nobody special. people who live here
    q('p1',1.,.45,.35,.45,.6,1.78,'ov.4 es.2 no.3 nw.2 mw-.2 cw.2','tan','parka',('33425e','4a3f38','a8402e','2a3650','241c16'),('side','4a3322',7.95),dict(neck=1.2,nkg=.85,al=1.28,cl=.85),.55,arm='down',wash=('8a7a5a',.2),iris='5a6a6a',rest={'eyebrows-left-inner-up':.6,'eyebrows-right-inner-up':.6})
    q('p2',0.,.45,.35,.4,.55,1.70,'rd.4 es.3 nw-.2 mw.2 ch-.2','olive','jumper',('b0562a','3a4450','e0d4b4','b0562a','2c2018'),('bob','1f1714',7.95),dict(neck=1.3,nkg=.75,al=1.25,cl=.75),.45,arm='down',wash=('a8824a',.2),iris='4a3a2a',rest={'eyebrows-left-up':.4,'eyebrows-right-up':.4})
    q('p3',1.,.45,.5,.55,.65,1.84,'sq.4 hv.3 no.3 mw.4 cw.4','dark','shirt',('4f7a4a','3b3a3e','d0c49a','4f7a4a','211a14'),('buzz','1a1410'),dict(neck=1.05,al=1.28,cl=.95),.55,arm='down',hat=('beanie','c08a30','8f6420'),pat=[(3,'plaid',1.,'e0d090',.5)],wash=('8a6a3a',.16),iris='3a2a1c',key=TOP)
    q('p4',0.,.5,.3,.45,.5,1.74,'ov.6 hv.2 es.3 nh.3 mw-.1','pale','cardi',('6f4f86','2f3440','d9cfb4','6f4f86','2c2430'),('mop','a8522a',7.9,.6),dict(neck=1.4,nkg=.72,al=1.3,cl=.7),.45,arm='down',glass=('2a1c18',0),wash=('b89aa8',.18),iris='6a8a7a',rest={'eyebrows-left-inner-up':.5,'eyebrows-right-inner-up':.5})
    q('soldier',1.,.55,.6,.45,.7,1.90,'hv.2 es-.2 cw.4','olive','parka',('4f5238','3c3f2c','5d5c40','60623f','14110d'),None,dict(neck=1.1,nkg=1.05,cl=1.05,ag=1.05,al=1.3,tor=1.08),.05,hat=('cap','4a4e34','80836a'),wash=('6f7a52',.24),glass=('0a0c0b',2),key=TOP,brow=('15140f',2,(2,3),(.5,1),0,1));X['soldier']['mask']=1
    # the ones who have an appointment
    q('pale',1.,.5,.72,.52,.95,2.36,'hv.45 hh-.1 iv.3 es-.35 et.3 ep-.4 eb.8 no-.2 nv.3 nw.1 mw1.5 ul-1. ll-.8 cv-.3 cb.8 ch.6 cw.5 rs.2','chalk','bare',('b9bcb6','17171b','b9bcb6','b9bcb6','0b0b0c'),('side','0d0c0e',8.0),dict(neck=1.25,nkg=1.25,au=1.3,al=1.7,ag=1.12,cl=1.38,tor=1.22,lu=1.0,ll=1.1,bones=[('finger2-1.*',1.6),('finger3-1.*',1.7),('finger4-1.*',1.6)]),.95,arm='clasp',wash=('7f96a0',.36),brow=('17151a',44,(10,20),(1.2,2.2),-6,.7),iris='0c0d0f',pupil=.8,white='b8b4a0',lip='6a4a48',rest={'mouth-corner-puller':1.75,'mouth-parling':1.1,'mouth-upward-retraction':.5,'mouth-open':.16,'eye-*-closure':.12,'eyebrows-left-up':.5,'eyebrows-right-up':.5},teeth='e4dfc8',hs=1.2,curl=.05,lean=.20,shrug=-.16,head=[((1,0,0),.10)],key=LOW,moles=(),tint={'B76F62':.3,'5f4a5e':2.4},hollow=.05)
    q('palew',1.,.5,.72,.52,.95,2.36,'hv.45 hh-.1 iv.3 es-.35 et.3 ep-.4 eb.8 no-.2 nv.3 nw.1 mw1.5 ul-1. ll-.8 cv-.3 cb.8 ch.6 cw.5 rs.2','chalk','bare',('b9bcb6','17171b','b9bcb6','b9bcb6','0b0b0c'),('side','0d0c0e',8.0),dict(neck=1.25,nkg=1.25,au=1.3,al=1.7,ag=1.12,cl=1.38,tor=1.22,lu=1.0,ll=1.1,bones=[('finger2-1.*',1.6),('finger3-1.*',1.7),('finger4-1.*',1.6)]),.95,arm='clasp',wash=('7f96a0',.36),brow=('17151a',44,(10,20),(1.2,2.2),-6,.7),iris='0c0d0f',pupil=.8,white='b8b4a0',lip='6a4a48',rest={'mouth-corner-puller':1.75,'mouth-parling':1.1,'mouth-upward-retraction':.5,'mouth-open':.16,'eye-*-closure':.12,'eyebrows-left-up':.5,'eyebrows-right-up':.5},teeth='e4dfc8',hs=1.2,curl=.05,lean=.20,shrug=-.16,head=[((1,0,0),.10)],key=LOW,moles=(),hat=('news','333a48'),tint={'B76F62':.3,'5f4a5e':2.4},hollow=.05)
    q('prophet',1.,.8,.15,.12,.8,1.9,'hv.8 hh.2 ov.6 es.2 eb.6 nh.6 nv.5 mw-.2 ul-.6 cv-.9 cb.9 ch.3 rs.6','ash','robe',('5f4c30','5f4c30','c9b98c','4a3820','3a2a1c'),('bald',),dict(neck=1.6,nkg=.66,al=1.5,ag=.62,cl=.66),1.,arm='prayer',wash=('b08a50',.24),brow=('b8ae98',10,(6,10),(.8,1.4),0,.4),iris='c9ccc4',pupil=.02,white='d2cfc0',cran=.45,rest={'eyebrows-left-up':1.1,'eyebrows-right-up':1.1,'mouth-open':.12},hollow=.07,pat=[(3,'grime',0,'2a1f14',.6)],key=TOP,curl=.12,head=[((1,0,0),-.10)])
    q('nell',0.,.21,.3,.45,.5,1.24,'rd.5 es.1 et-.3 ep-.5 nu.3 nw.3 mw-.1 cv.2 eb.3','pallid','tee',('b9a05c','39465e','b9a05c','b9a05c','3a2a22'),('long','17131a',7.98,3.7,.4),dict(neck=1.15,nkg=.8,au=1.,al=1.12,cl=.72),.1,arm='down',wash=('8a7f9c',.30),iris='2c2a34',pupil=.5,rest={'mouth-depression':.6,'eyebrows-left-down':.9,'eyebrows-right-down':.9},brow=('1a1418',46,(8,15),(1.6,2.6),0,.9),hs=1.3,head=[((1,0,0),.16)])
    q('robin',0.,.36,.2,.35,.5,1.62,'ov.4 es-.2 et-.2 nw-.2 mw.1 ll.3 ch-.2 cv-.2 np.2','sallow','jumper',('6e2a38','3a4560','6e2a38','6e2a38','2a1f1a'),('ring','a85426',3.9),dict(neck=1.25,nkg=.75,al=1.25,cl=.75),.25,arm='down',hat=('beanie','1f5560','2f6a72'),wash=('a07a50',.2),iris='4a5a4a',pupil=.5,rest={'eye-left-closure':.28,'eye-right-closure':.28},brow=('7a4426',46,(8,15),(1.4,2.4),0,.85),hs=1.12,pat=[(3,'strap',0,'2c4a78',1.)],moles=((610,600,2,'8a4a2a'),(488,604,2,'8a4a2a'),(640,612,2,'8a4a2a')))
    q('fenn',0.,.9,.2,.4,.4,1.6,'ov.4 hv.3 es.3 eb.8 no.4 nh.4 mw.2 ul-.7 cv-.3 ch-.4 nd.4','sallow','cardi',('6a5a3e','3e3a34','b8a888','6a5a3e','2a2018'),('wild','a09a8c',8.3),dict(neck=1.1,nkg=.78,al=1.25,ag=.75,cl=.66,lu=.8,ll=.76),1.1,arm='hug',wash=('9a8a5a',.24),iris='8a9a4a',brow=('8f887a',44,(10,22),(1.2,2.4),-3,.4),pat=[(3,'grime',0,'2a2018',.45)],rest={'eyebrows-left-up':.6,'eye-*-opened-up':.4},lean=.3,key=RT)
    q('coat',1.,.6,.4,1.,.7,2.06,'hv.4 hh.3 rc.4 es-.3 eb1. no.4 nw.3 mw.5 ul-.4 cv.3 ch.3','ice','parka',('23262b','1b1c20','4a4438','3a3c40','121110'),('side','1c1a1a',8.0),dict(neck=.7,nkg=1.2,au=1.1,al=1.3,ag=1.3,cl=1.25,tor=1.5,lu=.8,ll=.75),.75,arm='hug',hat=('hood','2b2e34'),wash=('6f8a9c',.34),lip='5a6a7a',iris='2a3a44',pupil=.6,rest={'mouth-corner-puller':.25,'eyebrows-left-inner-up':.7,'eyebrows-right-inner-up':.7},hs=1.05,key=LOW)
    q('mush',1.,.76,.25,.3,.5,1.72,'ov.4 hh.2 es.3 et.3 no.8 nw.5 np-.3 mw.6 cv.3 ch-.3 rs.8','green','tunic',('5e5236','3f3a2a','8f8260','4a3f28','2a2018'),('wild','6a6048',8.0),dict(neck=1.2,nkg=.74,al=1.45,ag=.72,cl=.68,lu=.8,ll=.78),1.05,arm='clasp',hat=('cloche','7a2f22','c9b48a'),beard=('full','7a7052',1.3),wash=('7f8a4a',.28),iris='6a7a2a',pupil=.75,rest={'mouth-corner-puller':1.2,'eyebrows-left-up':.8,'eye-*-opened-up':.5},pat=[(3,'grime',0,'1f1a10',.7)],teeth='9a8a5a',lean=.3)
    q('faith',0.,.5,.3,.35,.55,1.68,'ov.5 es.4 et.2 nu.2 mw.5 cv.2','burnt','robe',('d4cfbc','d4cfbc','c9a24a','c9c3ae','8a7a5a'),('long','c9a45a',8.05,2.4,.3),dict(neck=1.35,nkg=.72,al=1.3,cl=.74),.55,arm='prayer',wash=('d8a060',.2),iris='7f9ab0',pupil=.18,lip='8a3a30',rest={'mouth-corner-puller':1.2,'eyebrows-left-up':.8,'eyebrows-right-up':.8,'eye-*-opened-up':.5},teeth='e6dfc8',key=TOP)
    q('joel',1.,.55,.45,.4,.65,1.84,'rc.4 hv.3 es.1 et.3 no.3 mw.6 cw.3 rs.4','burnt','robe',('cfc9b5','cfc9b5','c9a24a','c4bda6','8a7a5a'),('buzz','8a6a3a'),dict(neck=1.3,nkg=.85,al=1.35,cl=.85),.65,arm='prayer',wash=('d8a060',.2),iris='6a8a9a',pupil=.18,rest={'mouth-corner-puller':1.1,'eyebrows-left-up':.7,'eyebrows-right-up':.7},teeth='e6dfc8',key=TOP,head=[((0,0,1),.12)])
    q('noon',1.,.74,.4,.35,.8,1.98,'hv.6 rc.5 es.1 et-.2 nh.6 nv.4 mw.8 ul-.6 cb.9 cv-.5 ch.5 cw.3','scorch','robe',('e4dcc4','e4dcc4','b8862a','b8862a','8a6a3a'),('long','e8e0cc',8.15,1.6,.3),dict(neck=1.4,nkg=.8,al=1.5,cl=.95),1.1,arm='wide',beard=('goatee','e8e0cc',1.1),wash=('e0a048',.26),iris='a8c0cc',pupil=.08,brow=('e8e0cc',40,(10,22),(1.2,2.4),0,.5),rest={'mouth-corner-puller':1.,'eyebrows-left-up':.9,'eyebrows-right-up':.9},teeth='efe8d2',key=TOP,curl=.1)
    q('ministry',1.,.6,.4,.6,.7,1.9,'hv.2 cw.3','grey','coverall',('ab6230','ab6230','c07a42','7a3f1c','15140f'),None,dict(neck=.9,nkg=1.2,cl=1.1,ag=1.2,al=1.32,tor=1.16),.05,arm='clasp',hat=('hood','ab6230','23262a'),wash=('a06a40',.16),key=(-.42,.62,.66),brow=('15140f',2,(2,3),(.5,1),0,1),bits=[*GAS(),tin((-.95,4.2,-1.05),.10,3.6,(-.10,1,-.02),14,'spine01')],own={13:'33393d',19:'8fa0a2',20:'a9b0a8',14:'1c1e20'},pat=[(3,'belt',0,'2c332c',.95),(3,'strap',0,'59655f',.95)]);X['ministry']['rubber']=1
    q('ellis',1.,.56,.3,.25,.5,1.78,'ov.4 hv.3 es.2 et.2 eb.9 no.2 nv.3 mw-.1 ul-.4 cb.5 cv-.3','drown','parka',('8a7a26','4a4a2a','8a7a26','7a6c22','2a2a1c'),('bun','15120f',(.30,.34,.30)),dict(neck=1.15,nkg=.82,al=1.35,cl=1.05,ag=1.05,tor=.96),.75,arm='down',wash=('6f8a4a',.22),iris='2a2420',pupil=.45,white='cfcfc6',lip='6a5a78',brow=('15120f',60,(8,16),(1.4,2.6),4,.9),rest={'eye-*-opened-up':.8,'eyebrows-left-inner-up':.4,'eyebrows-right-inner-up':.4},pat=[(3,'strap',0,'4a7030',1.)],own={13:'2f5a34'},key=TOP);X['ellis']['rubber']=1
    for k_ in('nell','robin'):X[k_]['stub']=0;X[k_]['tint']={**X[k_].get('tint',{}),'777052':.12} # no beard on a child
# ---- marks on the cloth
def stain(s,T,i,x,y,L):
    h,w,u=s.h,s.w,s.u;r=s.M['rest'];n1=noise(h,w,70*u+4,17);j=noise(h,w,30*u+3,18)*.05;X_=r[...,0];Y=r[...,1]
    for a,kind,f,c,am in s.X.get('pat') or ():
        m=i==a
        if not m.any():continue
        ca=np.arctan2(X_,r[...,2]+.2)*1.6
        if kind=='stripev':k=np.sin((ca+j)*f)>.45
        elif kind=='stripeh':k=np.abs((Y+j)%f-f/2)<.12
        elif kind=='plaid':k=.55*(np.abs((ca+j)%f-f/2)<f*.17)+.55*(np.abs((Y+j)%f-f/2)<f*.17)+.3*(np.abs((Y+j+f*.3)%f-f/2)<f*.04)
        elif kind=='quilt':k=(np.abs((ca+Y)%f-f/2)<.05)|(np.abs((ca-Y)%f-f/2)<.05)
        elif kind=='band':k=(np.abs(Y-3.1)<.17)|(np.abs(Y-2.4)<.17)|(np.abs(Y+5.)<.2)|((np.abs(X_)>2.1)&(np.abs(Y-2.6)<.16))
        elif kind=='spots':q=noise(h,w,15*u+2,71);k=(q>.10)&(q<.27)
        elif kind=='floral':
            gx=(ca*f+.5*(np.floor(Y*f)%2));gy=Y*f;dx=gx-np.round(gx)+j;dy=gy-np.round(gy)+j;d=np.hypot(dx,dy);an=np.arctan2(dy,dx);k=(d<.24+.10*np.cos(an*5))&(d>.07)
        elif kind=='grime':k=np.clip(sm(n1+.5*noise(h,w,20*u+3,19)-.04*Y,.05,.4),0,1)
        elif kind=='wet':q=np.clip(sm(n1+(4.8-y)*-.18+.1,0,.2),0,1)*m*am;T*=(1-q)[...,None];continue
        elif kind=='soot':k=np.clip(sm(noise(h,w,60*u+4,23)+.4*noise(h,w,14*u+2,24),.0,.35),0,1)
        elif kind=='belt':k=np.maximum(np.abs(Y-1.15)<.24,(np.abs(X_)<.05)&(np.abs((Y%.9)-.45)<.07)&(Y>1.6))
        elif kind=='strap':k=(np.abs(X_*1.0+(Y-3.4)*.55)<.16)
        elif kind=='number':
            k=np.zeros((h,w))
            for t,p in(('4',-.86),('1',-.52),('9',-.22)):
                g=np.zeros((60,44),'u1');cv2.putText(g,t,(4,52),2,1.9,255,5);gx=((X_-(p+.02)+.0)/.36*44);gy=((4.95-Y)/.55*60);o=(gx>=0)&(gx<43)&(gy>=0)&(gy<59)&(r[...,2]>.2);k[o]=np.maximum(k[o],g[gy[o].astype(int),gx[o].astype(int)]/255)
        k=(np.asarray(k,'f4')*m*am).clip(0,1);k=cv2.GaussianBlur(k,(0,0),.8*u+.2)[...,None];cc=hx(c)*(.35+.9*np.clip(L,0,1))[...,None];T[:]=T*(1-k)+cc*k
# ---- things on the face that aren't the face
def face(s,img,ink):
    u=s.u;r=np.random.RandomState(31);X_=s.X;b=X_.get('beard')
    if b and b[0] in('tache','stache','pencil'):
        c=strand(b[1]);k,le,n=dict(tache=(1.,1.,300),stache=(1.05,1.9,320),pencil=(.8,.30,150))[b[0]]
        for col,nn,w in((c[1][1],n//2,(3,5)),(c[3][1],n,(1.6,3)),(c[4][1],n//3,(1,2))):
            for j in range(nn):
                x=566+r.uniform(-88,88)*k;sg=np.sign(x-566) or 1;f=abs(x-566)/88
                if b[0]=='pencil' and f<.14:continue
                y=(752 if b[0]=='pencil' else 708)+f*20+r.rand()*(16 if b[0]=='pencil' else 44);l=r.uniform(40,70)*le*(1 if b[0]!='stache' else .55+.9*f)*b[2];g=sg*(8+(30 if b[0]!='stache' else 14)*f)
                for q in s.put([(x,y),(x+g*.45,y+l*.55),(x+g,y+l)],10,.09):ink.line(q,r.uniform(*w)*u,r.uniform(.7,1),'in')
            ink.on(img,col,.35)
    if X_.get('mask'): # two panes and a tin
        for r0,c0 in((92,'0b0d0c'),(74,'2a2e27'),(58,'0d100f')):
            for q in s.put([(566+r0*np.cos(t),742+r0*.92*np.sin(t)) for t in np.linspace(0,6.283,36)],60,.5):
                if len(q)>12:ink.fill(q)
            ink.on(img,c0,.8*u,.96)
        for j in range(-2,3):
            for q in s.put([(566+j*20,742-40),(566+j*20,742+40)],10,.5):ink.line(q,6*u,.9,'flat')
        ink.on(img,'4a5042',.6*u,.8)
        for q in s.put([(566-66*np.cos(t),742-60*np.sin(t)) for t in np.linspace(.5,1.7,12)],20,.5):ink.line(q,5*u,.9,'belly')
        ink.on(img,'a9b08e',.7*u,.8)
    g=X_.get('glass')
    if g:
        a=np.linspace(0,2*np.pi,40);E=[np.column_stack([cx+rx*(1.35 if g[1]==2 else 1)*np.cos(a),cy+ry*(1.45 if g[1]==2 else 1)*np.sign(np.sin(a))*np.abs(np.sin(a))**.8]) for cx,cy,rx,ry in((470,474,66,50),(680,490,64,50))]
        for e in E:
            P=s.put(e,60,.10)
            if g[1]:
                for q in P:
                    if len(q)>25:ink.fill(q)
                ink.on(img,g[0],1.2*u,.94)
            for q in P:ink.line(q+np.array([2,5])*u,5*u,.5,'flat')
            ink.on(img,'1a1114',2*u,.5)
            for q in P:ink.line(q,8*u,1,'flat')
            ink.on(img,g[0],.6*u)
            for q in P:ink.line(q[:len(q)//2]-np.array([1,2])*u,1.6*u,.8,'belly')
            ink.on(img,'d8ccb0',.4*u,.7)
            for q in s.put([(e[0,0]-95,e[0,1]-26),(e[0,0]-70,e[0,1]-34)],8,.1)+s.put([(e[0,0]-98,e[0,1]-8),(e[0,0]-76,e[0,1]-18)],8,.1):ink.line(q,5*u,.9,'in')
            ink.on(img,'f0ead2',.8*u,.55 if g[1] else .4)
        if g[1]==2:return
        for p in([(536,470),(566,462),(616,478)],[(404,468),(370,466),(330,474)],[(744,484),(790,474),(846,476)]):
            for q in s.put(p,20,.12):ink.line(q,7*u,1,'flat')
        ink.on(img,g[0],.6*u)
# ---- hair
def hair(s,img,tan,r):
    X_=s.X;H=X_['hair'];b_=X_.get('beard');k0=H[0];c=strand(H[1]) if len(H)>1 else None;hat='tol' and any(o[3]==12 for o in s.S.out);G=s.grow;S_=s.strand
    fr=H[2] if len(H)>2 and not isinstance(H[2],tuple) else 8.02;tol=.03 if hat else .12
    if k0=='sides':
        n=3000;p,N,b=s.scalp(n,front=9.5,side=7.3,back=6.6,tmp=.7);k=(b[:,1]<8.05)&(b[:,2]<.45);p,N,b=p[k],N[k],b[k];n=len(p);sg=np.sign(b[:,0])[:,None];d=np.concatenate([sg*.1,np.full((n,1),-.6),np.full((n,1),-1.)],1)
        for q,(m,w,a) in enumerate(((n//2,(4,7),(.8,1)),(n,(1.2,2.6),(.5,1)))):S_(img,G(p[:m],tan(N[:m],d[:m]+r.randn(m,3)*.15),r.uniform(.3,.7,m),8,.08,.05+.04*q,.6,.5),N[:m],w,c,a,q+1,tol=tol)
        q,N2,_=s.scalp(60,front=8.3,side=8.3,back=8.);S_(img,G(q,tan(N2,np.tile([.6,.1,-.5],(60,1))+r.randn(60,3)*.3),r.uniform(.3,.8,60),8,.03,.02,.6,1.),N2,(1,1.6),c,(.4,.8),5,tol=tol)
    elif k0=='buzz':
        p,N,b=s.scalp(9000,front=fr,side=7.35,back=6.4);S_(img,G(p,N*.4+r.randn(9000,3)*.5+[0,-.5,0],r.uniform(.05,.10,9000),3,0,0),N,(1.2,2.2),c,(.4,.8),1,1)
    elif k0=='side':
        n=4200;p,N,b=s.scalp(n,front=fr,side=7.4,back=6.6);o=b[:,0]>.32;d=np.where(o[:,None],np.array([.9,-.5,-.25]),np.array([-1,.0,-.28]))+np.where((b[:,2]<-.1)[:,None],np.array([0,-1.6,0]),0)
        for k,(m,w,a) in enumerate(((1700,(6,10),(.9,1)),(n,(1.3,3),(.6,1)))):S_(img,G(p[:m],tan(N[:m],d[:m]+r.randn(m,3)*.12),r.uniform(.5,1.2,m),10,.06,.05+.03*k,.6,.85),N[:m],w,c,a,k+1,tol=tol)
    elif k0=='slick':
        n=4600;p,N,b=s.scalp(n,front=fr,side=7.5,back=6.7);d=np.concatenate([b[:,:1]*.4,np.where(b[:,1:2]>8.6,.0,-.3),np.full((n,1),-1.)],1)+np.where((b[:,2]<-.3)[:,None],np.array([0,-1.4,.5]),0)
        for k,(m,w,a) in enumerate(((1900,(8,13),(.95,1)),(n,(1.2,2.8),(.6,1)))):S_(img,G(p[:m],tan(N[:m],d[:m]+r.randn(m,3)*.03),r.uniform(.7,1.5,m),12,.03,.03+.02*k,.45,1.),N[:m],w,c,a,k+1,tol=tol)
    elif k0=='ring': # corkscrews, out from under a hat and down past the shoulders. a lock is a rope of hairs all turning together
        b=BASE[:13380];V=s.S.V[:13380];N=vnorm(s.S.V,BODYF)[:13380];an=np.abs(np.arctan2(b[:,0],b[:,2]-.1));ok=np.where((b[:,1]>7.30)&(b[:,1]<7.85)&(an>1.12)&(np.hypot(b[:,0],b[:,2])>.55))[0];L0=84;R0=ok[r.choice(len(ok),L0)];per=44;n=60;t=np.linspace(0,1,n)
        cen=V.mean(0);RT_=V[R0];O=N[R0]*np.array([1,0,1]);O/=np.maximum(np.linalg.norm(O,axis=1,keepdims=True),1e-6);Ln=H[2]*r.uniform(.75,1.05,L0)
        for k,(m,w,a) in enumerate(((per//2,(5,9),(.95,1)),(per,(1.3,2.8),(.7,1)))):
            G_=[];NN=[]
            for l in range(L0):
                o=O[l];side=np.sign(o[0]) or 1;c0=RT_[l]+o*(.02+.34*np.clip(t*2.6,0,1)*(1-.45*t))[:,None]+np.array([0,-1,0])*(t*Ln[l])[:,None]+np.array([-side*.06,0,.75 if o[2]>-.35 else 0])*(np.clip(t*1.3,0,1)**1.2)[:,None]+np.array([side*.04,0,0])*np.sin(np.pi*np.clip(t*2.2,0,1))[:,None]-np.array([side*.62,0,0])*(np.clip(t*1.5-.45,0,1)*(l%3==0))[:,None];ph0=r.rand()*6.28;tr=Ln[l]*r.uniform(3.4,4.8);A=np.cross([0,1,0],o);rad=(.10+.09*np.sin(np.pi*np.clip(t*1.1,0,1)))*r.uniform(.8,1.25)
                for q in range(m):
                    ph=t*tr+ph0+(q/m)*1.5+r.randn()*.10;z=r.randn(3)*.022;G_.append(c0+z+(np.cos(ph)*rad)[:,None]*o+(np.sin(ph)*rad)[:,None]*A+np.array([0,1,0])*((q/m-.5)*.20));NN.append(o*np.cos(ph0+(q/m)*2.4)*.35+o*.5+np.array([0,.35,0])*(q/m)+r.randn(3)*.22)
            g=np.array(G_,'f4');S_(img,g,np.array(NN),w,c,a,k+1,tol=.6)
    elif k0 in('long','curtain'):
        L=H[3];st=H[4] if len(H)>4 else .5;n=3200;p,N,b=s.scalp(n,front=fr,side=7.45,back=6.7);sg=np.where(b[:,0]>.05,1,-1)[:,None];d=np.concatenate([sg*(.9 if k0=='long' else .55),np.full((n,1),-.7),np.where(b[:,2:]>.2,-.2 if k0=='long' else .35,-.5)],1);cl=r.randint(0,170,n);ct=r.randn(170,3)*.22
        for k,(m,w,a) in enumerate(((1700,(9,15),(.95,1)),(n,(1.4,3.4),(.65,1)))):
            g=G(p[:m],tan(N[:m],d[:m])+ct[cl[:m]]*.7,L*r.uniform(.8,1.1,m)+ct[cl[:m],0]*.5,22,.30,.06+.05*k,.5,.35)
            if st>.75:t=np.linspace(0,1,22);g=g+(np.sin(t*14+cl[:m][:,None]*.7)*t*.09*(st>.75))[...,None]*np.array([1,0,.4])
            S_(img,g,N[:m],w,c,a,k+1,tol=tol+.05)
        q,N2,b2=s.scalp(2600,front=9.5,side=7.5,back=6.7,seed=21,tmp=.9);kk=np.where((np.abs(b2[:,0])<.42)&((b2[:,2]<.15)|(b2[:,1]>8.75)))[0][:900];m=len(kk) # nobody's parting goes all the way down the back
        if m:S_(img,G(q[kk],tan(N2[kk],np.where((b2[kk,2]<.15)[:,None],np.array([0,-1,-.4]),np.array([.0,.1,-1.]))+r.randn(m,3)*.16),r.uniform(.5,1.1,m),10,.04,.07,.6,.8),N2[kk],(3,8),c,(.7,1),6,tol=tol)
        if k0=='curtain':
            q,N2,b2=s.scalp(1500,front=fr-.1,side=9.,back=9.,seed=12);kk=np.argsort(np.abs(b2[:,0]+.35))[:260];m=len(kk);S_(img,G(q[kk],np.tile([-.02,-1,.5],(m,1))+r.randn(m,3)*.07,r.uniform(2.,3.2,m),18,.22,.05,.6),N2[kk],(1.6,4),c,(.8,1),5,tol=.16)
    elif k0=='bob':
        n=4200;p,N,b=s.scalp(n,front=fr,side=7.4,back=6.7);f=b[:,2]>.35;d=np.where(f[:,None],np.array([0,-.8,.6])+b*[.5,0,0],np.concatenate([np.sign(b[:,:1])*.7,np.full((n,1),-1.),np.zeros((n,1))],1))
        P=s.S.V;top=p[:,1];lim=np.where(f,np.clip(top-(s.e[1]+.42),.3,9),np.clip(top-(s.e[1]-1.05),.3,9))
        for k,(m,w,a) in enumerate(((2100,(9,14),(.95,1)),(n,(1.4,3.2),(.65,1)))):S_(img,G(p[:m],tan(N[:m],d[:m])+r.randn(m,3)*.04,lim[:m]*1.12,16,.30,.10+.06*k,.5,.4),N[:m],w,c,a,k+1,tol=tol+.05)
    elif k0 in('mop','wild'):
        L=H[3] if len(H)>3 else .9;n=3600;p,N,b=s.scalp(n,front=fr,side=7.35,back=6.6);cl=r.randint(0,130,n);ct=r.randn(130,3)*.7;w_=k0=='wild'
        if w_:k=(b[:,1]<8.45)|(r.rand(n)<.25);p,N,b,cl=p[k],N[k],b[k],cl[k];n=len(p)
        d=N*(1.2 if w_ else .35)+ct[cl]*(.9 if w_ else .7)+np.array([0,.1 if w_ else -.5,.25 if not w_ else -.2])
        for k,(m,w,a) in enumerate(((n//2,(7,12),(.9,1)) if not w_ else (n//2,(3,6),(.7,1)),(n,(1.3,3),(.6,1)))):S_(img,G(p[:m],d[:m]+r.randn(m,3)*.2,L*r.uniform(.6,1.1,m),12,.05 if w_ else .20,.06+.05*k,.65,0 if w_ else .3),N[:m],w,c,a,k+1,tol=tol+.03)
    elif k0 in('afro','perm','curls'):
        V_=H[3];n=7000;p,N,b=s.scalp(n,front=fr,side=7.4,back=6.6);cu=dict(afro=.055,perm=.12,curls=.10)[k0]
        S_(img,G(p[:2600],N[:2600]+r.randn(2600,3)*.6,np.full(2600,V_*.75),5,.0 if k0!='curls' else .1,.04),N[:2600],(8,13),c,(.95,1),1,1,tol=tol)
        t=np.linspace(0,6.5,10);A=r.randn(n,3);A/=np.linalg.norm(A,axis=1,keepdims=True);B=np.cross(A,N);B/=np.maximum(np.linalg.norm(B,axis=1,keepdims=True),1e-6);A=np.cross(N,B)
        g=(p+N*(V_*r.uniform(.25,1.05,n))[:,None]+np.array([0,-1,0])*(V_*.8*r.rand(n)*(k0=='curls'))[:,None])[:,None]+cu*r.uniform(.6,1.2,(n,1,1))*(np.cos(t)[None,:,None]*A[:,None]+np.sin(t)[None,:,None]*B[:,None]);S_(img,g,N,(1.3,2.8),c,(.6,1),2,1,tol=tol+V_)
    elif k0=='bun':
        p,N,b=s.scalp(3200,front=fr,side=7.35,back=6.8);O=[o[0] for o in s.S.out if o[3]==11][0];bun=O.mean(0)
        for k,(m,w,a) in enumerate(((1500,(6,10),(.9,1)),(3200,(1.4,3),(.6,1)))):l=np.linalg.norm(bun-p[:m],axis=1);S_(img,G(p[:m],tan(N[:m],bun-p[:m])+r.randn(m,3)*.05,l*.85,12,0,.04+.03*k,.6,1.),N[:m],w,c,a,k+1,tol=tol)
        rad=np.abs(O-bun).max(0);n=1300;v=r.randn(n,3);v/=np.linalg.norm(v,axis=1,keepdims=True);d=np.cross(np.tile([.3,1,.2],(n,1)),v);q=bun+v*rad;h_=[]
        t=np.linspace(0,.9,10);d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-6);g=bun+(v[:,None]*np.cos(t)[None,:,None]+d[:,None]*np.sin(t)[None,:,None])*rad*1.02;S_(img,g,v,(2,5),c,(.7,1),4,tol=.12)
        q,N2,_=s.scalp(50,front=fr-.05,side=7.2,back=6.6,seed=8);S_(img,G(q,N2+r.randn(50,3)*.6,r.uniform(.3,.7,50),10,.14,.03),N2,(1,1.6),c,(.6,.9),5,tol=tol)
    if b_ and b_[0] in('full','goatee'):
        c=strand(b_[1]);L=b_[2];b=BASE[:13380];x,y,z=np.abs(b[:,0]),b[:,1],b[:,2]
        lipz=(x<.36)&(y>6.60)&(y<6.86);cheek=6.60+np.clip((x-.30)*1.05,0,.62)
        ok=(z>.05)&(y>5.95)&~lipz&((y<cheek)|((x<.44)&(y>6.84)&(y<7.0)&(z>1.0))) if b_[0]=='full' else (z>.6)&(x<.26)&(y>6.0)&(y<6.56)|((x<.40)&(y>6.86)&(y<6.98)&(z>1.1))
        F=BODYF[(BODYF<13380).all(1)];F=F[ok[F].all(1)];V=s.S.V;A=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1);A/=A.sum();n=3600 if b_[0]=='full' else 900;i=r.choice(len(F),n,p=A);w=r.dirichlet([1,1,1],n);NN=vnorm(V,BODYF);p=(V[F[i]]*w[...,None]).sum(1);N=(NN[F[i]]*w[...,None]).sum(1);bb=(b[F[i]]*w[...,None]).sum(1)
        up=bb[:,1]>6.8;l=L*r.uniform(.5,1.1,n)*np.where(up,min(.32,.5/max(L,.1)*.5),np.clip(1.25-np.abs(bb[:,0])*.8,.4,1.2));d=N*.5+np.array([0,-1,.12])+np.where(up[:,None],np.concatenate([np.sign(bb[:,:1])*.9,np.zeros((n,2))],1),0)
        for k,(m,w_,a) in enumerate(((n//2,(5,9),(.85,1)),(n,(1.3,2.8),(.6,1)))):S_(img,G(p[:m],d[:m]+r.randn(m,3)*.18,l[:m],12,.12,.03+.05*k,.7),N[:m],w_,c,a,k+7,tol=.10)