#!/usr/bin/env bash
# Verify: clean copy of the repo without the 70 target files -> build.py -> byte-compare with the repo.
# Usage: verify.sh [--mutant] [--extra-probe]
set -u
HERE="$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")"
REPO="$(git -C "$HERE" rev-parse --show-toplevel)" || exit 2
PROJ=docs/design/canvas/project
MUTANT=0; EXTRA=0
for a in "$@"; do
  case "$a" in --mutant) MUTANT=1;; --extra-probe) EXTRA=1;; *) echo "unknown arg: $a" >&2; exit 2;; esac
done

NAMES=()
for k in phone tablet laptop; do NAMES+=("kit-nav-$k"); done
W=(360 430 600 819 1000 1440 1920 2560)
for k in feed me table; do for w in "${W[@]}"; do NAMES+=("widths-$k-$w"); done; done
NAMES+=("widths-table-1440x720" "widths-table-820x1366")
for k in table chat wait; do for d in phone tablet laptop; do NAMES+=("nav-sub-$k-$d"); done; done
NAMES+=(map-labels map-scale-300m map-scale-1km map-scale-3km map-scale-10km)
for k in title button caption; do for w in 390 820 1440; do NAMES+=("wrap-$k-$w"); done; done
for n in 001 002 017 018 031 032 079 080 108 109 125 126 148 149 160 161 261 262; do NAMES+=("nr-$n"); done
if [ "${#NAMES[@]}" -ne 70 ]; then echo "verify: internal error, target list has ${#NAMES[@]} names, not 70" >&2; exit 2; fi

C="$(mktemp -d)"; T="$(mktemp -d)"
trap 'rm -rf "$C" "$T"' EXIT

# Copy only what the build needs: .env* files are skipped (the sandbox forbids reading them,
# and the build must not depend on them); the 70 target files are left out.
PAT="$(printf '%s|' "${NAMES[@]}")"; PAT="${PAT%|}"
git -C "$REPO" ls-files -z --cached --others --exclude-standard \
  | grep -zvE '(^|/)\.env' \
  | grep -zvE "^$PROJ/($PAT)\.dc\.html$" \
  | tar -C "$REPO" --null -T - -cf - 2>/dev/null | tar -C "$C" -xf - 2>/dev/null

ERR=()
python3 -I -B "$C/scripts/design-canvas/gen/build.py" "$T" >"$T.log" 2>&1
rc=$?
if [ "$rc" -ne 0 ]; then
  ERR+=("build.py rc=$rc: $(tail -n 3 "$T.log" | tr '\n' ' ')")
fi
rm -f "$T.log"

[ "$EXTRA" = 1 ] && : >"$T/zz-extra-probe.dc.html"

if [ "$MUTANT" = 1 ]; then
  M="$(ls "$T" 2>/dev/null | grep '\.dc\.html$' | head -n 1)"
  if [ -z "$M" ]; then echo "mutant: no built file to corrupt (nothing built)"; exit 1; fi
  printf 'X' | dd of="$T/$M" bs=1 seek=0 count=1 conv=notrunc 2>/dev/null
fi

compare() {
  local n f built=0
  for f in "$T"/*; do [ -e "$f" ] && built=$((built+1)); done
  for n in "${NAMES[@]}"; do
    if [ ! -f "$T/$n.dc.html" ]; then ERR+=("missing $n.dc.html"); continue; fi
    cmp -s "$T/$n.dc.html" "$REPO/$PROJ/$n.dc.html" || ERR+=("differs $n.dc.html")
  done
  for f in "$T"/*; do
    [ -e "$f" ] || continue
    n="$(basename "$f")"; n="${n%.dc.html}"
    local known=0 x
    for x in "${NAMES[@]}"; do [ "$x" = "$n" ] && { known=1; break; }; done
    [ "$known" = 1 ] && [[ "$f" == *.dc.html ]] || ERR+=("extra $(basename "$f")")
  done
  local cnt; cnt=$(ls "$T" 2>/dev/null | grep -c '\.dc\.html$')
  [ "$cnt" -eq 70 ] || ERR+=("count: built $cnt .dc.html, expected 70")
}
compare

if [ "$MUTANT" = 1 ]; then
  if printf '%s\n' "${ERR[@]}" | grep -q "^differs $M$"; then echo "mutant: caught ($M)"; exit 0; fi
  echo "mutant: NOT caught ($M)"; exit 1
fi

if [ "${#ERR[@]}" -eq 0 ]; then echo "verify: OK 70 files"; exit 0; fi
printf '%s\n' "${ERR[@]}"
echo "verify: FAIL (${#ERR[@]} errors)"
exit 1
