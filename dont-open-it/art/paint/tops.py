# tops.py <people dir> [ids]: everybody who sits down, painted once more from straight above. laps, forearms, the tops of shoulders. nobody had ever looked at them from there
import bake_people as B,sys,os,json,numpy as np;from bake_people import *
P=sys.argv[1];PIT=np.pi/2
def one(who):
    D=f'{P}/{who}'
    try:
        t=time.time();J=json.load(open(D+'/meta.json'))
        if J.get('own') or who in DOOR:return who,'-'
        s,m=info(who);star=who=='super';rest=dict(X[who].get('rest',{})) if who in X and not star else {};bc=(0,J['by'],0)
        for e in('sit','lean') if star else('sit',):
            q=make(who,rest,e);fresh(q);c=m['cut']+getattr(q.S,'shift',np.zeros(3))[1];q.nohair=1;H=560;W=int(round(H*.6837));q.S.out=[(V,F[~((V[F][:,:,1].mean(1)>c+.06)&(g not in(3,4,5,6,9,10,14)))],U,g) for V,F,U,g in q.S.out];q.view(bc,J['span'],W,H,pitch=PIT,key=(-.30,-.38,.87));im=q.paint().copy();M=q.M;R=q.S.cam[1]
            y=bc[1]+(M['pos']@R)[...,1];i=M['id'];r=M['rest'];arm=((i==1)|(i==13)&bool(getattr(q,'X',{}).get('rubber')))&((np.abs(r[...,0])>1.6)|(r[...,1]<5.));own=np.isin(i,(3,4,5,6,9,10,14))|arm
            im[...,3][~M['ok']|((y>c+.06)&~own)]=0;im[...,3][cv2.erode((im[...,3]>120).astype('u1'),np.ones((3,3)))<1]=0
            Image.fromarray(cv2.resize(bleed(im),(284,416),interpolation=cv2.INTER_AREA)).save(f'{D}/t{e}0.webp',quality=62,method=6,alpha_quality=70,exact=True)
            z=q.S.maps(bc,J['span'],114,166,pitch=PIT);al=cv2.resize(im[...,3],(114,166),interpolation=cv2.INTER_AREA);ok=z['ok']&(al>110);ix=EDT(~ok,return_distances=False,return_indices=True);d=np.where(z['ok'],z['z'],0.)[ix[0],ix[1]]
            Image.fromarray((np.clip((cv2.GaussianBlur(d.astype('f4'),(0,0),.7)+6.4)/12.8,0,1)*255).round().astype('u1')).save(f'{D}/t{e}0_z.webp',lossless=True,quality=100,method=4)
        return who,round(time.time()-t),np.round(R[2],2).tolist(),round(float(z['z'][z['ok']].max()),2)
    except Exception:return who,'FAILED',traceback.format_exc()
if __name__=='__main__':
    with Pool(4) as p:
        for r in p.imap_unordered(one,sys.argv[2:] or sorted(os.listdir(P)),1):print(*r,flush=True)
