import json,sys
d=json.load(open(sys.argv[1])); root=sys.argv[2] if len(sys.argv)>2 else None
def find(n,name):
    if n['n']==name: return n
    for c in n.get('ch',[]):
        r=find(c,name)
        if r: return r
start=find(d,root) if root else d
out=[]
def w(n):
    if n.get('hid'): return
    if n['n'] in ('Side Nav',): return
    if 'tx' in n: out.append(n['tx']['c'].replace('\n','⏎'))
    if n.get('mc') and n['mc'].get('set') in ('Chip','Text Input','Badge','Action Button','Callout','Switch','Radio','Checkbox','Field','Tab','Store Card','Menu Card','List Item','Textarea','Segmented Control','Stepper / Step','Action Button / Icon Only'):
        out.append('{'+n['mc']['set']+':'+','.join(f'{b}' for a,b in n['mc'].get('v',{}).items())+'}')
    if 'icon' in n: out.append('<'+n['icon']['name'][5:]+'>')
    for c in n.get('ch',[]): w(c)
w(start); print(' | '.join(out))
