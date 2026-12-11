# 영역 안 글자의 잉크 위·아래·왼쪽 끝 비교: python3 tools/textpos.py <키> x y w h
import sys
from PIL import Image
key=sys.argv[1]; x,y,w,h=map(int,sys.argv[2:6])
im=Image.open(f'tools/visual-out/{key}.png').convert('L'); W=im.width//3
def ink(ox):
    c=im.crop((x+ox,y,x+ox+w,y+h)); px=c.load()
    bg=px[0,0]
    rows=[r for r in range(h) if any(abs(px[i,r]-bg)>60 for i in range(w))]
    cols=[i for i in range(w) if any(abs(px[i,r]-bg)>60 for r in range(h))]
    # 잉크 무게 중심(세로)
    tot=0; s=0
    for r in range(h):
        for i in range(w):
            v=max(0,bg-px[i,r]); tot+=v; s+=v*r
    return (rows[0] if rows else None, rows[-1] if rows else None, cols[0] if cols else None, cols[-1] if cols else None, round(s/tot,2) if tot else None)
print('figma',ink(0)); print('app  ',ink(W))
