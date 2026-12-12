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
pages=''
CODES={1:'D33-04S1',2:'D33-04S2'}
TIT={1:'దిలావర్‌పూర్ మొత్తం టౌన్ సీటుకు',2:'దిలావర్‌పూర్, సారంగాపూర్ కేంద్రాలు AMR లోనే'}
summ={}
for k in (1,2):
    A=VAR[k]; code=CODES[k]; st,c,maj=maps(A,code,'variant '+str(k)); summ[k]=st
    rows=''
    for s in S:
        d=st[s]; p=d['p']
        rows+=f"<tr><td class=l><b>{NAME[s]}</b></td><td><b>{inr(p)}</b><br><span class=g>{(p/ST-1)*100:+.2f}%</span></td><td>{inr(d['sc'])}<br><b>{d['sc']/p*100:.2f}%</b></td><td>{inr(d['st'])}<br><b>{d['st']/p*100:.2f}%</b></td><td>{inr(d['mu'])}<br><b>{d['mu']/p*100:.1f}%</b></td><td>{100-(d['sc']+d['st']+d['mu'])/p*100:.1f}%</td><td><b>{'SC' if s=='KHN' else 'జనరల్'}</b></td></tr>"
    # composition
    comp=''
    for s in S:
        ms=sorted([m for m in c if s in c[m]],key=lambda m:-c[m][s])
        whole=[TE[m] for m in ms if len(c[m])==1]; part=[f"{TE[m]} ({sum(1 for n in N if N[n]['mandal']==m and A[n]==s)} గ్రామాలు, {inr(c[m][s])})" for m in ms if len(c[m])>1]
        comp+=f"<p><b>{NAME[s]}:</b> మొత్తం మండలాలు – {', '.join(whole)}{'; భాగం – '+', '.join(part) if part else ''}</p>"
    # moved villages vs D33-04
    mv=''
    grp=collections.defaultdict(list)
    for n in N:
        if A[n]!=N[n]['seat0']:
            for v in N[n]['vills']: grp[(N[n]['mandal'],N[n]['seat0'],A[n])].append(V[(N[n]['mandal'],v.rstrip(' *'))])
    for (m,a,b),rs in sorted(grp.items(),key=lambda x:(x[0][1],x[0][2])):
        P_=sum(r['TOT_P'] for r in rs); S_=sum(r['P_SC'] for r in rs); T_=sum(r['P_ST'] for r in rs); M_=sum(mus_row(r) for r in rs)
        t=''.join(f"<tr><td class=l>{r['village_name_2011']}</td><td>{inr(r['TOT_P'])}</td><td>{inr(r['P_SC'])}</td><td>{(r['P_SC']/r['TOT_P']*100 if r['TOT_P'] else 0):.1f}</td><td>{inr(r['P_ST'])}</td><td>{(r['P_ST']/r['TOT_P']*100 if r['TOT_P'] else 0):.1f}</td><td>{inr(mus_row(r))}</td></tr>" for r in sorted(rs,key=lambda r:-r['TOT_P']))
        mv+=f"<h3>{TE[m]} మండలం: {NAME[a]} → {NAME[b]} ({len(rs)} గ్రామాలు, {inr(P_)}; SC {S_/P_*100:.1f}%, ST {T_/P_*100:.1f}%)</h3><table><tr><th class=l>గ్రామం</th><th>జనాభా</th><th>SC</th><th>SC%</th><th>ST</th><th>ST%</th><th>ముస్లిం*</th></tr>{t}<tr class=tot><td class=l>మొత్తం</td><td>{inr(P_)}</td><td>{inr(S_)}</td><td>{S_/P_*100:.1f}</td><td>{inr(T_)}</td><td>{T_/P_*100:.1f}</td><td>{inr(M_)}</td></tr></table>"
    srt=sorted(S,key=lambda s:-st[s]['sc']/st[s]['p']); mg=st['KHN']['sc']/st['KHN']['p']*100-max(st[s]['sc']/st[s]['p']*100 for s in S if s!='KHN')
    MD='file://'+OUT+'/'
    pages+=f"""<div class=pg><h1>{code}: రకం {k} — {TIT[k]}</h1>
<table><tr><th class=l>సీటు</th><th>జనాభా<br><span class=g>రాష్ట్ర సగటు కంటే</span></th><th>SC</th><th>ST</th><th>ముస్లిం</th><th>మిగతా</th><th>రిజర్వేషన్</th></tr>{rows}</table>
<p>SC వరుస: {' > '.join(f"{NAME[s]} {st[s]['sc']/st[s]['p']*100:.2f}%" for s in srt)}. ఖానాపూర్ రెండో స్థానం కంటే <b>{mg:.2f} పాయింట్లు</b> ముందు → ఖానాపూర్ SC, AMR జనరల్.</p>
<h2>సీట్ల కూర్పు</h2>{comp}
<img src="{MD}{code}_district.jpg" style="width:100%;border:1px solid #ccc"></div>
<div class=pg><h1>{code}: D33-04 నుండి మారిన గ్రామాలు</h1><p class=sm>ఈ గ్రామాలు మాత్రమే నిన్నటి D33-04 కంటే వేరే సీటుకు వెళ్ళాయి. * ముస్లిం = అంచనా (తహసీల్ ముస్లిం సంఖ్యను SC/ST కాని జనాభా ప్రకారం పంచి).</p>{mv}</div>"""
    for s in S: pages+=f'<div class=pg><h1>{code} · {NAME[s]}</h1><img src="{MD}{code}_{s}.jpg" style="width:100%;max-height:255mm;object-fit:contain;border:1px solid #ccc"></div>'
s1,s2=summ[1],summ[2]
intro=f"""<div class=pg><h1>నిర్మల్ 4 సీట్లు — రాష్ట్ర సగటు ±10% లోపల</h1><div class=sm>ప్రాథమిక అధ్యయనం · 9 డిసెంబర్ 2026 · 2011 జనగణన · 179 సీట్లు · D33-04 ఆధారంగా</div>
<h2>ముందు ముఖ్యమైన లెక్క: −5% ఎందుకు సాధ్యం కాదు</h2>
<p>రాష్ట్ర సగటు = 3,50,03,674 ÷ 179 = <b>1,95,551</b>. −5% = <b>1,85,773</b>. ±10% పరిధి = <b>1,75,996 – 2,15,106</b>.</p>
<p>నిర్మల్ జిల్లా మొత్తం జనాభా <b>7,09,418</b>, సీట్లు 4 → ఒక్కో సీటుకు సగటు 1,77,354 = రాష్ట్ర సగటు కంటే <b>−9.3%</b>.</p>
<p>టౌన్, ఖానాపూర్ రెండూ 1,85,773 అయితే = 3,71,546. మిగతా AMR + భైంసా కి 3,37,872 → ఒక్కోటి 1,68,936 = <b>−13.6%</b> → −10% దాటిపోతుంది. కాబట్టి జిల్లా సరిహద్దు దాటకుండా −5% <b>సాధ్యం కాదు</b>.</p>
<p>4 సీట్లూ −10% లోపల ఉండాలంటే ప్రతి సీటు కనీసం 1,75,996. 4 × 1,75,996 = 7,03,984 → మిగిలేది 5,434 మాత్రమే. AMR, భైంసా కనీసంలో ఉంటే టౌన్, ఖానాపూర్ గరిష్ఠం ఒక్కోటి <b>1,78,713 (−8.6%)</b>. ఇదే సాధ్యమైన పై హద్దు.</p>
<div class=box><b>ఇంకో ముఖ్య విషయం:</b> టౌన్ సీటు AMR (దిలావర్‌పూర్/సారంగాపూర్), ఖానాపూర్ సీట్లను మాత్రమే ఆనుకుంటుంది. ఖానాపూర్ టౌన్‌ను మాత్రమే. కాబట్టి టౌన్ + ఖానాపూర్‌కు కావలసిన ~28-30 వేల జనాభా <b>తప్పనిసరిగా దిలావర్‌పూర్/సారంగాపూర్ నుండే</b> రావాలి. AMR తగ్గిన జనాభాను భైంసా వైపు నుండి (కుభీర్ 9 గ్రామాలు వెనక్కి + తానూర్ 5 గ్రామాలు) తీసుకుంటుంది.</div>
<h2>రెండు రకాలు (రెండింటిలో 4 సీట్లూ పరిధిలోనే, ఖానాపూర్ SC, AMR జనరల్)</h2>
<table><tr><th class=l></th><th>రకం 1 ({CODES[1]})</th><th>రకం 2 ({CODES[2]})</th></tr>
<tr><td class=l>దిలావర్‌పూర్</td><td>మొత్తం టౌన్ సీటుకు</td><td>దిలావర్‌పూర్ కేంద్రం + 5 గ్రామాలు AMR లో; 10 గ్రామాలు టౌన్‌కు</td></tr>
<tr><td class=l>సారంగాపూర్</td><td>7 గ్రామాలు టౌన్‌కు, మిగతా AMR</td><td>12 గ్రామాలు టౌన్‌కు, కేంద్రం సహా మిగతా AMR</td></tr>
""" + ''.join(f"<tr><td class=l>{NAME[s]}</td><td>{inr(s1[s]['p'])} ({(s1[s]['p']/ST-1)*100:+.1f}%), SC {s1[s]['sc']/s1[s]['p']*100:.2f}%</td><td>{inr(s2[s]['p'])} ({(s2[s]['p']/ST-1)*100:+.1f}%), SC {s2[s]['sc']/s2[s]['p']*100:.2f}%</td></tr>" for s in S) + """
<tr><td class=l>AMR సీటు BJP ఆధిక్యం (సుమారు, మండల శాతాల ఆధారంగా) 2023 / 2024</td><td>+21.3 / +29.4</td><td>+20.9 / +29.1</td></tr>
<tr><td class=l>విడిపోయిన మండలాలు</td><td>6</td><td>7</td></tr></table>
<p class=sm>D33-04 లో టౌన్ 1,63,900 (−16.2%), ఖానాపూర్ 1,61,284 (−17.5%) — రాష్ట్ర సగటుతో చూస్తే ఈ రెండూ పరిధి బయట ఉన్నాయి. అందుకే ఈ మార్పులు. AMR సీటు BJP ఆధిక్యం D33-04 లో +24.3 / +30.0.</p>
<div class=box><b>జాగ్రత్తలు:</b> 1) నాలుగు సీట్లూ −8.6% నుండి −9.8% మధ్యే — కొత్త జనగణనలో చిన్న మార్పుతోనే −10% దాటొచ్చు. 2) ఖానాపూర్ SC తేడా 1.1–1.3 పాయింట్లు. 3) గ్రామాల మధ్య గీతలు సుమారు. 4) గ్రామ స్థాయి ఓట్ల (బూత్) లెక్క ఇంకా చేయలేదు.</div></div>"""
SEC='''<div class=pg><h1>ఇలాంటి సందర్భంలో ఇతర డీలిమిటేషన్ కమిషన్లు ఏం చేశాయి</h1>
<p>ప్రశ్న: ఒక జిల్లాకు వచ్చిన సీట్ల సగటు రాష్ట్ర సగటు కంటే చాలా తక్కువగా ఉంటే (నిర్మల్: −9.3%), కమిషన్ ±10% ను రాష్ట్ర సగటుతో చూస్తుందా, జిల్లా సగటుతోనా?</p>
<table><tr><th class=l style="width:22%">కమిషన్</th><th class=l>ఏం చేసింది</th><th class=l style="width:30%">ఆధారం (రిఫరెన్స్)</th></tr>
<tr><td class=l><b>1. డీలిమిటేషన్ కమిషన్ 2002 (దేశమంతా, 2008 లో అమలు)</b></td><td class=l>ముందు జిల్లా జనాభా ÷ రాష్ట్ర సగటు = ఆ జిల్లాకు ఎన్ని సీట్లు (½ పైన భిన్నం = 1 సీటు, ½ కింద వదిలేయాలి). తర్వాత <b>జిల్లా లోపల</b> సీట్లు గీసేటప్పుడు ప్రతి సీటు "రాష్ట్ర/జిల్లా సగటు" కి ±10% లోపల ఉండాలి. సీటు జిల్లా దాటకూడదు (వీలైనంత వరకు). కాబట్టి జిల్లా సగటే ఆచరణలో ప్రమాణం.</td><td class=l>ECI, "Guidelines and Methodology for Delimitation", లేఖ నం. 282/DEL/2004, 5 జూలై 2004 — పేరాలు III(iv), V(ii), V(iv). eci.gov.in → delimitation → Procedure (English)</td></tr>
<tr><td class=l><b>2. ఉమ్మడి ఆంధ్రప్రదేశ్ ముసాయిదా 2007</b></td><td class=l>ముసాయిదా పత్రాల్లో ప్రతి జిల్లాకు "Accepted Range (− or + 10%)" ను <b>ఆ జిల్లా సగటు</b> ఆధారంగానే చూపించారు (రాష్ట్ర సగటు కాదు). తుది ఉత్తర్వు 19 ఫిబ్రవరి 2008 నుండి అమలు.</td><td class=l>ECI ముసాయిదా ఉత్తర్వు నం. 37 / నోటిఫికేషన్ 282/AP/2007, 22 జనవరి 2007; అసోసియేట్ సభ్యుల అసమ్మతి పత్రాల పట్టికలు (ఉదా: ప్రకాశం జిల్లా పట్టిక)</td></tr>
<tr><td class=l><b>3. అస్సాం 2023 (ఎన్నికల సంఘం)</b></td><td class=l>జిల్లాలను జనసాంద్రత ఆధారంగా 3 గుంపులుగా విభజించి ఒక్కో గుంపుకు వేరే సగటు పెట్టారు (A 1,90,397 / B 2,11,552 / C 2,32,707). సీట్లు జిల్లా లోపలే. తుది సీట్లు జిల్లా సగటుతో పోలిస్తే 27/126 సీట్లు ±10% దాటాయి (బజాలి −25.6%, దల్‌గావ్ +22.6%); రాష్ట్ర సగటుతో పోలిస్తే −50% నుండి +45% వరకు. అయినా సుప్రీంకోర్టు స్టే ఇవ్వలేదు (24 జూలై 2023).</td><td class=l>ECI, Assam Delimitation Final Order, 11 ఆగస్టు 2023; Working Paper 1 & 5; PIB పత్రికా ప్రకటన 1933736. (శాతాలు: మా లెక్క, Paper 5 అంకెల నుండి)</td></tr>
<tr><td class=l><b>4. జమ్మూ-కాశ్మీర్ 2022</b></td><td class=l>భూభాగం ఆధారంగా 3 రకాల సగటులు (కొండ ప్రాంతం −10%, మైదానం +10%). నియమం ±20% "UT మరియు జిల్లా సగటు". కానీ 90 లో 20 సీట్లు ±20% దాటాయి (గురేజ్ −71%, బందిపోరా +37%, కథువా +35%). కష్టమైన భూభాగం, రవాణా కారణంగా అంగీకరించారు. రిమోట్‌నెస్ కోసం 4 అదనపు సీట్లు కూడా ఇచ్చారు.</td><td class=l>J&amp;K Delimitation Commission (జస్టిస్ రంజనా దేశాయ్), ముసాయిదా ఉత్తర్వు నం.1, 14 మార్చి 2022; తుది ఉత్తర్వు 5 మే 2022 ("Delimited Landscape of UT of J&amp;K"). (శాతాలు: మా లెక్క)</td></tr></table>
<div class=box><b>నిర్మల్‌కు అర్థం:</b><br>• అన్ని కమిషన్లూ ముందు జిల్లాకు సీట్ల సంఖ్య నిర్ణయించి, తర్వాత <b>జిల్లా సగటుతో</b> ±10% చూశాయి. నిర్మల్‌కు 4 సీట్లు వస్తే (7,09,418 ÷ 1,95,551 = 3.63 → 4), జిల్లా సగటు 1,77,354; పరిధి 1,59,619–1,95,090. ఈ లెక్కలో <b>D33-04 సరిపోతుంది</b> (నాలుగు సీట్లూ పరిధిలో).<br>
• రాష్ట్ర సగటుతో కఠినంగా చూస్తే (మీరు అడిగినట్లు), టౌన్, ఖానాపూర్ పరిధి బయటకు వెళ్తాయి — అందుకే ఈ పత్రంలో రకం 1, రకం 2. ఇవి "కఠిన పరీక్ష"లో కూడా నిలుస్తాయి.<br>
• రాష్ట్ర సగటు −5% కావాలంటే నిర్మల్‌కు 3 సీట్లే రావాలి, లేదా జిల్లా సరిహద్దు దాటాలి — ఏ కమిషనూ సాధారణంగా అలా చేయలేదు.</div>
<p class=sm>గమనిక: 2004 మార్గదర్శకాలు, AP 2007 ముసాయిదా, అస్సాం, J&amp;K వివరాలు ఈ అధ్యయనంలో భాగంగా ఆ అధికారిక పత్రాల నుండి చదివినవి. అస్సాం, J&amp;K లో సీటు వారీ శాతాలు ఆ పత్రాల అంకెలపై మా లెక్కలు.</p></div>'''
open(HTML,'w').write(f'<!DOCTYPE html><html><head><meta charset=utf-8><style>{CSS} h3{{font-size:10.5pt;margin:8px 0 2px;color:#7a2e00}}</style></head><body>'+intro+SEC+pages+'</body></html>')
print({k:{s:(v[s]['p'],round(v[s]['sc']/v[s]['p']*100,2),round(v[s]['mu']/v[s]['p']*100,1)) for s in S} for k,v in summ.items()})
