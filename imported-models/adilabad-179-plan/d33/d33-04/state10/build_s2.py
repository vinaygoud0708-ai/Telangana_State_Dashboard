import sys, pickle, json, collections, openpyxl, matplotlib; matplotlib.use('Agg')
sys.path.insert(0,'/mnt/project-files/adilabad-179-plan/d33/d33-04/state10'); from beam import N,g,ST,LO,tot
import matplotlib.pyplot as plt, matplotlib.patheffects as pe, geopandas as gpd
from matplotlib.lines import Line2D; from matplotlib.patches import Patch
from shapely.ops import unary_union
VAR=pickle.load(open(sys.argv[1],'rb')); OUT=sys.argv[2]; HTML=sys.argv[3]
D=pickle.load(open('/tmp/rc/cells.pkl','rb')); V=D['V']; G=D['G']
mw=openpyxl.load_workbook('/tmp/rc/mus.xlsx',read_only=True)['State Muslim Data']; MT={r[1]:(r[2],r[3]) for r in mw.iter_rows(values_only=True) if r[0]=='Nirmal'}
NS=collections.Counter()
for k,r in V.items(): NS[r['old_mandal']]+=(r['TOT_P'] or 0)-(r['P_SC'] or 0)-(r['P_ST'] or 0)
mrate={t:MT[t][1]/NS[t] for t in MT}; nr_rate=(MT['Nirmal'][1]-31624)/(NS['Nirmal']-(88433-6282-1315))
def mus_row(r):
    if r['new_mandal']=='Nirmal U': return 31624*(r['TOT_P'] or 0)/88433
    ns=(r['TOT_P'] or 0)-(r['P_SC'] or 0)-(r['P_ST'] or 0); return ns*(nr_rate if r['old_mandal']=='Nirmal' else mrate[r['old_mandal']])
for n,d in N.items():
    d['mus']=sum(mus_row(V[(d['mandal'],v.rstrip(' *'))]) for v in d['vills'])
S=['AMR','BHA','TWN','KHN']; NAME={'AMR':'AMR సీటు','BHA':'భైంసా–ముధోల్','TWN':'నిర్మల్ టౌన్','KHN':'ఖానాపూర్'}
EN={'AMR':'1 AMR seat','BHA':'2 Bhainsa–Mudhole','TWN':'3 Nirmal Town','KHN':'4 Khanapur'}
TE={'Basar':'బాసర','Bhainsa':'భైంసా','Mudhole':'ముధోల్','Tanoor':'తానూర్','Kubeer':'కుభీర్','Dasturabad':'దస్తురాబాద్','Kaddam Peddur':'కడెం','Khanapur':'ఖానాపూర్','Laxmanchanda':'లక్ష్మణచాంద','Mamada':'మామడ','Pembi':'పెంబి','Dilawarpur':'దిలావర్‌పూర్','Kuntala':'కుంటాల','Lokeswaram':'లోకేశ్వరం','Narsapur G':'నర్సాపూర్ (జి)','Sarangapur':'సారంగాపూర్','Nirmal Rural':'నిర్మల్ రూరల్','Nirmal U':'నిర్మల్ పట్టణం','Soan':'సోన్'}
ENM={'Kaddam Peddur':'Kaddam','Lokeswaram':'Lokeshwaram','Mamada':'Mamda','Nirmal U':'Nirmal Town'}
GM={'Kaddam Peddur':'Kaddampeddur','Lokeswaram':'Lokeshwaram','Mamada':'Mamda','Nirmal U':'Nirmal'}
COL={'AMR':'#ffc56b','BHA':'#9fd0ff','TWN':'#b9e6a3','KHN':'#e5b8f2'}
def inr(n):
    n=int(round(n)); s=str(abs(n))
    if len(s)>3:
        a,b=s[:-3],s[-3:]; p=[]
        while len(a)>2: p.insert(0,a[-2:]); a=a[:-2]
        if a: p.insert(0,a)
        s=','.join(p)+','+b
    return ('-' if n<0 else '')+s
H=[pe.withStroke(linewidth=3,foreground='white')]
riv=gpd.read_file('/mnt/project-files/adilabad-geography/data/rivers.gpkg'); rd=gpd.read_file('/mnt/project-files/adilabad-geography/data/mainroads.gpkg'); rd=rd[rd['class'].isin(['trunk','primary'])]; pa=gpd.read_file('/mnt/project-files/adilabad-geography/data/pa.gpkg')
DIST=unary_union([x.buffer(30) for x in G.values()]).buffer(-30)
LEG=[Line2D([0],[0],color='#7a0000',lw=3,label='Assembly boundary'),Line2D([0],[0],color='#e600e6',lw=3,label='Nirmal district boundary'),Line2D([0],[0],color='#333',lw=.9,label='Mandal boundary'),
Patch(fc='white',ec='#555',hatch='///',label='Villages in a different seat from their mandal'),Line2D([0],[0],color='#3a7bd5',lw=1.4,label='River'),Line2D([0],[0],color='#c0392b',lw=.9,label='NH / State highway')]
def base(ax,clip):
    pa.clip(clip.buffer(20000)).plot(ax=ax,color='#2e8b57',alpha=.10,zorder=1)
    riv.clip(clip.buffer(20000)).plot(ax=ax,color='#3a7bd5',linewidth=1.4,alpha=.7,zorder=3)
    rd.clip(clip.buffer(20000)).plot(ax=ax,color='#c0392b',linewidth=.9,alpha=.55,zorder=3)
def stats(A):
    o={}
    for s in S:
        ns=[n for n in N if A[n]==s]; p=sum(N[n]['pop'] for n in ns)
        o[s]=dict(p=p,sc=sum(N[n]['sc'] for n in ns),st=sum(N[n]['st'] for n in ns),mu=sum(N[n]['mus'] for n in ns))
    return o
def mandal_major(A):
    c=collections.defaultdict(collections.Counter)
    for n in N: c[N[n]['mandal']][A[n]]+=N[n]['pop']
    return {m:x.most_common(1)[0][0] for m,x in c.items()},c
def maps(A,code,title):
    SG={s:unary_union([N[n]['geom'].buffer(30) for n in N if A[n]==s]).buffer(-30) for s in S}
    maj,c=mandal_major(A)
    minority=[n for n in N if A[n]!=maj[N[n]['mandal']]]
    st=stats(A)
    # district
    x0,y0,x1,y1=DIST.bounds; W=x1-x0; Hh=y1-y0
    fig,ax=plt.subplots(figsize=(16,16*(Hh*1.92)/(W*1.04)),dpi=130); fig.subplots_adjust(0,0,1,1)
    for s in S: gpd.GeoSeries([SG[s]]).plot(ax=ax,color=COL[s],zorder=2)
    if minority: gpd.GeoSeries([unary_union([N[n]['geom'] for n in minority])]).plot(ax=ax,facecolor='none',edgecolor='#555',hatch='///',linewidth=0,zorder=2.5)
    base(ax,DIST)
    gpd.GeoSeries(list(G.values())).boundary.plot(ax=ax,color='#333',linewidth=.9,zorder=4)
    for s in S: gpd.GeoSeries([SG[s]]).boundary.plot(ax=ax,color='#7a0000',linewidth=3,zorder=5)
    gpd.GeoSeries([DIST.buffer(-250)]).boundary.plot(ax=ax,color='#e600e6',linewidth=3,zorder=6)
    for m,gg in G.items():
        q=gg.representative_point(); nm={v:k for k,v in GM.items()}.get(m,m); ax.text(q.x,q.y,ENM.get(nm,nm),fontsize=10,ha='center',va='center',color='#0a2a66',path_effects=H,zorder=8)
    POS={'AMR':(x0+W*.30,y1+Hh*.24),'TWN':(x0+W*.62,y1+Hh*.24),'BHA':(x0+W*.12,y0-Hh*.22),'KHN':(x0+W*.80,y0-Hh*.22)}
    for s in S:
        d=st[s]; p=d['p']; q=SG[s].representative_point()
        ax.annotate(f"{EN[s]}  ({'SC' if s=='KHN' else 'General'})\nPop {p:,} ({(p/ST-1)*100:+.1f}% vs state avg)\nSC {d['sc']/p*100:.2f}% · ST {d['st']/p*100:.2f}% · Muslim {d['mu']/p*100:.1f}%",xy=(q.x,q.y),xytext=POS[s],fontsize=11,weight='bold',ha='center',va='center',color='#7a0000',zorder=10,bbox=dict(boxstyle='round,pad=.4',fc=COL[s],ec='#7a0000',lw=1.8),arrowprops=dict(arrowstyle='-|>',color='#7a0000',lw=1.8))
    ax.legend(handles=LEG,loc='lower center',bbox_to_anchor=(.48,0.0),ncol=3,fontsize=10,framealpha=.95)
    ax.set_xlim(x0-W*.02,x1+W*.02); ax.set_ylim(y0-Hh*.50,y1+Hh*.42); ax.set_aspect('equal'); ax.axis('off'); X0,X1=ax.get_xlim(); Y0,Y1=ax.get_ylim()
    ax.text(X0+(X1-X0)*.005,Y1-(Y1-Y0)*.01,f'{code}  Nirmal district – 4 seats ({title})',fontsize=16,weight='bold',va='top',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=5),zorder=20)
    ax.text(X0+(X1-X0)*.005,Y0+(Y1-Y0)*.075,f'Census 2011 · state average (179 seats) 1,95,551 · ±10% = 1,75,996–2,15,106 · village lines approximate',fontsize=9.5,color='#333',path_effects=H,zorder=20)
    fig.savefig(f'{OUT}/{code}_district.jpg',pil_kwargs={'quality':86}); plt.close()
    # per seat
    for s in S:
        gS=SG[s]; bx=gS.bounds; asp=(bx[3]-bx[1])/(bx[2]-bx[0])
        fig,ax=plt.subplots(figsize=(13,max(7.5,min(14,13*asp+1.6))),dpi=120); fig.subplots_adjust(0,0,1,1)
        for s2 in S: gpd.GeoSeries([SG[s2]]).plot(ax=ax,color=COL[s] if s2==s else '#eeeeee',zorder=2)
        base(ax,gS)
        gpd.GeoSeries(list(G.values())).boundary.plot(ax=ax,color='#333',linewidth=1,zorder=4)
        mins=[n for n in minority if A[n]==s]; oth=[n for n in minority if A[n]!=s and maj[N[n]['mandal']]==s]
        if mins+oth: gpd.GeoSeries([unary_union([N[n]['geom'] for n in mins+oth])]).plot(ax=ax,facecolor='none',edgecolor='#555',hatch='///',linewidth=0,zorder=2.5)
        # village names for split mandals in this seat
        ms=[m for m in c if s in c[m]]; split=[m for m in ms if len(c[m])>1]
        placed=[]
        for n in sorted([n for n in N if N[n]['mandal'] in split],key=lambda n:D['P'][n].y if n in D['P'] else 0):
            if n not in D['P']: continue
            x,y=D['P'][n].x,D['P'][n].y
            if not gS.buffer(3000).contains(D['P'][n]): continue
            dy=700
            if any(abs(x-a)<3200 and abs(y+dy-b)<900 for a,b in placed): dy=-1100
            placed.append((x,y+dy)); ax.plot(x,y,'o',ms=3.2,color='#222' if A[n]==s else '#999',zorder=7)
            ax.text(x,y+dy,n[1].replace(' (R.C)',''),fontsize=7.6,ha='center',color='#222' if A[n]==s else '#888',path_effects=H,zorder=8)
        gpd.GeoSeries([DIST.buffer(-250)]).boundary.plot(ax=ax,color='#e600e6',linewidth=3,zorder=6)
        gpd.GeoSeries([gS]).boundary.plot(ax=ax,color='#7a0000',linewidth=3.4,zorder=6)
        for m in ms:
            if len(c[m])>1 and maj[m]!=s: continue
            q=G[GM.get(m,m)].intersection(gS).representative_point(); ax.text(q.x,q.y-1500,ENM.get(m,m)+(' (part)' if len(c[m])>1 else ''),fontsize=12.5,weight='bold',ha='center',color='#0a2a66',path_effects=H,zorder=9)
        d=st[s]; p=d['p']
        whole=[ENM.get(m,m) for m in ms if len(c[m])==1]; part=[f"{ENM.get(m,m)} {sum(1 for n in N if N[n]['mandal']==m and A[n]==s)} vill." for m in split]
        ax.legend(handles=LEG,loc='lower right',fontsize=9,framealpha=.95)
        pad=.10; ax.set_xlim(bx[0]-(bx[2]-bx[0])*pad,bx[2]+(bx[2]-bx[0])*pad); ax.set_ylim(bx[1]-(bx[3]-bx[1])*pad,bx[3]+(bx[3]-bx[1])*.28); ax.set_aspect('equal'); ax.axis('off'); X0,X1=ax.get_xlim(); Y0,Y1=ax.get_ylim()
        ax.text(X0+(X1-X0)*.01,Y1-(Y1-Y0)*.012,f"{code} · {EN[s]} ({'SC' if s=='KHN' else 'General'})",fontsize=16,weight='bold',va='top',color='white',bbox=dict(fc='#7a2e00',ec='none',pad=5),zorder=20)
        ax.text(X0+(X1-X0)*.01,Y1-(Y1-Y0)*.075,f"Population {p:,} ({(p/ST-1)*100:+.1f}% vs state avg)\nSC {d['sc']/p*100:.2f}% · ST {d['st']/p*100:.2f}% · Muslim {d['mu']/p*100:.1f}%\nWhole mandals: {', '.join(whole)}\nPart mandals: {', '.join(part) if part else '-'}",fontsize=11.5,va='top',zorder=20,bbox=dict(fc='white',ec='#7a0000',lw=1.5,pad=5))
        fig.savefig(f'{OUT}/{code}_{s}.jpg',pil_kwargs={'quality':86}); plt.close()
    return st,c,maj
def vrows(A,s):
    # each census village row in seat s
    out=[]
    for n in N:
        if A[n]!=s: continue
        for v in N[n]['vills']:
            r=V[(N[n]['mandal'],v.rstrip(' *'))]; out.append((N[n]['mandal'],r,n))
    return out
CSS=open('/mnt/project-files/adilabad-179-plan/d33/d33-04/recheck/build.py').read().split('CSS="""')[1].split('"""')[0]

A=VAR[2]; code='D33-04S2'
st,c,maj=maps(A,code,'Rakam 2')
MD='file://'+OUT+'/'
rows=''
for s_ in S:
    d=st[s_]; p=d['p']
    rows+=f"<tr><td class=l><b>{NAME[s_]}</b></td><td><b>{inr(p)}</b><br><span class=g>రాష్ట్ర {(p/ST-1)*100:+.1f}% · జిల్లా {(p/177354.5-1)*100:+.1f}%</span></td><td>{inr(d['sc'])}<br><b>{d['sc']/p*100:.2f}%</b></td><td>{inr(d['st'])}<br><b>{d['st']/p*100:.2f}%</b></td><td>{inr(d['mu'])}<br><b>{d['mu']/p*100:.1f}%</b></td><td>{inr(p-d['sc']-d['st']-d['mu'])}<br><b>{100-(d['sc']+d['st']+d['mu'])/p*100:.1f}%</b></td><td><b>{'SC' if s_=='KHN' else 'జనరల్'}</b></td></tr>"
srt=sorted(S,key=lambda x:-st[x]['sc']/st[x]['p']); mg=st['KHN']['sc']/st['KHN']['p']*100-max(st[x]['sc']/st[x]['p']*100 for x in S if x!='KHN')
# mandal tables per seat
seatpages=''
for s_ in S:
    trs=''
    for m in sorted([m for m in c if s_ in c[m]],key=lambda m:-c[m][s_]):
        ns=[n for n in N if N[n]['mandal']==m and A[n]==s_]; p=sum(N[n]['pop'] for n in ns); sc=sum(N[n]['sc'] for n in ns); t=sum(N[n]['st'] for n in ns); mu=sum(N[n]['mus'] for n in ns)
        nv=sum(len(N[n]['vills']) for n in ns); tv=sum(len(N[n]['vills']) for n in N if N[n]['mandal']==m)
        lab=TE[m]+('' if len(c[m])==1 else f' – {nv}/{tv} గ్రామాలు')
        trs+=f"<tr><td class=l{' style=background:#fff3c4' if len(c[m])>1 else ''}>{lab}</td><td>{inr(p)}</td><td>{inr(sc)}</td><td>{sc/p*100:.1f}</td><td>{inr(t)}</td><td>{t/p*100:.1f}</td><td>{inr(mu)}</td><td>{mu/p*100:.1f}</td></tr>"
    d=st[s_]; p=d['p']
    trs+=f"<tr class=tot><td class=l>సీటు మొత్తం</td><td>{inr(p)}</td><td>{inr(d['sc'])}</td><td>{d['sc']/p*100:.2f}</td><td>{inr(d['st'])}</td><td>{d['st']/p*100:.2f}</td><td>{inr(d['mu'])}</td><td>{d['mu']/p*100:.1f}</td></tr>"
    seatpages+=f"<h2>{NAME[s_]} — {'SC' if s_=='KHN' else 'జనరల్'}</h2><table><tr><th class=l>మండలం / భాగం</th><th>జనాభా</th><th>SC</th><th>SC%</th><th>ST</th><th>ST%</th><th>ముస్లిం</th><th>ము%</th></tr>{trs}</table>"
mv=''
grp=collections.defaultdict(list)
for n in N:
    if A[n]!=N[n]['seat0']:
        for v in N[n]['vills']: grp[(N[n]['mandal'],N[n]['seat0'],A[n])].append(V[(N[n]['mandal'],v.rstrip(' *'))])
for (m,a,b),rs in sorted(grp.items(),key=lambda x:(x[0][1],x[0][2])):
    P_=sum(r['TOT_P'] for r in rs); S_=sum(r['P_SC'] for r in rs); T_=sum(r['P_ST'] for r in rs); M_=sum(mus_row(r) for r in rs)
    t=''.join(f"<tr><td class=l>{r['village_name_2011']}</td><td>{inr(r['TOT_P'])}</td><td>{inr(r['P_SC'])}</td><td>{(r['P_SC']/r['TOT_P']*100 if r['TOT_P'] else 0):.1f}</td><td>{inr(r['P_ST'])}</td><td>{(r['P_ST']/r['TOT_P']*100 if r['TOT_P'] else 0):.1f}</td><td>{inr(mus_row(r))}</td><td>{inr(r['TOT_P']-r['P_SC']-r['P_ST']-mus_row(r))}</td></tr>" for r in sorted(rs,key=lambda r:-r['TOT_P']))
    mv+=f"<h3>{TE[m]} మండలం: {NAME[a]} → {NAME[b]} ({len(rs)} గ్రామాలు, {inr(P_)}; SC {S_/P_*100:.1f}%, ST {T_/P_*100:.1f}%)</h3><table><tr><th class=l>గ్రామం</th><th>జనాభా</th><th>SC</th><th>SC%</th><th>ST</th><th>ST%</th><th>ముస్లిం*</th><th>మిగతా OBC+OC</th></tr>{t}<tr class=tot><td class=l>మొత్తం</td><td>{inr(P_)}</td><td>{inr(S_)}</td><td>{S_/P_*100:.1f}</td><td>{inr(T_)}</td><td>{T_/P_*100:.1f}</td><td>{inr(M_)}</td><td>{inr(P_-S_-T_-M_)}</td></tr></table>"
comp=''
for s_ in S:
    ms=sorted([m for m in c if s_ in c[m]],key=lambda m:-c[m][s_])
    whole=[TE[m] for m in ms if len(c[m])==1]; part=[f"{TE[m]} ({sum(len(N[n]['vills']) for n in N if N[n]['mandal']==m and A[n]==s_)} గ్రామాలు, {inr(c[m][s_])})" for m in ms if len(c[m])>1]
    comp+=f"<p><b>{NAME[s_]}:</b> మొత్తం మండలాలు – {', '.join(whole)}{'; భాగం – '+', '.join(part) if part else ''}</p>"
html=f"""<div class=pg><h1>D33-04S2 (రకం 2) — నిర్మల్ 4 సీట్లు, రాష్ట్ర సగటు ±10% లోపల</h1>
<div class=sm>ప్రాథమిక అధ్యయనం · 9 డిసెంబర్ 2026 · 2011 జనగణన · 179 సీట్లు · D33-04 ఆధారంగా · రాష్ట్ర సగటు 1,95,551 (±10% = 1,75,996–2,15,106)</div>
<h2>సారాంశం</h2><table><tr><th class=l>సీటు</th><th>జనాభా<br><span class=g>సగటు కంటే</span></th><th>SC</th><th>ST</th><th>ముస్లిం</th><th>మిగతా OBC+OC</th><th>రిజర్వేషన్</th></tr>{rows}</table>
<p>SC వరుస: {' > '.join(f"{NAME[x]} {st[x]['sc']/st[x]['p']*100:.2f}%" for x in srt)}. ఖానాపూర్ {mg:.2f} పాయింట్లు ముందు → <b>ఖానాపూర్ SC</b>; AMR జనరల్.</p>
<p>AMR సీటు BJP ఆధిక్యం (సుమారు, మండల ఓట్ల శాతాల ఆధారంగా): 2023 <b>+20.9</b>, 2024 <b>+29.1</b> (D33-04 లో +24.3 / +30.0).</p>
<h2>సీట్ల కూర్పు</h2>{comp}
<div class=box><b>D33-04 నుండి తేడా:</b> దిలావర్‌పూర్ 10 గ్రామాలు + సారంగాపూర్ 12 గ్రామాలు AMR → టౌన్ (దిలావర్‌పూర్, సారంగాపూర్ కేంద్ర గ్రామాలు AMR లోనే); సోన్ 6 + నిర్మల్ రూరల్ 5 గ్రామాలు టౌన్ → ఖానాపూర్; కుభీర్ 9 గ్రామాలు వెనక్కి AMR కి (కుభీర్ మొత్తం AMR); తానూర్ 5 + భైంసా 1 గ్రామం భైంసా సీటు → AMR. మామడ 11 గ్రామాలు ఖానాపూర్‌లోనే.</div>
<div class=box><b>జాగ్రత్తలు:</b> 1) నాలుగు సీట్లూ రాష్ట్ర సగటు కంటే −8.9% నుండి −9.7% మధ్య — −10% అంచుకు దగ్గర. 2) ఖానాపూర్ SC తేడా 1.11 పాయింట్లే (AMR 16.48%). 3) 7 మండలాలు విడిపోతాయి (దిలావర్‌పూర్, సారంగాపూర్, సోన్, నిర్మల్ రూరల్, మామడ, తానూర్, భైంసా). 4) గ్రామాల మధ్య గీతలు సుమారు (గ్రామ స్థానాల ఆధారంగా). 5) కమిషన్లు సాధారణంగా జిల్లా సగటుతో చూస్తాయి — ఆ లెక్కలో D33-04 సరిపోతుంది; ఈ రకం 2 "రాష్ట్ర సగటు కఠిన పరీక్ష" కోసం.</div></div>
<div class="pg land"><h1>జిల్లా మ్యాప్ — D33-04S2</h1><img src="{MD}{code}_district.jpg" style="height:170mm;display:block;margin:auto;border:1px solid #ccc"></div>"""
for s_ in S: html+=f'<div class=pg><h1>{NAME[s_]} — {"SC" if s_=="KHN" else "జనరల్"}</h1><img src="{MD}{code}_{s_}.jpg" style="width:100%;max-height:260mm;object-fit:contain;border:1px solid #ccc"></div>'
html+=f'<div class=pg><h1>సీటు వారీగా మండలాల వివరాలు</h1>{seatpages}<p class=sm>పసుపు వరుస = మండలంలో కొంత భాగం మాత్రమే. ముస్లిం = అంచనా (2011 తహసీల్ ముస్లిం సంఖ్యను SC/ST కాని జనాభా ప్రకారం పంచి; నిర్మల్ పట్టణం జనగణన 35.76%).</p></div>'
html+=f'<div class=pg><h1>D33-04 నుండి మారిన గ్రామాలు — పూర్తి లిస్ట్</h1><p class=sm>* ముస్లిం = అంచనా. SC, ST, జనాభా జనగణన అంకెలే.</p>{mv}</div>'
open(HTML,'w').write(f'<!DOCTYPE html><html><head><meta charset=utf-8><style>{CSS} h3{{font-size:10.5pt;margin:8px 0 2px;color:#7a2e00}} @page land{{size:A4 landscape;margin:0}} .land{{page:land;padding:6mm 10mm}}</style></head><body>'+html+'</body></html>')
print('ok')
