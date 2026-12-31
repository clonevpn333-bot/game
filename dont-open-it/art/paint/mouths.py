# mouths.py <people dir> [ids]: works out where everybody's mouth is open, without painting them again
import bake_people as B,sys,os,json,numpy as np;from bake_people import *
def one(who):
    f=f'{sys.argv[1]}/{who}/meta.json';J=json.load(open(f))
    if J.get('own') or not J['mou']:return who,'-'
    s,m=info(who);star=who=='super';rest=X[who].get('rest',{}) if who in X else {};kd={'nell':.42,'robin':.7}.get(who,1.);T={}
    for e,k in EX.items():
        if e=='blink':continue
        q=make(who,{**rest,**{a:b*kd for a,b in k.items()}})
        for a in(0,45,315)+((22,337) if star else ()):
            if not os.path.exists(f'{sys.argv[1]}/{who}/{a}_{e}.webp'):continue
            fresh(q);q.view(J['hc'],J['hs'],420,420,yaw=BS.YAW[str(a)]);q.head(True);o=opening(q,J['mou'][str(a)])
            if o:T[f'{a}_{e}']=o
    J['tb']=T;json.dump(J,open(f,'w'));return who,T.get('0_ah')
if __name__=='__main__':
    with Pool(4) as p:
        for r in p.imap_unordered(one,sys.argv[2:] or sorted(os.listdir(sys.argv[1])),1):print(*r,flush=True)
