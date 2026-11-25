#!/usr/bin/env bash
# Rehearse the designer's side: unpack the ZIP into an empty folder and open every layout, all in Docker
# with --network none (TASK_EN.md:16). offline-open.sh <pack.zip>. Exit 0 clean, 1 a fail, 2 spoiled run.
set -uo pipefail
zip="$(realpath "${1:?usage: offline-open.sh <pack.zip>}")"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
out="$(mktemp -d "${TMPDIR:-/tmp}/offline-open.XXXX")"; chmod 777 "$out"
trap 'rm -rf "$out"' EXIT
docker run --rm --init --cpus=2 --network none -u "$(id -u):$(id -g)" -v "$zip":/in/pack.zip:ro -v "$out":/out \
  alpine:3 unzip -q /in/pack.zip -d /out || { echo "offline-open: SPOILED (unzip failed)"; exit 2; }
[ -f "$out/sosed-designer-pack/INDEX.md" ] || { echo "offline-open: SPOILED (no INDEX.md after unzip)"; exit 2; }
docker run --rm --init --cpus=2 --network none -u "$(id -u):$(id -g)" -e HOME=/tmp \
  -v "$here/offline-open.mjs":/tests/offline-open.mjs:ro -v "$out":/out:ro -w /tests --entrypoint node \
  panel-tests-runner:latest offline-open.mjs /out/sosed-designer-pack
rc=$?
[ "$rc" -le 1 ] || { echo "offline-open: SPOILED (runner rc=$rc)"; exit 2; }
exit "$rc"
