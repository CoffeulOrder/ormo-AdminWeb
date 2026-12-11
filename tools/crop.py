# 나란히 그림에서 일부를 잘라 확대해 보기: python3 tools/crop.py <키> x y w h [scale] [mode]
# mode: sbs(기본: figma|app|diff 세 칸 같은 영역) / blend(figma와 app 차이 강조)
import sys
from PIL import Image
key=sys.argv[1]; x,y,w,h=map(int,sys.argv[2:6]); sc=float(sys.argv[6]) if len(sys.argv)>6 else 1
im=Image.open(f'tools/visual-out/{key}.png'); W=im.width//3
parts=[im.crop((x+i*W,y,x+i*W+w,y+h)) for i in range(3)]
out=Image.new('RGB',(w*3+20,h),'white')
for i,p in enumerate(parts): out.paste(p,(i*(w+10),0))
if sc!=1: out=out.resize((int(out.width*sc),int(out.height*sc)),Image.LANCZOS)
out.save(f'tools/visual-out/_crop.png')
print(out.size)
