# Panel 18.11.2026 · commit 21fdbda7 (moderation 17.11, cleanup)

Lenses: security (fable), correctness (opus). Subject: relay/node/src, tools, tests,
scripts/run-relay-database-tests.sh, relay/wizard, docs touched by the cleanup.

| # | Lens | Where | Level | Status |
|---|---|---|---|---|
| 1 | correctness | relay/node/test/offer_refusals.test.ts:21 | medium | fixed: import line no longer counted; red on a broken lost.ts |
| 2 | correctness | scripts/run-relay-database-tests.sh:65 | low | fixed: waits for the stand-in model |
| 3 | correctness | scripts/run-relay-database-tests.sh:120 | low | fixed: jsonb check joins the red list |
| 4 | security | relay/wizard/wizard.py:170 | important | fixed: MODERATOR_URL from environments.toml moderator_url; test red without it |
| 5 | security | relay/node/Dockerfile:18 | minor | fixed: relay/node/.dockerignore drops tools/test_* |
| 6 | security | docs/api/openapi.yaml:2004 | minor | fixed: no model, nothing publishes |
| 7 | security | relay/node/src/routes/profile.ts:156 | important | open: 20 -> 21 -> 30 in three edits; needs a time gate (owner) |
| 8 | security | relay/node/src/chat/relay.ts:510 | minor | open: upgrade limit per address hits shared Wi-Fi |
| 9 | security | relay/node/src/routes/admin.ts:753 | minor | open: panel user create not atomic |
| 10 | security | routes/tables.ts:459, chat_games.ts:151 | minor | open: database failure answers 404 |
