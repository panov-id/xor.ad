#!/bin/bash
# T-012.0: checks the goal of T-012 on the designer copies (RU and EN) of the brief. Red before the brief edits, green after.
# Contract for the T-012.1 edit (use exactly these words, in both languages):
#   item "Экраны 128–145" / "Screens 128–145": RU «как в приложении» + «архива»; EN «as in the app» + «archive's»
#   item "Экран 138" / "Screen 138": RU «не переедет» + «история»; EN «won't move» + «history»
# Gone phrases: RU подтверждено 29.11 | отменил | не спор | — решает дизайнер | уточним | 834 | один слот
#               EN confirmed 29.11 | cancelled | not disputed, not a dispute | — the designer decides | to be settled | 834 | one slot
# («рекламного слота» / «ad slot» stay: only the whole phrase «один слот» / «one slot» is checked.)
set -u
set -o pipefail
HERE="$(dirname "${BASH_SOURCE[0]}")"
ROOT="$(cd "$HERE/../.." && pwd)"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
fail=0
for L in RU EN; do
  python3 -I "$ROOT/scripts/designer-pack/designer-copy.py" "$ROOT/docs/newdesign4/BRIEF_REWORK_$L.md" "$T/copy_$L.md" >/dev/null || { echo "$L: designer-copy failed"; fail=$((fail+1)); }
done
gone() { # lang phrase
  local f="$T/copy_$1.md" n
  n=$(grep -c -F -- "$2" "$f")
  if [ "$n" -gt 0 ]; then
    grep -n -F -- "$2" "$f" | while IFS= read -r line; do s="${line#*:}"; echo "$1: phrase «$2» still there, copy line ${line%%:*}: ${s:0:80}"; done
    fail=$((fail+n))
  fi
}
need() { # lang item-prefix phrase
  local f="$T/copy_$1.md" item
  item=$(grep -m1 -F -- "$2" "$f")
  if [ -z "$item" ]; then echo "$1: item «$2» not found"; fail=$((fail+1)); return; fi
  if [ "$(printf '%s\n' "$item" | grep -c -F -- "$3")" -eq 0 ]; then echo "$1: item «$2» lacks «$3»"; fail=$((fail+1)); fi
}
for p in "подтверждено 29.11" "отменил" "не спор" "— решает дизайнер" "уточним" "834" "один слот"; do gone RU "$p"; done
for p in "confirmed 29.11" "cancelled" "not disputed" "not a dispute" "— the designer decides" "to be settled" "834" "one slot"; do gone EN "$p"; done
for p in "как в приложении" "архива"; do need RU "**Владелец 29.11.** Экраны 128–145" "$p"; done
for p in "as in the app" "archive's"; do need EN "**Owner 29.11.** Screens 128–145" "$p"; done
for p in "не переедет" "история"; do need RU "**Владелец 29.11.** Экран 138" "$p"; done
for p in "won't move" "history"; do need EN "**Owner 29.11.** Screen 138" "$p"; done
if [ "$fail" -eq 0 ]; then echo "read-fixes: OK"; exit 0; fi
echo "read-fixes: FAIL $fail"; exit 1
