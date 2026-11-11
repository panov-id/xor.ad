# Panel 08.11.2026: cabinet 151–159 and the uncommitted tree

Subject: `git diff` plus untracked files on release/1.0.0: 89 hand-written files, 267 generated (`app/src/nd4/raw`, `app/src/nd4/screens`).
Lenses: security (fable), correctness of screens (opus), tooling and docs (opus).

## Findings

| # | Lens | file:line | Level | Status |
|---|---|---|---|---|
| 1 | correctness | app/src/screens/cabinet/Offers.tsx:92-94 | important | defect, fixed: a hidden offer's tile said «expired»; test in cabinet.test.ts seen red, then green |
| 2 | correctness | depth/core/cabinet.ts:39 | minor | defect, open: the status type lacks «hidden» (file outside this step's set) |
| 3 | correctness | Offers.tsx:78-84, Cabinet.tsx:40-55 | minor | open: state set after unmount, no cancel flag |
| 4 | correctness | cab-sent.test.ts:8-17, inbox-list.test.ts:11-22 | minor | open: tests read source strings only |
| 5 | security | Cabinet.tsx:141-145 | minor | note: the sign-in token is in the address bar until POST /adv/session answers |
| 6 | security | scripts/flow/crowd.mjs:63,169,964 | minor | note: stand fallback secrets when env is unset |
| 7 | tooling | crowd.mjs:1052,1108 | minor | note: detail text printed, not compared |

Not found: XSS (no dangerouslySetInnerHTML or javascript: from the generator), open redirect by deep paths, CSRF, privacy of visits and complaints, download file name, SVG to canvas, clipboard; silent regex misses in the generator; width_skip indices; crowd.sh exit codes; RU/EN row counts.

## Coverage

Lens coverage: 26 of 89 hand-written files read by some lens. Not read by any lens: scripts/design/nd4-families/{me,nearby,tables,talks}.py, nd4-map.py, nd4-tokens.py and their tests, crowd-plan.test.mjs, scripts/ontology.py, app/tokens/*.css, .gitignore, docs/MAP_*.md, docs/MAP_CHANGES_*.md, and the non-cabinet screens line by line (Chat, Composer, Feed, me/*, tables/*, talks/*: keys only). Generated files: covered by the generator's miss check and gen-clickable.test.ts, sampled 6 of 267.
