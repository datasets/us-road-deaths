// Download the NHTSA files this dataset is built from.
//   node scripts/fetch.mjs        (Node 18+; needs `pdftotext` from poppler for the two PDF tables)
//
// 1. FARS national CSV zips, one per crash year, 1975-2024, from NHTSA's keyless
//    bulk download (static.nhtsa.gov). About 620 MB in all, so they go to
//    .cache/fars/ (not committed); their sizes, Last-Modified dates and sha256
//    are recorded in archive/sources.json. scripts/extract.mjs then reduces them
//    to the small count files in archive/.
// 2. NHTSA documents with the denominators, file versions and coding rules,
//    kept in archive/ (the FARS manual only as a sha256 and a text excerpt,
//    because the PDF is 9.5 MB).
//
// Every request sends the DataHub refresh User-Agent below.

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { FIRST_YEAR, LAST_YEAR } from "./years.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVE = join(ROOT, "archive");
const CACHE = join(ROOT, ".cache", "fars");
const UA = "datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)";
mkdirSync(CACHE, { recursive: true });

const sha = (buf) => createHash("sha256").update(buf).digest("hex");
async function get(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return { buf: Buffer.from(await res.arrayBuffer()), lastModified: res.headers.get("last-modified") };
}

const out = { retrieved: new Date().toISOString().slice(0, 10), userAgent: UA, fars: [], documents: [] };

for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) {
  const url = `https://static.nhtsa.gov/nhtsa/downloads/FARS/${y}/National/FARS${y}NationalCSV.zip`;
  const file = join(CACHE, `FARS${y}NationalCSV.zip`);
  let buf, lastModified;
  if (existsSync(file) && process.argv.includes("--use-cache")) {
    buf = readFileSync(file);
    const head = await fetch(url, { method: "HEAD", headers: { "User-Agent": UA } });
    lastModified = head.headers.get("last-modified");
  } else {
    ({ buf, lastModified } = await get(url));
    writeFileSync(file, buf);
  }
  const rec = { year: y, url, bytes: buf.length, lastModified, sha256: sha(buf) };
  out.fars.push(rec);
  console.log(`${y}  ${buf.length} bytes  ${lastModified}  ${rec.sha256}`);
}

// NHTSA documents. [archive file name or null, url, what it is used for]
const DOCS = [
  ["nhtsa-tsf-2023-annual-report-dot-hs-813738.pdf", "https://crashstats.nhtsa.dot.gov/Api/Public/ViewPublication/813738",
    "Traffic Safety Facts 2023 (Aug 2025), Table 2: population and VMT 1966-2023"],
  ["nhtsa-overview-2024-dot-hs-813791.pdf", "https://crashstats.nhtsa.dot.gov/Api/Public/ViewPublication/813791",
    "Overview of Motor Vehicle Traffic Crashes in 2024 (Apr 2026): 2024 VMT, file versions (1975-2023 Final, 2024 ARF)"],
  ["nhtsa-fars-encyclopedia-trends.html", "https://www-fars.nhtsa.dot.gov/Main/index.aspx",
    "FARS Encyclopedia national trends 1994-2024: deaths by person type, VMT, resident population"],
  ["dot-data-portal-fars-metadata.json", "https://data.transportation.gov/api/views/mzrg-xkip.json",
    "US DOT open data portal catalogue record for FARS (publisher NHTSA, access level and rights: public)"],
  [null, "https://crashstats.nhtsa.dot.gov/Api/Public/ViewPublication/813794",
    "FARS Analytical User's Manual, 1975-2024 (Apr 2026, DOT HS 813 794): PER_TYP and BODY_TYP codes; excerpt in fars-manual-excerpts.txt"],
];
for (const [name, url, use] of DOCS) {
  const { buf, lastModified } = await get(url);
  const rec = { name, url, use, bytes: buf.length, lastModified, sha256: sha(buf) };
  if (name) writeFileSync(join(ARCHIVE, name), buf);
  else writeFileSync(join(CACHE, "fars-manual-813794.pdf"), buf);
  out.documents.push(rec);
  console.log(`${name ?? "(manual, cache only)"}  ${buf.length} bytes  ${rec.sha256}`);
}

// Text layer of the two PDFs, for build.mjs to parse (pdftotext -layout).
for (const name of ["nhtsa-tsf-2023-annual-report-dot-hs-813738", "nhtsa-overview-2024-dot-hs-813791"]) {
  execFileSync("pdftotext", ["-layout", join(ARCHIVE, `${name}.pdf`), join(ARCHIVE, `${name}.txt`)]);
}
const manual = join(CACHE, "fars-manual-813794.txt");
execFileSync("pdftotext", ["-layout", join(CACHE, "fars-manual-813794.pdf"), manual]);
console.log(`manual text at ${manual}; archive/fars-manual-excerpts.txt holds the code tables used`);

writeFileSync(join(ARCHIVE, "sources.json"), JSON.stringify(out, null, 2) + "\n");
