# Security plan · 16.11.2026

Pair: [SECURITY_PLAN_RU.md](SECURITY_PLAN_RU.md). Source: five read-only lenses and live probes on 16.11.2026.

**Coverage.** Lenses covered 144 of 197 files: `relay/node/src` 103 of 129, `deploy` + `relay/wizard` + `.github` 41 of 68.
Unread: game engines `lib/tables_*.ts`, `lib/*_sweeper.ts`, `chat_games.ts`, `inbox_events.ts`, `offer_match.ts`,
`queue_metrics.ts`, `away_waker.ts`, `moderation_watch.ts`, `access/README.md`; in `deploy/` mostly `test_*`,
`*.example*`, `waf_*.py`, `spa-route-files.py`, `check-shipped-files.py`, `prune-storage-zone.py`.
Live probes: 24 names (dig), 2 servers × 10 ports.

**Marks.** ✔ = rechecked by me on 16.11 (command or file:line). Unmarked = lens word, NOT VERIFIED by a second read.

## Wave 1 — DDoS and Bunny bypass (critical)

| # | Hole | Evidence | Fix | Check |
|---|---|---|---|---|
| 1 | Prod origin open directly: `p1-prod.relay.panov.id` → <p1> serves the API past Bunny and WAF | ✔ `curl https://p1-prod.relay.panov.id/health` → 200 | Hetzner Cloud Firewall: 443 from Bunny ranges only, 22 from owner IP only; Caddy closes the API on the box name | `curl` to p1-prod times out; `api.relay.panov.id/health` 200 |
| 2 | Docker publishes `443:443` past ufw; the n1 allow-list does not hold | ✔ `wizard.py:388`, no DOCKER-USER; network lens: n1:443 open to all | DOCKER-USER rule or cloud firewall (item 1) on every box | external scan: n1:443 closed to a stranger |
| 3 | Prod IP hardcoded in the public repo | `deploy/bunny-api-cutover.sh` `NODE_IP=` | move to `inventory.toml` | `git grep <p1>` empty |
| 4 | Shield WAF on API and panel is log-only | `deploy/shield_state.py` (HELD G12/G13) | read WAF journal, switch to block | `shield_state.py`: block on 4 of 4 zones |
| 5 | `ORIGIN_TOKEN` unset: limits see the Bunny edge address, everyone shares a bucket | `config.ts:93` (✔ variable exists); "empty on all nodes" is the lens word | set the token on nodes and in Bunny | no header → 403; limit trips for one address |
| 6 | SSH open to the world on both servers | network lens: 22 open | item 1 closes it | scan: 22 closed to a stranger |
| 7 | Bare sosed.place / neighbro.place bypass Bunny | dig → 107.150.176.1 (Namecheap) | redirect-only to www, or ALIAS to Bunny | `curl -I http://sosed.place` → 301 to www |

## Wave 2 — application (high)

| # | Hole | Evidence | Fix | Check |
|---|---|---|---|---|
| 8 | A brand admin can overwrite any panel user, incl. the platform admin | ✔ `routes/admin.ts:703-754`, no exists check | 409 if the user exists | test: POST with admin email → 409 |
| 9 | Age can go up: 13 → 30 puts a child among adults | ✔ `routes/profile.ts:150-152`, only stepping down across 21 is refused | age does not cross 18/21 either way | test: 13 → 30 → 409 |
| 10 | Fake keys mint fresh rate buckets | `lib/client_ip.ts:111-122` | limit by IP first, by key after lookup | test: 100 keys from one IP → 429 |
| 11 | WebSocket `/chat`: no limit, no socket cap, no idle timeout | `chat/relay.ts:478-579` | per-IP limit before DB, socket cap | test: N+1 connection refused |
| 12 | Game word calls the model before membership, unlimited, up to 1 MiB | `chat_games.ts:134`, `tables.ts:447` | membership and limit first, length cap | test: foreign table → 403, no model call |
| 13 | 50 wrong codes/hour pause recovery and transfer for everyone for 15 min | `lib/recovery_misses.ts:26-30` | misses per address | test: 50 misses from A do not block B |
| 14 | Empty `ALLOWED_ORIGINS` reflects any Origin in CORS and WS | `lib/cors.ts:6-9` | refuse to start on staging/prod without a list | startup with empty list fails |
| 15 | `REQUIRE_API_KEY` defaults to false | `config.ts`, `lib/tenant.ts` | true on staging/prod | startup shows require=true |
| 16 | The model can publish links/phones against the rules | `lib/moderator.ts` judge() | hard flags AND the model | test: phone + "publish" → hidden |

## Wave 3 — operations (medium)

| # | Hole | Evidence | Fix | Check |
|---|---|---|---|---|
| 17 | GitHub actions not pinned by SHA | `relay.yml`, `_deploy.yml`, `panel.yml` | pin SHAs, Dependabot | grep `uses: .*@v` empty |
| 18 | Dozzle with the docker socket, no login, on dev/staging logs hosts | `wizard.py:379` | auth in front or drop | `curl logs-n1…` → 401 |
| 19 | `:latest` and tag-only images | `wizard.py:344,366,377,379` | pin by digest | grep `:latest` empty |
| 20 | Backup may go out unencrypted; restore never tested | `backup-postgres.sh:113-121` | fail without key; restore script | restore in a container, rows match |
| 21 | Secrets in argv (`curl -H AccessKey`, `PGPASSWORD`) | `backup-postgres.sh:86,137`, `deploy-panel-ci.sh:74` | via stdin | `test_no_secrets_in_argv.py` extended to shell |
| 22 | `deploy` has `NOPASSWD:ALL`; SSH host key not checked | `wizard.py:597`, `:457` | narrow sudo; known_hosts | wizard test |
| 23 | Account-wide Bunny key on the box (DNS-01) | `caddy.env` | DNS-only key | NOT VERIFIED that Bunny offers such keys |
| 24 | `namecheap-dns.py` rewrites records without EmailType, may break mail | lens | pass EmailType | script test |
| 25 | Trivy is report-only | `relay.yml` | fail on CRITICAL | CI red on a test image |

## Wave 4 — small (low)

`"` not escaped in mail (`email_shell.ts:124`), brand name unescaped in mail (`welcome.ts:247`), `..` in storage paths
(`storage.ts:17`), `/s/:code` codes in logs (`dispatch.ts:149`), Resend timeout (`mailer.ts:107`), limits on `inbox`,
`statements`, moves, likes, `away`, byte caps on spot and support lines, repeat complaints send mail
(`offer_complaints.ts:79`), panel JWT 7 days without revocation, login link redeemed by GET, `/health` shows image and
region, envelope codes stored in plaintext.

## Fine (per lenses)

SQL parameterized; no IDOR on chats, tables, spots; body ≤ 1 MiB; PIN 10 attempts with constant-time compare; security
headers on sosed.place and the panel (HSTS, CSP, DENY); database, mail and other ports closed (2 servers × 8 ports);
no secret files in git; SSH key-only, no root, fail2ban.

## Closed 16.11 (wave 1)

| # | How | Checked by |
|---|---|---|
| 1, 2, 6 | Hetzner firewall `relay-p1`, `relay-n1` (`deploy/hetzner-firewall.py`): 443 only from Bunny IPv4 and the owner's three addresses, 22 only from those | check-host.net: p1 and n1, 443 and 22 time out on 3 of 3 nodes; `api.relay.panov.id/health` 200 via Bunny |
| 4 | blocking since 03.09; `HELD` emptied, `docs/deployment_*.md` fixed | live `shield_state.py`: 4 of 4 blocking; test red on a copy with the old HELD |
| 5 | token set on p1: API name without `X-Origin-Token` → 403 | `curl --resolve api.relay.panov.id:443:<p1>` → 403. Node: `ORIGIN_TOKEN` set in `prod.env` (owner checked over SSH, yes); Bunny zone rules send `X-Origin-Token` and `X-Client-IP`, which `client_ip.ts:35-40` takes as the client address |

## Closed 17.11 (wave 1 from outside, row 3, wave 2)

| # | How closed | Checked by |
|---|---|---|
| 1, 2, 6 | Hetzner firewall `relay-p1` and `relay-n1` is live: 22 from 3 addresses, 443 from Bunny addresses, no world | Hetzner API: rules and attachment to both servers; from 6 foreign check-host.net nodes 22 and 443 on p1 and n1 time out in 11 of 12 (1 no answer), control 1.1.1.1:443 open 3 of 3 |
| 3 | the prod address comes from `relay/wizard/inventory.toml` (outside git) | `git grep <p1>` over tracked files is empty; the address stays in git history |
| 10 | an address has one ceiling over all its key buckets: 4 × one key's limit (`checkCaller`, `rate_limit.ts`; `pageview.ts`, `client_error.ts`, `v1.ts`) | `rate_limit.test.ts`: the fifth made-up key from one address is refused; red without the ceiling |
| 11 | `/chat`: a limit by address before the database query (60 a minute, 600 an hour), a ceiling of 32 sockets per person, 4008 above it | `chat_hardening.test.ts`: the 61st upgrade is 429, the 33rd socket is refused; each guard broken alone goes red |
| 12 | a game word: length ≤ 64, members only, 30 an hour, before the model | `tables.test.ts` and `chat_games.test.ts`; a stranger gets 404, not the 403 the plan said |
| 14 | a staging or prod node with an empty `ALLOWED_ORIGINS` does not start | `health_probe.test.ts`, red when broken; live prod and staging do not reflect a foreign Origin |
| 16 | owner's decision 17.11 (changes WP-4 of 09.10): a link or a contact is refused by the rules before the model, and the refusal carries `offer: true`, so the author is offered a venue offer; wherever people write; with no model nothing is published | `offer_refusals.test.ts` (route set read from the code; red without `offerOf` in one and without `link` in the rule), WP-4 in `moderator.test.ts` rewritten, `phrase.test.ts` in depth: the offer wording |
| 8 | `storage.exists` on Bunny: "absent" only on a 404, otherwise an error | `storage_exists.test.ts`: 500, 503, 401 are errors; red on the old code |

Not closed: 15 — `REQUIRE_API_KEY=true` would break the new app (`app/src` sends no `x-api-key`), owner's decision; 11 — the socket timeout is not done; 13 — untouched.

## Second check (refuters, 16.11)

Result: confirmed 14, partly 5, refuted 2 of 21 rows checked.

| # | Verdict | Found |
|---|---|---|
| 1, 2, 8, 9 | ✔ confirmed | rechecked by me (see tables above) |
| 3 | ✔ confirmed | `deploy/bunny-api-cutover.sh:25` |
| 4 | ✘ refuted | commit 206b4fc3 (03.09) switched both zones to block; `shield_state.py` (HELD) and `docs/deployment_EN.md:307` are stale. Row becomes "fix the docs and `shield_state.py`; check live mode" |
| 5 | ½ partly | `ORIGIN_TOKEN` in `relay/wizard/secrets.env:35` is set; on the nodes NOT VERIFIED. The agent called the file "in git" — ✘ refuted by me: `relay/.gitignore:3`, absent from `git ls-files` and history |
| 6 | ✔ confirmed | `/dev/tcp`: 22 open on both |
| 7 | ½ partly | HTTPS apex goes through Bunny (200, `BunnyCDN`, cache HIT); only `http://` → 301 to https bypasses it. Lowered to low |
| 10, 11, 12, 14, 15, 16 | ✔ confirmed | `client_ip.ts:111-122`, `relay.ts:478-579`, `tables.ts:447`, `cors.ts:6-9`, `config.ts:87`, `moderator.ts:228-229` |
| 13 | ½ partly | two separate brakes (recovery and transfer), each node-wide; the code marks it deliberate |
| 17, 18, 19, 22, 24, 25 | ✔ confirmed | 20 of 24 `uses:` on tags, 0 by SHA; `wizard.py:377-380,457,597`; `namecheap-dns.py:99`; `relay.yml:326` |
| 20 | ½ partly | the script is `relay/wizard/backup-postgres.sh`; restore exists: `scripts/verify-backup-restore.sh`; whether it runs is NOT VERIFIED |
| 21 | ½ partly | `test_no_secrets_in_argv.py` scans `deploy/*.sh` but not `relay/wizard/*.sh` nor `curl -H` |

New findings of the `deploy` lens (not rechecked): systemd and sshd files written to fixed `/tmp` names
(`wizard.py:~730-745`, medium); `test_panel_security_headers.sh` does not assert `frame-ancestors`, `object-src`,
absence of `unsafe-inline` (medium); `set-github-secrets.py:~71` PUTs `{}` on an existing environment (low).

## Games (fable lens, 26 of 26 files, not rechecked)

Medium: the client puts any fields into `shown`, broadcast to the table past moderation (`tables_engine.ts:87,183`);
the board grows with no move cap and is rewritten on every move (`tables.ts:56`); a chat game is swept while the chat
lives (`chat_games.ts:76`); a losing player can stall by standing up and sitting back (`tables.ts:414-417`). Low:
"at the screen" answers go to both players (`tables.ts:531`), a table with `open_until` is deleted after 60 min
(`tables.ts:461`), free-text `set` unchecked (`chat_games.ts:50`), durak when the attacker leaves
(`tables_deck.ts:157`), identity id in a log (`offer_settle_sweeper.ts:55`).
Clean: hidden cards do not leak, randomness is `crypto.getRandomValues`, no move-validation bypass.

**Coverage total: lenses covered 197 of 197 files** (`relay/node/src` 129, `deploy` + `relay/wizard` + `.github` 68).
The last 8 `deploy/` tests (989 lines) read by me on 16.11: no holes. `test_shield_state.py:84-89` requires a HELD zone
that actually blocks to report as blocking, so the stale HELD (row 4) does not fool the report.

## Order

Wave 1 first: that is the DDoS question. Each row closes with a test seen red first.
