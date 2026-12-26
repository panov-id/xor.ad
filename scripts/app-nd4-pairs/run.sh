#!/usr/bin/env bash
# Runs INSIDE the app-nd4-pairs container (tests.compose.yml): builds app/ twice from the :ro mounts under /src
# per pass (dist, stand = VITE_STAND=1; pass 1 without ads, pass 2 VITE_ADS=1 for legs AD,AD2), serves them on :4174/:5174, walks
# scripts/design/back-walk.mjs with SHOTS_DIR (archive screens), scores the shots with nd4-compare.py and runs
# nd4-pairs-gate.py. Data leaves only via stdout: report.csv + seen.tsv as base64 tar.gz between markers, report.csv as `report: ` lines.
# T-090: the app wears the redesign (app/src/rw), so its likeness to the archive says nothing any more: the scoring and the gate run
# only with ND4_COMPARE=1. What stays is the walk's own checks (Back, reload, what a press does): every leg in a process of its own, three
# at a time, so one crash does not hide the rest; `leg: <id> rc=<n>` per leg, rc 1 if any is red. ND4_ONLY=<ids, comma> narrows it.
# The ads (legs AD, AD2, pass 2) are a branch of their own: they run only with ND4_ADS=1; a full ND4_COMPARE=1 needs it too, for the ad-* screens.
# rc: 2 spoiled run (npm ci, build, preview, back-walk rc>=2, nd4-compare rc!=0, pip); else the gate's rc; walk_rc=1 -> rc >= 1.
set -u
W=/tmp/w          # build copy
T=/tmp/r          # walk layout mirrors the repo: scripts/design/ docs/newdesign4/inventory.csv app/src/nd4/raw (shoot-nd4.mjs:30 and back-walk.mjs:92 find them by ../../ from scripts/design/)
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

leg_parts() { # ids, comma -> one part a line. CA, CH and PS did not end in 420 s (run of 26.12: rc 124, the browser closed under them; PS got
  # through 24 presses of its routes and widths): CA and CH go in three slices of their buttons (WALK_SLICE), PS by the route and the width
  local id k r w
  for id in ${1//,/ }; do
    case "$id" in
      CA|CH) for k in 1 2 3; do echo "$id@$k@3"; done ;;
      PS) for r in ${PS_ROUTES:-/feed /tables /inbox /me}; do for r in ${r//,/ }; do for w in 390 820 1440; do echo "PS@${r//\//+}@$w"; done; done; done ;;
      *) echo "$id" ;;
    esac
  done
}

leg_run() { # one part: its own process, its own shots; a part of a long leg has 600 s
  local id a b limit=420
  local -a more=()
  IFS=@ read -r id a b <<<"$1"
  case "$id" in
    PS) limit=600; more=("PS_ROUTES=${a//+//}" "PS_WIDTHS=$b") ;;
    CA|CH) limit=600; more=("WALK_SLICE=$a/$b") ;;
  esac
  mkdir -p "$SHOTS/$1"
  (cd "$T/scripts/design" && env WALK_ONLY="$id" SHOTS_DIR="$SHOTS/$1" "${more[@]}" timeout "$limit" node back-walk.mjs) >"/tmp/legs/$1.log" 2>&1
  echo $? >"/tmp/legs/$1.rc"
}

legs_apart() { # ids, comma: rc 1 if a leg is red, crashed, ran out of time, or checked nothing
  local id code red=0 parts
  export T SHOTS; export -f leg_run
  rm -rf /tmp/legs; mkdir -p /tmp/legs
  parts=$(leg_parts "$1")
  xargs -P 3 -I{} bash -c 'leg_run "$1"' _ {} <<<"$parts"
  for id in $parts; do
    code=$(cat "/tmp/legs/$id.rc" 2>/dev/null || echo 99)
    grep -E '^PASS ' "/tmp/legs/$id.log" | grep -qv '^PASS wizard' || # the registration's own checks are not the leg's
      { [ "$code" = 0 ] && code=98; }
    [ "$code" = 0 ] || red=1
    echo "== leg $id"; cat "/tmp/legs/$id.log"; echo "leg: $id rc=$code"
  done
  return "$red"
}

walk_pass() { # ads(""|1) legs — builds, serves, walks WALK_ONLY=legs; sets walk_rc; return 1 on a spoiled pass
  local ads="$1" legs="$2" vite="$W/app/node_modules/.bin/vite" p
  VITE_ADS="$ads" "$vite" build "$W/app" --outDir "$W/dist" --emptyOutDir >/tmp/vite-build.log 2>&1 || { tail -n 30 /tmp/vite-build.log >&2; fail "vite build (dist, ads=$ads)"; return 1; }
  VITE_ADS="$ads" VITE_STAND=1 "$vite" build "$W/app" --outDir "$W/stand" --emptyOutDir >/tmp/vite-build-stand.log 2>&1 || { tail -n 30 /tmp/vite-build-stand.log >&2; fail "vite build (stand, ads=$ads)"; return 1; }
  # T-066.7: the stand's paths (app/src/main.tsx, /stand/…) exist only in the VITE_STAND=1 build: the route's regex is
  # absent from dist and present in stand (else the probe proves nothing). The sample text of screens/chat-stand.tsx is
  # counted too, for the record only.
  local route="${ND4_STAND_PROBE:-chat-safety|composer|departure-done}" sample="The round oven on Leselidze" dr sr dt st
  dr=$(grep -rlF -- "$route" "$W/dist" | wc -l); sr=$(grep -rlF -- "$route" "$W/stand" | wc -l)
  dt=$(grep -rlF -- "$sample" "$W/dist" | wc -l); st=$(grep -rlF -- "$sample" "$W/stand" | wc -l)
  echo "stand routes (ads=$ads): dist $dr file(s), stand $sr; chat-stand sample text: dist $dt, stand $st"
  [ "$dr" -eq 0 ] && [ "$sr" -gt 0 ] || { fail "stand routes: want dist 0 and stand >0 for «$route», got dist $dr, stand $sr"; return 1; }
  "$vite" preview "$W/app" --outDir "$W/dist" --host 127.0.0.1 --port 4174 --strictPort >/tmp/vite-preview.log 2>&1 &
  pids+=($!)
  "$vite" preview "$W/app" --outDir "$W/stand" --host 127.0.0.1 --port 5174 --strictPort >/tmp/vite-preview-stand.log 2>&1 &
  pids+=($!)
  wait_up 4174 || { tail -n 20 /tmp/vite-preview.log >&2; fail "vite preview did not answer on :4174"; return 1; }
  wait_up 5174 || { tail -n 20 /tmp/vite-preview-stand.log >&2; fail "vite preview did not answer on :5174"; return 1; }
  export PREVIEW_URL=http://127.0.0.1:4174 DEV_URL=http://127.0.0.1:5174
  if [ -n "${ND4_COMPARE:-}" ]; then
    (cd "$T/scripts/design" && WALK_ONLY="$legs" SHOTS_DIR="$SHOTS" node back-walk.mjs)
    walk_rc=$?
  else
    legs_apart "$legs"
    walk_rc=$?
  fi
  for p in "${pids[@]}"; do kill "$p" 2>/dev/null; done
  for p in "${pids[@]}"; do wait "$p" 2>/dev/null; done
  pids=()
  [ "$walk_rc" -le 1 ] || { fail "back-walk rc=$walk_rc (ads=$ads)"; return 1; }
  return 0
}

ads_pass() { # AD legs: pass 2 with ND4_ADS=1, sets r2 of build_and_walk; without it the legs are said to be skipped and r2 is 0
  local id
  if [ "${ND4_ADS:-}" = 1 ]; then walk_pass 1 "$1" || return 1; r2=$walk_rc; return 0; fi
  for id in ${1//,/ }; do echo "leg: $id skipped (ads are a branch of their own)"; done
  r2=0
}

build_and_walk() {
  mkdir -p "$W/app" "$W/depth/ink" "$W/web/src/geo" "$T/scripts/design" "$T/docs/newdesign4" "$T/app/src/nd4" || return 1
  tar -C /src/app --exclude=node_modules -cf - . | tar -C "$W/app" -xf - || { fail "copy of app/"; return 1; }
  cp -r /src/depth/core /src/depth/web-platform "$W/depth/" || { fail "copy of depth/core, depth/web-platform"; return 1; }
  cp -r /src/depth/ink/locales "$W/depth/ink/" || { fail "copy of depth/ink/locales"; return 1; }
  cp /src/depth/package.json /src/depth/package-lock.json "$W/depth/" || { fail "copy of depth/package*.json"; return 1; }
  cp -r /src/web/src/locales "$W/web/src/" || { fail "copy of web/src/locales"; return 1; }
  cp /src/web/src/geo/cities.json "$W/web/src/geo/" || { fail "copy of web/src/geo/cities.json"; return 1; }
  # walk layout (as scripts/back-walk.sh:66 mounts /tests, /docs/newdesign4/inventory.csv, /app/src/nd4/raw), under /tmp because / is not writable
  cp /src/design/back-walk.mjs /src/design/shoot-nd4.mjs "$T/scripts/design/" || { fail "copy of the walk scripts"; return 1; }
  cp /src/newdesign4/inventory.csv "$T/docs/newdesign4/" || { fail "copy of inventory.csv"; return 1; }
  cp -r /src/app/src/nd4/raw "$T/app/src/nd4/" || { fail "copy of app/src/nd4/raw"; return 1; }

  export npm_config_cache=/tmp/npm
  npm ci --no-audit --no-fund --prefix "$W/depth" >/tmp/npm-depth.log 2>&1 || { tail -n 20 /tmp/npm-depth.log >&2; fail "npm ci in depth/"; return 1; }
  npm ci --no-audit --no-fund --prefix "$W/app" >/tmp/npm-app.log 2>&1 || { tail -n 20 /tmp/npm-app.log >&2; fail "npm ci in app/"; return 1; }
  # back-walk.mjs imports @playwright/test: ESM looks for node_modules upward from the file; the browsers are the image's (/ms-playwright)
  npm install --no-audit --no-fund --no-save --prefix "$T/scripts/design" @playwright/test@1.49.1 >/tmp/npm-pw.log 2>&1 \
    || { tail -n 20 /tmp/npm-pw.log >&2; fail "npm install @playwright/test"; return 1; }

  # Two passes, as scripts/back-walk.sh is run: the ad flag is off by default (app/src/shell/ads.ts) and with it on an
  # ad-box covers Me's buttons (11.12 10:43: data-nd4="ad-box" intercepted the click on me-name, back-walk.mjs:1281).
  # Pass 1: every leg but AD/AD2 on builds without ads; pass 2: AD,AD2 (back-walk.mjs:1501, 2353: «VITE_ADS=1 build»).
  # Each pass builds dist (:4174) and the stand build VITE_STAND=1 (:5174, DEV_LEGS back-walk.mjs:71).
  local legs
  legs=$(grep -o '^  if (only("[^"]*"))' "$T/scripts/design/back-walk.mjs" | sed 's/.*only("\([^"]*\)").*/\1/' | grep -v -x -e AD -e AD2 | sort -u | paste -sd, -)
  [ -n "$legs" ] || { fail "no legs read from back-walk.mjs"; return 1; }
  local r1 r2
  # ND4_ONLY=G12,FH (passed with -e): a narrow run of those legs, not for the gate. Like the full run: legs but AD/AD2 in
  # pass 1 (no ads), AD/AD2 in pass 2 (VITE_ADS=1, a separate back-walk process: its ad-chat-ended overwrites chat-390).
  # Only AD legs: pass 1 is skipped (r1=0); no AD legs: pass 2 is skipped (r2=0).
  if [ -n "${ND4_ONLY:-}" ]; then
    local only_plain="" only_ad="" leg_one
    local -a only_arr
    IFS=, read -r -a only_arr <<< "$ND4_ONLY"
    for leg_one in "${only_arr[@]}"; do
      case "$leg_one" in
        "") ;;
        AD|AD2) only_ad="${only_ad:+$only_ad,}$leg_one" ;;
        *) only_plain="${only_plain:+$only_plain,}$leg_one" ;;
      esac
    done
    r1=0; r2=0
    if [ -n "$only_plain" ]; then walk_pass "" "$only_plain" || return 1; r1=$walk_rc; fi
    if [ -n "$only_ad" ]; then ads_pass "$only_ad" || return 1; fi
  else
    walk_pass "" "$legs" || return 1; r1=$walk_rc
    ads_pass "AD,AD2" || return 1
  fi
  echo "app-nd4-pairs: pass 1 (no ads) walk_rc=$r1; pass 2 (AD,AD2, VITE_ADS=1) $([ "${ND4_ADS:-}" = 1 ] && echo "walk_rc=$r2" || echo "not run (ND4_ADS)")" >&2
  walk_rc=$(( r1 > r2 ? r1 : r2 ))
  # a walk that crashed before its first screen exits 1 (an uncaught error) and leaves no shot: then there is nothing to
  # score and the gate would see pairs=0 (11.12, daf1ed00: ENOENT inventory.csv, gate rc=0) — that is a spoiled run
  [ -n "${ND4_COMPARE:-}" ] || return 0
  local n; n=$(find "$SHOTS" -maxdepth 1 -name '*.png' | wc -l)
  [ "$n" -gt 0 ] || { fail "back-walk left no shot (walk_rc=$walk_rc)"; return 1; }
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

if [ "$rc" != 2 ] && [ -n "${ND4_COMPARE:-}" ]; then
  if ! pip_pillow; then
    fail "pip install pillow"
  else
    # leg TH's own check frames (th-<pick>-<w>, th-open-<page>-<w>; back-walk.mjs:1271, 1286) are not archive screens:
    # only they leave the compare; any other unknown id still fails nd4-compare (its inventory guard)
    mkdir -p /out/th && find "$SHOTS" -maxdepth 1 -name 'th-*.png' -exec mv -t /out/th {} +
    echo "app-nd4-pairs: TH check frames kept out of the compare: $(find /out/th -name '*.png' | wc -l)" >&2
    PYTHONPATH=/tmp/py python3 /src/design/nd4-compare.py --shots "$SHOTS" --out "$CMP" \
      --mockups /src/newdesign4/kit/sosed-design-2026-10-29/png --inventory /src/newdesign4/inventory.csv >/out/compare.log 2>&1
    crc=$?
    tail -n 5 /out/compare.log >&2
    if [ "$crc" != 0 ]; then
      fail "nd4-compare rc=$crc"
    else
      python3 /src/design/nd4-pairs-gate.py --report "$CMP/report.csv" --reasons /src/newdesign4/pairs-over-15.tsv \
        --brief /src/newdesign4/BRIEF_REWORK_EN.md --compare-log /out/compare.log \
        --inventory /src/newdesign4/inventory.csv --excluded /src/newdesign4/pairs-excluded.tsv \
        --seen "$SHOTS/seen.tsv" --screen-ok /src/newdesign4/pairs-screen-ok.tsv >/out/gate.log 2>&1
      rc=$?
      cat /out/gate.log
      gate_line=$(grep '^nd4-pairs:' /out/gate.log | tail -n 1)
    fi
  fi
fi

# fingerprint of this run: hashes of the report, the compare log and the inputs (same inputs hash as on the host:
# python3 scripts/design/nd4-pairs-gate.py --print-inputs-hash); the full compare.log rides between the markers
if [ -f "$CMP/report.csv" ]; then
  echo "nd4-run: report_sha256=$(sha256sum "$CMP/report.csv" | cut -d' ' -f1) compare_sha256=$(sha256sum /out/compare.log 2>/dev/null | cut -d' ' -f1) inputs=$(python3 /src/design/nd4-pairs-gate.py --print-inputs-hash --container-roots 2>&1 | tail -n 1) seen=$(sha256sum "$SHOTS/seen.tsv" 2>/dev/null | cut -d' ' -f1 | grep . || echo missing)"
  echo "=====ND4-COMPARE-BEGIN====="
  cat /out/compare.log 2>/dev/null
  echo "=====ND4-COMPARE-END====="
fi

mkdir -p /out/tar
cp "$CMP/report.csv" /out/tar/ 2>/dev/null
cp "$SHOTS/seen.tsv" /out/tar/ 2>/dev/null
# ND4_KEEP='chess-over-820 feed-hidden-820' (passed with -e): the side-by-side PNGs (archive | shot) of those pairs ride along in the tar
for k in ${ND4_KEEP:-}; do cp "$CMP/$k.png" /out/tar/ 2>/dev/null; done
echo "=====ND4-PAIRS-TAR-BEGIN====="
tar -C /out/tar -czf - . | base64 -w 0
echo
echo "=====ND4-PAIRS-TAR-END====="
[ -f "$CMP/report.csv" ] && sed 's/^/report: /' "$CMP/report.csv"
[ "$walk_rc" = 1 ] && [ "$rc" -lt 1 ] && rc=1
echo "${gate_line:-nd4-pairs: rc=$rc (no gate line)} walk_rc=$walk_rc"
exit "$rc"
