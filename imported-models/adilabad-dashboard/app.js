{
const C=makeCore(DATA),U=C.U;
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f2=n=>(Math.round(n*100)/100).toFixed(2),f0=n=>Math.round(n).toLocaleString('en-IN'),f1=n=>(Math.round(n*10)/10).toFixed(1),sg=n=>(n>=0?'+':'')+f1(n);
const DT={Adilabad:'ఆదిలాబాద్',Asifabad:'ఆసిఫాబాద్',Mancherial:'మంచిర్యాల',Nirmal:'నిర్మల్',E:'ఉమ్మడి ఆదిలాబాద్'};
const DCOL={Adilabad:'#7c3aed',Asifabad:'#0e7490',Mancherial:'#c2410c',Nirmal:'#be123c'};
const SCOL=['#fde68a','#bfdbfe','#bbf7d0','#fecaca','#ddd6fe','#fed7aa','#a5f3fc','#f5d0fe','#d9f99d','#fbcfe8','#c7d2fe','#99f6e4','#fef08a','#e9d5ff','#fecdd3','#bae6fd'];
const NM=n=>({'Nirmal':'Nirmal Town','Nirmal Rural W':'Nirmal Rural (పడమర)','Nirmal Rural E':'Nirmal Rural (తూర్పు)'}[n]||n);
const BASES={E179:'179 • ఉమ్మడి జిల్లా ఒకే యూనిట్',D179:'179 • 33 జిల్లాల లోపలే',D182:'182 • 33 జిల్లాల లోపలే'};
// reservation quotas  [sure, possible]
const QST={E179:{E:[2,1]},D179:{Adilabad:[2,0],Asifabad:[1,0],Nirmal:[0,1],Mancherial:[0,0]},D182:{Adilabad:[2,0],Asifabad:[1,1],Nirmal:[0,1],Mancherial:[0,0]}};
const QSC={E179:{E:[2,1]},D179:{Adilabad:[0,1],Asifabad:[0,0],Nirmal:[1,0],Mancherial:[1,0]},D182:{Adilabad:[0,1],Asifabad:[0,0],Nirmal:[1,0],Mancherial:[1,0]}};
const RIV={E:{st:[['భద్రాద్రి–ఖమ్మం',31.8],['మహబూబాబాద్–ములుగు–వరంగల్',30.9]],sc:[['నాగర్‌కర్నూల్–గద్వాల్',20.7],['పెద్దపల్లి–జయశంకర్',20.4],['జనగాం–హనుమకొండ',20.1],['ఖమ్మం',19.9]]},
 D:{st:[['భద్రాచలం–కొత్తగూడెం',35.1],['మహబూబాబాద్',28.1]],sc:[['పెద్దపల్లి',21.0],['ఖమ్మం',19.9],['నాగర్‌కర్నూల్',19.2],['వరంగల్',19.05],['భువనగిరి',19.02]]}};
const GOD=new Set(['Basar','Lokeshwaram','Dilawarpur','Sarangapur','Soan','Laxmanchanda','Mamda','Khanapur','Kaddampeddur','Dasturabad','Jannaram','Dandepalle','Luxettipet','Hajipur','Mancherial','Naspur','Jaipur','Chennur','Kotapalle','Bheemaram'].map(n=>C.IDX[n]));
const J3=['Bhoraj','Jainad','Sathnala'],B2=['Boath','Sonala'];
const EAST7=[['Bellampalle','Asifabad','Rebbena','Tandur'],['Kouthala','Chintalamanepally','Bejjur','Sirpur T','Dahegaon','Vemanpalle','Penchikalpet'],['Wankidi','Jainoor','Kasipet','Kerameri','Tiryani','Sirpur U','Lingapur'],['Kagaznagar','Kotapalle','Nennel','Kannepalli','Bheemini'],['Naspur','Chennur','Jaipur','Bheemaram'],['Jannaram','Luxettipet','Dandepalle','Hajipur'],['Mandamarri','Mancherial']];
const V3=[['Adilabad Urban',...J3,'Adilabad Rural'],['Mavala','Inderavelly','Talamadugu','Gudihathnur','Bazarhathnoor','Bheempoor','Tamsi'],['Utnur','Bela','Kaddampeddur','Narnoor','Gadiguda','Dasturabad'],[...B2,'Khanapur','Ichoda','Neradigonda','Sirikonda','Pembi']];
const KST=[['Adilabad Urban','Adilabad Rural','Inderavelly'],[...J3,'Bela','Talamadugu','Bazarhathnoor','Bheempoor','Gadiguda','Tamsi'],[...B2,'Ichoda','Mavala','Gudihathnur','Neradigonda','Sirikonda'],['Utnur','Khanapur','Kaddampeddur','Narnoor','Dasturabad','Pembi']];
const BH=['Bhainsa','Kubeer','Tanoor','Kuntala'];
const NIR1=[['Nirmal Rural W','Sarangapur','Dilawarpur','Narsapur G','Lokeshwaram','Mudhole','Basar'],BH,['Nirmal','Nirmal Rural E','Soan','Laxmanchanda','Mamda']];
const NIR3=[['Nirmal Rural W','Nirmal Rural E','Sarangapur','Narsapur G','Lokeshwaram','Mudhole','Basar'],BH,['Nirmal','Dilawarpur','Soan','Laxmanchanda','Mamda']];
const ADBNW=[['Nirmal Rural W','Nirmal Rural E','Sarangapur','Mudhole','Lokeshwaram','Narsapur G','Basar'],['Adilabad Urban','Mavala','Talamadugu','Tamsi'],[...J3,'Adilabad Rural','Bela','Narnoor','Bheempoor','Gadiguda'],['Utnur','Inderavelly','Kaddampeddur','Gudihathnur','Sirikonda','Dasturabad'],[...B2,'Khanapur','Ichoda','Neradigonda','Bazarhathnoor','Pembi'],BH,['Nirmal','Mamda','Laxmanchanda','Soan','Dilawarpur']];
const D331=[['Nirmal Rural W','Dilawarpur','Narsapur G','Kuntala','Bhainsa'],['Mudhole','Basar','Kubeer','Tanoor','Lokeshwaram'],['Khanapur','Kaddampeddur','Dasturabad','Pembi','Mamda','Laxmanchanda'],['Nirmal','Nirmal Rural E','Sarangapur','Soan'],['Adilabad Urban','Mavala','Talamadugu'],[...J3,'Adilabad Rural','Bela','Bheempoor','Gadiguda','Tamsi'],[...B2,'Ichoda','Neradigonda','Bazarhathnoor','Sirikonda'],['Utnur','Inderavelly','Gudihathnur','Narnoor'],['Asifabad','Wankidi','Jainoor','Kerameri','Sirpur U','Lingapur'],['Kagaznagar','Rebbena','Tiryani'],['Kouthala','Chintalamanepally','Bejjur','Sirpur T','Dahegaon','Penchikalpet'],['Jannaram','Luxettipet','Dandepalle','Hajipur'],['Bellampalle','Tandur','Kasipet','Kannepalli','Vemanpalle','Bheemini'],['Mandamarri','Mancherial','Nennel'],['Naspur','Chennur','Jaipur','Kotapalle','Bheemaram']];
const D332=[['Nirmal Rural W','Dilawarpur','Narsapur G','Kuntala','Kubeer','Tanoor'],['Mudhole','Basar','Bhainsa','Lokeshwaram'],...D331.slice(2)];
const PRESETS=[['ADB179-01','E179',[...NIR1,...V3,...EAST7]],['ADB179-02 (ఖానాపూర్ ST)','E179',[...NIR1,...KST,...EAST7]],['ADB179-03','E179',[...NIR3,...KST,...EAST7]],['ADBN-02','E179',[...ADBNW,...EAST7]],['D33-01','D179',D331],['D33-02','D179',D332]];
// ---------- state
let S={up:{},basis:'E179',tol:0.10,cur:new Set(),locked:[],searches:null,pick:{},sort:'nat',f:{adj:true,adj3:false,gen:false,road:false},page:{},view:'build',pc:null,pcList:null,pcPage:0,zoom:1,names:true,cap:5000};
let RG=C.regions(S.basis,S.tol);
const regOf=i=>RG.list.find(r=>r.dists.includes(U[i].d));
// ---------- map
const svg=$('#map');svg.setAttribute('viewBox',`0 0 ${DATA.W} ${DATA.H}`);
function seatOfUnit(){const m=new Map();if(S.view=='plan'&&S.plan)S.plan.seats.forEach((s,k)=>s.u.forEach(i=>m.set(i,k)));else S.locked.forEach((s,k)=>s.forEach(i=>m.set(i,k)));return m}
function draw(){
  const m=seatOfUnit(),plan=S.view=='plan'&&S.plan;
  const pcOf=plan&&S.pc?new Map():null;if(pcOf)S.pc.groups.forEach((g,k)=>g.forEach(si=>plan.seats[si].u.forEach(i=>pcOf.set(i,k))));
  let h='';
  U.forEach((u,i)=>{let fill='#ffffff';if(m.has(i))fill=SCOL[m.get(i)%SCOL.length];if(!plan&&S.cur.has(i))fill='#f97316';
    h+=`<path d="${u.path}" fill="${fill}" class="u" data-i="${i}" stroke="#3b82f6" stroke-width="0.7" vector-effect="non-scaling-stroke"/>`});
  for(const d of C.DIST)h+=`<path d="${DATA.dist[d]}" fill="none" stroke="${DCOL[d]}" stroke-width="5" stroke-opacity=".55" stroke-dasharray="10 6" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
  if(pcOf)DATA.adj.forEach(e=>{if(pcOf.get(e[0])!==pcOf.get(e[1])&&e[6])h+=`<path d="${e[6]}" fill="none" stroke="#dc2626" stroke-width="7" stroke-linecap="round" vector-effect="non-scaling-stroke" pointer-events="none"/>`});
  DATA.adj.forEach(e=>{const a=m.get(e[0]),b=m.get(e[1]);if((a!==undefined||b!==undefined)&&a!==b&&e[6])h+=`<path d="${e[6]}" fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round" vector-effect="non-scaling-stroke" pointer-events="none"/>`});
  h+=`<path d="${DATA.outline}" fill="none" stroke="#111" stroke-width="2.4" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
  const px=svg.clientWidth/DATA.W||0.4,fs=Math.max(9,10.5/px*0.85);
  if(S.names&&px>0.55)U.forEach(u=>{h+=`<text x="${u.cx}" y="${u.cy}" font-size="${Math.min(fs,22)}" class="lb">${esc(NM(u.n).replace(' (పడమర)',' W').replace(' (తూర్పు)',' E'))}</text>`});
  if(plan)plan.seats.forEach((s,k)=>{const big=s.u.slice().sort((a,b)=>U[b].area-U[a].area)[0],u=U[big],r=plan.res[k].r;
    h+=`<g pointer-events="none"><circle cx="${u.cx}" cy="${u.cy-fs*1.4}" r="${fs*1.15}" fill="#111"/><text x="${u.cx}" y="${u.cy-fs*1.4+fs*0.4}" font-size="${fs*1.1}" class="sn">${k+1}</text>${r?`<text x="${u.cx}" y="${u.cy-fs*2.9}" font-size="${fs*1.0}" class="rs">${esc(r)}</text>`:''}</g>`});
  svg.innerHTML=h;
}
svg.addEventListener('click',ev=>{const t=ev.target.closest('.u');if(!t)return;const i=+t.dataset.i;
  if(S.view=='plan'){S.view='build';}
  if(S.locked.some(s=>s.has(i))){info(i,'ఈ మండలం ఇప్పటికే ఖరారైన సీటులో ఉంది. ముందు ఆ సీటును తీసివేయండి.');draw();return}
  S.cur.has(i)?S.cur.delete(i):S.cur.add(i);info(i);renderSel();draw()});
new ResizeObserver(()=>draw()).observe(svg);
function setZoom(z){S.zoom=Math.max(1,Math.min(4,z));svg.style.width=(S.zoom*100)+'%';draw()}
$('#zin').onclick=()=>setZoom(S.zoom*1.5);$('#zout').onclick=()=>setZoom(S.zoom/1.5);
$('#nm').onchange=e=>{S.names=e.target.checked;draw()};
function info(i,msg){const u=U[i];$('#tap').innerHTML=`<b>${esc(NM(u.n))}</b> (${DT[u.d]}) • జనాభా ${f0(u.p)} • SC ${f1(u.sc/u.p*100)}% • ST ${f1(u.st/u.p*100)}% • BJP ఆధిక్యం 2023 ${sg(u.v23[0]-Math.max(u.v23[1],u.v23[2]))}, 2024 ${sg(u.v24[0]-u.v24[1])}${msg?'<br><span class=bad>'+esc(msg)+'</span>':''}`}
// ---------- selection panel
function seatCheck(arr){const st=C.stat(arr),reg=regOf(arr[0]);const out=[];
  const dists=new Set(arr.map(i=>U[i].d));
  if(S.basis!='E179'&&dists.size>1)out.push(['bad','ఒకే జిల్లాలో ఉండాలి (ఈ ఎంపిక జిల్లా గీత దాటుతోంది)']);
  if(st.p<reg.lo)out.push(['bad',`జనాభా తక్కువ: ఇంకా ${f0(reg.lo-st.p)} కావాలి`]);else if(st.p>reg.hi)out.push(['bad',`జనాభా ఎక్కువ: ${f0(st.p-reg.hi)} తగ్గించాలి`]);else out.push(['ok','జనాభా పరిధిలో ఉంది']);
  if(!st.one)out.push(['bad','సీటు ఒకే ముక్కగా లేదు (మ్యాప్‌పై విడివిడిగా ఉంది)']);
  else if(!st.road)out.push(['warn','అన్ని మండలాల మధ్య రోడ్డు లింక్ లేదు']);
  if(arr.includes(C.IDX.Basar)!=arr.includes(C.IDX.Mudhole))out.push(['bad','బాసర, ముధోల్ ఒకే సీటులో ఉండాలి']);
  return{st,reg,out}}
function statLine(st,reg){const dev=(st.p/reg.avg-1)*100,oc=100-st.scp-st.stp;
  return `<div class="kp"><div><small>జనాభా</small><b>${f0(st.p)}</b><small>సగటుతో ${sg(dev)}%</small></div><div><small>SC</small><b>${f1(st.scp)}%</b></div><div><small>ST</small><b>${f1(st.stp)}%</b></div><div><small>OBC+OC</small><b>${f1(oc)}%</b></div><div><small>ముస్లిం</small><b>${f1(st.mup)}%</b></div><div><small>BJP 2023</small><b class="${st.m23>0?'g':'r'}">${sg(st.m23)}</b></div><div><small>BJP 2024</small><b class="${st.m24>0?'g':'r'}">${sg(st.m24)}</b></div></div>`}
function renderSel(){
  const a=[...S.cur];let h='';
  if(!a.length)h='<p class="mut">మ్యాప్‌పై మండలాలను తాకండి. ఎంచుకున్నవి నారింజ రంగులో కనిపిస్తాయి.</p>';
  else{const{st,reg,out}=seatCheck(a);
    h=`<div class="chips">${a.map(i=>`<span>${esc(NM(U[i].n))}</span>`).join('')}</div>${statLine(st,reg)}<p class="rng">అనుమతి: ${f0(reg.lo)} – ${f0(reg.hi)} (${DT[reg.id]} సగటు ${f0(reg.avg)} ±${Math.round(S.tol*100)}%)</p><ul class="chk">${out.map(([c,t])=>`<li class="${c}">${esc(t)}</li>`).join('')}</ul>`}
  $('#sel').innerHTML=h;$('#lock').disabled=!a.length;$('#clr').disabled=!a.length;
  $('#locked').innerHTML=S.locked.length?S.locked.map((s,k)=>{const st=C.stat([...s]);return `<li><i style="background:${SCOL[k%SCOL.length]}"></i><span><b>నా సీటు ${k+1}</b>: ${[...s].map(i=>esc(NM(U[i].n))).join(', ')} <small>(${f0(st.p)}, SC ${f1(st.scp)}%, ST ${f1(st.stp)}%)</small></span><button data-k="${k}" aria-label="తీసివేయి">✕</button></li>`}).join(''):'<li class="mut">ఇంకా ఏ సీటూ ఖరారు చేయలేదు. ఒక్క సీటు ఖరారు చేసినా సరిపోతుంది; మిగతావి కంప్యూటర్ కూర్చుతుంది.</li>';
}
$('#locked').onclick=e=>{const b=e.target.closest('button');if(!b)return;S.locked.splice(+b.dataset.k,1);resetResults();renderSel();draw()};
$('#lock').onclick=()=>{if(!S.cur.size)return;S.locked.push(new Set(S.cur));S.cur.clear();resetResults();renderSel();draw()};
$('#clr').onclick=()=>{S.cur.clear();renderSel();draw()};
$('#reset').onclick=()=>{S.cur.clear();S.locked=[];resetResults();renderSel();draw()};
function setBasis(b){S.basis=b;RG=C.regions(S.basis,S.tol);document.querySelectorAll('#bases button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.b==b));resetResults();renderSel();explain()}
$('#bases').onclick=e=>{const b=e.target.closest('button');if(b)setBasis(b.dataset.b)};
$('#tol').onchange=e=>{S.tol=+e.target.value;RG=C.regions(S.basis,S.tol);resetResults();renderSel();explain()};
$('#cap').onchange=e=>{S.cap=+e.target.value};
$('#preset').onchange=e=>{const p=PRESETS[+e.target.value];if(!p)return;setBasis(p[1]);S.cur.clear();S.locked=p[2].map(ms=>new Set(ms.map(n=>C.IDX[n])));renderSel();draw();e.target.value='';runSearch()};
$('#preset').innerHTML='<option value="">పాత కూర్పు లోడ్ చేయండి…</option>'+PRESETS.map((p,k)=>`<option value="${k}">${p[0]} (${BASES[p[1]]})</option>`).join('');
// ---------- reservation
function reserve(seats,regId){
  const q1=QST[S.basis][regId],q2=QSC[S.basis][regId],n=seats.length,res=seats.map(()=>({r:'',why:''}));
  const bySt=[...Array(n).keys()].sort((a,b)=>seats[b].stp-seats[a].stp);
  const stS=bySt.slice(0,q1[0]),stP=bySt.slice(q1[0],q1[0]+q1[1]);
  const left=[...Array(n).keys()].filter(k=>!stS.includes(k)&&!stP.includes(k)).sort((a,b)=>seats[b].scp-seats[a].scp);
  const scS=left.slice(0,q2[0]),scP=left.slice(q2[0],q2[0]+q2[1]);
  const area=regId=='E'?'ఉమ్మడి జిల్లాలో':DT[regId]+' జిల్లాలో';
  const stCut=seats[bySt[q1[0]+q1[1]]]?.stp,scCut=left[q2[0]+q2[1]]!==undefined?seats[left[q2[0]+q2[1]]].scp:null;
  bySt.forEach((k,r)=>{const s=seats[k];
    if(stS.includes(k))res[k]={r:'ST',why:`ST ${f1(s.stp)}%: ${area} ST శాతంలో ${r+1}వ స్థానం. ఇక్కడ ${q1[0]} ST సీట్లు ఖచ్చితం.`};
    else if(stP.includes(k))res[k]={r:'ST?',why:`ST ${f1(s.stp)}%: ${r+1}వ స్థానం. రాష్ట్ర లెక్కలో అదనపు ST సీటు ఇక్కడికి వస్తే ఇది ST అవుతుంది (అవకాశం).`}});
  left.forEach((k,r)=>{const s=seats[k];
    if(scS.includes(k))res[k]={r:'SC',why:`SC ${f1(s.scp)}%: ST సీట్లు తీసేశాక ${area} SC శాతంలో ${r+1}వ స్థానం. ఇక్కడ ${q2[0]} SC సీట్లు.`};
    else if(scP.includes(k))res[k]={r:'SC?',why:`SC ${f1(s.scp)}%: ${r+1}వ స్థానం. రాష్ట్ర కట్‌ఆఫ్ దగ్గర ఉన్నందున SC అయ్యే అవకాశం ఉంది.`};
    else{const top=[...scS,...scP].map(x=>seats[x].scp),need=top.length?Math.min(...top):null;
      res[k]={r:'',why:q2[0]+q2[1]==0?`జనరల్: ${area} SC సీటు రాదు (SC జనాభా కోటా సరిపోదు).`:`జనరల్: SC ${f1(s.scp)}% (${r+1}వ స్థానం). చివరి SC సీటు ${f1(need)}% కంటే ${f1(need-s.scp)} పాయింట్లు తక్కువ.`}}});
  return res}
// ---------- plans
const KILL=new Set();
function evalRegion(reg,sol){
  const lockedHere=S.locked.filter(s=>reg.dists.includes(U[[...s][0]].d)).map(s=>[...s]);
  const arrs=[...lockedHere,...sol],seats=arrs.map(a=>C.stat(a)),res=reserve(seats,reg.id);
  let sc=0,b23=0,b24=0,noroad=0,cross=0,maxd=0;
  seats.forEach(s=>{const dv=Math.abs(s.p/reg.avg-1)*100;maxd=Math.max(maxd,dv);sc+=dv*0.25+(1-s.pp)*8+(s.road?0:5)+(s.road2?0:1)+(s.nd-1)*4;if(s.m23>0)b23++;if(s.m24>0)b24++;if(!s.road)noroad++;if(s.nd>1)cross++});
  const adjOf=f=>{const ix=res.map((r,k)=>f(r.r)?k:-1).filter(k=>k>=0);for(let a=0;a<ix.length;a++)for(let b=a+1;b<ix.length;b++)if(seatsTouch(seats[ix[a]],seats[ix[b]]))return true;return false};
  const adj=adjOf(r=>r=='SC'),adj3=adjOf(r=>r.startsWith('SC'));
  const lockGen=res.slice(0,lockedHere.length).every(r=>!r.r);
  const key=seats.map(s=>s.k).sort().join('|');
  return{reg,seats,res,score:sc/seats.length,b23,b24,noroad,cross,maxd,scAdj:adj,scAdj3:adj3,lockGen,nl:lockedHere.length,code:code(key)}}
function seatsTouch(a,b){const sb=new Set(b.u);return a.u.some(i=>C.NB[i].some(j=>sb.has(j)))}
function code(k){let h=2166136261;for(let i=0;i<k.length;i++){h^=k.charCodeAt(i);h=Math.imul(h,16777619)}return({E179:'E',D179:'D',D182:'K'}[S.basis])+'-'+(h>>>0).toString(36).toUpperCase().slice(0,5).padStart(5,'0')}
function filtered(reg){const s=S.searches[reg.id];if(!s.ev)s.ev=[];
  if(s.ev.length<s.sols.size){const arr=[...s.sols.values()];for(let i=s.ev.length;i<arr.length;i++)s.ev.push(evalRegion(reg,arr[i]))}
  let L=s.ev.filter(p=>(!S.f.adj||S.basis!='E179'||!p.scAdj)&&(!S.f.adj3||S.basis!='E179'||!p.scAdj3)&&(!S.f.gen||p.lockGen)&&(!S.f.road||p.noroad==0));
  const srt={nat:(a,b)=>a.score-b.score,b24:(a,b)=>b.b24-a.b24||b.b23-a.b23||a.score-b.score,b23:(a,b)=>b.b23-a.b23||b.b24-a.b24||a.score-b.score,eq:(a,b)=>a.maxd-b.maxd}[S.sort];
  return L.sort(srt)}
// ---------- search
let timer=null;
function resetResults(){if(timer)clearTimeout(timer);timer=null;S.searches=null;S.pick={};S.up={};S.plan=null;S.pc=null;S.view='build';$('#res').innerHTML='';$('#plan').innerHTML='';$('#pcs').innerHTML='';$('#prog').textContent='';$('#stop').hidden=true;$('#more').hidden=true}
function runSearch(){
  if(S.cur.size){S.locked.push(new Set(S.cur));S.cur.clear();renderSel()}
  resetResults();
  for(const s of S.locked){const a=[...s];if(S.basis!='E179'&&new Set(a.map(i=>U[i].d)).size>1){$('#prog').innerHTML='<span class=bad>ఖరారు చేసిన సీటు జిల్లా గీత దాటుతోంది. 33 జిల్లాల పద్ధతిలో ఇది కుదరదు. “ఉమ్మడి జిల్లా ఒకే యూనిట్” ఎంచుకోండి లేదా సీటు మార్చండి.</span>';return}}
  S.searches={};let bad='';
  for(const reg of RG.list){const lk=S.locked.filter(s=>reg.dists.includes(U[[...s][0]].d));const used=new Set(lk.flatMap(s=>[...s]));
    const avail=U.map((u,i)=>i).filter(i=>reg.dists.includes(U[i].d)&&!used.has(i)),R=reg.seats-lk.length;
    if(R<0)bad+=`${DT[reg.id]}: ${reg.seats} సీట్లే వస్తాయి, మీరు ${lk.length} ఖరారు చేశారు. `;
    S.searches[reg.id]=new C.Search(reg,avail,R)}
  if(bad){$('#prog').innerHTML='<span class=bad>'+esc(bad)+'</span>';return}
  $('#stop').hidden=false;loop()}
function loop(){let all=true;for(const reg of RG.list){const s=S.searches[reg.id];if(!s.done&&s.sols.size<S.cap){s.step(60/RG.list.length,S.cap);all=all&&(s.done||s.sols.size>=S.cap)}}
  progress();renderRes();
  if(!all)timer=setTimeout(loop,15);else{timer=null;progress();renderRes(true);$('#stop').hidden=true;$('#more').hidden=!RG.list.some(r=>!S.searches[r.id].done)}}
let lastR=0;
function progress(){$('#prog').innerHTML=RG.list.map(r=>{const s=S.searches[r.id];return `${DT[r.id]}: <b>${f0(s.sols.size)}</b> ${s.done?'(సాధ్యమైనవన్నీ దొరికాయి)':timer?'(వెతుకుతోంది…)':'(ఇక్కడ ఆపాం; ఇంకా ఉన్నాయి)'}`}).join(' • ')}
$('#go').onclick=runSearch;
$('#stop').onclick=()=>{if(timer)clearTimeout(timer);timer=null;$('#stop').hidden=true;$('#more').hidden=false;renderRes(true)};
$('#more').onclick=()=>{S.cap*=2;$('#more').hidden=true;$('#stop').hidden=false;loop()};
// ---------- results
function renderRes(force){const now=Date.now();if(!force&&timer&&now-lastR<700)return;lastR=now;
  let h='';
  for(const reg of RG.list){const s=S.searches[reg.id],L=filtered(reg),tot=s.ev.length,pg=S.page[reg.id]||0;
    if(!S.up[reg.id]&&L.length)S.pick[reg.id]=L[0].code;
    h+=`<section class="rg"><h3>${DT[reg.id]} <small>${reg.seats} సీట్లు • ${f0(tot)} కూర్పులు దొరికాయి${tot!=L.length?`, మీ షరతులతో ${f0(L.length)}`:''}</small></h3>`;
    if(!tot){h+=s.done?`<p class="bad">ఈ ఎంపికతో మిగతా మండలాలను ${s.R} సీట్లుగా (ప్రతి సీటు ${f0(reg.lo)}–${f0(reg.hi)}) విభజించడం సాధ్యం కాదు. ఒక మండలం మార్చి చూడండి లేదా అనుమతి ±15% చేయండి.</p>`:'<p class="mut">వెతుకుతోంది…</p>';h+='</section>';continue}
    if(!L.length){h+=`<p class="warn">${f0(tot)} కూర్పులు దొరికాయి కానీ మీరు పెట్టిన షరతులకు ఏదీ సరిపోలేదు. షరతు తీసి చూడండి.</p></section>`;continue}
    h+=summary(reg,L);
    h+=`<div class="opts">${L.slice(pg*12,pg*12+12).map((p,k)=>card(p,pg*12+k)).join('')}</div>`;
    if(L.length>12)h+=`<div class="pg"><button data-r="${reg.id}" data-d="-1" ${pg?'':'disabled'}>← ముందువి</button><span>${pg*12+1}–${Math.min(L.length,pg*12+12)} / ${f0(L.length)}</span><button data-r="${reg.id}" data-d="1" ${pg*12+12<L.length?'':'disabled'}>తర్వాతవి →</button></div>`;
    h+='</section>'}
  $('#res').innerHTML=h;buildPlan()}
function summary(reg,L){
  const hist={};L.forEach(p=>hist[p.b24]=(hist[p.b24]||0)+1);const ks=Object.keys(hist).map(Number).sort((a,b)=>a-b),mx=Math.max(...Object.values(hist));
  let h=`<div class="sum"><p><b>BJP ఆధిక్యం ఉండే సీట్లు (2024 ఓట్లతో), ఎన్ని కూర్పుల్లో:</b></p>${ks.map(k=>`<div class="bar"><span>${k}/${reg.seats} సీట్లు</span><i style="width:${hist[k]/mx*100}%"></i><em>${f0(hist[k])}</em></div>`).join('')}`;
  const nl=L[0].nl;
  for(let k=0;k<nl;k++){const c={};L.forEach(p=>{const r=p.res[k].r||'జనరల్';c[r]=(c[r]||0)+1});
    h+=`<p><b>మీ సీటు “${esc(NM(L[0].seats[k].name))}” రిజర్వేషన్:</b> ${Object.entries(c).map(([r,n])=>`${esc(rl(r))} ${f1(n/L.length*100)}%`).join(' • ')} <small>(దొరికిన కూర్పుల్లో)</small></p>`}
  return h+'</div>'}
const rl=r=>({'ST?':'ST అవకాశం','SC?':'SC అవకాశం'}[r]||r);
function card(p,n){const on=S.pick[p.reg.id]==p.code;
  const rs=p.res.map((r,k)=>r.r?`${k+1}:${rl(r.r)}`:'').filter(Boolean).join(', ');
  return `<button class="op${on?' on':''}" data-r="${p.reg.id}" data-c="${p.code}"><b>${n+1}. ${p.code}</b><span>BJP ఆధిక్యం: 2024లో ${p.b24}, 2023లో ${p.b23} సీట్లు</span><span>గరిష్ఠ జనాభా తేడా ${f1(p.maxd)}% • రోడ్డు లేని సీట్లు ${p.noroad}${S.basis=='E179'?` • జిల్లా దాటే సీట్లు ${p.cross}`:''}</span><span class="mut">${esc(rs)||'రిజర్వేషన్ లేదు'}${p.scAdj?' • SC సీట్లు పక్కపక్కన':p.scAdj3?' • 3వ SC అవకాశం సీటు SC సీటు పక్కన':''}</span></button>`}
$('#res').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.d){S.page[b.dataset.r]=Math.max(0,(S.page[b.dataset.r]||0)+ +b.dataset.d);renderRes(true);return}
  S.pick[b.dataset.r]=b.dataset.c;S.up[b.dataset.r]=1;S.view='plan';S.pc=null;renderRes(true);$('#mapwrap').scrollIntoView({behavior:'smooth',block:'start'})};
document.querySelectorAll('#filters input').forEach(x=>x.onchange=()=>{S.f[x.name]=x.checked;S.page={};S.pick={};S.up={};renderRes(true)});
$('#sort').onchange=e=>{S.sort=e.target.value;S.page={};S.pick={};S.up={};renderRes(true)};
// ---------- combined plan
function buildPlan(){
  const parts=[];for(const reg of RG.list){const s=S.searches&&S.searches[reg.id];if(!s||!s.ev)return clearPlan();const p=s.ev.find(x=>x.code==S.pick[reg.id]);if(!p)return clearPlan();parts.push(p)}
  const seats=[],res=[],regs=[];parts.forEach(p=>{p.seats.forEach((s,k)=>{seats.push(s);res.push(p.res[k]);regs.push(p.reg)})});
  const key=seats.map(s=>s.k).sort().join('|'),cd=parts.length==1?parts[0].code:code(key);
  if(S.plan&&S.plan.code==cd){draw();return}
  S.plan={seats,res,regs,code:cd};S.pc=null;S.pcList=pcOptions(seats);S.pcPage=0;if(S.view!='plan')S.view='plan';renderPlan();draw()}
function clearPlan(){S.plan=null;$('#plan').innerHTML='';$('#pcs').innerHTML=''}
function renderPlan(){const P=S.plan;let b24=0,b23=0;P.seats.forEach(s=>{if(s.m24>0)b24++;if(s.m23>0)b23++});
  const rows=P.seats.map((s,k)=>{const reg=P.regs[k],dev=(s.p/reg.avg-1)*100,r=P.res[k];
    return `<tr><td><i class="sw" style="background:${SCOL[k%SCOL.length]}"></i>${k+1}</td><td><b>${esc(NM(s.name))}</b><br><small>${s.u.map(i=>esc(NM(U[i].n))).join(', ')}</small>${s.one?'':'<br><small class=bad>ఒకే ముక్క కాదు</small>'}${s.road?'':'<br><small class=warn>రోడ్డు లింక్ లేదు</small>'}</td><td class="n">${f0(s.p)}</td><td class="n">${sg(dev)}%</td><td class="n">${f1(s.scp)}</td><td class="n">${f1(s.stp)}</td><td class="n">${f1(100-s.scp-s.stp)}</td><td class="n">${f1(s.mup)}</td><td class="n ${s.m23>0?'g':'r'}">${sg(s.m23)}</td><td class="n ${s.m24>0?'g':'r'}">${sg(s.m24)}</td><td><b>${esc(rl(r.r)||'జనరల్')}</b></td><td><small>${esc(r.why)}</small></td></tr>`}).join('');
  $('#plan').innerHTML=`<div class="ph"><h2>కూర్పు ${P.code}</h2><p>${BASES[S.basis]} • ±${Math.round(S.tol*100)}% • BJP ఆధిక్యం: 2024 ఓట్లతో <b>${b24}/${P.seats.length}</b>, 2023 ఓట్లతో <b>${b23}/${P.seats.length}</b> సీట్లు</p><div class="act"><button id="cp">వివరాలు కాపీ</button><button id="sv">ఈ కూర్పును దాచుకో</button><button id="bk">నా ఎంపికకు తిరిగి</button></div></div>
  <div class="scroll"><table class="stack"><thead><tr><th>#</th><th>సీటు, మండలాలు</th><th>జనాభా</th><th>సగటుతో తేడా</th><th>SC %</th><th>ST %</th><th>OBC+OC %</th><th>ముస్లిం %</th><th>BJP 2023</th><th>BJP 2024</th><th>రిజర్వేషన్</th><th>ఎందుకు</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  $('#cp').onclick=copyPlan;$('#sv').onclick=savePlan;$('#bk').onclick=()=>{S.view='build';draw();$('#mapwrap').scrollIntoView({behavior:'smooth'})};
  renderPC()}
// ---------- parliament
function pcOptions(seats){
  const n=seats.length,adj=seats.map(()=>0);
  for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)if(seatsTouch(seats[a],seats[b])){adj[a]|=1<<b;adj[b]|=1<<a}
  const conn=m=>{if(!m)return false;let seen=m&-m,fr=seen;while(fr){let nx=0;for(let k=0;k<n;k++)if(fr>>k&1)nx|=adj[k];nx&=m&~seen;seen|=nx;fr=nx}return seen==m};
  const pc=m=>{const k=[];for(let i=0;i<n;i++)if(m>>i&1)k.push(i);return k};
  const full=(1<<n)-1,out=[];const subs={6:[],7:[]};
  for(let m=1;m<=full;m++){const c=popc(m);if((c==6||c==7)&&conn(m))subs[c].push(m)}
  if(n==14){for(const a of subs[7])if(a&1){const b=full^a;if(conn(b))out.push([a,b,0])}}
  else{const edge=[];for(let k=0;k<n;k++)if(seats[k].u.some(i=>GOD.has(i)))edge.push(k);
    const Ls=[];edge.forEach(x=>Ls.push(1<<x));edge.forEach((x,i)=>edge.slice(i+1).forEach(y=>Ls.push(1<<x|1<<y)));
    for(const L of Ls){const rest=full^L,low=rest&-rest;
      for(const sz of [6,7])for(const a of subs[sz]){if((a&rest)!=a||!(a&low))continue;const b=rest^a,cb=popc(b);if((cb==6||cb==7)&&conn(b))out.push([a,b,L])}}}
  const R=RIV[S.basis=='E179'?'E':'D'];
  return out.map(([a,b,L])=>{const g=[pc(a),pc(b)],info=g.map(ix=>pcStat(seats,ix));
    const lv=pc(L);let coh=0;const dp={};
    const grp=[...g,lv];grp.forEach((ix,gi)=>ix.forEach(k=>Object.entries(seats[k].ds).forEach(([d,p])=>{dp[d]=dp[d]||[0,0,0];dp[d][gi]+=p})));
    Object.values(dp).forEach(v=>coh+=Math.max(...v));coh/=C.TOT;
    const res=pcReserve(info,R);const bj=info.filter(x=>x.m24>0).length;
    return{groups:g,left:lv,info,res,coh,bj,minm:Math.min(...info.map(x=>x.m24))}}).sort((x,y)=>y.coh-x.coh||y.bj-x.bj||y.minm-x.minm)}
function popc(m){let c=0;while(m){m&=m-1;c++}return c}
function pcStat(seats,ix){let p=0,sc=0,st=0,b23=0,b24=0;const ds={};ix.forEach(k=>{const s=seats[k];p+=s.p;sc+=s.sc;st+=s.st;b23+=s.m23*s.p;b24+=s.m24*s.p;for(const[d,v]of Object.entries(s.ds))ds[d]=(ds[d]||0)+v});
  const nm=Object.entries(ds).sort((a,b)=>b[1]-a[1]).filter(([d,v],i)=>i==0||v/p>0.25).map(([d])=>DT[d]).join('–');
  return{p,scp:sc/p*100,stp:st/p*100,m23:b23/p,m24:b24/p,nm,n:ix.length}}
function pcReserve(info,R){
  const all=[...info.map((x,i)=>({o:i,v:x.stp,s:x.scp})),...R.st.map(([n,v])=>({n,v,s:0}))];
  const st=all.slice().sort((a,b)=>b.v-a.v),stTop=st.slice(0,2),stCut=st[1].v,stNext=st[2].v;
  const rem=[...info.map((x,i)=>({o:i,s:x.scp})).filter(x=>!stTop.some(t=>t.o===x.o)),...R.sc.map(([n,s])=>({n,s}))].sort((a,b)=>b.s-a.s);
  const scCut=rem[3].s,scNext=rem[4]?rem[4].s:0;
  return info.map((x,i)=>{if(stTop.some(t=>t.o===i))return{r:'ST',why:`ST ${f1(x.stp)}%: రాష్ట్రంలో ST శాతంలో మొదటి 2 లో ఉంది (తర్వాతి పోటీ ${f1(stNext)}%).`};
    const top=rem.slice(0,4).some(t=>t.o===i);
    if(top)return{r:'SC',why:`SC ${f1(x.scp)}%: రాష్ట్రంలో SC శాతంలో మొదటి 4 లో ఉంది (5వ స్థానం ${f1(scNext)}%, తేడా ${f1(x.scp-scNext)} పాయింట్లు).`};
    return{r:'',why:`జనరల్: ST ${f1(x.stp)}% (ST కి కనీసం ${f1(stCut)}% పైన కావాలి), SC ${f1(x.scp)}% (SC కి ${f1(scCut)}% పైన కావాలి, తేడా ${f1(scCut-x.scp)}).`}})}
function renderPC(){const L=S.pcList||[];if(!L.length){$('#pcs').innerHTML='<p class="mut">ఈ కూర్పుకు సరిపడే పార్లమెంటు విభజన దొరకలేదు.</p>';return}
  const bjBest=L.reduce((a,b)=>(b.bj>a.bj||(b.bj==a.bj&&b.minm>a.minm))?b:a,L[0]);
  const pg=S.pcPage,show=L.slice(pg*6,pg*6+6);if(!show.includes(bjBest)&&pg==0)show.push(bjBest);
  const P=S.plan;
  $('#pcs').innerHTML=`<p>ఈ అసెంబ్లీ కూర్పుకు <b>${f0(L.length)}</b> విధాలుగా పార్లమెంటు సీట్లు ఏర్పరచవచ్చు${P.seats.length==15?' (15 సీట్లు: 7 + 7, ఒకటి పక్క PCకి; లేదా 6 + 7, రెండు పక్క PCకి)':' (14 సీట్లు: 7 + 7)'}. జిల్లాలను తక్కువగా ముక్కలు చేసేవి ముందు. ఒకదాన్ని తాకితే మ్యాప్‌పై ఎర్ర గీతతో కనిపిస్తుంది.</p>
  <div class="opts">${show.map(o=>{const k=L.indexOf(o),on=S.pc===o;return `<button class="op pc${on?' on':''}" data-k="${k}"><b>PC విధానం ${k+1}${o===bjBest?' • BJP కి ఉత్తమం':''}</b>${o.groups.map((g,gi)=>`<span><b>${esc(o.info[gi].nm)} (${g.length})</b>: సీట్లు ${g.map(x=>x+1).join(', ')} • ST ${f1(o.info[gi].stp)}% • SC ${f1(o.info[gi].scp)}% • <b>${o.res[gi].r||'జనరల్'}</b> • BJP 2024 ${sg(o.info[gi].m24)}, 2023 ${sg(o.info[gi].m23)}</span><span class="mut">${esc(o.res[gi].why)}</span>`).join('')}${o.left.length?`<span class="mut">పక్క PCకి: సీటు ${o.left.map(x=>`${x+1} (${esc(NM(P.seats[x].name))} → ${P.seats[x].ds.Nirmal?'నిజామాబాద్/జగిత్యాల వైపు':'పెద్దపల్లి వైపు'})`).join(', ')}</span>`:''}</button>`}).join('')}</div>
  ${L.length>6?`<div class="pg"><button id="pp" ${pg?'':'disabled'}>← ముందువి</button><span>${pg*6+1}–${Math.min(L.length,pg*6+6)} / ${f0(L.length)}</span><button id="pn" ${pg*6+6<L.length?'':'disabled'}>తర్వాతవి →</button></div>`:''}`;
  $('#pcs').querySelectorAll('.op').forEach(b=>b.onclick=()=>{S.pc=L[+b.dataset.k];S.view='plan';renderPC();draw();$('#mapwrap').scrollIntoView({behavior:'smooth'})});
  if($('#pp')){$('#pp').onclick=()=>{S.pcPage--;renderPC()};$('#pn').onclick=()=>{S.pcPage++;renderPC()}}}
// ---------- copy / save
function planText(){const P=S.plan;let t=`కూర్పు ${P.code} | ${BASES[S.basis]} | ±${Math.round(S.tol*100)}%\n`;
  P.seats.forEach((s,k)=>{t+=`${k+1}. ${NM(s.name)} [${rl(P.res[k].r)||'జనరల్'}] ${f0(s.p)} | SC ${f1(s.scp)}% ST ${f1(s.stp)}% | BJP 2023 ${sg(s.m23)} 2024 ${sg(s.m24)} | ${s.u.map(i=>NM(U[i].n)).join(', ')}\n`});
  if(S.pc)S.pc.groups.forEach((g,gi)=>{t+=`PC ${S.pc.info[gi].nm}: సీట్లు ${g.map(x=>x+1).join(', ')} [${S.pc.res[gi].r||'జనరల్'}] ST ${f1(S.pc.info[gi].stp)}% SC ${f1(S.pc.info[gi].scp)}%\n`});return t}
function copyPlan(){navigator.clipboard.writeText(planText()).then(()=>flash('కాపీ అయింది'),()=>flash('కాపీ కుదరలేదు'))}
function flash(t){const b=$('#cp');if(!b)return;const o=b.textContent;b.textContent=t;setTimeout(()=>b.textContent=o,1500)}
function loadSaved(){try{return JSON.parse(localStorage.getItem('adb-dash-saved')||'[]')}catch(e){return[]}}
function savePlan(){const L=loadSaved();if(L.some(x=>x.code==S.plan.code))return;L.unshift({code:S.plan.code,basis:S.basis,tol:S.tol,seats:S.plan.seats.map(s=>s.u.map(i=>U[i].n))});
  try{localStorage.setItem('adb-dash-saved',JSON.stringify(L.slice(0,40)))}catch(e){}renderSaved()}
function renderSaved(){const L=loadSaved();$('#saved').innerHTML=L.length?L.map((x,k)=>`<li><button data-k="${k}">${esc(x.code)}</button> <small>${esc(BASES[x.basis]||'')}</small> <button class="x" data-d="${k}" aria-label="తొలగించు">✕</button></li>`).join(''):'<li class="mut">ఇంకా ఏదీ దాచుకోలేదు (ఈ ఫోన్/బ్రౌజర్‌లోనే ఉంటాయి).</li>'}
$('#saved').onclick=e=>{const b=e.target.closest('button');if(!b)return;const L=loadSaved();
  if(b.dataset.d!==undefined){L.splice(+b.dataset.d,1);try{localStorage.setItem('adb-dash-saved',JSON.stringify(L))}catch(er){}renderSaved();return}
  const x=L[+b.dataset.k];setBasis(x.basis);S.tol=x.tol;$('#tol').value=String(x.tol);RG=C.regions(S.basis,S.tol);S.cur.clear();S.locked=x.seats.map(ms=>new Set(ms.map(n=>C.IDX[n])));renderSel();draw();runSearch()};
// ---------- explanation
function explain(){const r=RG,sc=C.DIST.reduce((s,d)=>s+C.DSC[d],0),st=C.DIST.reduce((s,d)=>s+C.DST[d],0);
  let h=`<p><b>ఒక సీటుకు సగటు జనాభా:</b> రాష్ట్ర జనాభా ${f0(C.STATE)} ÷ ${r.acs} = <b>${f0(r.avg)}</b>.</p>`;
  if(S.basis=='E179')h+=`<p><b>సీట్ల సంఖ్య:</b> ఉమ్మడి ఆదిలాబాద్ ${f0(C.TOT)} ÷ ${f0(r.avg)} = ${f1(C.TOT/r.avg)} → <b>${r.list[0].seats} సీట్లు</b>. ప్రతి సీటు ${f0(r.list[0].lo)} – ${f0(r.list[0].hi)} మధ్య ఉండాలి. సీట్లు కొత్త జిల్లా గీతలు దాటవచ్చు.</p>
  <p><b>SC సీట్లు:</b> ఉమ్మడి జిల్లా SC జనాభా ${f0(sc)} ÷ ${f0(C.SCPER)} (రాష్ట్రంలో ఒక SC సీటుకు SC జనాభా = 54,08,800 ÷ 28) = ${f2(sc/C.SCPER)} → 2 ఖచ్చితం, 3వది రాష్ట్ర కట్‌ఆఫ్ దగ్గర (“SC అవకాశం”). ST సీట్లు తీసేశాక SC శాతం ఎక్కువున్న సీట్లకు వెళ్తాయి.</p>
  <p><b>ST సీట్లు:</b> ST జనాభా ${f0(st)} ÷ ${f0(C.STPER)} = ${f2(st/C.STPER)} → 2 ఖచ్చితం, 3వది “ST అవకాశం”. ST శాతం ఎక్కువున్న సీట్లకు వెళ్తాయి.</p>`;
  else h+=`<p><b>సీట్ల సంఖ్య (జిల్లా వారీగా):</b> ${r.list.map(g=>`${DT[g.id]} ${f0(C.DPOP[g.id])} ÷ ${f0(r.avg)} = ${f1(C.DPOP[g.id]/r.avg)} → ${g.seats}`).join('; ')}. ప్రతి సీటు ఆ జిల్లా సగటుకు ±${Math.round(S.tol*100)}% లోపల (2008 కమిషన్ లాగా జిల్లా సగటు). సీట్లు జిల్లా గీత దాటవు.</p>
  <p><b>SC సీట్లు:</b> జిల్లా SC జనాభా ÷ ${f0(C.SCPER)}: ${C.DIST.map(d=>`${DT[d]} ${f2(C.DSC[d]/C.SCPER)}`).join(', ')}. రాష్ట్రం మొత్తం 28 SC సీట్లు; భిన్నాల వరుసలో కట్‌ఆఫ్ 0.53. కాబట్టి నిర్మల్ 1, మంచిర్యాల 1; ఆదిలాబాద్ కట్‌ఆఫ్ కింద (అవకాశం), ఆసిఫాబాద్ 0.</p>
  <p><b>ST సీట్లు:</b> ST ఎక్కువగా గుమిగూడిన చోట (రాష్ట్ర అధ్యయనం): ఆదిలాబాద్ 2, ఆసిఫాబాద్ 1; నిర్మల్ కట్‌ఆఫ్ దగ్గర (అవకాశం)${S.basis=='D182'?'; 182లో రాష్ట్రానికి 17 ST సీట్లు కాబట్టి ఆసిఫాబాద్ 2వది కూడా అవకాశం':''}.</p>`;
  h+=`<p><b>పార్లమెంటు రిజర్వేషన్:</b> 26 PCల్లో ST 2, SC 4. మన PC శాతాన్ని రాష్ట్రంలోని ఇతర పోటీ PCల శాతాలతో (రాష్ట్ర అధ్యయనం అంచనాలు: ST ${RIV[S.basis=='E179'?'E':'D'].st.map(x=>x[0]+' '+x[1]).join(', ')}; SC ${RIV[S.basis=='E179'?'E':'D'].sc.map(x=>x[0]+' '+x[1]).join(', ')}) పోల్చి ర్యాంక్ ఇచ్చాం.</p>`;
  $('#why').innerHTML=h}
setBasis('E179');renderSaved();draw();
}
