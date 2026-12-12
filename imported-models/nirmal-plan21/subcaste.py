import openpyxl,json
from fractions import Fraction
from math import lcm
ws=openpyxl.load_workbook('/tmp/w/up2/caste.xlsx',data_only=True).worksheets[2]
R=list(ws.iter_rows(values_only=True)); H=list(R[0][1:])
C={}
for r in R[1:]:
    if not r[0]: continue
    v=[x or 0 for x in r[1:]]; N=1
    for x in v:
        if x: N=lcm(N,Fraction(x).limit_denominator(1000000).denominator)
    C[r[0].strip()]=[round(x*N) for x in v]
idx=[H.index(m) for m in ('Nirmal','Nirmal_Rural','Sarangapur')]
seat={k:sum(v[i] for i in idx) for k,v in C.items()}; allv={k:sum(v) for k,v in C.items()}
TS=sum(seat.values()); TA=sum(allv.values())
rows=sorted(C,key=lambda k:-seat[k])
json.dump(dict(H=H,C=C,TS=TS,TA=TA),open('/tmp/w/p21/subcaste.json','w'))
if __name__=='__main__':
    print(TS,TA)
    for k in rows[:28]: print(k,seat[k],round(seat[k]/TS*100,1),round(allv[k]/TA*100,1),round(seat[k]/allv[k]*100))
    print('rest',sum(seat[k] for k in rows[28:])/TS*100)
