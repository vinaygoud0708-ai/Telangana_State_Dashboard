# adilabad-dashboard: hard-coded paths

The scripts were written in a sandbox and use absolute paths. `/mnt/project-files/<folder>` = the folder of the same name in this package. `/tmp/...` paths are explained below. Run `bash _tools/setup_paths.sh` from the package root first.

| path in code | status | used in |
|---|---|---|
| `/mnt/project-files/adilabad-179-plan/all-plans/vill_old.json` | = this package (same folder name) | units.py, units2.py |
| `/mnt/project-files/adilabad-computer-maps/f20units.json` | = this package (same folder name) | units.py, units2.py |
| `/mnt/project-files/adilabad-computer-maps/v2023.csv` | = this package (same folder name) | units.py, units2.py |
| `/mnt/project-files/adilabad-geography/data/units.gpkg` | = this package (same folder name) | units.py, units2.py |
| `/mnt/project-files/adilabad-geography/mandal_borders.csv` | = this package (same folder name) | units.py, units2.py |
| `/mnt/project-files/adilabad-pc/ls2024_segments.csv` | = this package (same folder name) | units.py, units2.py |
| `/mnt/project-files/nirmal-census-review/Nirmal_District_2011_census_roundup_V2_corrected.xlsx` | = this package (same folder name) | agg.py |
| `/mnt/project-files/nirmal-deep-study/mus_fix.json` | = this package (same folder name) | units.py, units2.py |
| `/tmp/d/data.json` | linked by _tools/setup_paths.sh | units.py, units2.py |
| `/tmp/d/newmandal.csv` | linked by _tools/setup_paths.sh | agg.py, units.py, units2.py |
| `/tmp/up/c.xlsx` | linked by _tools/setup_paths.sh | units2.py |
| `/tmp/x/mus.xlsx` | linked by _tools/setup_paths.sh | units.py, units2.py |
