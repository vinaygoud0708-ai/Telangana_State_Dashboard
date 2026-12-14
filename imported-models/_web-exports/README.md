# Web exports for the React dashboard

Made by `_tools/export_web.py` on 12 Dec 2026 from the code and data in this package.
All GeoJSON are **EPSG:4326 (lon/lat)**, simplified at 60 m, 5 decimals. Source CRS of everything else is EPSG:32644.

## Layers
| file | features | properties | size |
|---|---|---|---|
| `adilabad_units_2011.geojson` | 71 | unit, district, pop, sc, st | 0.24 MB |
| `plans/ADB179-01_acs.geojson` | 14 | seat, name, units, pop, dev_pct, sc_pct, st_pct, muslim_est_pct, obc_oc_rest_pct, pc, districts | 0.12 MB |
| `plans/ADB179-02_acs.geojson` | 14 | seat, name, units, pop, dev_pct, sc_pct, st_pct, muslim_est_pct, obc_oc_rest_pct, pc, districts | 0.12 MB |
| `plans/ADB179-03_acs.geojson` | 14 | seat, name, units, pop, dev_pct, sc_pct, st_pct, muslim_est_pct, obc_oc_rest_pct, pc, districts | 0.13 MB |
| `plans/ADB179-05_acs.geojson` | 14 | seat, name, units, pop, dev_pct, sc_pct, st_pct, muslim_est_pct, obc_oc_rest_pct, pc, districts | 0.12 MB |
| `plans/ADB179-06_acs.geojson` | 14 | seat, name, units, pop, dev_pct, sc_pct, st_pct, muslim_est_pct, obc_oc_rest_pct, pc, districts | 0.12 MB |
| `plans/ADB179-07_acs.geojson` | 14 | seat, name, units, pop, dev_pct, sc_pct, st_pct, muslim_est_pct, obc_oc_rest_pct, pc, districts | 0.11 MB |
| `plans/ADB179-07b_acs.geojson` | 14 | seat, name, units, pop, dev_pct, sc_pct, st_pct, muslim_est_pct, obc_oc_rest_pct, pc, districts | 0.11 MB |
| `plans/ADB179-07c_acs.geojson` | 14 | seat, name, units, pop, dev_pct, sc_pct, st_pct, muslim_est_pct, obc_oc_rest_pct, pc, districts | 0.11 MB |
| `plans/ADB179-08_acs.geojson` | 14 | seat, name, units, pop, dev_pct, sc_pct, st_pct, muslim_est_pct, obc_oc_rest_pct, pc, districts | 0.12 MB |
| `plans/ADBN-01_acs.geojson` | 14 | seat, name, units, pop, dev_pct, sc_pct, st_pct, muslim_est_pct, obc_oc_rest_pct, pc, districts | 0.11 MB |
| `plans/ADBN-02_acs.geojson` | 14 | seat, name, units, pop, dev_pct, sc_pct, st_pct, muslim_est_pct, obc_oc_rest_pct, pc, districts | 0.13 MB |
| `plans/ADBN-03_acs.geojson` | 14 | seat, name, units, pop, dev_pct, sc_pct, st_pct, muslim_est_pct, obc_oc_rest_pct, pc, districts | 0.12 MB |
| `plans/ADBNST-01_pcs.geojson` | 26 | pc, name, res, sc_pct, st_pct | 0.46 MB |
| `plans/ADBNST-02_pcs.geojson` | 26 | pc, name, res, sc_pct, st_pct | 0.45 MB |
| `plans/D33-04_nirmal_acs.geojson` | 4 | seat, code, name, reservation, units, pop, dev_district_pct, sc_pct, st_pct, muslim_est_pct, obc_oc_rest_pct | 0.03 MB |
| `plans/ADBM-01_acs.geojson` … `ADBM-10_acs.geojson` (10 files, 14 Dec) | 15 each | seat, code (ADI-1…NIR-4), name, district, reservation, certainty_te, reason_te, units, pop, dev_district_pct, sc_pct, st_pct, district_layout | 0.12 MB each |
| `plans/TS179-01_acs.geojson` | 179 | no, name, pc, ed, res, pop, sc_pct, st_pct | 1.13 MB |
| `plans/TS179-01_pcs.geojson` | 26 | pc, name, res, sc_pct, st_pct | 0.45 MB |
| `plans/TSFD179-01_acs.geojson` | 179 | no, name, district, parent, pc, res, pop, sc_pct, st_pct, dev_district_pct, dev_state_pct | 1.05 MB |
| `plans/TSFD179-01_pcs.geojson` | 26 | pc, name, res, sc_pct, st_pct | 0.47 MB |
| `present_ac_2008.geojson` | 119 | AC_NO, AC_NAME, PC_NO, PC_NAME, DIST_NAME | 0.27 MB |
| `telangana_districts_33.geojson` | 33 | district | 0.44 MB |
| `telangana_mandals_621.geojson` | 621 | district, mandal | 1.89 MB |
| `telangana_units_780.geojson` | 780 | uid, name, kind, district33, erstwhile_district, pop, sc, st | 2.07 MB |

Property meanings: `pop` = Census 2011 population; `sc`, `st` = counts; `*_pct` = percent of `pop`;
`dev_pct` = deviation from the state average 1,95,551 (179 ACs); `dev_district_pct` / `dev_state_pct` = deviation from district / state average;
`muslim_est_pct` = estimate (tahsil Muslim count shared over non-SC/ST population, see CONTEXT 3.2);
`obc_oc_rest_pct` = 100 − SC − ST − Muslim; `res` / `reservation` = GEN / SC / ST; `pc` = Lok Sabha number in that plan;
`units` = the census units (mandals, or mandal parts such as `Kubeer (9)`) that make the seat.

## plans_catalog.json
One object per plan code with `level`, `basis`, `files`, and the seat table (`seats`, or `acs` + `pcs`, or `ac_to_pc`).
| code | level | basis |
|---|---|---|
| TS179-01 | state | 179 AC / 26 PC, erstwhile 10 districts as units |
| TSFD179-01 | state | 179 AC / 26 PC inside 33 districts, Commission-style |
| ADBNST-01 | state PCs | TSFD179-01 ACs regrouped into PCs |
| ADBNST-02 | state PCs | TSFD179-01 ACs regrouped into PCs |
| ADB179-01 | erstwhile Adilabad, 14 ACs | 179 AC, erstwhile district as one unit, ±10% of state avg 1,95,551 |
| ADB179-02 | erstwhile Adilabad, 14 ACs | 179 AC, erstwhile district as one unit, ±10% of state avg 1,95,551 |
| ADBN-01 | erstwhile Adilabad, 14 ACs | 179 AC, erstwhile district as one unit, ±10% of state avg 1,95,551 |
| ADBN-02 | erstwhile Adilabad, 14 ACs | 179 AC, erstwhile district as one unit, ±10% of state avg 1,95,551 |
| ADBN-03 | erstwhile Adilabad, 14 ACs | 179 AC, erstwhile district as one unit, ±10% of state avg 1,95,551 |
| ADB179-05 | erstwhile Adilabad, 14 ACs | 179 AC, erstwhile district as one unit, ±10% of state avg 1,95,551 |
| ADB179-06 | erstwhile Adilabad, 14 ACs | 179 AC, erstwhile district as one unit, ±10% of state avg 1,95,551 |
| ADB179-07 | erstwhile Adilabad, 14 ACs | 179 AC, erstwhile district as one unit, ±10% of state avg 1,95,551 |
| ADB179-08 | erstwhile Adilabad, 14 ACs | 179 AC, erstwhile district as one unit, ±10% of state avg 1,95,551 |
| ADB179-07b | erstwhile Adilabad, 14 ACs | 179 AC, erstwhile district as one unit, ±10% of state avg 1,95,551 |
| ADB179-07c | erstwhile Adilabad, 14 ACs | 179 AC, erstwhile district as one unit, ±10% of state avg 1,95,551 |
| ADB179-03 | erstwhile Adilabad, 14 ACs | 179 AC, erstwhile district as one unit, ±10% of state avg 1,95,551 |
| D33-04 | Nirmal district, 4 ACs | 179 AC, inside 33 districts, ±10% of district average 1,77,354; FINAL priority plan |

Plans NOT exported as GeoJSON (only in their model folder as PDF/JPG/JSON): ADB179-04, ADB13-01, D33-01/02/03/05,
D33-04S1/S2, TSPC26-01/02, TSPC179-01, RES-COMBO-01, DIR-*, the Nirmal 90-plan family (#21 etc.), NRL-SK1, TS179 exercises.
Their seat lists are in the scripts named in README.md section 2.

## Suggested React use
* Map: MapLibre GL / react-map-gl or react-leaflet; load a base layer + one plan layer; colour by `seat` or `pc`; outline PCs red, ACs black, mandals blue (user's style).
* Tooltip/table: read the matching seat from `plans_catalog.json`.
* Interactive drawing: port `adilabad-dashboard/core.js` (pure functions, no DOM) to a TS module; feed it `adilabad-dashboard/data.json`.

ADBM-xx catalog entries (added 14 Dec by `_tools/export_adbm.py`) also carry `likelihood_pct` (share of 455 weight scenarios won), `district_layouts` and `pc_note`.
