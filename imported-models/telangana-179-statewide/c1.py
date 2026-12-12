import openpyxl,json
R=[r for r in openpyxl.load_workbook('/mnt/project-files/nirmal-deep-study/inputs/scst.xlsx',data_only=True).worksheets[0].iter_rows(min_row=2,values_only=True) if r[1]]
P=sum(r[2] for r in R); SC=sum(r[5] for r in R); ST=sum(r[9] for r in R)
N=179
print(P,SC,ST,SC/P,ST/P,'SC',SC/P*N,'ST',ST/P*N,'PC SC',SC/P*26,'PC ST',ST/P*26)
def lr(vals,n):
    b={k:int(v) for k,v in vals.items()}
    for k in sorted(vals,key=lambda k:-(vals[k]%1))[:n-sum(b.values())]: b[k]+=1
    return b
acq={r[1]:r[2]/(P/N) for r in R}; ac=lr(acq,N)
nsc=round(SC/P*N); nst=round(ST/P*N)
scq={r[1]:r[5]/(SC/nsc) for r in R}; sc=lr(scq,nsc)
stq={r[1]:r[9]/(ST/nst) for r in R}; st=lr(stq,nst)
for r in sorted(R,key=lambda r:-r[2]):
    k=r[1]; print(f"{k:22s} pop={r[2]:>8} acq={acq[k]:.2f} AC={ac[k]} avg={r[2]/ac[k]:,.0f} dev={(r[2]/ac[k])/(P/N)-1:+.1%}  SC%={r[6]*100:.1f} scq={scq[k]:.2f} SC={sc[k]}  ST%={r[10]*100:.1f} stq={stq[k]:.2f} ST={st[k]}")
print(sum(ac.values()),nsc,nst)
print('ST frac order',[(k,round(stq[k],2)) for k in sorted(stq,key=lambda k:-(stq[k]%1))][:16])
json.dump(dict(R=[list(r) for r in R],P=P,SC=SC,ST=ST,ac=ac,acq=acq,sc=sc,scq=scq,st=st,stq=stq,nsc=nsc,nst=nst),open('c1.json','w'))
