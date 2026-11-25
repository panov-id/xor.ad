#!/usr/bin/env bash
# Cases for offline-open.sh: offline-open.cases.sh <clean pack.zip>. Plants one fault per copy of the ZIP:
# an outside request, a missing file inside the pack, a broken INDEX.md link; each must fail with its own line. Exit 0 all held.
set -uo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
zip="$(realpath "${1:?usage: offline-open.cases.sh <clean pack.zip>}")"
work="$(mktemp -d "${TMPDIR:-/tmp}/oo-cases.XXXX")"; trap 'rm -rf "$work"' EXIT
failed=0; total=0
plant() { # plant <name> <member suffix> <bytes to append>
  python3 -I -c '
import sys, zipfile
src, dst, suffix, add = sys.argv[1:5]
s = zipfile.ZipFile(src); d = zipfile.ZipFile(dst, "w")
for n in s.namelist():
    b = s.read(n)
    if n.endswith(suffix): b += add.encode()
    d.writestr(n, b)
d.close()' "$zip" "$work/$1.zip" "$2" "$3"
}
check() { # check <name> <zip> <want rc> <want text>
  total=$((total + 1))
  out="$(TMPDIR="$work" "$here/offline-open.sh" "$2" 2>&1)"; rc=$?
  if [ "$rc" != "$3" ] || ! grep -q -- "$4" <<<"$out"; then failed=$((failed + 1)); echo "FAIL $1 (rc $rc): $(tail -1 <<<"$out")"; fi
}
check "clean pack opens" "$zip" 0 "outside 0, missing 0"
plant outside "001-splash-lang-390.html" '<img src="http://x.example/a.png">'
check "outside request fails" "$work/outside.zip" 1 "requests outside the pack"
plant missing "001-splash-lang-390.html" '<img src="nope.png">'
check "missing file fails" "$work/missing.zip" 1 "missing files inside the pack"
plant escape "001-splash-lang-390.html" '<img src="file:///etc/hostname">'
check "file outside the pack fails" "$work/escape.zip" 1 "requests outside the pack"
plant uplink "INDEX.md" $'\n[x](../../etc/hostname)\n'
check "index link out of the pack fails" "$work/uplink.zip" 1 "index links broken"
plant badlink "INDEX.md" $'\n[x](layouts/no-such.html)\n'
check "broken index link fails" "$work/badlink.zip" 1 "index links broken"
python3 -I -c '
import sys, zipfile
s = zipfile.ZipFile(sys.argv[1]); d = zipfile.ZipFile(sys.argv[2], "w")
for n in s.namelist():
    if n.endswith("-390.html") and n.split("/")[-1].startswith("002-"): continue
    d.writestr(n, s.read(n))
d.close()' "$zip" "$work/short.zip"
check "pack short of a layout fails" "$work/short.zip" 1 "FAIL pages"
echo "$((total - failed)) of $total passed"
[ "$failed" = 0 ]
