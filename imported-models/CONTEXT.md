# CONTEXT – the whole conversation, for a developer who was not there

Project: "Delimitation Work Telangana", 3–12 December 2026.
User: a political analyst / campaign strategist working for the **BJP** (client). They read mostly on a phone,
asked for replies in simple Telugu from 3 Dec, and want client documents written as the team's own
"primary study" (ప్రాథమిక అధ్యయనం): no "computer estimate" wording; always state data sources, limits,
and "further analysis needed".
Key person in the plans: **AMR = Alleti Maheshwar Reddy, sitting BJP MLA of Nirmal**. Much of the work is
"which new seat is safest for AMR" ("AMR seat"): it must stay **general (not SC/ST)** and BJP-leaning.

---------------------------------------------------------------------------------------------------------

## 1. Background: the law and the numbers

* **Delimitation (Second) Bill 2026** (introduced 30 Nov, passed LS 1 Dec and RS 3 Dec 2026; needs ratification
  by half the states, then assent): latest published census = **2011** in practice; Lok Sabha and Assembly
  seats **+50 %**; AC total must be a whole multiple of PCs (s.8 proviso); criteria compactness, physical
  features, existing administrative boundaries, AC wholly inside a PC, SC where SC % comparatively large,
  ST where ST % largest (s.9); no court challenge (s.11). The words "district", "±10 %" and "rounding" do
  not appear: **±10 % and district-as-unit come from past Commission guidelines (2002/2004, AP 2007 draft papers), not the law.**
* Telangana: Lok Sabha 17 → 25.5 → **26**; Assembly 119 → 178.5 → **179** (not a multiple of 26) or **182** (26×7).
  The user said: work on **182** first, then **179** became the live alternative (most plans from 6 Dec are on 179).
  Precedents show Commissions always moved to the PC multiple (AP 1967 300→287, 1978 →294; Gujarat 168→182).
* State population 2011 (Telangana, after removing Polavaram mandals moved to AP): **3,50,03,674**.
  SC 54,08,800 (15.45 %), ST 31,77,940.
  * 182 ACs → average **1,92,328**; 179 → **1,95,551**.
  * SC seats = 28 on both (28.12 / 27.66); quota **1,93,171 SC people per SC seat**; ST seats 17 on 182, 16 on 179.
* Erstwhile (pre-2016) Adilabad district = 27,41,239 people, now 4 districts: Adilabad 7,08,972; Komaram Bheem
  Asifabad 5,15,812; Mancherial 8,07,037; Nirmal 7,09,418. Seats: 15 when kept inside the 4 districts
  (Adilabad 4, Asifabad 3, Mancherial 4, Nirmal 4); **14** when the erstwhile district is one unit on 179.

## 2. What the user asked, in order, and why

| date | ask (in their words, condensed) | why | result / code | where |
|---|---|---|---|---|
| 3 Dec | Start delimitation analysis with erstwhile Adilabad; Census 2011 + Form 20 | BJP wants to know how new seats may be drawn | baseline workbook (elector basis) | `adilabad/` |
| 3 Dec | Nirmal district seat options, all combinations, maps; plain language | AMR's district | 80 three-seat combos, 4-seat "Map 2" | `nirmal-delimitation/` |
| 3 Dec | Sent official map photo with corrections (which mandals touch) | our assumed adjacency was wrong | adjacency fixed from shapefile + their map | same |
| 4 Dec | Use **population** basis, not electors (Nirmal = 4 ACs) | Commission uses population | switched everywhere | — |
| 4 Dec | Run "computer seat-drawing" for all of erstwhile Adilabad | see all possible maps | 990 exact plans, Commission-likeness ranking, PC groupings | `adilabad-computer-maps/`, `adilabad-pc/` |
| 4 Dec | Deep study of all 90 Nirmal plans; BRS→INC scenarios; SC/ST/women; Muslim | find safest AMR seat | deep study v1–v7 | `nirmal-deep-study/` |
| 5 Dec | One client doc for plan #21; then "other top 5"; Q&A; check a "Draft v8" | brief party leaders + AMR | plan #21 docs, top-5, 99-page final (user printed it) | `nirmal-plan21/` |
| 6 Dec | Only maps + Form 20 per seat for 6 final plans, then next 15 | lighter print | 2 docs | `nirmal-six-plans/` |
| 6 Dec | SC seats per district for all 33 districts | which districts get SC seats | 28 SC, largest remainder | `sc-seats-district/` |
| 6 Dec | Statewide 179 AC / 26 PC estimate with SC/ST | bill math gives 179 | district-level estimate | `telangana-179-statewide/` |
| 6 Dec | Natural boundaries of erstwhile Adilabad (rivers, forests, roads) | Commission respects physical features | geography layer + road link per border | `adilabad-geography/` |
| 6 Dec | Erstwhile Adilabad as ONE unit on 179 with 4 BJP conditions (see §3.3) | test the "one unit" scenario | 14-seat plans, later coded ADB179-01..08 | `adilabad-179-plan/` |
| 7 Dec | **Give every map/plan a short code** (for their study references) | referencing | codes ADB179-xx, ADBN-xx, D33-xx, TS179-xx, … (§5) | all |
| 7 Dec | Natural-boundary Commission-style plans | earlier shapes were poor | ADBN-01/02/03 | `adilabad-179-plan/adbn/` |
| 7 Dec | Compare 5 plans; client PPT (big fonts, 16:9, weak-eyesight reader) | client meeting | comparison PDF v4 + 17-slide PPT | `compare5/` |
| 7 Dec | Interactive dashboard: tap mandals, lock seats, see all combinations | explore themselves | dashboard artifact | `adilabad-dashboard/` |
| 7 Dec | 179 plans kept **inside the 33 districts** (D33 series), AMR seat variants | the more likely Commission basis | D33-01…03 | `adilabad-179-plan/d33/` |
| 7 Dec | Full-state 179 plan on the 10 erstwhile districts | statewide picture | TS179-01 | `telangana-179-erstwhile/` |
| 7 Dec | Check a newspaper (Sakshi) 4-seat Nirmal proposal | outside proposal | NRL-SK1: 3 of 4 seats break ±10 % | `nirmal-sakshi-check/` |
| 8 Dec | Check a 13-seat map photo from another party (= AMR's own image, code ADB13-01) and build plans around it | AMR proposed it | ADB179-05…08, 07b/07c; AMR final doc (recommends ADB179-08) | `adb179-05-06/`, `adb179-07-08/`, `amr-final/` |
| 8 Dec | D33-04: AMR with Dilawarpur + Sarangapur, low SC, Nirmal 4 seats | **user's priority plan** | D33-04 with 2 village splits | `d33/d33-04/` |
| 8 Dec | Horizontal seats, bottom one SC | variant | D33-05 | `d33/d33-05/` |
| 8 Dec | How Commissions number ACs/PCs; plan 26 PCs first | Commission method | TSPC26-01/02, TSPC179-01 | `pc26-commission-method/` |
| 8 Dec | Full statewide delimitation on 179 with reservations | base for PC work | **TSFD179-01** | `telangana-full-delimitation-179/` |
| 9 Dec | Recheck D33-04 village by village on the primary V1 file | numbers must be exact | Kuchanpalle error found; FINAL v4 PDF | `d33-04/recheck/` |
| 9 Dec | Town & Khanapur to state average −5 % | test | impossible; S1/S2 variants built; **user rejected, kept D33-04 on district average** | `d33-04/state10/` |
| 10 Dec | Review Polytricks.in 26/182 list; Statistical Year Book 2015 | outside sources | reviews (no code kept) | — |
| 10 Dec | Make Adilabad Lok Sabha general (not ST); how long ST | client wish | ADBNST-01, -02, RES-COMBO-01 | `adilabad-nonst-pc/` |
| 10 Dec | Present ACs/PCs maps + numbering paths; how ACs sit in 33 districts | understand 2008 pattern | CUR-01, ER-01 | `present-constituencies/` |
| 10 Dec | One-page 179 vs 182 note | quick reference | note | `seats-179-vs-182/` |
| 10 Dec | Does the Commission's starting corner change seats/reservations? | risk test | DIR series | `adilabad-179-plan/direction-test/` |
| 11 Dec | 2011-basis seats vs 2029 voters | imbalance argument | study | `population-growth-study/` |
| 12 Dec | ADBNST-01 in Excel/PDF/JPG | client formats | `formats/` | `adilabad-nonst-pc/formats/` |
| 12 Dec | **This hand-over** to the React dashboard | integration | this package | — |

## 3. Rules and decisions agreed (apply them in the dashboard)

### 3.1 Data sources (priority order)
1. **Primary census = `Telangana_2011_Census_V1.xlsx`** (user, 7 Dec). The user said a corrected final version will come later; rerun the data builds when it arrives.
2. Erstwhile-Adilabad village workbook (user upload, corrected by us to V2) – used before 7 Dec and for village names.
3. Form 20 (2023 Assembly, 2024 Lok Sabha) **mandal-wise only for Nirmal** (Khanapur, Mudhole, Nirmal ACs). Outside Nirmal only AC-level ECI shares exist, so seat-level BJP leads outside Nirmal are rough.
4. Muslim counts by 2011 tahsil ("State Muslim Data" sheet); Nirmal town 35.8 % from Census.
5. Mandal shapefile from the user (621 mandals, no population). District shapefile (33).

### 3.2 Calculations
* Seats per district: population ÷ state average, **largest remainder** on 182 (= Huntington-Hill there);
  **Huntington-Hill** on 179 (largest remainder would give Mulugu 1 seat at +51 %). 179 vs 182 changes only
  Rangareddy 13→12, Medchal 13→12, Bhadradri 6→5.
* Band: ±10 % of the **district average** when seats stay inside districts (Commission practice; user decision 9 Dec),
  ±10 % of the **state average** when the erstwhile district is one unit. Asifabad 3 seats = −12.1 % (unavoidable).
* SC: 28 statewide, district split by largest remainder of SC population ÷ 1,93,171 (Nirmal 0.56 → 1 SC seat,
  Adilabad 0.51 → 0, cutoff 0.53/0.52); in a district the highest-SC% seat(s) are SC. Erstwhile Adilabad as one unit = 2.53 → 2 or 3.
* ST: by highest ST % statewide (concentration rule, as AP 2008: old Khammam got 5/10 ST).
* PC reservation: SC PCs = top 4 by SC % (26 × 15.45 % = 4.02), ST PCs = top 2 (2.36).
* New-seat vote % = population-weighted average of mandal shares (Form 20) – checked within 1–2 points of ECI totals.
  Scenarios in words, not codes: "all 2023 BRS votes go to Congress", "half go". Anti-incumbency hits the **sitting** party.
* Muslim % (from 9 Dec, v2): tahsil Muslim count spread over the tahsil's non-SC/ST population (flat % gave negative OBC+OC in tribal villages). Mark as estimate.
* Every table: SC + ST + Muslim + OBC/OC (rest) = **100**.
* Women's 1/3 reservation by rotation: method not fixed by the bill; every seat ~1 in 3 risk; keep a fallback for AMR.

### 3.3 Map/plan rules the user set
* Seats never cross the current district boundary (main basis) – except the "erstwhile one unit" plan family the user asked for separately.
* Every seat in ONE piece on the real map (union buffer test), not just graph adjacency (Boath seat and Mavala were broken once; Mavala really is 2 pieces – small piece = Waghapur village).
* **Basar always with Mudhole** (7 Dec).
* **SC seats never adjacent** to each other, under 2 or 3 SC seats (7 Dec, permanent).
* 4 BJP conditions for erstwhile-unit 179 plans (6 Dec): AMR seat = Nirmal Rural + Sarangapur side, no Nirmal town, not SC; no ST PC in erstwhile Adilabad; Mudhole not SC (Khanapur ST ok); the district's SC ACs not adjacent.
* AMR seat must stay general; AMR's PC general (added 7 Dec).
* Mudhole–Lokeshwaram link via **Ashta** village (user's local knowledge): treated as a weak road link.
* Nirmal Rural has 2 polygons (W 19,154 with 14 user-named villages; E 12,880); a seat with Nirmal Rural but not the town can break.
* Narsapur G: user says wholly in Nirmal AC (2011 census put 12 villages under Kuntala).
* Adjacency corrections from the user's official map (3 Dec): Laxmanchanda does NOT touch Khanapur (Mamda between); Kuntala does NOT touch Sarangapur (Narsapur G strip); Narsapur G touches Lokeshwaram; Nirmal town touches Soan.

### 3.4 Naming, codes and style
* **Plan codes** (user, 7 Dec): `ADB179-01…08, -07b, -07c` (erstwhile Adilabad one unit, 179), `ADBN-01…03` (natural boundaries),
  `ADB13-01` (13-seat photo plan; in documents never call it "theirs" or "client's"), `D33-01…05`, `D33-04S1/S2`,
  `TS179-01`, `TSFD179-01`, `TSPC26-01/02`, `TSPC179-01`, `ADBNST-01/02`, `RES-COMBO-01`, `NRL-SK1`, `CUR-01`, `ER-01`, `DIR-NE/N/NW/SW/SE`, `DIRU-NE/NW`.
  Dashboard ad-hoc plans: `E-xxxxx` (179 erstwhile), `D-xxxxx` (179 inside districts), `K-xxxxx` (182) – FNV hash of the seat lists.
* Otherwise plain words: no "P01/S1" style codes, no unexplained jargon; explain every number with its arithmetic.
* **Map colours** (user defaults): each AC its own light fill; **red PC line, black AC line, blue mandal line**, readable mandal names;
  PC colour band along each PC edge (PC1 gold, PC2 green); on "inside districts" maps each district boundary its own line colour (in legend),
  all AC boundaries one colour. Dashboard district colours: Adilabad #7c3aed, Asifabad #0e7490, Mancherial #c2410c, Nirmal #be123c.
* Client PPT: Nirmala UI, big fonts, 16:9. PDFs: A4, Telugu (Noto Sans Telugu), English footer.
* Do not state "BJP leads in N seats" outside Nirmal (no full Form 20 analysis); AMR-seat lead only, marked approximate.
* No full mandal-data list pages in plan files (7 Dec). Show OBC+OC and Muslim columns.

### 3.5 Edge cases and data errors found
* Form 20 Mudhole block: 2023 and 2024 columns swapped in the user's sheet (fixed in `f20units.json`).
* V1 census: **Naspur 3,024 / Mancherial 1,60,528 is wrong**; use Naspur 73,617 (SC 16,104, ST 2,272), Mancherial 89,935 (old file). The dashboard `data.json` still has the V1 values; `direction-test/core.py` patches them.
* V1 vs old file: Kuchanpalle (1,437) belongs to Soan, not Laxmanchanda (changes D33-04 Khanapur to −9.06 %, only 1,665 above the floor).
* Bhoraj, Sathnala (→Jainad) and Sonala (→Boath) have no separate 2011 data in the old file (V1 has them separately).
* Old roundup workbook: Devapur CT mis-tagged; Thimmapur CT ST% copy error; Bhainsa labelled "Basar", Dilawarpur labelled "Dasturabad" (fixed in V2).
* "Draft v8" outside plan used OLD 2011 mandal boundaries for Kuntala/Sarangapur/Laxmanchanda.
* Hanumakonda/Warangal: `scst.xlsx` has the pre-2021 composition (5/4 seats); units.gpkg gives 4/5.
* Hyderabad city PCs in TSFD179-01 are snake-shaped (few sampled maps). Khammam needed ±15 %.
* Village split lines (Kubeer, Mamda, Soan, Sarangapur, Bhainsa, Tanoor) are **approximate** (Voronoi of Overture village points); no official village polygons.

## 4. Versions: what changed and which is final

| topic | versions | FINAL |
|---|---|---|
| Nirmal 3/4-seat combos | v1 options A/B/C (wrong adjacency) → v2 80 combos → 4-seat Map 2 | superseded by deep study |
| Nirmal deep study | v1…v7 (Muslim fix in v6, AMR section 9/10, top-10) | v7 PDF |
| Nirmal single plan | #21 docs v1–v4 (portrait chosen), top-5 99-page file (printed; errata given in chat, not re-issued) | `top5/Nirmal_Delimitation_Final.pdf` + errata in memory |
| Erstwhile Adilabad 179 one-unit | first plans broke Boath one-piece and Basar rule → v3 → coded ADB179-01/02/03 → 04 (village AMR) → ADBN-01/02/03 → 05/06 → 07/08/07b/07c | **AMR_Final.pdf recommends ADB179-08** |
| Comparison of 5 plans | v1–v4 (v3 removed seat-wise BJP counts, v4 Ashta page) | v4 + PPT |
| Inside 33 districts (Nirmal) | D33-01 (AMR with Bhainsa) → 02 (no Bhainsa) → 03 (Sarangapur villages) → **04** (Dilawarpur + whole Sarangapur, Kubeer/Mamda splits) → recheck v1–v3 → **v4 with Commission-practice section**; 04S1/S2 state-average variants rejected; 05 horizontal | **D33-04 v4 (district average)** |
| Statewide | 179 estimate (6 Dec) → TS179-01 (erstwhile units) → TSPC26-01/02, TSPC179-01 → **TSFD179-01** (33 districts) | TSFD179-01 |
| Adilabad PC not ST | ADBNST-01 → ADBNST-02 (east regrouped) → RES-COMBO-01 (6 combos; combo 2 meets all wishes) | ADBNST-01 (formats delivered 12 Dec), ADBNST-02 |
| Dashboard | v1 (7 Dec) with old roundup → rebuilt on V1 census | `adilabad-dashboard/index.html` |

Superseded PDFs were left out of this package to keep it small (older deep-study versions, earlier 179 plan PDFs, D33-04 recheck v1–v3, individual top-5 plan PDFs). They remain in the project's shared folder.

## 5. Unfinished, broken or uncertain

* **Corrected final census file** promised by the user – not received yet. When it comes: rerun `adilabad-dashboard/units2.py`, `telangana-179-erstwhile/scripts/units.py`, `d33-04/recheck/recheck.py`, then `_tools/export_web.py`.
* Full Form 20 (booth/mandal) for Adilabad, Asifabad, Mancherial – not available; vote numbers there are AC-level approximations.
* Booth-to-village matching (Alam EPW method) not done; village assignments of Narsapur G and Nirmal Rural pieces to verify with polling-station lists.
* Ashta road link (Basar–Ashta–Lokeshwaram) and Kubeer–Kuntala (no road) need local checks.
* TS179-01: user objected that the Gond ST belt is cracked between PCs; option "TS179-02" (Nirmal with a Nizamabad-side PC) was offered, not built.
* Warangal non-SC swap variant (Geesugonda↔Narsampet) computed, no PDF.
* SIR 2026 final roll due 22 Dec 2026 – population-growth study to be redone.
* `telangana-full-delimitation-179/final.py` needs `assign2.py` (not saved); `state10/` S1/S2 need Overture village points (not saved); several `/tmp` pickles are intermediates (see each `PATHS.md`).
* Dashboard: `data.json` keeps the V1 Naspur error; the Mudhole–Lokeshwaram (Ashta) edge is hand-patched after `units2.py`.
* Mamda/Kubeer/Soan split lines are approximate (no village polygons).
* Women's reservation rotation method unknown.
* Bill status: still needs state ratification; 179 vs 182 not settled. Keep both bases in the dashboard.

## 6. How the pieces fit (for the dashboard)
* **Base layers:** `_web-exports/telangana_districts_33.geojson`, `telangana_mandals_621.geojson`, `telangana_units_780.geojson` (with pop/SC/ST), `present_ac_2008.geojson`.
* **Statewide plan:** `plans/TSFD179-01_acs.geojson` + `_pcs.geojson`; PC alternatives `ADBNST-01/02_pcs.geojson` reuse TSFD179-01 ACs.
* **Erstwhile Adilabad plans:** `plans/ADB179-*`, `ADBN-*` (14 ACs each, PC 1 = seats 1–7, PC 2 = 8–14).
* **Nirmal priority plan:** `plans/D33-04_nirmal_acs.geojson` (4 ACs with village splits).
* **Interactive engine:** port `adilabad-dashboard/core.js` to TypeScript; it works on any unit graph (`units` + `adj`), so it can later run on the 780-unit statewide graph.
* All numbers in `plans_catalog.json` were regenerated on 12 Dec 2026 from the code in this package and match the figures given to the user.
