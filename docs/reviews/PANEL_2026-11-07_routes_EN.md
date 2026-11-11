# Panel 2026-11-07: addresses of screens in depth

Subject: router.ts, shell/deep-path.ts, shell/deep.ts, shell/App.tsx, me/Me.tsx, tables/Tables.tsx, tables/NewTable.tsx, cabinet/Cabinet.tsx, Feed.tsx, router.test.ts, deep.test.ts, scripts/flow/crowd.mjs.
Lenses: security (fable), correctness (opus). Lens coverage: 12 of 12 files (correctness did not read Feed.tsx and the tests; security did).

| # | Lens | Where | Level | Outcome |
|---|---|---|---|---|
| 1 | security | router.ts seatScreen `/table/%zz` | important | defect; fixed (decoded), test red→green |
| 2 | security | deep-path.ts tailOf `/me/%` | important | defect; fixed, test red→green |
| 3 | security | Me.tsx `/me/reset` after a reload | minor | not a defect: the PIN comes first |
| 4–9 | security | cabinet token, foreign table, open redirect, /feed/<id>, XSS, secrets in the address | — | not found |
| 10 | correctness | deep-path.ts goDeep after a reload: a Back loop | medium | defect; fixed (up replaces the entry), test red→green |
| 11 | correctness | deep.ts `open` with no from | medium | same defect, same fix |
| 12 | correctness | App.tsx Telegram Back in subs | medium | fixed (deep event + popstate); NOT VERIFIED by a test |
| 13 | correctness | NewTable.tsx Forward past the step | low | fixed; NOT VERIFIED by a test |
| 14 | correctness | Cabinet.tsx: session lapses after the first check | low | not changed: the call shows its error on screen, as before |
