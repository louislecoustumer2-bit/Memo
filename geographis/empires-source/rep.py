import json,sys
V=[];R=[];Z=[]
xy=lambda s:[round(float(v),2) for q in s.split(',') for v in q.split()]
for l in open('reperes.txt'):
    p=l.rstrip('\n').split('|')
    if p[0]=='v':assert len(p)==9,l;V.append([p[1],p[2],p[3],float(p[4]),float(p[5]),int(p[6]),int(p[7]),int(p[8])])
    elif p[0]=='r':assert len(p)==7,l;R.append([p[1],p[2],p[3],int(p[4]),int(p[5]),xy(p[6])])
    elif p[0]=='z':Z.append([p[1],p[2],p[3],p[4],int(p[5]),int(p[6]),[xy(s) for s in p[7].split(';')]])
V.sort(key=lambda v:v[7]);json.dump({'villes':V,'routes':R,'zones':Z},open(sys.argv[1],'w'),ensure_ascii=False,separators=(',',':'));print(len(V),len(R),len(Z))
