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
