# Panel 2026-11-20, pack round 1, lens «sources» (raw findings)

Read-only. Files: docs/newdesign4/BRIEF_REWORK_EN.md (RU has the same 656 lines, 58 `↳` source lines in each),
issues/0013-screen-data-formats/SCREEN_DATA_EN.md / _RU.md. Each cited line was opened by script
(python, file split by line). Memory = ~/.claude/projects/-home-eugene-panov-Projects-panov-id-xor-ad/memory/.

## Sampled claims (29), source supports?

| # | Claim (EN line) | Source opened | Verdict |
|---|---|---|---|
| 1 | 78 battleship: app deals, shuffle (owner 27.10) | memory owner-decisions-2026-10-14.md:36, sea-place.ts:1 | supports |
| 2 | 80 fleet 10 ships 20 cells | sea-place.ts:6 FLEET_SIZES | supports |
| 3 | 82 owner's 8 stickers | owner-decisions-2026-10-13.md:15, depth/core/sticker.ts:9 | supports |
| 4 | 82 «6 a minute» | relay/node/src/lib/tables.ts:37 | supports |
| 5 | 84 tick removed from 57 | owner-decisions-2026-11-11.md:15 | supports |
| 6 | 86 spot term ≤24 h, extend forever | owner-decisions-2026-11-09b.md:14 | supports |
| 7 | 88 radius without 100 m; code still has 100 m | owner-decisions-2026-11-12b.md:13, feed-logic.ts:7 | supports |
| 8 | 90 «Same / Different» | owner-decisions-2026-11-12b.md:15, i18n.ts:1325 | supports |
| 9 | 90 4 signs of letters and digits | depth/core/transfer.ts:169-172 (`checkDigest`) | weak: line does not show 4 signs or the alphabet |
| 10 | 92 phrase size 40/100 (owner 26.10) | feed-logic.ts:80-85 | supports |
| 11 | 94 app keeps «Where I am now», says no location | Place.tsx:255 | supports |
| 12 | 96 1440 without panel | owner-decisions-2026-11-02.md:20 | supports |
| 13 | 100 complaints, notices, appeals reviewed by a person (owner 13.10) | owner-decisions-2026-10-13.md:13 | partly: memory says a person only for complaints; notices and appeals are not named; conflicts with memory moderation-model-only.md |
| 14 | 102 no appeal step yet | relay/node/src/routes/statements.ts:45 | supports |
| 15 | 110 «Found» lives as lost, 3 days | relay/node/db/096_feed_stray.sql:2 | supports |
| 16 | 112 last three places, device only | app/src/place.ts:19 (key only); RECENT_MAX at :20 | supports, line off by one |
| 17 | 120 2 min to come back | relay/node/src/lib/tables.ts:30 | supports |
| 18 | 122 pause up to 30 min | relay/node/src/lib/tables.ts:29 | supports |
| 19 | 126 confirm moves setting | Table.tsx:64 CONFIRM_KEY | supports (default-on-phones not on that line) |
| 20 | 129 forced take / check on node | tables_rules.ts:28 | supports |
| 21 | 136 free seats dimmed | routes/tables.ts:251-252 (cited :252) | supports |
| 22 | 138 hangman 4–12 letters | tables_word.ts:88 | supports |
| 23 | 142 liked phrase stays with mark | owner-decisions-2026-10-15.md:11, feed-card.tsx:121 | supports |
| 24 | 170 age lock 365 days, never below 21 | owner-decisions-2026-11-18.md:7, profile.ts:146, :154 | supports |
| 25 | 178 Russian texts | app/src/i18n.ts:15 (`ru: {`) | weak: points at the block start, not the «Пропустить» key |
| 26 | 187 solo only dots and battleship | solo-logic.ts:10 | supports |
| 27 | 189 owner tiles «phrases, talks, tables» | owner-decisions-2026-10-28.md:11 | supports |
| 28 | 298 MOVE_CODE_LENGTH 9 | depth/core/move_flow.ts:16 | supports |
| 29 | 331 area_radius only in create body, depth/core/tables.ts:62 | tables.ts:62 is `lines: TableLine[]`; area_radius is at :69 | wrong line |
| 30 | 329/334 node checks only turn and cell, tables_grid.ts:23 / :1-7 | tables_grid.ts:23 now says rules are on the node (tables_rules.ts) | stale quote inside a DECIDED item |
| 31 | 351 lapsed turn passes only in durak, tables_deck.ts:29 | :29 is «a table stay one seat at a time»; the pass rule is at :28 | line off by one |
| 32 | 348/82 archive 12 stickers | SCREENS_spec.md:628 | supports |
| 33 | 353 two round-end screens | SCREENS_spec.md:653 | supports |
| 34 | SCREEN_DATA 30 a page, 128 chars | routes/feed.ts:280, :48 | supports |
| 35 | SCREEN_DATA code lives 120 s | relay/node/src/routes/transfer.ts:46 | supports |
| 36 | SCREEN_DATA tables up to 25 km | routes/tables.ts:752 LIST_RADIUS_CEILING 25000 | supports |

Supported 27, partly/weak 4 (#9, #13, #19 partial, #25), wrong or stale line 4 (#16 minor, #29, #30, #31).

## Findings

1. HIGH defect, BRIEF_REWORK_EN.md:100 (and RU pair): «Complaints, notices of illegal content and appeals are reviewed by a person (owner 13.10)». Source owner-decisions-2026-10-13.md:13 names a person only for complaints; memory moderation-model-only.md says no human moderator. Claim is wider than its source and contradicts another memory note.
2. MEDIUM defect, BRIEF_REWORK_EN.md:331: cites depth/core/tables.ts:62 for area_radius; that line is `lines: TableLine[]`, area_radius is at :69.
3. MEDIUM defect, BRIEF_REWORK_EN.md:329, :334: quote «the node checks only the turn and the cell (tables_grid.ts:23 / :1-7)» — the cited line now says the opposite (rules on node). Item is tagged DECIDED, but the stale sentence reads as current fact.
4. MEDIUM defect, issues/0013-screen-data-formats/SCREEN_DATA_EN.md / _RU.md, all sections: no claim carries its own source; the header points to inventory-raw.md, which holds file:line per row. Owner rule «every claim has a source» is met only indirectly. 3 of 3 spot-checked numbers are right.
5. MEDIUM, BRIEF_REWORK_EN.md:12 «283 screens … 8 themes (4 stones × day/night)», :45, :47 «night colors exist only in HTML», :363-367 diff scores (17.28, 16.30 …): factual claims with no source (scores need the measuring script and its log).
6. LOW defect, BRIEF_REWORK_EN.md:91 (source line): depth/core/transfer.ts:169-172 is `checkDigest`, does not show «4 signs of letters and digits».
7. LOW defect, BRIEF_REWORK_EN.md:179: app/src/i18n.ts:15 is `ru: {`, not the «Пропустить» key.
8. LOW defect, BRIEF_REWORK_EN.md:351: tables_deck.ts:29 off by one (rule at :28).
9. LOW defect, BRIEF_REWORK_EN.md:113: app/src/place.ts:19 is the key; «three» is RECENT_MAX at :20.
10. LOW, BRIEF_REWORK_EN.md:127: «default on phones» not supported by Table.tsx:64 alone (other cited lines :536, table-logic.ts:110 not opened).
11. not found: claims with no source in sections 1-3 (lines 9-53) are mostly questions to the designer, not facts; not counted as defects.

Unsourced bullet lines found by script (bullet with no `↳` line and no file/date ref): 19 in EN; 8 of them are facts (12, 13, 45, 47, 363, 365, 366, 367), the rest questions.

Not checked: RU pair line by line (only line count and `↳` count equal, 58 = 58); doc: app/src/nd4/raw/*.gen.tsx:6 cites (not opened); map: edges (not checked against docs/map.edges).
