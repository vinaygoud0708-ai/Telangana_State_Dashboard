/**
 * English / Telugu labels. The Telugu option changes the main labels (top bar, presentation
 * cards, walkthrough, status badges, key headings) and the names of districts, Parliament (PC)
 * and Assembly (AC) seats on the maps. Mandal and village names stay in English.
 */
import { useLang } from './prefs'
import type { Lang } from './prefs'
import { getPrefs } from './prefs'

const TE: Record<string, string> = {
  "Telangana · Census 2011 on today's map": "తెలంగాణ · నేటి పటంపై జనగణన 2011",
  "Telangana State — 33 Districts, {m} Mandals, 119 Assembly Constituencies": "తెలంగాణ రాష్ట్రం — 33 జిల్లాలు, {m} మండలాలు, 119 అసెంబ్లీ నియోజకవర్గాలు",
  "Census 2011 baseline · {p} people · {v} villages & urban areas · ECI 2023 · SSR-2025": "జనగణన 2011 ఆధారం · {p} మంది · {v} గ్రామాలు & పట్టణ ప్రాంతాలు · ECI 2023 · SSR-2025",
  "Delimitation Scenario Planner": "పునర్విభజన సీనారియో ప్లానర్",
  "Verified data · {n} audit notes": "ధృవీకరించిన డేటా · {n} తనిఖీ గమనికలు",
  "Export CSV": "CSV ఎగుమతి",
  "Paint": "రంగు వేయి",
  "Painting": "రంగు వేస్తోంది",
  "Fit to selection": "ఎంపికకు సరిపెట్టు",
  "Hide figures": "అంకెలు దాచు",
  "Show figures": "అంకెలు చూపు",
  "Scope & filters": "పరిధి & ఫిల్టర్లు",
  "Quick select · whole areas": "త్వరిత ఎంపిక · మొత్తం ప్రాంతాలు",
  "Estimate: share of AC totals": "అంచనా: AC మొత్తాల వాటా",
  "Turnout": "పోలింగ్ శాతం",
  "in towns": "పట్టణాల్లో",
  "Not available": "అందుబాటులో లేదు",
  "City area shared with other ACs": "ఇతర ACలతో పంచుకున్న నగర ప్రాంతం",
  "Not exact: shared city areas": "ఖచ్చితం కాదు: పంచుకున్న నగర ప్రాంతాలు",
  "No 2011 figure": "2011 అంకె లేదు",
  Dashboard: 'డాష్‌బోర్డ్',
  'Scenario planner': 'సీనారియో ప్లానర్',
  'Mapping models': 'మ్యాపింగ్ మోడల్స్',
  Dark: 'డార్క్',
  Light: 'లైట్',
  Branding: 'బ్రాండింగ్',
  Population: 'జనాభా',
  'Total population': 'మొత్తం జనాభా',
  SC: 'ఎస్సీ',
  ST: 'ఎస్టీ',
  'SC population': 'ఎస్సీ జనాభా',
  'ST population': 'ఎస్టీ జనాభా',
  'SC share': 'ఎస్సీ శాతం',
  'ST share': 'ఎస్టీ శాతం',
  'Within ±10%': '±10% లోపు',
  'Outside ±10%': '±10% దాటినవి',
  'Seats within ±10%': '±10% లోపు స్థానాలు',
  'Inside one district': 'ఒకే జిల్లాలో',
  'Crosses a district line': 'జిల్లా సరిహద్దు దాటుతుంది',
  'Reservation by rule': 'నియమం ప్రకారం రిజర్వేషన్',
  Reserved: 'రిజర్వ్',
  General: 'జనరల్',
  'Parliament (PC)': 'పార్లమెంట్ (PC)',
  'Assembly (AC)': 'అసెంబ్లీ (AC)',
  'Parliament seats': 'పార్లమెంట్ స్థానాలు',
  'Assembly seats': 'అసెంబ్లీ స్థానాలు',
  Mandals: 'మండలాలు',
  Districts: 'జిల్లాలు',
  'Whole Telangana': 'మొత్తం తెలంగాణ',
  'Telangana State': 'తెలంగాణ రాష్ట్రం',
  Walkthrough: 'వివరణ యాత్ర',
  'Guided walkthrough': 'దశలవారీ వివరణ',
  Next: 'తర్వాత',
  Back: 'వెనుకకు',
  Close: 'మూసివేయి',
  'Step {n} of {m}': '{m}లో {n}వ దశ',
  Present: 'ప్రదర్శన',
  'Presentation mode': 'ప్రదర్శన మోడ్',
  'Exit presentation': 'ప్రదర్శన ముగించు',
  'Show tools': 'పరికరాలు చూపు',
  'Hide tools': 'పరికరాలు దాచు',
  Build: 'నిర్మాణం',
  Check: 'పరిశీలన',
  'Census 2011': 'జనగణన 2011',
  'User-created proposal, not official boundaries': 'వినియోగదారు ప్రతిపాదన, అధికారిక సరిహద్దులు కావు',
  'All seats pass': 'అన్ని స్థానాలు సరిగా ఉన్నాయి',
  'seats to check': 'పరిశీలించాల్సిన స్థానాలు',
  'Seats to check': 'పరిశీలించాల్సిన స్థానాలు',
  ok: 'సరి',
  'Watch: close to the limit': 'గమనించండి: పరిమితికి దగ్గరగా',
  'Whole state': 'మొత్తం రాష్ట్రం',
  'Its Assembly seats': 'దాని అసెంబ్లీ స్థానాలు',
  'Mandals inside': 'లోపలి మండలాలు',
  'people per seat on average': 'సగటున ఒక్కో స్థానానికి జనాభా',
  'vs average': 'సగటుతో తేడా',
  Status: 'స్థితి',
  Undo: 'వెనక్కి',
  Redo: 'మళ్లీ చేయి',
  'Save plan file': 'ప్లాన్ ఫైల్ సేవ్',
  'Open plan file': 'ప్లాన్ ఫైల్ తెరువు',
  'Reverse mapping': 'రివర్స్ మ్యాపింగ్',
  'Seat checks': 'స్థానాల పరిశీలన',
  'SC / ST colours': 'ఎస్సీ / ఎస్టీ రంగులు',
  'Study layers': 'అధ్యయన పొరలు',
  'Direction simulator': 'దిశ సిమ్యులేటర్',
  'Compare plans': 'ప్లాన్‌ల పోలిక',
  'Download PDF': 'PDF డౌన్‌లోడ్',
  'Save version': 'వెర్షన్ సేవ్',
  'My versions': 'నా వెర్షన్లు',
  'Save file': 'ఫైల్ సేవ్',
  'Open file': 'ఫైల్ తెరువు',
  'Open in Scenario planner': 'సీనారియో ప్లానర్‌లో తెరువు',
  'Draw and change seats, and keep your work': 'స్థానాలు గీయండి, మార్చండి, భద్రపరచండి',
  'Test the plan: population limits, districts, reservation': 'ప్లాన్ పరీక్ష: జనాభా పరిమితి, జిల్లాలు, రిజర్వేషన్',
  'Show the plan to clients: full screen, walkthrough, PDF': 'క్లయింట్లకు చూపండి: ఫుల్ స్క్రీన్, వివరణ, PDF',
  '2023 Assembly electors': '2023 అసెంబ్లీ ఓటర్లు',
  'Votes polled 2023': '2023 పోలైన ఓట్లు',
  'Urban share': 'పట్టణ శాతం',
  Showing: 'చూపుతోంది',
  'of population': 'జనాభాలో',
  'ECI 2023 official': 'ECI 2023 అధికారిక',
  'Ready plans': 'సిద్ధ ప్లాన్‌లు',
  'Plan editor': 'ప్లాన్ ఎడిటర్',
  'In one piece': 'ఒకే భాగంగా',
  'ST / SC seats': 'ఎస్టీ / ఎస్సీ స్థానాలు',
  'Reservation settled': 'రిజర్వేషన్ స్థిరం',
}

/** Translate a label; {n}-style values are filled from vars. */
export function tr(lang: Lang, s: string, vars?: Record<string, string | number>): string {
  let out = lang === 'te' ? TE[s] ?? s : s
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.replace(`{${k}}`, String(v))
  return out
}
export function useT() {
  const lang = useLang()
  return (s: string, vars?: Record<string, string | number>) => tr(lang, s, vars)
}

// ------------------------------------------------------------------ place and seat names
const NAMES: Record<string, string> = {
  // districts
  adilabad: 'ఆదిలాబాద్', 'bhadradri kothagudem': 'భద్రాద్రి కొత్తగూడెం', hanumakonda: 'హనుమకొండ', hyderabad: 'హైదరాబాద్',
  jagtial: 'జగిత్యాల', jangaon: 'జనగామ', jangoan: 'జనగామ', 'jayashankar bhupalpally': 'జయశంకర్ భూపాలపల్లి', 'jogulamba gadwal': 'జోగులాంబ గద్వాల',
  kamareddy: 'కామారెడ్డి', karimnagar: 'కరీంనగర్', khammam: 'ఖమ్మం', 'kumurambheem asifabad': 'కుమురంభీం ఆసిఫాబాద్',
  'kumuram bheem asifabad': 'కుమురంభీం ఆసిఫాబాద్', mahabubabad: 'మహబూబాబాద్', mahabubnagar: 'మహబూబ్‌నగర్', mahbubnagar: 'మహబూబ్‌నగర్',
  mancherial: 'మంచిర్యాల', medak: 'మెదక్', 'medchal malkajgiri': 'మేడ్చల్ మల్కాజిగిరి', mulugu: 'ములుగు', mulug: 'ములుగు',
  nagarkurnool: 'నాగర్‌కర్నూల్', nalgonda: 'నల్గొండ', narayanpet: 'నారాయణపేట', nirmal: 'నిర్మల్', nizamabad: 'నిజామాబాద్',
  peddapalli: 'పెద్దపల్లి', peddapalle: 'పెద్దపల్లి', 'rajanna sircilla': 'రాజన్న సిరిసిల్ల', rangareddy: 'రంగారెడ్డి', sangareddy: 'సంగారెడ్డి',
  siddipet: 'సిద్దిపేట', suryapet: 'సూర్యాపేట', vikarabad: 'వికారాబాద్', vicarabad: 'వికారాబాద్', wanaparthy: 'వనపర్తి', warangal: 'వరంగల్',
  'yadadri bhuvanagiri': 'యాదాద్రి భువనగిరి', telangana: 'తెలంగాణ',
  // Parliament seats
  bhuvanagiri: 'భువనగిరి', bhongir: 'భువనగిరి', chevella: 'చేవెళ్ల', malkajgiri: 'మల్కాజిగిరి', secunderabad: 'సికింద్రాబాద్', zahirabad: 'జహీరాబాద్',
  // Assembly seats
  sirpur: 'సిర్పూర్', chennur: 'చెన్నూరు', bellampalle: 'బెల్లంపల్లి', bellampally: 'బెల్లంపల్లి', asifabad: 'ఆసిఫాబాద్', khanapur: 'ఖానాపూర్',
  boath: 'బోథ్', mudhole: 'ముధోల్', armur: 'ఆర్మూర్', bodhan: 'బోధన్', jukkal: 'జుక్కల్', banswada: 'బాన్సువాడ', yellareddy: 'ఎల్లారెడ్డి',
  'nizamabad (urban)': 'నిజామాబాద్ (అర్బన్)', 'nizamabad (rural)': 'నిజామాబాద్ (రూరల్)', balkonda: 'బాల్కొండ', koratla: 'కోరుట్ల',
  dharmapuri: 'ధర్మపురి', ramagundam: 'రామగుండం', manthani: 'మంథని', choppadandi: 'చొప్పదండి', vemulawada: 'వేములవాడ', sircilla: 'సిరిసిల్ల',
  manakondur: 'మానకొండూరు', huzurabad: 'హుజూరాబాద్', husnabad: 'హుస్నాబాద్', narayankhed: 'నారాయణ్‌ఖేడ్', andole: 'ఆందోల్', narsapur: 'నర్సాపూర్',
  patancheru: 'పటాన్‌చెరు', dubbak: 'దుబ్బాక', gajwel: 'గజ్వేల్', medchal: 'మేడ్చల్', quthbullapur: 'కుత్బుల్లాపూర్', kukatpalle: 'కూకట్‌పల్లి',
  uppal: 'ఉప్పల్', ibrahimpatnam: 'ఇబ్రహీంపట్నం', 'lal bahadur nagar': 'ఎల్‌బీ నగర్', 'lb nagar': 'ఎల్‌బీ నగర్', maheswaram: 'మహేశ్వరం',
  rajendranagar: 'రాజేంద్రనగర్', serilingampally: 'శేరిలింగంపల్లి', pargi: 'పరిగి', tandur: 'తాండూరు', musheerabad: 'ముషీరాబాద్',
  malakpet: 'మలక్‌పేట', amberpet: 'అంబర్‌పేట', khairatabad: 'ఖైరతాబాద్', 'jubilee hills': 'జూబ్లీ హిల్స్', sanathnagar: 'సనత్‌నగర్',
  nampally: 'నాంపల్లి', karwan: 'కార్వాన్', goshamahal: 'గోషామహల్', charminar: 'చార్మినార్', chandrayangutta: 'చాంద్రాయణగుట్ట',
  yakutpura: 'యాకుత్‌పురా', bahadurpura: 'బహదూర్‌పురా', 'secunderabad cantt.': 'సికింద్రాబాద్ కంటోన్మెంట్', kodangal: 'కొడంగల్',
  jadcherla: 'జడ్చర్ల', devarkadra: 'దేవరకద్ర', makthal: 'మక్తల్', gadwal: 'గద్వాల', alampur: 'అలంపూర్', achampet: 'అచ్చంపేట',
  kalwakurthy: 'కల్వకుర్తి', shadnagar: 'షాద్‌నగర్', kollapur: 'కొల్లాపూర్', devarakonda: 'దేవరకొండ', 'nagarjuna sagar': 'నాగార్జున సాగర్',
  miryalaguda: 'మిర్యాలగూడ', huzurnagar: 'హుజూర్‌నగర్', kodad: 'కోదాడ', munugode: 'మునుగోడు', nakrekal: 'నకిరేకల్', thungathurthi: 'తుంగతుర్తి',
  alair: 'ఆలేరు', 'ghanpur (station)': 'స్టేషన్ ఘన్‌పూర్', palakurthi: 'పాలకుర్తి', dornakal: 'డోర్నకల్', narsampet: 'నర్సంపేట',
  parkal: 'పరకాల', 'warangal west': 'వరంగల్ పశ్చిమ', 'warangal east': 'వరంగల్ తూర్పు', waradhanapet: 'వర్ధన్నపేట', wardhannapet: 'వర్ధన్నపేట',
  bhupalpalle: 'భూపాలపల్లి', bhupalpally: 'భూపాలపల్లి', pinapaka: 'పినపాక', yellandu: 'ఇల్లందు', palair: 'పాలేరు', madhira: 'మధిర',
  wyra: 'వైరా', sathupalle: 'సత్తుపల్లి', sathupalli: 'సత్తుపల్లి', kothagudem: 'కొత్తగూడెం', aswaraopeta: 'అశ్వారావుపేట',
  bhadrachalam: 'భద్రాచలం',
  // other names used by the imported plans
  'adilabad rural': 'ఆదిలాబాద్ రూరల్', 'adilabad urban': 'ఆదిలాబాద్ అర్బన్', utnoor: 'ఉట్నూరు', ichoda: 'ఇచ్చోడ', kagaznagar: 'కాగజ్‌నగర్',
  koutala: 'కౌటాల', jannaram: 'జన్నారం', mandamarri: 'మందమర్రి', 'hyderabad north': 'హైదరాబాద్ ఉత్తర', 'hyderabad central': 'హైదరాబాద్ మధ్య',
  'hyderabad south': 'హైదరాబాద్ దక్షిణ', patancheruvu: 'పటాన్‌చెరు', 'ibrahimpatnam–lb nagar': 'ఇబ్రహీంపట్నం–ఎల్‌బీ నగర్', narayanapet: 'నారాయణపేట',
  armoor: 'ఆర్మూర్', bhupalapally: 'భూపాలపల్లి', raghunadhapalem: 'రఘునాథపాలెం', nelakondapalli: 'నేలకొండపల్లి',
}
const TAGS: Record<string, string> = { sc: 'ఎస్సీ', st: 'ఎస్టీ', urban: 'అర్బన్', rural: 'రూరల్' }

function one(part: string): string | null {
  const k = part.trim().toLowerCase()
  if (NAMES[k]) return NAMES[k]
  // "Name (SC)" / "Name (ST)"
  const m = /^(.*?)\s*\((sc|st)\)$/i.exec(part.trim())
  if (m) { const b = one(m[1]); return b ? `${b} (${TAGS[m[2].toLowerCase()]})` : null }
  // "Name district"
  const d = /^(.*?)\s+district$/i.exec(part.trim())
  if (d) { const b = one(d[1]); return b ? `${b} జిల్లా` : null }
  return null
}

/** Telugu form of a district, PC or AC name when known; otherwise the name unchanged. Handles "A–B" joins. */
export function teName(name: string): string {
  const whole = one(name)
  if (whole) return whole
  const parts = name.split(/(\s*[–-]\s*)/)
  if (parts.length > 1) {
    let hit = false
    const out = parts.map((p, i) => { if (i % 2) return p; const t = one(p); if (t) hit = true; return t ?? p })
    if (hit) return out.join('')
  }
  return name
}
/** Name in the chosen language. */
export const nameIn = (lang: Lang, name: string) => (lang === 'te' ? teName(name) : name)
export function useName() {
  const lang = useLang()
  return (n: string) => nameIn(lang, n)
}

/** "12. Nirmal (SC)" style label: number kept, name in the chosen language (read when a map is built). */
export function labelIn(s: string): string {
  if (getPrefs().lang !== 'te') return s
  const m = /^(\s*(?:AC|PC)?\s*\d+\.?\s+)?(.*)$/.exec(s)
  return m ? `${m[1] ?? ''}${teName(m[2])}` : s
}
