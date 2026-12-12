# nirmal-deep-study: hard-coded paths

The scripts were written in a sandbox and use absolute paths. `/mnt/project-files/<folder>` = the folder of the same name in this package. `/tmp/...` paths are explained below. Run `bash _tools/setup_paths.sh` from the package root first.

| path in code | status | used in |
|---|---|---|
| `/mnt/project-files/nirmal-census-review/Nirmal_District_2011_census_roundup_V2_corrected.xlsx` | = this package (same folder name) | deep1.py |
| `/tmp/w/amrdoc` | scratch html | build.py |
| `/tmp/w/amrdoc/report.html` | scratch html | build.py, build_amr_top10.py |
| `/tmp/w/nd/amr.json` | linked by _tools/setup_paths.sh | amr2.py, build.py, build_amr_top10.py, build_nd.py, scen.py, top10.py, top10b.py |
| `/tmp/w/nd/amr.py` | linked by _tools/setup_paths.sh | amr2.py |
| `/tmp/w/nd/build_nd.py` | linked by _tools/setup_paths.sh | build.py, build_amr_top10.py, patch_v2.py |
| `/tmp/w/nd/doc/report.html` | linked by _tools/setup_paths.sh | build_nd.py |
| `/tmp/w/nd/fams.json` | linked by _tools/setup_paths.sh | build_nd.py |
| `/tmp/w/nd/mandal_stats.csv` | linked by _tools/setup_paths.sh | amr2.py, build.py, build_amr_top10.py, build_nd.py |
| `/tmp/w/nd/mus_fix.json` | linked by _tools/setup_paths.sh | build.py, build_amr_top10.py, build_nd.py |
| `/tmp/w/nd/top10.json` | linked by _tools/setup_paths.sh | top10.py |
| `/tmp/w/out/f20units.json` | linked by _tools/setup_paths.sh | build.py, build_amr_top10.py, build_nd.py, patch_v2.py |
| `/tmp/w/out/musl.json` | scratch/intermediate - produced by another script of this model; rerun that first | amr.py |
| `/tmp/w/out/nirmal_deep.pkl` | scratch/intermediate - produced by another script of this model; rerun that first | amr.py, amr2.py, build.py, build_amr_top10.py, build_nd.py, scen.py, top10.py, top10b.py |
| `/tmp/w/up2/caste.xlsx` | linked by _tools/setup_paths.sh | amr2.py, build.py, build_amr_top10.py |
| `/tmp/w/up2/scst.xlsx` | linked by _tools/setup_paths.sh | build.py, build_amr_top10.py, build_nd.py |
