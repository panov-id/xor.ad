# Panel 13.11.2026: the table's tablet rail, nd4-compare names

Subject: app/src/screens/tables/Table.tsx (RailTablet at the tablet), scripts/design/nd4-extract.py (CSS of
main[data-screen="table"][data-width="tablet"]) and app/tokens/nd4-kit.css, scripts/design/back-walk.mjs (legs 94 and 160 rail
checks), scripts/design/nd4-compare.py and its test. Lenses: correctness (opus), security (fable). Both read statically, ran nothing.

lens coverage: 6 of 6 files.

## Correctness

1. Table.tsx — defect: only the game render had the tablet rail; the start/wait render and the elsewhere/error render kept
   the phone rail, SureMove too. FIXED for start/wait and error (same session); leg 160 checks the start screen at 820.
   SureMove (table-pass-confirm / table-giveup-confirm): FIXED, the rail CSS now covers both data-screens (archive png
   tablet-kypros-day/092, 093 show the rail); leg 94 opens «Give up» at 820 and checks the rail.
2. nd4-kit.css — not found: the selector cannot hit other widths (data-width only when tablet).
3. nd4-kit.css — not found: no double positioning with the generic nd-screen rail rule.
4. nd4-kit.css — minor: the rail is fixed at z 3, under the menu and ripples; no overlap with sheets found.
5. nd4-kit.css — minor, NOT VERIFIED: the board gets 708px at 820; fit not measured.
6. back-walk.mjs — the check can go red (seen); it does not measure the 112px offset or the rail height.
7. nd4-compare.py — not found.

## Security

critical: none. defect: none.
1. nd4-compare.py — minor: --out equal to --shots overwrites shots (as before this piece).
2. nd4-compare.test.py — minor: the temp dir is not removed.
3. back-walk.mjs — minor: no check that table-more / foot-more / help stay outside the rail box.
4. Table.tsx — the start branch without the rail (same as correctness 1).
Not found: path traversal (basename + inventory gate), glob injection (glob.escape), CSS from input, a new route through the
rail, the rail covering report/leave/lock (all above z 3; reasoned from CSS, not measured).
