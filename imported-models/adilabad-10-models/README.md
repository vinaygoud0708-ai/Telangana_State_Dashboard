# adilabad-10-models – ADBM-01..10 (13 Dec 2026, maps added to the dashboard 14 Dec)

Ten Commission-likely Assembly layouts for erstwhile Adilabad on the 179-seat basis, kept inside the 33 districts
(Adilabad 4, Asifabad 3, Mancherial 4, Nirmal 4 = 15 seats), whole mandals (Nirmal Rural as one unit), contiguous, ±10 % of the district average.

* **How the models were found:** every valid layout per district was enumerated (Adilabad 290, Asifabad 5, Mancherial 65 with Naspur fixed to 73,617, Nirmal 30).
  Each layout is scored on 4 criteria (population deviation, Polsby-Popper shape, road-link MST cost, share of 2008 AC kept). 455 weight scenarios (each weight ≥10 %, 5 % steps);
  a model's **likelihood** = share of scenarios in which that 4-district combination is best. 53 combinations win at least once; the top 10 = 56.3 % (ADBM-01 8.6 %).
* **Reservation:** SC by district quota (Mancherial 1, Nirmal 1; Adilabad 0.51 below the 0.53 cutoff, Asifabad 0.42) to the highest-SC % non-ST seat; gap ≥2 pts sure, 0.5–2 likely, <0.5 borderline.
  ST: Adilabad top 2 and Asifabad top 1 sure; other seats compared with the statewide ~26 % cutoff.
* **Files:** `ADBM_Adilabad_10_Models.xlsx` (2 tabs), `ADBM_Adilabad_10_Models_Summary.pdf` (22 pages with maps), `map_ADBM-xx.jpg`,
  `models.json` / `final.pkl` (all model data), scripts `lay_enum.py` → `score.py` → `prob.py` → `final.py` → `maps.py`, `xl.py`, `pdfb.py` + `pdf.js`.
* **Interactive maps:** `../adilabad-dashboard/index.html`, first tab. **GeoJSON:** `../_web-exports/plans/ADBM-xx_acs.geojson`.
