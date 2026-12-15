// "10 models" view: ADBM-01..10 (erstwhile Adilabad, 179 basis, 33 districts, whole mandals). Data: ADBM (from adbm_data.py).
(function(){
const A=ADBM,$=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f0=n=>Math.round(n).toLocaleString('en-IN'),f1=n=>(Math.round(n*10)/10).toFixed(1),f2=n=>(Math.round(n*100)/100).toFixed(2);
const DT={Adilabad:'ఆదిలాబాద్',Asifabad:'ఆసిఫాబాద్',Mancherial:'మంచిర్యాల',Nirmal:'నిర్మల్'};
const DS={Adilabad:'ADI',Asifabad:'ASI',Mancherial:'MAN',Nirmal:'NIR'};
const NBT={Jagitial:'జగిత్యాల',Nizamabad:'నిజామాబాద్',Karimnagar:'కరీంనగర్',Peddapalli:'పెద్దపల్లి','Rajanna Sircilla':'సిరిసిల్ల','Jayashankar Bhupalapally':'భూపాలపల్లి'};
const PAL=['#ffd59e','#b9dcff','#c4ecb3','#ecc8f5'];
const RC={SC:'#c62828',ST:'#1565c0','ST?':'#1565c0'};
const RL=r=>({SC:'SC',ST:'ST','ST?':'ST అవకాశం',GEN:'జనరల్','GEN?':'జనరల్'}[r]||r);
const NM=n=>({'Nirmal':'Nirmal Town','Kaddampeddur':'Kaddam'}[n]||n);
const svg=$('#amap');svg.setAttribute('viewBox',`0 0 ${A.W} ${A.H}`);
let cur=0,sel=null,zoom=1;
const code=(s)=>`${DS[s.d]}-${s.no}`;
function compass(x,y,R){
  let h=`<g transform="translate(${x},${y})" pointer-events="none"><circle r="${R*1.45}" fill="#fff" fill-opacity=".85" stroke="#999" stroke-width="1"/>`;
  ['N','NE','E','SE','S','SW','W','NW'].forEach((lab,i)=>{const a=Math.PI/2-i*Math.PI/4,L=(i%2?0.62:1)*R,dx=Math.cos(a),dy=-Math.sin(a),px=-dy*R*.12,py=dx*R*.12,col=lab=='N'?'#c00':'#333';
    h+=`<path d="M0,0L${L*dx},${L*dy}L${px},${py}Z" fill="${col}"/><path d="M0,0L${L*dx},${L*dy}L${-px},${-py}Z" fill="${lab=='N'?'#f88':'#fff'}" stroke="${col}" stroke-width=".8"/>`;
    const t=i%2?R*.86:R*1.22;h+=`<text x="${t*dx}" y="${t*dy}" text-anchor="middle" dominant-baseline="central" font-size="${i%2?R*.24:R*.34}" font-weight="700" fill="${col}" font-family="sans-serif">${lab}</text>`});
  return h+`<circle r="${R*.08}" fill="#333"/></g>`}
function draw(){
  const m=A.models[cur],px=(svg.clientWidth||600)/A.W,k=1/px;
  let h=`<defs><pattern id="hSC" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="12" stroke="#c62828" stroke-width="3" stroke-opacity=".55"/></pattern>
  <pattern id="hST" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="5.5" cy="5.5" r="2" fill="#1565c0" fill-opacity=".6"/></pattern></defs>`;
  h+=`<rect width="${A.W}" height="${A.H}" fill="#fff"/>`;
  for(const n of A.nb)h+=`<path d="${n.path}" fill="#eeeeee" stroke="#aaa" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
  h+=`<path d="${A.ts}" fill="none" stroke="#666" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`;
  const cnt={};
  m.seats.forEach((s,i)=>{const j=cnt[s.d]=(cnt[s.d]||0);cnt[s.d]++;const on=sel===i,dim=sel!==null&&!on;
    h+=`<path d="${s.path}" fill="${PAL[j%4]}" fill-opacity="${dim?.45:1}" class="as" data-i="${i}"/>`;
    if(s.res=='SC')h+=`<path d="${s.path}" fill="url(#hSC)" pointer-events="none"/>`;
    if(s.res=='ST'||s.res=='ST?')h+=`<path d="${s.path}" fill="url(#hST)" pointer-events="none"/>`});
  for(const u of A.units)h+=`<path d="${u.path}" fill="none" stroke="#4a7bd0" stroke-width=".6" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
  m.seats.forEach((s,i)=>{h+=`<path d="${s.path}" fill="none" stroke="#111" stroke-width="${sel===i?4:2}" vector-effect="non-scaling-stroke" pointer-events="none"/>`});
  for(const d in A.dists)h+=`<path d="${A.dists[d]}" fill="none" stroke="${A.dcol[d]}" stroke-width="3.5" stroke-opacity=".9" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
  for(const n of A.nb)h+=`<text x="${n.c[0]}" y="${n.c[1]}" class="nbl" font-size="${10.5*k}">${esc(NBT[n.n]||n.n)} (జిల్లా)</text>`;
  for(const s of A.states)h+=`<text x="${s.c[0]}" y="${s.c[1]}" class="stl" font-size="${13*k}">MAHARASHTRA</text>`;
  if($('#anm').checked&&zoom>1)for(const u of A.units)h+=`<text x="${u.c[0]}" y="${u.c[1]+12*k}" class="lb" font-size="${9*k}">${esc(NM(u.n))}</text>`;
  m.seats.forEach((s,i)=>{const fs=11.5*k,c=RC[s.res]||'#222',t=`${code(s)} ${s.name}`,t2=s.res=='GEN'||s.res=='GEN?'?'':RL(s.res),w=Math.max(t.length,t2.length*1.6)*fs*.56+8*k,hh=(t2?2.3:1.3)*fs;
    h+=`<g class="as" data-i="${i}"><rect x="${s.c[0]-w/2}" y="${s.c[1]-hh/2}" width="${w}" height="${hh}" rx="${3*k}" fill="#fff" fill-opacity=".92" stroke="${c}" stroke-width="${(t2?1.8:.8)*k}"/>
    <text x="${s.c[0]}" y="${s.c[1]-(t2?.45:0)*fs}" class="sl" font-size="${fs}" fill="#222">${esc(t)}</text>${t2?`<text x="${s.c[0]}" y="${s.c[1]+.65*fs}" class="sl" font-size="${fs}" fill="${c}">${esc(t2)}</text>`:''}</g>`});
  h+=`<g pointer-events="none"><rect x="${6*k}" y="${6*k}" width="${84*k}" height="${26*k}" fill="#7a2e00"/><text x="${48*k}" y="${19*k}" text-anchor="middle" dominant-baseline="central" font-size="${15*k}" font-weight="700" fill="#fff" font-family="sans-serif">${m.code}</text></g>`;
  h+=compass(A.W-48*k,52*k,30*k);
  svg.innerHTML=h;
}

// one seat drawn alone, zoomed to itself (used by the "15 seats" grid)
const RFILL={SC:'#fecaca',ST:'#bfdbfe','ST?':'#bfdbfe'};
function seatFrame(s){const q=bb(s.path);let w=q[2]-q[0],h=q[3]-q[1];const pd=Math.max(w,h)*.08;let b=[q[0]-pd,q[1]-pd,w+2*pd,h+2*pd];if(b[2]<b[3]*1.15){const e=(b[3]*1.15-b[2])/2;b[0]-=e;b[2]=b[3]*1.15}return b}
function seatSVG(sv,s){const b=seatFrame(s),k=b[2]/(sv.clientWidth||250),inS=new Set(s.mandals),us=A.units.filter(u=>inS.has(u.n));
  sv.setAttribute('viewBox',b.join(' '));
  let o=`<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" fill="#fff"/>`;
  o+=`<path d="${A.dists[s.d]}" fill="none" stroke="${A.dcol[s.d]}" stroke-width="1.5" stroke-opacity=".45" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`;
  for(const u of us)o+=`<path d="${u.path}" fill="${RFILL[s.res]||'#fde4c4'}"/>`;
  for(const u of us)o+=`<path d="${u.path}" fill="none" stroke="#1e3a8a" stroke-width="1.2" vector-effect="non-scaling-stroke"/>`;
  o+=`<path d="${s.path}" fill="none" stroke="#111" stroke-width="2.6" vector-effect="non-scaling-stroke"/>`;
  for(const u of us)o+=`<text x="${u.c[0]}" y="${u.c[1]}" class="ml me" font-size="${10*k}">${esc(NM(u.n))}</text>`;
  // 10 km scale bar
  const km=10000/A.mpu,x0=b[0]+8*k,y0=b[1]+b[3]-10*k;
  o+=`<path d="M${x0},${y0}h${km}" stroke="#111" stroke-width="2.5" vector-effect="non-scaling-stroke"/><text x="${x0+km/2}" y="${y0-6*k}" text-anchor="middle" font-size="${9*k}" font-family="sans-serif" fill="#111">10 కి.మీ</text>`;
  o+=compass(b[0]+b[2]-20*k,b[1]+20*k,11*k);
  sv.innerHTML=o}
function grid15(){const m=A.models[cur],el=$('#a15');if(!el)return;
  el.innerHTML=m.seats.map((s,i)=>`<figure class="op1"><figcaption><b>${code(s)} ${esc(s.name)}</b> · <b style="color:${RC[s.res]||'inherit'}">${RL(s.res)}</b></figcaption><svg data-i="${i}" role="img" aria-label="${esc(s.name)}"></svg><div class="o1f">జనాభా <b>${f0(s.p)}</b> (${s.dev>0?'+':''}${f1(s.dev)}%) · SC ${f2(s.scp)}% · ST ${f2(s.stp)}%<br>${s.mandals.length} మండలాలు · ${f0(s.area)} చ.కి.మీ · ఆకారం ${f2(s.pp)}</div></figure>`).join('');
  el.querySelectorAll('svg').forEach(sv=>seatSVG(sv,m.seats[+sv.dataset.i]));G15W=el.clientWidth}
let G15W=0;
function info(){
  const m=A.models[cur],n=t=>m.seats.filter(s=>s.res==t).length;
  $('#akpi').innerHTML=`<div><small>కూర్పు కోడ్</small><b>${m.code}</b></div><div><small>సంభావ్యత</small><b>${f1(m.share)}%</b></div><div><small>SC సీట్లు</small><b>${n('SC')}</b></div><div><small>ST సీట్లు</small><b>${n('ST')}${n('ST?')?' +'+n('ST?')+'?':''}</b></div><div><small>జనరల్</small><b>${n('GEN')+n('GEN?')}</b></div>`;
  const by={};m.seats.forEach((s,i)=>(by[s.d]=by[s.d]||[]).push([s,i]));
  let h='';
  for(const d in by){h+=`<tr class="dh"><td colspan="7"><b style="color:${A.dcol[d]}">${DT[d]} జిల్లా</b> · ${by[d].length} సీట్లు · సీటు సగటు జనాభా ${f0(m.avg[d])} · ఈ జిల్లా కూర్పు ${m.lcode[d]} (${f1(m.dsh[d])}% సందర్భాల్లో గెలిచింది)</td></tr>`;
    for(const [s,i] of by[d]){const c=RC[s.res]||'inherit';
      h+=`<tr class="${sel===i?'on':''}" data-i="${i}"><td><b>${code(s)}</b> ${esc(s.name)}</td><td><b style="color:${c}">${RL(s.res)}</b><br><small class="mut">${esc(s.how)}</small></td><td class="n">${f0(s.p)}</td><td class="n">${s.dev>0?'+':''}${f1(s.dev)}%</td><td class="n">${f2(s.scp)}%</td><td class="n">${f2(s.stp)}%</td><td>${s.mandals.map(NM).map(esc).join(', ')}</td></tr>`}}
  $('#atab tbody').innerHTML=h;
  $('#apc').innerHTML=`<p><b>ఆదిలాబాద్ + ఆసిఫాబాద్ (7 సీట్లు) పార్లమెంటు:</b> జనాభా ${f0(A.adbpc.p)}, ST ${f2(A.adbpc.st/A.adbpc.p*100)}%, SC ${f2(A.adbpc.sc/A.adbpc.p*100)}%. ఈ 7 సీట్లు ఏ కూర్పులోనైనా ఇవే, కాబట్టి ఈ శాతాలు పది కూర్పుల్లో మారవు.</p>
  <p><b>నిర్మల్ 4 + మంచిర్యాల 3 పార్లమెంటు (ఈ కూర్పులో):</b> ${m.pc.names.map(esc).join(', ')}. జనాభా ${f0(m.pc.p)}, SC ${f2(m.pc.scp)}%, ST ${f2(m.pc.stp)}%. బయటకు వెళ్లే మంచిర్యాల సీటు: <b>${esc(m.pc.out)}</b> (${m.pc.out_m.map(esc).join(', ')}), ఇది పక్క పార్లమెంటు (పెద్దపల్లి వైపు)లో కలుస్తుంది.</p>`;
  document.querySelectorAll('#apick button').forEach((b,j)=>b.setAttribute('aria-pressed',j===cur));
  seatInfo();grid15();
}
function seatInfo(){
  const m=A.models[cur],el=$('#aseat');
  if(sel===null){el.innerHTML='<span class="mut">మ్యాప్‌లో లేదా పట్టికలో ఏ సీటునైనా తాకితే, దాని రిజర్వేషన్ ఎందుకు అలా వచ్చిందో ఇక్కడ కనిపిస్తుంది.</span>';return}
  const s=m.seats[sel];
  el.innerHTML=`<b>${code(s)} ${esc(s.name)} (${DT[s.d]})</b>: <b style="color:${RC[s.res]||'inherit'}">${RL(s.res)}</b> (${esc(s.how)}). ${esc(s.why||'')}<br>జనాభా ${f0(s.p)} = జిల్లా సగటు ${f0(m.avg[s.d])} కంటే ${s.dev>0?'+':''}${f1(s.dev)}%. SC ${f0(s.sc)} (${f2(s.scp)}%), ST ${f0(s.st)} (${f2(s.stp)}%).<br><small>మండలాలు: ${s.mandals.map(NM).map(esc).join(', ')}</small>`;
}
function go(j){cur=(j+A.models.length)%A.models.length;sel=null;draw();info()}
$('#apick').innerHTML=A.models.map((m,j)=>`<button data-j="${j}">${m.code}<br><small>${f1(m.share)}%</small></button>`).join('');
$('#apick').onclick=e=>{const b=e.target.closest('button');if(b)go(+b.dataset.j)};
$('#aprev').onclick=()=>go(cur-1);$('#anext').onclick=()=>go(cur+1);
const pick=i=>{sel=sel===i?null:i;draw();info()};
svg.addEventListener('click',e=>{const t=e.target.closest('.as');if(t)pick(+t.dataset.i)});
$('#atab').addEventListener('click',e=>{const t=e.target.closest('tr[data-i]');if(t){pick(+t.dataset.i);$('#amapbox').scrollIntoView({behavior:'smooth',block:'nearest'})}});
const setZ=z=>{zoom=Math.max(1,Math.min(4,z));svg.style.width=(zoom*100)+'%';draw()};
$('#azin').onclick=()=>setZ(zoom*1.5);$('#azout').onclick=()=>setZ(zoom/1.5);$('#anm').onchange=draw;
$('#atop').textContent=`పది కూర్పులు కలిపి ${f1(A.top)}% సందర్భాల్లో గెలిచాయి (మొత్తం ${A.ncombo} రకాల కూర్పులు గెలిచాయి).`;
new ResizeObserver(()=>draw()).observe(svg);

// ---------- one seat across the 10 models ----------
const ANCH={'Adilabad':'Adilabad Urban','Adilabad Rural':'Adilabad Rural','Mavala':'Mavala','Boath':'Boath','Utnoor':'Utnur','Asifabad':'Asifabad','Kagaznagar':'Kagaznagar','Sirpur':'Sirpur T','Bellampalli':'Bellampalle','Chennur':'Chennur','Luxettipet':'Luxettipet','Mancherial':'Mancherial','Bhainsa':'Bhainsa','Khanapur':'Khanapur','Mudhole':'Mudhole','Nirmal':'Nirmal','Sarangapur':'Sarangapur'};
const SNT={Adilabad:'ఆదిలాబాద్','Adilabad Rural':'ఆదిలాబాద్ రూరల్',Mavala:'మావల',Boath:'బోథ్',Utnoor:'ఉట్నూర్',Asifabad:'ఆసిఫాబాద్',Kagaznagar:'కాగజ్‌నగర్',Sirpur:'సిర్పూర్',Bellampalli:'బెల్లంపల్లి',Chennur:'చెన్నూర్',Luxettipet:'లక్సెట్టిపేట',Mancherial:'మంచిర్యాల',Bhainsa:'భైంసా',Khanapur:'ఖానాపూర్',Mudhole:'ముధోల్',Nirmal:'నిర్మల్',Sarangapur:'సారంగాపూర్'};
const MERGE={'Adilabad Rural':'Adilabad','Mavala':'Adilabad','Bhainsa':'Nirmal','Sarangapur':'Nirmal'};
const REST={Adilabad:['ఆదిలాబాద్ రూరల్ / మావల సీటు',['Adilabad Rural','Mavala']],Nirmal:['భైంసా / సారంగాపూర్ సీటు',['Bhainsa','Sarangapur']]};
const SEATS=[];{const seen=new Set();for(const d of ['Adilabad','Asifabad','Mancherial','Nirmal'])for(const m of A.models)for(const s of m.seats)if(s.d===d){const key=MERGE[s.name]?'rest:'+d:'seat:'+s.name;if(!seen.has(key)){seen.add(key);SEATS.push({d,key,lab:MERGE[s.name]?REST[d][0]:(SNT[s.name]||s.name)})}}}
const UD={};A.units.forEach(u=>UD[u.n]=u);
function bbox(p){const n=p.match(/-?\d+(\.\d+)?/g).map(Number);let a=[1e9,1e9,-1e9,-1e9];for(let i=0;i<n.length;i+=2){a[0]=Math.min(a[0],n[i]);a[1]=Math.min(a[1],n[i+1]);a[2]=Math.max(a[2],n[i]);a[3]=Math.max(a[3],n[i+1])}return a}
const BB=new Map();const bb=p=>{if(!BB.has(p))BB.set(p,bbox(p));return BB.get(p)};
function versions(v){ // v = 'seat:Name' or 'mandal:Name'
  const [kind,key]=v.split(/:(.*)/s);
  return A.models.map(m=>{let s,note='';
    if(kind==='seat'){s=m.seats.find(x=>x.name===key);if(!s){s=m.seats.find(x=>x.mandals.includes(ANCH[key]));note=`ఈ కూర్పులో ఈ సీటు పేరు “${s.name}” (${NM(ANCH[key])} మండలం ఉన్న సీటు)`}}
    else if(kind==='rest')s=m.seats.find(x=>REST[key][1].includes(x.name));
    else s=m.seats.find(x=>x.mandals.includes(key));
    return {m,s,note}})}
let oneSel='seat:Boath';
function oneDraw(){
  const V=versions(oneSel),keys=V.map(x=>[...x.s.mandals].sort().join('|'));
  const kinds=[];keys.forEach((k,i)=>{let g=kinds.find(x=>x.k===k);if(!g)kinds.push(g={k,idx:[],share:0});g.idx.push(i);g.share+=V[i].m.share});
  const LET='ABCDEFGHIJ';
  // common frame for all 10 panels: union of all versions, padded
  let b=[1e9,1e9,-1e9,-1e9];V.forEach(x=>{const q=bb(x.s.path);b=[Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[2]),Math.max(b[3],q[3])]});
  const w0=b[2]-b[0],h0=b[3]-b[1],pd=Math.max(w0,h0)*.07;b=[b[0]-pd,b[1]-pd,b[2]+pd,b[3]+pd];
  let w=b[2]-b[0],h=b[3]-b[1];if(w<h*1.15){const e=(h*1.15-w)/2;b[0]-=e;b[2]+=e;w=h*1.15}
  const vb=`${b[0]} ${b[1]} ${w} ${h}`;
  // summary
  const tot=A.models.reduce((a,m)=>a+m.share,0),cnt={};V.forEach(x=>x.s.mandals.forEach(n=>{cnt[n]=cnt[n]||{c:0,sh:0};cnt[n].c++;cnt[n].sh+=x.m.share}));
  const ms=Object.entries(cnt).sort((a,b)=>b[1].c-a[1].c||a[0].localeCompare(b[0]));
  const name=oneSel.startsWith('seat:')?(SNT[oneSel.slice(5)]||oneSel.slice(5))+' సీటు':oneSel.startsWith('rest:')?REST[oneSel.slice(5)][0]:NM(oneSel.slice(7))+' మండలం ఉన్న సీటు';
  $('#osum').innerHTML=`<h3>${esc(name)}: పది కూర్పుల్లో <b>${kinds.length}</b> రకాలుగా ఏర్పడింది</h3>
  <p class="mut" style="margin:4px 0 8px">ప్రతి మండలం ఈ సీటులో ఎన్ని కూర్పుల్లో ఉంది (బార్ = 10 లో ఎన్ని):</p>
  ${ms.map(([n,o])=>`<div class="bar"><span>${esc(NM(n))}</span><i style="width:${o.c*10}%;background:${o.c===10?'#15803d':'#ea6a0c'}"></i><em>${o.c}/10</em></div>`).join('')}
  <p class="mut" style="font-size:13px;margin-top:6px">ఆకుపచ్చ = పది కూర్పుల్లోనూ ఈ సీటులోనే ఉండే మండలం (స్థిరం). నారింజ = కొన్ని కూర్పుల్లోనే (మారే మండలం).</p>`;
  // panels
  let h1='';
  V.forEach((x,i)=>{const s=x.s,g=kinds.findIndex(k=>k.idx.includes(i)),c=RC[s.res]||'#222';
    h1+=`<figure class="op1"><figcaption><b>${x.m.code}</b> <span class="mut">(${f1(x.m.share)}%)</span> · రకం ${LET[g]}<br><b style="color:${c}">${RL(s.res)}</b> · ${code(s)} ${esc(s.name)}</figcaption>
    <svg viewBox="${vb}" data-i="${i}" role="img" aria-label="${x.m.code} లో ఈ సీటు"></svg>
    <div class="o1f">జనాభా <b>${f0(s.p)}</b> (${s.dev>0?'+':''}${f1(s.dev)}%) · SC ${f2(s.scp)}% · ST ${f2(s.stp)}%<br>వైశాల్యం ${f0(s.area)} చ.కి.మీ · ఆకారం ${f2(s.pp)}${x.note?`<br><small class="mut">${esc(x.note)}</small>`:''}</div></figure>`});
  $('#ogrid').innerHTML=h1;
  OL={V,b,w,h,cnt:Object.fromEntries(Object.entries(cnt).map(([n,o])=>[n,o.c]))};panels();
  // variants table
  $('#otab tbody').innerHTML=kinds.map((k,j)=>{const s=V[k.idx[0]].s;const base=new Set(V[kinds[0].idx[0]].s.mandals);
    return `<tr><td><b>రకం ${LET[j]}</b></td><td>${k.idx.map(i=>V[i].m.code).join(', ')}</td><td class="n">${f1(k.share)}%</td><td class="n">${f0(s.p)}</td><td><b style="color:${RC[s.res]||'inherit'}">${RL(s.res)}</b></td><td class="n">${f2(s.scp)}% / ${f2(s.stp)}%</td><td>${s.mandals.map(n=>j&&!base.has(n)?`<b class="warn">${esc(NM(n))}</b>`:esc(NM(n))).join(', ')}</td></tr>`}).join('');
}
let OL=null,OW=0;function panels(){if(!OL)return;OW=$('#ogrid').clientWidth;document.querySelectorAll('#ogrid svg').forEach(sv=>panel(sv,OL.V[+sv.dataset.i],OL.b,OL.w,OL.h))}
function panel(sv,x,b,w,h){
  const m=x.m,s=x.s,px=(sv.clientWidth||300)/w,k=1/px,inS=new Set(s.mandals);
  const C10=OL.cnt||{};
  let o=`<rect x="${b[0]}" y="${b[1]}" width="${w}" height="${h}" fill="#fff"/>`;
  // faint district outline for orientation only
  o+=`<path d="${A.dists[s.d]}" fill="none" stroke="${A.dcol[s.d]}" stroke-width="1.5" stroke-opacity=".45" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`;
  const us=A.units.filter(u=>inS.has(u.n));
  for(const u of us){const st=(C10[u.n]||0)===10;o+=`<path d="${u.path}" fill="${st?'#9fd3a8':'#fdba74'}" stroke="#fff" stroke-width="0" />`}
  for(const u of us)o+=`<path d="${u.path}" fill="none" stroke="#1e3a8a" stroke-width="1.3" vector-effect="non-scaling-stroke"/>`;
  o+=`<path d="${s.path}" fill="none" stroke="#111" stroke-width="2.8" vector-effect="non-scaling-stroke"/>`;
  for(const u of us)o+=`<text x="${u.c[0]}" y="${u.c[1]}" class="ml me" font-size="${10.5*k}">${esc(NM(u.n))}</text>`;
  o+=compass(b[0]+w-20*k,b[1]+20*k,11*k);
  sv.innerHTML=o;
}
const osel=$('#osel');
osel.innerHTML='<optgroup label="సీటు పేరుతో">'+SEATS.map(x=>`<option value="${esc(x.key)}">${esc(x.lab)} (${DT[x.d]})</option>`).join('')+'</optgroup><optgroup label="మండలం ఉన్న సీటు">'+A.units.map(u=>u.n).sort().map(n=>`<option value="mandal:${esc(n)}">${esc(NM(n))} మండలం</option>`).join('')+'</optgroup>';
osel.value=oneSel;osel.onchange=()=>{oneSel=osel.value;try{localStorage.setItem('adbOne',oneSel)}catch(e){}oneDraw()};
try{const v=localStorage.getItem('adbOne');if(v&&[...osel.options].some(o=>o.value===v)){oneSel=v;osel.value=v}}catch(e){}
const g15=new ResizeObserver(()=>{const el=$('#a15');if(el&&!$('#adbm').hidden&&el.clientWidth!==G15W)grid15()});g15.observe($('#a15'));
const ogr=new ResizeObserver(()=>{if(!$('#aone').hidden&&$('#ogrid').clientWidth!==OW)panels()});ogr.observe($('#ogrid'));
// tabs
const tabs=document.querySelectorAll('#tabs button');
function tab(t){tabs.forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));$('#adbm').hidden=t!=='m';$('#aone').hidden=t!=='o';if(t==='o')oneDraw();document.querySelectorAll('.drawui').forEach(x=>x.hidden=t!=='d');window.dispatchEvent(new Event('resize'));try{localStorage.setItem('adbTab',t)}catch(e){}}
tabs.forEach(b=>b.onclick=()=>tab(b.dataset.t));
let t0='m';try{t0=localStorage.getItem('adbTab')||'m'}catch(e){}
if(location.hash==='#one-seat')t0='o';
tab(t0);go(0);
})();
