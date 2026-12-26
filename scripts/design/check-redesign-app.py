#!/usr/bin/env python3
"""T-090.1.1: is the redesign applied to the app (acceptance A4 and A5 of T-090).

usage: check-redesign-app.py rules <dir of frames> [--root <repo root>]
       check-redesign-app.py review <dir of frames> [--root <repo root>] [--sheets <dir of sheet frames>]

The screen ids are those of docs/design/app-screen-map.csv.
rules   report-app.json and report-node.json of the dir (records[]: id, w, violations, notes):
          every id has a record at 390, 820 and 1440; no violation beyond docs/design/audit-baseline.json
          (key: violation_key of check-design-baseline.py); no gap-y / spacing at 390/820/1440, baseline or
          excepted or not. For the rest the only exception is a line `<key>\\t<reason>` of docs/design/redesign-exceptions.tsv; a line without
          a reason or one that excuses nothing fails.
review  docs/design/redesign-review.csv (id,width,app_sha256,sheet_sha256,verdict,checked,by): exactly one row
          per id x 390/820/1440, the sha256 of the app's frame and of the sheet's frame, verdict pass, `checked`
          of 20+ characters not shared between ids, `by` filled in.
One line per finding, then `OK` or `FAIL: <n>`. rc 0 / 1; rc 2 on a wrong call.
"""
import csv
import hashlib
import importlib.util
import json
import re
import sys
from pathlib import Path

WIDTHS = (390, 820, 1440)
REPORTS = ("report-app.json", "report-node.json")
FORBIDDEN = ("gap-y", "spacing")
COLUMNS = ["id", "width", "app_sha256", "sheet_sha256", "verdict", "checked", "by"]
MIN_CHECKED = 20
USAGE = "usage: check-redesign-app.py rules|review <dir of frames> [--root <repo root>] [--sheets <dir>]"


def design_baseline():
    path = Path(__file__).resolve().with_name("check-design-baseline.py")
    spec = importlib.util.spec_from_file_location("check_design_baseline", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def screen_ids(root, fails):
    try:
        with open(root / "docs/design/app-screen-map.csv", encoding="utf-8", newline="") as f:
            ids = [r["id"] for r in csv.DictReader(f)]
    except (OSError, ValueError, KeyError) as ex:
        fails.append(f"cannot read docs/design/app-screen-map.csv: {ex}")
        return []
    if not ids:
        fails.append("no ids in docs/design/app-screen-map.csv")
    return ids


def read_exceptions(root, fails):
    path = root / "docs/design/redesign-exceptions.tsv"
    out = {}
    if not path.exists():
        return out
    for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip():
            continue
        key, _, reason = line.partition("\t")
        if not reason.strip():
            fails.append(f"exception without a reason (line {n}): {key}")
        elif key in out:
            fails.append(f"extra exception, the key is repeated (line {n}): {key}")
        else:
            out[key] = n
    return out


def check_rules(root, frames):
    fails = []
    ids = screen_ids(root, fails)
    cdb = design_baseline()
    seen, found = set(), {}  # (id, w); key -> (width, rule)
    for name in REPORTS:
        path = frames / name
        if not path.is_file():
            fails.append(f"no report: {name}")
            continue
        if not path.stat().st_size:
            fails.append(f"empty report: {name}")
            continue
        try:
            records = json.loads(path.read_text(encoding="utf-8"))["records"]
            if not records:
                fails.append(f"empty report: {name} has no records")
            for r in records:
                seen.add((r["id"], r["w"]))
                for v in r.get("violations", []) + r.get("notes", []):
                    found[cdb.violation_key(r["id"], r["w"], v)] = (r["w"], v.partition(" ")[0])
        except (OSError, ValueError, KeyError, TypeError, AttributeError) as ex:
            fails.append(f"cannot read the report {name}: {ex!r}")
    for i in ids:
        for w in WIDTHS:
            if (i, w) not in seen:
                fails.append(f"no record: {i} at {w}")
    try:
        base = set(json.loads((root / "docs/design/audit-baseline.json").read_text(encoding="utf-8"))["violations"])
    except (OSError, ValueError, KeyError, TypeError) as ex:
        fails.append(f"cannot read docs/design/audit-baseline.json: {ex!r}")
        base = None
    exceptions = read_exceptions(root, fails)
    used = set()
    for key, (w, rule) in sorted(found.items()):
        why = []
        if base is not None and key not in base:
            why.append("new violation")
        if rule in FORBIDDEN and w in WIDTHS:
            why.append(f"forbidden {rule}")
        if not why:
            continue
        if key in exceptions:
            used.add(key)
        if key not in exceptions or (rule in FORBIDDEN and w in WIDTHS):
            fails.append(f"{', '.join(why)}: {key}")
    for key, n in exceptions.items():
        if key not in used:
            fails.append(f"extra exception, nothing to excuse (line {n}): {key}")
    return fails


def check_review(root, frames, sheets):
    fails = []
    ids = screen_ids(root, fails)
    path = root / "docs/design/redesign-review.csv"
    try:
        with open(path, encoding="utf-8", newline="") as f:
            reader = csv.DictReader(f)
            header, rows = reader.fieldnames, list(reader)
    except (OSError, ValueError, csv.Error) as ex:
        return fails + [f"cannot read docs/design/redesign-review.csv: {ex}"]
    if header != COLUMNS:
        return fails + [f"wrong columns of redesign-review.csv: {header}, need {COLUMNS}"]

    by_pair = {}
    expected = {(i, str(w)) for i in ids for w in WIDTHS}
    for n, r in enumerate(rows, 2):
        pair = (r["id"], r["width"])
        if pair not in expected:
            fails.append(f"extra row (line {n}): {pair[0]} at {pair[1]}")
        else:
            by_pair.setdefault(pair, []).append(r)

    sheet_re = re.compile(r"rw-([a-z0-9-]+?)-(\d+)\.f-(.+)\.png")
    sheet_files = {}
    for p in sheets.glob("rw-*.png"):
        m = sheet_re.fullmatch(p.name)
        if m and m.group(1) != "ads":
            sheet_files.setdefault((m.group(3), m.group(2)), []).append(p)

    hashes = {}

    def sha(p):
        if p not in hashes:
            hashes[p] = hashlib.sha256(p.read_bytes()).hexdigest()
        return hashes[p]

    texts = {}  # `checked` -> ids
    for i in ids:
        for w in map(str, WIDTHS):
            got = by_pair.get((i, w), [])
            if len(got) != 1:
                fails.append(f"no row: {i} at {w}" if not got else f"{len(got)} rows instead of one: {i} at {w}")
            app = [p for p in (frames / f"{i}-{w}.png", frames / f"node-{i}-{w}.png") if p.is_file()]
            sheet = sheet_files.get((i, w), [])
            if not app:
                fails.append(f"no app frame: {i} at {w}")
            if not sheet:
                fails.append(f"no sheet frame: {i} at {w}")
            for r in got:
                v = {k: (r[k] or "").strip() for k in COLUMNS}
                if app and v["app_sha256"] not in {sha(p) for p in app}:
                    fails.append(f"app_sha256 is not that of the frame: {i} at {w}")
                if sheet and v["sheet_sha256"] not in {sha(p) for p in sheet}:
                    fails.append(f"sheet_sha256 is not that of the sheet: {i} at {w}")
                if v["verdict"] != "pass":
                    fails.append(f"verdict is not pass: {i} at {w}: {v['verdict']!r}")
                if len(v["checked"]) < MIN_CHECKED:
                    fails.append(f"checked is shorter than {MIN_CHECKED} characters: {i} at {w}")
                else:
                    texts.setdefault(v["checked"], set()).add(i)
                if not v["by"]:
                    fails.append(f"by is empty: {i} at {w}")
    for text, same in texts.items():
        if len(same) > 1:
            fails.append(f"same checked for different ids: {', '.join(sorted(same))}: {text!r}")
    return fails


def main(argv):
    pos, opts, i = [], {}, 0
    while i < len(argv):
        a = argv[i]
        if a in ("--root", "--sheets") and i + 1 < len(argv):
            opts[a] = Path(argv[i + 1])
            i += 1
        elif a.startswith("-"):
            pos = []
            break
        else:
            pos.append(a)
        i += 1
    if len(pos) != 2 or pos[0] not in ("rules", "review") or (pos[0] == "rules" and "--sheets" in opts):
        print(USAGE, file=sys.stderr)
        return 2
    root = opts.get("--root", Path(__file__).resolve().parents[2])
    frames = Path(pos[1])
    if pos[0] == "rules":
        fails = check_rules(root, frames)
    else:
        fails = check_review(root, frames, opts.get("--sheets", root / "testing/screenshots/t089/final"))
    for f in fails:
        print(f"FAIL {f}")
    print(f"FAIL: {len(fails)}" if fails else "OK")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
