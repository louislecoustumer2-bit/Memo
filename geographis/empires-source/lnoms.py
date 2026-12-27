import json,re
def area(r):return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(r,r[1:])))/2
Y=[-123000,-10000,-8000,-5000,-4000,-3000,-2000,-1500,-1000,-700,-500,-400,-323,-300,-200,-100,-1,100,200,300,400,500,600,700,800,900,1000,1100,1200,1279,1300,1400,1492,1500,1530,1600,1650,1700,1715,1783,1800,1815,1880,1900,1914,1920,1930,1938,1945,1960,1994]
EP={'pre':(-130000,-3000),'ant':(-3000,400),'ma':(400,1492),'tm':(1492,1783),'co':(1783,1994)}
used={}
for l in open('empires.txt'):
    if l[0]=='#':continue
    p=l.rstrip('\n').split('|',6)
    for part in p[6].split(';'):
        part=re.sub(r'^(-?\d+)-(-?\d*)=','',part)
        if part[:2] in('d:','c:'):continue
        ys,rx=part.split(':',1)
        for y in map(int,ys.split(',')):used.setdefault(y,[]).extend((p[0],r[0]=='>',re.compile(r.lstrip('>'))) for r in rx.split('/'))
S={}
for y in Y:
    for f in json.load(open(f'w/{y}.json'))['features']:
        p=f['properties'];n=(p.get('NAME') or '').strip();s=(p.get('SUBJECTO') or '').strip();g=f['geometry']
        if not n or not g:continue
        ps=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
        a=0;eu=0
        for q in ps:
            t=area(q[0]);a+=t;x,z=q[0][0][:2]
            if -11<x<45 and 34<z<61:eu+=t
        m=next((i for i,sb,r in used.get(y,[]) if r.fullmatch(s if sb else n)),None)
        e=S.setdefault((n,y),[0,0,m]);e[0]+=a;e[1]+=eu;e[2]=e[2] or m
if __name__=='__main__':
    json.dump([[k[0],k[1],*v] for k,v in S.items()],open('enum.json','w'))
    seen=set()
    for e,(a,b) in EP.items():
        N={}
        for (n,y),(A,eu,m) in S.items():
            if a<=y<=b:
                o=N.setdefault(n,[0,0,None,[]]);o[0]=max(o[0],A);o[1]=max(o[1],eu);o[2]=o[2] or m;o[3].append(y)
        th={'pre':0,'ant':0,'ma':.4,'tm':6,'co':3}[e];L=sorted(n for n,o in N.items() if (o[0]>=th or o[1]>.25) and n not in seen)
        print('\n##',e,len(L));
        if e in('tm','co'):print('|'.join(n+('*' if N[n][2] else '') for n in L))
        seen|=set(L)
