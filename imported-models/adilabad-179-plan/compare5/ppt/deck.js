const pptxgen = require('pptxgenjs');
const { applyTheme } = require('/root/.claude/skills/synced/39c98e13-e804-41ec-bb2c-4fa93af2e8d2_381d6028-f642-4e79-b68f-2e69ce24596d/pptx/scripts/apply_theme.js');
const D = '/tmp/w/ppt/';
const THEME = { name: 'Adilabad179', headFontFace: 'Nirmala UI', bodyFontFace: 'Nirmala UI',
  colors: { dk1: '111111', lt1: 'FFFFFF', dk2: '14213D', lt2: 'F3F4F6', accent1: 'E8710A', accent2: '1565C0',
    accent3: '2E7D32', accent4: 'C62828', accent5: '6A1B9A', accent6: 'FBC02D', hlink: '1565C0', folHlink: '6A1B9A' } };
const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = 'ఉమ్మడి ఆదిలాబాద్ 179 – 5 కూర్పుల పోలిక';
const C = pres.SchemeColor;
const W = 13.333, H = 7.5;

pres.defineSlideMaster({ title: 'DARK', background: { color: THEME.colors.dk2 }, objects: [] });
pres.defineSlideMaster({ title: 'CONTENT', background: { color: 'FFFFFF' },
  margin: [0.3, 0.3, 0.4, 0.3],
  objects: [
    { rect: { x: 0, y: 0, w: W, h: 1.0, fill: { color: THEME.colors.dk2 } } },
    { placeholder: { options: { name: 'title', type: 'title', x: 0.35, y: 0.08, w: 10.6, h: 0.86, fontSize: 34, bold: true, color: 'FFFFFF', valign: 'middle', margin: 0 }, text: '' } },
    { text: { text: 'ప్రాథమిక అధ్యయనం', options: { x: 0.35, y: 7.08, w: 5, h: 0.36, fontSize: 14, color: '555555', margin: 0 } } },
  ],
  slideNumber: { x: 12.3, y: 7.05, w: 0.8, h: 0.4, fontSize: 16, color: '333333', align: 'right' } });

let n = 0;
function content(title, section) {
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: section });
  s.addText(title, { placeholder: 'title' });
  return s;
}
function txt(s, t, o) { s.addText(t, Object.assign({ isTextBox: true, margin: 0.05, valign: 'top' }, o)); }
function card(s, x, y, w, h, fill, line, name) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill }, line: { color: line, width: 2 }, objectName: name });
}
const bul = (arr, size) => arr.map((t, i) => ({ text: t, options: { bullet: { indent: 22 }, fontSize: size || 22, color: '111111', paraSpaceAfter: 10, breakLine: i < arr.length - 1 } }));

// ---------- 1 Title with erstwhile map
pres.addSection({ title: 'పరిచయం' });
{ const s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'పరిచయం' });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 4.75, y: 0.35, w: 8.35, h: 6.8, rectRadius: 0.15, fill: { color: 'FFFFFF' }, line: { color: 'FFFFFF' }, objectName: 'map card' });
  s.addImage({ path: D + 'm_erst.png', x: 4.9, y: 1.2, w: 8.05, h: 5.24, altText: 'ఉమ్మడి ఆదిలాబాద్ జిల్లా మ్యాప్ – నాలుగు కొత్త జిల్లాలు' });
  txt(s, 'ఉమ్మడి ఆదిలాబాద్', { x: 0.35, y: 0.7, w: 4.35, h: 1.0, fontSize: 36, bold: true, color: 'FFB74D' });
  txt(s, '179 అసెంబ్లీ సీట్ల ప్రాతిపదికన\n5 కూర్పుల పోలిక', { x: 0.35, y: 1.95, w: 4.35, h: 2.0, fontSize: 28, bold: true, color: 'FFFFFF' });
  txt(s, '4 జిల్లాలు · 70 మండలాలు\n14 అసెంబ్లీ · 2 పార్లమెంట్', { x: 0.35, y: 4.3, w: 4.35, h: 1.4, fontSize: 22, color: 'E3F2FD' });
  txt(s, 'ప్రాథమిక అధ్యయనం · డిసెంబర్ 2026', { x: 0.35, y: 6.4, w: 4.35, h: 0.5, fontSize: 18, color: 'B0BEC5' });
  s.addNotes('ఉమ్మడి ఆదిలాబాద్ = ఆదిలాబాద్, కుమురం భీమ్ ఆసిఫాబాద్, మంచిర్యాల, నిర్మల్. ఈ నాలుగింటినీ ఒకే యూనిట్‌గా తీసుకుని 179 సీట్ల లెక్కన 14 సీట్లు.');
}

// ---------- 2 Four districts with mandals
{ const s = content('నాలుగు జిల్లాలు – మండలాలతో', 'పరిచయం');
  s.addImage({ path: D + 'm_dist.png', x: 0.25, y: 1.08, w: 12.0, h: 5.85, altText: 'నాలుగు జిల్లాల మండలాల మ్యాప్' });
  const L = [['ఆదిలాబాద్', 'E65100', 'FFE0B2'], ['ఆసిఫాబాద్', '00897B', 'C8E6C9'], ['మంచిర్యాల', '6D4C41', 'D7CCC8'], ['నిర్మల్', 'C2185B', 'F8BBD0']];
  L.forEach((d, i) => { const y = 1.35 + i * 0.72;
    s.addShape(pres.shapes.RECTANGLE, { x: 0.35, y, w: 0.42, h: 0.42, fill: { color: d[2] }, line: { color: d[1], width: 3 }, objectName: 'legend ' + d[0] });
    txt(s, d[0], { x: 0.85, y: y - 0.04, w: 2.4, h: 0.5, fontSize: 20, bold: true, color: d[1], valign: 'middle' }); });
  txt(s, 'నీలం గీత = మండల సరిహద్దు', { x: 0.35, y: 4.3, w: 3.2, h: 0.5, fontSize: 16, color: '1565C0' });
  s.addNotes('ప్రతి జిల్లా సరిహద్దు ఒక్కో రంగులో ఉంది. లోపలి నీలం గీతలు మండలాలు.');
}

// ---------- 3 Basic numbers
{ const s = content('ప్రాథమిక లెక్కలు', 'పరిచయం');
  const stats = [['179', 'రాష్ట్రంలో అసెంబ్లీ సీట్లు'], ['1,95,551', 'ఒక్కో సీటుకు సగటు జనాభా'], ['14', 'ఉమ్మడి ఆదిలాబాద్ సీట్లు\n27,41,239 ÷ 1,95,551 = 14.02'], ['±10%', 'అనుమతి పరిధి\n1,75,996 – 2,15,106']];
  stats.forEach((t, i) => { const x = 0.35 + i * 3.2;
    card(s, x, 1.3, 3.0, 2.75, 'FFF3E0', 'E8710A', 'stat ' + i);
    txt(s, t[0], { x, y: 1.4, w: 3.0, h: 1.05, fontSize: 40, bold: true, color: 'BF360C', align: 'center', valign: 'middle' });
    txt(s, t[1], { x: x + 0.1, y: 2.5, w: 2.8, h: 1.45, fontSize: 19, color: '111111', align: 'center' }); });
  txt(s, 'జిల్లాల జనాభా (2011)', { x: 0.35, y: 4.3, w: 8, h: 0.55, fontSize: 24, bold: true, color: '14213D' });
  const dp = [['ఆదిలాబాద్', '7,08,972', 'E65100'], ['ఆసిఫాబాద్', '5,15,812', '00897B'], ['మంచిర్యాల', '8,07,037', '6D4C41'], ['నిర్మల్', '7,09,418', 'C2185B']];
  dp.forEach((d, i) => { const x = 0.35 + i * 3.2;
    card(s, x, 4.95, 3.0, 1.8, 'FFFFFF', d[2], 'district ' + i);
    txt(s, d[0], { x, y: 5.05, w: 3.0, h: 0.6, fontSize: 22, bold: true, color: d[2], align: 'center' });
    txt(s, d[1], { x, y: 5.7, w: 3.0, h: 0.8, fontSize: 32, bold: true, color: '111111', align: 'center' }); });
  s.addNotes('రాష్ట్ర జనాభాను 179తో భాగిస్తే సగటు 1,95,551. ఉమ్మడి జిల్లా జనాభా 27,41,239ను సగటుతో భాగిస్తే 14.02, అంటే 14 సీట్లు. ప్రతి సీటు సగటుకు 10% లోపు ఉండాలి.');
}

// ---------- 4 Five plans overview
const P = [
  { c: 'ADB179-01', t: 'AMR: నిర్మల్ రూరల్ పడమర భాగం + ముధోల్', col: 'E8710A', s: 'నిర్మల్ రూరల్ పడమర + ముధోల్' },
  { c: 'ADB179-02', t: 'అదే AMR సీటు + ఖానాపూర్ ST', col: 'F9A825', s: 'ఖానాపూర్ ST' },
  { c: 'ADBN-01', t: 'సహజ సరిహద్దులు – పూర్తి నిర్మల్ రూరల్', col: '1565C0', s: 'సహజ సరిహద్దులు' },
  { c: 'ADBN-02', t: 'ADBN-01 పడమర + SC సీట్లు దూరంగా', col: '2E7D32', s: 'SC సీట్లు దూరంగా' },
  { c: 'ADBN-03', t: 'AMR: దిలావర్‌పూర్ + బాసర, ముధోల్ లేకుండా', col: '6A1B9A', s: 'దిలావర్‌పూర్ + బాసర' }];
{ const s = content('పోల్చిన 5 కూర్పులు', 'పరిచయం');
  P.forEach((p, i) => { const y = 1.25 + i * 1.12;
    card(s, 0.4, y, 12.5, 0.98, 'F8F9FA', p.col, 'plan ' + p.c);
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.4, y, w: 2.9, h: 0.98, rectRadius: 0.12, fill: { color: p.col }, line: { color: p.col }, objectName: 'code ' + p.c });
    txt(s, p.c, { x: 0.4, y, w: 2.9, h: 0.98, fontSize: 28, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', fontFace: 'Arial' });
    txt(s, p.t, { x: 3.5, y, w: 9.3, h: 0.98, fontSize: 25, color: '111111', valign: 'middle' }); });
  s.addNotes('ఐదు కూర్పుల్లోనూ పార్లమెంట్ విభజన ఒకటే: పడమటి 7 సీట్లు ఒక పార్లమెంట్, తూర్పు 7 సీట్లు మరొకటి.');
}

// ---------- 5-9 Plan slides
const PD = {
  'ADB179-01': { amr: 'నిర్మల్ రూరల్ (పడమర), సారంగాపూర్, దిలావర్‌పూర్, నర్సాపూర్ (జి), లోకేశ్వరం, ముధోల్, బాసర', pop: '2,02,847 (+3.7%)', sc: '17.7% · 14లో 7వ స్థానం', scs: 'చెన్నూర్, ఆసిఫాబాద్–బెల్లంపల్లి (3 అయితే లక్సెట్టిపేట)', sts: 'జైనూర్–కెరమెరి, ఉట్నూర్ (3 అయితే తలమడుగు–ఇంద్రవెల్లి)', note: 'జిల్లా సరిహద్దు దాటే సీట్లు: 6' },
  'ADB179-02': { amr: 'ADB179-01 లాగే (నిర్మల్ రూరల్ పడమర + ముధోల్ + బాసర)', pop: '2,02,847 (+3.7%)', sc: '17.7% · 14లో 7వ స్థానం', scs: 'చెన్నూర్, ఆసిఫాబాద్–బెల్లంపల్లి (3 అయితే లక్సెట్టిపేట)', sts: 'జైనూర్–కెరమెరి, ఖానాపూర్ (3 అయితే జైనథ్–తలమడుగు)', note: 'ఖానాపూర్ ST ఉన్న ఏకైక కూర్పు · సరిహద్దు దాటే సీట్లు: 5' },
  'ADBN-01': { amr: 'పూర్తి నిర్మల్ రూరల్, సారంగాపూర్, ముధోల్, లోకేశ్వరం, నర్సాపూర్ (జి), బాసర', pop: '1,91,819 (−1.9%)', sc: '18.0% · 14లో 6వ స్థానం', scs: 'చెన్నూర్, కోటపల్లి–బెజ్జూర్ (3 అయితే బెల్లంపల్లి–రెబ్బెన)', sts: 'ఆసిఫాబాద్–జైనూర్, ఉట్నూర్–ఇంద్రవెల్లి (3 అయితే జైనథ్–నార్నూర్)', note: '⚠ రెండు SC సీట్లు పక్కపక్కనే – నియమం ఉల్లంఘన · సరిహద్దు దాటేవి: 4' },
  'ADBN-02': { amr: 'ADBN-01 లాగే (పూర్తి నిర్మల్ రూరల్ + ముధోల్ + బాసర)', pop: '1,91,819 (−1.9%)', sc: '18.0% · 14లో 7వ స్థానం', scs: 'చెన్నూర్, ఆసిఫాబాద్–బెల్లంపల్లి (3 అయితే లక్సెట్టిపేట)', sts: 'జైనూర్–కెరమెరి, ఉట్నూర్–ఇంద్రవెల్లి (3 అయితే జైనథ్–నార్నూర్)', note: 'SC సీట్లు దూరంగా · సరిహద్దు దాటే సీట్లు: 6' },
  'ADBN-03': { amr: 'పూర్తి నిర్మల్ రూరల్, సారంగాపూర్, దిలావర్‌పూర్, నర్సాపూర్ (జి), కుంటాల, లోకేశ్వరం, బాసర + ఆష్టా గ్రామం', pop: '2,05,038 (+4.9%)', sc: '17.5% · 14లో 7వ స్థానం', scs: 'చెన్నూర్, ఆసిఫాబాద్–బెల్లంపల్లి (3 అయితే లక్సెట్టిపేట)', sts: 'జైనూర్–కెరమెరి, ఉట్నూర్–ఇంద్రవెల్లి (3 అయితే జైనథ్–నార్నూర్)', note: '⚠ బాసర ముధోల్‌తో లేదు (ఆష్టా ద్వారా కలుపు) · ముధోల్ మండలం చీలింది' } };
pres.addSection({ title: '5 కూర్పులు' });
P.forEach(p => { const d = PD[p.c];
  const s = content(p.c + ' – ' + p.s, '5 కూర్పులు');
  s.addImage({ path: D + 'm_' + p.c + '.png', x: 0.15, y: 1.08, w: 8.55, h: 5.81, altText: p.c + ' అసెంబ్లీ సీట్ల మ్యాప్' });
  txt(s, 'ఎరుపు గీత = పార్లమెంట్ · నల్ల గీత = అసెంబ్లీ · * = 3 సీట్లు వస్తేనే', { x: 0.3, y: 6.72, w: 8.3, h: 0.36, fontSize: 14, color: '444444' });
  const x = 8.8, w = 4.35;
  card(s, x, 1.18, w, 2.95, 'FFF8E1', 'F9A825', 'amr card');
  txt(s, 'AMR సీటు', { x: x + 0.12, y: 1.25, w: w - 0.24, h: 0.5, fontSize: 24, bold: true, color: 'BF360C' });
  txt(s, d.amr, { x: x + 0.12, y: 1.75, w: w - 0.24, h: 1.25, fontSize: 17, color: '111111' });
  txt(s, [{ text: 'జనాభా ' + d.pop, options: { breakLine: true } }, { text: 'SC ' + d.sc + ' → జనరల్' }], { x: x + 0.12, y: 3.0, w: w - 0.24, h: 1.08, fontSize: 17, bold: true, color: '14213D' });
  txt(s, [{ text: 'SC సీట్లు', options: { bold: true, color: '1565C0', breakLine: true } }, { text: d.scs, options: { breakLine: true } },
    { text: 'ST సీట్లు', options: { bold: true, color: '2E7D32', breakLine: true } }, { text: d.sts }], { x: x + 0.05, y: 4.22, w: w - 0.1, h: 1.95, fontSize: 16, color: '111111', paraSpaceAfter: 4 });
  const warn = d.note.startsWith('⚠');
  card(s, x, 6.22, w, 0.72, warn ? 'FFEBEE' : 'E8F5E9', warn ? 'C62828' : '2E7D32', 'note');
  txt(s, d.note, { x: x + 0.08, y: 6.22, w: w - 0.16, h: 0.72, fontSize: 15, bold: true, color: warn ? 'B71C1C' : '1B5E20', valign: 'middle' });
  s.addNotes('సీట్లు 1–7 పడమటి పార్లమెంట్, 8–14 తూర్పు పార్లమెంట్. SC ర్యాంక్ = 14 సీట్లలో SC శాతం పరంగా ఎన్నో స్థానం; జిల్లాకు 2 లేదా 3 SC సీట్లు మాత్రమే కాబట్టి 6-7వ స్థానం సురక్షితం.');
});

// ---------- ADBN-03 Ashta zoom
{ const s = content('ADBN-03 – ఆష్టా గ్రామం ద్వారా కలయిక', '5 కూర్పులు');
  s.addImage({ path: D + 'm_ashta.png', x: 0.15, y: 1.1, w: 8.4, h: 5.71, altText: 'ఆష్టా గ్రామం, బాసర–లోకేశ్వరం రోడ్డు మార్గం మ్యాప్' });
  txt(s, 'పసుపు = AMR సీటు · ఆకుపచ్చ = ముధోల్ (మిగతా, భైంసా సీటు) · ★ = ఆష్టా', { x: 0.3, y: 6.75, w: 8.3, h: 0.34, fontSize: 14, color: '444444' });
  const x = 8.7, w = 4.45;
  card(s, x, 1.18, w, 1.55, 'FFF3E0', 'E65100', 'gap');
  txt(s, 'బాసర, లోకేశ్వరం మండలాలకు ఉమ్మడి సరిహద్దు లేదు. మధ్యలో సుమారు 3 కి.మీ. ముధోల్ భూమి.', { x: x + 0.1, y: 1.24, w: w - 0.2, h: 1.45, fontSize: 18, bold: true, color: '111111', valign: 'middle' });
  txt(s, [
    { text: '★ ఆష్టా (ముధోల్ మండలం, జనాభా 2,492) ఆ మధ్యలో ఉంది. బాసరకు 1.6, లోకేశ్వరానికి 1.6 కి.మీ.', options: { bullet: { indent: 20 }, breakLine: true } },
    { text: 'ఎరుపు గీత: బాసర → ఆష్టా 10.9 కి.మీ. గ్రామ రోడ్డు (వోని, కౌఠా మీదుగా)', options: { bullet: { indent: 20 }, color: 'B71C1C', breakLine: true } },
    { text: 'ఊదా చుక్కల గీత: ఆష్టా → జోహర్‌పూర్ మీదుగా 3.1 కి.మీ.లో లోకేశ్వరం మండలంలోకి (వాటోలి, ధర్మోర వైపు)', options: { bullet: { indent: 20 }, color: '4A148C' } }],
    { x: x, y: 2.85, w: w, h: 3.25, fontSize: 17, color: '111111', paraSpaceAfter: 8 });
  card(s, x, 6.15, w, 0.8, 'FFEBEE', 'C62828', 'warn');
  txt(s, '⚠ పెద్ద రోడ్డు లేదు – గ్రామ, పొలం రోడ్లే. స్థానికంగా నిర్ధారించాలి', { x: x + 0.08, y: 6.15, w: w - 0.16, h: 0.8, fontSize: 15, bold: true, color: 'B71C1C', valign: 'middle' });
  s.addNotes('ఆష్టా గ్రామాన్ని AMR సీటులో కలిపితేనే బాసర, లోకేశ్వరం ఒకే సీటులో ఒక ముక్కగా ఉంటాయి. రోడ్ల సమాచారం OpenStreetMap (Overture) నుండి; రోడ్డు నాణ్యత, వర్షాకాలంలో వాడకం తెలియదు.');
}

// ---------- 10 Comparison table
pres.addSection({ title: 'పోలిక' });
{ const s = content('5 కూర్పుల పోలిక – ఒక్క చూపులో', 'పోలిక');
  const hd = (t) => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: '14213D' }, align: 'center', fontFace: 'Arial' } });
  const ok = 'అవును ✔', no = 'లేదు ✘';
  const g = (t) => ({ text: t, options: { color: '1B5E20', bold: true, align: 'center' } });
  const r = (t) => ({ text: t, options: { color: 'B71C1C', bold: true, align: 'center', fill: { color: 'FFEBEE' } } });
  const c = (t) => ({ text: t, options: { align: 'center' } });
  const rows = [
    [hd('అంశం'), hd('ADB179-01'), hd('ADB179-02'), hd('ADBN-01'), hd('ADBN-02'), hd('ADBN-03')],
    ['AMR సీటు జనాభా', c('2,02,847'), c('2,02,847'), c('1,91,819'), c('1,91,819'), c('2,05,038')],
    ['AMR SC % (స్థానం)', c('17.7 (7)'), c('17.7 (7)'), c('18.0 (6)'), c('18.0 (7)'), c('17.5 (7)')],
    ['AMR జనరల్‌గా ఉంటుందా', g(ok), g(ok), g(ok), g(ok), g(ok)],
    ['SC సీట్లు దూరంగా', g(ok), g(ok), r(no), g(ok), g(ok)],
    ['బాసర ముధోల్‌తో కలిసి', g(ok), g(ok), g(ok), g(ok), r(no)],
    ['ఖానాపూర్ ST', g(ok), g(ok).text ? c('—') : '', c('—'), c('—'), c('—')],
    ['జిల్లా సరిహద్దు దాటే సీట్లు', c('6'), c('5'), g('4'), c('6'), c('6')],
    ['రోడ్డు లేని మండల జతలు', c('7'), c('8'), g('2'), c('7'), c('7')]];
  rows[6] = ['ఖానాపూర్ ST', c('—'), g(ok), c('—'), c('—'), c('—')];
  rows.forEach((rw, i) => { if (i > 0) rw[0] = { text: rw[0], options: { bold: true, fill: { color: 'F3F4F6' } } }; });
  s.addTable(rows, { x: 0.35, y: 1.25, w: 12.6, colW: [3.6, 1.8, 1.8, 1.8, 1.8, 1.8], fontSize: 19, rowH: 0.6, valign: 'middle', border: { type: 'solid', pt: 1, color: '9E9E9E' }, color: '111111' });
  s.addNotes('ఆకుపచ్చ = మంచిది, ఎరుపు = సమస్య. AMR SC స్థానం 6 లేదా 7 అంటే జిల్లాకు వచ్చే 2-3 SC సీట్లలో పడదు.');
}

// ---------- 11 AMR seat chart
{ const s = content('AMR సీటు బలం – సుమారు ఆధిక్యం', 'పోలిక');
  s.addChart(pres.charts.BAR, [
    { name: '2023 అసెంబ్లీ', labels: P.map(p => p.c), values: [25.3, 25.3, 24.9, 24.9, 26.9] },
    { name: '2024 లోక్‌సభ', labels: P.map(p => p.c), values: [28.9, 28.9, 29.9, 29.9, 31.8] }],
    { x: 0.35, y: 1.15, w: 8.4, h: 5.75, barDir: 'col', barGapWidthPct: 60, chartColors: ['F9A825', 'E8710A'],
      showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 18, dataLabelFontBold: true, dataLabelFormatCode: '"+"0.0',
      catAxisLabelFontSize: 16, valAxisLabelFontSize: 14, valAxisMinVal: 0, valAxisMaxVal: 36, valAxisHidden: true,
      valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, catAxisLabelFontFace: 'Arial',
      showLegend: true, legendPos: 't', legendFontSize: 18, legendFontFace: '+mn-lt', dataLabelFontFace: 'Arial',
      showTitle: false });
  card(s, 9.0, 1.3, 4.0, 5.4, 'FFF8E1', 'F9A825', 'note card');
  txt(s, bul(['BJP ఆధిక్యం (శాతం పాయింట్లు)', 'అన్ని కూర్పుల్లో AMR సీటు బలంగానే ఉంది', 'అత్యధికం: ADBN-03 (+31.8)', 'ఇది నిర్మల్ మండలాల Form 20 మొత్తాల నుండి సుమారు అంచనా మాత్రమే'], 19), { x: 9.15, y: 1.45, w: 3.75, h: 5.1 });
  s.addNotes('ఆధిక్యం = కొత్త సీటులోని మండలాల జనాభా ఆధారంగా సగటు ఓట్ల శాతం (BJP − సమీప పార్టీ). పూర్తి బూత్ స్థాయి Form 20 విశ్లేషణ ఇంకా చేయలేదు; ఇతర సీట్ల ఆధిక్యం ఇక్కడ చెప్పలేదు.');
}

// ---------- 12 Parliament reservation
{ const s = content('పార్లమెంట్ రిజర్వేషన్ – ఏది ఏమవుతుంది?', 'పోలిక');
  const cards = [
    { x: 0.35, t: 'పడమటి పార్లమెంట్ (సీట్లు 1–7)', big: 'జనరల్', col: '2E7D32', fill: 'E8F5E9', pts: ['SC 14.6% · ST 21.5%', 'ST: భద్రాద్రి+ఖమ్మం 31.8%, మహబూబాబాద్ ప్రాంతం 30.9% మనకంటే ఎక్కువ', 'SC శాతం తక్కువ → జనరల్'] },
    { x: 6.8, t: 'తూర్పు పార్లమెంట్ (సీట్లు 8–14)', big: 'SC అయ్యే అవకాశం', col: '1565C0', fill: 'E3F2FD', pts: ['SC 21.2% · ST 14.4%', 'పోటీ: నాగర్‌కర్నూల్ 20.7, పెద్దపల్లి 20.4, జనగాం 20.1', 'రాష్ట్రంలో టాప్ 4లో ఉంటుంది → SC'] }];
  cards.forEach(c => { card(s, c.x, 1.25, 6.2, 5.2, c.fill, c.col, c.t);
    txt(s, c.t, { x: c.x + 0.15, y: 1.35, w: 5.9, h: 0.6, fontSize: 22, bold: true, color: '14213D' });
    txt(s, c.big, { x: c.x + 0.15, y: 1.95, w: 5.9, h: 1.0, fontSize: 40, bold: true, color: c.col });
    txt(s, bul(c.pts, 21), { x: c.x + 0.15, y: 3.0, w: 5.9, h: 3.35 }); });
  txt(s, '26 పార్లమెంట్ సీట్లు → SC 4, ST 2 · ఐదు కూర్పుల్లోనూ ఇదే ఫలితం', { x: 0.35, y: 6.55, w: 12.5, h: 0.4, fontSize: 17, bold: true, color: '333333', margin: 0 });
  s.addNotes('ST పార్లమెంట్‌లు రాష్ట్రంలో ST శాతం ఎక్కువ ఉన్న రెండింటికి వెళ్తాయి. SC 4 సీట్లు SC శాతం ఎక్కువ ఉన్న నాలుగింటికి. తూర్పు పార్లమెంట్ 21.2% తో పోటీదారుల కంటే ముందుంది.');
}

// ---------- 13 District crossing
{ const s = content('జిల్లా సరిహద్దు దాటే సీట్లు – ఎందుకు?', 'పోలిక');
  card(s, 0.35, 1.25, 6.4, 5.6, 'F8F9FA', '14213D', 'why');
  txt(s, bul(['4 జిల్లాలను ఒకే యూనిట్‌గా తీసుకుంటే 14 సీట్లు', 'కొత్త జిల్లాల వారీగా అయితే 15 సీట్లు', 'ఒక సీటు తగ్గింది → కొన్ని సీట్లలో రెండు జిల్లాల మండలాలు కలుస్తాయి', 'ఉదా: ఆసిఫాబాద్ ఒక్కటిగా 3 సీట్లకు సరిపోదు (−12.1%)'], 22), { x: 0.5, y: 1.45, w: 6.1, h: 5.3 });
  const vals = [['ADB179-01', 6], ['ADB179-02', 5], ['ADBN-01', 4], ['ADBN-02', 6], ['ADBN-03', 6]];
  vals.forEach((v, i) => { const y = 1.3 + i * 1.1;
    txt(s, v[0], { x: 7.0, y, w: 2.3, h: 0.9, fontSize: 22, bold: true, color: '14213D', valign: 'middle', fontFace: 'Arial' });
    s.addShape(pres.shapes.RECTANGLE, { x: 9.35, y: y + 0.15, w: v[1] * 0.55, h: 0.6, fill: { color: v[1] === 4 ? '2E7D32' : 'E8710A' }, line: { color: 'FFFFFF' }, objectName: 'bar ' + v[0] });
    txt(s, String(v[1]), { x: 9.4 + v[1] * 0.55, y, w: 0.6, h: 0.9, fontSize: 28, bold: true, color: '111111', valign: 'middle' }); });
  s.addNotes('ఇది 179 సీట్ల ప్రాతిపదికన ఉమ్మడి జిల్లా మొత్తాన్ని ఒకే యూనిట్‌గా తీసుకుంటేనే వస్తుంది. కమిషన్ కొత్త 33 జిల్లాల సరిహద్దులు పాటిస్తే సీట్లు 15 అవుతాయి.');
}

// ---------- 14 No-road pairs
{ const s = content('రోడ్డు లేని మండల జతలు', 'పోలిక');
  card(s, 0.35, 1.25, 7.3, 5.6, 'FFF3E0', 'E8710A', 'east');
  txt(s, 'తూర్పు భాగం – 4 కూర్పుల్లో ఉమ్మడిగా (ADBN-01 తప్ప)', { x: 0.5, y: 1.32, w: 7.0, h: 0.85, fontSize: 20, bold: true, color: 'BF360C' });
  txt(s, bul(['దహెగాం – వేమనపల్లి (అడవి)', 'దహెగాం – పెంచికల్‌పేట (పెద్దవాగు)', 'వాంకిడి – కెరమెరి', 'కాసిపేట – తిర్యాణి (అడవి గుట్టలు)', 'కాగజ్‌నగర్ – భీమిని', 'కోటపల్లి – నెన్నెల (దట్టమైన అడవి)'], 21), { x: 0.5, y: 2.2, w: 7.0, h: 4.6 });
  card(s, 7.9, 1.25, 5.1, 5.6, 'E3F2FD', '1565C0', 'extra');
  txt(s, 'అదనంగా', { x: 8.05, y: 1.32, w: 4.8, h: 0.55, fontSize: 22, bold: true, color: '0D47A1' });
  txt(s, [
    { text: 'ADB179-01', options: { bold: true, breakLine: true } }, { text: 'మావల – బజార్‌హత్నూర్', options: { breakLine: true } },
    { text: 'ADB179-02', options: { bold: true, breakLine: true } }, { text: 'జైనథ్ – భీంపూర్, తలమడుగు – బజార్‌హత్నూర్', options: { breakLine: true } },
    { text: 'ADBN-02, ADBN-03', options: { bold: true, breakLine: true } }, { text: 'జైనథ్ – భీంపూర్', options: { breakLine: true } },
    { text: 'ADBN-01 (మొత్తం 2 మాత్రమే)', options: { bold: true, breakLine: true } }, { text: 'జైనథ్ – భీంపూర్, దహెగాం – పెంచికల్‌పేట' }],
    { x: 8.05, y: 1.95, w: 4.85, h: 4.8, fontSize: 19, color: '111111', paraSpaceAfter: 6 });
  s.addNotes('రోడ్డు లేదు = OpenStreetMap లో రెండు మండలాల మధ్య మ్యాప్ చేసిన ప్రధాన రోడ్డు లేదు. గ్రామ రోడ్లు ఉండవచ్చు; స్థానికంగా నిర్ధారించాలి.');
}

// ---------- 15 Which plan for which need
pres.addSection({ title: 'ముగింపు' });
{ const s = content('ఏ అవసరానికి ఏ కూర్పు?', 'ముగింపు');
  const R = [['AMR సీటుకు ఎక్కువ బలం', 'ADBN-03', 'బాసర–ముధోల్ నియమం మినహాయింపు అవసరం', '6A1B9A'],
    ['ఖానాపూర్ ST కావాలంటే', 'ADB179-02', 'ఆ ఒక్క కూర్పులోనే వస్తుంది', 'F9A825'],
    ['తక్కువ సరిహద్దు దాటడం, తక్కువ రోడ్డు సమస్య', 'ADBN-01', 'కానీ SC సీట్లు పక్కపక్కనే', '1565C0'],
    ['అన్ని నియమాలు పాటిస్తూ', 'ADB179-01\nADBN-02', 'AMR జనరల్, SC దూరంగా, బాసర ముధోల్‌తో', '2E7D32']];
  R.forEach((r, i) => { const y = 1.25 + i * 1.4;
    card(s, 0.35, y, 12.6, 1.25, 'F8F9FA', r[3], 'need ' + i);
    txt(s, r[0], { x: 0.5, y, w: 4.9, h: 1.25, fontSize: 22, bold: true, color: '14213D', valign: 'middle' });
    txt(s, r[1], { x: 5.45, y, w: 3.6, h: 1.25, fontSize: 22, bold: true, color: r[3], valign: 'middle', fontFace: 'Arial' });
    txt(s, r[2], { x: 9.1, y, w: 3.75, h: 1.25, fontSize: 18, color: '333333', valign: 'middle' }); });
  s.addNotes('ఇది సిఫార్సు కాదు; ఏ అవసరానికి ఏ కూర్పు సరిపోతుందో చూపించే పట్టిక.');
}

// ---------- 16 Sources & limits
{ const s = content('ఆధారాలు – పరిమితులు', 'ముగింపు');
  card(s, 0.35, 1.25, 6.2, 5.6, 'E8F5E9', '2E7D32', 'sources');
  txt(s, 'ఆధారాలు', { x: 0.5, y: 1.32, w: 5.9, h: 0.6, fontSize: 26, bold: true, color: '1B5E20' });
  txt(s, bul(['జనగణన 2011 (మండల, గ్రామ జనాభా, SC, ST)', 'Form 20 – 2023 అసెంబ్లీ, 2024 లోక్‌సభ (నిర్మల్ మండలాలు)', 'మండల సరిహద్దుల మ్యాప్', 'OpenStreetMap రోడ్ల సమాచారం'], 21), { x: 0.5, y: 2.0, w: 5.9, h: 4.7 });
  card(s, 6.8, 1.25, 6.2, 5.6, 'FFEBEE', 'C62828', 'limits');
  txt(s, 'పరిమితులు', { x: 6.95, y: 1.32, w: 5.9, h: 0.6, fontSize: 26, bold: true, color: 'B71C1C' });
  txt(s, bul(['కొత్త జనగణన వస్తే సంఖ్యలు మారవచ్చు', 'పూర్తి Form 20 బూత్ విశ్లేషణ ఇంకా చేయాలి', 'చీలిన మండలాల గ్రామాల గీత సుమారు', 'తుది నిర్ణయం డీలిమిటేషన్ కమిషన్‌దే'], 21), { x: 6.95, y: 2.0, w: 5.9, h: 4.7 });
}

(async () => { const f = D + 'Adilabad_179_5Plans_Client.pptx';
  await pres.writeFile({ fileName: f }); await applyTheme(f, THEME); console.log('ok'); })();
