#!/usr/bin/env bash
# Runs INSIDE the app-shots container (tests.compose.yml): builds app/ from the :ro mounts under /src, serves the build
# with `vite preview` and shoots the live app (scripts/app-shots/shoot.mjs). The only data exit of `flow compose run`
# is stdout: the /out result goes there as base64 tar.gz between markers, unpack with
#   scripts/design-canvas/shots-unpack.py <output file> <dir> APP-SHOTS
# rc != 0 on any failure of npm ci / vite build / preview / shooting; the tar is still printed so the evidence is not lost.
set -u
WALK_ARG="${1:-}"   # `flow compose run … --rm app-shots walk` (flow refuses -e): the same as APP_SHOTS_WALK=1
WALK_IDS="${2:-}"   # `… app-shots walk <id,id,...>`: only these screens of the walk (T-090.1); empty = all of them
# T-090.12: `look=night` and `lang=de` anywhere after `walk`: every page at night, in that language (as scripts/app-walk-lost/run.sh)
for a in "$@"; do case "$a" in look=night) export WALK_LOOK=night ;; lang=??) export WALK_LANG="${a#lang=}" ;; esac; done
case "$WALK_IDS" in look=*|lang=*) WALK_IDS="${3:-}" ;; esac
case "$WALK_IDS" in look=*|lang=*) WALK_IDS="${4:-}" ;; esac
: > /out/.started
W=/tmp/w
rc=0

fail() { echo "app-shots: FAIL $1" >&2; rc=1; }

# The :ro mounts are copied: npm ci and vite write into the tree. The layout mirrors the repo (vite.config.ts and
# the @sdk/@platform/@locales/@cities aliases reach ../depth and ../web from app/).
build_and_shoot() {
  # `… --rm app-shots fixtures` (T-082.2b): red and green of the measure rules on app/design-audit/fixtures; no build, no preview.
  if [ "${WALK_ARG:-}" = "fixtures" ]; then
    export npm_config_cache=/tmp/npm
    npm install --no-audit --no-fund --no-save --prefix /tmp/pw playwright-core@1.49.1 >/tmp/npm-pw.log 2>&1 \
      || { tail -n 20 /tmp/npm-pw.log >&2; fail "npm install playwright-core"; return 1; }
    APP_SHOTS_FIXTURES=1 PW_MODULE=/tmp/pw/node_modules/playwright-core/index.mjs PREVIEW_URL=none node /work/shoot.mjs /out \
      || { fail "fixtures: a rule has bad=0 or good>0"; return 1; }
    return 0
  fi
  mkdir -p "$W/app" "$W/depth/ink" "$W/web/src/geo" || return 1
  tar -C /src/app --exclude=node_modules -cf - . | tar -C "$W/app" -xf - || { fail "copy of app/"; return 1; }
  cp -r /src/depth/core /src/depth/web-platform "$W/depth/" || { fail "copy of depth/core, depth/web-platform"; return 1; }
  cp -r /src/depth/ink/locales "$W/depth/ink/" || { fail "copy of depth/ink/locales"; return 1; }
  cp /src/depth/package.json /src/depth/package-lock.json "$W/depth/" || { fail "copy of depth/package*.json"; return 1; }
  cp -r /src/web/src/locales "$W/web/src/" || { fail "copy of web/src/locales"; return 1; }
  cp /src/web/src/geo/cities.json "$W/web/src/geo/" || { fail "copy of web/src/geo/cities.json"; return 1; }

  export npm_config_cache=/tmp/npm
  # depth/core imports hash-wasm from depth/node_modules (as scripts/back-walk.sh)
  npm ci --no-audit --no-fund --prefix "$W/depth" >/tmp/npm-depth.log 2>&1 || { tail -n 20 /tmp/npm-depth.log >&2; fail "npm ci in depth/"; return 1; }
  npm ci --no-audit --no-fund --prefix "$W/app" >/tmp/npm-app.log 2>&1 || { tail -n 20 /tmp/npm-app.log >&2; fail "npm ci in app/"; return 1; }
  # `… --rm app-shots types` (T-082.7.7): tsc over app/, no browser. vite build strips the types and app-unit does too: neither
  # sees a type error. The check checks itself: with a wrong type planted in the copy tsc must fail and name the file.
  if [ "${WALK_ARG:-}" = "types" ]; then
    local tsc="$W/app/node_modules/.bin/tsc"
    "$tsc" --noEmit -p "$W/app/tsconfig.json" >/tmp/tsc.log 2>&1 || { head -n 40 /tmp/tsc.log >&2; fail "tsc: type errors"; return 1; }
    echo "app-shots: types ok"
    echo 'export const planted: number = "a string";' > "$W/app/src/types-planted.ts"
    "$tsc" --noEmit -p "$W/app/tsconfig.json" >/tmp/tsc-red.log 2>&1 && { fail "types: tsc is green on a planted type error"; return 1; }
    grep -q 'types-planted.ts' /tmp/tsc-red.log || { head -n 10 /tmp/tsc-red.log >&2; fail "types: tsc failed, but not on the planted file"; return 1; }
    echo "app-shots: types red on a planted error: $(head -n 1 /tmp/tsc-red.log)"
    return 0
  fi
  # the Playwright image carries the browsers (/ms-playwright), not the node module; the version is the image's
  npm install --no-audit --no-fund --no-save --prefix /tmp/pw playwright-core@1.49.1 >/tmp/npm-pw.log 2>&1 \
    || { tail -n 20 /tmp/npm-pw.log >&2; fail "npm install playwright-core"; return 1; }

  local vite="$W/app/node_modules/.bin/vite"
  "$vite" build "$W/app" --outDir "$W/dist" --emptyOutDir >/tmp/vite-build.log 2>&1 || { tail -n 30 /tmp/vite-build.log >&2; fail "vite build"; return 1; }
  # The built page itself, for a build-only check (T-077: APP_BASE / VITE_NODE_URL passed with -e). APP_SHOTS_BUILD_ONLY=1
  # stops here: the shots expect the stand's base "/", a build under /app/ has nothing for them to open.
  echo "=====APP-SHOTS-INDEX-BEGIN====="; cat "$W/dist/index.html"; echo "=====APP-SHOTS-INDEX-END====="
  ls "$W/dist/assets" | head -n 5
  [ "${APP_SHOTS_BUILD_ONLY:-}" = "1" ] && return 0

  "$vite" preview "$W/app" --outDir "$W/dist" --host 127.0.0.1 --port 4174 --strictPort >/tmp/vite-preview.log 2>&1 &
  local pid=$!
  local up=0 i
  for i in $(seq 1 60); do
    kill -0 "$pid" 2>/dev/null || break
    node -e "fetch('http://127.0.0.1:4174/').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))" && { up=1; break; }
    sleep 1
  done
  if [ "$up" != 1 ]; then tail -n 20 /tmp/vite-preview.log >&2; kill "$pid" 2>/dev/null; fail "vite preview did not answer on :4174"; return 1; fi

  # APP_SHOTS_WALK=1 (T-082.1, `flow compose run -e APP_SHOTS_WALK=1 …`): the walk of all screens; it also needs the
  # VITE_STAND=1 build (the chat/composer/departure panes) on :5174. Without the variable nothing here changes.
  local spid=""
  # `… --rm app-shots variants` (T-082.4): before/after of variants 1 and 4 (splash-lang, splash at 820/1920): the build as it is, the
  # CSS of app/design-audit/variants/v<N>.css is injected by shoot.mjs (page.addStyleTag); no stand build needed
  if [ "${WALK_ARG:-}" = "variants" ]; then export APP_SHOTS_VARIANTS=1; fi
  if [ "${APP_SHOTS_WALK:-}" = "1" ] || [ "${WALK_ARG:-}" = "walk" ]; then export APP_SHOTS_WALK=1
    VITE_STAND=1 "$vite" build "$W/app" --outDir "$W/stand" --emptyOutDir >/tmp/vite-build-stand.log 2>&1 || { tail -n 30 /tmp/vite-build-stand.log >&2; kill "$pid" 2>/dev/null; fail "vite build (stand)"; return 1; }
    "$vite" preview "$W/app" --outDir "$W/stand" --host 127.0.0.1 --port 5174 --strictPort >/tmp/vite-preview-stand.log 2>&1 &
    spid=$!
    for i in $(seq 1 60); do
      node -e "fetch('http://127.0.0.1:5174/').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))" && break
      sleep 1
    done
  fi

  STAND_URL=http://127.0.0.1:5174 PREVIEW_URL=http://127.0.0.1:4174 PW_MODULE=/tmp/pw/node_modules/playwright-core/index.mjs node /work/shoot.mjs /out "$WALK_IDS"
  local src=$?
  kill "$pid" $spid 2>/dev/null
  [ "$src" = 0 ] || { fail "shoot.mjs rc=$src"; return 1; }
}

build_and_shoot || rc=1

echo "=====APP-SHOTS-TAR-BEGIN====="
tar -C /out -czf - . | base64 -w 0
echo
echo "=====APP-SHOTS-TAR-END====="
png=$(find /out -maxdepth 1 -name '*.png' | wc -l)
echo "app-shots: rc=$rc png=$png"
exit "$rc"
