import json,sys,math
from PIL import Image,ImageDraw
d=json.load(open('/tmp/claude-0/s/198796413785/scratchpad/map.json'));im=Image.new('RGB',(d['W'],d['H']),(240,232,215));g=ImageDraw.Draw(im)
P=lambda x,z:((x-d['x0'])*d['S'],(z-d['z0'])*d['S'])
cols=[(60,60,70),(200,60,40),(40,110,200),(60,150,70)]
for k,p in enumerate(d['paths']):
  n=len(p['X']);ym=max(p['Y'])
  for i in range(n):
    x,z,tx,tz=p['X'][i],p['Z'][i],p['TX'][i],p['TZ'][i]
    a=P(x+tz*p['HL'][i],z-tx*p['HL'][i]);b=P(x-tz*p['HR'][i],z+tx*p['HR'][i])
    c=(255,0,255) if p['gap'][i] else tuple(int(v+(200-v)*min(1,p['Y'][i]/60)) for v in cols[k])
    g.line([a,b],fill=c,width=2)
  g.line([P(p['X'][i]-p['TZ'][i]*p['O'][i],p['Z'][i]+p['TX'][i]*p['O'][i]) for i in range(n)],fill=(255,200,0),width=2)
  for i in range(0,n,50): g.text(P(p['X'][i]+14,p['Z'][i]),f"{i*2} y{p['Y'][i]:.0f}",fill=(0,0,0))
im.save(sys.argv[1])
