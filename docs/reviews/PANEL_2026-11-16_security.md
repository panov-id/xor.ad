# Panel 16.11.2026 · security (raw material)

Plan built from it: docs/SECURITY_PLAN_RU.md / docs/SECURITY_PLAN_EN.md.

## Lenses (all read-only)

| Lens | Model | Scope | Read |
|---|---|---|---|
| Network / DDoS | sonnet | live: 24 names dig, 2 hosts x 10 ports | — |
| Ops / supply chain (2 passes) | sonnet | deploy, relay/wizard, .github | 41 of 68 |
| Node A | sonnet | relay/node/src core (admin, adv, identity, lost, report, waitlist, health, v1, lib core) | 31 |
| Node B routes | sonnet | routes/* rest | 26 of 26 |
| Node C lib | sonnet | lib/* rest | 55 of 81 |
| Deploy rest | sonnet | tests, examples, waf_*, headers | 20 of 31 |
| Security, game libs | fable | lib/tables_*, sweepers, chat_games, inbox_events, ... | pending |

## Refuters

- Network/ops refuter: confirmed 8, refuted 1 (#4 Shield log-only: commit 206b4fc3 switched to block), partly 4 of 13.
  Its claim "relay/wizard/secrets.env is git-tracked" refuted by the lead: relay/.gitignore:3, not in git ls-files or history.
- App refuter: confirmed 6, partly 1 (#13 two separate brakes, deliberate) of 7; W4a, W4c confirmed; W4b not reachable from callers read.

## Lead rechecks (live / file:line)

- curl https://p1-prod.relay.panov.id/health -> 200 (origin answers past Bunny).
- relay/wizard/wizard.py:388 ports 443:443, no DOCKER-USER.
- routes/admin.ts:703-754 POST panel-users writes without an exists check.
- routes/profile.ts:150-152 only refuses age stepping down across 21.
- config.ts:93 ORIGIN_TOKEN read from env.
