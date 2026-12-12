import sys,base64; sys.path.insert(0,'/mnt/project-files/nirmal-six-plans')
import top15 as T
import geopandas as gpd, matplotlib.pyplot as plt
from matplotlib.patches import Patch
from shapely.ops import unary_union
from data6 import POP,F
from score90 import prob23
from data6 import parts,shares
PR21=parts(21)
D='/tmp/w/ext/'
THEIR={'Kaddampeddur':36033,'Khanapur':48937,'Narsapur G':23571,'Dilawarpur':21953,'Soan':27338,'Laxmanchanda':30389}
C2={'Nirmal':['Nirmal','Nirmal Rural','Soan','Sarangapur'],'Bhainsa':['Bhainsa','Kubeer','Kuntala','Narsapur G'],
    'Mudhole':['Mudhole','Tanoor','Basar','Lokeshwaram','Dilawarpur'],'Khanapur':['Kaddampeddur','Khanapur','Dasturabad','Laxmanchanda','Mamda','Pembi']}
C1={'Nirmal':['Nirmal','Sarangapur','Narsapur G','Dilawarpur','Lokeshwaram','Kuntala'],'Mudhole':['Kubeer','Bhainsa','Mudhole','Basar','Tanoor'],
    'Khanapur':['Kaddampeddur','Khanapur','Dasturabad','Laxmanchanda','Mamda','Pembi','Soan','Nirmal Rural']}
P21={'Nirmal':['Nirmal','Nirmal Rural','Sarangapur'],'Bhainsa':['Bhainsa','Kuntala','Narsapur G','Dilawarpur','Soan'],'Mudhole':['Mudhole','Basar','Kubeer','Lokeshwaram','Tanoor'],'Khanapur':['Khanapur','Kaddampeddur','Dasturabad','Pembi','Mamda','Laxmanchanda']}
def draw(plan,fn):
    fig,ax=plt.subplots(figsize=(11,5.4),dpi=150); ax.set_axis_off()
    SG={n:unary_union([T.G[m] for m in ms]) for n,ms in plan.items()}
    for n,g in SG.items(): gpd.GeoSeries([g]).plot(ax=ax,color=T.col(n),edgecolor='none')
    T.A.boundary.plot(ax=ax,color='white',linewidth=1)
    for n,g in SG.items(): gpd.GeoSeries([g]).boundary.plot(ax=ax,color='#111',linewidth=2.4)
    for m,g in T.G.items():
        p=g.representative_point(); t=T.NAME(m)
        if m in T.OFF:
            dx,dy=T.OFF[m]; ax.annotate(t,(p.x,p.y),xytext=(p.x+dx,p.y+dy),fontsize=11,ha='center',weight='bold',arrowprops=dict(arrowstyle='-',color='#222'),path_effects=T.halo)
        else:
            dx,dy=T.NUDGE.get(m,(0,0)); ax.text(p.x+dx,p.y+dy,t,fontsize=11,ha='center',va='center',weight='bold',path_effects=T.halo)
    order=[n for n in ('Nirmal','Bhainsa','Mudhole','Khanapur') if n in plan]
    ax.legend(handles=[Patch(color=T.col(n),label=f'{n} seat') for n in order],loc='upper center',bbox_to_anchor=(.5,0),ncol=4,fontsize=11,frameon=False)
    x0,y0,x1,y1=T.A.total_bounds; px=(x1-x0)*.02; ax.set_xlim(x0-px,x1+px); ax.set_ylim(y0-px,y1+px)
    plt.tight_layout(); fig.savefig(D+fn,bbox_inches='tight',pil_kwargs={'quality':85}); plt.close()
def calc(ms):
    t=sum(POP[m] for m in ms); th=sum(THEIR.get(m,POP[m]) for m in ms)
    a=[sum(POP[m]*F[m]['y23'][i] for m in ms)/t for i in range(4)]; b=[sum(POP[m]*F[m]['y24'][i] for m in ms)/t for i in range(4)]
    return t,th,a,b
L=lambda v:v[2]-max(v[0],v[1])
def table(plan,avg_note=True):
    r=''
    for n in [x for x in ('Nirmal','Bhainsa','Mudhole','Khanapur') if x in plan]:
        t,th,a,b=calc(plan[n])
        d=lambda x,S:f"{(x/S-1)*100:+.1f}%"
        bad=lambda x,S:' style="color:#c00000;font-weight:700"' if abs(x/S-1)>0.1 else ''
        r+=f"<tr><td class=b><span class=sw style='background:{T.col(n)}'></span>{T.SN[n]}</td><td class=ml>{', '.join(T.NAME(m) for m in plan[n])}</td><td class=n>{T.fmt(th)}</td><td class=n>{T.fmt(t)}</td><td class=n{bad(t,195551)}>{d(t,195551)}</td><td class=n{bad(t,192328)}>{d(t,192328)}</td></tr>"
    v=''
    for n in [x for x in ('Nirmal','Bhainsa','Mudhole','Khanapur') if x in plan]:
        t,th,a,b=calc(plan[n])
        v+=f"<tr><td class=b>{T.SN[n]}</td><td class='n bjp b'>{a[2]:.1f}</td><td class=n>{a[1]:.1f}</td><td class=n>{a[0]:.1f}</td><td class=n>{a[3]:.1f}</td><td class='n b'>{L(a):+.1f}</td><td class='n bjp b'>{b[2]:.1f}</td><td class=n>{b[1]:.1f}</td><td class=n>{b[0]:.1f}</td><td class=n>{b[3]:.1f}</td><td class='n b'>{L(b):+.1f}</td></tr>"
    pop=f"<table class=t><tr><th>సీటు</th><th>మండలాలు</th><th>జనాభా (రిపోర్ట్)</th><th>జనాభా (మా Census ఫైల్)</th><th>సగటు నుండి తేడా (179 సీట్లు)</th><th>(182 సీట్లు)</th></tr>{r}</table>"
    vt=f"<table class=t><tr><th rowspan=2>సీటు</th><th colspan=5>2023 అసెంబ్లీ (ఓటు %)</th><th colspan=5>2024 లోక్‌సభ (ఓటు %)</th></tr><tr>"+"<th>BJP</th><th>కాం</th><th>BRS</th><th>ఇతరులు</th><th>BJP ఆధిక్యం</th>"*2+f"</tr>{v}</table>"
    return pop,vt
if __name__=='__main__':
    draw(C2,'c2.jpg'); draw(C1,'c1.jpg')
    img=lambda f:'data:image/jpeg;base64,'+base64.b64encode(open(D+f,'rb').read()).decode()
    CSS=open('/mnt/project-files/nirmal-six-plans/t15.css').read()+'.page img{width:84%;display:block;margin:1mm auto} ol.fl{font-size:9.3pt;margin:1mm 0;padding-left:5mm} ol.fl li{margin-bottom:1mm}'
    p2,v2=table(C2); p1,v1=table(C1)
    mm=''.join(f"<tr><td>{T.NAME(m)}</td><td class=n>{T.fmt(THEIR[m])}</td><td class=n>{T.fmt(POP[m])}</td><td class=n>{THEIR[m]-POP[m]:+,}</td></tr>" for m in THEIR)
    # comparison
    cmp=''
    for n in ('Nirmal','Bhainsa','Mudhole','Khanapur'):
        t,_,a,b=calc(C2[n]); a2,t2=shares(PR21[n],'y23'); b2,_=shares(PR21[n],'y24')
        p_=lambda y,k:round(prob23(y,khan=k)*100)
        cmp+=f"<tr><td class=b>{T.SN[n]}</td><td class=n>{T.fmt(t)}</td><td class=n>{L(a):+.1f}</td><td class=n>{L(b):+.1f}</td><td class=n>{T.fmt(t2)}</td><td class=n>{L(a2):+.1f}</td><td class=n>{L(b2):+.1f}</td></tr>"
    html=f'''<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<div class=page><h1>బయటి రిపోర్ట్ కూర్పులపై Form 20 విశ్లేషణ</h1>
<div class=small>"Nirmal District Delimitation Analysis Report" లోని కూర్పులు · ప్రాథమిక అధ్యయనం · డిసెంబర్ 2026</div>
<div class=box>ఆ రిపోర్ట్ 179 సీట్లు అనుకుంది: ఒక్కో సీటుకు సగటు 1,95,551, ±10% పరిధి 1,75,996 – 2,15,106. మనం 182 సీట్లు అనుకున్నాం: సగటు 1,92,328, పరిధి 1,73,095 – 2,11,561. ఎరుపు అంకె = ±10% బయట.<br><b>ఓటు శాతం:</b> ప్రతి మండల Form 20 (2023, 2024) శాతాన్ని ఆ మండల జనాభాతో గుణించి, కూడి, సీటు జనాభాతో భాగించాం (population-weighted). <b>BJP ఆధిక్యం</b> = BJP % − బలమైన ప్రత్యర్థి %.</div>
<h2>1. 4 సీట్ల కూర్పు (రిపోర్ట్‌లో Condition 2)</h2><img src="{img('c2.jpg')}">
<h3>జనాభా</h3>{p2}
<h3>Form 20 విశ్లేషణ</h3>{v2}
<div class=small><b>గమనిక:</b> ముధోల్ సీటు ±10% కంటే చాలా తక్కువ (−20% నుండి −22%). ±10% లోకి తేవాలంటే పక్క సీట్ల నుండి సుమారు 19,000–22,000 మందిని (చాలా గ్రామాలు) చేర్చాలి. అప్పుడు పై ఓట్ల శాతాలు కూడా మారుతాయి.</div></div>
<div class=page><h2>2. 3 సీట్ల కూర్పు (రిపోర్ట్‌లో Condition 1)</h2><img src="{img('c1.jpg')}">
<h3>జనాభా</h3>{p1}
<h3>Form 20 విశ్లేషణ</h3>{v1}
<div class=small><b>గమనిక:</b> 179 లేదా 182 ఏ లెక్కైనా నిర్మల్ జిల్లాకు 4 సీట్లు వస్తాయి (7,09,418 ÷ 1,95,551 = 3.63). 3 సీట్లు అయితే ప్రతి సీటు సుమారు +20% ఎక్కువ, ±10% దాటుతుంది.</div>
<h2>3. #21 తో పోలిక (BJP ఆధిక్యం)</h2>
<table class=t><tr><th rowspan=2>సీటు</th><th colspan=3>రిపోర్ట్ 4 సీట్ల కూర్పు</th><th colspan=3>మన #21</th></tr><tr><th>జనాభా</th><th>2023</th><th>2024</th><th>జనాభా</th><th>2023</th><th>2024</th></tr>{cmp}</table>
<h3>మండలాల జనాభాలో తేడాలు (రిపోర్ట్ vs మా Census గ్రామాల ఫైల్)</h3>
<table class=t style="width:70%"><tr><th>మండలం</th><th>రిపోర్ట్</th><th>మా ఫైల్</th><th>తేడా</th></tr>{mm}</table>
<div class=small>మిగతా 13 మండలాలు, జిల్లా మొత్తం (7,09,418) సరిపోలాయి. కొన్ని గ్రామాలను పక్క మండలాల్లో లెక్కించడం వల్ల ఈ తేడా వచ్చింది (పాత మండల సరిహద్దులు వాడి ఉండవచ్చు). ఓట్ల లెక్కకు మా ఫైల్ జనాభా వాడాం.</div><h2>4. ఈ రిపోర్ట్‌లోని లోపాలు</h2>
<ol class=fl>
<li><b>179 సీట్ల అంచనా చట్టానికి సరిపోదు:</b> Delimitation Act 2002, సెక్షన్ 8 ప్రకారం అసెంబ్లీ సీట్లు లోక్‌సభ సీట్ల పూర్తి గుణకం కావాలి. 26 లోక్‌సభ × 7 = 182. 179 ఈ నియమానికి సరిపోదు. జిల్లాకు 4 సీట్లు అనే ఫలితం మాత్రం రెండు లెక్కల్లోనూ ఒకటే.</li>
<li><b>4 సీట్ల కూర్పులో ముధోల్ సీటు ±10% దాటుతుంది:</b> 1,51,881 మంది, అంటే రాష్ట్ర సగటు కంటే −22%. అయినా రిపోర్ట్ ఈ కూర్పును "statistically aligned" అంటోంది. కమిషన్ ఈ కూర్పును ఇలానే ఒప్పుకోదు.</li>
<li><b>3 సీట్ల కూర్పు అసాధ్యం:</b> ప్రతి సీటు +19% నుండి +23%. జిల్లా జనాభా ప్రకారం 4 సీట్లు వస్తాయి, అందుకే 3 సీట్ల కూర్పుకు అవకాశమే లేదు. దాన్ని "full detail" లో విశ్లేషించడం వృథా.</li>
<li><b>తేడాను రెండు రకాలుగా కొలిచింది:</b> జిల్లా సగటుతో (ఉదా: నిర్మల్ +10.40%) ఒకసారి, రాష్ట్ర సగటుతో ఇంకోసారి పోల్చింది. ±10% నియమం రాష్ట్ర సగటుకే (2007-08 పత్రాల్లో జిల్లా సగటుకు). ఏ కొలత ఆధారంగా తీర్మానం చేసిందో స్పష్టంగా లేదు.</li>
<li><b>6 మండలాల జనాభా తప్పు:</b> కడెం, ఖానాపూర్, నర్సాపూర్ (G), దిలావర్‌పూర్, సోన్, లక్ష్మణచాంద జనాభాల్లో 856 నుండి 1,955 వరకు తేడా ఉంది (పై పట్టిక చూడండి). ప్రస్తుత మండలాల గ్రామాల జాబితాతో ఇవి సరిపోవు.</li>
<li><b>గ్రామాల సర్దుబాటు లేదు:</b> ±10% లోకి తేవడానికి ఏ గ్రామాలు మార్చాలో చెప్పలేదు. కమిషన్ చేసేది సరిగ్గా అదే.</li>
<li><b>3 సీట్ల కూర్పులో నిర్మల్ రూరల్‌ను పట్టణం నుండి విడదీసింది:</b> పట్టణాన్ని చుట్టి ఉన్న నిర్మల్ రూరల్ మండలాన్ని ఖానాపూర్ సీటులో పెట్టింది. ఇది సహజమైన కూర్పు కాదు.</li>
<li><b>రాజకీయ విశ్లేషణ లేదు:</b> Form 20 ఓట్లు, ఏ సీటు ఏ పార్టీకి అనుకూలం అనేది ఏమీ లేదు. ఆ లెక్కలు ఈ డాక్యుమెంట్‌లో (విభాగాలు 1–3) ఇచ్చాం.</li>
</ol></div>
</body></html>'''
    open(D+'ext.html','w').write(html); print('ok')
