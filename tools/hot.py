# 글자 가장자리 차이는 빼고(흐리게 비교) 진짜로 어긋난 곳만 찾아요: python3 tools/hot.py <키...>
import sys
from PIL import Image, ImageFilter, ImageChops
for key in sys.argv[1:]:
    im=Image.open(f'tools/visual-out/{key}.png').convert('RGB'); W=im.width//3; H=im.height
    a=im.crop((0,0,W,H)).filter(ImageFilter.GaussianBlur(2)); b=im.crop((W,0,2*W,H)).filter(ImageFilter.GaussianBlur(2))
    d=ImageChops.difference(a,b).convert('L').point(lambda v:255 if v>18 else 0)
    px=d.load(); B=20; cells={}
    for y in range(0,H,2):
        for x in range(0,W,2):
            if px[x,y]: cells[(x//B,y//B)]=cells.get((x//B,y//B),0)+1
    tot=sum(cells.values())
    # 붙어 있는 칸끼리 묶기
    seen=set(); groups=[]
    for c in cells:
        if c in seen: continue
        st=[c]; seen.add(c); g=[]
        while st:
            u=st.pop(); g.append(u)
            for dx in (-1,0,1):
                for dy in (-1,0,1):
                    v=(u[0]+dx,u[1]+dy)
                    if v in cells and v not in seen: seen.add(v); st.append(v)
        xs=[u[0] for u in g]; ys=[u[1] for u in g]; n=sum(cells[u] for u in g)
        groups.append((n,min(xs)*B,min(ys)*B,(max(xs)+1)*B,(max(ys)+1)*B))
    groups.sort(reverse=True)
    print(key,'score',tot,' '.join(f"[{x0},{y0}-{x1},{y1}:{n}]" for n,x0,y0,x1,y1 in groups[:8]))
