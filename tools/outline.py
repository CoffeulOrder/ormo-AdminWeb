import json,sys
def col(fills):
    if not fills or fills=='MIXED': return ''
    out=[]
    for f in fills:
        if f.get('hid'): continue
        if f['t']=='SOLID': out.append((f.get('var') or '').split('/')[-1]+'='+(f.get('rc') or f['c'])+('*%s'%f['o'] if 'o' in f else ''))
        else: out.append(f['t'])
    return ','.join(out)
def p(n,d,maxd):
    s='  '*d+f"{n['t'][:4]} {n['n']}"
    if n.get('hid'): s+=' HID'
    if 'mc' in n and n['mc']: s+=f" <{n['mc'].get('set') or n['mc']['n']}{'|'+','.join(f'{k}={v}' for k,v in n['mc'].get('v',{}).items()) if n['mc'].get('v') else ''}>"
    s+=f" {n['w']}x{n['h']}@{n['x']},{n['y']}"
    if 'al' in n: a=n['al']; s+=f" [{a['m'][0]} p{'/'.join(str(int(x)) for x in a['p'])} g{a['g']} {a['pa'][:3]}/{a['ca'][:3]}]"
    if 'sz' in n: s+=f" {n['sz'][0][:2]}/{n['sz'][1][:2]}"
    if n.get('abs'): s+=' ABS'
    c=col(n.get('fills'))
    if c: s+=' bg:'+c
    if n.get('strokes'): s+=f" st:{col(n['strokes'])}/{n.get('sw')}"
    if n.get('r'): s+=f" r{n['r']}"
    if n.get('fx'): s+=' fx'
    if 'tx' in n:
        t=n['tx']; sg=t['segs'][0] if t.get('segs') else {}
        s+=f" \"{t['c'][:40]}\" {t.get('ts') or ''} {sg.get('fz')}/{sg.get('lh')}/{sg.get('fw')} {col(sg.get('fills'))} {t['ah'][:1]}{t['ar'][:1]}"
    if 'icon' in n: s+=f" ICON {n['icon']['name']} {col([n['icon']['c']]) if n['icon']['c'] else ''}"
    if 'cp' in n: s+=' cp:'+json.dumps(n['cp'],ensure_ascii=False)[:120]
    if 'rx' in n: s+=' RX->'+';'.join(f"{r['t']}:{r.get('destName','')}" for r in n['rx'])
    if 'bv' in n: s+=' bv:'+','.join(f"{k}={v}" for k,v in n['bv'].items())[:100]
    print(s)
    if d<maxd:
        for c in n.get('ch',[]): p(c,d+1,maxd)
f=json.load(open(sys.argv[1])); p(f,0,int(sys.argv[2]) if len(sys.argv)>2 else 99)
