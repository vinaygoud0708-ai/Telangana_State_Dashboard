import pickle,io,contextlib
ns={}
with contextlib.redirect_stdout(io.StringIO()): exec(open('/tmp/w/n78/build.py').read().split("r7,r8=")[0],ns)
X,CSS,img,inr,TE=ns['X'],ns['CSS'],ns['img'],ns['inr'],ns['TE']
d=pickle.load(open('d5.pkl','rb')); S=d['S']; AV=d['AV']; BV,TV=d['BV'],d['TV']
TE.update({'Bhainsa (north)':'భైంసా ఉత్తర 17 గ్రామాలు','Tanoor (north)':'తానూర్ ఉత్తర 6 గ్రామాలు','Bhainsa (rest)':'భైంసా (టౌన్ + దక్షిణ గ్రామాలు)','Tanoor (rest)':'తానూర్ (మిగతా)'})
NM=['AMR సీటు (పై వరుస)','ముధోల్–భైంసా (కింది వరుస)','నిర్మల్ టౌన్','ఖానాపూర్']; RES=['జనరల్','SC','జనరల్','జనరల్']
pc=lambda s,k:s[k]/s['pop']*100
t='<table class=cmp style="font-size:9.4pt"><tr><th>#</th><th>సీటు</th><th>మండలాలు / గ్రామాలు</th><th>జనాభా</th><th>జిల్లా సగటుతో తేడా</th><th>SC %</th><th>ST %</th><th>ముస్లిం % (అంచనా)</th><th>మిగతా OBC+OC %</th><th>రిజర్వేషన్</th></tr>'
for k,s in enumerate(S):
    sc,st,mu=pc(s,'sc'),pc(s,'st'),pc(s,'mus')
    t+=f"<tr{' style=\"background:#fff8e1\"' if k==0 else ''}><td>{k+1}</td><td><b>{NM[k]}</b></td><td style='font-size:8.6pt'>{', '.join(TE.get(m,m) for m in s['mandals'])}</td><td>{inr(s['pop'])}</td><td>{(s['pop']/AV-1)*100:+.1f}%</td><td><b>{sc:.2f}</b></td><td>{st:.1f}</td><td>{mu:.1f}</td><td>{100-sc-st-mu:.1f}</td><td><b>{RES[k]}</b></td></tr>"
t+='</table>'
a=S[0]; b=S[1]
P='<div class="pg txt" style="padding:6mm 9mm;font-size:9.8pt;line-height:1.5">'+X
H=[]
H.append(P+f'''<h1 style="font-size:16pt">D33-05: నిర్మల్ జిల్లా 4 సీట్లు – అడ్డంగా (పైన AMR, కింద ముధోల్–భైంసా SC)</h1>
<div class=sub>ప్రాథమిక అధ్యయనం · 8 డిసెంబర్ 2026 · 179 సీట్ల లెక్క, 33 జిల్లాల హద్దులు · నిర్మల్ 7,09,418 → 4 సీట్లు, సగటు 1,77,354, ±10% = 1,59,619–1,95,090</div>
<div class=box style="margin:4px 0 6px"><b>ఫలితం:</b> జిల్లా పడమర భాగాన్ని అడ్డంగా (ఉత్తరం / దక్షిణం) రెండుగా విభజించాను. <b>పై వరుస = AMR సీటు</b> (కుబీర్, కుంటాల, నర్సాపూర్, సారంగాపూర్, దిలావర్‌పూర్ + భైంసా, తానూర్ ఉత్తర గ్రామాలు). <b>కింది వరుస = ముధోల్–భైంసా</b> (గోదావరి వైపు: తానూర్, ముధోల్, బాసర, లోకేశ్వరం, భైంసా టౌన్). నిర్మల్‌కు వచ్చే 1 SC సీటు కింది సీటు: SC {pc(b,'sc'):.2f}% – జిల్లాలో అత్యధికం; తర్వాత ఖానాపూర్ 16.52% (తేడా {pc(b,'sc')-16.52:.2f} పాయింట్లు). AMR సీటు SC {pc(a,'sc'):.2f}% – 4లో అతి తక్కువలో ఒకటి (3వ స్థానం), జనరల్.<br>
AMR సీటు: జనాభా {inr(a['pop'])} ({(a['pop']/AV-1)*100:+.1f}%) · SC {pc(a,'sc'):.2f}% · ST {pc(a,'st'):.1f}% · ముస్లిం {pc(a,'mus'):.1f}% · సుమారు BJP ఆధిక్యం 2023 {a['v'][0]:+.1f} / 2024 {a['v'][1]:+.1f}*.</div>
{t}
<div class=sm>* సుమారు ఆధిక్యం = BJP % − తర్వాతి పార్టీ %, నిర్మల్ మండలాల ఫారం 20 మొత్తాల నుండి (విడిపోయిన మండలాలకు మండల సగటు). బూత్ స్థాయి విశ్లేషణ ఇంకా చేయలేదు. SC + ST + ముస్లిం + మిగతా OBC+OC = 100%.</div>
<div class=box style="margin-top:6px;background:#fdecec;border-color:#c66"><b>ఎందుకు గ్రామాల సర్దుబాటు:</b> కింది సీటు (తానూర్, ముధోల్, బాసర, లోకేశ్వరం, భైంసా మొత్తం) 2,19,345 – పరిధి (1,95,090) దాటుతుంది. భైంసా టౌన్ కింది సీటులో ఉంచి, భైంసా, తానూర్ ఉత్తర గ్రామాలు (SC తక్కువ ఉన్నవి, 26,117) పై సీటుకు ఇస్తే రెండూ పరిధిలోకి వస్తాయి, కింది సీటు SC పెరుగుతుంది, AMR సీటు SC తగ్గుతుంది. తూర్పు రెండు సీట్లు మొత్తం మండలాలే.</div></div>''')
H.append(f'''<div class="pg map"><img src="{img('/tmp/w/n5/map_D33-05.jpg')}"><div class=t style="left:6mm;right:auto;bottom:14mm;max-width:130mm">D33-05<span>పైన AMR సీటు (జనరల్), కింద ముధోల్–భైంసా (SC). గీతలున్న భాగం = AMR సీటుకు ఇచ్చిన భైంసా, తానూర్ ఉత్తర గ్రామాలు.</span></div></div>''')
def vl(V,names):
    rows=''.join(f"<tr><td>{n}</td><td>{inr(V[n][0])}</td><td>{V[n][1]/V[n][0]*100:.1f}</td></tr>" for n in sorted(names))
    p=sum(V[n][0] for n in names); s=sum(V[n][1] for n in names)
    return f'<table class=cmp style="font-size:8.6pt"><tr><th>గ్రామం</th><th>జనాభా</th><th>SC %</th></tr>{rows}<tr><th>మొత్తం</th><th>{inr(p)}</th><th>{s/p*100:.1f}</th></tr></table>'
H.append(P+f'''<h2>AMR సీటుకు ఇచ్చిన గ్రామాలు, జాగ్రత్తలు, పార్లమెంట్</h2><div style="display:flex;gap:5mm"><div style="flex:1"><b>భైంసా ఉత్తర 17 గ్రామాలు</b>{vl(BV,d['BA'])}</div>
<div style="flex:.9"><b>తానూర్ ఉత్తర 6 గ్రామాలు</b>{vl(TV,d['TA'])}<p style="font-size:8.8pt">భైంసా టౌన్ (49,764), మిగతా భైంసా గ్రామాలు, తానూర్ గ్రామం సహా మిగతా తానూర్ కింది సీటులో.</p></div>
<div style="flex:1.6;font-size:9pt;line-height:1.4"><div class=box><b>గమనించాల్సినవి:</b><br>
1. <b>SC తేడా {pc(b,'sc')-16.52:.2f} పాయింట్లు</b> (కింది సీటు {pc(b,'sc'):.2f}% vs ఖానాపూర్ 16.52%). AMR సీటు {pc(a,'sc'):.2f}% – SC నుండి 2.7 పాయింట్లు దూరం, సురక్షితం.<br>
2. <b>భైంసా టౌన్ చుట్టూ కింది సీటు పైకి చొచ్చుకుని ఉంటుంది</b> (టౌన్ కింది సీటులో ఉండాలి కాబట్టి). గ్రామాల గీత సుమారు.<br>
3. <b>నిర్మల్ రూరల్ AMR సీటులో లేదు:</b> పడమర ముక్క టౌన్ సీటులో, తూర్పు ముక్క ఖానాపూర్ సీటులో.<br>
4. AMR సుమారు ఆధిక్యం {a['v'][0]:+.1f} / {a['v'][1]:+.1f} – D33-04 (+24.3 / +30.0) కంటే కొంచెం తక్కువ (భైంసా ఉత్తర గ్రామాలు కలవడం వల్ల).<br>
5. కుబీర్–కుంటాల మధ్య రోడ్డు లేదు, కానీ ఇప్పుడు భైంసా ఉత్తర గ్రామాల ద్వారా (భైంసా–కుంటాల బలమైన రోడ్డు) కలుస్తుంది – D33-04 కంటే మెరుగు.<br>
6. ఖానాపూర్ సీటు −9.9% (పరిధి అంచు). ST 20.5% – నిర్మల్‌కు ST సీటు రాదు (వాటా 0.43), వస్తే ఖానాపూర్ అవుతుంది.<br>
7. ముధోల్–బాసర ఒకే సీటు ✔; లోకేశ్వరం కింది సీటులో (SC 23.1%) – దాని వల్లే కింది సీటు SC.</div>
<div class=box style="margin-top:3mm"><b>పార్లమెంట్:</b> నిర్మల్ 4 సీట్లూ ఒకే పార్లమెంట్‌లో – నిర్మల్ 4 + ఆదిలాబాద్ + బోథ్ (D33-02 కలయిక) SC 14.9%, ST 15.0% → జనరల్. నిర్మల్ + మంచిర్యాల 3 కలిపితే SC 18.82% (6వ స్థానం, 0.2 తేడా – ప్రమాదం).</div></div></div></div>''')
open('/tmp/d5.html','w').write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>'+''.join(H)+'</body></html>')
print('ok')
