# Paints every picture of the superintendent the game needs. bake_super.py <outdir> [names]
import sys,os,time,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('OPENCV_NUM_THREADS','1')
from super import *
from multiprocessing import Pool
cv2.setNumThreads(1);O=sys.argv[1] if len(sys.argv)>1 else 'art/paint/out/super'
REST={'mouth-corner-puller':.22,'eyebrows-left-up':.55,'eyebrows-right-up':.15}
def ex(**k):e=dict(REST);e.update({a.replace('_','-').replace('S','*'):v for a,v in k.items()});return e
B='eye-*-closure'
EX={'n':REST,'blink1':{**REST,B:.55},'blink2':{**REST,B:1.},'ah':{**REST,'mouth-open':.85},'oo':{**REST,'mouth-open':.62,'mouth-pursing':.8},'ee':{**REST,'mouth-parling':.7,'mouth-retraction':.6,'mouth-open':.42},
 'smile1':{**REST,'mouth-corner-puller':.85},'smile2':{**REST,'mouth-corner-puller':1.3,'mouth-parling':1.1,'mouth-upward-retraction':.6,'mouth-open':.16}}
GZ={'gl':(-.42,0),'gr':(.42,0),'gd':(0,-.22)}
ANG=[0,45,90,135,180,225,270,315,22,67,112,157,202,247,292,337]
YAW={str(a):-np.deg2rad(a+(.5 if a%45 else 0)) for a in ANG} # degrees he's turned, seen from where you stand
HCEN=(.05,8.36,1.5) # a turned head sticks out in front of the neck, so the frame sits on the face
BODY=((0,1.8,0),18.9,1100,2048)
CUT=6.86 # above this the head has its own pictures
def headless(s,im,sh): # leave the arms, take the head away
    M=s.M;cen,Ro,k,w,h=s.S.cam;y=cen[1]+(h/2-np.mgrid[0:h,0:w][0])/k;rs=M['rest'];hd=np.isin(M['id'],(1,2,7,8))&((M['id']!=1)|((np.abs(rs[...,0])<1.6)&(rs[...,1]>5.4)));hd=hd&(y>CUT+sh[1]+.06);d=cv2.dilate(hd.astype('u1'),np.ones((15,15)))>0;d&=np.isin(M['id'],(0,1,2,7,8))&(y>CUT+sh[1]+.06);im=im.copy();im[...,3][d]=0;return im
def one(j):
    t=time.time();k,a,e=j;s=Super(EX.get(e,REST),GZ.get(e,(0,0)),pose=e if e in POSES else {});y=YAW[a]
    if k=='body':s.view(BODY[0],BODY[1],*((924,1352) if e[:2] in('up','wa','wb','wc','wd') else (1400,2048)),yaw=y);im=headless(s,s.paint(),getattr(s.S,'shift',np.zeros(3)));f=f'body_{e}_{a}'
    else:
        c=HCEN;s.view(c,5.3,1200,1200,yaw=y);im=s.paint();f=f'head_{a}_{e}'
    cv2.imwrite(f'{O}/{f}.png',im[...,[2,1,0,3]]);return f,round(time.time()-t)
if __name__=='__main__':
    os.makedirs(O,exist_ok=True);J=[('head','0',e) for e in list(EX)+list(GZ)]+[('body',a,e) for e in('sit','lean') for a in('0','45','315','90','270')]+[('body',a,'n') for a in YAW]+[('body',a,e) for e in('sit','lean') for a in('22','67','292','337')]+[('head',a,e) for a in('22','337','45','315') for e in('n','blink1','blink2','ah','oo','smile2')]+[('head',a,'n') for a in YAW]
    J+=[('body',a,e) for e in('up1','up2','up3') for a in('0','45','315','90','270')]+[('body',a,e) for e in('wa','wb','wc','wd') for a in list(YAW)[:8]]
    if len(sys.argv)>2:J=[j for j in J if any(n in f'{j[0]}_{j[1]}_{j[2]}' for n in sys.argv[2:])]
    J=list(dict.fromkeys(J));J=[j for j in J if not os.path.exists(f"{O}/{j[0]}_{j[2]+'_'+j[1] if j[0]=='body' else j[1]+'_'+j[2]}.png")]
    with Pool(4) as p:
        for r in p.imap_unordered(one,J,1):print(*r,flush=True)
