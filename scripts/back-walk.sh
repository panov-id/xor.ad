#!/usr/bin/env bash
# Walks the feed card's «back» in the real app/ (scripts/design/back-walk.mjs, 9 checks: open/Back, the card's own back,
# two cards in a row, double tap, reload inside the grace, reload past it with the PIN), in containers:
# build (as measure-app.sh), serve the build (:4174) and a second build with VITE_STAND=1 (:5174) on an INTERNAL
# docker network (no way out), Playwright Chromium from panel-tests-runner:latest at them, the node a stub in the page.
# Exit 0 all pass, 1 a check failed, 2 spoiled run.
#
#   scripts/back-walk.sh
#   ROOT=<a copy of the tree> scripts/back-walk.sh     break-run against a copy (app/ and depth/ are built from ROOT)
set -uo pipefail
# one walk at a time: two at once doubled the build and two browsers on an 8-core box (measured 10.11: load 35, a run broke)
exec 9>"${XDG_RUNTIME_DIR:-/tmp}/back-walk.lock"
flock -n 9 || { echo "back-walk: waiting for the other walk"; flock 9; }
here="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
root="${ROOT:-$here}"
walk="$here/scripts/design/back-walk.mjs"
node_image="node:24.21.0-alpine"
runner="panel-tests-runner:latest"
[ -f "$root/app/package-lock.json" ] || { echo "back-walk: SPOILED — $root/app/package-lock.json missing"; exit 2; }
[ -f "$walk" ] || { echo "back-walk: SPOILED — $walk missing"; exit 2; }
lock="$(sha1sum "$root/app/package-lock.json" | cut -c1-12)"
vol="app-node-modules-$lock"
docker volume create "$vol" >/dev/null
docker run --rm -v "$vol":/m alpine:3 chown "$(id -u):$(id -g)" /m
# depth/core imports hash-wasm from depth/node_modules: a volume keyed by depth's lock (as measure-app.sh).
depth_vol="depth-node-modules-$(sha1sum "$root/depth/package-lock.json" | cut -c1-12)"
docker volume create "$depth_vol" >/dev/null
docker run --rm -v "$depth_vol":/m alpine:3 chown "$(id -u):$(id -g)" /m
out="$(mktemp -d)"; chmod 777 "$out"
net="back-walk-$$"; srv="back-walk-srv-$$"; run="back-walk-run-$$"
cleanup() { docker rm -f "$run" >/dev/null 2>&1; docker rm -f "$srv" >/dev/null 2>&1; docker network rm "$net" >/dev/null 2>&1; rm -rf "$out"; }
trap cleanup EXIT; trap 'exit 130' INT; trap 'exit 143' TERM

# WALK_ONLY=<leg ids, comma>: only those legs (back-walk.mjs); the dev server is started only if one of them uses it (DEV_LEGS)
walk_only="${WALK_ONLY:-}"; no_dev=0
if [ -n "$walk_only" ]; then no_dev=1; for leg in ${walk_only//,/ }; do case ",$(grep -o 'DEV_LEGS = \[[^]]*\]' "$walk" | tr -d ' "'"'"'[]' | cut -d= -f2)," in *",$leg,"*) no_dev=0;; esac; done; fi
echo "== WALK_ONLY=${walk_only:-all}; dev server: $([ "$no_dev" = 1 ] && echo "not needed (the build again on :5174)" || echo "the VITE_STAND=1 build on :5174")"
echo "== build (vite build) from $root"
# VITE_ADS=1 builds with the ad slots on (leg AD: newdesign4 ad-* screens, the flag is off by default, app/src/shell/ads.ts)
# --cpus=2 here too: the two vite builds were the last uncapped part of a walk (handoff 17d03f8b, 10.11)
docker run --cpus=2 --rm --name "$srv-build" --user "$(id -u):$(id -g)" -e HOME=/tmp -e npm_config_cache=/tmp/npm -e NO_DEV="$no_dev" -e VITE_ADS="${VITE_ADS:-}" \
  -v "$root":/repo -v "$vol":/repo/app/node_modules -v "$depth_vol":/repo/depth/node_modules -v "$out":/out -w /repo/app "$node_image" sh -c '
    [ -f ../depth/node_modules/.lock-ok ] || { (cd ../depth && npm ci --no-audit --no-fund >/dev/null 2>&1) && touch ../depth/node_modules/.lock-ok; } || { echo "SPOILED: npm ci in depth failed"; exit 3; }
    [ -f node_modules/.lock-ok ] || { npm ci --no-audit --no-fund >/dev/null 2>&1 && touch node_modules/.lock-ok; } || { echo "SPOILED: npm ci failed"; exit 3; }
    npx vite build --outDir /out/dist --emptyOutDir >/dev/null || exit 4
    [ "$NO_DEV" = 1 ] || VITE_STAND=1 npx vite build --outDir /out/stand --emptyOutDir >/dev/null' || { echo "back-walk: SPOILED (build failed)"; exit 2; }

echo "== serve: preview :4174 (the build), dev :5174 (a second build with VITE_STAND=1, not vite dev: the dev server compiled each page on open and timed out under --cpus=2); network $net has no way out"
docker network create --internal "$net" >/dev/null
# --cpus=2: the browser took ~393% and vite dev ~104% of an 8-core box with no limit (session sso-e1, 10.11); a walk may run longer, the box stays usable
docker run --cpus=2 -d --name "$srv" --network "$net" --user "$(id -u):$(id -g)" -e HOME=/tmp -e VITE_STAND=1 -e NO_DEV="$no_dev" \
  -v "$root":/repo -v "$vol":/repo/app/node_modules -v "$depth_vol":/repo/depth/node_modules -v "$out":/out -w /repo/app "$node_image" sh -c '
    if [ "$NO_DEV" = 1 ]; then npx vite preview --outDir /out/dist --host 0.0.0.0 --port 4174 & npx vite preview --outDir /out/dist --host 0.0.0.0 --port 5174; else npx vite preview --outDir /out/dist --host 0.0.0.0 --port 4174 & npx vite preview --outDir /out/stand --host 0.0.0.0 --port 5174; fi; wait' >/dev/null || { echo "back-walk: SPOILED (serve)"; exit 2; }

up=0
for i in $(seq 1 90); do
  docker exec "$srv" node -e "Promise.all(['http://localhost:4174/','http://localhost:5174/'].map(u=>fetch(u).then(r=>{if(!r.ok)throw 0}))).then(()=>process.exit(0),()=>process.exit(1))" >/dev/null 2>&1 && { up=1; break; }
  sleep 2
done
[ "$up" = 1 ] || { echo "back-walk: SPOILED (servers never answered)"; exit 2; }

# no --rm: ~/.claude/hooks/reap-containers.py kills --rm containers past 15 min at a turn end (rc 137, 14.11 16:41); cleanup removes it
docker run --cpus=2 --init --name "$run" --network "container:$srv" -u "$(id -u):$(id -g)" -e HOME=/tmp \
  -e PREVIEW_URL=http://localhost:4174 -e DEV_URL=http://localhost:5174 -e WALK_ONLY="$walk_only" \
  ${SHOTS_DIR:+-e SHOTS_DIR=/shots -v "$SHOTS_DIR":/shots} \
  -v "$walk":/tests/back-walk.mjs:ro -v "$here/scripts/design/shoot-nd4.mjs":/tests/shoot-nd4.mjs:ro -v "$here/docs/newdesign4/inventory.csv":/docs/newdesign4/inventory.csv:ro -v "$here/app/src/nd4/raw":/app/src/nd4/raw:ro -w /tests --entrypoint node "$runner" back-walk.mjs
rc=$?
[ "$rc" -le 1 ] || { echo "back-walk: SPOILED (runner rc=$rc)"; exit 2; }
exit "$rc"
