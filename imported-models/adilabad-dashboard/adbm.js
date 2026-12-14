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
  seatInfo();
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
// tabs
const tabs=document.querySelectorAll('#tabs button');
function tab(t){tabs.forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));$('#adbm').hidden=t!=='m';document.querySelectorAll('.drawui').forEach(x=>x.hidden=t!=='d');window.dispatchEvent(new Event('resize'));try{localStorage.setItem('adbTab',t)}catch(e){}}
tabs.forEach(b=>b.onclick=()=>tab(b.dataset.t));
let t0='m';try{t0=localStorage.getItem('adbTab')||'m'}catch(e){}
tab(t0);go(0);
})();
