// PC editor: pick a plan and a Lok Sabha seat, move mandals between its Assembly seats, see the effect at once.
// DATA = {datasets:{state|adb|nir:{units:[{n,d,p,sc,st,mu?,path,cx,cy}],adj:[[i,j]],muslim}}, plans:[{code,title,ds,acs:[{no,name,d,units,pc,res?}],pcs:[{no,name}],rule}]}
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f0 = n => Math.round(n).toLocaleString('en-IN'), f1 = n => (Math.round(n * 10) / 10).toFixed(1), f2 = n => (Math.round(n * 100) / 100).toFixed(2);
const sg = n => (n >= 0 ? '+' : '') + f1(n);
const COL = ['#fde68a','#bfdbfe','#bbf7d0','#fecaca','#ddd6fe','#fed7aa','#a5f3fc','#f5d0fe','#d9f99d','#fbcfe8','#c7d2fe','#99f6e4','#fef08a','#e9d5ff'];
const RES_TE = {GEN: 'జనరల్', SC: 'SC', ST: 'ST'};

// ---------------------------------------------------------------- model
const DS = {};
for (const [k, d] of Object.entries(DATA.datasets)) {
  const nb = d.units.map(() => []);
  d.adj.forEach(([a, b]) => { nb[a].push(b); nb[b].push(a); });
  d.nb = nb;
  d.units.forEach(u => { // bbox from path
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const m = u.path.match(/-?\d+/g) || [];
    for (let i = 0; i + 1 < m.length; i += 2) { const x = +m[i], y = +m[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    u.bb = [x0, y0, x1, y1];
  });
  DS[k] = d;
}
const S = {plan: null, pc: null, own: null, orig: null, hist: [], sel: null, saved: JSON.parse(localStorage.getItem('pc-editor-moves') || '{}')};

function loadPlan(code) {
  const P = DATA.plans.find(p => p.code === code); S.plan = P; S.ds = DS[P.ds];
  S.orig = new Int32Array(S.ds.units.length).fill(-1);
  P.acs.forEach((a, k) => a.units.forEach(i => S.orig[i] = k));
  S.own = S.orig.slice(); S.hist = []; S.sel = null;
  // baseline (district averages, original reservation)
  const dp = {}, dn = {};
  P.acs.forEach((a, k) => { const p = a.units.reduce((s, i) => s + S.ds.units[i].p, 0); dp[a.d] = (dp[a.d] || 0) + p; dn[a.d] = (dn[a.d] || 0) + 1; });
  S.davg = {}; for (const d in dp) S.davg[d] = dp[d] / dn[d];
  S.quota = {}; P.acs.forEach(a => { if (a.res === 'SC') S.quota[a.d] = (S.quota[a.d] || 0) + 1; });
  const saved = S.saved[code]; if (saved) saved.forEach(([i, k]) => { S.hist.push([i, S.own[i]]); S.own[i] = k; });
  S.base = evaluate(S.orig);
  const pcs = P.pcs.map(p => `<option value="${p.no}">${p.no}. ${esc(p.name)}</option>`).join('');
  $('#pc').innerHTML = pcs; S.pc = P.pcs[0].no;
  const amr = P.acs.find(a => /AMR/.test(a.name)); if (amr) { S.pc = amr.pc; $('#pc').value = S.pc; }
  render();
}

function acStats(own) {
  const P = S.plan, U = S.ds.units, n = P.acs.length;
  const st = P.acs.map(() => ({p: 0, sc: 0, st: 0, mu: 0, u: [], ds: {}}));
  U.forEach((u, i) => { const k = own[i]; if (k < 0) return; const s = st[k]; s.p += u.p; s.sc += u.sc; s.st += u.st; s.mu += u.mu || 0; s.u.push(i); s.ds[u.d] = (s.ds[u.d] || 0) + u.p; });
  return st;
}
function connected(units) {
  if (!units.length) return false;
  const set = new Set(units), seen = new Set([units[0]]), q = [units[0]];
  while (q.length) { const x = q.pop(); for (const y of S.ds.nb[x]) if (set.has(y) && !seen.has(y)) { seen.add(y); q.push(y); } }
  return seen.size === set.size;
}
function avgOf(k) { const R = S.plan.rule; return R.band === 'district' ? S.davg[S.plan.acs[k].d] : R.avg; }
function evaluate(own) {
  const P = S.plan, R = P.rule, st = acStats(own), n = st.length;
  const pct = st.map(s => ({sc: s.p ? s.sc / s.p * 100 : 0, st: s.p ? s.st / s.p * 100 : 0}));
  const res = new Array(n).fill('GEN'), maybe = new Array(n).fill('');
  if (R.sc === 'district_quota') {
    const ord = [...Array(n).keys()].sort((a, b) => pct[b].st - pct[a].st);
    ord.slice(0, R.st_total).forEach(k => res[k] = 'ST');
    const byD = {}; P.acs.forEach((a, k) => (byD[a.d] = byD[a.d] || []).push(k));
    for (const d in byD) { const q = S.quota[d] || 0; byD[d].filter(k => res[k] !== 'ST').sort((a, b) => pct[b].sc - pct[a].sc).slice(0, q).forEach(k => res[k] = 'SC'); }
  } else {
    const ordST = [...Array(n).keys()].sort((a, b) => pct[b].st - pct[a].st);
    ordST.slice(0, R.st[0]).forEach(k => res[k] = 'ST');
    if (R.st[1] > R.st[0]) ordST.slice(R.st[0], R.st[1]).forEach(k => maybe[k] = 'ST');
    const ordSC = [...Array(n).keys()].filter(k => res[k] !== 'ST').sort((a, b) => pct[b].sc - pct[a].sc);
    ordSC.slice(0, R.sc[0]).forEach(k => res[k] = 'SC');
    if (R.sc[1] > R.sc[0]) ordSC.slice(R.sc[0], R.sc[1]).forEach(k => { if (!maybe[k]) maybe[k] = 'SC'; });
  }
  const out = st.map((s, k) => {
    const avg = avgOf(k), dev = s.p ? (s.p / avg - 1) * 100 : -100, tol = R.tol * 100;
    return Object.assign(s, {k, scp: pct[k].sc, stp: pct[k].st, mup: s.p ? s.mu / s.p * 100 : 0, dev, ok: Math.abs(dev) <= tol + 1e-9,
      one: connected(s.u), res: res[k], maybe: maybe[k], multiD: Object.keys(s.ds).length > 1});
  });
  // SC seats touching each other
  if (R.sc_apart) {
    const scs = out.filter(s => s.res === 'SC' || s.maybe === 'SC');
    out.forEach(s => s.scTouch = false);
    for (let a = 0; a < scs.length; a++) for (let b = a + 1; b < scs.length; b++) {
      const B = new Set(scs[b].u);
      if (scs[a].u.some(i => S.ds.nb[i].some(j => B.has(j)))) { scs[a].scTouch = scs[b].scTouch = true; }
    }
  }
  // user rule: Basar always in the same seat as Mudhole
  const U = S.ds.units, bi = U.findIndex(u => u.n === 'Basar');
  if (bi >= 0 && own[bi] >= 0) { const mk = new Set(U.map((u, i) => /^Mudhole/.test(u.n) ? own[i] : -9)); if (!mk.has(own[bi])) out[own[bi]].basar = true; }
  // ranks inside the reservation pool
  const rk = [...out].sort((a, b) => b.scp - a.scp); rk.forEach((s, i) => s.scRank = i + 1);
  const rt = [...out].sort((a, b) => b.stp - a.stp); rt.forEach((s, i) => s.stRank = i + 1);
  return out;
}


// ---------------------------------------------------------------- PC reservation (whole plan)
// state plans: ST PCs = top 2 by ST %, SC PCs = top 4 by SC % among the rest (26 x 9.09% = 2.36 -> 2; 26 x 15.45% = 4.02 -> 4)
// erstwhile Adilabad plans: only 2 of 26 PCs are here; earlier statewide check: PC1 general, PC2 likely SC (no ST PC)
function pcRes(E) {
  const P = S.plan, R = P.rule, out = {};
  P.pcs.forEach(pc => { const ks = P.acs.map((a, k) => a.pc == pc.no ? k : -1).filter(k => k >= 0);
    const p = ks.reduce((s, k) => s + E[k].p, 0), sc = ks.reduce((s, k) => s + E[k].sc, 0), st = ks.reduce((s, k) => s + E[k].st, 0);
    out[pc.no] = {no: pc.no, name: pc.name, n: ks.length, p, scp: sc / p * 100, stp: st / p * 100, res: 'GEN', note: ''}; });
  const L = Object.values(out);
  if (R.pcres === 'rank') {
    const st = [...L].sort((a, b) => b.stp - a.stp); st.slice(0, 2).forEach(x => x.res = 'ST');
    const sc = L.filter(x => x.res !== 'ST').sort((a, b) => b.scp - a.scp); sc.slice(0, 4).forEach(x => x.res = 'SC');
    st.forEach((x, i) => x.stRank = i + 1); [...L].sort((a, b) => b.scp - a.scp).forEach((x, i) => x.scRank = i + 1);
    const cutST = st[1].stp, nxtST = st[2].stp, scs = sc.slice(0, 4), cutSC = scs[3].scp, nxtSC = sc[4].scp;
    L.forEach(x => { if (x.res === 'ST' && x.stp - nxtST < 1) x.note = 'అంచున'; if (x.res === 'SC' && x.scp - nxtSC < 0.5) x.note = 'అంచున';
      if (x.res === 'GEN' && (cutSC - x.scp < 0.5 || cutST - x.stp < 1)) x.note = 'దగ్గరగా ఉంది'; });
  } else if (R.pcres) { for (const k in R.pcres) { out[k].res = R.pcres[k][0]; out[k].note = R.pcres[k][1] || ''; } }
  return out;
}
const RCOL = {ST: '#16a34a', SC: '#2563eb', GEN: '#d1d5db'};
function renderOverview(E) {
  const P = S.plan, U = S.ds.units, PR = pcRes(E); S.PR = PR;
  if (P.pcs.length < 2) { $('#ovwrap').hidden = true; return; }
  $('#ovwrap').hidden = false;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, g = '';
  const pcOf = i => S.own[i] >= 0 ? P.acs[S.own[i]].pc : null;
  U.forEach((u, i) => { const pc = pcOf(i); if (pc == null) return; const b = u.bb; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]);
    const r = PR[pc].res; g += `<path d="${u.path}" data-pc="${pc}" class="ov${pc == S.pc ? ' on' : ''}" style="fill:${RCOL[r]}${pc % 2 ? '' : 'cc'}"/>`; });
  const W = x1 - x0, H = y1 - y0, fs = Math.max(W, H) / 38;
  P.pcs.forEach(pc => { let cx = 0, cy = 0, p = 0; U.forEach((u, i) => { if (pcOf(i) == pc.no) { cx += u.cx * u.p; cy += u.cy * u.p; p += u.p; } });
    if (p) g += `<text x="${cx / p}" y="${cy / p}" class="pcl" style="font-size:${fs}px">${pc.no}</text>`; });
  $('#ov').setAttribute('viewBox', `${x0} ${y0} ${W} ${H}`); $('#ov').innerHTML = g; $('#ov').style.setProperty('--sw', (Math.max(W, H) / 700).toFixed(2));
  const L = Object.values(PR);
  const line = r => L.filter(x => x.res === r).map(x => `<button class="pcb${x.no == S.pc ? ' on' : ''}" data-pc="${x.no}">${x.no}. ${esc(x.name)} <small>${r === 'ST' ? 'ST ' + f1(x.stp) : 'SC ' + f1(x.scp)}%${x.note ? ' • ' + x.note : ''}</small></button>`).join('');
  $('#ovlist').innerHTML = `<div><span class="tag" style="background:${RCOL.ST}">ST పార్లమెంటు</span> ${line('ST') || '<span class="mut">లేదు</span>'}</div>
    <div><span class="tag" style="background:${RCOL.SC}">SC పార్లమెంటు</span> ${line('SC') || '<span class="mut">లేదు</span>'}</div>
    <div><span class="tag gen">జనరల్</span> ${L.filter(x => x.res === 'GEN').map(x => `<button class="pcb g${x.no == S.pc ? ' on' : ''}" data-pc="${x.no}">${x.no}. ${esc(x.name)}${x.note ? ' <small>• ' + x.note + '</small>' : ''}</button>`).join('')}</div>
    <p class="mut">${P.rule.pcres === 'rank' ? 'నియమం: ST శాతం ఎక్కువ ఉన్న 2 పార్లమెంటులు ST; మిగతా వాటిలో SC శాతం ఎక్కువ ఉన్న 4 SC (26 × 9.09% = 2.36 → 2; 26 × 15.45% = 4.02 → 4). "అంచున" = తర్వాతి పార్లమెంటుతో తేడా చాలా తక్కువ.' : 'ఈ ప్లాన్‌లో ఈ ప్రాంతపు 2 పార్లమెంటులే ఉన్నాయి. రాష్ట్ర స్థాయి పోలికతో: PC 1 జనరల్, PC 2 SC అయ్యే అవకాశం (ST పార్లమెంటు ఇక్కడ రాదు: భద్రాద్రి–ఖమ్మం 31.8%, మహబూబాబాద్ వైపు 30.9% ఇంకా ఎక్కువ).'} పార్లమెంటు మీద తాకితే అది ఎంచుకోబడుతుంది.</p>`;
}

// ---------------------------------------------------------------- actions
function move(i, k) { if (S.own[i] === k) return; S.hist.push([i, S.own[i]]); S.own[i] = k; persist(); render(); }
function undo() { const h = S.hist.pop(); if (!h) return; S.own[h[0]] = h[1]; persist(); render(); }
function resetPC() { const ks = new Set(pcACs()); S.ds.units.forEach((u, i) => { if (ks.has(S.orig[i])) S.own[i] = S.orig[i]; }); S.hist = S.hist.filter(([i]) => !ks.has(S.orig[i])); persist(); render(); }
function persist() {
  const moves = []; S.own.forEach((k, i) => { if (k !== S.orig[i]) moves.push([i, k]); });
  if (moves.length) S.saved[S.plan.code] = moves; else delete S.saved[S.plan.code];
  try { localStorage.setItem('pc-editor-moves', JSON.stringify(S.saved)); } catch (e) {}
}
const pcACs = () => S.plan.acs.map((a, k) => a.pc == S.pc ? k : -1).filter(k => k >= 0);

// ---------------------------------------------------------------- render
function render() {
  const P = S.plan, U = S.ds.units, ks = pcACs(), kset = new Set(ks);
  const E = evaluate(S.own); S.E = E; renderOverview(E);
  const col = {}; ks.forEach((k, j) => col[k] = COL[j % COL.length]);
  // units of this PC (by original or current owner) + grey neighbours
  const mine = []; U.forEach((u, i) => { if (kset.has(S.own[i]) || kset.has(S.orig[i])) mine.push(i); });
  const ctx = new Set(); mine.forEach(i => S.ds.nb[i].forEach(j => { if (!kset.has(S.own[j])) ctx.add(j); }));
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  mine.forEach(i => { const b = U[i].bb; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); });
  const pad = Math.max(x1 - x0, y1 - y0) * 0.04; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
  const W = x1 - x0, H = y1 - y0, fs = Math.max(W, H) / 60;
  let g = '';
  ctx.forEach(i => g += `<path d="${U[i].path}" class="ctx"/>`);
  mine.forEach(i => {
    const k = S.own[i], moved = k !== S.orig[i];
    g += `<path d="${U[i].path}" data-i="${i}" class="u${moved ? ' mv' : ''}${S.sel === i ? ' sel' : ''}" style="fill:${kset.has(k) ? col[k] : '#e5e7eb'}"><title>${esc(U[i].n)}</title></path>`;
  });
  // AC labels at population-weighted centre
  ks.forEach(k => { const s = E[k]; if (!s.p) return; let cx = 0, cy = 0; s.u.forEach(i => { cx += U[i].cx * U[i].p; cy += U[i].cy * U[i].p; });
    g += `<text x="${cx / s.p}" y="${cy / s.p}" class="acl" style="font-size:${fs * 1.8}px">${P.acs[k].no}</text>`; });
  if ($('#names').checked) mine.forEach(i => { const u = U[i]; if (u.p) g += `<text x="${u.cx}" y="${u.cy + fs * 1.6}" class="ul" style="font-size:${fs * 0.75}px">${esc(u.n.length > 18 ? u.n.slice(0, 17) + '…' : u.n)}</text>`; });
  $('#map').setAttribute('viewBox', `${x0} ${y0} ${W} ${H}`); $('#map').innerHTML = g;
  $('#map').style.setProperty('--sw', (Math.max(W, H) / 900).toFixed(2));

  // legend chips
  $('#pc').innerHTML = P.pcs.map(p => `<option value="${p.no}">${p.no}. ${esc(p.name)}${S.PR && S.PR[p.no] && S.PR[p.no].res !== 'GEN' ? ' (' + S.PR[p.no].res + ')' : ''}</option>`).join(''); $('#pc').value = S.pc;
  $('#chips').innerHTML = ks.map(k => `<span class="chip" style="background:${col[k]}"><b>${P.acs[k].no}</b> ${esc(P.acs[k].name)}</span>`).join('');

  // table
  const R = P.rule, mus = S.ds.muslim;
  const avgTxt = R.band === 'district' ? 'జిల్లా సగటు' : (R.avg === 709418 / 4 ? 'నిర్మల్ జిల్లా సగటు 1,77,354' : 'రాష్ట్ర సగటు 1,95,551');
  let t = `<table><thead><tr><th>సీటు</th><th>జనాభా</th><th>తేడా %</th><th>SC %</th><th>ST %</th>${mus ? '<th>ముస్లిం %*</th>' : ''}<th>మిగతా (OBC+OC) %</th><th>రిజర్వేషన్</th><th>ఒకే ముక్క?</th></tr></thead><tbody>`;
  ks.forEach(k => {
    const s = E[k], b = S.base[k], a = P.acs[k];
    const rest = 100 - s.scp - s.stp - (mus ? s.mup : 0);
    const resTxt = `${RES_TE[s.res]}${s.maybe ? ` <small>(${s.maybe} అవకాశం)</small>` : ''}`;
    const resChg = s.res !== b.res || s.maybe !== b.maybe;
    t += `<tr><td><span class="dot" style="background:${col[k]}"></span><b>${a.no}</b> ${esc(a.name)}</td>
      <td class="n">${f0(s.p)}${s.p !== b.p ? `<br><small>${sg((s.p - b.p) / 1000)} వేలు</small>` : ''}</td>
      <td class="n ${s.ok ? 'ok' : 'bad'}">${sg(s.dev)}${s.ok ? ' ✓' : ' ✗'}</td>
      <td class="n">${f2(s.scp)}<br><small>ర్యాంక్ ${s.scRank}</small></td><td class="n">${f2(s.stp)}<br><small>ర్యాంక్ ${s.stRank}</small></td>
      ${mus ? `<td class="n">${f1(s.mup)}</td>` : ''}<td class="n">${f1(rest)}</td>
      <td class="${resChg ? 'chg' : ''}">${resTxt}${resChg ? `<br><small>ముందు: ${RES_TE[b.res]}${b.maybe ? ' / ' + b.maybe + ' అవకాశం' : ''}</small>` : ''}${s.scTouch ? '<br><small class="bad">SC సీట్లు పక్కపక్కన</small>' : ''}</td>
      <td class="${s.one ? 'ok' : 'bad'}">${s.one ? 'అవును' : 'కాదు ✗'}${s.multiD ? '<br><small class="bad">జిల్లా దాటింది</small>' : ''}${s.basar ? '<br><small class="bad">బాసర ముధోల్‌తో లేదు</small>' : ''}</td></tr>`;
  });
  t += '</tbody></table>';
  const pp = ks.reduce((s, k) => s + E[k].p, 0), psc = ks.reduce((s, k) => s + E[k].sc, 0), pst = ks.reduce((s, k) => s + E[k].st, 0);
  t += `<p class="mut">ఈ పార్లమెంటు మొత్తం: జనాభా ${f0(pp)} • SC ${f2(psc / pp * 100)}% • ST ${f2(pst / pp * 100)}% (పార్లమెంటు లోపలే మార్చితే ఇవి మారవు). తేడా % = ${avgTxt} తో పోలిస్తే; ±${Math.round(R.tol * 100)}% లోపల ఉంటే ✓.</p>`;
  $('#table').innerHTML = t;

  // selected unit panel
  if (S.sel != null && mine.includes(S.sel)) {
    const i = S.sel, u = U[i], k = S.own[i];
    const near = new Set(S.ds.nb[i].map(j => S.own[j]));
    $('#panel').innerHTML = `<b>${esc(u.n)}</b> (${esc(u.d)}) • జనాభా ${f0(u.p)} • SC ${f1(u.sc / u.p * 100)}% • ST ${f1(u.st / u.p * 100)}%${u.mu != null ? ` • ముస్లిం ${f1(u.mu / u.p * 100)}%` : ''}<br>
      ఇప్పుడు: <b>${P.acs[k].no}. ${esc(P.acs[k].name)}</b>${k !== S.orig[i] ? ` (మొదట ${P.acs[S.orig[i]].no})` : ''}<div class="mvbtns">ఇక్కడికి మార్చు: ` +
      ks.filter(x => x !== k).map(x => `<button data-to="${x}" class="${near.has(x) ? '' : 'far'}" style="background:${col[x]}">${P.acs[x].no}. ${esc(P.acs[x].name)}${near.has(x) ? '' : ' (పక్కన లేదు)'}</button>`).join('') + `</div>`;
  } else $('#panel').innerHTML = '<span class="mut">మ్యాప్‌లో ఒక మండలాన్ని తాకండి. అది ఏ సీటులో ఉందో, ఎక్కడికి మార్చవచ్చో ఇక్కడ కనిపిస్తుంది.</span>';

  // change list
  const ch = []; S.own.forEach((k, i) => { if (k !== S.orig[i] && kset.has(S.orig[i])) ch.push(`${U[i].n}: ${P.acs[S.orig[i]].no} → ${P.acs[k].no}`); });
  $('#changes').innerHTML = ch.length ? '<b>మీ మార్పులు:</b> ' + ch.map(esc).join(' • ') : '<span class="mut">ఇంకా మార్పులు లేవు (అసలు ప్లాన్ చూపిస్తున్నాం).</span>';
  $('#undo').disabled = !S.hist.length;
}

// ---------------------------------------------------------------- wiring
$('#plan').innerHTML = DATA.plans.map(p => `<option value="${p.code}">${p.code} — ${esc(p.title)}</option>`).join('');
$('#plan').onchange = e => loadPlan(e.target.value);
const pickPC = n => { S.pc = +n; S.sel = null; $('#pc').value = S.pc; render(); document.getElementById('edit').scrollIntoView({behavior: 'smooth', block: 'start'}); };
$('#pc').onchange = e => pickPC(e.target.value);
$('#ov').addEventListener('click', e => { const p = e.target.closest('path[data-pc]'); if (p) pickPC(p.dataset.pc); });
$('#ovlist').addEventListener('click', e => { const b = e.target.closest('button[data-pc]'); if (b) pickPC(b.dataset.pc); });
$('#names').onchange = render;
$('#undo').onclick = undo; $('#reset').onclick = resetPC;
$('#copy').onclick = () => {
  const P = S.plan, U = S.ds.units, ks = pcACs();
  let t = `${P.code} | పార్లమెంటు ${S.pc}\n`;
  ks.forEach(k => { const s = S.E[k]; t += `${P.acs[k].no}. ${P.acs[k].name}: ${s.u.map(i => U[i].n).join(', ')} | జనాభా ${f0(s.p)} (${sg(s.dev)}%) SC ${f2(s.scp)} ST ${f2(s.stp)} ${RES_TE[s.res]}${s.maybe ? ' (' + s.maybe + ' అవకాశం)' : ''}\n`; });
  navigator.clipboard.writeText(t).then(() => { $('#copy').textContent = 'కాపీ అయింది'; setTimeout(() => $('#copy').textContent = 'ఫలితం కాపీ', 1500); });
};
$('#map').addEventListener('click', e => { const p = e.target.closest('path.u'); if (!p) return; S.sel = +p.dataset.i; render(); });
$('#panel').addEventListener('click', e => { const b = e.target.closest('button[data-to]'); if (!b || S.sel == null) return; move(S.sel, +b.dataset.to); });
const first = DATA.plans[0];
$('#plan').value = first.code; loadPlan(first.code);
