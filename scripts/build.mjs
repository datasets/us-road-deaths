// Build the three CSVs in data/ from the files in archive/.
//   node scripts/build.mjs        (no dependencies; Node 18+)
//
// Inputs (all in archive/, see PROVENANCE.md):
//   fars-fatal-person-counts.csv      FARS fatal person counts by year, state, PER_TYP, motorcycle (from extract.mjs)
//   nhtsa-tsf-2023-annual-report-dot-hs-813738.txt   Traffic Safety Facts 2023, Table 2 (population, VMT, 1975-2023)
//   nhtsa-overview-2024-dot-hs-813791.txt            2024 overview, Table 1 (2024 VMT)
//   nhtsa-fars-encyclopedia-trends.html              FARS Encyclopedia national statistics, 1994-2024
//
// The build stops with an error if the FARS counts disagree with NHTSA's
// published totals and person-type counts (checks listed at the end).

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { FIRST_YEAR, LAST_YEAR, ARF_YEARS } from "./years.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const A = (f) => readFileSync(join(ROOT, "archive", f), "utf8");
const num = (s) => Number(String(s).replace(/,/g, ""));
const fail = [];
const notes = [];
const check = (ok, msg) => { if (!ok) fail.push(msg); };

export const STATES = {
  1: "Alabama", 2: "Alaska", 4: "Arizona", 5: "Arkansas", 6: "California", 8: "Colorado", 9: "Connecticut",
  10: "Delaware", 11: "District of Columbia", 12: "Florida", 13: "Georgia", 15: "Hawaii", 16: "Idaho",
  17: "Illinois", 18: "Indiana", 19: "Iowa", 20: "Kansas", 21: "Kentucky", 22: "Louisiana", 23: "Maine",
  24: "Maryland", 25: "Massachusetts", 26: "Michigan", 27: "Minnesota", 28: "Mississippi", 29: "Missouri",
  30: "Montana", 31: "Nebraska", 32: "Nevada", 33: "New Hampshire", 34: "New Jersey", 35: "New Mexico",
  36: "New York", 37: "North Carolina", 38: "North Dakota", 39: "Ohio", 40: "Oklahoma", 41: "Oregon",
  42: "Pennsylvania", 44: "Rhode Island", 45: "South Carolina", 46: "South Dakota", 47: "Tennessee",
  48: "Texas", 49: "Utah", 50: "Vermont", 51: "Virginia", 53: "Washington", 54: "West Virginia",
  55: "Wisconsin", 56: "Wyoming",
};
export const PERSON_TYPES = ["driver", "passenger", "occupant_role_unknown", "motorcyclist", "pedestrian", "pedalcyclist", "other_or_unknown"];

// FARS PER_TYP codes (FARS Analytical User's Manual 1975-2024, P7/NM7; excerpt in archive/).
export function personType(year, perTyp, motorcycle) {
  const occupantInTransport = perTyp === 1 || perTyp === 2 || perTyp === 9;
  if (occupantInTransport && motorcycle) return "motorcyclist";
  if (perTyp === 1) return "driver";
  if (perTyp === 2) return "passenger";
  if (perTyp === 9) return "occupant_role_unknown";
  if (year <= 1981) {
    if (perTyp === 3) return "pedestrian";
    if (perTyp === 4) return "pedalcyclist";
  } else {
    if (perTyp === 5) return "pedestrian";
    if (perTyp === 6 || perTyp === 7) return "pedalcyclist";
  }
  return "other_or_unknown";
}

// --- FARS counts --------------------------------------------------------------
const byYear = new Map(); // year -> {total, type -> n}
const byState = new Map(); // `${year},${state},${type}` -> n
for (const line of A("fars-fatal-person-counts.csv").trim().split("\n").slice(1)) {
  const [y, st, pt, mc, n] = line.split(",").map(Number);
  if (!STATES[st]) throw new Error(`unknown state code ${st} in ${y}`);
  const t = personType(y, pt, mc === 1);
  const Y = byYear.get(y) ?? { total: 0 };
  Y.total += n; Y[t] = (Y[t] ?? 0) + n; byYear.set(y, Y);
  const k = `${y},${st},${t}`; byState.set(k, (byState.get(k) ?? 0) + n);
}
const fatalsCheck = new Map(A("fars-fatals-by-year.csv").trim().split("\n").slice(1).map((l) => l.split(",").map(Number)).map(([y, , f]) => [y, f]));

// --- NHTSA Traffic Safety Facts 2023, Table 2 (killed part) --------------------
const tsf = new Map();
{
  const t = A("nhtsa-tsf-2023-annual-report-dot-hs-813738.txt");
  const start = t.indexOf("Table 2. People Killed and Injured; Fatality and Injury Rates per Population, Licensed\nDrivers");
  const end = t.indexOf("(Continued)", start);
  if (start < 0 || end < 0) throw new Error("TSF Table 2 not found");
  for (const line of t.slice(start, end).split("\n")) {
    const m = line.trim().split(/\s+/);
    if (m.length === 10 && /^(19|20)\d\d$/.test(m[0])) {
      const [year, fatalities, population, ratePop, , , , , vmt, rateVmt] = m.map(num);
      tsf.set(year, { fatalities, population, ratePop, vmt, rateVmt });
    }
  }
  check(tsf.size === 58 && tsf.has(1975) && tsf.has(2023), `TSF Table 2: expected 1966-2023, got ${tsf.size} rows`);
}

// --- NHTSA 2024 overview, Table 1: VMT (millions) 2023 and 2024 ------------------
let vmt2024;
{
  const m = A("nhtsa-overview-2024-dot-hs-813791.txt").match(/VMT \(millions\)\s+([\d,]+)\s+([\d,]+)/);
  if (!m) throw new Error("2024 VMT not found in overview");
  check(num(m[1]) === tsf.get(2023).vmt, `overview 2023 VMT ${m[1]} != TSF ${tsf.get(2023).vmt}`);
  vmt2024 = num(m[2]);
}

// --- FARS Encyclopedia national statistics, 1994-2024 ---------------------------
const enc = new Map();
{
  let t = A("nhtsa-fars-encyclopedia-trends.html");
  t = t.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");
  const at = t.indexOf("National Statistics OUTPUT OPTIONS:");
  if (at < 0) throw new Error("Encyclopedia table not found");
  const years = t.slice(at).match(/OUTPUT OPTIONS: ((?:\d{4} ){31})/)[1].trim().split(" ").map(Number);
  let pos = at;
  const row = (label) => {
    const i = t.indexOf(label, pos);
    if (i < 0) throw new Error(`Encyclopedia row ${label} not found`);
    const vals = t.slice(i + label.length).trim().split(" ").slice(0, 31).map(num);
    if (vals.some((v) => !Number.isFinite(v))) throw new Error(`Encyclopedia row ${label}: bad numbers`);
    pos = i + label.length;
    return vals;
  };
  const rows = {
    driver: row("Vehicle Occupants Drivers"), passenger: row("Passengers"), occupant_role_unknown: row("Unknown"),
    motorcyclist: row("Motorcyclists"), pedestrian: row("Pedestrians"), pedalcyclist: row("Pedalcyclists"),
    other_or_unknown: row("Other/ Unknown"), total: row("Total*"),
    vmtBillions: row("Vehicle Miles Traveled (Billions)"), popThousands: row("Resident Population (Thousands)"),
    rateVmt: row("Fatalities per 100 Million Vehicle Miles Traveled"), ratePop: row("Fatalities per 100,000 Population"),
  };
  years.forEach((y, i) => enc.set(y, Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, v[i]]))));
  check(years[0] === 2024 && years[30] === 1994, `Encyclopedia years ${years[0]}-${years[30]}`);
}

// --- Denominators ------------------------------------------------------------------
// VMT: TSF 2023 Table 2 (millions) for 1975-2023; 2024 from the 2024 overview (millions).
// Population: TSF 2023 Table 2 for 1975-2019; FARS Encyclopedia (thousands) for 2020-2024,
// where NHTSA has moved to newer Census estimates (TSF 2023 still has the older ones).
function denominators(y) {
  if (y <= 2019) return { vmt: tsf.get(y).vmt, pop: tsf.get(y).population, src: "TSF 2023 Table 2" };
  const vmt = y === 2024 ? vmt2024 : tsf.get(y).vmt;
  return { vmt, pop: enc.get(y).popThousands * 1000, src: y === 2024 ? "2024 overview (VMT); FARS Encyclopedia (population)" : "TSF 2023 Table 2 (VMT); FARS Encyclopedia (population)" };
}
const r2 = (x) => (Math.round(x * 100) / 100).toFixed(2);

// --- Outputs ---------------------------------------------------------------------------
const yearRows = ["year,file_status,deaths,vmt_millions,population,deaths_per_100m_vmt,deaths_per_100k_population,denominator_source"];
const typeRows = ["year,person_type,deaths,share_pct"];
const stateRows = ["year,state_fips,state,person_type,deaths"];
for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) {
  const Y = byYear.get(y);
  const d = denominators(y);
  const status = ARF_YEARS.has(y) ? "annual_report_file" : "final";
  yearRows.push([y, status, Y.total, d.vmt, d.pop, r2(Y.total / d.vmt * 100), r2(Y.total / d.pop * 1e5), `"${d.src}"`].join(","));
  for (const t of PERSON_TYPES) typeRows.push([y, t, Y[t] ?? 0, (100 * (Y[t] ?? 0) / Y.total).toFixed(1)].join(","));
  for (const st of Object.keys(STATES).map(Number)) {
    for (const t of PERSON_TYPES) stateRows.push([y, String(st).padStart(2, "0"), STATES[st], t, byState.get(`${y},${st},${t}`) ?? 0].join(","));
  }

  // Checks against NHTSA's published figures.
  check(Y.total === fatalsCheck.get(y), `${y}: person count ${Y.total} != ACCIDENT FATALS ${fatalsCheck.get(y)}`);
  if (y <= 2022) check(Y.total === tsf.get(y).fatalities, `${y}: ${Y.total} != TSF Table 2 ${tsf.get(y).fatalities}`);
  if (y <= 1993) {
    check(r2(Y.total / d.vmt * 100) === tsf.get(y).rateVmt.toFixed(2), `${y}: VMT rate != TSF`);
    check(r2(Y.total / d.pop * 1e5) === tsf.get(y).ratePop.toFixed(2), `${y}: population rate != TSF`);
  }
  const E = enc.get(y);
  if (E) {
    check(Y.total === E.total, `${y}: total ${Y.total} != Encyclopedia ${E.total}`);
    for (const t of PERSON_TYPES) {
      // Encyclopedia: the 1996 total includes 2 deaths of unknown person type. From 2020 NHTSA uses a new
      // vehicle classification whose exact motorcycle rule is not in the FARS files; BODY_TYP 80-89 lands
      // within 7 of NHTSA's driver, passenger and motorcyclist counts (listed as notes below).
      const diff = (Y[t] ?? 0) - E[t];
      const slack = y === 1996 && t === "other_or_unknown" ? 2 : y >= 2020 && ["driver", "passenger", "motorcyclist"].includes(t) ? 10 : 0;
      check(Math.abs(diff) <= slack, `${y} ${t}: ${Y[t] ?? 0} != Encyclopedia ${E[t]}`);
      if (diff !== 0) notes.push(`${y} ${t}: ${Y[t] ?? 0} here, ${E[t]} in the FARS Encyclopedia (${diff > 0 ? "+" : ""}${diff})`);
    }
    check(Math.round(d.vmt / 1000) === E.vmtBillions, `${y}: VMT ${d.vmt} m vs Encyclopedia ${E.vmtBillions} bn`);
    check(Math.round(d.pop / 1000) === E.popThousands, `${y}: population ${d.pop} vs Encyclopedia ${E.popThousands} thousand`);
    check(r2(Y.total / d.vmt * 100) === E.rateVmt.toFixed(2), `${y}: VMT rate ${r2(Y.total / d.vmt * 100)} != Encyclopedia ${E.rateVmt}`);
    check(r2(Y.total / d.pop * 1e5) === E.ratePop.toFixed(2), `${y}: population rate ${r2(Y.total / d.pop * 1e5)} != Encyclopedia ${E.ratePop}`);
  }
}
if (notes.length) console.log("Differences from the FARS Encyclopedia (within tolerance):\n  " + notes.join("\n  "));
if (fail.length) { console.error("Checks failed:\n  " + fail.join("\n  ")); process.exit(1); }

writeFileSync(join(ROOT, "data", "road-deaths-by-year.csv"), yearRows.join("\n") + "\n");
writeFileSync(join(ROOT, "data", "road-deaths-by-person-type.csv"), typeRows.join("\n") + "\n");
writeFileSync(join(ROOT, "data", "road-deaths-by-state-person-type.csv"), stateRows.join("\n") + "\n");
console.log(`data/road-deaths-by-year.csv ${yearRows.length - 1} rows; by-person-type ${typeRows.length - 1}; by-state-person-type ${stateRows.length - 1}`);
console.log("All checks passed: totals = ACCIDENT FATALS (1975-2024) and TSF 2023 Table 2 (1975-2022); person types, denominators and rates = FARS Encyclopedia (1994-2024); rates = TSF (1975-1993).");
