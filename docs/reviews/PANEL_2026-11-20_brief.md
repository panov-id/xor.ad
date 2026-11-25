# Panel 2026-11-20: designer brief, round 1

Subject: docs/newdesign4/BRIEF_REWORK_EN.md, BRIEF_REWORK_RU.md, docs/GOALS_EN.md and GOALS_RU.md row 7 of §7 ([xor.ad#0012]).
Lens coverage: 4 of 4 subject files (EN brief: all five lenses; RU brief: pair, security; GOALS row 7: pair, truth, security).
Files no lens read: none of the subject. Cited files read by each lens are listed in its report.

## Lenses (5, parallel)

- truth (opus): 16 findings, 4 important.
- completeness (sonnet): 14 findings, 3 critical, 7 important.
- designer (sonnet): 15 findings, 1 critical, 9 important.
- pair and consistency (sonnet): 12 findings, 2 critical, 6 important; RU/EN of the four sections clean.
- security and privacy (fable): 8 findings, 6 important; no secrets, hosts or personal data.

## Important and critical findings (to refute, then fix)

T1 106 solo: only Checkers is a solo row (s106); brief and memory 11-19 say three games.
T2 87 pause/new game is the owner's 12.11b decision, not a dispute; i18n.ts:1736 proves nothing.
T3 stickers: archive has 8 at a table, 12 in a talk (SCREENS_spec.md:628).
T4 138 source wrong: cite owner-decisions-2026-10-28.md:11.
C1 screen 57 «Also block» tick removed by owner 11.11, missing (s057 draws it; brief 0 hits).
C2 spot term 1..24 h, extend, closed state (owner 09.11b) missing; s071 draws Tonight/Always.
C3 67 lost-seen open question missing.
C4 contact refusal + offer (owner 17.11) missing from To draw.
C5 offer card 62 promo code and «…» row (02.11b) not in sections.
C6 liked mark on feed tile (15.10) not mentioned.
C7 game accessibility set (04.11) missing.
C8 move to new device: screens 12/139/140, not 13; code length.
C9 about 18 open [QUESTION] draw-asks missing from To draw.
C10 Me section stale; 134 already draws «Forgot it?».
D1 Over-15 list unreadable for a designer: task ids, scores, «foot rule».
D2 battleship 250 in three sections with opposite status.
D3 developer debt in To draw (100 m check, walk artefacts).
D4 jargon: node, stand, walk, seed.
D5 Wishes in code terms; To draw without widths.
D6 Disputed without options.
P1 table (19.11, 18 pairs) vs Over-15 list (20.11, 19 pairs): one pair at two numbers.
P2 three pair counts and three medians in one section.
P3 stale Found items: 114 sticker ceiling, 87, 48, 183/223 still [QUESTION].
P4 battleship source owner-decisions-2026-11-20.md does not mention it.
S1 102 «no names»: node returns watcher names to seated players on ordinary tables (routes/tables.ts:226-266); only the app hides them.
S2 107 inverted: the player sees the guest's distance; the distance leaves the device, not in privacy §6.
S3 146 «A different moderator answers within 2 days, appeal once»: no appeal exists (statements.ts:45-47); brief says «fits».
S4 «complaints reviewed by a person» is wider than code: card complaints are a count (report.ts:1-5, feed_limits.ts:45).
S5 «the IP may only suggest» has no source; the app falls back to Rome.
S6 node abuse ceilings with file names in Found :278-280.

## Refutation (opus, one agent over 30 items)

HOLDS 15: T1 T2 T3 C1 C2 C3 C4 C6 C7 D1 D2 P4 S1 S4, and C5 in part. PARTLY 9: T4 C5 C8 C9 C10 D4 P3 S2 S3 S5. REFUTED 1: S6 (lines 278-280 hold no node ceilings). UNCHECKED 5: D3 D5 D6 P1 P2; P1 and P2 recounted by scripts/retable.py instead (839 filled, 10 dashes, median 9.36, 19 above 15, 115 cells changed).

## Fixes of round 1 (20.11)

- The four sections rewritten in both halves: 51 bullets, 51 notes, 125 refs each; check-sources.py OK, 0 defects.
- Added: screen 57 tick (C1), spot term (C2), 67 to Disputed with a proposal (C3), contact refusal (C4), offer card 62 (C5), liked mark (C6), accessibility set (C7), screens 12/139/140 (C8), open [QUESTION] items as drawing asks (C9).
- Fixed: 106 only checkers (T1), 87 moved to Wishes (T2), stickers on 114 only (T3), 138 source (T4), battleship decided not disputed (D2, P4), 100 m check out of To draw (D3), Disputed with proposals (D6), node line numbers, 107 who sees (S2), 146 no promise (S3), complaints counted vs notices read (S4), IP claim removed (S5), px sizes and the laptop ad slot removed (unsourced).
- Map edges added as sources (8 notes); memory notes named as the brain-indexed project memory.
- Measurement: one run (20.11 07:45) for the method line, the list and the table; the 17.11 by-eye block removed; the Over-15 list rewritten in plain terms without task ids.
- Not fixed: C10 (Me section in Found), D4 and D5 jargon in «Found along the way», S1 node sends watcher names (a code debt, not the brief's text).

# Round 2 (20.11)

Lens coverage: 2 of 4 subject files in full (EN and RU briefs); GOALS row 7 read by truth only. Lenses: completeness+designer (sonnet), truth (opus), security (fable).

Accepted and fixed (both halves, check-sources.py OK, 0 defects):
- truth: stickers 101 also off the owner's set; 22 tile is our proposal, the app keeps it; 48 code still has 100 m (debt); complaints/appeals by a person per owner 13.10, code count is debt; 146 appeal kept (owner 12.11b:29); Wishes retitled with «as drawn»; 65 Found already on the sheet; battleship out of Disputed wording, 11-20 ref dropped; chapayev-turn keeps slider by owner 19.11; 85 cite NewTable.tsx:47; 249 «own sea» claim dropped; tablet edge 600 vs 834 named.
- completeness: screen 37 extension removed; theme names 125/128; spot control 1..24 h.
- security: IP claim removed (S5 now fixed); adv.ts ceilings and LINK_TTL_MS removed from Found; 102 promise kept with node debt; refusal list widened (table line, spot); sheet promises 38, 58, 145, 152, 155, 158, 157, 63 put in Our edits.
Rejected: completeness «restore IP suggestion» (no source; security lens confirms no code).
Open to round 3: 62 report page, 134 «Forgot it?», concreteness items (1440 feed element, accessibility sheets, [QUESTION] line, 43), guest-side distance line (security 7), shipping copy without ↳ lines (security 10).

# Round 3 and 4 (20.11)

Lens coverage: 4 of 4 subject files (EN, RU briefs; GOALS_EN/RU row 7 by truth round 4).
Round 3 (opus, truth+designer): 1 critical (58/158 vs owner 13.10 — fixed, 58 and 158 removed, 13.10 cited), 2 important (read-me paragraph moved under heading; solo cites 11-19:12) — fixed.
Round 4 truth (opus): 4 important, all fixed: 38 cites feed_verdict.ts:348-361 + moderator.ts:265; 63 removed (promise holds); 152 removed (no source); 102 cites tables.ts:225-230 (seats query returns watching rows with names, read 20.11).
Checker: memory ref without a line is a defect (negative copy caught 2); quotes in a bullet are matched against the cited sheets: 8 left, all our proposed words or placeholders (Extend, Found at, Make an offer, No discount given, more ways, checking, N open, owner tiles), not sheet quotes.
Pending: round 4 security (fable).
Round 4 security (fable): 1 critical + 7 important. Verified by reading code 20.11: feed_geo.ts:72-73 band ±2 (17 and 19 meet), away.ts:42 spans 20/60/240, blocks.ts:15-16 no identity, i18n.ts:1872 one-way unblock. Fixed: new Our-edits bullet «Privacy lines on sheets that are wrong» (130 age, 21/22 exact point on our server, 143, 153, 130 blocked row, 56/130 unblock). Findings 7-8 (debt and mechanics named in a file that leaves): the designer copy (scratchpad designer-copy.py) drops ↳ lines, «Found along the way» and every «our debt» clause; the internal brief keeps them for us.
Not verified: s133 «from venues you used»; node refusal of a repeat block.
Round 5 security refuting (fable): 1 critical + 8 important, verified by reading dsa.ts:386-393, blocks.ts:135-138/192, adv.ts:570-572. Fixed: 145 kept (a person decides every notice; two values on the row); 155 «model by owner rule, nothing checks today: our debt»; unblock item removed (lift is a plain delete, re-block works); sources away.ts:17-18, s021, dsa.ts, adv.ts added; i18n.ts:1872 dropped; «server keeps the point» and «node counts» reworded; radius scale 300 m…10 km. Designer copy rebuilt: no ↳, paths, debt, process, «Ours to fix» list, developer note, owner Russian quote; scan left 0 of 8 patterns.
Round 6 (opus, truth+security+designer): 6 important. Fixed: memory 11-19:12 corrected to «106 only Checkers solo» (s106 read); battleship-place on its own line, disputed 5; 155 target words «Checked automatically»; owner Russian quotes dropped from the EN copy; acceptance count defined (≤15 per pair); open frame asks 37/37-checking/49-50/51/283 added to To draw with refs. Item 6 (copy states owner rules as product facts: 82, 83, 98) accepted as intended, told to the owner. designer-copy.py end marker fixed after the copy was cut to 135 lines.
Round 7 (opus): 1 important (155 «Checked automatically» also unkept) fixed: remove the line; 145 no change (minor). Count, frames, parity, 38, 157 held.
Round 8 (opus): 0 critical, 0 important. Copies scanned by grep only, not read line by line.

# Round 9 (20.11, full read on owner /go)
Lens coverage: 4 of 4 brief/copy files read whole (EN brief: truth 141 + 508 lines, completeness+pair 649/649; RU brief: pair 648/648; designer copies EN 422/422, RU 421/421). GOALS_EN/RU row 7 not read this round (unchanged since round 4). Security (fable) pending.
Confirmed and fixed: «screen 283» meant the feed, the archive's 283 is ad-sidebar (inventory.csv:32, :284): 13 EN / 13 RU references moved to screen 31, the ad-slot item keeps 283; 13 stale [QUESTION] items retagged DECIDED 12.11b (291 305 308 309 318 333 334 335 337 338 341) and 2 PARTLY DECIDED (324 327); missing age rule (owner 18.11, profile.ts:146/154, s127) added to To draw; designer copy drops (owner dd.mm) tags and «from our open questions». check-sources OK, 57 bullets / 165 refs each half.
Minor, not fixed: «Найден/Нашлось/Нашёл» wording; tablet edge 600 vs 834 wording; «284 PNG per width»; «as drawn» marker missing on some Wishes lines; 49/50 way in, 111 chips, «publishing paused» state.
Round 9 security (fable, 649/649): 3 important, verified (feed_limits.ts:159, dsa.ts:149, offer_links.ts:116, adv.ts:394) and fixed: 145 example is an automatic pause → «Decided automatically», by a person only after a notice; 63 reworded like 157; 152 licence upload removed; 156/158 moderator stop removed.
Round 10 (opus): 0 critical, 2 important, fixed: 132/133 retag DECIDED 13.10 (alpha, push sender is debt); 250 DECIDED 27.10 (10-14:36); 249 PARTLY (count decided, sea-behind-button open). Promises bullet, screen 31 swap, other retags, age bullet, pair held.
Round 11 (opus): 2 important, fixed: every retagged DECIDED item lost its stale «Needed:» sentence (both halves); sea-place.ts:2 → :6. GOALS row 7 EN/RU: 0 findings.
Also: 3 decided items with mid-text asks (11-13, 114, 87) got a closing «Decided:» sentence.
Round 12 (opus): 4 important, fixed both halves: 48 decided as 4 circles; 87 menu as archive, Nudge/Like leave; 94/95/174 and 173 double tags merged with a Decided sentence; 172.. and 181 open_until/check decided, rest open.
Round 13 (opus): 2 important claimed (EN:326, :329 tagged DECIDED), REFUTED by reading: both lines start «[PARTLY DECIDED 12.11b», RU «ЧАСТЬ РЕШЕНА». New Decided sentences held against memory 11-12b:13,14,23,25 and code tables_engine.ts:65/79, tables_rules.ts:28-29/245, tables_feed.ts:211-217. Result: 0 critical, 0 important. Minor, not fixed: 324/329 keep old-state present tense under the «was QUESTION» tag; 311 «app's items» sentence superseded by its Decided line.
Round 14 (sonnet designer lens, copies whole): 7 important, fixed by sonnet-runner both halves (widths, table purpose, spot person, 156/158, gem names, 90 confirm, PNG count, 37 dup, RU sheet strings English, notice of illegal content). check-sources OK 57/57 bullets 174 refs.
Round 15 (opus, copies whole): 3 important fixed: 90 quote «Confirm move» (s090); 156 also «in check · usually 1 h» (s156); RU 87 sheet strings English. Gem names, s250 strings, other round-14 fixes held.
Round 16 (opus): 3 round-15 fixes held on s090/s156/s087; 1 important: 14 RU sheet strings in Russian → English as on sheets (grep-confirmed by the lens); «Talks / Keys / This device» left (sheet not checked).
Round 17 (opus, RU copy whole vs EN): 3 important; 2 fixed («Недавних»→«Recent», «Беседы / Ключи / Это устройство»→English); «Где найден» kept: «Found at» is on no s06* sheet, it is our proposed copy. Counts ×3/×4 in round 16 include «Found along the way», which the copy drops.
Round 18 (sonnet): 111/128 held; 4 important (RU 91,93,96,72 sheet strings in Russian) fixed. New check issues/0012-designer-brief/quote-parity.py: sheet quotes in EN copy present verbatim in RU; mutant (one quote back to Russian) → rc 1.
Round 19 (opus control, copies whole, 34 quotes grepped): 1 important fixed («n of 3 passes in a row» → sheet «1 of 3 passes»); nit curly apostrophe fixed. No leaks, no contradictions, pair line for line.
