// Reduce the FARS national CSV zips (in .cache/fars/, from fetch.mjs) to two
// small count files in archive/, so the published data can be rebuilt and
// checked without the 620 MB of zips.
//   node scripts/extract.mjs      (Node 18+, needs `unzip`)
//
// archive/fars-fatal-person-counts.csv
//   year, state (FIPS code), per_typ (FARS PER_TYP code as coded that year),
//   motorcycle (1 if the person's vehicle BODY_TYP is a motorcycle code that
//   year, else 0), deaths: count of PERSON records with INJ_SEV = 4 (fatal
//   injury, death within 30 days of the crash).
// archive/fars-fatals-by-year.csv
//   year, crashes, fatals: number of fatal crashes and the sum of FATALS in the
//   ACCIDENT file, as a cross-check on the person counts.
//
// Motorcycle BODY_TYP codes, from the FARS Analytical User's Manual 1975-2024
// (archive/fars-manual-excerpts.txt): 1975-1981: 15-18 (motorcycle, moped,
// other cycle, unknown cycle); 1982-1990: 20-29 (20 motorcycle, 21 moped,
// 27 3-wheel motorcycle or moped, 28 other cycle, 29 unknown cycle);
// 1991 onwards: 80-89 (motored cycle types). ATVs (82 in 1982-1990, 90 from
// 1991) are not motorcycles.

import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { FIRST_YEAR, LAST_YEAR } from "./years.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = join(ROOT, ".cache", "fars");

export function isMotorcycle(year, bodyTyp) {
  const b = Number(bodyTyp);
  if (!Number.isFinite(b) || bodyTyp === "") return false;
  if (year <= 1981) return b >= 15 && b <= 18;
  if (year <= 1990) return b >= 20 && b <= 29;
  return b >= 80 && b <= 89;
}

// Minimal RFC 4180 parser (quoted fields may hold commas and quotes).
function* rows(text) {
  let i = 0, field = "", row = [], q = false;
  const n = text.length;
  while (i < n) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i += 2; continue; } q = false; i++; continue; }
      field += c; i++; continue;
    }
    if (c === '"') { q = true; i++; continue; }
    if (c === ",") { row.push(field); field = ""; i++; continue; }
    if (c === "\r") { i++; continue; }
    if (c === "\n") { row.push(field); yield row; row = []; field = ""; i++; continue; }
    field += c; i++;
  }
  if (field !== "" || row.length) { row.push(field); yield row; }
}

function readCsv(zip, base) {
  const list = execFileSync("unzip", ["-Z1", zip], { encoding: "latin1" }).split("\n");
  const entry = list.find((p) => p.split("/").pop().toLowerCase() === base);
  if (!entry) throw new Error(`${zip}: no ${base}`);
  const text = execFileSync("unzip", ["-p", zip, entry], { encoding: "latin1", maxBuffer: 2 ** 31 - 1 });
  const it = rows(text);
  const header = it.next().value.map((h) => h.replace(/^﻿|^ï»¿/, "").trim().toUpperCase());
  return { header, it };
}

const counts = [];
const fatals = [];
for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) {
  const zip = join(CACHE, `FARS${y}NationalCSV.zip`);
  {
    const { header, it } = readCsv(zip, "accident.csv");
    const iF = header.indexOf("FATALS");
    let crashes = 0, sum = 0;
    for (const r of it) { if (r.length < 2) continue; crashes++; sum += Number(r[iF]); }
    fatals.push([y, crashes, sum]);
  }
  const { header, it } = readCsv(zip, "person.csv");
  const ix = (k) => { const i = header.indexOf(k); if (i < 0) throw new Error(`${y}: no ${k}`); return i; };
  const [iS, iP, iI, iB] = ["STATE", "PER_TYP", "INJ_SEV", "BODY_TYP"].map(ix);
  const m = new Map();
  for (const r of it) {
    if (r.length < 2 || r[iI] !== "4") continue;
    const key = [y, Number(r[iS]), Number(r[iP]), isMotorcycle(y, r[iB]) ? 1 : 0].join(",");
    m.set(key, (m.get(key) ?? 0) + 1);
  }
  const keys = [...m.keys()].sort((a, b) => {
    const A = a.split(",").map(Number), B = b.split(",").map(Number);
    for (let k = 0; k < 4; k++) if (A[k] !== B[k]) return A[k] - B[k];
    return 0;
  });
  let tot = 0;
  for (const k of keys) { counts.push(`${k},${m.get(k)}`); tot += m.get(k); }
  console.log(`${y}  fatal persons ${tot}  accident FATALS ${fatals.at(-1)[2]}${tot === fatals.at(-1)[2] ? "" : "  MISMATCH"}`);
}

writeFileSync(join(ROOT, "archive", "fars-fatal-person-counts.csv"), "year,state,per_typ,motorcycle,deaths\n" + counts.join("\n") + "\n");
writeFileSync(join(ROOT, "archive", "fars-fatals-by-year.csv"), "year,crashes,fatals\n" + fatals.map((r) => r.join(",")).join("\n") + "\n");
