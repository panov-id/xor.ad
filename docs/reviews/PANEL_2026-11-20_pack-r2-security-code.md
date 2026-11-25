# PANEL 2026-11-20 · designer pack [xor.ad#0016] · round 2 · lenses «security» (fable) and «code» (sonnet), raw
## security (zip itself not read: hook refused ~/xor-pack; pack.py run in memory on repo sources)
1. MEDIUM: BRIEF designer copy lines 82-183: `↳` source lines leave (16 memory note names, 22 backend paths, ~90 app/src paths). LEAK/DOC_LEAK miss them.
2. MEDIUM fail-open: pack.py:28,48-52 EXT_REF passes inline <script>, on*=, form action, object data, second srcset, leading-space src, single-quoted refresh, CSS image-set, data:text/html. 12 probes passed.
3. MEDIUM fail-open: pack.py:42-45,54 webp: EXIF/XMP/ICCP chunks not refused; UTF-16 text and bytes after RIFF pass.
4. LOW: LEAK misses Cyrillic owner name, bare surname, ~/.claude, /Users/, other mails, 8-hex session ids, private/public IPs, github_pat_, glpat-, re_, password:, "token":, entity-encoded paths.
5. LOW (owner): STRINGS.md carries all dictionaries incl. cabinet, complaint, moderation wording.
Not found: home paths, mail, URLs, IPs, keys, UUIDs in BRIEF/SCREEN_DATA/STRINGS in memory.
## code
1. MEDIUM: pack.py:139 STRINGS rows from sorted(ru) drop EN-only keys (app.stepaway.neighbours.one/.other). FIXED 20.11: union of keys; cases +1 (71/71); mutant set(ru) -> 69/71, restored.
2. LOW: cases:83-84 expected set uses same regex as pack. 3. LOW: NO_EN case vacuous today (0 rows). 4. LOW: pack.py:96 bare-number brief-line hits for screens >=10. 5. LOW: EXT_REF accepts styles-390.css in an 820 layout; srcset first candidate only.
Not found: merge order matches i18n-core.ts:92-95; plural rule matches makeSayCount; designer_copy cut correct.
