# Provenance

All files retrieved on 2026-11-29 by `scripts/fetch.mjs` with the User-Agent `datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)`. Publisher: US National Highway Traffic Safety Administration (NHTSA), US Department of Transportation. `sources.json` lists every file with its URL, byte count, Last-Modified header (where sent) and sha256.

## FARS national CSV files (not kept here)

One zip per crash year, `https://static.nhtsa.gov/nhtsa/downloads/FARS/<year>/National/FARS<year>NationalCSV.zip`, 1975-2024, 620 MB in all. They are too large for this repository, so `fetch.mjs` saves them to `.cache/fars/` (git-ignored) and records their sha256 in `sources.json`. All 50 were last modified on NHTSA's server in 2026 (1975-2020: 4 February; 2021: 24 June; 2022-2024: 1 April). The 2025 zip does not exist yet (HTTP 404).

`scripts/extract.mjs` reduces them to the two files kept here:

| File | What | sha256 |
|---|---|---|
| `fars-fatal-person-counts.csv` | PERSON records with `INJ_SEV` = 4 (fatal injury), counted by year, `STATE`, `PER_TYP` and a motorcycle flag from `BODY_TYP` | `46db8dcc05dd51a4c7e3d985541c95e9748973a46a6b18c31a65f7d31f5606d3` |
| `fars-fatals-by-year.csv` | number of ACCIDENT records and the sum of `FATALS`, per year | `1092a4b4c635c7bf8df8a2e072e5d58ac35741dc60a7e7d76389c191389d8b39` |

In every year the number of fatal PERSON records equals the sum of `FATALS` in the ACCIDENT file. Each year's files hold the 50 states and DC only (51 `STATE` codes).

## NHTSA documents

| File | URL | sha256 |
|---|---|---|
| `nhtsa-tsf-2023-annual-report-dot-hs-813738.pdf` (+ `.txt`, its `pdftotext -layout` text) | https://crashstats.nhtsa.dot.gov/Api/Public/ViewPublication/813738 | `5c394a10f614b0314b7f9b92c53f4f081dad0086bb933cfdebe22118a102d5a7` |
| `nhtsa-overview-2024-dot-hs-813791.pdf` (+ `.txt`) | https://crashstats.nhtsa.dot.gov/Api/Public/ViewPublication/813791 | `341caa7b4a6cdb9d2dad6c9422a5c6c51d1302aef8a87cd22a8d4475a9a03e8e` |
| `nhtsa-fars-encyclopedia-trends.html` | https://www-fars.nhtsa.dot.gov/Main/index.aspx | `2c8ffd404cea71752a2b3512928409ec5f6a4725f399edc44c412c899351634e` |
| `dot-data-portal-fars-metadata.json` | https://data.transportation.gov/api/views/mzrg-xkip.json | `9642c03805418aa333c8e8dab72e0e0d0306038f614b0f4a235eed79a7c5ef4d` |
| `fars-manual-excerpts.txt` (excerpt; the 9.5 MB PDF is not kept) | https://crashstats.nhtsa.dot.gov/Api/Public/ViewPublication/813794 | PDF: `210bc33d0572147bf695a39d5261e75158d88b269221e18e460b23d0504cc574` |

- **Traffic Safety Facts 2023** (DOT HS 813 738, August 2025), Table 2 "People Killed and Injured; Fatality and Injury Rates per Population, Licensed Drivers, Registered Vehicles, and VMT, 1966-2023": population and VMT (millions) used for 1975-2023 (population only to 2019). Its sources line: "VMT and Licensed Drivers—FHWA; [...] Population—Census Bureau; [...] Traffic Deaths, 1975-2023—FARS, NHTSA, 30-day traffic deaths". The registered-vehicle columns (Polk data, copyright R.L. Polk & Co.) are not used. The report says: "The 2023 FARS data file used for the statistics in this report was created in September 2024; however, the 2023 FARS file will officially close later in 2025. [...] The updated final counts for 2022 are reflected in this report." Its fatalities column equals the FARS counts here for 1975-2022; for 2023 it has 40,901 against 41,025 in the final file.
- **Overview of Motor Vehicle Traffic Crashes in 2024** (DOT HS 813 791, April 2026): Table 1 row "VMT (millions) 3,246,817 3,294,031" gives 2024 VMT (2023 equals Table 2 above). It states the file versions: "Sources: FARS 1975-2023 Final File, 2024 ARF" and reports "a 4.3-percent decrease from 41,025 in 2023 to 39,254 in 2024".
- **FARS Encyclopedia**, national statistics 1994-2024: deaths by person type, total, VMT (billions), resident population (thousands) and rates. The page says "2024 data based on FARS data publication, 1st release" and notes "Total fatalities for 1996 include 2 fatalities of unknown person type. Starting in 2022, people on motorized bicycles are classified as pedalcyclists instead of motorcyclists." Population for 2020-2024 is taken from here (newer Census estimates than Traffic Safety Facts 2023); the other rows are used as checks. The archived page holds only ASP.NET form state, no API keys or tokens.
- **FARS Analytical User's Manual, 1975-2024** (DOT HS 813 794, April 2026): the `PER_TYP` (P7/NM7 Person Type) and `BODY_TYP` (V16 NCSA Body Type) code tables used to group road users, and the note on file versions: "In a given crash year, FARS releases two versions of annual data files. The first set of files, known as the Annual Report File (ARF), is released following the crash year. The ARF is replaced about a year later with a final file, which contains additional cases or updates to cases that had become available after the ARF was released."

`www.nhtsa.gov` and `cdan.dot.gov` (the Traffic Safety Facts tables site) refuse scripted requests (HTTP 403); nothing was taken from them.

## Checks made by `build.mjs`

- Yearly totals equal the ACCIDENT file's `FATALS` (1975-2024) and Traffic Safety Facts 2023 Table 2 (1975-2022).
- Totals and all seven road-user counts equal the FARS Encyclopedia for 1994-2024, except: 1996 `other_or_unknown` +2 (the Encyclopedia's two deaths of unknown person type), and in 2020-2024 differences of 1 to 7 between drivers, passengers and motorcyclists (2020 driver +1, motorcyclist -1; 2021 driver +7, motorcyclist -7; 2022 driver -1, passenger -3, motorcyclist +4; 2023 driver -1, motorcyclist +1; 2024 passenger +1, motorcyclist -1). From 2020 NHTSA uses a new vehicle classification; the motorcycle body codes 80-89 used here (the same in the PERSON and VEHICLE files) do not reproduce it exactly.
- VMT and population agree with the Encyclopedia after rounding (1994-2024), and both rates equal NHTSA's published rates at 2 decimals: Encyclopedia for 1994-2024, Traffic Safety Facts 2023 for 1975-1993.

## Licence

FARS is compiled and published by NHTSA, an agency of the US Department of Transportation. Works of the US federal government are not protected by copyright in the US (17 U.S.C. 105), and the counts here are facts. NHTSA's pages offer no licence text that scripts can read (www.nhtsa.gov refuses them); the US DOT open data catalogue record for FARS (`dot-data-portal-fars-metadata.json`) gives the publisher as "National Highway Traffic Safety Administration" and "Rights" : "public". Labelled US-PD. Citation: Source: NHTSA, Fatality Analysis Reporting System (FARS), 1975-2023 Final Files and 2024 Annual Report File (retrieved 2026-11-29).
