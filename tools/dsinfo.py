import json,glob,sys,importlib.util
import os
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'outline.py')).read().split('f=json.load')[0]
exec(src)
name=sys.argv[1]; filt=sys.argv[2:] ; depth=3
for f in glob.glob('ds/*.json'):
    d=json.load(open(f))
    if d['name']!=name: continue
    print('=== SET',d['name'],d['id'])
    for v in d.get('variants',[]):
        if filt and not all(x in v['n'] for x in filt): continue
        p(v,0,depth)
