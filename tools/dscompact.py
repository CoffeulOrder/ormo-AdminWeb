import json,glob,sys
def c(f):
    if not f or f=='MIXED': return '-'
    o=[]
    for x in f:
        if x.get('hid'): continue
        if x['t']=='SOLID': o.append((x.get('var') or x['c']).split('/')[-1]+('*'+str(x['o']) if 'o' in x else ''))
        else: o.append(x['t'])
    return '+'.join(o) or '-'
def desc(n):
    s=f"{n['n'][:18]}:{n['w']}x{n['h']}"
    if 'al' in n: a=n['al']; s+=f"[{a['m'][0]} {'/'.join(str(int(x)) for x in a['p'])} g{a['g']} {a['pa'][:3]}/{a['ca'][:3]}]"
    if n.get('fills'): s+=' bg='+c(n['fills'])
    if n.get('strokes'): s+=f" st={c(n['strokes'])}/{n.get('sw')}/{n.get('sa','')[:3]}"
    if n.get('r'): s+=f" r{n['r']}"
    if n.get('fx'): s+=' fx='+';'.join(f"{e['t'][:4]}{e.get('x',0)},{e.get('y',0)},{e.get('r')},{e.get('c')}" for e in n['fx'])
    if n.get('op'): s+=f" op{n['op']}"
    return s
def inner(n,d=0,out=None):
    out=[] if out is None else out
    for ch in n.get('ch',[]):
        if ch.get('hid'): out.append(f"{'.'*d}({ch['n'][:14]} HID)"); continue
        if 'tx' in ch:
            sg=ch['tx']['segs'][0] if ch['tx'].get('segs') else {}
            out.append(f"{'.'*d}T'{ch['tx']['c'][:12]}' {ch['tx'].get('ts')} {c(sg.get('fills'))} {ch['x']},{ch['y']}")
        elif 'icon' in ch:
            out.append(f"{'.'*d}I {ch['icon']['name'][5:]} {ch['w']} {c([ch['icon']['c']]) if ch['icon']['c'] else ''} {ch['x']},{ch['y']}")
        else:
            out.append(f"{'.'*d}"+desc(ch)+(f" <{ch['mc'].get('set') or ch['mc']['n']}|{','.join(ch['mc'].get('v',{}).values())}>" if ch.get('mc') else '')+f" @{ch['x']},{ch['y']}")
            if d<int(sys.argv[3] if len(sys.argv)>3 else 2): inner(ch,d+1,out)
    return out
name=sys.argv[1]; filt=[x for x in (sys.argv[2] if len(sys.argv)>2 else '').split('&') if x]
for f in glob.glob('ds/*.json'):
    d=json.load(open(f))
    if d['name']!=name: continue
    print('===',d['name'],d['id'])
    for v in d.get('variants',[d.get('node')]):
        if filt and not all(x in v['n'] for x in filt): continue
        print(desc(v),' | ',' | '.join(inner(v)))
