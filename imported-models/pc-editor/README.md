# pc-editor – pick a Lok Sabha seat, move mandals between its Assembly seats

Added 12 Dec 2026 at the user's request: "in every map I want to select just a parliament seat and be able to
change the mandal composition of its assembly seats and check".

* `index.html` – single self-contained page (open in any browser; also published as a claude.ai artifact).
* `app.js` – all logic (vanilla JS, no DOM-independent split yet; easy to port to a React component).
* `tpl.html` – layout/CSS; `build.py` inlines `data.json` + `app.js` into `index.html`.
* `build_data.py` – builds `data.json` from the package (run `bash _tools/setup_paths.sh` first, then
  `python3 pc-editor/build_data.py . pc-editor/data.json && python3 pc-editor/build.py`).

## What the page does
1. Choose a plan (16 plans: TSFD179-01, ADBNST-01/02, ADB179-01/02/03/05/06/07/08/07b/07c, ADBN-01/02/03, D33-04).
2. Overview map + list: which Lok Sabha seats are **ST / SC / general** in that plan (state plans: ST = top 2 PCs by ST %,
   SC = top 4 of the rest by SC %; "అంచున" = within 1 pt (ST) / 0.5 pt (SC) of the next PC). Tap a PC to edit it.
3. Edit: tap a mandal (or mandal part / GHMC ward) → buttons move it to any other AC of that PC (non-touching ACs are marked).
4. Table updates at once: population, deviation vs the plan's average (district average for TSFD/ADBNST, state average
   1,95,551 for erstwhile-Adilabad plans, Nirmal average 1,77,354 for D33-04) with ±10 % tick, SC % / ST % with rank,
   Muslim estimate (Adilabad datasets), OBC+OC rest, AC reservation now vs before, one-piece check (unit graph),
   warnings: "district crossed", "SC seats adjacent", "Basar not with Mudhole".
5. Undo, reset PC, copy result text; moves are remembered in localStorage per plan (`pc-editor-moves`).

## Data model (`data.json`)
`datasets.{state|adb|nir} = {units:[{n,d,p,sc,st,mu?,path,cx,cy}], adj:[[i,j]], muslim}`; coordinates = EPSG:32644 metres / 100, y negated (SVG).
`plans[] = {code,title,ds,acs:[{no,name,d,units:[unit index],pc,res?}],pcs:[{no,name}],rule}`.
* state adjacency = `telangana-179-erstwhile/adj.json` (the graph TSFD179-01 was built on).
* adb adjacency from geometry, minus Basar–Tanoor (user rule), plus Ashta–Basar/Lokeshwaram links (user rule).
  Ashta village has no polygon: drawn as a 1.5 km disc on Mudhole's edge (approximate).
* AC reservation recomputed live: state plans ST = top 16 ACs statewide by ST %, SC = each district's original SC count
  given to its highest-SC % non-ST ACs; Adilabad plans ST 2 (+3rd possible), SC 2 (+3rd possible); D33-04 SC 1.
  On load every plan reproduces its original reservations exactly (checked).
* TS179-01 is not included: its ACs contain village-level splits that the 780-unit layer cannot represent.
