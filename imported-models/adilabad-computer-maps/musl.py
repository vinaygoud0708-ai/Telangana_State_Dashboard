import openpyxl, collections, json
wb=openpyxl.load_workbook('up/a.xlsx',data_only=True,read_only=True)
M={}
for i,r in enumerate(wb['State Muslim Data'].iter_rows(values_only=True)):
    if i==0 or not r[0]: continue
    M[(r[0].strip(),r[1].strip())]=(r[2],r[3])
wb2=openpyxl.load_workbook('/mnt/project-files/nirmal-census-review/Nirmal_District_2011_census_roundup_V2_corrected.xlsx',read_only=True)
old=collections.defaultdict(int); pairs=collections.defaultdict(int)
for i,r in enumerate(wb2['Compleate Dist'].iter_rows(values_only=True)):
    if i==0 or not isinstance(r[9],(int,float)): continue
    if r[3]!='Nirmal Dist': continue
    old[str(r[2]).strip()]+=r[9]; pairs[(str(r[2]).strip(),str(r[6]).strip())]+=r[9]
print('old tahsil pops from village file:'); 
for k,v in old.items():
    m=M.get(('Nirmal',k)); print(' ',k,v,'muslim file:',m)
json.dump({'pairs':[[a,b,v] for (a,b),v in pairs.items()],'M':{k[1]:v for k,v in M.items() if k[0]=='Nirmal'}},open('out/musl.json','w'))
