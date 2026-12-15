# Telangana delimitation – imported mapping models

Hand-over package for the Telangana State Dashboard (React + TypeScript).
Everything here was built between 3 and 12 December 2026 for a political-strategy client (BJP), working
on the **next delimitation of Telangana Assembly (AC) and Lok Sabha (PC) seats on Census 2011 population**.
Read `CONTEXT.md` for the story, rules and decisions. This file explains each model technically.

* Total: 23 model / study folders + shared data + web exports.
* Most models are **Python 3 batch scripts** that read Census 2011 + shapefiles, enumerate or search seat
  maps, and write JSON/pickle results, JPG/PNG maps and a Telugu PDF report (HTML → PDF with Playwright).
* One model is already a **browser app** (`adilabad-dashboard/`, plain JS) and is the best starting point
  for the React port.
* For the dashboard you usually do **not** need to run the Python: use `_web-exports/` (ready GeoJSON in
  WGS84 + `plans_catalog.json` with every final plan's seats and numbers).

---------------------------------------------------------------------------------------------------------

## 0. Quick start for the integrating developer

```
imported-models/
├─ README.md            ← this file
├─ CONTEXT.md           ← whole conversation: asks, rules, decisions, versions, open items
├─ _web-exports/        ← START HERE for React: GeoJSON layers + plans_catalog.json (see its README)
├─ _screenshots/        ← screenshots of the 3 existing HTML pages (dashboard, ensemble, PC groupings)
├─ _shared-data/        ← raw inputs (census xlsx, shapefiles, Form 20, caste) + rebuilt intermediates
├─ _tools/              ← setup_paths.sh (recreate sandbox paths), export_web.py (makes _web-exports)
├─ <model folders>/     ← one folder per model, SAME names as the original project folders
│    ├─ FILES.md        ← auto index of every file in the folder
│    └─ PATHS.md        ← every hard-coded path in that folder's code and how it is satisfied
├─ Mandal_Telangana.shx, TS_District_Boundary_33_FINAL.shx   (kept at root because code points there)
```

### Run the Python models

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install geopandas pyogrio shapely pandas numpy openpyxl matplotlib networkx scipy pyarrow rasterio ortools pillow
npm i playwright pptxgenjs @fontsource/noto-sans-telugu && npx playwright install chromium   # only for PDF/PPT output
bash _tools/setup_paths.sh            # links /tmp/... paths the scripts expect to files in this package
# if /mnt/project-files cannot be created on your machine:
bash _tools/setup_paths.sh --rewrite  # rewrites '/mnt/project-files' in every .py/.js to this folder's absolute path
python3 _tools/export_web.py "$PWD" /tmp/webout   # regenerates _web-exports (proves the chain works)
```

Notes on running:
* The code was written as fast analyst scripts, not a library: absolute paths, `exec(open(...))` of
  sibling scripts, `os.chdir` into scratch folders, Telugu strings inline. `PATHS.md` in every folder lists
  each path. Scripts that write PDFs expect Chromium via Playwright (`pdf*.js`, run with `node`).
* Coordinate system everywhere in Python: **EPSG:32644 (WGS 84 / UTM 44N), metres**. `_web-exports` is EPSG:4326.
* Telugu text in PDFs needs the Noto Sans Telugu font (`@fontsource/noto-sans-telugu`; woff2 copies in
  `population-growth-study/`). PIL cannot shape Telugu, so all labelled pages go through HTML/Chromium.
* Some intermediates were never saved (Overture village points, some pickles); `PATHS.md` marks them
  "not saved" and says which script recreates them. Final results of every model ARE saved (JSON/pkl/jpg/pdf).

---------------------------------------------------------------------------------------------------------

## 1. Shared building blocks (used by many models)

### 1.1 Population data (Census 2011)
| file | what | used by |
|---|---|---|
| `_shared-data/census/Telangana_2011_Census_V1.xlsx` | **PRIMARY** statewide village file from the user (Sheet1: `old_district, old_mandal, new_district, new_mandal, village_name_2011, Urban/Rural, No_HH, TOT_P, …, P_SC, P_ST, P_LIT …`, 11,055 rows). Drop `new_district == "Transferred to AP (Polavaram)"` (1,90,304) → state 3,50,03,674. | dashboard (units2.py), TS179, TSFD179, D33-04 recheck |
| `_shared-data/census/Nirmal_District_2011_census_roundup_V1_upload.xlsx` | user's erstwhile-Adilabad village workbook (sheets `Compleate Dist`, `Villege Wise`, `2011 Urban Towns`, `Nirmal District`) | all Adilabad/Nirmal models up to 7 Dec; village splits (Soan, NR, Mudhole) |
| `nirmal-census-review/…_V2_corrected.xlsx` | same workbook after our corrections (Devapur CT, Thimmapur CT, label errors) | adilabad baseline, dashboard agg.py |
| `_shared-data/census/Telangana_33_district_SC_ST_2011.xlsx` | 33-district totals, SC, ST (= `nirmal-deep-study/inputs/scst.xlsx`) | SC-seat, 179/182, PC models |
| `_shared-data/form20/Nirmal_District_Census_Exercise_2026.xlsx` | sheet `Form 20` = mandal-wise 2023 (Assembly) and 2024 (Lok Sabha) BRS/INC/BJP/Others %, for Khanapur, Mudhole, Nirmal ACs; `Mandal Censes`; `Villege Wise data`; `State Muslim Data` (Muslim count by 2011 tahsil) | vote estimates, Muslim % |
| `_shared-data/caste/Nirmal_voter_caste_subcaste.xlsx` | voter caste / sub-caste % for 8 Nirmal mandals | nirmal-plan21 (subcaste.py) |
| `adilabad-computer-maps/v2023.csv`, `adilabad-pc/ls2024_segments.csv` | 2023 AC result shares and 2024 LS segment shares (ECI) for erstwhile Adilabad ACs | vote estimates outside Nirmal |
| `adilabad-computer-maps/f20units.json` | Form 20 shares per Nirmal mandal (`y23`/`y24` = [BRS, INC, BJP, Others]) with the Mudhole 2023/2024 swap fixed | all Nirmal vote estimates |
| `nirmal-deep-study/mus_fix.json` | Muslim estimate per Nirmal mandal [muslims, pop] (Nirmal town 35.8% from Census) | Muslim % |

### 1.2 Geography
| file | what |
|---|---|
| `_shared-data/shapefiles/Mandal_Telangana.*` | user's 621 current mandals (fields District, Mandal; **no population**). UTM 44N. |
| `_shared-data/shapefiles/TS_District_Boundary_33_FINAL.*` | 33 districts |
| `_shared-data/derived/units.gpkg` + `adj.json` | erstwhile Adilabad as 70 census units (shapefile mandals dissolved to census mandals: Bhoraj+Jainad+Sathnala, Boath+Sonala) with pop/sc/st/old-AC split; adjacency = shared border > 200 m |
| `_shared-data/derived/units2.gpkg` + `adj2.json` | same, 71 units: Nirmal Rural split into its two real polygons **W (19,154 people, 14 villages)** and **E (12,880)** |
| `adilabad-geography/data/units.gpkg` | 73 mandal polygons (district, name, area, parts) used by the later map scripts |
| `adilabad-geography/mandal_borders.csv` | 171 touching mandal pairs with rivers/forest/ridge/road crossing, barrier class and **road link strength** (strong/medium/weak/none) |
| `telangana-179-erstwhile/units.gpkg` + `adj.json` | **statewide 780 units**: 33-district mandals, GHMC wards (2011 pop), big urban mandals split into equal-area parts; fields `uid, name, en, kind, nd (33-district), cm, ed (erstwhile district), pop, sc, st` |
| `present-constituencies/ac2008_ts.gpkg` | present 119 ACs (2008 Order) from DataMeet, with PC numbers |
| `*cells.pkl` (d33-04, d33-05, adb179-07-08) | approximate village areas = Voronoi cells of Overture Maps village points clipped to the mandal; used to draw split lines (approximate, no official village polygons exist in our data) |

### 1.3 Core rules coded in almost every model (details and reasons in CONTEXT.md)
* **Seats per area** = population ÷ average. 182 ACs → avg **1,92,328**; 179 ACs → **1,95,551** (state 3,50,03,674).
* **Band**: every AC within **±10 %** of the average used (state average for "erstwhile district as one unit"
  plans; **district average** for "inside 33 districts" plans, Commission practice). ±20 % used only as a first filter.
* **Units**: whole mandals; a village split only when no whole-mandal plan works (named villages listed).
* **Contiguity**: every seat must be ONE piece on the real map (union buffer 30–40 m) – graph adjacency alone hid broken seats twice.
* **Basar must be in the same seat as Mudhole** (Basar–Tanoor corner contact in the shapefile is not real).
* **SC seats**: state SC 15.45 % → 28 SC seats (179 or 182), 1,93,171 SC people per SC seat; split to districts by
  **largest remainder**; inside a district the highest-SC% seat(s) become SC. **SC seats must never touch each other.**
* **ST seats**: statewide by highest ST% (16 on 179, 17 on 182) – concentration rule, not district quota.
* **PCs**: 26 PCs of 7 ACs (182) or 23×7 + 3×6 (179); an AC wholly in one PC; PC SC = top 4 by SC %, ST = top 2 by ST %.
* **Vote estimate for a new seat** = population-weighted average of mandal (Nirmal, Form 20) or old-AC (elsewhere) party shares; 2023 Assembly is the main base, 2024 LS secondary. Shown only for the AMR seat unless full Form 20 exists.
* **Muslim %** = 2011 tahsil Muslim count shared over the tahsil's **non-SC/ST** population (v2 method, from 9 Dec).
  Tables show SC + ST + Muslim + OBC/OC(rest) = 100.

---------------------------------------------------------------------------------------------------------

## 2. Models, in the order they were built

Legend: **Status** FINAL = what the user kept; REF = kept for reference; SUPERSEDED = replaced (kept for history).

### 2.1 `adilabad/` – baseline seat counts (3 Dec) · SUPERSEDED (basis changed)
* **Maps/does:** first workbook of seats for erstwhile Adilabad's 4 districts on 182 ACs (elector basis 1.95 lakh ±10%).
* **Inputs:** roundup V2 xlsx; `dist182.csv`, `mandal_scst.csv`. **Outputs:** `Adilabad_Delimitation_Baseline_v4.xlsx` (sheet `Scenario_182`).
* **How:** sums whole 2011 mandals per AC; checks band. **Run:** `python3 build_baseline_v4.py`. Libs: pandas, openpyxl.
* Superseded on 4 Dec when the user moved to the population basis (Nirmal = 4 ACs).

### 2.2 `nirmal-delimitation/` – Nirmal 3-seat and 4-seat combinations (3 Dec) · SUPERSEDED by deep study
* **Maps:** all contiguous whole-mandal splits of Nirmal's 19 mandals into 3 seats (80 found) and the 4-seat "Map 2".
* **Inputs:** census roundup; hand-entered adjacency (corrected from the user's official map photo, see CONTEXT). **Outputs:** `Nirmal_Delimitation_Combinations_v2.xlsx`, `maps-4seat/*.png`, `report/*.pdf`.
* **How:** brute-force partitions, contiguity check, ±10% band, 2023 AC shares applied uniformly. Libs: openpyxl, scipy, PIL.
* **Run:** `build_nirmal_combinations_v2.py`; maps `maps-4seat/drawmaps.py`; report `report/build_doc.py`.

### 2.3 `adilabad-computer-maps/` – exhaustive seat-map ensemble, 15 ACs (4 Dec) · REF
* **Maps:** EVERY contiguous whole-mandal plan per district (Adilabad 677, Asifabad 6, Mancherial 217, Nirmal 90 = 990) on 182, ±20% then fixable to ±10%; Lok Sabha groupings (511).
* **Inputs:** `units.gpkg`/`adj.json` (built by `build_units.py`), `v2023.csv`, `ls2024_segments.csv`, Form 20 (`f20.py` → `f20units.json`).
* **Outputs:** `results.json` (best plan per district + summaries), `*.jpg` maps, `index.html` (artifact page), `report/Adilabad_Delimitation_Primary_Study.pdf`.
* **How:** `enumerate_plans.py` = recursive exact enumeration of connected partitions with population pruning; `metrics.py` = Commission-likeness score = average rank of (people to move to reach ±10%, Polsby-Popper compactness, old-AC core retention); `rescore.py`/`nirmal20.py` = vote leads. PC grouping `pc*.py`.
* **Run:** `build_units.py` → `enumerate_plans.py` → `metrics.py` → `draw.py` → `page.py`. Libs: geopandas, shapely, matplotlib.

### 2.4 `adilabad-pc/` – Lok Sabha grouping page (4 Dec) · SUPERSEDED (182 elector basis)
* Single static page `index.html` (3 grouping options, SC/ST %, 2024 BJP-vs-INC) + `ls2024_segments.csv`. No build script (hand-built page).

### 2.5 `nirmal-deep-study/` – 90 Nirmal plans deep study (4 Dec) · REF (v7 latest)
* **Maps:** the 90 whole-mandal 4-seat Nirmal plans: band fixes by village moves, SC/ST/women risk, Muslim %, BRS→INC scenarios, AMR seat variants.
* **Inputs:** `f20units.json`, `inputs/caste.xlsx`, `inputs/scst.xlsx`, `mus_fix.json`, ensemble pickles. **Outputs:** `Nirmal_Delimitation_Deep_Study_v7.pdf` (88 p), `AMR_Top10_Nirmal.pdf`, `amr.json`.
* **How:** `deep1-3.py` scenario engine; `scen.py` win shares; `amr.py`/`amr2.py` AMR-seat ranking; `build_nd.py` report. Libs: shapely, matplotlib, openpyxl.

### 2.6 `nirmal-plan21/` – single-plan (#21) client study + top-5 alternatives (5 Dec) · REF
* **Maps:** plan #21 (AMR seat = Nirmal town + Nirmal Rural + Sarangapur + Waddyal village) and #26/#28/#29/#16/#4; win probabilities with anti-incumbency on the sitting party.
* **Files:** `data.py` (seats), `model.py` (Monte-Carlo win share: 2023 base, 0–80% INC→BRS, anti-incumbency 0–8, error ±2), `maps.py`/`maps_h.py`, `subcaste.py` (recovers true counts from % shares via LCM), `build*.py` + `pdf*.js`; `top5/` same for 5 plans (`dataP.py`, `buildP.py`, `combine.py`, `qa.py`).
* **Outputs:** `Nirmal_Plan21_Study*.pdf`, `top5/Nirmal_Delimitation_Final.pdf` (99-page file the user printed), `Nirmal_QA_Briefing.pdf`, `Nirmal_DraftV8_vs_Plan21.pdf`.

### 2.7 `nirmal-six-plans/` – maps + Form 20 only docs (6 Dec) · REF
* `parse90.py` rebuilds the 90 plans from the deep-study PDF appendix text (`pdftotext -layout`), `score90.py` village moves + win chances, `data6.py`/`maps6.py`/`build6.py` six-plan doc, `top15.py` next-15 doc, `chk.py` independent checks, `extrep.py` review of an outside report, `one6.py` single plan #6.

### 2.8 `sc-seats-district/` – SC seats per district, all 33 (6 Dec) · FINAL rule
* `calc.py`: state SC share × seats → 28; largest remainder over district SC populations; outputs `calc.json` (also used by pc26). `build.py`+`pdf.js` → PDF.

### 2.9 `telangana-179-statewide/` – 179 AC / 26 PC estimate at district level (6 Dec) · SUPERSEDED by TSFD179-01
* `c1.py` Huntington-Hill seats per district, `st.py` ST concentration rule, `pc.py` PC grouping, `maps.py`, `build.py`.

### 2.10 `adilabad-geography/` – natural boundaries layer (6 Dec) · FINAL data layer
* **Maps:** rivers, hill belt, forests/Kawal, highways, rail, ST belt, and a barrier + road-link class for all 171 mandal borders.
* **Inputs:** mandal shapefile; Overture Maps (roads, water, land use; release 2026-11-18, read from S3 with pyarrow), SRTM 30 m, ESA WorldCover 2021, protected areas.
* **Outputs:** `mandal_geography.csv`, `mandal_borders.csv`, `data/{units,rivers,mainroads,pa}.gpkg`, `overview.jpg`.
* **Run:** `scripts/build.py` (needs network to Overture S3/AWS), `scripts/map.py`, `ov2.py`. Libs: geopandas, pyarrow, rasterio.

### 2.11 `adilabad-179-plan/` – erstwhile Adilabad on 179 ACs (6–10 Dec) · the main plan family
Shared engine: `all-plans/plans.py` (loads `units2.gpkg`, Muslim estimate, defines seat lists V3/KST/EAST7, `seats()`, `reserve()`), `all-plans/maps.py` (map style), `compare5/seatsC.py` (**all coded plans in one dict `PLANS`**, vote estimate `votes()`, split units for Soan/Ashta), `compare5/mapsC.py`.

| sub-folder | plans | status |
|---|---|---|
| root `*.py` | first 14-seat plans (A#4084+B#5596, no-Kubeer, NR-W+Mudhole, Khanapur ST, full NR); enumeration `search.py`, `enum2.py`, `pair.py`, `khan*.py` | SUPERSEDED (broke Basar rule / Boath seat in 2 pieces) |
| `all-plans/` | ADB179-01, -02, -03 (coded 7 Dec), ADB179-04 (`p04.py`, `run04.py`, `build04.py`: village-level AMR seat) | REF |
| `adbn/` | ADBN-01, -02, -03 natural-boundary plans: `enumN.py` all touching plans, `score.py` road-link spanning-tree cost, `nonadj.py` SC non-adjacency, `seats.py PLAN=0x`, `mapsN.py`, `build.py` | REF (ADBN-01 breaks SC rule) |
| `compare5/` | 5-plan comparison PDF + 17-slide client PPT (`ppt/deck.js`, pptxgenjs) | REF |
| `adb179-05-06/`, `adb179-07-08/` | ADB179-05/06/07/08/07b/07c built around a 13-seat map photo (ADB13-01) | REF; **ADB179-08 recommended** in the AMR final doc |
| `amr-final/` | `AMR_Final.pdf` (22 pages: ADB13-01, 05, 07, 07b, 07c, 08) | FINAL for the erstwhile-unit basis |
| `d33/` | D33-01 … D33-05: 179 plans **inside the 33 districts** (`seats.py`, `enumd.py`, `nirmal2.py`, `maps33.py`) | see below |
| `d33/d33-04/` | **D33-04 = the user's PRIORITY Nirmal plan**. Village splits Kubeer→Bhainsa (9 villages) and Mamda→Khanapur (11). `kubeer.py`/`mamda.py` Voronoi village cells, `split.py`/`pick.py`/`kopt.py` search, `recheck/recheck.py` **independent village-level recheck from V1** (authoritative numbers), `recheck/maps.py` + `build.py` final PDF v4 | **FINAL** |
| `d33/d33-04/state10/` | D33-04S1/S2 state-average variants (`cells.py`, `graph.py`, `beam.py`, `sa.py` simulated annealing, `variants.py`) | REF only, user rejected |
| `d33/d33-05/` | horizontal seats variant (`ls2.py` local search, `ilp.py`) | REF |
| `direction-test/` | DIR series: simulates the Commission starting from each corner (`core.py`, `run.py`, `erst.py`, `maps.py`, `build.py`) | REF |

**Key D33-04 numbers (recheck on V1, 9 Dec):** district 7,09,418, avg 1,77,354 (band 1,59,619–1,95,090).
AMR seat (Dilawarpur, Sarangapur, Narsapur G, Kuntala, Lokeshwaram, Kubeer minus 9 villages) 1,93,126 (+8.89%) SC 16.35 ST 16.54 Muslim 7.17 → general;
Bhainsa–Mudhole 1,91,108 SC 16.35; Nirmal Town 1,63,900; **Khanapur SC** 1,61,284 (−9.06%) SC 17.41.

### 2.12 `adilabad-dashboard/` – interactive seat-drawing dashboard (7 Dec) · FINAL tool → **port to React**
* **What it does:** user taps mandals → locks seats → the page enumerates all ways to draw the remaining seats
  (exhaustive ESU-style search + random restarts, cap 2k–1 lakh), checks band, one-piece, Basar-with-Mudhole,
  SC non-adjacency, road links; assigns SC/ST with reasons; lists PC options (7+7 or 6+7+2 spill);
  sorts by Commission-likeness / BJP 2024 / BJP 2023 / equal population; presets ADB179-01/02/03, ADBN-02, D33-01/02;
  plan codes `E-xxxxx` (E179), `D-xxxxx` (D179), `K-xxxxx` (D182); saves to localStorage.
* **Files:** `core.js` (pure engine: `makeCore(DATA)` → regions, onePiece, stat, feasible, generator search `esu`/`solve`, `Search`),
  `app.js` (UI, presets, reservations `reserve()`, PC options `pcOptions()`), `tpl.html` (layout/CSS), `data.json`
  (74 units: `n` name, `d` district, `p` pop, `sc`, `st`, `mu` Muslim est., `v23` [BJP,BRS,INC], `v24` [BJP,INC], `old` old-AC split, `path` SVG path in a 1000×597 box, `cx,cy`, `area`, `per`, `np` pieces; `adj` edges `[a, b, km, roadLevel, barrier, roadsText, svgPath, pieceContacts]`; `dist` district outline paths),
  `build.py` (inlines everything into `index.html`), `units2.py` (rebuilds `data.json` from a census xlsx), `units.py` (older roundup version), `agg.py` (roundup xlsx → `newmandal.csv`).
* **Run:** open `index.html` in a browser. Rebuild data: `python3 units2.py <census.xlsx>` then re-add the Mudhole–Lokeshwaram (Ashta) link edge (units2 overwrites it) and `python3 build.py`.
* **Known data issue:** V1 census has Naspur 3,024 / Mancherial 1,60,528 (old file 73,617 / 89,935); use the old split (see CONTEXT).
* **14 Dec 2026 – new tab "పది కూర్పుల మ్యాప్‌లు" (opens first):** the 10 ADBM models (`adilabad-10-models/`) as maps – model picker with likelihood %, seat fills, SC hatch / ST dots, seat codes ADI-1…NIR-4, compass, neighbour districts, Maharashtra label, legend under the map, seat table with reservation reason, PC note.
* **15 Dec 2026 – new tab "ఒక సీటు: పది కూర్పుల్లో":** pick one Assembly seat (or "the seat containing mandal X") and see its 10 versions side by side, same frame and scale: mandal boundaries + names, other seats dashed, population/deviation/SC/ST, area km², shape score (Polsby-Popper 4πA/P²), mandal frequency bars (x/10), and a table grouping identical versions ("రకం A/B…"). Adilabad Rural/Mavala and Bhainsa/Sarangapur are merged as one seat each (name changes by model). `adbm.json` seats now carry `area`, `pp`. Open directly with `index.html#one-seat`.
  Files: `adbm_data.py` (builds `adbm.json` from `adilabad-10-models/final.pkl` + `adilabad-geography/data/units.gpkg` + `telangana-179-erstwhile/units.gpkg`), `adbm.js` (tab UI), `build.py` now also inlines `adbm.json` + `adbm.js`.
* **Port to React:** keep `core.js` as a TS module (no DOM), make `data.json` a typed import, rebuild the UI in React; the SVG paths can be replaced by `_web-exports/adilabad_units_2011.geojson`.

### 2.12b `pc-editor/` – pick a Lok Sabha seat and re-draw its Assembly seats (12 Dec) · NEW TOOL
* Single page `pc-editor/index.html`: choose any of 16 plans, see which PCs are ST/SC/general on a state map, pick one PC, tap mandals to move them between its ACs; population ±10 %, SC/ST %, reservation and one-piece checks update live. See `pc-editor/README.md`. Good template for the React version.

### 2.12c `adilabad-10-models/` – ADBM-01..10, 10 Commission-likely 179 models for erstwhile Adilabad (13 Dec) · FINAL
* 15 ACs inside the 33 districts (Adilabad 4, Asifabad 3, Mancherial 4, Nirmal 4), whole mandals (Nirmal Rural one unit), ±10 % of district average. See `adilabad-10-models/README.md`.
* Maps: tab 1 of `adilabad-dashboard/index.html`; GeoJSON `_web-exports/plans/ADBM-xx_acs.geojson` + `plans_catalog.json` entries (made by `_tools/export_adbm.py`).

### 2.13 `telangana-179-erstwhile/` – TS179-01 statewide 179 AC / 26 PC on the 10 erstwhile districts (7 Dec) · REF
* **Inputs:** V1 census, mandal shapefile, GHMC ward 2011 populations (`ghmc_ward_2011.txt`) + OSM ward shapes (`ghmc_wards_osm.geojson`).
* **Pipeline (`scripts/`):** `units.py` (780 units incl. wards, urban splits) → `split.py` → `engine.py`/`grow.py` (region-grow + recombination search per erstwhile district) → `assemble.py` → `stage2.py` (SC/ST allocation) → `repair.py` (SC non-adjacency repair, args: district seed iters) → `stage3.py` → `pcs.py` (PC tree partition) → `final.py` → `final.json`, `acs.gpkg` → `maps.py` → `build.py`+`pdf.js`. `cpsat.py` = OR-Tools CP-SAT experiment; `amr4/` = AMR-seat exercises.
* **Outputs:** `final.json` (179 ACs, 26 PCs), `acs.gpkg`, `maps/*.jpg`, `TS179-01_Telangana_179_Statewide.pdf`.

### 2.14 `nirmal-sakshi-check/` – check of a newspaper's 4-seat Nirmal proposal (7 Dec) · REF (code NRL-SK1)
* `run.py` evaluates the Sakshi proposal (band, SC rank, vote estimate) and makes the PDF.

### 2.15 `pc26-commission-method/` – Commission numbering + 26 PCs on 33 districts (8 Dec) · REF
* `adj.py` district adjacency, `search.py` 7-AC district blocks, `draft.py`/`draft2.py` PC drafts (182: TSPC26-01/02), `d179.py`/`draft179.json` (179: TSPC179-01), `res.py` reservations, `ilp.py`, `st.py`, `map*.py`, `build*.py`. Outputs `TSPC*.pdf`, `map_*.png`, `*.json`.

### 2.16 `telangana-full-delimitation-179/` – TSFD179-01 full statewide delimitation, 33 districts (8 Dec) · FINAL statewide base
* `engine.py` (graph of 780 units, spanning-tree sampling), `enumx.py` (exhaustive per district, ±10% of district avg; Khammam ±15%), `assign3.py` (AC → PC labelling by cluster backtracking, PC contiguity + compactness), `final.py` (numbering: 2011 Census district order, N→S rows, first row E→W) → `final.json`, `fmap.py` maps, `rep.py` report, `hyd.py` Hyderabad.
* **Gap:** `final.py` execs `assign2.py`, which was not saved (`assign3.py` is the later version). `final.json` is the saved result.

### 2.17 `present-constituencies/` – present 119 ACs / 17 PCs + numbering paths (10 Dec) · REF (CUR-01, ER-01)
* `cur.py` maps with Commission zig-zag numbering, `curdoc.py` PDF; `erstwhile/erst.py` how present ACs sit in 33 districts (`er_ac.csv`, electors 2025), `erdoc.py`.

### 2.18 `adilabad-nonst-pc/` – making Adilabad Lok Sabha seat general (10–12 Dec) · FINAL (ADBNST-01/02)
* `regroup.py` regroups TSFD179-01 ACs into PCs (only 5 north PCs) → `new.json`; `maps.py`, `build.py`; `v2/` east regrouping (`regroup2.py`, ADBNST-02); `combos/` 6 combinations on one page (RES-COMBO-01); `xl.py` Excel export; `formats/` xlsx + JPGs for the client.

### 2.19 `seats-179-vs-182/` (10 Dec) · REF – `c.py` seats per district on both totals, `b.py` one-page PDF.
### 2.20 `population-growth-study/` (11 Dec) · REF – 2011-basis seats vs 2029 voters; `data.py` holds every source number, `calc.py`/`calc2.py`, `build.py`.
### 2.21 `ap-delimitation-history/`, `mandal-split-precedents/` · research reports (HTML/PDF only, no model code).
### 2.22 `nirmal-census-review/` · data folder (corrected census workbook, mandal SC/ST roundup).

---------------------------------------------------------------------------------------------------------

## 3. How the models connect

```
census xlsx ─┬─► adilabad-dashboard/agg.py ─► newmandal.csv ─► adilabad-179-plan/build_units.py ─► units.gpkg/adj.json
             │                                                    └─► units2.py ─► units2.gpkg (NR split W/E)
             │        units2.gpkg ─► all-plans/plans.py ─► compare5/seatsC.py (ALL ADB179/ADBN plans) ─► maps/PDF/PPT
             │        adilabad-geography (road links) ─► adbn/score.py, dashboard data.json (adj road level)
             ├─► dashboard/units2.py ─► data.json ─► core.js/app.js (interactive) ─► direction-test/core.py
             ├─► d33-04/recheck/recheck.py (village level, authoritative D33-04 numbers)
             └─► telangana-179-erstwhile/scripts/units.py ─► units.gpkg (780) ─► TS179-01
                                                               ├─► telangana-full-delimitation-179 (TSFD179-01)
                                                               │       └─► adilabad-nonst-pc (ADBNST-01/02, RES-COMBO-01)
                                                               └─► pc26-commission-method (TSPC*) ◄─ sc-seats-district/calc.json
Form 20 xlsx ─► adilabad-computer-maps/f20.py ─► f20units.json ─► every Nirmal vote estimate
```

## 4. Dependencies summary
Python 3.11+: geopandas, pyogrio, shapely 2, pandas, numpy, openpyxl, matplotlib, networkx, scipy, pyarrow, rasterio, ortools (cpsat only), pillow.
Node 18+: playwright (Chromium) for HTML→PDF, pptxgenjs for the client deck. Fonts: Noto Sans Telugu, Nirmala UI (deck).
External data used once: Overture Maps 2026-11-18 (S3), SRTM, ESA WorldCover, DataMeet AC shapes, OSM GHMC wards.
