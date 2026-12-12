# nirmal-plan21: hard-coded paths

The scripts were written in a sandbox and use absolute paths. `/mnt/project-files/<folder>` = the folder of the same name in this package. `/tmp/...` paths are explained below. Run `bash _tools/setup_paths.sh` from the package root first.

| path in code | status | used in |
|---|---|---|
| `/tmp/w/data/D.shp` | linked by _tools/setup_paths.sh | maps.py, maps_h.py, top5/front.py, top5/mapsP.py |
| `/tmp/w/data/M.shp` | linked by _tools/setup_paths.sh | maps.py, maps_h.py, top5/front.py, top5/mapsP.py |
| `/tmp/w/nd/build_nd.py` | linked by _tools/setup_paths.sh | build.py, build_land.py, top5/buildP.py |
| `/tmp/w/nd/mus_fix.json` | linked by _tools/setup_paths.sh | data.py, top5/dataP.py |
| `/tmp/w/out/f20units.json` | linked by _tools/setup_paths.sh | data.py, top5/dataP.py |
| `/tmp/w/out/nirmal_deep.pkl` | scratch/intermediate - produced by another script of this model; rerun that first | top5/dataP.py |
| `/tmp/w/out/units.gpkg` | linked by _tools/setup_paths.sh | build.py, build_land.py, data.py, maps.py, maps_h.py, top5/buildP.py, top5/m.py, top5/mapsP.py, top5/sel.py |
| `/tmp/w/p21` | linked by _tools/setup_paths.sh | build.py, build_land.py, maps.py, maps_h.py, model.py, top5/buildP.py, top5/sel.py |
| `/tmp/w/p21/` | linked by _tools/setup_paths.sh | maps.py, maps_h.py |
| `/tmp/w/p21/gen` | linked by _tools/setup_paths.sh | top5/buildP.py, top5/front.py, top5/mapsP.py, top5/sel.py |
| `/tmp/w/p21/gen/buildP.py` | linked by _tools/setup_paths.sh | top5/patch2.py |
| `/tmp/w/p21/gen/buildP_tmp.py` | linked by _tools/setup_paths.sh | top5/patch2.py |
| `/tmp/w/p21/gen/comb/` | linked by _tools/setup_paths.sh | top5/combine.py, top5/front.py |
| `/tmp/w/p21/gen/comb/report.html` | linked by _tools/setup_paths.sh | top5/b.py, top5/combine.py, top5/qa.py |
| `/tmp/w/p21/gen/p` | linked by _tools/setup_paths.sh | top5/buildP.py, top5/mapsP.py |
| `/tmp/w/p21/gen/qa/report.html` | linked by _tools/setup_paths.sh | top5/qa.py |
| `/tmp/w/p21/land.html` | linked by _tools/setup_paths.sh | build_land.py, pdf_land.js |
| `/tmp/w/p21/land.pdf` | linked by _tools/setup_paths.sh | pdf_land.js |
| `/tmp/w/p21/mapAh.jpg` | linked by _tools/setup_paths.sh | maps_h.py |
| `/tmp/w/p21/map_` | linked by _tools/setup_paths.sh | maps.py |
| `/tmp/w/p21/maph_` | linked by _tools/setup_paths.sh | maps_h.py |
| `/tmp/w/p21/report.html` | linked by _tools/setup_paths.sh | build.py, pdf.js |
| `/tmp/w/p21/report.pdf` | linked by _tools/setup_paths.sh | pdf.js |
| `/tmp/w/p21/subcaste.json` | linked by _tools/setup_paths.sh | build.py, subcaste.py, top5/buildP.py |
| `/tmp/w/up/a.xlsx` | linked by _tools/setup_paths.sh | data.py, top5/dataP.py |
| `/tmp/w/up2/caste.xlsx` | linked by _tools/setup_paths.sh | subcaste.py, top5/dataP.py |
| `/tmp/w/up2/scst.xlsx` | linked by _tools/setup_paths.sh | data.py |
