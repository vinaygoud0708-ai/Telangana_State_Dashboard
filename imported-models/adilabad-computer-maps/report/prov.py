import geopandas as gpd, ast, json, pickle
U=gpd.read_file('/tmp/w/out/units.gpkg'); U['old']=U.old.apply(ast.literal_eval)
R=json.load(open('/tmp/w/out/results.json'))['best']
P=pickle.load(open('/tmp/w/out/pcsel.pkl','rb'))
OLD={'Adilabad':'ఆదిలాబాద్','Boath':'బోథ్ (ST)','Khanapur':'ఖానాపూర్ (ST)','Asifabad':'ఆసిఫాబాద్ (ST)','Sirpur':'సిర్పూర్',
     'Chennur':'చెన్నూర్ (SC)','Bellampalli':'బెల్లంపల్లి (SC)','Mancherial':'మంచిర్యాల','Nirmal':'నిర్మల్','Mudhole':'ముధోల్'}
CURPC={'Adilabad':'ఆదిలాబాద్','Boath':'ఆదిలాబాద్','Khanapur':'ఆదిలాబాద్','Asifabad':'ఆదిలాబాద్','Sirpur':'ఆదిలాబాద్','Nirmal':'ఆదిలాబాద్','Mudhole':'ఆదిలాబాద్',
       'Chennur':'పెద్దపల్లి','Bellampalli':'పెద్దపల్లి','Mancherial':'పెద్దపల్లి'}
def fix(x): return x.replace('Bhoraj + Jainad + Sathnala','Jainad, Bhoraj, Sathnala').replace('Boath + Sonala','Boath, Sonala')
def seat_prov(names,dist):
    sub=U[U.label.isin(names)&(U.District==dist)]
    by={}
    for _,r in sub.iterrows():
        tot=sum(r.old.values())
        for k,v in r.old.items():
            e=by.setdefault(k,[0,[]]); e[0]+=v
            e[1].append(fix(r.label)+('' if v>=tot-1 else f' (భాగం, {v:,})'))
    return sorted(by.items(),key=lambda x:-x[1][0])
def block(key):
    dist='Adilabad' if key=='Adilabad_risk' else key
    h='<div class=prov><b>కొత్త సీట్లు ప్రస్తుత ఏ నియోజకవర్గాల నుండి:</b><ul>'
    for s in R[key]['seats']:
        pr=seat_prov(s['names'],dist); tot=sum(v[0] for k,v in pr)
        parts='; '.join(f"పాత <b>{OLD[k]}</b> నుండి {v[0]:,} ({v[0]/tot*100:.0f}%): {', '.join(v[1])}" for k,v in pr)
        h+=f"<li><b>{s['name']}{' ('+s['res']+')' if s['res'] else ''}</b> = {parts}</li>"
    return h+'</ul></div>'
SD={}
for d in ['Adilabad','Kumurambheem Asifabad','Mancherial','Nirmal']:
    for s in R[d]['seats']: SD[s['name']]=(s['names'],d)
TE={'Adilabad':'ఆదిలాబాద్','Boath':'బోథ్','Utnoor':'ఉట్నూర్','Jainad':'జైనథ్','Asifabad':'ఆసిఫాబాద్','Kagaznagar':'కాగజ్‌నగర్','Sirpur':'సిర్పూర్',
'Luxettipet':'లక్సెట్టిపేట','Chennur':'చెన్నూర్','Mancherial':'మంచిర్యాల','Bellampalli':'బెల్లంపల్లి','Kubeer':'కుభీర్','Mudhole':'ముధోల్','Khanapur':'ఖానాపూర్','Nirmal':'నిర్మల్'}
def pcblock(k,names):
    h='<div class=prov><b>కొత్త ఎంపీ సీట్లు ప్రస్తుత ఏ నియోజకవర్గాల నుండి:</b><ul>'
    for p,nm in zip(P[k]['pcs'],names):
        by={}
        for s in p['seats']:
            for o,(v,_) in seat_prov(*SD[s]): by[o]=by.get(o,0)+v
        tot=sum(by.values())
        acs=', '.join(f"{OLD[o]} {v/tot*100:.0f}%" for o,v in sorted(by.items(),key=lambda x:-x[1]))
        pcs={}
        for o,v in by.items(): pcs[CURPC[o]]=pcs.get(CURPC[o],0)+v
        pct=', '.join(f"ప్రస్తుత {q} ఎంపీ నుండి {v/tot*100:.0f}%" for q,v in sorted(pcs.items(),key=lambda x:-x[1]))
        out=f"; దీనికి తోడు పక్క జిల్లా నుండి {7-len(p['seats'])} సీట్లు" if p['out'] else ''
        h+=f"<li><b>{nm}</b>: మా ప్రాంత భాగం ({', '.join(TE[s] for s in p['seats'])}) లో పాత నియోజకవర్గాల వాటా: {acs}. {pct}{out}.</li>"
    return h+'</ul></div>'
if __name__=='__main__':
    print(block('Nirmal')); print(pcblock('pc1',['a','b','c']))
