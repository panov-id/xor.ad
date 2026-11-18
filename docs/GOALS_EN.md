# Goals — one summary

13.10.2026 · branch day59 · Russian pair — `GOALS_RU.md`.
Memory: `~/.claude/projects/-home-eugene-panov-Projects-panov-id-xor-ad/memory/` (below `mem/`).
Checked against the tree on 13.10 with grep/git/ls. Anything not run is marked NOT VERIFIED.

## 0. THE GOAL — single (owner's word, 12.10 evening)

**30.10.2026, goal «sosed = newdesign4» (owner's word: «make it like there 100%… the layout is already there… MAIN THING don't lose the goal!»). Replaces the goal «sosed = prototype» below.**
1. Source: `docs/newdesign4/sosed-design-2026-10-29.zip` — 283 screens (`screens.csv` and 15 lost-*/spot-* of archive _2), layout `screens/*.html`, texts `SCREENS_spec.md`.
2. Widths 390 / 820 / 1440; 4 themes × day/night: Limestone, Amber, Marble, Chalk (`limestone`, `amber`, `marble`, `chalk`); 8 gem accents: Carnelian (default), Coral, Citrine, Peridot, Turquoise, Lapis, Amethyst, Tourmaline; «When»: by sun / day / night.
3. Node and database change where a screen needs data.
4. Done by machine: inventory 283 of 283; "ready used N of 283" (markup, CSS and scripts of `screens/*.html` taken by a script, files headed generated from) (`scripts/nd4-inventory.py`), shots next to the archive PNG at three widths, unit, `check-app`, e2e, crowd green, review-panel 0 critical and important.

**26.10.2026, goal «sosed = prototype» (owner's word: «form the goal… in the new session loop until you reach it»).** Replaced by the 30.10 goal (`newdesign4`); the prototype and the archives `docs/newdesign*`, `docs/newdesing2` were removed in the 14.11.2026 cleanup, they are in git history.
1. Phone: 148 screens built on the prototype's markup (`docs/newdesign/proto/`) from the pieces of `app/tokens/kit.css`.
2. Desktop 1440 and 1920: from the SVG sheets of the `docs/newdesing2` archives; tablet 834: the phone layout with the rail.
3. New Me pages (profile, visibility, security, restriction banner): first discuss with the owner what they do.
4. Nothing old: `main.tsx` imports only fonts, `themes.css`, `kit.css`, motion.
5. Scripts `css-drop-class.py`, `css-unused.py`, `class-rename.py` stay, each with a test red under a break.
6. Done by machine only: crowd all steps ok, unit all, `check-app` green, `proto-extract.test.py` 8 of 8, shots beside the prototype 148 of 148, wide beside the SVG, review-panel 0 critical and important.
7. Not in it: neighbro, push, deploy. The node only as far as the Me pages need; commits local per milestone (owner 26.10, questionnaire). Item 3 closed by the answer «как в прототипе + код узла + карта проекта + ну как обычно»; plan `docs/PLAN_SOSED_PROTO_EN.md`.

**16.10.2026, the main goal (owner's word): «the main goal is a working app in the new design».**
The web face of both brands works on the stand in the new design: the 15.10 decisions, the concept
`testing/redesign/2026-10-15/brief/concept/`, own fonts if the owner accepts them. The goal below
("every flow liked") is what "working" means. The work is split between two sessions: code (`web/`,
`relay/`, `depth/`, e2e) and the design source (`testing/redesign/`: brief, concept, fonts). Criteria —
`mem/goal-app-in-new-design.md`.


**We need a product.** Every flow works on the local stand, and everyone who goes through it
likes it. **Done = 100% of flows: walked, verified, liked.** Not "tests green", not "sheet
drawn" — a person went through and is pleased.

How I go:
1. Local stand for both brands, e2e, gates — all green after every change.
2. I walk every flow myself (textwalk + SVG walk at 6 widths) and write the experience as text.
3. Lens review (`review-panel`, security mandatory) on large pieces.
4. Unclear things are not asked at once: they pile up in §6; the owner gets the list when they ask.

Goals G2–G7 below are parts of this one; G7 (`docs/goal-web-whole_EN.md`) is its work plan, accepted.

**Owner's word of 13.10.2026 (wins over every document):**
- EVERYTHING is in alpha. "Outside alpha", "after the chat", "later" are lifted for everything below.
- Everything except complaints is decided by the model: pre-publication check, refusal, hiding, flags.
  No human queue and no "hide now" button for that. COMPLAINTS (about a phrase, an offer, a table,
  DSA Art. 16 notices, appeals) are handled by a HUMAN.
- Stickers stay, in alpha: a small fixed set of standard stickers to express a reaction, tappable
  (in chat and at a table). No catalog admin, payments or uploads.
- One device. Identity can be MOVED to another device; the moment it moves, the old one stops working.
  Two devices never work at the same time. No device list, no "connect a second device".
- Offers from a private person and from a business are in alpha; a business offer carries a promo code
  (copy button), a private offer is a phrase with a discount (no link, no code).
- Games in alpha are more varied; creating a table must be beautiful.
- Polish goes to zero too: not only critical and defect.

**Accepted earlier:**
- widths — the 6 from G6 (12.10, the latest decision);
- place on first entry — a wizard step before the feed, not silent Rome.

## 1. All goals

| # | Date | Source | Goal in one sentence | Status | Evidence |
|---|---|---|---|---|---|
| G1 | 26.09 | mem/no-deploy-of-unready-product.md:12 | Do not offer a rollout until the owner calls the product ready. | active (a rule, not a goal) | — |
| G2 | 10.10 | mem/goal-self-walkthrough-first.md:11 | I walk the product locally myself and write a report; then the owner tests. | absorbed by G4 (final step) | mem/goal-local-100-adaptive.md:25 "Includes" |
| G3 | 10.10 | mem/goal-new-design-everywhere.md:11 | Everything on the 02.10 design: kit rev. 4 from the sheets, then code. | absorbed by G4 | VERIFIED: kit §9 "revision 4" exists, `docs/design/kit_RU.md:260`; mem/goal-local-100-adaptive.md:25 |
| G4 | 11.10 | mem/goal-local-100-adaptive.md:11 | Product 100% on the local stand and adaptive; every adaptive-* sheet works on the stand; the person's path runs without failures. | active, main | — |
| G4.C1–C11 | 11.10 | mem/goal-local-100-adaptive.md:53-60 | Sub-goals: place, new design, less text, wizard, filters, fade, report, theme, chat cleanup, tables, route gate. | partial | C1 place: VERIFIED `web/src/geo/place.ts` (search, coordinates, here()). C4 wizard: VERIFIED `web/src/screens/Wizard.tsx`, commit 52d578ff. C7 phrase report: VERIFIED absent (only offers' `/o/.../report` in `web/src`, `useCard.ts:45`). Others — NOT VERIFIED |
| G5 | 11.10 | mem/goal-local-100-adaptive.md:67 | "Draw all screens 100%": every screen and state has a sheet. | done per commit | VERIFIED: commit ec918f83 "77 of 77"; 182 `panel/design/adaptive-*.svg` (91 per brand). Whether the coverage gate is green now — NOT VERIFIED |
| G6 | 12.10 | mem/goal-beautiful-every-width.md:11 | Every screen beautiful at 6 widths × 2 brands; perfectionist rounds to 0 critical/defect. | active; part of G7 (condition 4) | round 1: VERIFIED 12 files `testing/walk-svg/round1/*.notes.md`; round 2 stopped (mem/session-handoff.md:21) |
| G7 | 12.10 | docs/goal-web-whole_EN.md:15 | Every promised flow is on screen, walked by a newcomer, beautiful at 6 widths in both brands. | accepted by the owner 12.10; work plan of §0 goal | §0 of this document |
| G8 | 10.10 | mem/owner-decisions-2026-10-10b.md:12 | P18: real GET /tables, model proofreads translations, delete only merged worktrees. | P18 done; rest NOT VERIFIED | VERIFIED: `relay/node/src/routes/tables.ts:608` |
| G9 | 30.10 | owner's word 30.10 ("no point checking before") | At rollout: a daily check of the dependencies of xor.ad and the PHP of sunset-residents/services/api (osv-scanner, trivy in Docker, a compose schedule), and updating what it finds. | waits for rollout | — |
| — | 03.10 | docs/roadmap_RU.md:1 | Roadmap "state as of 03.10". | stale as a goal source | date in title |

## 2. Hierarchy

Main — **G4** (100% local, adaptive). Without it there is no readiness for the owner's testing.

- G7 "web whole" — today's working plan of G4. It is G4's task list, not a separate goal.
  - G6 "beautiful at every width" = condition 4 of G7.
  - G3 "new design" = G4's "sheets work on the stand"; closed by kit rev. 4 and the sheets.
  - G5 "all screens drawn" = G4 prerequisite, done.
- G2 "I walk it first" — G4's final step: my walk and report, then the owner.
- G1 — frame for all: rollout is not a goal.

## 3. Mismatches

**M1. Widths.** G4: "393/768/1440/2560/3440" (mem/goal-local-100-adaptive.md:19) and "375 / 768 / 1440 / 2560+" (same file :24). G6 and G7: "375 393 768 1024 1440 2560" (mem/goal-beautiful-every-width.md:14, docs/goal-web-whole_EN.md:16). Conflict: 3440 and 1024 appear in one list only. The 6 widths of G6 are accepted (§0): 375, 393, 768, 1024, 1440, 2560; G4's 3440 drops; the question is open (§6, question 2).

**M2. What "done" means.** G4: sheets on the stand + widths.sh + e2e (mem/goal-local-100-adaptive.md:16-19). G7: five conditions incl. "newcomer, 0 stalls" and the perfectionist (docs/goal-web-whole_EN.md:20-30). G2: my walk and report (mem/goal-self-walkthrough-first.md:12). Conflict: three finishes. Proposal: finish = G7's 5 conditions + G4's "sheets on the stand" (check-adaptive on all screens, G7 task 11).

**M3. Geolocation.** Decision 11.10 (C1 result): "(3) geolocation — a 'where am I' button" (mem/goal-local-100-adaptive.md:66). Decision 12.10: "remove the 'where am I' button" (mem/session-handoff.md:16; docs/goal-web-whole_EN.md:38). Code is still old: VERIFIED `web/src/geo/place.ts:108` calls `navigator.geolocation`. Proposal: the later 12.10 decision holds; mark the 11.10 entry as revoked.

**M4. Place QR: fragment or path.** Owner decision 12.10: the QR is bound to coordinates; the device camera opens `https://sosed.place/location#p=<cell>&s=<step>`; code = grid cell + step. Protocol: "the link `<storefront>/location#p=<cell>&s=<step>` is parsed on the device from the fragment, which never reaches the server" (docs/protocol_EN.md §4.2); G7 task 3 says the same (docs/goal-web-whole_EN.md:49). Conflict was: a path carrying the code reaches the CDN and logs, a fragment does not; the protocol deliberately keeps the point off the server. Options were: the code in the path or in a fragment. **Decided by the owner 12.10: `/location#p=<cell>&s=<step>`** — the code is in the fragment and never reaches the server; protocol updated (docs/protocol_EN.md §4.2).
No conflict with geolocation: removing here() does not hurt, the QR itself carries the coordinates.

**M10.** docs/goal-web-whole_EN.md:71 wrongly mixes the offers' in-app scanner refusal with the place QR; the place QR is a plain link opened by the device camera.

**M9. QR and "no id" routes.** Router in xor.ad worktree `agent-ad575525bf51d2d8e` (`web/src/router.ts:1-5`): "URL ... carries no id and nothing of the person". VERIFIED: no `/location` route there (path table `router.ts:60-92`) nor in the main tree (grep `/location` over `web/src` empty). The code is neither an object id nor personal data, but it would have been a path parameter. After the M4 decision there is no path parameter: `/location` is a plain path, the code is in the fragment. Proposal: add `/location` to the table, next to the offer's `/o` (`router.ts:66`), with an exception comment.

**M5. Default place.** G4 C1: "place cannot be set (App.tsx:111 hard-codes Rome)" (mem/goal-local-100-adaptive.md:50). Now Rome is `FALLBACK` in `web/src/geo/place.ts:12` (VERIFIED), place choice exists. G7 task 2 wants to ask the city before the feed (docs/goal-web-whole_EN.md:48). Conflict: C1 counts as done, yet a newcomer silently sees Rome. Proposal: C1 is not closed until G7 task 2 is done.

**M6. Icons vs words.** G4 11.10: "icon buttons ≥80%" (mem/goal-local-100-adaptive.md:56). Perfectionist: icon-only primaries are critical/defect, T4 "product decision" (docs/reviews/WALK_2026-10-12_svg-perfectionist.md:81). Decision 12.10: icons stay, the word goes into a tooltip (mem/owner-decisions-2026-10-12.md:28). Proposal: close T4 by the 12.10 decision; C3 "explanations on tap, not hover" (:56) — check against `web/src/ui/iconTips.ts`, NOT VERIFIED whether tap works.

**M7. Work order.** 10.10b: "red mixed tests, web e2e, T13–T18, P18, translations, final walk" (mem/owner-decisions-2026-10-10b.md:19). G7: "truth, newcomer's main path, missing parts, the rest" (docs/goal-web-whole_EN.md:43). Proposal: 10.10b order is stale (P18 done); G7's order holds.

**M8. Error in the inventory.** GAPS: "768/2560 runs (not evidenced)" (docs/reviews/GAPS_2026-10-12_web-vs-promise.md:57). Handoff: "it has an error — 768/2560 were shot in round 1" (mem/session-handoff.md:32). Proposal: fix the GAPS row.

## 4. Blockers

| Goal | What blocks | Who clears | Next step |
|---|---|---|---|
| games | No break test on `judgeWord`; wizard sheets (poker 2–8) vs node (2–6), durak variants | me | Break test; align sheets with node, default "as in node" (§6) |
| G7 web | Table wizard (3 steps per sheets), stickers at the table and in a conversation — done 13.10, e2e of both brands after them NOT RUN; boards of the new games (reversi, four in a row, battleship, poker, durak) — in progress; no report on a table or a table line in the web (the node takes `table_line`, `relay/node/src/routes/report.ts`). The phrase report exists: `web/src/screens/Card.tsx:140`, e2e `report-phrase.spec.ts` (the earlier "none" was a grep error on `/reports`) | me | Boards, table report, full e2e |
| G4 | Adaptive decisions not in `docs/facts/decisions.tsv` | me | Add from kit §10 (`docs/design/kit_RU.md:311`) |
| all | 503 uncommitted paths in day59 (VERIFIED `git status`); commit only on word | owner | Word to commit after green e2e |

Cleared 13.10 (VERIFIED grep): no `navigator.geolocation` in `web/src`; `/location` route and QR exist (`web/src/screens/PlaceQr.tsx`, `web/src/geo/qr.ts`).

Cleared 13.10 by session 66db4f22: `dsa_snapshot_columns` — a `;` in a DDL comment of `docs/chat_*` broke the parse; node 314/314, database-tests rc=0. The model was called before the signature in `speak`, `move` (tables) and `play` (pair) — signature first now; test `relay/node/test/judge_after_signature.test.ts` 4/4 red on the break, green after. Set words (poker, reversi, four in a row, battleship, 17 word languages) in all 17 locales, check-web-i18n rc=0; e2e `table.spec.ts:106` expects two deck sets. Poker on sheets is 2–6 (question 9 §6, default). Open: in `POST /tables` the model runs before the nonce and the rate limit (`routes/tables.ts:130` vs `:152`).

## 5. Owner decisions (summary)

- 2026-10-13: everything is in alpha; everything except complaints is decided by the model (complaints are handled by a human); stickers stay (a small fixed set, tappable); one device, identity is moved and the old device stops at once; offers from a private person and a business (with a promo code) are in alpha; games more varied, table creation beautiful; polish to zero.
- 2026-10-12: the place QR is bound to coordinates. The person points the device camera; the QR opens `https://sosed.place/location#p=<cell>&s=<step>`; code = grid cell + step, parsed on the device. Needed: a `/location` route and QR generation. In the app — a place-QR screen: show the QR, save as image, share, copy the link. Mock-up exists: `panel/design/screen-26-place-qr.svg` (show, "save as image", "share" via the system menu); no "copy link" button in the mock-up — add it.
- 2026-10-12: remove "where am I"; routes "tabs + nested, no id"; icons with the word in a tooltip; language as a list; "back" inside the Split; from 1024 framed fields.
- 11.10: adaptive widths and columns, brand mark, like = logo outline, place = coordinates + offline city list.
- 26.09: do not offer rollout.

**QR criteria (panel 12.10, `docs/reviews/PANEL_2026-10-12_goals.md`):** malformed `p`/`s` → as if no QR; after parsing `history.replaceState` without `#` (pattern `web/src/adv/Cabinet.tsx:55`), e2e: `page.url()` has no `#`; e2e: no `navigator.geolocation` in `web/src`.

## 6. Open questions for the owner

1. **Which goal is main?** a) G4, G7 its plan (recommended): one goal, nothing lost. b) G7 instead of G4: simpler wording, but "every sheet on the stand" and 3440 are lost. By default: the single goal of §0 (G4, G7 its plan).
2. **Widths.** The 6 widths of G6 are accepted (§0); the question is open. a) 7 widths incl. 3440: +1 frame per screen, a round ~15% dearer. b) 6 widths without 3440: G4's 3440 drops.
3. **Place on first entry** (G7 question 2). a) screen before the feed: newcomer never sees Rome, +1 entry step. b) feed with a banner: faster, but a stranger's feed first. Accepted: a wizard step before the feed (§0).
4. ~~**Polish to zero?**~~ Decided 13.10: to zero, polish included; 1–2 more rounds, 12 agents each.
5. ~~**Out of goal** (G7 question 1): promo codes, stickers, device list.~~ Decided 13.10: nothing is out of the goal, everything is in alpha; promo codes and stickers are in the goal, the device list is replaced by moving the identity to the single device.
6. ~~**QR code in path or fragment?**~~ Decided 12.10: `/location#p=<cell>&s=<step>`.
7. ~~**Step "house" (100 m) in the QR?**~~ Already decided by the owner on 19.09: all five steps, a price line at 100/300 m; a phrase's zone by QR is no narrower than 300 m (sosed.place repo `docs/26-place-qr_RU.md`). New 12.10: "copy link" under the QR (spec 26 said "no link as text" — replaced by the owner's word).
8. **Reload on a nested path** (routes 12.10): the page opens what the path names (an object screen → its tab); 8 old e2e rewritten for it. Alternative — always to the feed.
9. **Poker: 2–8 or 2–6 seats?** Wizard sheets: "poker · chips 2–8" (`panel/design/adaptive-*-new-table-game-*.svg`); node: at most 6 (`relay/node/src/routes/tables.ts:100`). a) 2–6 as in the node: only the sheets change. b) 2–8: the node, seat limits and e2e change. Default: a.

## 7. Plan «Design up to the brief» (owner 11.11: «Давай уже добъём дизайн, чтобы бриф отдать на доделку»)

Goal G10. A plan over several sessions: after a restart take the first session whose status is not «done». Pointer: mem/goal-design-to-brief.md.
Base: docs/newdesign4/MAP_EN.md (commit c9a3376c): 136 of 283 screens have an app file; 46 families, 117 screens have none.

How each screen is made: from the archive markup by the generator (scripts/design/nd4-extract.py, nd4-families/), wired into the app screen, a look test seen red on a break, a back-walk leg, shots at 390/820/1440. The node lacks something: a line in BACKEND_GAPS and go on. A product unclear: into the brief and go on. Commit only on /commit.

| Session | What | Screens | Check | Status |
|---|---|---|---|---|
| 1 | Map and debts | — | the map links the *-full-rules screens (162,170,178,186,194,203,212,228,236,244) to rules.gen.tsx; leg L9s shoots the shake on a wrong PIN; `nd4-map.py --check` clean; L9s 1/1 and red without shake={shake} | done 11.11: map 158 of 283, rules 12 of 12; L9s 1/1, red without shake; not committed |
| 2 | Game shell, ≈29 | game-lost 94–96,99,104–105,172,174,180,182,222,224,265,279–280; help-game 86,89–90,97–98,100,173; game-watch 102,120,181,281; 88; 91; 101 | a look test per family seen red on a break; a walk leg; shots at 3 widths | in progress 11.11: map 167 of 283; tour 86, chips 89, result 94/95/96/99, timer 100, stickers 101, watcher 102; talk 88, own table waiting 172, puzzle 104; 90/91/97/98/120/173/181 and 172 radius in the brief; 279/280 wait for the owner (ads-logic.ts outside the set); walk 94 9/9 (12.11); not committed; 13.11: 91 the magnifier on boards of 64 cells and the sea (double tap or +, map with a frame), 134 «Forgot it?» → paper code → new PIN |
| 3 | Dots and checkers, ≈38 | dots-settings 163,171,179,187,195,204,213,221,229,237,245,255; dots-summary 167,175,183,191,200,209,217,225,233,241,251,260,266; checkers-start 168,176,184,192,201,218,242,252; 164,166,238; 165,239 | the same | in progress 12.11: dots-summary 167 wired (rows rematch / talk / tables, test 3/3, walk leg, shot 390); «N open within 1 km» and the winner in the brief; start 168 and 8 twins on the 160 body (twins read from the archive), 184/252 four seats two by two; wait 164/238 = 172; turn 165/239 the rule of the move (walk legs 165 and 239); seat lines «ready / getting ready» on seatReady (test, red on a break); 166 and 173 wait for the node (brief); walk 94 21/21; next dots-settings 163 (NewTable.tsx outside the set) |
| 4 | Wait and turn of the other games, ≈30 | 188–190; 196,198; 197; 199; 205,207; 206,208; 214,216; 215; 223; 230–232; 240; 246–248,250; 249; 256,258; 257,259 | the same; node gaps into BACKEND_GAPS | in progress 12.11: wait 196/205/214/230/246 = 172 (game-wait, checked by the generator); chapayev 223 the rule of the move; reversi 231 counts my legal moves («4 good moves» at the opening, walk leg, test red on a break); hangman 197 «guess a letter» for the guesser only (moveHint, walk leg, red on a break); dominoes 215 names the bone for either end (walk leg, red on a break; one end and the pile — brief question 215); durak 189 «beat the 9♥ or take» for the defender (walk leg, red on a break); «You won» 198/207/216/232/240/248 wait for the winner (brief); tavli 206 «you rolled 5 · 3», battleship 247 «your shot», poker 257 «call 40 or raise» (moveHint, walk legs, red on a break); poker raise 259 «½ pot · pot · all in» (raisePresets, walk leg, red on a break); hangman 199 «7 letters» as typed (walk leg, red on a break; node narrowed to 4–12, owner 12.11); left: tavli 208 (zoom, brief 90/91), battleship 249/250 (owner's «shuffle» of 27.10 vs the drag, the fleet by a button — brief questions 249/250), 4-seat wait 188/256 (brief); 13.11: 206 backgammon on the node (Portes, tables_portes.ts, 7 rules seen red), the board from the archive; 80 «1 h 40 min left» from open_until |
| 5 | The rest, 10 | 16; 107; 114; 132; 133; 138; 140; 146; 268; 273 (101 and 114 are stickers, we build them: owner's last word 13.10 «Стикеры ОСТАВЛЯЕМ… В альфе»; 101 on the table exists, 114 is the talk's sticker sheet by the archive) | the same | in work: 107 table-solo-guest on the archive card (solo-guest.gen, «Not now · Play», unit red on a break, walk leg t19; the name before «Play» — brief question 107); 138 departure-1 on the archive head and rows (move-head, move-row; replaces the tiles of 28.10 by the archive of 29.10; unit red on a break, walk leg 4); 140 departure-3 on the archive head, sign cells (move-digit) and «Different · Same» (unit red on a break; no walk leg: the stand has no claimed move); 132/133 and 146 — brief questions (no push, no Article 20 appeal on the node) |
| 6 | Hand-over | all 283 | nd4-compare.py over 283 × 3 widths; unit, check-app, e2e of both brands, crowd; review-panel 0 critical/important, «lens coverage N of M»; BRIEF_REWORK «Reconciliation over 283 screens» filled — then the brief goes out | in progress 15.11: shot 242 of 283 × 3 widths (7 ads shot on a VITE_ADS=1 build; 41 not shot: 39 with no app file, 15 of them ads with no slot in the code, and 2 with one — ad-sidebar, nav-phone has no ad, and 45 link-gone, which the app never opens); unit 636/636, check-app GREEN, e2e sosed 152 and neighbro 154 with no failures, crowd talk/move/cabinet rc=0; review-panel 15.11: security 0 critical/important, 3 minor; correctness — 1 refuted by measure, 1 (focus after 66) fixed; lens coverage 6 of 6; 16.11: shot 283 of 283 × 3 widths (41 more built from the archive in 4 batches; walk legs BZ, AD2, HF, FL made strict, BZ 3/3, AD2 18/18, FL/HF/SET pass); unit 668/668, check-app GREEN; review-panel 16.11: 0 critical/important, security 4 minor (2 fixed: sticker sheet only with keys open, settings lookup own keys only); e2e of both brands, crowd and nd4-compare not rerun; not committed; 17.11: compare over 839 of 849 screen×width pairs (10 not drawn by the app at that width by design: ad-panel, empty-panel desktop pane only; ad-sidebar laptop rail only; nearby-scroll/-up phone only), median 9.53 over the 849 pairs (9.55 over all 883 shots), worst help-game 25.8; brief «Reconciliation over 283 screens» rewritten from it, 21 pairs above 15; e2e sosed 152/152, neighbro 154/154; crowd found and fixed: the start screen hid a guest's application and «Ready» did not accept the other's proposal (Table.tsx, tests red on a break); unit 669/669, check-app GREEN; crowd games 4 people: moves taken chess 12/12, dots 12/12, chapayev 12/12, checkers 10/12 (crowd.mjs now tries a man and squares up to two away, jumps first; was 1/9 and 2/12) |
