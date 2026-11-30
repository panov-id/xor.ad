#!/usr/bin/env python3
"""Check of the "widths" page of a Design canvas stored in <root>/project/.

Usage: widths-check.py <root> [--cases]
"""
import argparse
import html
import importlib.util
import json
import os
import re
import shutil
import sys
import tempfile
from pathlib import Path

_spec = importlib.util.spec_from_file_location("dc_check", Path(__file__).resolve().parent / "check.py")
dc_check = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(dc_check)

PAGE = "widths"
SCREENS = ("feed", "table", "me")
WIDTHS = (360, 430, 600, 819, 1000, 1440, 1920, 2560)
RULES = "widths-rules.dc.html"
RULE_LINES = ("Точки перелома", "Тянется", "Фиксировано", "Высота")
NAME_DIM = re.compile(r"-(\d+)(?:x(\d+))?\.dc\.html$")


def expected_paths():
    paths = [RULES]
    paths += [f"widths-{s}-{w}.dc.html" for s in SCREENS for w in WIDTHS]
    paths += ["widths-table-1440x720.dc.html", "widths-table-820x1366.dc.html"]
    return paths


def check(root):
    """Returns (errors, board_count)."""
    errs = []
    proj = Path(root) / "project"
    cj = proj / "canvas.json"
    if not cj.is_file():
        return ["canvas.json: no project/canvas.json"], 0
    try:
        c = json.loads(cj.read_text(encoding="utf-8"))
    except Exception as e:
        return [f"canvas.json: invalid JSON ({e})"], 0
    boards = c.get("boards") if isinstance(c, dict) and isinstance(c.get("boards"), dict) else {}
    paths = expected_paths()
    for p in paths:
        b = boards.get(p)
        if b is None:
            errs.append(f"{p}: not in canvas.json boards")
            continue
        if not isinstance(b, dict):
            errs.append(f"{p}: board is not an object")
            continue
        if b.get("page") != PAGE:
            errs.append(f"{p}: page is {b.get('page')!r}, need {PAGE!r}")
        m = NAME_DIM.search(p)
        if m:
            W = int(m.group(1))
            if b.get("w") != W:
                errs.append(f"{p}: w={b.get('w')!r} but name says {W}")
            if m.group(2) is not None and b.get("h") != int(m.group(2)):
                errs.append(f"{p}: h={b.get('h')!r} but name says {int(m.group(2))}")
    for p, b in boards.items():
        if isinstance(b, dict) and b.get("page") == PAGE and "expand" in b:
            errs.append(f"{p}: board has key expand ({b['expand']!r})")
    for p in paths:
        f = proj / p
        if not f.is_file():
            errs.append(f"{p}: no file")
            continue
        t = f.read_text(encoding="utf-8")
        if "expand" in t:
            errs.append(f"{p}: file contains 'expand'")
        b = boards.get(p)
        m = dc_check.PROPS.search(t)
        if not m:
            errs.append(f"{p}: no data-props")
        else:
            try:
                props = json.loads(html.unescape(m.group(1)))
                pv = props.get("$preview") if isinstance(props, dict) else None
                if not isinstance(pv, dict):
                    errs.append(f"{p}: data-props has no $preview")
                elif isinstance(b, dict) and (pv.get("width"), pv.get("height")) != (b.get("w"), b.get("h")):
                    errs.append(f"{p}: $preview {pv.get('width')}x{pv.get('height')} "
                                f"!= board {b.get('w')}x{b.get('h')}")
            except Exception as e:
                errs.append(f"{p}: data-props is not valid JSON ({e})")
        if p == RULES:
            for line in RULE_LINES:
                if line not in t:
                    errs.append(f"{p}: no rule line {line!r}")
    return errs, len(paths)


def report(errs, n):
    for e in errs:
        print(e)
    if errs:
        print(f"widths: {len(errs)} error(s)")
        return 1
    print(f"widths: OK {n} boards")
    return 0


DOC = """<!doctype html>
<script src="./support.js"></script>
<x-dc><div>%BODY%</div></x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":%W%,"height":%H%}}'>
class Component extends DCLogic {}
</script>
"""


def make(root, mutate=None):
    proj = Path(root) / "project"
    proj.mkdir(parents=True)
    boards, files = {}, {}
    for i, p in enumerate(expected_paths()):
        m = NAME_DIM.search(p)
        if m:
            w = int(m.group(1))
            h = int(m.group(2)) if m.group(2) else 800
        else:
            w, h = 800, 600
        boards[p] = {"x": 0, "y": i * 1000, "w": w, "h": h, "page": PAGE}
        body = " ".join(RULE_LINES) if p == RULES else "x"
        files[p] = DOC.replace("%BODY%", body).replace("%W%", str(w)).replace("%H%", str(h))
    canvas = {"v": 3, "pages": [{"id": PAGE, "name": "W"}, {"id": "other", "name": "O"}],
              "boards": boards, "order": list(boards)}
    if mutate:
        mutate(canvas, files)
    (proj / "canvas.json").write_text(json.dumps(canvas), encoding="utf-8")
    for n, t in files.items():
        if t is not None:
            (proj / n).write_text(t, encoding="utf-8")


def cases():
    base = os.environ.get("TMPDIR") or tempfile.gettempdir()
    tmp = tempfile.mkdtemp(prefix="widths-cases-", dir=base)
    A = "widths-feed-360.dc.html"
    B = "widths-table-820x1366.dc.html"

    def m_nopath(c, f): del c["boards"][A]; c["order"].remove(A)
    def m_page(c, f): c["boards"][A]["page"] = "other"
    def m_w(c, f): c["boards"][A]["w"] = 361
    def m_h(c, f): c["boards"][B]["h"] = 1367
    def m_expand(c, f): c["boards"][A]["expand"] = "fill"
    def m_expand_file(c, f): f[A] = f[A].replace("<div>", '<div data-x="expand">')
    def m_rule(c, f): f[RULES] = f[RULES].replace("Тянется", "")
    def m_preview(c, f): f[A] = f[A].replace('"width":360', '"width":361')
    def m_nofile(c, f): f[A] = None

    table = [
        ("green", None, None),
        ("path missing in canvas.json", m_nopath, f"{A}: not in canvas.json boards"),
        ("path on another page", m_page, f"{A}: page is 'other'"),
        ("w != name", m_w, f"{A}: w=361 but name says 360"),
        ("h != NxM", m_h, f"{B}: h=1367 but name says 1366"),
        ("expand on board", m_expand, f"{A}: board has key expand"),
        ("expand in file", m_expand_file, f"{A}: file contains 'expand'"),
        ("rule line missing", m_rule, "no rule line 'Тянется'"),
        ("$preview != w x h", m_preview, f"{A}: $preview 361x800 != board 360x800"),
        ("file missing", m_nofile, f"{A}: no file"),
    ]
    ok = 0
    for i, (name, mut, want) in enumerate(table):
        root = Path(tmp) / f"c{i}"
        make(root, mut)
        errs, n = check(root)
        hit = [e for e in errs if want and want in e]
        passed = (not errs and n == 27) if want is None else bool(hit)
        ok += passed
        shown = "OK" if want is None and passed else "; ".join(errs) or "no error raised"
        print(f"{'PASS' if passed else 'FAIL'} {name}: {shown}"
              + ("" if passed else f" (expected: {want or 'no errors, 27 boards'})"))
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"cases: {ok} of {len(table)}")
    return 0 if ok == len(table) else 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("root")
    ap.add_argument("--cases", action="store_true")
    a = ap.parse_args()
    if a.cases:
        return cases()
    return report(*check(a.root))


if __name__ == "__main__":
    sys.exit(main())
