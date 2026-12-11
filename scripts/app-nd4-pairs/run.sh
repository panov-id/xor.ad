#!/usr/bin/env bash
# Runs INSIDE the app-nd4-pairs container (tests.compose.yml): builds app/ twice from the :ro mounts under /src
# (dist = VITE_ADS=1, stand = VITE_STAND=1 VITE_ADS=1, as scripts/back-walk.sh), serves them on :4174/:5174, walks
# scripts/design/back-walk.mjs with SHOTS_DIR (archive screens), scores the shots with nd4-compare.py and runs
# nd4-pairs-gate.py. Data leaves only via stdout: report.csv + seen.tsv as base64 tar.gz between markers, report.csv as `report: ` lines.
# rc: 2 spoiled run (npm ci, build, preview, back-walk rc>=2, nd4-compare rc!=0, pip); else the gate's rc; walk_rc=1 -> rc >= 1.
set -u
W=/tmp/w          # build copy
T=/tmp/r          # walk layout: tests/ docs/newdesign4/inventory.csv app/src/nd4/raw (back-walk.mjs and shoot-nd4.mjs find them by ../../ from tests/)
SHOTS=/out/shots; CMP=/out/cmp
mkdir -p "$SHOTS" "$CMP"
walk_rc=-1; gate_line=""; rc=0
pids=()

fail() { echo "app-nd4-pairs: FAIL $1" >&2; rc=2; }

wait_up() { # port
  local i
  for i in $(seq 1 60); do
    node -e "fetch('http://127.0.0.1:$1/').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))" && return 0
    sleep 1
  done
  return 1
}

build_and_walk() {
  mkdir -p "$W/app" "$W/depth/ink" "$W/web/src/geo" "$T/tests" "$T/docs/newdesign4" "$T/app/src/nd4" || return 1
  tar -C /src/app --exclude=node_modules -cf - . | tar -C "$W/app" -xf - || { fail "copy of app/"; return 1; }
  cp -r /src/depth/core /src/depth/web-platform "$W/depth/" || { fail "copy of depth/core, depth/web-platform"; return 1; }
  cp -r /src/depth/ink/locales "$W/depth/ink/" || { fail "copy of depth/ink/locales"; return 1; }
  cp /src/depth/package.json /src/depth/package-lock.json "$W/depth/" || { fail "copy of depth/package*.json"; return 1; }
  cp -r /src/web/src/locales "$W/web/src/" || { fail "copy of web/src/locales"; return 1; }
  cp /src/web/src/geo/cities.json "$W/web/src/geo/" || { fail "copy of web/src/geo/cities.json"; return 1; }
  # walk layout (as scripts/back-walk.sh:66 mounts /tests, /docs/newdesign4/inventory.csv, /app/src/nd4/raw), under /tmp because / is not writable
  cp /src/design/back-walk.mjs /src/design/shoot-nd4.mjs "$T/tests/" || { fail "copy of the walk scripts"; return 1; }
  cp /src/newdesign4/inventory.csv "$T/docs/newdesign4/" || { fail "copy of inventory.csv"; return 1; }
  cp -r /src/app/src/nd4/raw "$T/app/src/nd4/" || { fail "copy of app/src/nd4/raw"; return 1; }

  export npm_config_cache=/tmp/npm
  npm ci --no-audit --no-fund --prefix "$W/depth" >/tmp/npm-depth.log 2>&1 || { tail -n 20 /tmp/npm-depth.log >&2; fail "npm ci in depth/"; return 1; }
  npm ci --no-audit --no-fund --prefix "$W/app" >/tmp/npm-app.log 2>&1 || { tail -n 20 /tmp/npm-app.log >&2; fail "npm ci in app/"; return 1; }
  # back-walk.mjs imports @playwright/test: ESM looks for node_modules upward from the file; the browsers are the image's (/ms-playwright)
  npm install --no-audit --no-fund --no-save --prefix "$T/tests" @playwright/test@1.49.1 >/tmp/npm-pw.log 2>&1 \
    || { tail -n 20 /tmp/npm-pw.log >&2; fail "npm install @playwright/test"; return 1; }

  local vite="$W/app/node_modules/.bin/vite"
  # VITE_ADS=1 in both builds (the ad-* screens, leg AD, which runs on the stand build); the stand build is for DEV_LEGS (back-walk.mjs:71)
  VITE_ADS=1 "$vite" build "$W/app" --outDir "$W/dist" --emptyOutDir >/tmp/vite-build.log 2>&1 || { tail -n 30 /tmp/vite-build.log >&2; fail "vite build (dist)"; return 1; }
  VITE_ADS=1 VITE_STAND=1 "$vite" build "$W/app" --outDir "$W/stand" --emptyOutDir >/tmp/vite-build-stand.log 2>&1 || { tail -n 30 /tmp/vite-build-stand.log >&2; fail "vite build (stand)"; return 1; }

  "$vite" preview "$W/app" --outDir "$W/dist" --host 127.0.0.1 --port 4174 --strictPort >/tmp/vite-preview.log 2>&1 &
  pids+=($!)
  "$vite" preview "$W/app" --outDir "$W/stand" --host 127.0.0.1 --port 5174 --strictPort >/tmp/vite-preview-stand.log 2>&1 &
  pids+=($!)
  wait_up 4174 || { tail -n 20 /tmp/vite-preview.log >&2; fail "vite preview did not answer on :4174"; return 1; }
  wait_up 5174 || { tail -n 20 /tmp/vite-preview-stand.log >&2; fail "vite preview did not answer on :5174"; return 1; }

  (cd "$T/tests" && PREVIEW_URL=http://127.0.0.1:4174 DEV_URL=http://127.0.0.1:5174 SHOTS_DIR="$SHOTS" node back-walk.mjs)
  walk_rc=$?
  [ "$walk_rc" -le 1 ] || { fail "back-walk rc=$walk_rc"; return 1; }
  return 0
}

pip_pillow() {
  mkdir -p /tmp/py
  python3 -m pip install --no-input --target /tmp/py pillow >/tmp/pip.log 2>&1 && return 0
  python3 -m pip install --no-input --break-system-packages --target /tmp/py pillow >>/tmp/pip.log 2>&1 && return 0
  # no pip module in the image: bootstrap pip itself into /tmp/py
  if ! python3 -m pip --version >/dev/null 2>&1; then
    curl -fsSL https://bootstrap.pypa.io/get-pip.py -o /tmp/get-pip.py >>/tmp/pip.log 2>&1 \
      && python3 /tmp/get-pip.py --no-input --break-system-packages --target /tmp/py-pip >>/tmp/pip.log 2>&1 \
      && PYTHONPATH=/tmp/py-pip python3 -m pip install --no-input --break-system-packages --target /tmp/py pillow >>/tmp/pip.log 2>&1 && return 0
  fi
  tail -n 20 /tmp/pip.log >&2
  return 1
}

build_and_walk || rc=2
for p in "${pids[@]}"; do kill "$p" 2>/dev/null; done

if [ "$rc" != 2 ]; then
  if ! pip_pillow; then
    fail "pip install pillow"
  else
    PYTHONPATH=/tmp/py python3 /src/design/nd4-compare.py --shots "$SHOTS" --out "$CMP" \
      --mockups /src/newdesign4/kit/sosed-design-2026-10-29/png --inventory /src/newdesign4/inventory.csv >/out/compare.log 2>&1
    crc=$?
    tail -n 5 /out/compare.log >&2
    if [ "$crc" != 0 ]; then
      fail "nd4-compare rc=$crc"
    else
      python3 /src/design/nd4-pairs-gate.py --report "$CMP/report.csv" --reasons /src/newdesign4/pairs-over-15.tsv \
        --brief /src/newdesign4/BRIEF_REWORK_EN.md --compare-log /out/compare.log >/out/gate.log 2>&1
      rc=$?
      cat /out/gate.log
      gate_line=$(grep '^nd4-pairs:' /out/gate.log | tail -n 1)
    fi
  fi
fi

mkdir -p /out/tar
cp "$CMP/report.csv" /out/tar/ 2>/dev/null
cp "$SHOTS/seen.tsv" /out/tar/ 2>/dev/null
echo "=====ND4-PAIRS-TAR-BEGIN====="
tar -C /out/tar -czf - . | base64 -w 0
echo
echo "=====ND4-PAIRS-TAR-END====="
[ -f "$CMP/report.csv" ] && sed 's/^/report: /' "$CMP/report.csv"
[ "$walk_rc" = 1 ] && [ "$rc" -lt 1 ] && rc=1
echo "${gate_line:-nd4-pairs: rc=$rc (no gate line)} walk_rc=$walk_rc"
exit "$rc"
