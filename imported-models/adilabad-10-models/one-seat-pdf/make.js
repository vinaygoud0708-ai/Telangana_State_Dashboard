// Builds ADBM print PDF: 10 full model maps + 15-seat grids per model + one-seat comparison from the dashboard page (adilabad-dashboard/index.html, tab "ఒక సీటు").
const {chromium}=require('/opt/node-tools/node_modules/playwright');
const fs=require('fs');
(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1600,height:900}});
await p.goto('file:///mnt/project-files/adilabad-dashboard/index.html#one-seat');await p.waitForTimeout(1000);
await p.addStyleTag({content:'#ogrid{grid-template-columns:repeat(5,minmax(0,1fr))!important;width:1500px}#amapbox{width:1100px;max-height:none}#a15{grid-template-columns:repeat(5,minmax(0,1fr))!important;width:1500px}'});
const A=JSON.parse(fs.readFileSync('/mnt/project-files/adilabad-dashboard/adbm.json','utf8'));
await p.click('#tabs button[data-t=o]');await p.waitForTimeout(500);
const opts=await p.$$eval('#osel optgroup:first-child option',o=>o.map(x=>[x.value,x.textContent]));
const css=`@font-face{font-family:NST;src:url(file:///tmp/fnt/package/files/noto-sans-telugu-telugu-400-normal.woff2)}@font-face{font-family:NST;font-weight:700;src:url(file:///tmp/fnt/package/files/noto-sans-telugu-telugu-700-normal.woff2)}
*{box-sizing:border-box;min-width:0}body{margin:0;font-family:NST,'Noto Sans',sans-serif;line-height:1.45}h1,h2,h3{margin:0;line-height:1.15}h3{margin:4px 0 6px}
.op1{margin:0;border:1px solid #ccc}.op1 svg{display:block;width:100%;height:auto;border:1px solid #ddd;background:#fff}.op1 figcaption{line-height:1.3;margin-bottom:3px}.o1f{line-height:1.35;margin-top:3px}
svg .ml{text-anchor:middle;dominant-baseline:central;fill:#555;paint-order:stroke;stroke:#fff;stroke-width:3px;font-family:sans-serif}svg .ml.me{fill:#111;font-weight:700}svg .nbl{text-anchor:middle;fill:#666;font-style:italic;font-family:NST,sans-serif}svg .stl{text-anchor:middle;fill:#777;font-style:italic;font-weight:700;font-family:sans-serif}
.alg{display:flex;flex-wrap:wrap;gap:3px 12px}.alg span{display:flex;align-items:center;gap:4px}.alg i{display:inline-block;width:20px;height:12px;border:1px solid #888}
.bar{display:grid;align-items:center;gap:6px;margin:2px 0}.bar i{height:11px;border-radius:3px}.bar em{font-style:normal;text-align:right}.mut{color:#666}.warn{color:#b45309}
table{border-collapse:collapse;width:100%}th,td{border-bottom:1px solid #ddd;text-align:left;vertical-align:top}th{color:#555;font-size:11px}td.n{text-align:right;white-space:nowrap}
svg .sl{text-anchor:middle;dominant-baseline:central;font-weight:700;font-family:NST,sans-serif}svg .lb{text-anchor:middle;fill:#1f2937;paint-order:stroke;stroke:#fff;stroke-width:3px;font-family:sans-serif}
.fm{display:grid;grid-template-columns:minmax(0,1.75fr) minmax(0,1fr);gap:10px}.fm svg{width:100%;height:auto;border:1px solid #ccc}.st{font-size:10px}.st td,.st th{padding:2px 3px}.g15p{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}.g15p .op1{padding:3px}.g15p svg{height:38mm!important}.g15p figcaption{font-size:10.5px}.g15p .o1f{font-size:9.5px}`;
const legend=await p.$eval('#aone .alg',e=>e.outerHTML);
let pages='',idx='',pn=2,midx='';
await p.click('#tabs button[data-t=m]');await p.waitForTimeout(600);
const legM=await p.$eval('#adbm .alg',e=>e.outerHTML);
const RL=r=>({SC:'SC',ST:'ST','ST?':'ST అవకాశం',GEN:'జనరల్','GEN?':'జనరల్'}[r]||r),RC={SC:'#c62828',ST:'#1565c0','ST?':'#1565c0'},DS={Adilabad:'ADI',Asifabad:'ASI',Mancherial:'MAN',Nirmal:'NIR'};
const fi=n=>Math.round(n).toLocaleString('en-IN'),f1=n=>(Math.round(n*10)/10).toFixed(1),f2=n=>(Math.round(n*100)/100).toFixed(2);
for(let j=0;j<A.models.length;j++){const m=A.models[j];
  await p.click(`#apick button[data-j="${j}"]`);await p.waitForTimeout(500);
  const map=await p.$eval('#amap',e=>e.outerHTML),g15=await p.$eval('#a15',e=>e.innerHTML);
  const n=r=>m.seats.filter(s=>s.res===r).length;
  const rows=m.seats.map(s=>`<tr><td><b>${DS[s.d]}-${s.no}</b> ${s.name}</td><td style="color:${RC[s.res]||'#111'};font-weight:700">${RL(s.res)}</td><td class="n">${fi(s.p)}</td><td class="n">${s.dev>0?'+':''}${f1(s.dev)}%</td><td class="n">${f2(s.scp)}</td><td class="n">${f2(s.stp)}</td></tr>`).join('');
  midx+=`<tr><td><b>${m.code}</b></td><td>${f1(m.share)}%</td><td>SC ${n('SC')} · ST ${n('ST')}${n('ST?')?' +'+n('ST?')+' అవకాశం':''}</td><td>${pn}–${pn+1}</td></tr>`;
  pages+=`<section class="pg"><div class="hd"><span class="cd">${m.code}</span><h2>కూర్పు ${m.code}: పూర్తి మ్యాప్ (సంభావ్యత ${f1(m.share)}%)</h2><span class="pn">పేజీ ${pn}</span></div>
  <div class="fm"><div>${map}${legM}</div><div><table class="st"><thead><tr><th>సీటు</th><th>రిజర్వేషన్</th><th>జనాభా</th><th>తేడా</th><th>SC%</th><th>ST%</th></tr></thead><tbody>${rows}</tbody></table>
  <p class="nt">SC ${n('SC')}, ST ${n('ST')}${n('ST?')?' (+'+n('ST?')+' అంచున)':''}, జనరల్ ${15-n('SC')-n('ST')-n('ST?')}. తేడా = జిల్లా సగటు కంటే. నిర్మల్ 4 + మంచిర్యాల 3 పార్లమెంటు: SC ${f2(m.pc.scp)}%; బయటకు వెళ్లే మంచిర్యాల సీటు ${m.pc.out}.</p></div></div></section>
  <section class="pg"><div class="hd"><span class="cd">${m.code}</span><h2>కూర్పు ${m.code}: 15 సీట్లు పక్కపక్కన</h2><span class="pn">పేజీ ${pn+1}</span></div><div class="g15p">${g15}</div>
  <p class="nt">ప్రతి సీటు దాని మండలాలతో మాత్రమే, విడిగా జూమ్ చేసి (ప్రతి మ్యాప్ స్కేల్ వేరు; 10 కి.మీ గీత చూడండి). రంగు: ఎరుపు = SC, నీలం = ST, లేత నారింజ = జనరల్. ఆకారం = 4πA/P² (1 = వృత్తం).</p></section>`;
  pn+=2;}
const seat0=pn;
await p.click('#tabs button[data-t=o]');await p.waitForTimeout(500);
for(let i=0;i<opts.length;i++){const [v,lab]=opts[i];
  await p.selectOption('#osel',v);await p.waitForTimeout(400);
  const sum=await p.$eval('#osum',e=>e.innerHTML),grid=await p.$eval('#ogrid',e=>e.innerHTML),tab=await p.$eval('#otab',e=>e.outerHTML);
  const code=`ADBM-ST-${String(i+1).padStart(2,'0')}`;
  idx+=`<tr><td><b>${code}</b></td><td>${lab}</td><td>${seat0+2*i}–${seat0+2*i+1}</td></tr>`;
  pages+=`<section class="pg"><div class="hd"><span class="cd">${code}</span><h2>${lab}: పది కూర్పుల్లో మ్యాప్‌లు</h2><span class="pn">పేజీ ${seat0+2*i}</span></div><div class="g5">${grid}</div>${legend}<p class="nt">అన్ని మ్యాప్‌లు ఒకే ఫ్రేమ్, ఒకే స్కేల్. ఆకారం = 4 × π × వైశాల్యం ÷ (చుట్టుకొలత)²; 1 = వృత్తం, 0.3 పైన బాగుంది, 0.2 కంటే తక్కువ = పొడవుగా/వంకరగా. జనాభా పక్కన % = జిల్లా సగటు కంటే తేడా.</p></section>
  <section class="pg"><div class="hd"><span class="cd">${code}</span><h2>${lab}: మండలాలు, రకాలు</h2><span class="pn">పేజీ ${seat0+2*i+1}</span></div><div class="two"><div class="sum">${sum}</div><div><h3>రకాల పోలిక</h3><p class="nt">ఒకే మండలాలతో వచ్చిన కూర్పులను ఒకే “రకం”గా కలిపాం. మొదటి రకం కంటే కొత్తగా వచ్చిన మండలాలు ముదురు రంగులో.</p>${tab.replace('class="stack"','')}</div></div></section>`;}
const html=`<!DOCTYPE html><html lang="te"><head><meta charset="utf-8"><style>${css}
@page{size:A4 landscape;margin:8mm}body{background:#fff;color:#111;font-size:12px}:root{color-scheme:light}
.pg{height:192mm;overflow:hidden;page-break-after:always;break-after:page}.pg:last-child{page-break-after:auto}
.hd{display:flex;align-items:center;gap:12px;border-bottom:2px solid #111;padding-bottom:4px;margin-bottom:6px}.hd h2{font-size:18px;flex:1}.cd{background:#7a2e00;color:#fff;font-weight:700;padding:2px 8px;font-family:sans-serif}.pn{font-size:11px;color:#666}
.g5{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.op1{padding:4px;border-radius:6px}.op1 figcaption{font-size:11px}.o1f{font-size:10.5px}
.alg{font-size:10.5px;margin-top:4px;color:#444}.nt{font-size:10.5px;color:#555;margin:4px 0}
.two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);gap:18px}.sum h3{font-size:16px}.bar{font-size:12px;grid-template-columns:9em 1fr 3em}
table{font-size:11.5px}th,td{padding:4px}
.cover h1{font-size:26px;margin:14px 0 8px}.cover p{margin:4px 0}.cover p{font-size:14px;max-width:none}
</style></head><body>
<section class="pg cover"><h1>ఉమ్మడి ఆదిలాబాద్: పది కూర్పుల మ్యాప్‌లు, ప్రతి సీటు పోలిక (ADBM-01 నుండి 10)</h1>
<p>179 సీట్ల లెక్క · 33 జిల్లాల లోపలే (ఆదిలాబాద్ 4, ఆసిఫాబాద్ 3, మంచిర్యాల 4, నిర్మల్ 4 = 15 సీట్లు) · మండలాలు ముక్కలు చేయకుండా · జిల్లా సగటు ±10%.</p>
<p><b>భాగం 1, కూర్పులు:</b> ప్రతి కూర్పుకు 2 పేజీలు: (1) పూర్తి మ్యాప్, సీట్ల పట్టిక, (2) ఆ కూర్పులోని 15 సీట్లు పక్కపక్కన. <b>భాగం 2, సీట్లు:</b> ప్రతి సీటుకు 2 పేజీలు: (1) పది కూర్పుల్లో ఆ సీటు మ్యాప్‌లు ఒకే ఫ్రేమ్‌లో, (2) ఏ మండలం ఎన్ని కూర్పుల్లో ఆ సీటులో ఉంది, ఒకే రకమైన కూర్పుల పోలిక.</p>
<p>ఆదిలాబాద్ రూరల్ / మావల, భైంసా / సారంగాపూర్: కూర్పును బట్టి పేరు మారే ఒకే సీటు, అందుకే ఒకే చోట చూపించాం. సీటు కోడ్ ADI/ASI/MAN/NIR-సంఖ్య = జిల్లా + ఉత్తరం నుండి దక్షిణానికి వరుస (Excel, PDF లోనివే).</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px"><div><h3>భాగం 1: పది కూర్పులు</h3><table class="st"><thead><tr><th>కూర్పు</th><th>సంభావ్యత</th><th>రిజర్వేషన్</th><th>పేజీలు</th></tr></thead><tbody>${midx}</tbody></table></div><div><h3>భాగం 2: ఒక సీటు పది కూర్పుల్లో</h3><table class="st"><thead><tr><th>కోడ్</th><th>సీటు</th><th>పేజీలు</th></tr></thead><tbody>${idx}</tbody></table></div></div>
<p class="nt">ఆధారం: 2011 జనగణన (Telangana_2011_Census V1 గ్రామాల ఫైల్; నస్పూర్ 73,617 గా సరిచేశాం). సంభావ్యత % = కమిషన్ చూసే 4 అంశాలకు 455 రకాల ప్రాధాన్యతల్లో ఆ కూర్పు మొదటి స్థానం వచ్చిన శాతం. మ్యాప్ గీతలు దగ్గరగా గీసినవి, అధికారిక సరిహద్దులు కావు.</p></section>
${pages}</body></html>`;
fs.writeFileSync('/tmp/oneseat.html',html);
const q=await b.newPage();await q.goto('file:///tmp/oneseat.html');await q.waitForTimeout(2500);
await q.pdf({path:'/mnt/project-files/adilabad-10-models/one-seat-pdf/ADBM_Okka_Seat_Padi_Koorpulu.pdf',format:'A4',landscape:true,printBackground:true,margin:{top:'8mm',bottom:'8mm',left:'8mm',right:'8mm'}});
await b.close();console.log(opts.length);})();
