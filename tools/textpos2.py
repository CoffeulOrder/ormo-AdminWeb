import sys
from PIL import Image
key=sys.argv[1]; x,y,w,h=map(int,sys.argv[2:6])
im=Image.open(f'tools/visual-out/{key}').convert('L'); W=im.width//3
def ink(ox):
    c=im.crop((x+ox,y,x+ox+w,y+h)); px=c.load(); bg=px[0,0]
    tot=0; s=0; sx=0
    for r in range(h):
        for i in range(w):
            v=max(0,bg-px[i,r]); tot+=v; s+=v*r; sx+=v*i
    return round(s/tot,2), round(sx/tot,2)
f=ink(0); a=ink(W); print(sys.argv[2:6], 'figma',f,'app',a,'dy',round(a[0]-f[0],2),'dx',round(a[1]-f[1],2))
