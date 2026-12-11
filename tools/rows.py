import json,sys
d=json.load(open(sys.argv[1]))
def cell(c):
    cp=c.get('cp',{}); v=c.get('mc',{}).get('v',{})
    t=v.get('Type')
    if t=='Badge':
        b=[x for x in c.get('ch',[]) if x.get('mc')]
        if b: return f"[{b[0].get('cp',{}).get('Label')}|{b[0]['mc']['v'].get('Tone')}]"
    if t=='Two Lines': return f"{cp.get('Text')} / {cp.get('Sub Text')}"
    if t=='Text': return f"{cp.get('Text')}"
    # non-cell
    texts=[]
    def w(n):
        if n.get('hid'): return
        if 'tx' in n: texts.append(n['tx']['c'])
        if 'mc' in n and n['mc'] and n['mc'].get('set')=='Badge': texts.append('['+str(n.get('cp',{}).get('Label'))+']'); return
        if 'mc' in n and n['mc'] and n['mc'].get('set')=='Switch': texts.append('SW:'+n['mc']['v'].get('Checked','')); return
        if 'icon' in n: texts.append('<'+n['icon']['name'][5:]+'>'); return
        for k in n.get('ch',[]): w(k)
    w(c); return ' '.join(texts)
def find(n,pred,out):
    if pred(n): out.append(n); return
    for c in n.get('ch',[]): find(c,pred,out)
rows=[]; find(d,lambda n:n['n'].startswith('Row ·') or n['n'].startswith('Row '),rows)
for r in rows:
    print(r['n'][:30].ljust(30), r['h'], ' || '.join(cell(c) for c in r.get('ch',[]) if not c.get('hid')))
