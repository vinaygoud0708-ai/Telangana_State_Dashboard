# Shared data

| path | what | source |
|---|---|---|
| `census/Telangana_2011_Census_V1.xlsx` | PRIMARY statewide village-level Census 2011 (Sheet1, 11,055 rows; new_district/new_mandal on today's 33 districts) | user upload, 7 Dec 2026 (a corrected final version is still expected) |
| `census/Nirmal_District_2011_census_roundup_V1_upload.xlsx` | erstwhile Adilabad village workbook (sheet `Compleate Dist` = all 4 districts) | user upload, 3 Dec 2026 (corrected copy: `nirmal-census-review/…_V2_corrected.xlsx`) |
| `census/Telangana_33_district_SC_ST_2011.xlsx` | 33-district population, SC, ST 2011 | user upload, 4 Dec 2026 |
| `form20/Nirmal_District_Census_Exercise_2026.xlsx` | Form 20 mandal shares 2023/2024 for Khanapur, Mudhole, Nirmal ACs (Mudhole 2023/2024 columns swapped!), Mandal Censes, village data, State Muslim Data (by 2011 tahsil) | user upload, 4 Dec 2026 |
| `form20/Nirmal_Form20_mandal_shares_first_upload.xlsx` | first copy of the Form 20 sheet | user upload |
| `caste/Nirmal_voter_caste_subcaste.xlsx` | voter caste / sub-caste % for 8 Nirmal mandals (no Kuntala, Lokeshwaram) | user upload, 4 Dec 2026 |
| `shapefiles/Mandal_Telangana.*` | 621 mandal polygons, UTM 44N, fields District, Mandal | user upload |
| `shapefiles/TS_District_Boundary_33_FINAL.*` | 33 district polygons | user upload |
| `user-reference-images/` | photos the user sent: official Nirmal map (3 Dec), 13-seat proposal photos = ADB13-01 (8 Dec) | user uploads |
| `derived/` | intermediates rebuilt 12 Dec 2026 (see below) | this package's code |

Other sources used inside model folders: ECI 2023/2024 results (`adilabad-computer-maps/v2023.csv`, `adilabad-pc/ls2024_segments.csv`),
DataMeet AC shapes (`present-constituencies/ac2008_ts.gpkg`), Overture Maps 2026-11-18, SRTM, ESA WorldCover (adilabad-geography),
GHMC 2011 ward populations (populationindia.com page the user gave) + OSM wards (telangana-179-erstwhile), CEO Telangana SSR 2025 electors,
SEEEPC 2024 survey, MOHFW projections, SIR 2026 roll (population-growth-study/data.py).
Reference documents the user uploaded (Delimitation Act 2002, EAC-PM WP/50/2026, Alam EPW 2010, AP Delimitation Commission 2007 draft,
Patel–Sekher 2024, Statistical Year Book 2015, GHMC ward map, an outside Nirmal report) are not included; they are in the project's uploads.
