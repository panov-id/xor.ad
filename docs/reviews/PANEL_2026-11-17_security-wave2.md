# Panel 17.11.2026 · security wave 2 (raw material)

Subject: the diff of rows 3, 8, 9, 10, 11, 12, 14 (16 reverted) — 12 code files, 5 test files.
Plan: docs/SECURITY_PLAN_RU.md / docs/SECURITY_PLAN_EN.md, section "Closed 17.11".

## Lenses (all read-only, nothing run by them)

| Lens | Model | Scope |
|---|---|---|
| Security | fable | the whole diff |
| Consumer | sonnet | client side: depth/core, depth/web-platform, app/src, web/src, panel |
| Correctness and tests | sonnet | the whole diff and the tests |

## Findings and what happened to them

| # | Lens | Where | Level | Finding | Status |
|---|---|---|---|---|---|
| 1 | security, correctness | chat/relay.ts admitSocket | medium | slot taken before `await listenForRooms()`, leaks on a throw | fixed: admitted after the await; chat_hardening 5 of 5 |
| 2 | correctness | test/chat_hardening.test.ts | medium | synthetic Request may throw on upgrade | refuted by run: green, and red when the limit is removed |
| 3 | security | routes/profile.ts:156 | high | age 13 → 20 → 21 in two edits | open, owner's product fork (already named 17.11) |
| 4 | security | routes/admin.ts:753, lib/storage.ts:37 | medium | `exists` is `res.ok`: a Bunny error reads as "absent", the admin is overwritten | open: storage.ts outside the contract, waits for the owner |
| 5 | security | lib/rate_limit.ts checkCaller | medium | the shared `<ip>\|keys` ceiling lets 4 made-up keys 429 real tenants on one NAT address | open, owner's fork: ceiling vs per-key isolation |
| 6 | consumer | depth/core/reconnect.ts:18-26, depth/web-platform/chat/room.ts:80 | defect | close 4008 is "stay": a silent dead chat room | open: client files outside the contract |
| 7 | consumer | depth/web-platform/table_room.ts:30 | defect | attempt reset on open: 4008 reconnect storm, a ticket each pass | open: client files outside the contract |
| 8 | consumer | app/src/screens/me/EditName.tsx:23, web/src/api/me.ts:25 | minor | `age_step_up` has no wording | open: client files |
| 9 | correctness | routes/tables.ts, routes/chat_games.ts | low | word limit charged before seq/turn checks | open, low |
| 10 | correctness | test/tables.test.ts | medium | tables 429 path not tested | open |
| 11 | correctness | config.ts assertConfig | low | only the pure function is tested | open, low |
| 12 | security | chat/relay.ts | low | 60 upgrades/min per address counts honest NAT neighbours; no socket timeout | open, low |
| 13 | security | deploy/bunny-api-cutover.sh | low | ssh_host not checked to be IPv4 | open, low |
| 14 | security | client_ip.ts | low | keyless and malformed sit outside the ceiling: 6 × not 4 × | open, low |

Row 16 (hard flags over the model) was coded, then reverted: tests WP-4 (moderator.test.ts) and the unit
model test hold the 09.10 decision that flags are the model's context and the model decides.
