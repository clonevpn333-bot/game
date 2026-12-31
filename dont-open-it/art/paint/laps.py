# laps.py <people dir>: how high everybody's lap is above their own feet, so short people get sat ON the cushion instead of in it. run after tops.py
import sys,os,json,numpy as np;from PIL import Image
P=sys.argv[1]
for w in sorted(os.listdir(P)):
    m=f'{P}/{w}/meta.json';t=f'{P}/{w}/tsit0'
    if not os.path.exists(t+'.webp'):continue
    J=json.load(open(m));a=np.array(Image.open(t+'.webp').convert('RGBA').resize((114,166)))[...,3]>128;z=np.array(Image.open(t+'_z.webp').convert('L'))/255*12.8-6.4
    q=z[84:98][a[84:98]];J['lap']=round(float(np.percentile(q,65)+J['by']+J['poses']['sit']['lift']),3);json.dump(J,open(m,'w'));print(w,round(J['lap']*.1163*(J['scale'] if J['scale']>=.3 else J['scale']/.1163),2),end=' ')
