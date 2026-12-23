#!/usr/bin/env bash
# One leg of .github/workflows/app-design.yml: ci-walk.sh <app|node> <absolute work dir>
# Runs the walk with plain docker compose, unpacks its frames and report into <work dir>/shots/<leg>, and ends with rc 1
# when the walk ended with rc != 0 or left no archive. The unpack always runs: a broken walk still leaves its evidence.
# Without the rc a screen that did not open is only missing from the report, and check-design-baseline.py calls its
# violations GONE, which is green (T-082.5b).
set -uo pipefail
root="$(dirname -- "$(dirname -- "$(dirname -- "$(realpath -- "$0")")")")"
leg="${1:-}"
work="${2:-}"
case "$leg" in
  app) args=(app-shots walk); kind=APP-SHOTS ;;
  node) args=(app-walk-lost t082); kind=APP-WALK-LOST ;;
  *) echo "usage: ci-walk.sh <app|node> <absolute work dir>" >&2; exit 2 ;;
esac
case "$work" in /*) ;; *) echo "ci-walk: the work dir must be absolute" >&2; exit 2 ;; esac
mkdir -p "$work/out" "$work/shots/$leg" || exit 2
log="$work/out/$leg.txt"

rc=0
docker compose -f "$root/tests.compose.yml" run --rm -T "${args[@]}" > "$log" || rc=$?
grep -aE "FAIL|NOT-REACHED|png=[0-9]+" "$log" | cut -c1-300 | tail -n 40
bad=0
python3 "$root/scripts/design-canvas/shots-unpack.py" "$log" "$work/shots/$leg" "$kind" || bad=1
if [ "$rc" != 0 ]; then
  echo "ci-walk: RED, the $leg walk ended with rc=$rc"
  bad=1
fi
[ "$bad" = 0 ] && echo "ci-walk: green, the $leg walk ended with rc=0"
exit "$bad"
