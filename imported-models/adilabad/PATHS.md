# adilabad: hard-coded paths

The scripts were written in a sandbox and use absolute paths. `/mnt/project-files/<folder>` = the folder of the same name in this package. `/tmp/...` paths are explained below. Run `bash _tools/setup_paths.sh` from the package root first.

| path in code | status | used in |
|---|---|---|
| `/mnt/project-files/adilabad/Adilabad_Delimitation_Baseline_v1.xlsx` | = this package (same folder name) | build_baseline_v1.py |
| `/mnt/project-files/adilabad/Adilabad_Delimitation_Baseline_v2.xlsx` | = this package (same folder name) | build_baseline_v2.py |
| `/mnt/project-files/adilabad/Adilabad_Delimitation_Baseline_v3.xlsx` | = this package (same folder name) | build_baseline_v3.py |
| `/mnt/project-files/adilabad/Adilabad_Delimitation_Baseline_v4.xlsx` | = this package (same folder name) | build_baseline_v4.py |
| `/mnt/project-files/nirmal-census-review/Nirmal_District_2011_census_roundup_V2_corrected.xlsx` | = this package (same folder name) | build_baseline_v2.py, build_baseline_v3.py, build_baseline_v4.py |
