# Cartes par époque : epoque-*.json (États de empires.txt en contours fins, et peuples ou États plus petits des cartes d'origine, nommés par noms-epoques.txt).
# À lancer dans un dossier qui contient w/ (world_*.geojson renommés -500.json, 1700.json…), empires.txt, dessins.txt, noms-epoques.txt, cbox.json.
import json,re,math,sys,os
from lnoms import area,EP,Y,used
import unicodedata
TOL,MUL=.04,100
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
W={}
def snap(y):
    if y not in W:W[y]=json.load(open('w/%d.json'%y))['features']
    return W[y]
def simp(o,mn):
    o=sorted(o,key=area,reverse=True);r=[]
    for p in o:
        if r and area(p)<min(mn,area(o[0])/12):continue
        # un anneau fermé : on coupe en deux pour que la simplification ne s'effondre pas
        h=len(p)//2;q=dp(p[:h+1],TOL)[:-1]+dp(p[h:],TOL)[:-1]
        if len(q)<4:q=p[:-1]
        v=[];lx=ly=0
        for a in q:
            x,y=round(a[0]*MUL),round(a[1]*MUL)
            if v and x==lx and y==ly:continue
            v+=[x-lx,y-ly];lx,ly=x,y
        r.append(v)
    return r
def feats(y):
    for f in snap(y):
        p=f['properties'];g=f['geometry'];n=(p.get('NAME') or '').strip()
        if n and g:yield n,(p.get('SUBJECTO') or '').strip(),[[(q[0],q[1]) for q in a[0]] for a in (g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']])]
forms=[];ix={}
def form(o):
    k=json.dumps(o)
    if k not in ix:ix[k]=len(forms);forms.append(o)
    return ix[k]
def rings(y,rx):
    N=[(r[0]=='>',re.compile(r.lstrip('>'))) for r in rx];o=[]
    for n,s,ps in feats(y):
        if any(c.fullmatch(s if b else n) for b,c in N):o+=ps
    return simp(o,.08) if o else []
D={}
for l in open('dessins.txt'):
    k,g=l.strip().split('|');D[k]=[]
    for p in g.split(';'):
        v=[];lx=ly=0
        for q in p.split(','):
            x,y=[round(float(t)*MUL) for t in q.split()];v+=[x-lx,y-ly];lx,ly=x,y
        D[k].append(v)
def principaux(lo0,hi0):
    E=[]
    for l in open('empires.txt'):
        if l[0]=='#':continue
        i,a,b,fr,en,es,sp=l.rstrip('\n').split('|',6);a=int(a);b=int(b) if b else 2100
        if b<=lo0 or a>=hi0:continue
        T=[];pts=[]
        for part in sp.split(';'):
            m=re.match(r'(-?\d+)-(-?\d*)=(.*)',part);lo,hi=(int(m[1]),int(m[2]) if m[2] else b) if m else (None,None)
            if m:part=m[3]
            if part[:2]=='d:':T.append([lo if m else a,hi if m else b,('d',part[2:])])
            elif part[:2]=='c:':T.append([lo if m else a,hi if m else b,('c',part[2:])])
            else:
                ys,rx=part.split(':',1);q=[(y,('r',y,rx)) for y in map(int,ys.split(','))]
                if m:
                    for k,(y,f) in enumerate(q):T.append([lo if k==0 else (q[k-1][0]+y)//2,hi if k==len(q)-1 else (y+q[k+1][0])//2,f])
                else:pts+=q
        pts.sort();fx=[t[0] for t in T];lo,hi=a,(min(fx) if fx and pts else b)
        for k,(y,f) in enumerate(pts):T.append([lo if k==0 else (pts[k-1][0]+y)//2,hi if k==len(pts)-1 else (y+pts[k+1][0])//2,f])
        T.sort(key=lambda t:t[0]);U=[]
        for t in T:
            if t[1]<=lo0 or t[0]>=hi0:continue
            f=t[2];g=form(D[f[1]]) if f[0]=='d' else f[1] if f[0]=='c' else form(rings(f[1],f[2].split('/')))
            if U and U[-1][2]==g:U[-1][1]=t[1]
            else:U.append([t[0],t[1],g])
        if U:E.append([i,a,b,fr,en,es,U,0,'e'])
    return E
NT={}
for l in open('noms-epoques.txt'):
    if l[0]=='#':continue
    p=l.rstrip('\n').split('|');n,fr,en,es,t=p;NT[n]=(fr,en or fr,es or en or fr,t)
def propre(n):
    lat=lambda s:all(ord(c)<0x250 or 0x1e00<=ord(c)<0x1f00 or c in "’ʻ'" for c in s)
    m=re.search(r'\(([^()]*)\)\s*$',n);b=re.sub(r'\s*\(.*','',n).strip()
    if m:n=m[1] if len(m[1])>2 else b
    n=n.split('/')[0].split(',')[0].strip(' []')
    return n if lat(n) and 2<len(n)<26 else None
MAIN={n for n,y,A,eu,m in json.load(open('enum.json')) if m and n not in NT}
def autres(ys,lo0,hi0,mini,deja,M,bords=None):
    G={}
    for y in ys:
        P={};TM={};QM={}
        for n,s,ps in feats(y):
            m=next((i for i,sb,r in used.get(y,[]) if r.fullmatch(s if sb else n)),None)
            if m:TM[m]=TM.get(m,0)+sum(map(area,ps))
            if n in('Georgia','Armenia','Azerbaijan') and 1800<y<1918:
                if y>=1828:P.setdefault(('Caucase russe','Russian Caucasus','Cáucaso ruso','k'),[]).extend(ps)
                continue
            if n in NT:
                fr,en,es,t=NT[n]
                if t=='-':continue
            elif n in MAIN:continue
            else:
                if n in CN:
                    if y>1850 and CN[n][3] in ACT(M,y):continue
                    fr,en,es=CN[n][:3];t='s';P.setdefault((fr,en,es,'k' if m else t),[]).extend(ps)
                    if m:QM[fr]=m
                    continue
                c=propre(n)
                if not c:continue
                fr=en=es=c;t='c'
            if fr in deja and any(a<=y<b for a,b in deja[fr]):continue
            P.setdefault((fr,en,es,'k' if m else t),[]).extend(ps)
            if m:QM[fr]=m
        for k,ps in P.items():
            A=sum(map(area,ps))
            if k[3]=='k' and A>.7*TM.get(QM.get(k[0]),1e9):continue
            if A<(.12 if k[0] in FRS else mini):continue
            if k[3]!='k' and M and couvert(ps,y,M):continue
            G.setdefault(k,{})[y]=form(simp(ps,.08))
    E=[];z=0
    for (fr,en,es,t),g in G.items():
        i=[ys.index(y) for y in sorted(g)];runs=[]
        for k in i:
            if runs and k==runs[-1][-1]+1:runs[-1].append(k)
            else:runs.append([k])
        for r in runs:
            U=[]
            for k in r:
                a=lo0 if k==0 else (ys[k-1]+ys[k])//2;b=hi0 if k==len(ys)-1 else (ys[k]+ys[k+1])//2;f=g[ys[k]]
                if bords:a,b=bords[k]
                if U and U[-1][2]==f:U[-1][1]=b
                else:U.append([a,b,f])
            z+=1;E.append(['x%d'%z,U[0][0],U[-1][1],fr,en,es,U,0,t,ys[r[0]],ys[r[-1]]])
    return E
# Un territoire déjà couvert par un État principal à la même date ferait doublon.
PAYS={}
for f in json.load(open('ne/c.json'))['features']:
    g=f['geometry'];PAYS[f['properties']['a']]=[a[0] for a in (g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']])]
def dans(x,y,r):
    c=False
    for (a,b),(d,e) in zip(r,r[1:]+r[:1]):
        if (b>y)!=(e>y) and x<(d-a)*(y-b)/(e-b)+a:c=not c
    return c
def bx(r):return min(p[0] for p in r),min(p[1] for p in r),max(p[0] for p in r),max(p[1] for p in r)
RC={}
def anneaux(f):
    k=str(f)
    if k not in RC:
        if isinstance(f,str):o=[[(p[0],p[1]) for p in q][::max(1,len(q)//400)] for c in f.split() for q in PAYS.get(c,[]) if len(q)>12]
        else:
            o=[]
            for v in forms[f]:
                x=y=0;q=[]
                for i in range(0,len(v),2):x+=v[i];y+=v[i+1];q.append((x/MUL,y/MUL))
                o.append(q)
        RC[k]=[(bx(q),q) for q in o]
    return RC[k]
def couvert(ps,y,M):
    A=[(bx(p),p) for p in sorted(ps,key=area)[-3:]];P=[]
    for b,p in A:
        for i in range(7):
            for j in range(7):
                x,z=b[0]+(b[2]-b[0])*(i+.5)/7,b[1]+(b[3]-b[1])*(j+.5)/7
                if dans(x,z,p):P.append((x,z))
    if not P:return False
    R=[q for m in M if m[1]<=y<m[2] for t in m[6] if t[0]<=y<t[1] for q in anneaux(t[2])]
    return sum(any(b[0]<=x<=b[2] and b[1]<=z<=b[3] and dans(x,z,q) for b,q in R) for x,z in P)>.55*len(P)
CN={}
for f in json.load(open('ne/pays-noms.json')):CN[f[0]]=f[1:]
def ACT(M,y):return {c for m in M for t in m[6] if t[0]<=y<t[1] and isinstance(t[2],str) for c in t[2].split()}
FRS={v[0] for v in NT.values()}
def box(f):
    xs=[];ys=[]
    for r in f:
        x=y=0
        for k in range(0,len(r),2):x+=r[k];y+=r[k+1];xs.append(x);ys.append(y)
    return min(xs)/10,min(ys)/10,max(xs)/10,max(ys)/10
CB=json.load(open('cbox.json'))
OUT=sys.argv[1]
NOM={'pre':'prehistoire','ant':'antiquite','ma':'moyen-age','tm':'temps-modernes','co':'epoque-contemporaine'}
BO={'pre':(-300000,-3000),'ant':(-3000,476),'ma':(476,1492),'tm':(1492,1789),'co':(1789,2100)}
SN={'pre':[-123000,-10000,-8000,-5000,-4000,-3000],'ant':[y for y in Y if -3000<=y<=400],'ma':[y for y in Y if 500<=y<=1400]+[1492],'tm':[y for y in Y if 1492<=y<=1783],'co':[y for y in Y if 1783<=y<=1960]}
for e in (sys.argv[2:] or NOM):
    forms.clear();ix.clear();lo,hi=BO[e]
    M=[] if e=='pre' else principaux(lo,hi)
    deja={}
    for m in M:deja.setdefault(m[3],[]).append((m[1],m[2]))
    X=autres(SN[e],lo,hi,{'pre':.2,'ant':.2,'ma':1.2,'tm':3,'co':3}[e],deja,M,[(-300000,-40000),(-12000,-9000),(-9000,-6500),(-6500,-4500),(-4500,-3500),(-3500,-3000)] if e=='pre' else None);RC.clear();E=M+X
    B={k:box(f) for k,f in enumerate(forms)}
    def bb(f):
        if isinstance(f,int):return B[f]
        c=[CB[x] for x in f.split()];return min(x[0] for x in c),min(x[1] for x in c),max(x[2] for x in c),max(x[3] for x in c)
    col=[]
    for n,x in enumerate(E):
        u={}
        for m in range(n):
            for s in x[6]:
                for t in E[m][6]:
                    if s[0]<t[1] and t[0]<s[1]:
                        p,q=bb(s[2]),bb(t[2])
                        if p[0]-20<q[2] and q[0]-20<p[2] and p[1]-20<q[3] and q[1]-20<p[3]:u[col[m]]=u.get(col[m],0)+1
        c=min(range(12),key=lambda c:(u.get(c,0),(c-n*5)%12));col.append(c);x[7]=c
    p=OUT+'/epoque-'+NOM[e]+'.json';json.dump({'d':1,'f':forms,'e':E},open(p,'w'),ensure_ascii=False,separators=(',',':'))
    print(e,len(M),'principaux',len(X),'autres',len(forms),'formes',os.path.getsize(p)//1000,'ko',flush=True)
