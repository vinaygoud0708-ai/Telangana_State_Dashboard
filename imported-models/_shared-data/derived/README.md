# Derived intermediates (rebuilt 12 Dec 2026)
These were originally only in the sandbox's /tmp and were lost. Rebuilt from the package's own code; totals tie to the verified
2011 district figures (Adilabad 7,08,972; Asifabad 5,15,812; Mancherial 8,07,037; Nirmal 7,09,418; Muslim estimate 2,76,036).
| file | made by |
|---|---|
| `newmandal.csv` | `adilabad-dashboard/agg.py` (from nirmal-census-review V2 corrected xlsx) |
| `units.gpkg`, `adj.json` | `adilabad-179-plan/build_units.py` run in a folder with `data/M.shp` + `newmandal.csv` (writes `out/`) |
| `units2.gpkg`, `adj2.json` | `adilabad-179-plan/units2.py` (Nirmal Rural split W 19,154 / E 12,880) |
| `d33-04_recheck_out.json` | `adilabad-179-plan/d33/d33-04/recheck/recheck.py <V1.xlsx> <Form20 xlsx> out.json` |
Note: `adilabad-computer-maps/build_units.py` is the earlier variant (adjacency only inside a district); the 179 variant is used here.
