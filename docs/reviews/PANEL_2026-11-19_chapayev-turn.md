# Panel 19.11.2026 — chapayev-turn 820 (xor.ad#0002)

Lens coverage: 7 of 7 files (Table.tsx, table.test.ts, table-over-look.test.ts, back-walk.mjs, boards-physics.tsx, kit.css, chapayev-aim-from-archive.py).
No Consumer lens: no package `src/` other services install is in the diff.

## Security (fable)
No critical or important. Minor: chapayev-aim-from-archive.py printed «equals» when BEGIN was present without END — fixed, rc=1 on a copy with END removed, rc=0 on the real kit.css.
Heads check matches the walker's own mock name — proves the title format only.

## Correctness (sonnet)
1. important, Table.tsx foot: `footInput(view) && !board` dropped the input at desk too, where the archive laptop sheets have «Message …» — fixed to `(desk || !board)`, test reads 12 laptop sheets.
2. important, product: chapayev second tap on the aim flicks with no confirm, bypassing «Confirm moves» — left to the owner.
3. minor: several checks are source-text regexes; heads regex runs over the whole main text.
4. not found: «You» never lands on the right chip; heads filled once per game.

## Not refuted by a second agent
Findings 1 and 2 were confirmed by reading Table.tsx:337 and boards-physics.tsx:24 myself; no separate refuter ran.
