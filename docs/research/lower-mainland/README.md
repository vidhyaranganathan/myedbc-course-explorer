# Lower Mainland secondary programs — research

Raw research for expanding BC Course Finder beyond the provincial course list to what each Lower Mainland school actually offers (AP, IB, French Immersion, academies, dual credit, trades). Not yet used by the app.

- **Retrieved:** 2026-12-15, from official district sites only (each entry has a `source` URL).
- **Rule:** nothing guessed. Each program has `status`: `offered`, `not_found` (searched, nothing found), or `exam_centre_only`.
- **Not covered:** content on blocked hosts — school subdomains, `media.*` PDF course booklets, Google Docs, college sites. Each file lists them in `blocked_urls`.

## Coverage

| District | File | Schools | School programs | District programs |
|---|---|---|---|---|
| Langley (SD35) | `sd35-langley.json` | 11 | 46 | 13 |
| Surrey (SD36) | `sd36-surrey.json` | 26 | 48 | 38 |
| Vancouver (SD39) | `sd39-vancouver.json` | 18 | 54 | 36 |
| New Westminster (SD40) | `sd40-newwest.json` | 3 | 26 | 7 |
| Burnaby (SD41) | `sd41-burnaby.json` | 8 | 37 | 16 |
| Maple Ridge–Pitt Meadows (SD42) | `sd42-mapleridge.json` | 6 | 36 | 10 |
| Coquitlam (SD43) | `sd43-coquitlam.json` | 11 | 45 | 19 |

## IB, AP, French Immersion (status = offered)

| District | IB Diploma | French Immersion | AP (confirmed on a page) |
|---|---|---|---|
| Langley | R.E. Mountain | Brookswood, Walnut Grove | D.W. Poppy, Fine Arts, Walnut Grove (Brookswood = exam centre only) |
| Surrey | Semiahmoo, Johnston Heights | Earl Marriott, Kwantlen Park, Panorama Ridge, Salish | Earl Marriott |
| Vancouver | Britannia, Churchill | Churchill, Kitsilano, Van Tech | Byng, Gladstone, Magee, Point Grey, Templeton, U Hill, Van Tech |
| New Westminster | NWSS | NWSS | none found |
| Burnaby | none found | Alpha, Cariboo Hill, Moscrop | all 8 secondaries (district page) |
| Maple Ridge–Pitt Meadows | Garibaldi | Maple Ridge, Pitt Meadows | Maple Ridge, Thomas Haney |
| Coquitlam | Port Moody | Dr. Charles Best, Riverside | Centennial, Heritage Woods, Pinetree, Riverside, Terry Fox |

## Known gaps

1. **AP course lists per school** — mostly inside course-booklet PDFs on blocked `media.*` hosts. "None found" for AP usually means "not visible", not "not offered" (except NWSS, whose full booklet was read).
2. **Course booklets** — only New Westminster's was read in full.
3. **Conflicts on source pages** are recorded in each file's `notes` (e.g. Surrey Punjabi school count, Coquitlam trades locations).
4. Some district pages are dated (2017–2021); treat those entries as needing re-check.

## Next steps

- Allow the `media.*` hosts per district to read course booklets and fill AP lists.
- Have a person spot-check a sample against school sites before showing it to students.
