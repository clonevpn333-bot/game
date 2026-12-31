# python tools/pack.py art/painted/people <out dir> : same paintings, squeezed a little harder for the one-file build, and how far off the floor each opening frame starts
import sys,os,json,re,shutil;from multiprocessing import Pool;import numpy as np;from PIL import Image
I,O=sys.argv[1:3]
def one(w):
    if not os.path.exists(f'{I}/{w}/meta.json'):return w+' skipped'
    os.makedirs(f'{O}/{w}',exist_ok=True)
    for f in os.listdir(f'{I}/{w}'):
        a,b=f'{I}/{w}/{f}',f'{O}/{w}/{f}'
        if os.path.exists(b) and os.path.getmtime(b)>=os.path.getmtime(a):continue
        if not f.endswith('.webp') or re.search(r'_|^r\d',f):shutil.copy(a,b)
        else:Image.open(a).save(b,'webp',quality=60 if f[0]=='h' else 48,method=6,alpha_quality=50,exact=True)
    r=f'{O}/{w}/rev.json'
    if os.path.exists(r):
        J=json.load(open(r))
        for t in range(4):
            A=np.array(Image.open(f'{O}/{w}/r{t+1}.webp').convert('RGBA'))[...,3]>120;y=np.where(A.any(1))[0];sp,cy=J['f'][t][:2];J['f'][t]=[sp,cy,round(float(cy+sp/2-sp*(y[-1]+1)/A.shape[0]),2)]
        json.dump(J,open(r,'w'))
    return ''
if __name__=='__main__':
    with Pool(4) as p:print([r for r in p.map(one,sorted(os.listdir(I)),1) if r])
