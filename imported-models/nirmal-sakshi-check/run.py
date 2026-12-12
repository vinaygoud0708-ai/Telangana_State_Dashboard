import sys,os,base64,json; sys.path.insert(0,'/tmp/w/all'); os.chdir('/tmp/w/all')
from plans import *
import maps
from maps import *
os.chdir('/tmp/w/sk')
maps.HATCH[:]=[]
NR=['Nirmal Rural W','Nirmal Rural E']
SK=[('Narsapur (G)',['Dilawarpur','Sarangapur','Narsapur G','Kuntala','Lokeshwaram']),('Nirmal',NR+['Soan','Nirmal']),('Mudhole',['Kubeer','Bhainsa','Tanoor','Mudhole','Basar']),('Khanapur',['Mamda','Laxmanchanda','Khanapur','Kaddampeddur','Pembi','Dasturabad'])]
COL=['#ffb347','#a8d5ff','#b5e7a0','#e3b5f0']
fig,ax=setup()
allg=unary_union([G[m] for _,ms in SK for m in ms])
for k,(n,ms) in enumerate(SK):
    g=unary_union([G[m] for m in ms]); gpd.GeoSeries([g]).plot(ax=ax,color=COL[k],edgecolor='none')
gpd.GeoSeries([G[m] for _,ms in SK for m in ms]).boundary.plot(ax=ax,color=MB,linewidth=1.1)
for k,(n,ms) in enumerate(SK):
    g=unary_union([G[m] for m in ms]); gpd.GeoSeries([g]).boundary.plot(ax=ax,color=AB,linewidth=3)
pts=[]
for m in [m for _,ms in SK for m in ms]:
    p=G[m].representative_point(); pts.append(p)
    ax.text(p.x,p.y,{'Nirmal Rural W':'NR (W)','Nirmal Rural E':'NR (E)','Nirmal':'NIRMAL TOWN','Kaddampeddur':'Kaddam'}.get(m,m),fontsize=10,ha='center',va='center',color='#0a2a66',path_effects=halo,zorder=8)
LBL={0:(0,9000),1:(0,-9000),2:(0,0),3:(0,0)}
for k,(n,ms) in enumerate(SK):
    g=unary_union([G[m] for m in ms]); p=bestpt(g,pts,step=1200,bw=1.3)
    if k==1: p=Point(G['Soan'].representative_point().x,G['Soan'].representative_point().y-2500)
    ax.text(p.x,p.y,f"{k+1}. {n}",fontsize=14,weight='bold',ha='center',va='center',color='#7a0000',zorder=10,bbox=dict(boxstyle='round,pad=.3',fc='white',ec='#7a0000',lw=1.5))
from matplotlib.lines import Line2D
ax.legend(handles=[Line2D([0],[0],color=AB,lw=3,label='Assembly boundary (Sakshi proposal)'),Line2D([0],[0],color=MB,lw=1.2,label='Mandal boundary')],loc='lower left',fontsize=10,framealpha=.95)
fit(ax,allg.buffer(5000),pad=.01); X0,X1=ax.get_xlim(); Y0,Y1=ax.get_ylim()
ax.text(X0+(X1-X0)*.01,Y1-(Y1-Y0)*.015,'NRL-SK1',fontsize=16,weight='bold',va='top',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=4),zorder=20)
fig.savefig('map.jpg',pil_kwargs={'quality':88}); plt.close()
F=json.load(open('/mnt/project-files/adilabad-computer-maps/f20units.json'))
def fv(m): return F['Nirmal Rural' if m.startswith('Nirmal Rural') else m]
def votes(ms):
    p=sum(POP[m] for m in ms); y23=[sum(fv(m)['y23'][k]*POP[m] for m in ms)/p for k in range(4)]; y24=[sum(fv(m)['y24'][k]*POP[m] for m in ms)/p for k in range(4)]
    return y23[2]-max(y23[0],y23[1]), y24[2]-max(y24[0],y24[1])
A182=35003674/182; tot=sum(POP[m] for _,ms in SK for m in ms); DA=tot/4
f=lambda n:f'{n:,.0f}'
TN=['నర్సాపూర్ (G)','నిర్మల్','ముధోల్','ఖానాపూర్']
MN={'Nirmal Rural W':'Nirmal Rural (పడమటి ముక్క)','Nirmal Rural E':'Nirmal Rural (తూర్పు ముక్క)','Nirmal':'Nirmal Town','Kaddampeddur':'Kaddam'}
rows=''
for k,(n,ms) in enumerate(SK):
    p=sum(POP[m] for m in ms); sc=sum(SC[m] for m in ms); st=sum(ST[m] for m in ms); mu=sum(MUS[m] for m in ms); v=votes(ms)
    dv=(p/DA-1)*100; ok='సరిపోతుంది' if abs(dv)<=10 else '<b style="color:#c00">హద్దు దాటింది</b>'
    res={0:'SC అయ్యే అవకాశం',3:'ST అయ్యే అవకాశం'}.get(k,'జనరల్')
    rows+=f"<tr class={'amr' if k==0 else ''}><td><b>{k+1}. {TN[k]}</b><div class=ms>{', '.join(MN.get(m,m) for m in ms)}</div></td><td class=n>{f(p)}<div class=sm>జిల్లా సగటుతో {dv:+.1f}%<br>రాష్ట్ర సగటుతో {(p/A182-1)*100:+.1f}%</div><div class=sm>{ok}</div></td><td class=n>{f(sc)}<div class=sm>{sc/p*100:.1f}%</div></td><td class=n>{f(st)}<div class=sm>{st/p*100:.1f}%</div></td><td class=n>{f(p-sc-st)}<div class=sm>{(p-sc-st)/p*100:.1f}%</div></td><td class=n>{f(mu)}<div class=sm>{mu/p*100:.1f}%</div></td><td class=n>{v[0]:+.1f}</td><td class=n>{v[1]:+.1f}</td><td class=c>{res}</td></tr>"
CSS=open('/tmp/w/all/build04.py').read().split("CSS='''")[1].split("'''")[0]
img=lambda fn:'data:image/jpeg;base64,'+base64.b64encode(open(fn,'rb').read()).decode()
H=[f'''<div class="pg txt"><h1>NRL-SK1 · సాక్షి (2 డిసెంబర్ 2026) ప్రతిపాదించిన నిర్మల్ జిల్లా 4 సీట్ల కూర్పు – పరిశీలన</h1>
<div class=sub>ప్రాథమిక అధ్యయనం · 7 డిసెంబర్ 2026 · ఆధారం: జనాభా లెక్కలు 2011, ఫారం 20 (2023 అసెంబ్లీ, 2024 లోక్‌సభ, మండలాల వారీ)</div>
<div class=box><b>పత్రిక చెప్పింది:</b> నిర్మల్ జిల్లా జనాభా 7,09,418 (మా లెక్కతోనూ సరిగ్గా సరిపోయింది). 4 సీట్లు అయితే ఒక్కో సీటుకు సగటు 1,77,354.<br>
<b>మా పరిశీలన ఫలితం:</b><br>
1) <b>ఈ కూర్పు జనాభా నియమం పాటించదు.</b> ±10% అంటే ఒక్కో సీటు 1,59,619 – 1,95,090 మధ్య ఉండాలి. ముధోల్ సీటు 2,33,076 (+31.4%). నర్సాపూర్ (G) 1,51,158 (−14.8%). నిర్మల్ 1,46,368 (−17.5%). ఖానాపూర్ ఒక్కటే సరిపోతుంది (1,78,816). కమిషన్ దీన్ని ఇలాగే ఆమోదించే అవకాశం తక్కువ.<br>
2) <b>AMR గారికి ప్రమాదం:</b> ఆయన బలమైన ప్రాంతం (సారంగాపూర్, దిలావర్‌పూర్, లోకేశ్వరం) అంతా నర్సాపూర్ (G) సీటులో ఉంది. BJP ఆధిక్యం బాగుంది (2023: +27.8, 2024: +30.6). కానీ 4 సీట్లలో SC శాతం ఎక్కువ (17.2%) ఉన్నది ఈ సీటే. 182 సీట్ల లెక్కలో నిర్మల్ జిల్లాకు ఒక SC సీటు వస్తుంది (మా జిల్లావారీ SC అంచనా). కాబట్టి <b>నర్సాపూర్ (G) SC అయ్యే అవకాశం ఎక్కువ.</b> రెండో స్థానంలో ఉన్న ఖానాపూర్‌తో (16.6%) తేడా 0.6 పాయింట్ మాత్రమే. ఖానాపూర్ ST అయితే SC నేరుగా నర్సాపూర్‌కే వెళ్తుంది.<br>
3) <b>నిర్మల్ (టౌన్ + రూరల్ + సోన్):</b> ముస్లిం 23.8%. BJP ఆధిక్యం 2023లో +19.0, 2024లో +16.2. AMR కి ఇది రెండో ఎంపిక. జనాభా తక్కువ కాబట్టి ఇతర మండలాలు కలపాల్సి వస్తుంది.<br>
4) <b>మా ADBN-03 తో పోలిక</b> (ఉమ్మడి జిల్లా, 179 సీట్లు): అక్కడ AMR సీటు (నిర్మల్ రూరల్, సారంగాపూర్, దిలావర్‌పూర్, నర్సాపూర్, కుంటాల, లోకేశ్వరం, బాసర + అష్ట) జనాభా 2,05,038. SC 17.5% అయినా SC కాదు, ఎందుకంటే SC సీట్లు మంచిర్యాల వైపు వెళ్తాయి. BJP ఆధిక్యం +26.9 / +31.8. <b>తేడా:</b> నిర్మల్ జిల్లా వేరుగా లెక్కిస్తే జిల్లా SC సీటు AMR ప్రాంతానికే రావచ్చు. ఉమ్మడి జిల్లాగా లెక్కిస్తే ఆ ప్రమాదం ఉండదు.</div>
<div class=sub>జిల్లా సగటు = 7,09,418 ÷ 4 = 1,77,354. రాష్ట్ర సగటు (182 సీట్లు) = 3,50,03,674 ÷ 182 = 1,92,328. ఆధిక్యం = BJP % − ముందున్న ఇతర పార్టీ % (2023 BRS/INC లో ఎక్కువ, 2024 INC/BRS లో ఎక్కువ). మండలాల ఓట్ల శాతాన్ని జనాభా బరువుతో సగటు చేశాం.</div></div>''',
f'''<div class="pg map"><img src="{img('map.jpg')}"><div class=t>NRL-SK1 · సాక్షి కూర్పు మ్యాప్<span>నారింజ = నర్సాపూర్ (G) · నీలం = నిర్మల్ · ఆకుపచ్చ = ముధోల్ · ఊదా = ఖానాపూర్</span></div></div>''',
f'''<div class="pg txt" style="padding:8mm 10mm"><h2>NRL-SK1: 4 సీట్ల లెక్కలు</h2>
<table><tr><th style="width:30%">సీటు / మండలాలు</th><th>జనాభా</th><th>SC</th><th>ST</th><th>OBC + OC</th><th>ముస్లిం</th><th>BJP ఆధిక్యం 2023</th><th>BJP ఆధిక్యం 2024</th><th>రిజర్వేషన్</th></tr>{rows}</table>
<div class=box style="font-size:10pt"><b>రిజర్వేషన్ ఎలా:</b> SC: రాష్ట్రంలో 28 SC సీట్లు (15.45%), ఒక్కో SC సీటుకు 1,93,171 SC జనాభా. నిర్మల్ SC 1,08,085 ÷ 1,93,171 = 0.56 → పెద్ద మిగులు పద్ధతిలో 1 SC సీటు (చాలా స్వల్ప తేడాతో). జిల్లాలో SC శాతం ఎక్కువ ఉన్న సీటు SC అవుతుంది: నర్సాపూర్ (G) 17.2% > ఖానాపూర్ 16.6% > ముధోల్ 15.8% > నిర్మల్ 10.7%.<br>
ST: నిర్మల్ ST 80,576. జిల్లాకు ST సీటు వస్తే ST శాతం ఎక్కువ ఉన్న ఖానాపూర్ (18.4%) ST అవుతుంది (ఇప్పుడూ ST). రాకపోతే ఖానాపూర్ జనరల్ అయి, SC పోటీలో నర్సాపూర్‌కి దగ్గరగా ఉంటుంది.<br>
OBC + OC = జనాభా − SC − ST (ముస్లింలు ఇందులోనే). ముస్లిం = 2011 పాత మండలం శాతం × గ్రామాల జనాభా.</div></div>''']
open('/tmp/sk.html','w').write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>'+''.join(H)+'</body></html>')
