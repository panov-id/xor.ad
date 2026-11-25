# PANEL 2026-11-20 · designer pack [xor.ad#0016] · round 1 · lens «security» (raw)

Reviewer: fable, read-only. Nothing in the repo was edited except this file.
Line numbers: `BRIEF_REWORK_EN.md` as on disk 20.11 at review end (664 lines; the file grew by 8 lines during the
review, so re-grep the quoted words before fixing). RU holds the same items on the same lines (664 lines, same
counts of every reference kind, measured).

## What was run
- Read whole: `issues/0016-designer-zip-pack/pack.py`, `pack.cases.py`, `issues/0014-screen-layouts-in-pack/layouts.py`,
  `shots.py`, `SCREEN_DATA_EN.md`; `BRIEF_REWORK_EN.md` whole except the 283-row number table; RU by grep and counts.
- pack.py run for real on scratchpad copies (`pack/layouts5`, 852 files; `ours-old`, 815 shots): base packs, 1594 files.
- 19 planted samples, each in a temp copy (script `scratchpad/sec-probe.py`): every one was PACKED (table in S2).
- Layout dir grepped: hosts, mails, phones, scripts, comments, internal words, invalid UTF-8.
- Shots: 815 + 875 WebP grepped for EXIF / XMP / ICCP chunks; 2 shots read by eye.

## Not found (checked, clean)
- Keys, tokens, passwords, private keys, `.env` content: none in the 4 documents, none in the 852 layout files.
- Internal hosts, stand URLs, IPs, ports (`panov.id`, relay hosts, localhost, 127.0.0.1): none in documents or layouts.
- Owner's name, mail, phone, home path, session UUIDs: none in documents or layouts. The owner appears only as
  «owner» with dated quotes.
- Layouts: the only URL is the SVG namespace (1698 times); the only mail is the archive's demo `kalinda.cafe@gmail.com`
  (9); no phone numbers; no HTML comments; no invalid UTF-8; 51 files hold an inline `<script>` that is the
  archive's own. `data:` holds only svg and woff.
- Shots: 0 of 815 and 0 of 875 carry EXIF, XMP or ICC chunks (PIL writes none). `me-profile-390` and
  `notice-sent-390` read by eye: demo data only («Alex», «rep-1»).
- Zip itself: entry names are fixed by the allow rules, no user name or path in zip metadata.

## S1. Content that should not leave (documents)

### S1-1 · HIGH · defect · a live privacy hole is named to an outsider
`docs/newdesign4/BRIEF_REWORK_EN.md:138` (RU same line): «keep "players don't see who" (the node still sends names: our
debt)», with the source under it `relay/node/src/routes/tables.ts:225-230`. This tells a reader that the table view
returns watchers' names today while the screen promises the opposite, and names the file. The designer needs only
«the pill shows the count, no names». Remove the bracket and the source line from the packed copy.

### S1-2 · HIGH · defect · moderation internals: what is not checked and what the thresholds are
- `BRIEF_REWORK_EN.md:81`: «nothing checks offers today» (twice), «a refusal counts toward a pause», «the model refuses,
  a counter pauses», «openings are counted, never who». It says venue offers are an unmoderated channel today.
- `BRIEF_REWORK_EN.md:108`: «today the app counts card complaints instead: our debt».
- `issues/0013-screen-data-formats/SCREEN_DATA_EN.md:42` (RU :42): «3 complaints take a notice down» — an exact
  takedown threshold: three accounts remove anyone's lost-pet notice.
- `SCREEN_DATA_EN.md:30`: «complaints (3 means "many")».
- `BRIEF_REWORK_EN.md:271`: «`refusePhrase` remembers the refusal»; `:304`: the report page «promises that a person
  reads every report» against the rule that no person moderates; `:349`: «The internal appeal system of Article 20
  does not exist yet» (a compliance gap quoted from the code).
The sheet edits themselves (reword 38, remove 155/158) are needed by the designer; the reasons in brackets are not.
Keep the instruction, drop the «why» that describes enforcement gaps and thresholds.

### S1-3 · MEDIUM · defect · identity-transfer, PIN and paper-code mechanics
- `BRIEF_REWORK_EN.md:306`: 9-character move code, constant `MOVE_CODE_LENGTH`, file `depth/core/move_flow.ts:16`.
- `BRIEF_REWORK_EN.md:348`: the check is «4 signs of a 32-sign alphabet» (20 bits), `depth/core/transfer.ts checkCharacters`.
- `SCREEN_DATA_EN.md:37-38`: the code lives 120 s, state names, 15 s wait, 5 s repeat.
- `BRIEF_REWORK_EN.md:322`: restore by paper code: «the node has already frozen this device's session», «the new PIN
  seals the vault», «a code of another identity is refused», the tab-closed state.
- `BRIEF_REWORK_EN.md:321`: «the device does not keep when its code was made».
A sound protocol does not depend on these being secret, so not HIGH; but lengths, alphabet size, lifetimes and state
machine are exactly what the task lists as «security design details». The designer needs: «9 cells, letters and
digits», «4 signs, Same / Different». The rest stays home.

### S1-4 · MEDIUM · defect · rate limits, ceilings and attempt counters
- `SCREEN_DATA_EN.md:29`: «A venue code: 12 characters; tries left come with a wrong code» (length plus an attempt oracle).
- `BRIEF_REWORK_EN.md:317`: «after the node's 429 … the hourly cap», and «the crowd never reaches the hourly cap».
- `BRIEF_REWORK_EN.md:319`: e-mail link lives 15 minutes, «a request over a ceiling is refused with its wait», no resend timer.
- `SCREEN_DATA_EN.md:6-8,13,16,20,24,34,43`: page sizes, queue of 200, nudge once a minute, quota, «up to 10 profile
  edits» class of limits. These are what a screen must draw, so most are fair to give; flagged LOW each, the three
  lines above MEDIUM.

### S1-5 · MEDIUM · defect · node API surface and database names
`BRIEF_REWORK_EN.md`: `GET /identities/me` (:309) with what it returns, `POST /tables` with its body fields and
`open_for` values (:314), `GET /tables` `mine` / `open_until` (:315, :357), `GET /tables/:id` `seat_count` (:344),
`/adv/sent` (:319), `/write/lost` (:208), `/o/…` «no PIN and no anonymous report» (:305), `report.html` (:303-304);
migrations `db/095_seat_away.sql` `away_m`, `db/096_feed_stray.sql`, `db/097` (:119, :141, :209, :314, :351); state
fields `state.gone`, `state.passes`, `grid.must`, `board.winners`, `kind: "pause"`; storage key `place.recent.v1`
(:219); build flag `VITE_ADS` (:297); «no push sender (no subscription, no keys)» (:350).
Task brief asks for node/relay endpoints not to leave: these do.

### S1-6 · MEDIUM · defect · repo structure in every source line
Measured per language file: 59 `↳` source lines; 40 `relay/node/...` references (24 distinct files, with line
numbers), 95 `app/src/...`, 9 `depth/core/...`, 5 `scripts/...`, 6 `issues/...`, 38 memory-note names
(`owner-decisions-<date>.md`, `moderation-model-only.md`). Together they are a map of the node: routes
`adv, away, blocks, dsa, feed, offer_links, profile, report, statements, tables`; libs `moderator, feed_verdict,
feed_limits, feed_geo, tables_*`. Judged harmful as a set (it tells an attacker where moderation, limits and geo
privacy live), harmless one by one. The brief itself says at :80 and in «How to read» that the designer can skip
these lines, so they carry no value for the reader. Also internal process words: «memory … which the brain base
indexes» (:80), «session 6 of the plan» and `docs/GOALS_EN.md §7`, `BACKEND_GAPS` (:326, :366), `crowd.mjs line 333`
(:288), `scripts/design/nd4-compare.py`, `back-walk.mjs` (:368).

### S1-7 · LOW · defect · admissions that weaken a promise
`BRIEF_REWORK_EN.md:273`: «Nobody on sosed sees that you opened it» … «NOT VERIFIED that it holds».
`:337`: «the node checks only the turn and the cell» (stale after 12.11, but reads as «moves are not validated»).
`:84`: age band «±2 years up to 20, so 17 and 19 meet» — a product rule the sheet must state, so it has to go to the
designer in some form; flagged because it is child-safety matching logic and should be worded as the sheet text only.

### S1-8 · LOW · not a defect, noted
Owner's verbatim quotes with dates (about 40) are business decisions, no personal data. `SCREEN_DATA_EN.md:3` names
`inventory-raw.md` and `check-cites.py`, files the pack does not hold: a dangling pointer, not a leak.

## S2. pack.py: LEAK filter and allow rules

### S2-1 · HIGH · defect · the filter fails open on any undecodable byte
`issues/0016-designer-zip-pack/pack.py:39-40`: `except UnicodeDecodeError: return`. One invalid byte anywhere in an
HTML, CSS or Markdown file switches the whole check off for that file. Run: a layout with `\xff /home/eugene-panov/x
GITHUB_TOKEN=abc` appended → PACKED. Fix direction: decide by name, not by decode: text names (`.md`, `.html`,
`.css`) must decode or the pack is refused; for other names scan the raw bytes with a bytes pattern.

### S2-2 · HIGH · defect · `.webp` is trusted by name only
`pack.py:21, 76-84`: any bytes under a name `<id>-<width>.webp` go in unchecked. Run: a «shot» holding
`RIFF....WEBP /home/eugene-panov GITHUB_TOKEN \xff` → PACKED; a plain HTML text named `.webp` → PACKED. Fix
direction: check the RIFF/WEBP magic, refuse `EXIF` / `XMP ` chunks, and byte-scan with LEAK. (Today's real shots are
clean: 0 of 1690 with metadata.)

### S2-3 · HIGH · defect · LEAK does not know the things the task says must not leave
`pack.py:24-25`. Each sample below was appended to a layout and PACKED (rc 0):

| planted | result |
|---|---|
| `https://report.relay.panov.id/x wss://n1.relay.panov.id` (our hosts) | packed |
| `http://localhost:5173/ http://127.0.0.1:8787 10.0.0.5` (stand URLs, private IP) | packed |
| `Evgenii Panov, Евгений Панов, PSYTICAN` (owner) | packed |
| `relay/node/src/routes/tables.ts:133 memory: owner-decisions-2026-11-17.md` | packed |
| `sk-ant-api03-…`, `sk-proj-…` (the `sk-` pattern wants 20 alphanumerics right after `sk-`) | packed |
| `ghp_…` GitHub token, `AKIA…` AWS key id, `re_…` Resend key, a JWT `eyJ…` | packed |
| `postgres://relay:pw@db:5432/relay`, `RESEND_API_KEY=abc SMTP_PASSWORD=hunter2` | packed |
| `session b810f639` (short session id; only full UUIDs are matched) | packed |

Only `GITHUB_TOKEN` as a literal word, `eugene`, `ev.panov`, `/home/`, `/tmp/claude`, PEM headers, two env file
names and UUIDs are caught. The filter guards the build machine's traces, not the product's secrets.
Fix direction: add `panov`, `relay\.`, `localhost`, IPv4, `wss?://`, any `https?://` host outside an allow list,
`[A-Z_]*(KEY|TOKEN|SECRET|PASSWORD)\s*[=:]`, `ghp_|github_pat_|AKIA|re_[A-Za-z0-9_]{20,}|eyJ[A-Za-z0-9_-]{10,}\.`,
`sk-[A-Za-z0-9_-]{20,}`, `://[^/\s]*:[^@\s]*@`, and for documents `relay/node/|depth/core/|app/src/|memory:`.

### S2-4 · HIGH · defect · the documents go in whole; nothing strips the internal lines
`pack.py:12-17, 66-67`: the four documents are read as bytes and packed as they are. All of S1 leaves through
this. The brief already marks its internal lines (`↳`) and its internal sections («Found along the way» is «our work
history», «Reconciliation» is «reference numbers»), so a packed copy can be made by rule: drop `↳` lines, drop or
rewrite «Found along the way», then run a stricter document LEAK (S2-3 last group) that refuses on any path left.
A positive control is needed in `pack.cases.py`: the real brief with a `relay/node/` line must be refused.

### S2-5 · MEDIUM · defect · the cases prove less than they say
`pack.cases.py:59-64`: every sample is appended to one HTML layout. No case plants in a document, a style, a shot or
`INDEX.md`; no case plants an undecodable byte. So S2-1, S2-2 and S2-4 stay green. The pattern/sample set check
(:56-57) is good and should stay.

### S2-6 · LOW · defect · name rules let odd names through
`pack.py:19-21` use `$`, which also matches before a trailing newline. Run: a file `styles-390.css\n` → PACKED, zip
entry `sosed-designer-pack/layouts/styles-390.css\n`. Use `re.fullmatch` or `\Z`.

### S2-7 · LOW · defect · links are followed
`pack.py:73, 84`: `read_bytes()` follows a symbolic link. Run: `styles-820.css -> /etc/hostname` → PACKED (the host
name of the build machine went into the zip; LEAK did not know it). Refuse `is_symlink()` and non-regular files.

### S2-8 · LOW · not a defect, noted
`INDEX.md` is built from names and brief line numbers only. If the brief is stripped for the pack (S2-4), the index
must count lines of the packed copy, not of the repo file. 51 layouts keep the archive's inline `<script>`: the
designer's own code, going back to its author.

## Not exercised
- No fresh shoot exists yet (`ours-old` is the old set: 737 of 849 shots map to archive ids, no `cab-*` shots). The
  cabinet, statements and e-mail screens of the fresh shoot were not seen; a shot can show stand data (an e-mail, a
  reference number, a place) that no text filter can read. Two shots read by eye out of 815.
- The 283-row number table of the brief was not read row by row (ids and numbers only, by pattern).
- RU brief read by grep and reference counts, not line by line.
- No final ZIP exists in the repo or scratchpad besides probes; the verdict is on the inputs and on pack.py's behaviour.

## Counts
CRITICAL 0 · HIGH 6 (S1-1, S1-2, S2-1, S2-2, S2-3, S2-4) · MEDIUM 5 (S1-3, S1-4, S1-5, S1-6, S2-5) ·
LOW 3 defects (S1-7, S2-6, S2-7) + 2 notes, not defects (S1-8, S2-8). 14 defects in all.
Verdict of the lens: the pack must not go out as built. No secret or host leaks today; what leaks is the security
and moderation design, and the filter would not stop a real secret if one appeared.
