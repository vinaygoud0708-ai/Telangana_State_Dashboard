# adilabad-computer-maps: hard-coded paths

The scripts were written in a sandbox and use absolute paths. `/mnt/project-files/<folder>` = the folder of the same name in this package. `/tmp/...` paths are explained below. Run `bash _tools/setup_paths.sh` from the package root first.

| path in code | status | used in |
|---|---|---|
| `/mnt/project-files/adilabad-pc/ls2024_segments.csv` | = this package (same folder name) | metrics.py |
| `/mnt/project-files/nirmal-census-review/Nirmal_District_2011_census_roundup_V2_corrected.xlsx` | = this package (same folder name) | agg.py, musl.py |
| `/tmp/w/doc` | scratch/intermediate - produced by another script of this model; rerun that first | report/build.py |
| `/tmp/w/doc/annex.html` | adilabad-computer-maps/report scratch html | report/annex.py, report/build.py |
| `/tmp/w/doc/report.html` | adilabad-computer-maps/report scratch html | report/build.py, report/pdf.js |
| `/tmp/w/doc/report.pdf` | adilabad-computer-maps/report scratch html | report/pdf.js |
| `/tmp/w/out/nirmal20.pkl` | scratch/intermediate - produced by another script of this model; rerun that first | report/build.py |
| `/tmp/w/out/pcsel.pkl` | scratch/intermediate - produced by another script of this model; rerun that first | report/build.py, report/prov.py |
| `/tmp/w/out/pctop.json` | scratch/intermediate - produced by another script of this model; rerun that first | report/annex.py |
| `/tmp/w/out/results.json` | linked by _tools/setup_paths.sh | report/build.py, report/prov.py |
| `/tmp/w/out/top10.json` | scratch/intermediate - produced by another script of this model; rerun that first | report/annex.py |
| `/tmp/w/out/units.gpkg` | linked by _tools/setup_paths.sh | report/prov.py |
