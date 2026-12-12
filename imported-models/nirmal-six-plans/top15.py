import sys,json,base64; sys.path.insert(0,'/mnt/project-files/nirmal-six-plans')
import geopandas as gpd, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, matplotlib.patheffects as pe
from matplotlib.patches import Patch
from shapely.ops import unary_union
from data6 import F,POP
from parse90 import TE
D='/tmp/w/t15/'
R={o['rank']:o for o in json.load(open(D+'scored.json'))}
TIER=[[8,11,27,13,6,2,15,3],[19,7,30,12],[31,62,32]]
SEL=[r for t in TIER for r in sorted(t,key=lambda r:-R[r]['exp'])]
M=gpd.read_file('/tmp/w/shp/M.shp'); M['geometry']=M.geometry.buffer(0)
A=M[M.District=='Nirmal'].copy(); A['label']=A.Mandal.str.replace('_',' ')
A=A.dissolve(by='label').reset_index(); G={r.label:r.geometry for r in A.itertuples()}
NAME=lambda m:{'Kaddampeddur':'Kaddam','Nirmal':'Nirmal Town','Narsapur G':'Narsapur (G)'}.get(m,m)
OFF={'Nirmal':(-15000,-20000),'Nirmal Rural':(14000,16000)}; NUDGE={'Mamda':(-3500,0),'Khanapur':(2500,0)}
halo=[pe.withStroke(linewidth=3,foreground='white')]
def col(n): return {'Nirmal':'#e06666','Khanapur':'#93c47d','Mudhole':'#f1c232'}.get(n,'#45a589')
def seatorder(o): 
    ks=list(o['seats']); return sorted(ks,key=lambda n:{'Nirmal':0,'Khanapur':3,'Mudhole':2}.get(n,1))
def draw(rank):
    o=R[rank]; S=o['seats']; fig,ax=plt.subplots(figsize=(11,5.4),dpi=150); ax.set_axis_off()
    SG={n:unary_union([G[m] for m in s['names']]) for n,s in S.items()}
    for n,g in SG.items(): gpd.GeoSeries([g]).plot(ax=ax,color=col(n),edgecolor='none')
    A.boundary.plot(ax=ax,color='white',linewidth=1)
    for n,g in SG.items(): gpd.GeoSeries([g]).boundary.plot(ax=ax,color='#111',linewidth=2.4)
    for m,g in G.items():
        p=g.representative_point(); t=NAME(m)
        if m in OFF:
            dx,dy=OFF[m]; ax.annotate(t,(p.x,p.y),xytext=(p.x+dx,p.y+dy),fontsize=11,ha='center',weight='bold',arrowprops=dict(arrowstyle='-',color='#222',lw=1),path_effects=halo)
        else:
            dx,dy=NUDGE.get(m,(0,0)); ax.text(p.x+dx,p.y+dy,t,fontsize=11,ha='center',va='center',weight='bold',path_effects=halo)
    seen={}
    for k,(v,m,pp,src,tg) in enumerate(o['moves']):
        b=G[m].boundary.intersection(SG[tg].boundary)
        p=b.interpolate(.5,normalized=True) if not b.is_empty and b.length>0 else G[m].centroid
        if p.geom_type!='Point': p=p.centroid
        j=seen.get((m,tg),0); seen[(m,tg)]=j+1; x,y=p.x+j*4500,p.y-j*3000
        ax.plot(x,y,marker='*',ms=19,color='#c00000',mec='white',mew=1.2,zorder=9)
        ax.text(x+2200,y+2200,str(k+1),fontsize=12,weight='bold',color='#c00000',path_effects=halo,zorder=10)
    ax.legend(handles=[Patch(color=col(n),label=f'New {n} seat') for n in seatorder(o)],loc='upper center',bbox_to_anchor=(.5,.0),ncol=4,fontsize=11,frameon=False)
    x0,y0,x1,y1=A.total_bounds; px=(x1-x0)*.02; ax.set_xlim(x0-px,x1+px); ax.set_ylim(y0-px,y1+px)
    plt.tight_layout(); fig.savefig(D+f'p{rank}.jpg',bbox_inches='tight',pil_kwargs={'quality':85}); plt.close()
SN={'Nirmal':'నిర్మల్'}; SN.update({k:v for k,v in TE.items() if k!='Nirmal'})
NMT=lambda m:NAME(m)
def fmt(n):
    s=str(int(round(n)))
    if len(s)<=3: return s
    h,t=s[:-3],s[-3:]; out=''
    while len(h)>2: out=','+h[-2:]+out; h=h[:-2]
    return h+out+','+t
def lead(v): return v[2]-max(v[0],v[1])
def mtext(o,n):
    s=o['seats'][n]; out=[]
    for m in s['names']:
        gone=[v for v,mm,pp,src,tg in o['moves'] if mm==m and src==n]
        out.append(NMT(m)+(f" ({', '.join(gone)} తప్ప)" if gone else ''))
    for v,mm,pp,src,tg in o['moves']:
        if tg==n: out.append(f"{v} గ్రామం ({NMT(mm)} నుండి)")
    return ', '.join(out)
if __name__=='__main__':
    for r in SEL: draw(r)
    img=lambda f:'data:image/jpeg;base64,'+base64.b64encode(open(D+f,'rb').read()).decode()
    CSS=open('/mnt/project-files/nirmal-six-plans/t15.css').read()
    H=[f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>']
    # summary
    srows=''
    for i,r in enumerate(SEL):
        o=R[r]; S=o['seats']; od=seatorder(o)
        b23=sum(lead(S[n]['y23'])>0 for n in S); b24=sum(lead(S[n]['y24'])>0 for n in S)
        srows+=f"<tr><td class=c>{i+1}</td><td class=b>#{r}</td><td>{mtext(o,'Nirmal')}</td><td class=c>{len(o['moves'])}</td><td class=n>{lead(S['Nirmal']['y23']):+.1f}</td><td class=n>{lead(S['Nirmal']['y24']):+.1f}</td><td class=c>{b23}/4</td><td class=c>{b24}/4</td></tr>"
    H.append(f'''<div class="page"><h1>నిర్మల్ జిల్లా: తర్వాతి 15 ఉత్తమ కూర్పులు</h1>
<div class="small">మ్యాప్స్, Form 20 ఓట్ల విశ్లేషణ · ప్రాథమిక అధ్యయనం · డిసెంబర్ 2026 · (ఇంతకుముందు ఇచ్చిన #21, #26, #28, #29, #16, #4 కాకుండా)</div>
<div class="box"><b>ఎలా ఎంచుకున్నాం:</b> జిల్లాలోని 19 మండలాలతో 4 సీట్లు చేసే మొత్తం 90 కూర్పుల్లో, ఈ షరతులు పాటించేవి: (1) ప్రతి సీటు మ్యాప్‌లో ఒకే ముక్క, జనాభా ±10% లోపల (1,73,095 – 2,11,561); (2) సీట్ల ఆకారం కుదురుగా; (3) AMR (నిర్మల్) సీటు 2023 ఆధారంగా సురక్షితం. వరుస: ముందు 3 లేదా తక్కువ గ్రామాలు మారే 9 కూర్పులు, తర్వాత 4 గ్రామాలు మారే 4, చివర 5 గ్రామాలు మారే 2. ప్రతి గుంపులో BJP కి ఎక్కువ సీట్లు వచ్చే అవకాశం ఉన్నది ముందు.<br>
<b>ఓటు శాతం:</b> ప్రతి మండల Form 20 శాతాన్ని ఆ మండల జనాభాతో గుణించి, కూడి, సీటు జనాభాతో భాగించాం (population-weighted). మారే గ్రామానికి దాని మండల శాతమే. <b>BJP ఆధిక్యం</b> = BJP % − బలమైన ప్రత్యర్థి %. జనాభా: Census 2011.</div>
<h3>15 కూర్పులు ఒక్క చూపులో</h3>
<table><tr><th>వరుస</th><th>కూర్పు</th><th>AMR (నిర్మల్) సీటు</th><th>మారే గ్రామాలు</th><th>AMR సీటు BJP ఆధిక్యం 2023</th><th>2024</th><th>BJP ముందున్న సీట్లు 2023</th><th>2024</th></tr>{srows}</table>
<div class="small">మారే గ్రామాలు: ఒక సీటు జనాభా ±10% కంటే తక్కువైతే పక్క సీటు నుండి గ్రామాలు చేర్చాలి. గ్రామాల పేర్లు Census 2011 జాబితా నుండి; మ్యాప్‌లో నక్షత్రం సుమారు స్థానం మాత్రమే.</div></div>''')
    blocks=[]
    for i,r in enumerate(SEL):
        o=R[r]; S=o['seats']
        mv=''
        if o['moves']:
            mv='<div class="mvl"><b>మారే గ్రామాలు:</b> '+' · '.join(f"<span class=mv>★{k+1}</span> {v} ({fmt(pp)}) – {NMT(m)} నుండి {SN[tg]} సీటుకు" for k,(v,m,pp,src,tg) in enumerate(o['moves']))+'</div>'
        rows=''
        for n in seatorder(o):
            s=S[n]; a,b=s['y23'],s['y24']
            rows+=f"<tr><td class=b><span class=sw style='background:{col(n)}'></span>{SN[n]}</td><td class=ml>{mtext(o,n)}</td><td class=n>{fmt(s['pop'])}</td><td class='n bjp b'>{a[2]:.1f}</td><td class=n>{a[1]:.1f}</td><td class=n>{a[0]:.1f}</td><td class='n b'>{lead(a):+.1f}</td><td class='n bjp b'>{b[2]:.1f}</td><td class=n>{b[1]:.1f}</td><td class=n>{b[0]:.1f}</td><td class='n b'>{lead(b):+.1f}</td></tr>"
        blocks.append(f'''<div class="plan"><h2>{i+1}. కూర్పు #{r}</h2><img src="{img(f'p{r}.jpg')}">{mv}
<table class=t><tr><th rowspan=2>సీటు</th><th rowspan=2>మండలాలు</th><th rowspan=2>జనాభా</th><th colspan=4>2023 అసెంబ్లీ (%)</th><th colspan=4>2024 లోక్‌సభ (%)</th></tr>
<tr><th>BJP</th><th>కాం</th><th>BRS</th><th>ఆధిక్యం</th><th>BJP</th><th>కాం</th><th>BRS</th><th>ఆధిక్యం</th></tr>{rows}</table></div>''')
    for k in range(0,len(blocks),2):
        H.append('<div class="page">'+''.join(blocks[k:k+2])+'</div>')
    H.append('</body></html>')
    open(D+'report.html','w').write(''.join(H)); print('ok',SEL)
