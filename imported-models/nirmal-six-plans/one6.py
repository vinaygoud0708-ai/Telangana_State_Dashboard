import sys,base64; sys.path.insert(0,'/mnt/project-files/nirmal-six-plans')
import top15 as T
r=6; o=T.R[r]; S=o['seats']
img=lambda f:'data:image/jpeg;base64,'+base64.b64encode(open(T.D+f,'rb').read()).decode()
mv='<div class="mvl"><b>మారే గ్రామాలు:</b> '+' · '.join(f"<span class=mv>★{k+1}</span> {v} ({T.fmt(pp)}) – {T.NMT(m)} నుండి {T.SN[tg]} సీటుకు" for k,(v,m,pp,src,tg) in enumerate(o['moves']))+'</div>'
rows=''
for n in T.seatorder(o):
    s=S[n]; a,b=s['y23'],s['y24']
    rows+=f"<tr><td class=b><span class=sw style='background:{T.col(n)}'></span>{T.SN[n]}</td><td class=ml>{T.mtext(o,n)}</td><td class=n>{T.fmt(s['pop'])}</td><td class='n bjp b'>{a[2]:.1f}</td><td class=n>{a[1]:.1f}</td><td class=n>{a[0]:.1f}</td><td class='n b'>{T.lead(a):+.1f}</td><td class='n bjp b'>{b[2]:.1f}</td><td class=n>{b[1]:.1f}</td><td class=n>{b[0]:.1f}</td><td class='n b'>{T.lead(b):+.1f}</td></tr>"
CSS=open('/mnt/project-files/nirmal-six-plans/t15.css').read()
html=f'''<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<h2>కూర్పు #6: దిలావర్‌పూర్‌తో కుదిరే రూపం</h2><img src="{img('p6.jpg')}" style="width:86%;display:block;margin:1mm auto">{mv}
<table class=t><tr><th rowspan=2>సీటు</th><th rowspan=2>మండలాలు</th><th rowspan=2>జనాభా</th><th colspan=4>2023 అసెంబ్లీ (%)</th><th colspan=4>2024 లోక్‌సభ (%)</th></tr>
<tr><th>BJP</th><th>కాం</th><th>BRS</th><th>ఆధిక్యం</th><th>BJP</th><th>కాం</th><th>BRS</th><th>ఆధిక్యం</th></tr>{rows}</table>
<h2 style="margin-top:3mm">పోలిక: మీ కూర్పు + దిలావర్‌పూర్ (ఎందుకు కుదరదు)</h2><img src="{img('user7.jpg')}" style="width:80%;display:block;margin:1mm auto">
<div class="small">బాసర మండలం ముధోల్, తానూర్‌లకే అంటుకుని ఉంది. సీటు రెండు ముక్కలవుతుంది. మిగతా జిల్లాలో పడమర (భైంసా, కుభీర్, తానూర్, ముధోల్) 2,13,722 (+10% దాటుతుంది), తూర్పు (పట్టణం, సోన్, ఖానాపూర్ వైపు 6 మండలాలు) 2,93,150 మాత్రమే (రెండు సీట్లకు కనీసం 3,46,190 కావాలి).</div>
</body></html>'''
open(T.D+'one6.html','w').write(html)
