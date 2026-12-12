import json
R=json.load(open('out/results.json')); B=R['best']; SM=R['summary']
def L(x): return f"{x/1e5:.2f} లక్షలు"
def lead(s):
    d=s['bjp']-s['inc']
    return f"<b class='{'b' if d>0 else 'i'}'>{'BJP' if d>0 else 'కాంగ్రెస్'} +{abs(d):.1f}</b>"
def table(key):
    rows=''
    for s in B[key]['seats']:
        nm=s['name']+(f" <span class=tag>{s['res']}</span>" if s['res'] else '')
        md=', '.join(x.replace('Bhoraj + Jainad + Sathnala','Jainad, Bhoraj, Sathnala').replace('Boath + Sonala','Boath, Sonala') for x in s['names'])
        dev=s['devS']; dv=f"{dev:+.1f}%"; warn=' class=w' if abs(dev)>10 else ''
        rows+=f"<tr><td><b>{nm}</b></td><td>{md}</td><td class=n>{L(s['pop'])}</td><td class=n{warn}>{dv}</td><td class=n>{s['sc']:.0f}%</td><td class=n>{s['st']:.0f}%</td><td>{lead(s)}</td></tr>"
    return f"""<div class=scrollt><table class=stack><thead><tr><th>సీటు</th><th>మండలాలు</th><th>జనాభా</th><th>సగటు నుండి తేడా</th><th>SC</th><th>ST</th><th>2024 ఓట్ల ప్రకారం</th></tr></thead><tbody>{rows}</tbody></table></div>"""
def leads(d):
    l=SM[d]['leads']; n=SM[d]['n']
    return ' · '.join(f"{k} సీట్లు: {v} మ్యాప్‌లలో" for k,v in sorted(l.items(),key=lambda x:-int(x[0])))
html=open('page_tpl.html').read()
for k,v in {'{{T_ADB}}':table('Adilabad'),'{{T_ASF}}':table('Kumurambheem Asifabad'),'{{T_MNC}}':table('Mancherial'),'{{T_NRL}}':table('Nirmal'),'{{T_RISK}}':table('Adilabad_risk'),
 '{{L_ADB}}':leads('Adilabad'),'{{L_ASF}}':leads('Kumurambheem Asifabad'),'{{L_MNC}}':leads('Mancherial'),'{{L_NRL}}':leads('Nirmal')}.items():
    html=html.replace(k,v)
open('site/index.html','w').write(html)
