# Panel 2026-11-20, pack round 1, lens «designer reader» (raw)

Reader: an outside designer who gets the pack and must redo the archive sosed-design-2026-10-29.
Read whole: docs/newdesign4/BRIEF_REWORK_EN.md (656 lines), issues/0013-screen-data-formats/SCREEN_DATA_EN.md (53 lines).
NOT VERIFIED: layouts/, layouts/ours/*.webp, INDEX.md were not opened; findings on them come only from what the brief says.

## CRITICAL
1. BRIEF_REWORK_EN.md:198-355 «Found along the way»: ~150 lines of work log (QUESTION / DECIDED / RESOLVED / SHOT / BUILT / PARTLY DECIDED, `k-tile k-ghost`, `crowd.mjs line 333`, `VITE_ADS`, `cabinet/Offers.tsx`, `UNDO_HIDE_MS`, BACKEND_GAPS). Line 199 says the sections above win where they differ, so the designer must diff ~150 items by hand; line 182 makes every open [QUESTION] a drawing order. Which are open, which need a frame, which are developer notes: cannot tell. Needed: one list of open questions to the designer (screen + ask), the log out of the pack.
2. BRIEF_REWORK_EN.md:73-103 and every `↳` line: sources are repo paths (`relay/node/src/...`, `app/src/nd4/raw/s038-...gen.tsx:6`, `memory: owner-decisions-...md`, `map:` edges). Line 72 says only the first line matters, but long first lines (73, 74) are the orders themselves and are dense multi-screen paragraphs. Needed: one screen per line, sources in an appendix.
3. BRIEF_REWORK_EN.md:357-656 «Reconciliation»: 849 scores from `scripts/design/nd4-compare.py` with no meaning for the reader (scale, good/bad, threshold 15 explained only in 186). Line 362 «ours to fix, no drawing needed». Needed: drop from the designer's pack or one line «no action for you».
4. BRIEF_REWORK_EN.md:9 vs 15-33: line 9 «the archive layout is the reference: change it only where an item says so»; items 1-2 ask for a component kit and width rules that reshape every screen. Deliverables (per-screen HTML? kit only? PNGs? which themes/widths), format and done-criterion are nowhere listed.

## HIGH
5. BRIEF_REWORK_EN.md:7-9: pack list omits INDEX.md and layouts/ours/*.webp; file naming `NNN-id-W.html`, how to open (fonts/CSS needed?), and that the webp is the app's current state, not a target, are not said.
6. BRIEF_REWORK_EN.md:3, 72, 153, 192: the archive zip, `SCREENS_spec.md`, `README_design.md`, `png/phone-kypros-day/016-site.png`, `screens/kypros-phone.html` are cited; whether they are in the pack is not said.
7. BRIEF_REWORK_EN.md:73 vs 100: 73 «nothing checks offers today... the model will», 145 «Decided by a person» only after an illegal-content notice; 100 «complaints, notices and appeals are reviewed by a person». Which words on 145/146/57/58: contradictory.
8. BRIEF_REWORK_EN.md:96 vs 242 and 285: 96 decided (no Talks pane at 1440); 242 RESOLVED item still phrased as a question; «panel from 1920» only in the log (285). Item 1 asks for 1920 rules without saying 1920 gains a panel.
9. BRIEF_REWORK_EN.md:150, 364: «223 with the power slider and the flick button»: what the flick button does and how it differs from the slider is not described; no reference picture.
10. BRIEF_REWORK_EN.md:82: «the designer should check which of 12 and 13 carries the check»: a product-flow investigation handed to the designer; unanswerable.
11. BRIEF_REWORK_EN.md:172 vs 15-25 vs 202-203: the tablet start width (600 / 820 / 834) asked three times in three wordings.
12. BRIEF_REWORK_EN.md:88 vs 254: «Our proposal: remove Where I am now» under «Our edits» (decided), while 254 says the owner already decided no location UI. Proposal or decision?
13. BRIEF_REWORK_EN.md:186-190 «Disputed... the designer decides»: 67 «owner has not decided» (a product decision), 186 a puzzle sheet for 12 games (scope), 187 tiles vs rows of 138 (owner's word exists). Not design decisions.
14. SCREEN_DATA_EN.md:5-48: grouped by area, no screen numbers; «Talks: up to 100 rows» cannot be tied to 108-124 without INDEX.md.
15. SCREEN_DATA_EN.md:7 vs BRIEF_REWORK_EN.md:225-229: data fixes «soon» at 65 min and no number; the brief still leaves the fade bar open (keep/drop/redraw). Close or ask once.

## MEDIUM
16. BRIEF_REWORK_EN.md:169: sources cite this brief at 253, 255, 269, 272, 285; those lines hold other items (253 screen 79, 255 location policy). Stale self-references.
17. BRIEF_REWORK_EN.md:105 vs 106-145: header says «as drawn» lines confirm; most lines are unmarked and several change sheets (106, 107, 122). Wishes that are orders.
18. BRIEF_REWORK_EN.md:107 vs 13, 55-57: new theme names (Limestone/Amber/Marble/Chalk) without mapping from the archive's `kypros` and the 3 others.
19. BRIEF_REWORK_EN.md:85 vs 229-231: phrase size rule given in characters at 85; px values (25/21/18) only in the log, which still says «One rule is needed».
20. BRIEF_REWORK_EN.md:59-62, 176: Russian is the main language but no Russian strings are in the pack (`app/src/nd4/texts/wizard-1.ru.json` is a repo path).
21. BRIEF_REWORK_EN.md:89, 91, 101, 103, 131 «our debt»: does it change the sheet or not? Not said.
22. BRIEF_REWORK_EN.md passim: internal words «node», «generator», «family», «pair», «crowd», «stand», «wired», «built» unexplained.
23. SCREEN_DATA_EN.md:50-53: which screens show «gone» / «too often» not listed; «Not covered: landing and onboarding» leaves screens 1-21 without data.
24. SCREEN_DATA_EN.md:31, 48: «the server has them, no screen shows them yet»: ask to draw or not?
25. BRIEF_REWORK_EN.md:68: priority covers items 1-8 only, not the four lists; no rounds or dates.

## LOW
26. BRIEF_REWORK_EN.md:25, 199: history notes («caught by review on 01.11», «checked 20.11»).
27. BRIEF_REWORK_EN.md:131, 186, 211 etc.: owner quotes in Russian in the EN brief, unreadable for an English reader.
28. BRIEF_REWORK_EN.md:192: «compare-layouts.py, 21.0 and 8.6 at limit 7, rendered with animation»: meaningless numbers to a designer.
29. BRIEF_REWORK_EN.md: the file is not valid UTF-8 (the Read tool flagged undecodable bytes in the 199-656 range, e.g. line 211 «stand as the …»).
30. SCREEN_DATA_EN.md:3: «sources: inventory-raw.md, checked by check-cites.py»: repo tooling not in the pack.

Counts: CRITICAL 4, HIGH 11, MEDIUM 10, LOW 5 (30).
