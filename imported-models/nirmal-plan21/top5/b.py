head=open('/tmp/w/p21/gen/comb/report.html').read(); head=head[:head.index('<body>')+6]
head=head.replace('</style></head>','body{font-size:8.6pt;line-height:1.4} table{font-size:7.9pt;margin:1mm 0} th,td{padding:.6mm 1.2mm} img{margin:0} .bad{color:#c00000;font-weight:700} .ok{color:#1f7a3a;font-weight:700}</style></head>',1)
html=head+"""<div style="background:#c55a11;color:white;padding:2.5mm 4mm;border-radius:1.5mm"><b style="font-size:13pt">నిర్మల్ జిల్లా: Draft v8 vs మన Plan #21</b> <span style="font-size:8.5pt;opacity:.9">· ప్రాథమిక అధ్యయనం · డిసెంబర్ 2026</span></div>
<img src='d.jpg' style='width:84%;display:block;margin:1mm auto 0'>
<img src='p.jpg' style='width:84%;display:block;margin:0 auto'>
<table><tr><th>అంశం</th><th>Draft v8</th><th>Plan #21</th></tr>
<tr><td>సీట్లు ఒకే ముక్కగా (contiguity)</td><td class=bad>ముధోల్ (SC) 3 ముక్కలు – Sarangapur, Kuntala విడిగా</td><td class=ok>నాలుగూ ఒకే ముక్క</td></tr>
<tr><td>జనాభా ±10% (2011 Census, మన లెక్క)</td><td class=bad>ముధోల్ 1,61,557 (−16%) · నిర్మల్ 1,91,892 · భైంసా 1,77,153 · ఖానాపూర్ 1,78,816</td><td class=ok>నాలుగూ −10% నుండి −4% మధ్య; ఒక్క గ్రామం (Waddyal) మాత్రమే మారుతుంది</td></tr>
<tr><td>AMR సీటు</td><td>పట్టణం + Nirmal Rural + Soan + Dilawarpur + Narsapur (G); ముస్లిం ఓటర్లు 25.3%</td><td>పట్టణం + Nirmal Rural + Sarangapur + Waddyal; ముస్లిం ఓటర్లు 25.8%</td></tr>
<tr><td>SC / ST</td><td>ముధోల్ SC (17.7%) · ఖానాపూర్ ST</td><td>ముధోల్ SC (18.1%) · జిల్లాకు ST రాకపోవచ్చు (వాటా 0.43 &lt; 0.46)</td></tr></table>
<table><tr><th>గెలుపు అవకాశం (2023 అసెంబ్లీ ఆధారం, స్థానిక వ్యతిరేకత 0–8%)</th><th>నిర్మల్ (AMR)</th><th>భైంసా</th><th>ముధోల్</th><th>ఖానాపూర్</th><th>సగటు సీట్లు</th><th>కనీసం 3 సీట్లు</th></tr>

<tr><td><b>Draft v8</b></td><td class=n>86%</td><td class=n><span class=bad>27%</span></td><td class=n>100%</td><td class=n>13%</td><td class=n>2.25</td><td class=n><span class=bad>29%</span></td></tr>
<tr><td><b>Plan #21</b></td><td class=n><b>92%</b></td><td class=n>74%</td><td class=n>67%</td><td class=n>11%</td><td class=n><b>2.44</b></td><td class=n><b>63%</b></td></tr></table>
<p style="margin:1mm 0"><b>ముగింపు:</b> Draft v8 లో BJP బలమైన మండలాలన్నీ ఒకే SC సీటులో (ముధోల్, ఆధిక్యం 23 పాయింట్లు) కేంద్రీకృతమై, భైంసా (Tanoor, Bhainsa, Kubeer; ఆధిక్యం 7.8) బలహీనమవుతుంది. ముధోల్ సీటు ఒకే ముక్క కాకపోవడం, జనాభా ±10% బయట ఉండటం – ఈ రెండూ కమిషన్ ముందు అభ్యంతరాలకు బలమైన ఆధారాలు. #21 నియమాలకు లోబడి, AMR కు, జిల్లా మొత్తానికి మెరుగైనది.</p>
<p class=small style="margin:0">ఆధారం: Census 2011 గ్రామ/మండల జనాభా; Form 20 (2023, 2024) మండల వారీ, population-weighted; Telangana మండల సరిహద్దులు. Draft v8 జనాభా అంకెలు (ఉదా: ముధోల్ 1,73,186) మా Census లెక్కతో సరిపోలలేదు; వాటి ఆధారం తెలుసుకోవాలి. గెలుపు అవకాశం scenario లెక్క, సర్వే కాదు.</p>
</body></html>"""
open('report.html','w').write(html)
