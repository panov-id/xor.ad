#!/bin/sh
# Database suite of the relay node inside the relay-db-tests compose service
# (tests.compose.yml). POSIX sh: the deno alpine image has no bash.
# Mirrors scripts/run-relay-database-tests.sh (the host variant, left as is).
# identity_sweeper.test.ts reads ../../../docs/facts/limits.tsv relative to
# /node/test, i.e. /docs/facts/limits.tsv: the service mounts docs/facts there.
cd /node || exit 1

echo "== stand-in model (tools/test_moderator_stub.ts)"
deno run --allow-env --allow-net tools/test_moderator_stub.ts &
i=0
until deno eval 'await fetch("http://127.0.0.1:11434/api/chat",{method:"POST",body:"{}"})' >/dev/null 2>&1; do
  i=$((i + 1))
  [ "$i" -lt 30 ] || { echo "stub did not start" >&2; exit 1; }
  sleep 1
done

echo "== reset schema"
cat > /tmp/reset_schema.ts <<'TS'
import { closePool, queryOrThrow } from "file:///node/src/lib/db.ts";
await queryOrThrow("DROP SCHEMA public CASCADE");
await queryOrThrow("CREATE SCHEMA public");
await closePool();
TS
deno run --allow-env --allow-net --allow-read /tmp/reset_schema.ts || exit 1

echo "== migrations"
deno run --allow-env --allow-net --allow-read tools/migrate_db.ts || exit 1

suites=$(grep -o -- '--ignore=[^ "]*' /node/deno.json | cut -d= -f2 | tr ',' '\n')
[ -n "$suites" ] || { echo "no suites found in the --ignore list of deno.json" >&2; exit 1; }
n=0
red=""
for suite in $suites; do
  n=$((n + 1))
  echo
  echo "== $suite"
  extra=""
  model="http://127.0.0.1:11434"
  case "$suite" in
    test/moderator_live.test.ts) model="" ;;
    test/database.test.ts) extra="--allow-run" ;;
  esac
  # shellcheck disable=SC2086
  TZ=Europe/Berlin MODERATOR_URL="$model" \
    deno test --allow-env --allow-net --allow-read --allow-write $extra "$suite" \
    || red="$red $suite"
done

echo
echo "== jsonb columns hold values, not JSON strings of them"
deno run --allow-env --allow-net --allow-read tools/check_jsonb_strings.ts || red="$red jsonb-check"

echo
echo "suites: $n"
echo "red:${red:- none}"
[ -z "$red" ] || exit 1
