About 39,000 people died on US roads in 2024, a fifth more than in 2011, the lowest year, but down from 43,000 in 2021. Per mile driven the rate was 8% higher than in 2011. Pedestrian deaths were almost three-quarters higher than in 2009, though down from 2022, when they were the highest since 1981. Road deaths every year since 1975 by state and road user, with death rates per mile driven and per person, from the National Highway Traffic Safety Administration.

## Coverage and sources

How many people die on US roads, year by year from 1975 to 2024, and who they are: drivers, passengers, motorcyclists, pedestrians, cyclists. Counted from the National Highway Traffic Safety Administration's (NHTSA) Fatality Analysis Reporting System (FARS), the census of fatal crashes on US public roads, for the 50 states and DC, with deaths per 100 million vehicle miles travelled and per 100,000 people. In 2024, 39,254 people were killed, 1.19 per 100 million vehicle miles; in 1975 it was 44,525 and 3.35. Between 1975 and 2024 the most deaths in a year were 51,093 in 1979, the fewest 32,479 in 2011. 2024 figures are from NHTSA's Annual Report File and are subject to revision in the final file.

## What stands out

In 2024, 7,080 pedestrians were killed on US roads, 72% more than the 4,109 killed in 2009, the fewest in any year since 1975, but down from 7,593 in 2022, the most since 1981. Pedestrians were 18.0% of all road deaths in 2024, up from 12.1% in 2009 and the highest share in the 1975-2024 data. Over the same years deaths of everyone else on the road rose 8%, from 29,774 to 32,174. 2024 figures are from NHTSA's Annual Report File and are subject to revision in the final file.

## Data

Three CSV files. All counts are people who died within 30 days of a crash involving a motor vehicle travelling on a road open to the public (FARS's definition of a traffic fatality), in the 50 states and the District of Columbia (Puerto Rico is not included).

`data/road-deaths-by-year.csv`: one row per year, 1975-2024 (50 rows).

- `year`, `deaths`.
- `file_status`: `final` for 1975-2023; `annual_report_file` for 2024. NHTSA first releases each year as an Annual Report File and replaces it about a year later with a final file, which can add deaths (see Caveats). NHTSA's early estimates, made before any file is released, are not included.
- `vmt_millions`: vehicle miles travelled, millions (Federal Highway Administration figures as published by NHTSA).
- `population`: US resident population (Census Bureau estimates as published by NHTSA).
- `deaths_per_100m_vmt`, `deaths_per_100k_population`: rates, rounded to 2 decimals. They equal NHTSA's published rates for every year (FARS Encyclopedia for 1994-2024, Traffic Safety Facts 2023 for 1975-1993).
- `denominator_source`: where the VMT and population come from (below).

`data/road-deaths-by-person-type.csv`: one row per year and road user (350 rows): `year`, `person_type`, `deaths`, `share_pct` (percentage of that year's deaths, 1 decimal).

`data/road-deaths-by-state-person-type.csv`: one row per year, state and road user, zeros included (17,850 rows): `year`, `state_fips` (two-digit FIPS code), `state`, `person_type`, `deaths`. State is where the crash happened, not where the person lived. No state rates are given.

Road users (`person_type`), built from the FARS person type (`PER_TYP`) and the body type of the person's vehicle (`BODY_TYP`), with the codes from NHTSA's FARS Analytical User's Manual, 1975-2024:

| person_type | Who | FARS codes |
|---|---|---|
| `driver` | driver of a motor vehicle in transport other than a motorcycle | PER_TYP 1, not a motorcycle |
| `passenger` | passenger of such a vehicle | PER_TYP 2, not a motorcycle |
| `occupant_role_unknown` | occupant of such a vehicle, driver or passenger unknown | PER_TYP 9, not a motorcycle |
| `motorcyclist` | driver, passenger or unknown occupant of a motorcycle, moped or other motored cycle | PER_TYP 1, 2 or 9 and BODY_TYP 15-18 (1975-1981), 20-29 (1982-1990), 80-89 (1991 on) |
| `pedestrian` | pedestrian | PER_TYP 3 (1975-1981), 5 (1982 on) |
| `pedalcyclist` | bicyclist or other pedal cyclist | PER_TYP 4 (1975-1981), 6 and 7 (1982 on) |
| `other_or_unknown` | everyone else: occupants of parked vehicles, of non-motor transport devices, people on personal conveyances or in buildings, unknown non-motorists | all other codes |

These are the groups of NHTSA's FARS Encyclopedia (drivers, passengers and unknown occupants of vehicles other than motorcycles; motorcyclists; pedestrians; pedalcyclists; other/unknown non-motorists).

## Caveats

- 2024 is from the Annual Report File, released in April 2026. The final file, expected about a year later, can add deaths: 2023 had 40,901 deaths in the earlier file used for Traffic Safety Facts 2023 (created September 2024) and 41,025 in the final file.
- For 1994-2024 every count here equals NHTSA's FARS Encyclopedia, except a handful of motorcyclists in 2020-2024: from 2020 NHTSA uses a new vehicle classification, and the motorcycle body codes (80-89) used here differ from its motorcyclist counts by 1 to 7 a year (2021: 6,137 here, 6,144 in the Encyclopedia), with the difference in drivers or passengers. In 1996 two deaths of unknown person type are in `other_or_unknown`.
- From 2022, NHTSA classifies people on motorized bicycles as pedalcyclists rather than motorcyclists when they are involved in a motor vehicle traffic crash. Crashes involving only motorized bicycles are no longer included in FARS. This changes both classification and coverage, so comparisons across 2022 require care.
- 1975-1981 used a different person-type scheme: occupants of parked vehicles have no code of their own then, so `other_or_unknown` is not comparable before and after 1982.
- VMT is FHWA's estimate and may be revised. Population for 2020-2024 comes from the FARS Encyclopedia; its 2020-2023 estimates are newer than those in Traffic Safety Facts 2023. At two decimals, the per-person rates are lower than that report in 2020, 2022 and 2023, but unchanged in 2021 (13.02). The 2023 comparison also uses an updated death count: 41,025 here versus 40,901 in that report.
- FARS counts only crashes involving a motor vehicle on a road open to the public, so crashes off public roads (for example in driveways or parking lots) are not included, and neither are deaths more than 30 days after the crash.

## Source and licence

US National Highway Traffic Safety Administration (NHTSA), retrieved 2026-11-29:

- FARS national CSV files, one zip per year, 1975-2024: https://static.nhtsa.gov/nhtsa/downloads/FARS/2024/National/FARS2024NationalCSV.zip (same pattern for each year). Counts are FARS PERSON records with injury severity 4 (fatal injury); the per-year totals equal the sum of fatalities in the ACCIDENT file.
- Vehicle miles travelled for 1975-2023 and population for 1975-2019: Traffic Safety Facts 2023, DOT HS 813 738 (August 2025), Table 2: https://crashstats.nhtsa.dot.gov/Api/Public/ViewPublication/813738
- Vehicle miles travelled 2024 and the file versions (1975-2023 Final, 2024 Annual Report File): Overview of Motor Vehicle Traffic Crashes in 2024, DOT HS 813 791 (April 2026): https://crashstats.nhtsa.dot.gov/Api/Public/ViewPublication/813791
- Population 2020-2024 and the cross-checks: FARS Encyclopedia, https://www-fars.nhtsa.dot.gov/Main/index.aspx
- Codes: Fatality Analysis Reporting System Analytical User's Manual, 1975-2024, DOT HS 813 794 (April 2026): https://crashstats.nhtsa.dot.gov/Api/Public/ViewPublication/813794

Licence: public domain (US-PD). FARS is compiled by NHTSA, part of the US Department of Transportation, and works of the US federal government are not protected by copyright (17 U.S.C. 105); the DOT open data catalogue record for FARS gives its rights as "public" (https://data.transportation.gov/api/views/mzrg-xkip). Please cite: Source: NHTSA, Fatality Analysis Reporting System (FARS).

This is a frozen snapshot taken on 2026-11-29, with FARS data to 2024. `scripts/fetch.mjs` downloads the files, `scripts/extract.mjs` reduces the FARS zips to the counts in `archive/`, and `scripts/build.mjs` builds the CSVs from `archive/`, checking them against NHTSA's published totals, person-type counts and rates.
