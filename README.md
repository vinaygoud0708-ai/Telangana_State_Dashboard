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
