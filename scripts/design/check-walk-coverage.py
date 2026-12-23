#!/usr/bin/env python3
"""T-082.1c: the walk covers every screen of the app, none left out.

usage: check-walk-coverage.py <dir of frames> [--root <repo root>]

Reads three things and compares them:
  app/src/router.ts            the keys of ROUTES (one per screen the shell can open)
  app/src/screens/**/*.tsx     every `data-state=` (not tests): `File.tsx:<value>` per string literal, `File.tsx:*`
                               when the value is not a literal (a variable: its values cannot be read by grep)
  docs/design/app-screen-map.csv   id, route, component, source, file_line, at, states
                               `at`: the ROUTES keys the id shows (`;`); `states`: the `File.tsx:<value>` tokens it shows (`;`)
and requires:
  1. every id of the map has 4 frames in the dir: <id>-<w>.png or node-<id>-<w>.png, w = 390/820/1440/1920;
  2. every ROUTES key is in the `at` of some id;
  3. every data-state token is in the `states` of some id;
  4. an `at` key that is not in ROUTES, a `states` token that is not in the code: stale map (listed).
Exit 1 and the list of what is missing, else 0.
"""
import csv
import re
import sys
from pathlib import Path

WIDTHS = (390, 820, 1440, 1920)


def routes_keys(root):
    text = (root / "app/src/router.ts").read_text(encoding="utf-8")
    m = re.search(r"export const ROUTES[^{]*\{(.*?)\n\};", text, re.S)
    if not m:
        raise SystemExit("check-walk-coverage: ROUTES not found in app/src/router.ts")
    keys = re.findall(r'^\s*"?([A-Za-z][\w-]*)"?\s*:\s*"[^"]*"\s*,', m.group(1), re.M)
    if not keys:
        raise SystemExit("check-walk-coverage: no keys read from ROUTES")
    return keys


def _leaves(expr):
    """the value positions of a JS expression: literals, or anything else (a variable)"""
    expr = expr.strip().replace("?.", ".")
    if " ?? " in expr:
        return [x for part in expr.split(" ?? ") for x in _leaves(part)]
    if " ? " in expr:
        _, rest = expr.split(" ? ", 1)
        a, b = (rest.split(" : ", 1) + [""])[:2]
        return _leaves(a) + (_leaves(b) if b else [])
    return [expr]


def state_tokens(root):
    out = {}
    for f in sorted((root / "app/src/screens").rglob("*.tsx")):
        if ".test." in f.name:
            continue
        for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            for m in re.finditer(r'data-state=(?:"([^"]*)"|\{([^}]*)\})', line):
                where = "%s:%d" % (f.relative_to(root), n)
                if m.group(1) is not None:
                    out.setdefault("%s:%s" % (f.name, m.group(1)), where)
                    continue
                for leaf in _leaves(m.group(2)):
                    lit = re.fullmatch(r'"([^"]*)"', leaf)
                    out.setdefault("%s:%s" % (f.name, lit.group(1) if lit else "*"), where)
    return out


def check(root, frames):
    errs = []
    with open(root / "docs/design/app-screen-map.csv", encoding="utf-8", newline="") as fh:
        rows = list(csv.DictReader(fh))
    ids = [r["id"] for r in rows]
    for i in sorted({x for x in ids if ids.count(x) > 1}):
        errs.append("id %s: two rows in app-screen-map.csv" % i)
    for r in rows:
        have = [w for w in WIDTHS if (frames / ("%s-%d.png" % (r["id"], w))).is_file() or (frames / ("node-%s-%d.png" % (r["id"], w))).is_file()]
        if len(have) != len(WIDTHS):
            errs.append("id %s: frames %s of %s" % (r["id"], ",".join(map(str, have)) or "none", "/".join(map(str, WIDTHS))))
    at = {k.strip() for r in rows for k in (r.get("at") or "").split(";") if k.strip()}
    routes = routes_keys(root)
    for k in routes:
        if k not in at:
            errs.append("route %s: no id of app-screen-map.csv (column at) shows it" % k)
    for k in sorted(at - set(routes)):
        errs.append("column at: %s is not a key of ROUTES" % k)
    states = {t.strip() for r in rows for t in (r.get("states") or "").split(";") if t.strip()}
    tokens = state_tokens(root)
    for t, where in sorted(tokens.items()):
        if t not in states:
            errs.append("data-state %s (%s): no id of app-screen-map.csv (column states) shows it" % (t, where))
    for t in sorted(states - set(tokens)):
        errs.append("column states: %s is not a data-state of the code" % t)
    return errs, len(rows), len(routes), len(tokens)


def main(argv):
    args = [a for a in argv[1:] if not a.startswith("--")]
    root = Path(__file__).resolve().parents[2]
    if "--root" in argv:
        root = Path(argv[argv.index("--root") + 1]).resolve()
        args = [a for a in args if a != str(root) and a != argv[argv.index("--root") + 1]]
    if len(args) != 1:
        print(__doc__)
        return 2
    errs, n_ids, n_routes, n_tokens = check(root, Path(args[0]))
    if errs:
        print("check-walk-coverage: RED, %d problem(s):" % len(errs))
        for e in errs:
            print("  - " + e)
        return 1
    print("check-walk-coverage: green, %d ids with 4 frames, %d routes, %d data-state values" % (n_ids, n_routes, n_tokens))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
