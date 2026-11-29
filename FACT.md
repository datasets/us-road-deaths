# Fact check: us-road-deaths

Claim (README "What stands out"): In 2024, 7,080 pedestrians were killed on US roads, 72% more than the 4,109 killed in 2009, the fewest in any year since 1975. Pedestrians were 18.0% of all road deaths in 2024, up from 12.1% in 2009 and the highest share in the 1975-2024 data. Deaths of everyone else rose 8%, from 29,774 to 32,174. 2024 figures are from NHTSA's Annual Report File and are subject to revision in the final file.

Also in the README intro and PACK.md: 39,254 deaths in 2024 at 1.19 per 100 million vehicle miles (11.54 per 100,000 people); 44,525 and 3.35 in 1975; most deaths 51,093 (1979), fewest 32,479 (2011).

Recompute (run in the dataset root; none of the fields used contains a comma):

```sh
node -e 'const fs=require("fs");const r=fs.readFileSync("data/road-deaths-by-person-type.csv","utf8").trim().split("\n").slice(1).map(l=>l.split(","));const T={},P={};for(const x of r){T[x[0]]=(T[x[0]]||0)+ +x[2];if(x[1]=="pedestrian")P[x[0]]=+x[2];}const ys=Object.keys(P);const minY=ys.reduce((a,b)=>P[b]<P[a]?b:a);const sh=y=>100*P[y]/T[y];const maxShareY=ys.reduce((a,b)=>sh(b)>sh(a)?b:a);const Y=fs.readFileSync("data/road-deaths-by-year.csv","utf8").trim().split("\n").slice(1).map(l=>l.split(","));const g=y=>Y.find(x=>x[0]==y);const mx=Y.reduce((a,b)=>+b[2]>+a[2]?b:a),mn=Y.reduce((a,b)=>+b[2]<+a[2]?b:a);console.log({ped2024:P[2024],fewestPedYear:minY,fewestPed:P[minY],pedRisePct:(100*(P[2024]/P[minY]-1)).toFixed(1),share2024:sh(2024).toFixed(1),share2009:sh(2009).toFixed(1),highestShareYear:maxShareY,others2009:T[2009]-P[2009],others2024:T[2024]-P[2024],othersRisePct:(100*((T[2024]-P[2024])/(T[2009]-P[2009])-1)).toFixed(1),y2024:g("2024").slice(0,7),y1975:g("1975").slice(0,7),maxYear:mx.slice(0,3),minYear:mn.slice(0,3),status2024:g("2024")[1]})'
```

Output:

```
{
  ped2024: 7080,
  fewestPedYear: '2009',
  fewestPed: 4109,
  pedRisePct: '72.3',
  share2024: '18.0',
  share2009: '12.1',
  highestShareYear: '2024',
  others2009: 29774,
  others2024: 32174,
  othersRisePct: '8.1',
  y2024: [ '2024', 'annual_report_file', '39254', '3294031', '340111000', '1.19', '11.54' ],
  y1975: [ '1975', 'final', '44525', '1327664', '215973199', '3.35', '20.62' ],
  maxYear: [ '1979', 'final', '51093' ],
  minYear: [ '2011', 'final', '32479' ],
  status2024: 'annual_report_file'
}
```

Exact shares: 2024 18.036%, 2023 17.957%, 2022 17.773% (the next highest); the lowest share is 2004 (10.914%), not 2009.

Independent checks against NHTSA's own figures (no FARS download needed):

- `archive/nhtsa-overview-2024-dot-hs-813791.txt`: "Pedestrians 7,367 7,080" (2023, 2024), "41,025 in 2023 to 39,254 in 2024", rate 1.19 in 2024; "Sources: FARS 1975-2023 Final File, 2024 ARF".
- `archive/nhtsa-fars-encyclopedia-trends.html` (also live at https://www-fars.nhtsa.dot.gov/Main/index.aspx): Pedestrians row, 2024 7,080 ... 2009 4,109; Total* 2024 39,254, 2009 33,883.
- `archive/nhtsa-tsf-2023-annual-report-dot-hs-813738.txt`, Table 2: 1975 44,525, 3.35; 1979 51,093; 2011 32,479.
- `node scripts/build.mjs` checks totals, person-type counts, denominators and rates against the archived sources. Selected person-type comparisons permit differences within configured tolerances: 2 for 1996 other_or_unknown, and 10 for drivers, passengers and motorcyclists in 2020-2024. Other count and rate comparisons require equality.

Independent checks confirm that 2009 is the pedestrian-count minimum across 1975-2024. Traffic Safety Facts 2023 Table 4 also corroborates all pedestrian counts for 1975-2022. The documented 1996 and 2020-2024 classification differences were verified individually and do not affect pedestrian counts or national totals. The licence reasoning (US-PD; no NHTSA licence page is script-readable, see archive/PROVENANCE.md) is worth a second look.
