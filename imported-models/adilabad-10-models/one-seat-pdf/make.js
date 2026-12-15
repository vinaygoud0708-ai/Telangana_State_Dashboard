// Builds ADBM one-seat comparison PDF from the dashboard page (adilabad-dashboard/index.html, tab "ఒక సీటు").
const {chromium}=require('/opt/node-tools/node_modules/playwright');
const fs=require('fs');
(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1600,height:900}});
await p.goto('file:///mnt/project-files/adilabad-dashboard/index.html#one-seat');await p.waitForTimeout(1000);
await p.addStyleTag({content:'#ogrid{grid-template-columns:repeat(5,minmax(0,1fr))!important;width:1500px}'});
await p.click('#tabs button[data-t=o]');await p.waitForTimeout(500);
const opts=await p.$$eval('#osel optgroup:first-child option',o=>o.map(x=>[x.value,x.textContent]));
const css=`@font-face{font-family:NST;src:url(file:///tmp/fnt/package/files/noto-sans-telugu-telugu-400-normal.woff2)}@font-face{font-family:NST;font-weight:700;src:url(file:///tmp/fnt/package/files/noto-sans-telugu-telugu-700-normal.woff2)}
*{box-sizing:border-box;min-width:0}body{margin:0;font-family:NST,'Noto Sans',sans-serif;line-height:1.45}h1,h2,h3{margin:0;line-height:1.15}h3{margin:4px 0 6px}
.op1{margin:0;border:1px solid #ccc}.op1 svg{display:block;width:100%;height:auto;border:1px solid #ddd;background:#fff}.op1 figcaption{line-height:1.3;margin-bottom:3px}.o1f{line-height:1.35;margin-top:3px}
svg .ml{text-anchor:middle;dominant-baseline:central;fill:#555;paint-order:stroke;stroke:#fff;stroke-width:3px;font-family:sans-serif}svg .ml.me{fill:#111;font-weight:700}svg .nbl{text-anchor:middle;fill:#666;font-style:italic;font-family:NST,sans-serif}svg .stl{text-anchor:middle;fill:#777;font-style:italic;font-weight:700;font-family:sans-serif}
.alg{display:flex;flex-wrap:wrap;gap:3px 12px}.alg span{display:flex;align-items:center;gap:4px}.alg i{display:inline-block;width:20px;height:12px;border:1px solid #888}
.bar{display:grid;align-items:center;gap:6px;margin:2px 0}.bar i{height:11px;border-radius:3px}.bar em{font-style:normal;text-align:right}.mut{color:#666}.warn{color:#b45309}
table{border-collapse:collapse;width:100%}th,td{border-bottom:1px solid #ddd;text-align:left;vertical-align:top}th{color:#555;font-size:11px}td.n{text-align:right;white-space:nowrap}`;
const legend=await p.$eval('#aone .alg',e=>e.outerHTML);
let pages='',idx='';
for(let i=0;i<opts.length;i++){const [v,lab]=opts[i];
  await p.selectOption('#osel',v);await p.waitForTimeout(400);
  const sum=await p.$eval('#osum',e=>e.innerHTML),grid=await p.$eval('#ogrid',e=>e.innerHTML),tab=await p.$eval('#otab',e=>e.outerHTML);
  const code=`ADBM-ST-${String(i+1).padStart(2,'0')}`;
  idx+=`<tr><td><b>${code}</b></td><td>${lab}</td><td>${2*i+2}–${2*i+3}</td></tr>`;
  pages+=`<section class="pg"><div class="hd"><span class="cd">${code}</span><h2>${lab}: పది కూర్పుల్లో మ్యాప్‌లు</h2><span class="pn">పేజీ ${2*i+2}</span></div><div class="g5">${grid}</div>${legend}<p class="nt">అన్ని మ్యాప్‌లు ఒకే ఫ్రేమ్, ఒకే స్కేల్. ఆకారం = 4 × π × వైశాల్యం ÷ (చుట్టుకొలత)²; 1 = వృత్తం, 0.3 పైన బాగుంది, 0.2 కంటే తక్కువ = పొడవుగా/వంకరగా. జనాభా పక్కన % = జిల్లా సగటు కంటే తేడా.</p></section>
  <section class="pg"><div class="hd"><span class="cd">${code}</span><h2>${lab}: మండలాలు, రకాలు</h2><span class="pn">పేజీ ${2*i+3}</span></div><div class="two"><div class="sum">${sum}</div><div><h3>రకాల పోలిక</h3><p class="nt">ఒకే మండలాలతో వచ్చిన కూర్పులను ఒకే “రకం”గా కలిపాం. మొదటి రకం కంటే కొత్తగా వచ్చిన మండలాలు ముదురు రంగులో.</p>${tab.replace('class="stack"','')}</div></div></section>`;}
const html=`<!DOCTYPE html><html lang="te"><head><meta charset="utf-8"><style>${css}
@page{size:A4 landscape;margin:8mm}body{background:#fff;color:#111;font-size:12px}:root{color-scheme:light}
.pg{height:192mm;overflow:hidden;page-break-after:always;break-after:page}.pg:last-child{page-break-after:auto}
.hd{display:flex;align-items:center;gap:12px;border-bottom:2px solid #111;padding-bottom:4px;margin-bottom:6px}.hd h2{font-size:18px;flex:1}.cd{background:#7a2e00;color:#fff;font-weight:700;padding:2px 8px;font-family:sans-serif}.pn{font-size:11px;color:#666}
.g5{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.op1{padding:4px;border-radius:6px}.op1 figcaption{font-size:11px}.o1f{font-size:10.5px}
.alg{font-size:10.5px;margin-top:4px;color:#444}.nt{font-size:10.5px;color:#555;margin:4px 0}
.two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);gap:18px}.sum h3{font-size:16px}.bar{font-size:12px;grid-template-columns:9em 1fr 3em}
table{font-size:11.5px}th,td{padding:4px}
.cover h1{font-size:30px;margin:30px 0 8px}.cover p{font-size:14px;max-width:none}
</style></head><body>
<section class="pg cover"><h1>ఉమ్మడి ఆదిలాబాద్: ప్రతి అసెంబ్లీ సీటు పది కూర్పుల్లో (ADBM-01 నుండి 10)</h1>
<p>179 సీట్ల లెక్క · 33 జిల్లాల లోపలే (ఆదిలాబాద్ 4, ఆసిఫాబాద్ 3, మంచిర్యాల 4, నిర్మల్ 4 = 15 సీట్లు) · మండలాలు ముక్కలు చేయకుండా · జిల్లా సగటు ±10%.</p>
<p>ప్రతి సీటుకు 2 పేజీలు: (1) పది కూర్పుల్లో ఆ సీటు మ్యాప్‌లు ఒకే ఫ్రేమ్‌లో, (2) ఏ మండలం ఎన్ని కూర్పుల్లో ఆ సీటులో ఉంది, ఒకే రకమైన కూర్పుల పోలిక.</p>
<p>ఆదిలాబాద్ రూరల్ / మావల, భైంసా / సారంగాపూర్: కూర్పును బట్టి పేరు మారే ఒకే సీటు, అందుకే ఒకే చోట చూపించాం. సీటు కోడ్ ADI/ASI/MAN/NIR-సంఖ్య = జిల్లా + ఉత్తరం నుండి దక్షిణానికి వరుస (Excel, PDF లోనివే).</p>
<table style="max-width:600px"><thead><tr><th>కోడ్</th><th>సీటు</th><th>పేజీలు</th></tr></thead><tbody>${idx}</tbody></table>
<p class="nt">ఆధారం: 2011 జనగణన (Telangana_2011_Census V1 గ్రామాల ఫైల్; నస్పూర్ 73,617 గా సరిచేశాం). సంభావ్యత % = కమిషన్ చూసే 4 అంశాలకు 455 రకాల ప్రాధాన్యతల్లో ఆ కూర్పు మొదటి స్థానం వచ్చిన శాతం. మ్యాప్ గీతలు దగ్గరగా గీసినవి, అధికారిక సరిహద్దులు కావు.</p></section>
${pages}</body></html>`;
fs.writeFileSync('/tmp/oneseat.html',html);
const q=await b.newPage();await q.goto('file:///tmp/oneseat.html');await q.waitForTimeout(2500);
await q.pdf({path:'/mnt/project-files/adilabad-10-models/one-seat-pdf/ADBM_Okka_Seat_Padi_Koorpulu.pdf',format:'A4',landscape:true,printBackground:true,margin:{top:'8mm',bottom:'8mm',left:'8mm',right:'8mm'}});
await b.close();console.log(opts.length);})();
