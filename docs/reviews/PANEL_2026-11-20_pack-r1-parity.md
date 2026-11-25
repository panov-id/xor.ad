# Parity lens RU/EN, raw (2026-11-20)

Method: script (scratchpad par.py) splits each file by heading, counts per section: heading level, list items, table rows, code lines, text lines, numbers, links. Then line-by-line number diff for lines 198-656 of BRIEF_REWORK.

## BRIEF_REWORK_RU.md vs BRIEF_REWORK_EN.md
Totals: 656/656 lines, 18/18 headings, same levels and order, all list items, table rows, code lines equal per section. Source links equal (except self-line refs below).

Mismatches:
1. LOW  RU:339 / EN:339  EN adds screen id name «departure-1» ("Screen 138 departure-1"); RU says only "Экран 138". Number 1 only in EN.
2. LOW  RU:340 / EN:340  EN adds «departure-3» ("Screen 140 departure-3"); RU says only "Экран 140". Number 3 only in EN.
3. LOW  RU:169 / EN:169  Self-references "BRIEF_REWORK_RU.md:252,254,268,271,284" vs "BRIEF_REWORK_EN.md:253,255,269,272,285": line numbers differ by 1 between the files, and in both the targets are stale (RU 253/284 blank..., EN 253/255/269 blank; they point at neighbours of the items, not the items). Needs regeneration of the refs, not a text fix.
4. LOW  RU:28 / EN:28  "14 298" vs "14,298": same number, locale thousands separator; not a real mismatch.
5. LOW (noise, not a defect) RU:204-205,227-231,360  numbers shift between lines only because of different line wrapping; the set of numbers per item is equal.

Checked equal: section 147 «Что дорисовать» numbers differ only through item 3 above (252/253 etc. are the self refs). Table at lines 625-645 equal in all values.

## SCREEN_DATA_RU.md vs SCREEN_DATA_EN.md
53/53 lines, 10/10 headings, list items, numbers, links equal in every section. 0 mismatches.

## Counts
HIGH 0, MEDIUM 0, LOW 3 real (items 1-3) + 2 non-defects (4, 5).
