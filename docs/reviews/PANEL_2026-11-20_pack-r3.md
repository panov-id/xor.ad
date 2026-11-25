# PANEL 2026-11-20 · designer pack [xor.ad#0016] · round 3 (raw)
## security (fable, read the zip itself, sha256 ef38b05b2134c51e…; scripts in scratchpad/seclens3/)
No HIGH. 1 MEDIUM SCREEN_DATA_*:31,48 «the server has them, no screen shows them» -> FIXED: «no screen lists them yet».
2 MEDIUM BRIEF:82 sheet edits name unkept promises (remove «A person checks each offer») -> kept: the edit is the owner's ask (17.11), the designer needs it.
3 LOW STRINGS.md:1 repo paths -> FIXED, case «header names no repo path».
4 LOW BRIEF:34 1000 threshold admission (layout, harmless). 5 LOW product limits in SCREEN_DATA (info).
Not found: home paths, names, keys, IPs, UUIDs, memory names, docs/issues paths, network in layouts (2 inline DOM-only scripts), webp metadata (731 clean), zip comment/extra/symlink.
## code (sonnet) offline-open.mjs, offline-open.sh, offline-open.cases.sh, render-layouts.mjs
1 MEDIUM offline-open.mjs:44 any file:// counted inside -> FIXED (file://<dir>/ only), case planted file:///etc/hostname.
2 MEDIUM offline-open.mjs:31 links not resolved/escape -> FIXED (realpath inside dir, isFile, # and %20), case ../../etc/hostname.
3 LOW ERR_ABORTED false reds -> FIXED. 4-6 LOW/not-found.
7 MEDIUM render-layouts.mjs:102 exits 0 after FAIL. 8 MEDIUM render-layouts.mjs:75 stale PNGs kept and counted. OPEN.
## designer (opus, fresh, new zip): counts match (283 rows, 34 questions, 2144 strings, 731 shots)
1 HIGH :161 vs :83 question 158 contradicts «remove 158» -> FIXED: question removed, 34 -> 33 both pairs.
4 MEDIUM report.html not in zip -> FIXED: «the report page linked from screen 54».
OPEN MEDIUM: 2 (1000 vs 834 edges), 3 (jargon «the node», «neighbro brand», «talk spec»), 5 (12 or 13), 6 (asks with no screen list :92,:96,:119,:129), 7 (blanket questions 128-145, 160-254).
LOW: 8 (section 1 end), 9 (INDEX names RU brief), 10 (age 13-150).
## line 171 audits (4 rounds of gap-auditor)
FIXED: 038 reuse and «spot» marked as ours; ads-only condition from memory note 17.11 (not verbatim owner).
KEPT: 059/060 facts measured from zip layouts 059/060/038 text this session. Button label «Make an offer» derived from owner «предлагать сделать оффер».
LIMIT: each round finds a smaller wording point; hunt on line 171 stopped here.
## designer r3 findings status after fixes
FIXED: 1 (158), 2 (1000 line), 3 (node/talk spec), 4 (report.html), 5 (12 vs 13; owner word asked), 6 (sheet lists on 101, 153, 171; 109 points to 171).
KEPT as LOW: 7 - lines 235 and 239 already name the items inside each question (away durations, language tile, back on 141, ...; ready per seat, random start, 10 s, rule chips); a per-sheet split needs the owner's product answer, not the designer.
LOW open: 8, 9, 10.
## INDEX RU/EN check (gap-auditor x3)
DONE: same_lines by splitlines; every cited RU line must name the same screen on the EN twin (84/84, mutants red).
LIMIT (known, not fixed): screen >= 10 matches any bare number, so a shifted EN line with the same number for another reason passes; lists match only the first number. Pre-existing regex of index(); hunt stopped.
