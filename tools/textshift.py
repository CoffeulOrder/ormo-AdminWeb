# 글자 스타일별로 Figma와 앱의 글자 세로 위치 차이를 재요(2x 그림 기준).
# Figma JSON의 글자 상자(ab) 안에서 잉크 무게중심을 비교 → 스타일별 평균 dy(css px)
# 사용: python3 tools/textshift.py [키 ...]
import json, sys, glob, statistics
from PIL import Image

keys = sys.argv[1:] or [p.split('/')[-1].replace('@2x.png', '') for p in glob.glob('tools/visual-out/*@2x.png') if '.app' not in p]
acc = {}
for key in keys:
    try:
        im = Image.open(f'tools/visual-out/{key}@2x.png').convert('L')
    except FileNotFoundError:
        continue
    W = im.width // 3
    fig = im.crop((0, 0, W, im.height)); app = im.crop((W, 0, 2 * W, im.height))
    fpx = fig.load(); apx = app.load()
    d = json.load(open(f'figma-export/frames/{key}.json'))

    def walk(n, hidden=False):
        if n.get('hid') or hidden: return
        if 'tx' in n and n.get('ab'):
            x, y, w, h = n['ab']
            st = n['tx'].get('ts') or 'none'
            X0, Y0, X1, Y1 = int(x * 2) + 2, int(y * 2) - 4, int((x + w) * 2) - 2, int((y + h) * 2) + 4
            if X1 - X0 < 6 or X0 < 0 or Y0 < 0 or X1 > W or Y1 > im.height: return
            def cen(px):
                bg = px[X0, Y0]
                tot = s = 0
                for yy in range(Y0, Y1):
                    for xx in range(X0, X1):
                        v = abs(px[xx, yy] - bg)
                        if v > 30: tot += v; s += v * yy
                return (s / tot) if tot > 200 else None
            a, b = cen(fpx), cen(apx)
            if a is not None and b is not None and abs(b - a) < 8:
                acc.setdefault(st, []).append((b - a) / 2)
        for c in n.get('ch', []): walk(c)
    walk(d)

for st, v in sorted(acc.items(), key=lambda kv: -len(kv[1])):
    if len(v) < 2: continue
    print(f'{st:24} n={len(v):4} mean={statistics.mean(v):+.2f} median={statistics.median(v):+.2f} sd={statistics.pstdev(v):.2f}')
