#!/usr/bin/env bash
# Rehearsal of the hand-over to the designer, from scratch: pack.py -> unzip -> open every layout offline -> render a sample.
# RUN OUTSIDE THE SANDBOX, on the host with docker:  bash <repo>/scripts/designer-pack/rehearse-host.sh
# Inputs (outside the repo): LAYOUTS (default ~/xor-pack/layouts3), OURS (default ~/xor-pack/ours3). SHARD (default 0/28 =
# every 28th of the sorted layouts, 31 of 849) must give >= 30 renders. Exit 0 clean, 1 a fail, 2 spoiled run.
set -uo pipefail
echo "rehearse-host: run this OUTSIDE the sandbox (needs docker and ~/xor-pack); in the sandbox it only fails."
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LAYOUTS="${LAYOUTS:-$HOME/xor-pack/layouts3}"; OURS="${OURS:-$HOME/xor-pack/ours3}"
SHARD="${SHARD:-0/28}"; MINSHOTS=30
PW_IMAGE="${PW_IMAGE:-mcr.microsoft.com/playwright:v1.55.0-noble}"
spoiled() { echo "rehearse-host: SPOILED ($1)"; exit 2; }
[ -d "$LAYOUTS" ] || spoiled "no layouts dir $LAYOUTS"
[ -d "$OURS" ] || spoiled "no ours dir $OURS"
command -v docker >/dev/null || spoiled "docker not found"
work="$(mktemp -d "${TMPDIR:-/tmp}/rehearse.XXXXXX")" || spoiled "mktemp failed"
chmod 777 "$work"; trap 'rm -rf "$work"' EXIT
mkdir "$work/pack" "$work/shots"; chmod 777 "$work/pack" "$work/shots"
uidgid="$(id -u):$(id -g)"

# 1. pack from scratch
python3 -I -B "$here/pack.py" "$LAYOUTS" "$OURS" "$work/designer.zip" | tee "$work/pack.log"
prc=${PIPESTATUS[0]}
[ "$prc" -eq 0 ] || { [ "$prc" -eq 1 ] && { echo "rehearse-host: FAIL pack.py refused (rc 1)"; exit 1; }; spoiled "pack.py rc=$prc"; }
nfiles="$(sed -n 's/^packed \([0-9]*\) files.*/\1/p' "$work/pack.log")"
[ -n "$nfiles" ] || spoiled "no 'packed N files' line from pack.py"

# 2. unzip in docker, same as offline-open.sh
docker run --rm --init --cpus=2 --network none -u "$uidgid" -v "$work/designer.zip":/in/pack.zip:ro -v "$work/pack":/out \
  alpine:3 unzip -q /in/pack.zip -d /out || spoiled "unzip failed"
[ -f "$work/pack/sosed-designer-pack/INDEX.md" ] || spoiled "no INDEX.md after unzip"
nzip="$(find "$work/pack" -type f | wc -l)"
[ "$nzip" -eq "$nfiles" ] || spoiled "pack.py says $nfiles files, unzip gave $nzip"

# 3. open every page offline
timeout 900 docker run --rm --init --cpus=2 --network none -u "$uidgid" -e HOME=/tmp \
  -v "$here/offline-open.mjs":/tests/offline-open.mjs:ro -v "$work/pack":/out:ro -w /tests --entrypoint node \
  panel-tests-runner:latest offline-open.mjs /out/sosed-designer-pack | tee "$work/open.log"
orc=${PIPESTATUS[0]}
[ "$orc" -le 1 ] || spoiled "offline-open rc=$orc"
summary="$(grep '^offline-open: pages' "$work/open.log")"
[ -n "$summary" ] || spoiled "no offline-open summary line"
pages="$(sed -n 's/^offline-open: pages \([0-9]*\),.*/\1/p' "$work/open.log")"
broken="$(sed -n 's/.*broken \([0-9]*\),.*/\1/p' "$work/open.log")"

# 4. render the sample (1 chrome, real clock, animation wait 1000 ms)
timeout 1200 docker run --rm --init --cpus=2 --network none --ipc=host -u "$uidgid" -e HOME=/tmp \
  -v "$here/render-layouts.mjs":/r.mjs:ro -v "$work/pack/sosed-designer-pack/layouts":/l:ro -v "$work/shots":/o \
  --entrypoint node "$PW_IMAGE" /r.mjs /l /o 1000 1 "$SHARD" | tee "$work/render.log"
rrc=${PIPESTATUS[0]}
[ "$rrc" -le 1 ] || spoiled "render rc=$rrc (image $PW_IMAGE missing?)"
rline="$(grep '^shot ' "$work/render.log" | tail -1)"
[ -n "$rline" ] || spoiled "no 'shot N of N' line from render"
shot="$(echo "$rline" | awk '{print $2}')"; of="$(echo "$rline" | awk '{print $4}')"

echo "rehearse-host: zip files $nfiles, pages opened $pages, broken $broken, render $shot of $of (shard $SHARD)"
[ "$orc" -eq 0 ] && [ "$rrc" -eq 0 ] && [ "$shot" = "$of" ] && [ "${of:-0}" -ge "$MINSHOTS" ] && { echo "rehearse-host: CLEAN"; exit 0; }
echo "rehearse-host: FAIL (open rc=$orc, render rc=$rrc, sample $of, need >= $MINSHOTS)"; exit 1
