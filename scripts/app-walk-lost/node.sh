#!/bin/sh
# Runs INSIDE the walk-lost-node container (tests.compose.yml): a real relay node on a throwaway Postgres (relay-db), for
# app-walk-lost. POSIX sh: the deno alpine image has no bash. Mirrors scripts/relay-db-suite.sh (stand-in model, migrations)
# and docker-compose.web.yml (the storefront key the app registers with, the fs storage, the node's test env).
# Test values only. The node listens on :8080; the service's healthcheck is GET /health.
cd /node || exit 1

echo "walk-lost-node: stand-in model (tools/test_moderator_stub.ts): says publish to every text"
deno run --allow-env --allow-net tools/test_moderator_stub.ts &
i=0
until deno eval 'await fetch("http://127.0.0.1:11434/api/chat",{method:"POST",body:"{}"})' >/dev/null 2>&1; do
  i=$((i + 1))
  [ "$i" -lt 30 ] || { echo "walk-lost-node: stub did not start" >&2; exit 1; }
  sleep 1
done

# relay-db outlives a run (flow compose run removes only the run's container): the second walk met the first one's rows
# and the node answered registration 503 (10.12). A clean schema each start, as scripts/relay-db-suite.sh does.
echo "walk-lost-node: reset schema"
cat > /tmp/reset_schema.ts <<'TS'
import { closePool, queryOrThrow } from "file:///node/src/lib/db.ts";
await queryOrThrow("DROP SCHEMA public CASCADE");
await queryOrThrow("CREATE SCHEMA public");
await closePool();
TS
deno run --allow-env --allow-net --allow-read /tmp/reset_schema.ts || exit 1

echo "walk-lost-node: migrations"
deno run --allow-env --allow-net --allow-read tools/migrate_db.ts || exit 1

# the storefront's key, as docker-compose.web.yml seeds it (VITE_API_KEY of the app build in run.sh is the same id)
cat > /tmp/seed.ts <<'TS'
import { closePool, queryOrThrow } from "file:///node/src/lib/db.ts";
await queryOrThrow("INSERT INTO api_keys (id, brand, origins) VALUES ('ak_pub_webtest0000000001', 'sosed', '{}') ON CONFLICT DO NOTHING");
await closePool();
TS
deno run --allow-env --allow-net --allow-read /tmp/seed.ts || exit 1

# T-082.1c: real offer links for the walk's /o/<code> screens (the venue's cabinet is a person's mail sign-in; the walk writes the three rows the cabinet would):
# one live link, one switched off. Not fatal: without them only the offer frames are missing, and the walk says so.
cat > /tmp/seed_offers.ts <<'TS'
import { closePool, queryOrThrow } from "file:///node/src/lib/db.ts";
const adv = crypto.randomUUID(), venue = crypto.randomUUID();
await queryOrThrow("INSERT INTO advertisers (id, email, email_confirmed_at, contact, brand) VALUES ($1, 'walk@venue.test', now(), 'walk', 'sosed')", [adv]);
const sessionHash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef")))].map((b) => b.toString(16).padStart(2, "0")).join("");
await queryOrThrow("INSERT INTO advertiser_sessions (session_hash, advertiser_id, expires_at) VALUES ($1, $2, now() + interval '30 days')", [sessionHash, adv]);
await queryOrThrow("INSERT INTO venues (id, advertiser_id, name, address, verification_status, verified_at) VALUES ($1, $2, 'Walk Cafe', 'Walk st 1', 'verified', now())", [venue, adv]);
for (const [code, off] of [["walkoffer-live-01", false], ["walkoffer-off-001", true]]) {
  await queryOrThrow(
    `INSERT INTO offers (id, brand, venue_id, offer_text, discount_value, redirect_code, external_url, redirect_disabled_at, discount_until, status, expires_at)
     VALUES ($1, 'sosed', $2, 'Coffee for two', '20 %', $3, 'https://walk-cafe.example/menu', ${off ? "now()" : "NULL"}, now() + interval '30 days', 'active', now() + interval '30 days')`,
    [crypto.randomUUID(), venue, code]);
}
await closePool();
TS
deno run --allow-env --allow-net --allow-read /tmp/seed_offers.ts || echo "walk-lost-node: offers seed FAILED (the /o/<code> frames will be missing)" >&2

mkdir -p /tmp/data
echo "walk-lost-node: serving on :8080"
exec deno run --allow-net --allow-env --allow-read=/tmp/data,/node/legal --allow-write=/tmp/data src/main.ts
