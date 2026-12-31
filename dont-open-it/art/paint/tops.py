# tops.py <people dir> [ids]: everybody who sits down, painted once more from straight above. laps, forearms, the tops of shoulders. nobody had ever looked at them from there
import bake_people as B,sys,os,json,numpy as np;from bake_people import *
P=sys.argv[1];PIT=np.pi/2;WAIST=1.1 # the top half comes off for this one, or it hides the lap
def rows(D,a): # how wide the skull and the hair are, a line at a time, from the crown to the brow
    al=np.array(Image.open(f'{D}/h{a}.webp').convert('RGBA').resize((188,188)))[...,3]>128;o={}
    for y in np.where(al.any(1))[0]:q=np.where(al[y])[0];o[int(y)]=((q[0]+q[-1])/2,(q[-1]-q[0]+1)/2)
    return o
def crown(s,D,J):
    hc=J['hc'];HS=J['hs'];eye=int(J['eye']['0'][1]*188);A,B_=rows(D,0),rows(D,90);t=max(min(A),min(B_));g=range(t+int((eye-t)*.3),t+int((eye-t)*.8));fresh(s);s.view(hc,HS,400,400,pitch=PIT,key=(-.30,-.38,.87));im=split(s,s.paint(),-99,1).copy();n=94;E=np.full((n,n),-9.,'f4');k=HS/188;Y,X_=np.mgrid[0:n,0:n];gx=(X_+.5)/n*HS-HS/2;gz=(Y+.5)/n*HS-HS/2 # down the page is forwards
    ma,mb=np.median([A[y] for y in g if y in A],0),np.median([B_[y] for y in g if y in B_],0)
    for y in range(eye,t-1,-1):
        if y not in A or y not in B_:continue
        a,b=A[y],B_[y];a=tuple(ma) if a[1]>ma[1]*1.1 else a;b=tuple(mb) if b[1]>mb[1]*1.1 else b
        E[((gx-(a[0]-94)*k)/(a[1]*k))**2+((gz+(b[0]-94)*k)/(b[1]*k))**2<=1]=(94-y)*k
    z=s.S.maps(hc,HS,94,94,pitch=PIT);on=E>-9;hat=z['ok']&np.isin(z['id'],(9,14,11,12));d=np.where(on,E,0.);ix=EDT(~on,return_distances=False,return_indices=True);d=cv2.GaussianBlur(d[ix[0],ix[1]].astype('f4'),(0,0),1.6)
    im[...,3][cv2.resize(on.astype('u1'),(400,400),interpolation=cv2.INTER_NEAREST)<1]=0
    Image.fromarray(cv2.resize(bleed(im),(260,260),interpolation=cv2.INTER_AREA)).save(f'{D}/th0.webp',quality=66,method=6,alpha_quality=70,exact=True);Image.fromarray((np.clip((d+6.4)/12.8,0,1)*255).round().astype('u1')).save(f'{D}/th0_z.webp',lossless=True,quality=100,method=4)
def one(who):
    D=f'{P}/{who}'
    try:
        t=time.time();J=json.load(open(D+'/meta.json'))
        if J.get('own') or who in DOOR:return who,'-'
        s,m=info(who);star=who=='super';rest=dict(X[who].get('rest',{})) if who in X and not star else {};bc=(0,J['by'],0);crown(s,D,J)
        for e in('sit','lean') if star else('sit',):
            q=make(who,rest,e);fresh(q);q.nohair=1;H=560;W=int(round(H*.6837));q.S.out=[(V,np.where(((g in(1,3,4))&(U[F][:,:,1].mean(1)<WAIST)&(np.abs(U[F][:,:,0].mean(1))<1.4))[:,None],F,F[:,:1]) if g not in(5,6) else F,U,g) for V,F,U,g in q.S.out];q.view(bc,J['span'],W,H,pitch=PIT,key=(-.30,-.38,.87));im=q.paint().copy();M=q.M
            im[...,3]=np.where(M['ok'],255,0);im[...,3][cv2.erode((im[...,3]>120).astype('u1'),np.ones((3,3)))<1]=0
            Image.fromarray(cv2.resize(bleed(im),(284,416),interpolation=cv2.INTER_AREA)).save(f'{D}/t{e}0.webp',quality=62,method=6,alpha_quality=70,exact=True)
            z=q.S.maps(bc,J['span'],114,166,pitch=PIT);al=cv2.resize(im[...,3],(114,166),interpolation=cv2.INTER_AREA);ok=z['ok']&(al>110);ix=EDT(~ok,return_distances=False,return_indices=True);d=np.where(z['ok'],z['z'],0.)[ix[0],ix[1]]
            Image.fromarray((np.clip((cv2.GaussianBlur(d.astype('f4'),(0,0),.7)+6.4)/12.8,0,1)*255).round().astype('u1')).save(f'{D}/t{e}0_z.webp',lossless=True,quality=100,method=4)
        return who,round(time.time()-t),round(float(z['z'][z['ok']].max()),2)
    except Exception:return who,'FAILED',traceback.format_exc()
if __name__=='__main__':
    with Pool(4) as p:
        for r in p.imap_unordered(one,sys.argv[2:] or sorted(os.listdir(P)),1):print(*r,flush=True)
