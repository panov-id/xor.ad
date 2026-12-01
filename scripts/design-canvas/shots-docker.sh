#!/usr/bin/env bash
# Снимки листов Design-холста в одноразовом контейнере Playwright.
# Запуск владельцем: bash /abs/path/scripts/design-canvas/shots-docker.sh [<каталог вывода>] [--one <лист.dc.html>]
set -euo pipefail

SELF="$(readlink -f "${BASH_SOURCE[0]}")"
ROOT="$(dirname "$(dirname "$(dirname "$SELF")")")"
IMAGE="mcr.microsoft.com/playwright:v1.49.1-noble"
PROJECT="$ROOT/docs/design/canvas/project"
SUPPORT="$ROOT/testing/screenshots/t028-runtime/support.js"
MJS="$ROOT/scripts/design-canvas/shots.mjs"

OUT="$ROOT/testing/screenshots/t028-canvas"
ONE=()
while [ $# -gt 0 ]; do
  case "$1" in
    --one) [ $# -ge 2 ] || { echo "--one требует имя листа" >&2; exit 2; }; ONE=(--one "$2"); shift 2 ;;
    *) OUT="$1"; shift ;;
  esac
done
case "$OUT" in /*) ;; *) echo "каталог вывода должен быть абсолютным: $OUT" >&2; exit 2 ;; esac

for f in "$PROJECT/canvas.json" "$SUPPORT" "$MJS"; do
  [ -f "$f" ] || { echo "нет файла: $f" >&2; exit 1; }
done

mkdir -p "$OUT"
rc=0
docker run --rm -u 1000:1000 -e HOME=/tmp --tmpfs /tmp \
  -v "$PROJECT:/work/project:ro" \
  -v "$SUPPORT:/work/support.js:ro" \
  -v "$MJS:/work/shots.mjs:ro" \
  -v "$OUT:/out" \
  "$IMAGE" node /work/shots.mjs "${ONE[@]}" || rc=$?

(
  shopt -s nullglob
  files=("$OUT"/*.png)
  if [ "${#files[@]}" -gt 0 ]; then sha256sum "${files[@]}" > "$OUT/shots.sha256"; else : > "$OUT/shots.sha256"; fi
)

if [ "${#ONE[@]}" -gt 0 ]; then M=1; else M=$(find "$PROJECT" -maxdepth 1 -name '*.dc.html' | wc -l); fi
N=$(find "$OUT" -maxdepth 1 -name '*.png' | wc -l)
echo "снимков $N из $M (контейнер rc=$rc), сумма: $OUT/shots.sha256"
exit "$rc"
