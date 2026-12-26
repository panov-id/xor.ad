#!/usr/bin/env bash
# Runs INSIDE the app-walk-lost container (tests.compose.yml): builds app/ from the :ro mounts under /src with the storefront
# key of the walk's node, serves the build with `vite preview` (whose proxy forwards the node's paths to APP_NODE_URL, the
# walk-lost-node service) and runs scripts/app-walk-lost/walk.mjs: three browser contexts (owner, neighbour, stranger).
# As scripts/app-shots/run.sh, the only data exit of `flow compose run` is stdout: /out goes there as base64 tar.gz between
# markers, unpack with  scripts/design-canvas/shots-unpack.py <output file> <dir> APP-WALK-LOST
# rc != 0 on any failure of the build / the node not answering / any FAIL step of the walk; the tar is printed anyway.
set -u
# T-082.7.6: ONE stream. `flow compose run` logs stdout and stderr of the container as two streams; a line of stderr
# («walk-lost: walk.mjs rc=1», printed BEFORE the marker) landed inside the TAR block of the log (run 3, line 719), and
# shots-unpack.py refused the archive («Only base64 data is allowed»). With 2>&1 every line goes down one pipe, in order.
exec 2>&1
MODE="${1:-}"   # t082: the T-082.1 walk; variants: the T-082.4 before/after frames; actions: nine live actions, T-090.1.2 (walk.mjs)
# t082 [parts=<1..3>] [look=night|look=all] [lang=de] [<id,id,...>]: only these screens (T-082.7.8), none named = the whole walk. T-090.1: the walk goes in parts, `parts`
# of them side by side (walk.mjs partsOf), each with a node (node.sh) and a preview of its own; parts=1 is one after another.
ONLY=""; PARTS=2
for a in "${@:2}"; do
  case "$a" in
    parts=[123]) PARTS="${a#parts=}" ;;
    look=night|look=all) export WALK_LOOK="${a#look=}" ;;   # T-090.12: the night; every stone, time and accent (walk.mjs looks)
    lang=??) export WALK_LANG="${a#lang=}" ;;
    look=*|lang=*) echo "walk-lost: FAIL usage: look=night, look=all or lang=<two letters>, not $a"; exit 2 ;;
    parts=*) echo "walk-lost: FAIL usage: parts=1, parts=2 or parts=3, not $a"; exit 2 ;;
    *) ONLY="$a" ;;
  esac
done
: > /out/.started
W=/tmp/w
rc=0

fail() { echo "walk-lost: build FAIL $1" >&2; rc=1; }

build_and_walk() {
  mkdir -p "$W/app" "$W/depth/ink" "$W/web/src/geo" || return 1
  tar -C /src/app --exclude=node_modules -cf - . | tar -C "$W/app" -xf - || { fail "copy of app/"; return 1; }
  cp -r /src/depth/core /src/depth/web-platform "$W/depth/" || { fail "copy of depth/core, depth/web-platform"; return 1; }
  cp -r /src/depth/ink/locales "$W/depth/ink/" || { fail "copy of depth/ink/locales"; return 1; }
  cp /src/depth/package.json /src/depth/package-lock.json "$W/depth/" || { fail "copy of depth/package*.json"; return 1; }
  cp -r /src/web/src/locales "$W/web/src/" || { fail "copy of web/src/locales"; return 1; }
  cp /src/web/src/geo/cities.json "$W/web/src/geo/" || { fail "copy of web/src/geo/cities.json"; return 1; }

  export npm_config_cache=/tmp/npm
  npm ci --no-audit --no-fund --prefix "$W/depth" >/tmp/npm-depth.log 2>&1 || { tail -n 20 /tmp/npm-depth.log >&2; fail "npm ci in depth/"; return 1; }
  npm ci --no-audit --no-fund --prefix "$W/app" >/tmp/npm-app.log 2>&1 || { tail -n 20 /tmp/npm-app.log >&2; fail "npm ci in app/"; return 1; }
  npm install --no-audit --no-fund --no-save --prefix /tmp/pw playwright-core@1.49.1 jsqr@1.4.0 pngjs@7.0.0 >/tmp/npm-pw.log 2>&1 \
    || { tail -n 20 /tmp/npm-pw.log >&2; fail "npm install playwright-core"; return 1; }

  # the node must be there before the walk (compose waits for its healthcheck; this is the second look, and it names the host)
  local i up=0
  for i in $(seq 1 60); do
    node -e "fetch('${APP_NODE_URL}/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))" && { up=1; break; }
    sleep 1
  done
  [ "$up" = 1 ] || { fail "the node did not answer at ${APP_NODE_URL}/health"; return 1; }

  local vite="$W/app/node_modules/.bin/vite"
  # VITE_API_KEY: the key seeded by node.sh
  VITE_API_KEY=ak_pub_webtest0000000001 "$vite" build "$W/app" --outDir "$W/dist" --emptyOutDir >/tmp/vite-build.log 2>&1 || { tail -n 30 /tmp/vite-build.log >&2; fail "vite build"; return 1; }

  # APP_NODE_URL is read by vite.config.ts: the preview forwards /identities, /feed, ... there. One preview; `t082` has one for each of its
  # nodes (:8080, :8081, ... of the node's host), two at least: the whole walk has two parts even when they go one after another
  local n=1 k port urls="" pids=()
  [ "$MODE" = t082 ] && n=$(( PARTS > 2 ? PARTS : 2 ))
  for k in $(seq 1 "$n"); do
    port=$((4173 + k))
    APP_NODE_URL="${APP_NODE_URL%:*}:$((8079 + k))" WEB_ADV_ORIGIN=https://adv.sosed.place "$vite" preview "$W/app" --outDir "$W/dist" --host 127.0.0.1 --port "$port" --strictPort >"/tmp/vite-preview-$k.log" 2>&1 &
    pids+=("$!")
    urls="$urls${urls:+,}http://127.0.0.1:$port"
  done
  for k in $(seq 1 "$n"); do
    port=$((4173 + k)); up=0
    for i in $(seq 1 60); do
      kill -0 "${pids[k-1]}" 2>/dev/null || break
      node -e "fetch('http://127.0.0.1:$port/').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))" && { up=1; break; }
      sleep 1
    done
    if [ "$up" != 1 ]; then tail -n 20 "/tmp/vite-preview-$k.log" >&2; kill "${pids[@]}" 2>/dev/null; fail "vite preview did not answer on :$port"; return 1; fi
  done
  echo "walk-lost: built and served in ${SECONDS} s"

  # `… --rm app-walk-lost t082`: the walk of T-082.1 (walk.mjs)
  PREVIEW_URL=http://127.0.0.1:4174 PREVIEW_URLS="$urls" WALK_PARTS="$PARTS" PW_MODULE=/tmp/pw/node_modules/playwright-core/index.mjs node /work/walk.mjs /out "$MODE" "$ONLY"
  local wrc=$?
  kill "${pids[@]}" 2>/dev/null
  [ "$wrc" = 0 ] || { echo "walk-lost: walk.mjs rc=$wrc" >&2; return 1; }
}

build_and_walk || rc=1

echo "=====APP-WALK-LOST-TAR-BEGIN====="
tar -C /out -czf - . | base64 -w 0
echo
echo "=====APP-WALK-LOST-TAR-END====="
png=$(find /out -maxdepth 1 -name '*.png' | wc -l)
echo "walk-lost: rc=$rc png=$png"
exit "$rc"
