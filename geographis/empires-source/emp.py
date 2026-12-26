import json,re,math
W={}
def snap(y):
    if y not in W:W[y]=json.load(open('w/%d.json'%y))['features']
    return W[y]
def area(r):return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(r,r[1:])))/2
def dp(p,e):
    if len(p)<3:return p
    keep=[0,len(p)-1];st=[(0,len(p)-1)]
    while st:
        a,b=st.pop();ax,ay=p[a];bx,by=p[b];L=math.hypot(bx-ax,by-ay);m=0;k=-1
        for i in range(a+1,b):
            d=abs((bx-ax)*(ay-p[i][1])-(ax-p[i][0])*(by-ay))/L if L else math.hypot(p[i][0]-ax,p[i][1]-ay)
            if d>m:m=d;k=i
        if m>e:keep.append(k);st+=[(a,k),(k,b)]
    return [p[i] for i in sorted(set(keep))]
def rings(y,rx):
    N=[re.compile(r[1:] if r[0]=='>' else r) for r in rx];S=[r[0]=='>' for r in rx];o=[]
    for f in snap(y):
        n=(f['properties'].get('NAME') or '').strip();s=(f['properties'].get('SUBJECTO') or '').strip()
        if f['geometry'] and any(c.fullmatch(s if b else n) for c,b in zip(N,S)):
            g=f['geometry'];ps=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
            o+=[[(q[0],q[1]) for q in p[0]] for p in ps]
    o.sort(key=area,reverse=True)
    if not o:return []
    big=area(o[0]);r=[]
    for p in o:
        if area(p)<min(.25,big/20):continue
        q=dp(p[:-1]+[p[0]],.13)
        if len(q)<4:q=p if len(p)<12 else p[::len(p)//8]
        r.append([v for a in q for v in (round(a[0]*10),round(a[1]*10))])
    return r
D={}
for l in open('dessins.txt'):
    k,g=l.strip().split('|');D[k]=[[round(float(v)*10) for q in p.split(',') for v in q.split()] for p in g.split(';')]
E=[];forms=[];ix={}
def form(o):
    k=json.dumps(o)
    if k not in ix:ix[k]=len(forms);forms.append(o)
    return ix[k]
for l in open('empires.txt'):
    if l[0]=='#':continue
    i,a,b,fr,en,es,sp=l.rstrip('\n').split('|',6);a=int(a);b=int(b) if b else 2100;T=[]
    pts=[]
    for part in sp.split(';'):
        m=re.match(r'(-?\d+)-(-?\d*)=(.*)',part);lo,hi=(int(m[1]),int(m[2]) if m[2] else b) if m else (None,None)
        if m:part=m[3]
        if part[:2]=='d:':T.append([lo if m else a,hi if m else b,form(D[part[2:]])])
        elif part[:2]=='c:':T.append([lo if m else a,hi if m else b,part[2:]])
        else:
            ys,rx=part.split(':',1);q=[]
            for y in map(int,ys.split(',')):
                r=rings(y,rx.split('/'))
                if not r:print('VIDE',i,y,rx);continue
                q.append((y,form(r)))
            if m:
                for k,(y,f) in enumerate(q):T.append([lo if k==0 else (q[k-1][0]+y)//2,hi if k==len(q)-1 else (y+q[k+1][0])//2,f])
            else:pts+=q
    pts.sort()
    fixed=sorted((t[0],t[1]) for t in T)
    lo=a;hi=b
    if fixed and pts:hi=min(x for x,_ in fixed)
    for k,(y,f) in enumerate(pts):T.append([lo if k==0 else (pts[k-1][0]+y)//2,hi if k==len(pts)-1 else (y+pts[k+1][0])//2,f])
    T.sort(key=lambda t:t[0]);U=[]
    for t in T:
        if U and U[-1][2]==t[2]:U[-1][1]=t[1]
        else:U.append(t)
    if not U:print('SANS FORME',i)
    E.append([i,a,b,fr,en,es,U])
# couleurs : deux empires voisins au même moment n'ont pas la même
def box(f):
    xs=[v for r in f for v in r[::2]];ys=[v for r in f for v in r[1::2]];return min(xs),min(ys),max(xs),max(ys)
B={k:box(f) for k,f in enumerate(forms)};CB=json.load(open('cbox.json'))
def bb(f):
    if isinstance(f,int):return B[f]
    c=[CB[x] for x in f.split()];return min(x[0] for x in c),min(x[1] for x in c),max(x[2] for x in c),max(x[3] for x in c)
col=[]
for n,e in enumerate(E):
    used={}
    for m in range(n):
        for s in e[6]:
            for t in E[m][6]:
                if s[0]<t[1] and t[0]<s[1]:
                    p,q=bb(s[2]),bb(t[2])
                    if p[0]-20<q[2] and q[0]-20<p[2] and p[1]-20<q[3] and q[1]-20<p[3]:used[col[m]]=used.get(col[m],0)+1
    c=min(range(12),key=lambda c:(used.get(c,0),(c-n*5)%12));col.append(c);e.append(c)
json.dump({'f':forms,'e':E},open('empires.json','w'),ensure_ascii=False,separators=(',',':'))
import os
print(len(E),'empires',len(forms),'formes',os.path.getsize('empires.json')/1e3,'ko')
