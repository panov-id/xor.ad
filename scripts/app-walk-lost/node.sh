#!/bin/sh
# Runs INSIDE the walk-lost-node container (tests.compose.yml): a real relay node on a throwaway Postgres (relay-db), for
# app-walk-lost. POSIX sh: the deno alpine image has no bash. Mirrors scripts/relay-db-suite.sh (stand-in model, migrations)
# and docker-compose.web.yml (the storefront key the app registers with, the fs storage, the node's test env).
# Test values only. The node listens on :8080; the service's healthcheck is GET /health.
# T-090.1: WALK_NODES nodes (3: the most parts scripts/app-walk-lost/walk.mjs can split `t082` into), node k on :8079+k with a database and a
# storage of its own, so the parts of the walk do not see each other's people. Node 1 is started last, once the others answer: a healthy
# :8080 means that all of them are ready. The stand-in model has no state and is one for all.
NODES="${WALK_NODES:-3}"
cd /node || exit 1

echo "walk-lost-node: stand-in model (tools/test_moderator_stub.ts): says publish to every text"
STUB_PORT=11435 deno run --allow-env --allow-net tools/test_moderator_stub.ts &
# T-095: before it stands a model that a phrase can make slow or broken (scripts/app-walk-lost/walk.mjs, act-spot-leave and act-spot-judge), so the
# refusal of a failed moderator is the node's own: «judge-slow» in the words holds the answer for 2 s, «judge-down» answers 500.
cat > /tmp/front.ts <<'TS'
Deno.serve({ port: 11434, hostname: "0.0.0.0" }, async (req) => {
  const body = await req.text();
  let words = "";
  try { words = String(JSON.parse(body).messages?.at(-1)?.content ?? ""); } catch { /* not a question */ }
  if (words.includes("judge-slow")) await new Promise((r) => setTimeout(r, 2000));
  if (words.includes("judge-down")) return new Response("down", { status: 500 });
  try { return await fetch("http://127.0.0.1:11435" + new URL(req.url).pathname, { method: req.method, body: req.method === "GET" ? undefined : body }); }
  catch { return new Response("the stand-in is not up", { status: 502 }); }
});
TS
deno run --allow-net /tmp/front.ts &
# a held answer takes a place among the questions in flight (relay lib/moderator.ts, 2 by default): the other lane's phrase would be refused by chance
export MODERATOR_CONCURRENCY=16
i=0
until deno eval 'const r = await fetch("http://127.0.0.1:11434/api/chat",{method:"POST",body:"{}"}); if (!r.ok) Deno.exit(1)' >/dev/null 2>&1; do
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
await queryOrThrow("INSERT INTO venues (id, advertiser_id, name, address, verification_status, verified_at, lat, lon, area_radius) VALUES ($1, $2, 'Walk Cafe', 'Walk st 1', 'verified', now(), 41.69, 44.8, 300)", [venue, adv]);
for (const [code, off] of [["walkoffer-live-01", false], ["walkoffer-off-001", true]]) {
  await queryOrThrow(
    `INSERT INTO offers (id, brand, venue_id, offer_text, discount_value, redirect_code, external_url, redirect_disabled_at, discount_until, status, expires_at)
     VALUES ($1, 'sosed', $2, 'Coffee for two', '20 %', $3, 'https://walk-cafe.example/menu', ${off ? "now()" : "NULL"}, now() + interval '30 days', 'active', now() + interval '30 days')`,
    [crypto.randomUUID(), venue, code]);
}
// T-090.16: the cabinet's list as its sheet has it: beside the live ones, one that ran out and one hidden after complaints
for (const [code, text, discount, status, until] of [["walkoffer-old-001", "Breakfast till noon", "10 %", "expired", "- interval '1 day'"],
  ["walkoffer-hid-001", "Dinner by the river", "15 %", "hidden", "+ interval '30 days'"]]) {
  await queryOrThrow(
    `INSERT INTO offers (id, brand, venue_id, offer_text, discount_value, redirect_code, external_url, discount_until, status, expires_at)
     VALUES ($1, 'sosed', $2, $3, $4, $5, 'https://walk-cafe.example/menu', now() ${until}, $6, now() + interval '30 days')`,
    [crypto.randomUUID(), venue, text, discount, code, status]);
}
await closePool();
TS
deno run --allow-env --allow-net --allow-read /tmp/seed_offers.ts || echo "walk-lost-node: offers seed FAILED (the /o/<code> frames will be missing)" >&2

# the databases of the nodes 2..N are copies of the first one as it stands now: migrated, with the key and the offers
cat > /tmp/copy_db.ts <<'TS'
import { closePool, queryOrThrow } from "file:///node/src/lib/db.ts";
for (let k = 2; k <= Number(Deno.args[0]); k++) {
  await queryOrThrow(`DROP DATABASE IF EXISTS walk_${k} WITH (FORCE)`);
  await queryOrThrow(`CREATE DATABASE walk_${k} TEMPLATE ${Deno.args[1]}`);
}
await closePool();
TS
# through the database `postgres`: a database that is being copied must have no connection
if [ "$NODES" -gt 1 ]; then DATABASE_URL="${DATABASE_URL%/*}/postgres" deno run --allow-env --allow-net --allow-read /tmp/copy_db.ts "$NODES" "${DATABASE_URL##*/}" || { echo "walk-lost-node: copy of the database FAILED" >&2; exit 1; }; fi

mkdir -p /tmp/data
k=2
while [ "$k" -le "$NODES" ]; do
  port=$((8079 + k))
  mkdir -p "/tmp/data/$k"
  echo "walk-lost-node: node $k on :$port"
  PORT="$port" DATABASE_URL="${DATABASE_URL%/*}/walk_$k" STORAGE_DIR="/tmp/data/$k" \
    deno run --allow-net --allow-env --allow-read=/tmp/data,/node/legal --allow-write=/tmp/data src/main.ts &
  k=$((k + 1))
done
k=2
while [ "$k" -le "$NODES" ]; do
  i=0
  until wget -qO- "http://127.0.0.1:$((8079 + k))/health" >/dev/null 2>&1; do
    i=$((i + 1))
    [ "$i" -lt 60 ] || { echo "walk-lost-node: node $k did not answer" >&2; exit 1; }
    sleep 1
  done
  k=$((k + 1))
done
echo "walk-lost-node: serving on :8080"
exec deno run --allow-net --allow-env --allow-read=/tmp/data,/node/legal --allow-write=/tmp/data src/main.ts
