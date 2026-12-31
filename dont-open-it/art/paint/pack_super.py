# Trims the paintings for the game: whole figure from 8 sides, sharper heads, and small patches for the eyes and the mouth. pack_super.py <in> <out>
import sys,os,glob;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from bake_super import *
from PIL import Image
I,O=sys.argv[1:3];os.makedirs(O,exist_ok=True)
def bleed(a): # colour runs out past the edge so the cut-out never gets a pale rim
    m=(a[...,3]>140).astype('u1');from scipy.ndimage import distance_transform_edt as E;ix=E(1-m,return_distances=False,return_indices=True);a=a.copy();q=m==0;a[...,:3][q]=a[...,:3][ix[0][q],ix[1][q]];return a
def rd(n):return bleed(cv2.cvtColor(cv2.imread(f'{I}/{n}.png',-1),cv2.COLOR_BGRA2RGBA))
def wr(a,n,q=84):Image.fromarray(a).save(f'{O}/{n}.webp',quality=q,method=6,alpha_quality=90,exact=True)
RE=(300,380,900,640);RM=(290,620,910,1040)
if __name__=='__main__':
    s=Super(REST)
    from scipy.ndimage import distance_transform_edt as E,binary_erosion
    def depth(z,al,o,n):
        d=np.where(z['ok'],z['z']+o,np.nan);ok=binary_erosion(z['ok'],iterations=1)&(cv2.resize(al,z['z'].shape[::-1],interpolation=cv2.INTER_AREA)>120);ix=E(~ok,return_distances=False,return_indices=True);d=cv2.GaussianBlur(d[ix[0],ix[1]].astype('f4'),(0,0),1.3);Image.fromarray((np.clip((d+6.4)/12.8,0,1)*255).astype('u1')).save(f'{O}/super_{n}_z.png',optimize=True)
    PZ={}
    for e in('n','sit','lean','up1','up2','up3','wa','wb','wc','wd'):
        if not glob.glob(f'{I}/body_{e}_*.png'):continue
        q=Super(REST,pose=e if e in POSES else {});ft=[o[0] for o in q.S.out if o[3]==6][0];PZ[e]=dict(lift=round(float(-ft[:,1].min()),3),foot=round(float(ft[:,2].mean()),3),fx=round(float(ft[:,0].mean()),3),head=[round(float(x),3) for x in getattr(q.S,'shift',np.zeros(3))])
        for f in sorted(glob.glob(f'{I}/body_{e}_*.png')):
            a=f.split('_')[-1][:-4];b=rd(f'body_{e}_{a}');wr(cv2.resize(b,(896,1311),interpolation=cv2.INTER_AREA),f'super_{e}{a}',80);depth(q.S.maps(BODY[0],BODY[1],224,328,yaw=YAW[a]),b[...,3],0,e+a)
    json.dump(PZ,open(f'{O}/poses.json','w'))
    for a,y in YAW.items():
        if not os.path.exists(f'{I}/head_{a}_n.png'):print('missing',a);continue
        h=rd(f'head_{a}_n');wr(cv2.resize(h,(900,900),interpolation=cv2.INTER_AREA),'super_h'+a);depth(s.S.maps(HCEN,5.3,150,150,yaw=y),h[...,3],1.5*np.cos(y),'h'+a)
        for f in sorted(glob.glob(f'{I}/head_{a}_*.png')):
            e=f.split('_')[-1][:-4]
            if e=='n':continue
            r=RE if e in('blink1','blink2','gl','gr','gd') else RM;o={'45':-60,'315':60,'22':-32,'337':32}.get(a,0);r=(r[0]+o,r[1],r[2]+o,r[3]);x=rd(f'head_{a}_{e}')[r[1]:r[3],r[0]:r[2],:];wr(cv2.resize(x,None,fx=.75,fy=.75,interpolation=cv2.INTER_AREA),f'super_{a}_{e}')
    print(sum(os.path.getsize(x) for x in glob.glob(O+'/super_*'))/1e6,'MB')
