# xor.ad cleanup — list for approval (14.11.2026)

Inventory: `scripts/cleanup-inventory.py`, 4663 rows (4596 tracked, 2 untracked, 65 ignored).
Two lens waves, coverage 4663 of 4663 (`merge.py` summary). Removal: wave 3, below.
Removing tracked files is reversible through history; removing ignored files and worktrees is not.

**Wave 3, 14.11 (owner: «да удаляй все старое нафиг»): done §2, §3, §4, §5 (except 7 files code names), §6 in part, §8 (`testing/redesign` without the brief, `output`), three Hetzner papers.**
Kept: `web/src/brands/*/scenes/port.svg` (imported by `web/src`), `app/src/screens/pin-door.tsx` (unwired, but `pin-flow.test.ts` reads it: to sort out),
`deploy/build-panel.sh`, `deploy/bunny-*` (3), `scripts/add-signed-operation-refs.py`, `scripts/fix-openapi-flow-descriptions.py` and its test, `docs/reviews/crypto-attack-2026-11-02_EN.md`.
`social/` in sosed.place removed by the owner's command (`!`); its `.gitignore` still has a `social/` line, and 6 unrelated uncommitted changes sit there.
Not done: font duplicates (§5); worktrees (§8).

## §1 Never delete
- `docs/dpa-2026-09-21.pdf` (Hetzner contract with the owner's address, off git; the file holds no signature). The other three Hetzner PDFs were removed 14.11.
- Secrets and state: `deploy/.env.deploy`, `relay/wizard/secrets.env`, `relay/wizard/inventory.toml`, `deploy/.sosed-resend-domain.json`.
- `docs/legal-archive`, `relay/node/legal`, `relay/node/db`, `docs/newdesign4` (with `kit`, 252 MB).
- `app/src/nd4/raw` (849 files): unwired archive screens, the work queue (`scripts/design/nd4-map.py:62`).

## §2 Old design dirs (owner decided 14.11)
`docs/newdesign` (152), `docs/newdesign3` (4, 91 MB), `docs/newsdesign` (33, 31 MB), `docs/newdesing2` (ignored, on disk).
Remove the dependencies first, or tests fail:
- `scripts/run-app-unit-tests.sh:12` mounts `docs/newdesign/proto`;
- `scripts/design/frontend-tokens.py:13`, `proto-extract*.py`, `proto-pairs*`, `crowd.mjs`, `nd4-inventory.py:19`, `newdesign-inventory.py:142`;
- `docs/GOALS_RU.md:16` points to the prototype (goal 26.10 block).

## §3 Old panel/design sheets (358 files, 6 MB)
`adaptive-*`, `screen-*`, `sheets*`, `*-mockup.svg`, `web/design/comic` and their checks: `build-design-sheets.py`,
`check-design-sheets.sh`, `check-design-text.sh`, `design-kit-share.py`, `adaptive-sheets.py`, `brand-sheets.sh`,
`check-adaptive.*`, `check-screens-drawn.sh`, `check-strict.py`, `compare-web.mjs`, `shoot-web.sh`, `sosed-sheets.py`,
`neighbro-sheets.py`, `web-design-map.tsv` and their tests. Before removal take them out of `check-all.sh` and run it.

## §4 History documents (about 280 files, 122 MB)
Dated `docs/reviews`, `reports`, `measurements`, PDF reports `docs/report-2026-*.pdf`,
`APP_MAP`, `APP_FIX_PLAN`, `PLAN_SOSED_PROTO`, `NEWDESIGN_PLAN`, `marketing-plan`, the «Infrastructure» PDF (22.07).

## §5 One-off scripts (40) and duplicates
- Already run: `deploy/golive-*`, `bunny-api-cutover`, `bunny-seo-index-redirect`, `setup-*-email.sh` with `*-records.json`,
  `fix-improvmx-mxpref`, `migrate-tenants-*`, `backfill-pageviews-remote`, `fix-rules-quota-claim*`,
  `fix-openapi-flow-descriptions` with its test, `relay/moderation-bench/check_*.py`. Check each against the live env before removal.
- `check-pg-resilience.sh` and `break-*.sh` stay if they are rerun.
- Duplicates: `deploy/build-panel.sh` (= `scripts/build-panel.sh`), `relay/wizard/set_relay_secret.py`, 8 fonts = `fonts/comic-*.ttf`
  (repoint references first), `docs/newsdesign/neighbro-5-static-tablet-desktop.zip` (sha256 matches).

## §6 Dead code (checked by search)
`app/src/screens/tables/icons.ts`, `app/src/screens/me/EditAge.tsx`, `app/src/screens/pin-door.tsx` (with part of `pin-flow.test.ts`).
`app/src/brands/sosed/index.ts` is live: alias `@brand`, `app/tsconfig.json:22`.

## §7 Old web client web/src (172 files) — retire as a separate task
`docker-compose.web.yml` still serves it and both brands' e2e run against it. Order: move e2e to `app/`,
then remove `web/src`, `web/Dockerfile` and the service. What else imports `web/src` is NOT VERIFIED; search before planning.

## §8 Disk outside git (irreversible)
The second reading took these off removal (only copies, not rebuilt):
- `testing/redesign/2026-10-15/brief`: brief, concept, fonts (651 files, 96 MB). The other 707 MB of `testing/redesign`
  (debug shots, runs `app-2026-10-16/17`) are regenerable;
- `output`: A3 posters, no generator;
- `relay/moderation-bench/evaluation.json` (read by `summarize.py:52`, `check_truncation.py:14`);
- `docs/reviews/CROWD_INTERACTION_PLAN_RU.md` (read by `scripts/flow/crowd-plan.test.mjs:39`);
- `docs/newdesing2` holds `sosed-limassol-A3-*.pdf` (87 MB, only copy): removed per the 14.11 decision, the A3 PDFs to confirm.
Regenerable: `testing/screenshots` 0.4 GB, `testing/walk-svg` 0.3 GB, `panel/node_modules` 0.3 GB, `relay/local/data`, `docs/map.sqlite`.
Worktrees: 19 with no loss — remove; 25 with work missing from release and 7 partial —
one by one (NOT VERIFIED: estimate of a lens that model safeguards stopped).
4 orphans without git (`par-W3`, `par-W3b`, `wd5-before`, `wd5-before.log`) — owner's decision.

## §9 Project memory
58 notes to history (`handoffs-archive.md`), 4 fix links, delete `probes-2026-09-25`; 64 graph defects (`scripts/ontology.py --check`).

## §10 Security
`relay/wizard/Dockerfile:10` `COPY . .` with no `.dockerignore`; `.gitignore` lacks dumps, logs, HAR; check `deploy/.env.deploy.example:61`.
