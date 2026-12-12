import openpyxl, json
wb=openpyxl.load_workbook('up/a.xlsx',data_only=True,read_only=True)
rows=list(wb['Form 20'].iter_rows(values_only=True))
F={}; ac=None
for r in rows:
    if r[0] in ('Khanapur','Mudhole','Nirmal'): ac=r[0]; continue
    if r[1] and r[1]!='Mandal Name':
        a=r[2:6]; b=r[8:12]
        F[(ac,r[1].strip())]={'L':a,'R':b}
for k,v in F.items():
    print(k, 'sumL %.3f sumR %.3f'%(sum(v['L']),sum(v['R'])))
json.dump({f'{k[0]}|{k[1]}':v for k,v in F.items()},open('out/f20raw.json','w'))
