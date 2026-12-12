import re,json
TE={'Basar':'బాసర','Bhainsa':'భైంసా','Dasturabad':'దస్తురాబాద్','Dilawarpur':'దిలావర్‌పూర్','Kaddampeddur':'కడెం',
 'Khanapur':'ఖానాపూర్','Kubeer':'కుభీర్','Kuntala':'కుంటాల','Laxmanchanda':'లక్ష్మణచాంద','Lokeshwaram':'లోకేశ్వరం',
 'Mamda':'మామడ','Mudhole':'ముధోల్','Narsapur G':'నర్సాపూర్ (జి)','Nirmal':'నిర్మల్ పట్టణం','Nirmal Rural':'నిర్మల్ రూరల్',
 'Pembi':'పెంబి','Sarangapur':'సారంగాపూర్','Soan':'సోన్','Tanoor':'తానూర్'}
norm=lambda s:re.sub(r'\s+','',s)
REV={norm(v):k for k,v in TE.items()}
L=open('/tmp/w/nd7.txt').read().split('\n')
starts=[i for i,l in enumerate(L) if re.match(r'^\s*కూర్పు #(\d+) \(కుటుంబం',l)]
plans={}
for bi,s in enumerate(starts):
    e=starts[bi+1] if bi+1<len(starts) else len(L)
    rank=int(re.search(r'#(\d+)',L[s]).group(1))
    blk=L[s:e]
    txt='\n'.join(blk)
    # village fix text
    fx=''
    for j,l in enumerate(blk):
        if 'గ్రా మాల సర్దు బాటు' in l:
            k=j; fx=l
            while k+1<len(blk) and blk[k+1].strip(): k+=1; fx+=' '+blk[k].strip()
            break
    vill=[]; tgt=[]
    for seg in fx.split(';'):
        t=re.findall(r'(\S+) సీటుకు ([\d,]+) మంది కావాలి',seg)
        if not t: continue
        tgt.append(t[0])
        vill+=[(v.strip(),REV.get(norm(m),norm(m)),int(pp.replace(',','')),t[0][0]) for v,m,pp in re.findall(r'([A-Za-z][A-Za-z .()\-]*?) \(([^,()]+(?:\(జి\))?), ([\d,]+)\)',seg)]
    fixable='సరిపోదు' not in fx
    seats=[]; cur=None
    for l in blk:
        m=re.match(r'^\s?(\S.*?)\s{2,}(\d\.\d\d) ల\s',l)
        if m:
            cur=dict(nm=m.group(1).strip(),pop=float(m.group(2)),left=''); seats.append(cur); 
            nums=re.findall(r'-?\d+\.\d',l[m.end():]); cur['nums']=nums[:12]; continue
        if cur is not None:
            if not l.strip(): cur=None; continue
            left=re.split(r'\s{3,}',l.strip())[0]
            if re.match(r'^[−+\-]?\d',left): continue
            cur['left']+=' '+left
    for st in seats:
        names=[]
        for x in st['left'].split(','):
            w=x.split(); hit=None
            for k in range(len(w),0,-1):
                if norm(''.join(w[:k])) in REV: hit=REV[norm(''.join(w[:k]))]; break
            if w: names.append(hit)
        st['names']=names
    plans[rank]=dict(seats=[dict(nm=x['nm'],left=x['left'],names=x['names'],pop=x['pop'],nums=x['nums']) for x in seats],vill=vill,tgt=tgt,fixable=fixable,fx=fx)
bad=[r for r,p in plans.items() if len(p['seats'])!=4 or any(None in s['names'] for s in p['seats']) or sorted(sum([s['names'] for s in p['seats']],[]))!=sorted(TE)]
print(len(plans),'bad',bad)
json.dump(plans,open('/tmp/w/t15/plans90.json','w'),ensure_ascii=False,indent=0)
