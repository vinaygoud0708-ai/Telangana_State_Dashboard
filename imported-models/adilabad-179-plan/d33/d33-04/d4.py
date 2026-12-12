import sys,os,io,contextlib; sys.path.insert(0,'/tmp/w/cmp'); os.chdir('/tmp/w/cmp')
with contextlib.redirect_stdout(io.StringIO()):
    import seatsC
    from seatsC import *
os.chdir('/tmp/w/n4s')
import pickle
from shapely.ops import unary_union
kp,kc,KV=pickle.load(open('kubcells.pkl','rb')); mp,mc,MV=pickle.load(open('mamcells.pkl','rb'))
KW=['Antharni','Bakot','Chondi','Khasra','Kupti','Malegaon','Pangra','Rajura','Sowna']
MK=pickle.load(open('corr.pkl','rb'))[0][2]
def add(name,parent,V,vs,cells):
    p=sum(V[v][0] for v in vs); s=sum(V[v][1] for v in vs); t=sum(V[v][2] for v in vs)
    POP[name]=p; SC[name]=s; ST[name]=t; MUS[name]=MUS[parent]*p/POP[parent]; DIST[name]='Nirmal'
    g=unary_union([cells[v] for v in vs]).intersection(G[parent]).buffer(0); G[name]=g
    r=parent+' (rest)'; POP[r]=POP[parent]-p; SC[r]=SC[parent]-s; ST[r]=ST[parent]-t; MUS[r]=MUS[parent]-MUS[name]; DIST[r]='Nirmal'; G[r]=G[parent].difference(g).buffer(0)
add('Kubeer (9 to Bhainsa)','Kubeer',KV,KW,kc); add('Mamda (11 to Khanapur)','Mamda',MV,MK,mc)
_b=seatsC.base
def base2(m):
    for k in ('Kubeer','Mamda'):
        if m.startswith(k+' ('): return k
    return _b(m)
seatsC.base=base2
S=[('AMR (Dilawarpur–Sarangapur)',['Dilawarpur','Sarangapur','Narsapur G','Kuntala','Lokeshwaram','Kubeer (rest)']),
('Bhainsa–Mudhole',['Bhainsa','Tanoor','Mudhole','Basar','Kubeer (9 to Bhainsa)']),
('Nirmal Town',['Nirmal','Nirmal Rural W','Nirmal Rural E','Soan','Mamda (rest)']),
('Khanapur',['Khanapur','Kaddampeddur','Dasturabad','Pembi','Laxmanchanda','Mamda (11 to Khanapur)'])]
AV=sum(POP[m] for _,ms in S for m in ms)/4
out=[]
for n,ms in S:
    p=sum(POP[m] for m in ms); s=dict(name=n,mandals=ms,pop=p,sc=sum(SC[m] for m in ms),st=sum(ST[m] for m in ms),mus=sum(MUS[m] for m in ms),v=seatsC.votes(ms),geom=unary_union([G[m].buffer(40) for m in ms]).buffer(-40))
    out.append(s); print(n,p,f"{(p/AV-1)*100:+.1f}",round(s['sc']/p*100,2),round(s['st']/p*100,2),round(s['mus']/p*100,1),[round(x,1) for x in s['v']],s['geom'].geom_type)
print('AV',AV, 'Kubeer9',POP['Kubeer (9 to Bhainsa)'],'Mamda11',POP['Mamda (11 to Khanapur)'])
pickle.dump(dict(S=out,AV=AV,KW=KW,MK=MK,KV=KV,MV=MV,units={k:(POP[k],SC[k],ST[k],MUS[k]) for k in ['Kubeer (9 to Bhainsa)','Kubeer (rest)','Mamda (11 to Khanapur)','Mamda (rest)']}),open('d4.pkl','wb'))
