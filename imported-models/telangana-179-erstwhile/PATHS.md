# telangana-179-erstwhile: hard-coded paths

The scripts were written in a sandbox and use absolute paths. `/mnt/project-files/<folder>` = the folder of the same name in this package. `/tmp/...` paths are explained below. Run `bash _tools/setup_paths.sh` from the package root first.

| path in code | status | used in |
|---|---|---|
| `/mnt/project-files/adilabad-geography/mandal_borders.csv` | = this package (same folder name) | scripts/amr4/amr3r.py |
| `/tmp/font/package/files/noto-sans-telugu-telugu-400-normal.woff2` | Noto Sans Telugu font: npm i @fontsource/noto-sans-telugu (copies also in population-growth-study/*.woff2) | scripts/build.py |
| `/tmp/font/package/files/noto-sans-telugu-telugu-700-normal.woff2` | Noto Sans Telugu font: npm i @fontsource/noto-sans-telugu (copies also in population-growth-study/*.woff2) | scripts/build.py |
| `/tmp/g/raw.txt` | scratch text of a web page (population-growth-study); numbers are in data.py | scripts/wards.py |
| `/tmp/geo/gh.json` | GHMC ward boundaries (OSM 2016); saved as telangana-179-erstwhile/ghmc_wards_osm.geojson | scripts/units.py, scripts/wards.py |
| `/tmp/geo/m/M.shp` | linked by _tools/setup_paths.sh | scripts/match.py, scripts/split.py, scripts/units.py |
| `/tmp/s/assemble.py` | linked by _tools/setup_paths.sh | scripts/stage2.py |
| `/tmp/s/engine.py` | linked by _tools/setup_paths.sh | scripts/dbg.py, scripts/dbg2.py, scripts/dbg3.py |
| `/tmp/s/grow.py` | linked by _tools/setup_paths.sh | scripts/dbg4.py |
| `/tmp/s/stage2.py` | linked by _tools/setup_paths.sh | scripts/cnt.py, scripts/pcs.py, scripts/repair.py, scripts/stage3.py |
| `/tmp/up/c.xlsx` | linked by _tools/setup_paths.sh | scripts/adb.py, scripts/match.py, scripts/units.py |
| `/tmp/w/TS179-01.html` | pdf output | scripts/build.py, scripts/pdf.js |
| `/tmp/w/TS179-01_Telangana_179_Statewide.pdf` | pdf output | scripts/pdf.js |
| `/tmp/w/a2_units.pkl` | linked by _tools/setup_paths.sh | scripts/amr4/amr3.py, scripts/amr4/amr3e.py, scripts/amr4/amr3r.py, scripts/amr4/stsplit.py, scripts/amr4/west.py |
| `/tmp/w/a3_` | amr4 outputs (rerun amr3*.py) | scripts/amr4/amr3.py, scripts/amr4/amr3e.py |
| `/tmp/w/a3_out_` | amr4 outputs (rerun amr3*.py) | scripts/amr4/amr3e.py, scripts/amr4/amr3r.py |
| `/tmp/w/a3_rank_` | linked by _tools/setup_paths.sh | scripts/amr4/amr3r.py, scripts/amr4/stsplit.py |
| `/tmp/w/acs.gpkg` | linked by _tools/setup_paths.sh | scripts/final.py, scripts/maps.py |
| `/tmp/w/adb04.json` | linked by _tools/setup_paths.sh | scripts/adb.py, scripts/amr4/amr3.py, scripts/assemble.py, scripts/final.py |
| `/tmp/w/adj.json` | linked by _tools/setup_paths.sh | scripts/assemble.py, scripts/cpsat.py, scripts/engine.py, scripts/grow.py, scripts/split.py |
| `/tmp/w/cands.pkl` | intermediate (rerun the producing script) | scripts/assemble.py, scripts/stage2.py |
| `/tmp/w/cp_` | scratch | scripts/cpsat.py |
| `/tmp/w/final.json` | linked by _tools/setup_paths.sh | scripts/amr4/amr3e.py, scripts/amr4/stsplit.py, scripts/build.py, scripts/final.py, scripts/maps.py |
| `/tmp/w/g_` | telangana-179-erstwhile grow.py output pickles (rerun) | scripts/assemble.py, scripts/grow.py |
| `/tmp/w/m_` | map outputs | scripts/build.py, scripts/maps.py |
| `/tmp/w/m_state_ac.jpg` | map outputs | scripts/build.py, scripts/maps.py |
| `/tmp/w/m_state_pc.jpg` | map outputs | scripts/build.py, scripts/maps.py |
| `/tmp/w/m_state_res.jpg` | map outputs | scripts/build.py, scripts/maps.py |
| `/tmp/w/pcs.pkl` | intermediate of pcs.py (rerun) | scripts/final.py, scripts/pcs.py, scripts/pcsel.py |
| `/tmp/w/plans_` | enumeration outputs (rerun) | scripts/engine.py |
| `/tmp/w/rep_` | repair.py outputs (rerun) | scripts/repair.py |
| `/tmp/w/rep_*.pkl` | repair.py outputs (rerun) | scripts/stage3.py |
| `/tmp/w/stage2.pkl` | intermediate of telangana-179-erstwhile/scripts/stage2.py (rerun) | scripts/cnt.py, scripts/repair.py, scripts/stage2.py |
| `/tmp/w/stage3.pkl` | intermediate of stage3.py (rerun) | scripts/final.py, scripts/pcs.py, scripts/pcsel.py, scripts/stage3.py |
| `/tmp/w/units.gpkg` | linked by _tools/setup_paths.sh | scripts/assemble.py, scripts/cpsat.py, scripts/engine.py, scripts/final.py, scripts/grow.py, scripts/maps.py, scripts/split.py |
| `/tmp/w/units0.gpkg` | first pass of telangana-179-erstwhile/scripts/units.py (rerun) | scripts/split.py, scripts/units.py |
| `/tmp/w/ward2001.json` | GHMC ward names helper; not saved (wards.py output) | scripts/wards.py |
| `/tmp/w/ward2011.txt` | linked by _tools/setup_paths.sh | scripts/units.py |
