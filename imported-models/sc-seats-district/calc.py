import openpyxl,json
R=[r for r in openpyxl.load_workbook('/mnt/project-files/nirmal-deep-study/inputs/scst.xlsx',data_only=True).worksheets[0].iter_rows(min_row=2,values_only=True) if r[1]]
P=sum(r[2] for r in R); SC=sum(r[5] for r in R); ST=sum(r[9] for r in R)
print(len(R),P,SC,ST,SC/P,SC/P*182,ST/P*182)
avg=P/182
ac={r[1]:r[2]/avg for r in R}
# AC: >1/2 rule
half={k:int(v)+(1 if v-int(v)>=0.5 else 0) for k,v in ac.items()}
lr={k:int(v) for k,v in ac.items()}
for k in sorted(ac,key=lambda k:-(ac[k]%1))[:182-sum(lr.values())]: lr[k]+=1
print('AC half sum',sum(half.values()),'LR sum',sum(lr.values()))
print([ (k,round(ac[k],2),half[k],lr[k]) for k in ac if half[k]!=lr[k]])
n=28;q=SC/n
sh={r[1]:r[5]/q for r in R}
b={k:int(v) for k,v in sh.items()}
order=sorted(sh,key=lambda k:-(sh[k]%1))
for k in order[:n-sum(b.values())]: b[k]+=1
print('base',sum(int(v) for v in sh.values()),'q',q)
for k in order: print(f"{k:22s} sh={sh[k]:.3f} frac={sh[k]%1:.3f} seats={b[k]} AC={lr[k]} ac={ac[k]:.2f}")
print('half rule SC',sum(int(v)+(v%1>=0.5) for v in sh.values()))
json.dump({'R':[list(r) for r in R],'ac':lr,'acq':ac,'sh':sh,'b':b,'q':q,'P':P,'SC':SC},open('calc.json','w'))
