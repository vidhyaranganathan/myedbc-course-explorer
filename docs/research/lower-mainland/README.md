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

## IB and French Immersion (status = offered)

| District | IB Diploma | French Immersion |
|---|---|---|
| Langley | R.E. Mountain | Brookswood, Walnut Grove |
| Surrey | Semiahmoo, Johnston Heights | Earl Marriott, Kwantlen Park, Panorama Ridge, Salish |
| Vancouver | Britannia, Churchill | Churchill, Kitsilano, Van Tech |
| New Westminster | NWSS | NWSS |
| Burnaby | none found | Alpha, Cariboo Hill, Moscrop |
| Maple Ridge–Pitt Meadows | Garibaldi | Maple Ridge, Pitt Meadows |
| Coquitlam | Port Moody | Dr. Charles Best, Riverside |

## AP (from 2026-27 / 2027-28 course booklets)

Per-school AP course names are in each file's `AP` program `details`.

| District | Offers AP | Booklet checked, no AP |
|---|---|---|
| Langley | Aldergrove, D.W. Poppy, Fine Arts, Walnut Grove | Langley Secondary, Langley Fundamental, R.E. Mountain |
| Surrey | Earl Marriott, Enver Creek, Grandview Heights, Kwantlen Park, L.A. Matheson, Panorama Ridge, Salish, Tamanawis | Guildford Park, Johnston Heights, Lord Tweedsmuir, Princess Margaret, Queen Elizabeth, Semiahmoo, Sullivan Heights |
| Vancouver | Byng, David Thompson, Gladstone, Hamber, Kitsilano, Magee, Point Grey, Prince of Wales, Templeton, U Hill, Van Tech | Britannia, Churchill, John Oliver, Killarney, King George, Tupper, Windermere |
| New Westminster | — | NWSS |
| Burnaby | all 8 secondaries | — |
| Maple Ridge–Pitt Meadows | Maple Ridge, Thomas Haney (no list) | Garibaldi*, Pitt Meadows, Samuel Robertson, Westview |
| Coquitlam | Centennial*, Dr. Charles Best, Heritage Woods, Pinetree**, Terry Fox | Gleneagle, Port Moody*, Riverside |

\* weaker check (website only, or partial documents). \*\* Pinetree's AP sciences: booklet lists them for 2026-27, a school web page says "not running" — conflict noted.

**Still unread:** Brookswood (SharePoint), Thomas Haney (Adobe), Centennial (Heyzine), Clayton Heights (Sway), Frank Hurt (Canva), North Surrey (Adobe), Johnston Heights main guide (Smore), Inquiry Hub; Elgin Park, Fleetwood Park, Fraser Heights post no booklet.

## Known gaps

1. Remaining AP gaps are the unread schools above — all on third-party hosts.
2. Conflicts between pages are recorded in each file's `notes`.
3. Some district pages are dated (2017–2021); treat those entries as needing re-check.

## Next steps

- Have a person spot-check a sample against school sites before showing it to students.
