# Telangana — Census 2011 on today's map

Interactive dashboard of Telangana: Census 2011 population, SC/ST, urban and Muslim figures on today's
33 districts, 621 mandals and 10,923 village / urban-area polygons, with ECI 2023 results and SSR-2025
electors for all 119 assembly constituencies. Built from the same design as the Adilabad delimitation dashboard.

## Run

```bash
npm ci
npm run dev        # http://localhost:5173
npm run build      # static site in dist/
```

Pushing to `main` deploys to GitHub Pages (`.github/workflows/deploy.yml`, Pages source: GitHub Actions).

## Data pipeline

Raw files live outside the repo (set `TELANGANA_RAW` to the folder holding them).

```bash
python3 scripts/eci.py      # ECI 2023 Form-21 PDF -> scripts/eci2023.json (all 119 ACs reconcile)
python3 scripts/build.py    # -> src/data/*.json|geojson and public/villages/<district>.geojson
python3 scripts/report.py   # -> DATA-AUDIT.md and data-errors.csv
```

Rules: Census 2011 only, nothing imputed; missing values show as unavailable. Electors / votes for part of an AC
are estimates (AC total × population share) and labelled so. City polygons that span several ACs are not split.
Village polygons are loaded per district when you zoom in, so the first load stays small.

## Delimitation scenario planner

Open **Scenario planner** in the header (or `#/planner`). Build your own proposed Parliamentary and Assembly
constituencies from districts, mandals and villages. This is a user-made proposal tool, not official boundaries.

- Pick an AC in the panel, then click areas: an area not in that AC joins it (moving out of any other AC); an area
  already wholly in it leaves it. "A click picks" sets district, mandal or village. Shift + drag paints several areas.
- Every village is in at most one AC (`assign: { villageId: acId }`), so nothing is counted twice. Names and colours
  never change boundaries or totals.
- Undo / redo (Ctrl+Z, Ctrl+Shift+Z), several plans saved in the browser (`tsd-plans-v1`), plan files (`.plan.json`).
- Totals roll up village → AC → PC → plan. Population, SC and ST are exact. Muslim figures exist only per 2011 tahsil:
  Exact (whole tahsils), Partial (a tahsil is split), Estimated (opt-in, tahsil share by population), Unavailable.
- Download PDF: choose the PCs to include; the map zooms to them with mandal borders and names (or shows all of
  Telangana), one page per PC, PC and AC tables, a mandal table (whole or part of each mandal in each AC) and an
  optional village table, plus data notes.
- Reverse mapping (header button, or `#/planner/reverse`): upload an Excel / CSV, PDF or photo (JPG / PNG) of a list
  of mandals or villages, or paste it. Names are matched to districts, today's mandals, 2011 mandals, towns, villages
  and today's ACs with a spelling-tolerant key, Census village codes and "X Mandal (Part):" context. Doubtful names
  are left for the person to pick, then the result is put on the map as an AC. Files are read in the browser:
  SheetJS for spreadsheets, pdf.js for PDF text, Tesseract OCR (English, optional Telugu) for photos and scanned
  pages. The OCR engine and language data are copied into `public/ocr` by `scripts/ocr-assets.mjs` before dev/build.

Code: `src/planner/` (model, history, rollup, geo, pdf, UI). Tests: `npm test`.

Boundaries come from `public/planner/villages.topo.json`, a shared-edge TopoJSON rebuilt with `npm run geometry`
(`scripts/coverage.py` turns the per-district village files into a gap-free, overlap-free partition, then
`scripts/topo.mjs` writes the TopoJSON). Re-run it after `build.py` changes the village files.

## Mapping models (`#/models`)

Finished plans and the seat-drawing tool from the separate delimitation analysis, handed over on the
`mapping-models` branch (`imported-models/`, see its README.md and CONTEXT.md). Code in `src/models/`.

- **Ready plans**: 17 plans with map files (TSFD179-01, TS179-01, ADBNST-01/02, ADB179-01…08/07b/07c,
  ADBN-01…03, D33-04). Map (AC fills, black AC lines, red PC lines, blue mandal lines), seat and Lok Sabha
  tables, Lok Sabha zoom, full screen, PDF, and "Edit in Scenario planner" (each village goes to the AC
  whose polygon holds its label point; the planner then recomputes totals from its own data).
- **Adilabad seat-drawing tool** (`#/models/draw`): TypeScript port of `adilabad-dashboard/core.js` + app.js
  rules (tap mandals, lock seats, exhaustive search for the rest, reservation by rank, Lok Sabha groupings,
  coded presets, PDF, full screen). Saved plans in localStorage `tsd-adb-draw-saved-v1`.
- **Lok Sabha seat editor** (`#/models/pc/<plan>/<PC>`): port of `pc-editor/` (16 plans, all but TS179-01).
  Pick a Lok Sabha seat, tap a mandal and move it to another Assembly seat of that Lok Sabha seat; population
  deviation, SC/ST/Muslim %, reservation (now vs before), one-piece, district and Basar-with-Mudhole checks
  update at once. Overview of ST/SC/general Lok Sabha seats, undo, reset, copy, full screen, PDF.
  Moves are kept per plan in localStorage `tsd-pc-editor-moves-v1`. "Edit this Lok Sabha seat" on each ready plan.
- Numbers are the model's own (Census 2011 V1 village file on mandal units), shown as delivered.
  Telugu helper words in unit names are translated to English; the documented Naspur/Mancherial fix is applied.

Rebuild the files in `public/models/` from a checkout of the hand-over:

```bash
git worktree add ../mm origin/mapping-models
node scripts/models.mjs ../mm/imported-models        # catalog, base layers, AC shapes, seat-drawing + Lok Sabha editor data
python3 scripts/models_pcs.py ../mm/imported-models  # Lok Sabha outlines (needs shapely)
```
