# depths.py <people dir> [ids]: how far every bit of every painting sticks out of the page, twice as fine as it was. nobody gets painted again
import bake_people as B,sys,os,json,re,numpy as np;from bake_people import *
P=sys.argv[1]
def crown(D,J): # hair and hats aren't in the bones, so they get rounded off by hand: as wide as they look from the front, as long as they look from the side
    HS=J['hs'];hc=J['hc'];eye=J['eye']['0'][1];R={}
    for a in('0','90'):
        al=np.array(Image.open(f'{D}/h{a}.webp').convert('RGBA').resize((188,188)))[...,3]>128;ys=np.where(al.any(1))[0];t=ys.min();b=int(eye*188);L=[(np.where(al[y])[0].min(),np.where(al[y])[0].max()) for y in range(t+int((b-t)*.35),t+int((b-t)*.8)+1) if al[y].any()];l,r=np.median(np.array(L),0);R[a]=((l+r)/376-.5,(r-l+1)/376)
    return dict(cx=hc[0]+R['0'][0]*HS,cz=hc[2]-R['90'][0]*HS,rx=R['0'][1]*HS,rz=R['90'][1]*HS,eye=eye)
def dome(d,ok,al,C,a): # d: one head, in units. everything above the brow, and every bit of hair with no bone behind it
    n=d.shape[0];y=np.deg2rad(float(a));m=C['cx']*np.sin(y)+C['cz']*np.cos(y);Rd=np.hypot(C['rx']*np.sin(y),C['rz']*np.cos(y));on=al>110;b=int(C['eye']*n);xx=np.arange(n);_q=[np.where(on[r])[0] for r in range(n)];_g=[q for q in _q[:max(1,int(b*.85))] if len(q)>1];c0,w0=(np.median([(q[0]+q[-1])/2 for q in _g]),max(1.,np.median([(np.ptp(q)+1)/2 for q in _g]))) if _g else (n/2,1.);E=np.full(d.shape,m,'f4');W=max(1,max((np.ptp(np.where(on[r])[0]) for r in range(0,b) if on[r].any()),default=1)/2)
    for r in range(n):
        q=np.where(on[r])[0]
        if len(q)<2:continue
        c=(q[0]+q[-1])/2;w=max(1.,(q[-1]-q[0]+1)/2)
        if w>w0*1.10:c,w=c0,w0 # the peak of a cap isn't skull
        E[r]=m+Rd*np.sqrt(np.clip(1-((xx-c)/w)**2,0,1))*min(1.,w/W)
    k=np.clip((b-np.arange(n))/(.05*n),0,1)[:,None];o=np.where(ok,np.maximum(d,E)*k+d*(1-k),E);return np.where(on,o,d)
def one(who):
    D=f'{P}/{who}';J=json.load(open(D+'/meta.json'))
    if J.get('own'):return who,'-'
    s,m=info(who);star=who=='super';rest=dict(X[who].get('rest',{})) if who in X and not star else {};n=0;hc=J['hc'];bc=(0,J['by'],0);t=time.time()
    V={};C=crown(D,J) if os.path.exists(D+'/h90.webp') else None
    for f in os.listdir(D):
        k=re.match(r'^(n|h|sit|lean|wa|wb|wc|wd|up\d)(\d+)_z\.webp$',f)
        if k:V.setdefault(k[1],[]).append(k[2])
    for e,A in V.items():
        if len(sys.argv)>3 and sys.argv[2]=='-h' and e!='h':continue
        q=s if e in('n','h') else make(who,rest,e)
        for a in A:
            y=BS.YAW[str(a)];fresh(q);al=np.array(Image.open(f'{D}/{e}{a}.webp').convert('RGBA'))[...,3]
            z=q.S.maps(hc,J['hs'],94,94,yaw=y) if e=='h' else q.S.maps(bc,J['span'],114,166,yaw=y);o=hc[2]*np.cos(y) if e=='h' else 0
            ok=binary_erosion(z['ok'])&(cv2.resize(al,z['z'].shape[::-1],interpolation=cv2.INTER_AREA)>120);d=np.where(z['ok'],z['z']+o,0.)
            if not ok.any():ok=z['ok']
            if e=='h' and C:d=dome(d,ok,cv2.resize(al,(94,94),interpolation=cv2.INTER_AREA),C,a).astype('f4');ok=cv2.resize(al,(94,94),interpolation=cv2.INTER_AREA)>110
            ix=EDT(~ok,return_distances=False,return_indices=True);d=cv2.GaussianBlur(d[ix[0],ix[1]].astype('f4'),(0,0),.9);Image.fromarray((np.clip((d+6.4)/12.8,0,1)*255).round().astype('u1')).save(f'{D}/{e}{a}_z.webp',lossless=True,quality=100,method=4);n+=1
    return who,n,round(time.time()-t)
if __name__=='__main__':
    with Pool(4) as p:
        for r in p.imap_unordered(one,[a for a in sys.argv[2:] if a!='-h' and a!='all'] or sorted(os.listdir(P)),1):print(*r,flush=True)
