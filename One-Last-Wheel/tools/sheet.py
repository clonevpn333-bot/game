import sys
from PIL import Image
S='/tmp/claude-0/s/198796413785/scratchpad/';out=sys.argv[1];cols=int(sys.argv[2]);w=int(sys.argv[3]);fs=sys.argv[4:]
ims=[Image.open(S+f) for f in fs];h=round(w*ims[0].height/ims[0].width);W=Image.new('RGB',(cols*w,h*((len(fs)+cols-1)//cols)))
for i,m in enumerate(ims): W.paste(m.convert('RGB').resize((w,h),Image.LANCZOS),((i%cols)*w,(i//cols)*h))
W.save(S+out)
