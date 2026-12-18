#!/usr/bin/env python3
"""nd4-pairs-gate: every screen/width pair scoring above 15 in nd4-compare's report.csv must have a reason in pairs-over-15.tsv."""
import argparse
import csv
import hashlib
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
THRESHOLD = 15
MIN_PAIRS = 836  # T-066.6, полный замер 13.12 15:28 (лог 20261213-152845-app-nd4-pairs-76534ec4): 836 пар = 849 пар архива - 13 в pairs-excluded.tsv; было 725 (T-006.3, 11.12)
# A reason row goes stale only below THRESHOLD - STALE_BAND: two full runs move a pair by up to ~3 points
# (T-006.13: table-solo-over 390 scored 15.32, 15.24, 14.91), so a row at the edge would flip the gate run to run.
# Pairs above THRESHOLD without a row still fail.
STALE_BAND = 1
KINDS = ("owner-decision", "missing-feature", "awaiting-designer")
WIDTHS = (390, 820, 1440)
EXCLUDED_KINDS = ("no-mockup", "no-screen", "follow-up")

# --- inputs hash: one sha256 over the inputs of the app-nd4-pairs measurement, identical on the host and in the container.
# Inputs are named by LOGICAL repo paths; --root LOGICAL=PHYSICAL remaps a prefix to where it is mounted.
# The hash covers lines "logical_path\0sha256(content)\n", sorted by logical path.
# mirrors the mounts of app-nd4-pairs in tests.compose.yml (logical -> container path)
INPUTS = [
    ("app", "/src/app"),
    ("depth/core", "/src/depth/core"),
    ("depth/web-platform", "/src/depth/web-platform"),
    ("depth/ink/locales", "/src/depth/ink/locales"),
    ("depth/package.json", "/src/depth/package.json"),
    ("depth/package-lock.json", "/src/depth/package-lock.json"),
    ("web/src/locales", "/src/web/src/locales"),
    ("web/src/geo/cities.json", "/src/web/src/geo/cities.json"),
    ("scripts/design/back-walk.mjs", "/src/design/back-walk.mjs"),
    ("scripts/design/shoot-nd4.mjs", "/src/design/shoot-nd4.mjs"),
    ("scripts/design/nd4-compare.py", "/src/design/nd4-compare.py"),
    ("docs/newdesign4/inventory.csv", "/src/newdesign4/inventory.csv"),
    ("docs/newdesign4/kit/sosed-design-2026-10-29/png", "/src/newdesign4/kit/sosed-design-2026-10-29/png"),
]
# generated and git-ignored (.gitignore:37): the host has it, the container mounts the index and does not
SKIP_LOGICAL = {"app/public/geo"}
SKIP_DIRS = {"node_modules", "dist", "stand", ".vite", ".git", "build", "coverage", ".cache", ".turbo", "__pycache__"}


def _physical(logical, roots):
    best = None
    for pre in roots:
        if logical == pre or logical.startswith(pre + "/"):
            if best is None or len(pre) > len(best):
                best = pre
    if best is not None:
        return roots[best] + logical[len(best):]
    return os.path.join(ROOT, logical)


def _files_of(logical, roots):
    phys = _physical(logical, roots)
    if os.path.isfile(phys):
        return [(logical, phys)]
    if not os.path.isdir(phys):
        raise FileNotFoundError("%s (%s)" % (logical, phys))
    out = []
    for dp, dns, fns in os.walk(phys):
        dns[:] = sorted(d for d in dns if d not in SKIP_DIRS)
        for fn in fns:
            full = os.path.join(dp, fn)
            rel = os.path.relpath(full, phys)
            lg = logical + "/" + rel.replace(os.sep, "/")
            if any(lg == k or lg.startswith(k + "/") for k in SKIP_LOGICAL):
                continue
            out.append((lg, full))
    return out


def inputs_hash(roots, inputs=None):
    """sha256 over the inputs; raises FileNotFoundError on a missing input."""
    items = []
    for logical in (inputs or [l for l, _ in INPUTS]):
        items += _files_of(logical, roots)
    h = hashlib.sha256()
    for logical, full in sorted(items):
        fh = hashlib.sha256()
        with open(full, "rb") as f:
            for chunk in iter(lambda: f.read(1 << 20), b""):
                fh.update(chunk)
        h.update(logical.encode() + b"\0" + fh.hexdigest().encode() + b"\n")
    return h.hexdigest()


def print_inputs_hash(a):
    roots = {}
    if a.container_roots:
        roots.update(INPUTS)
    for r in a.root:
        if "=" not in r:
            print("nd4-pairs-gate: bad --root %r" % r, file=sys.stderr)
            return 2
        l, p = r.split("=", 1)
        roots[l.strip("/")] = p.rstrip("/") or "/"
    try:
        print(inputs_hash(roots, a.inputs))
    except FileNotFoundError as e:
        print("nd4-pairs-gate: missing input %s" % e, file=sys.stderr)
        return 2
    return 0


def _sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def check_run(a, fails):
    """--run pairs-run.txt: the run's own line says which report, compare.log and inputs it measured, and that it ended clean."""
    with open(a.run, encoding="utf-8") as f:
        lines = f.read().split("\n")
    run_l = [l for l in lines if l.startswith("nd4-run: ")]
    end_l = [l for l in lines if l.startswith("nd4-pairs: ")]
    if len(run_l) != 1:
        fails.append("%s: expected one 'nd4-run:' line, found %d" % (a.run, len(run_l)))
        return
    if not end_l:
        fails.append("%s: no 'nd4-pairs:' line" % a.run)
        return
    kv = dict(re.findall(r"(\w+)=(\S+)", run_l[0]))
    end = end_l[-1]
    if not re.search(r"\brc=0\b", end) or not re.search(r"\bwalk_rc=0\b", end):
        fails.append("run did not end clean (need rc=0 and walk_rc=0): %s" % end)
    if a.seen and os.path.isfile(a.seen) and kv.get("seen") != _sha256_file(a.seen):
        fails.append("seen %s is not the run's seen.tsv (sha256 %s != %s)" % (a.seen, _sha256_file(a.seen), kv.get("seen")))
    if kv.get("report_sha256") != _sha256_file(a.report):
        fails.append("report %s is not the run's report (sha256 %s != %s)" % (a.report, _sha256_file(a.report), kv.get("report_sha256")))
    if not a.compare_log:
        fails.append("--run needs --compare-log")
    elif kv.get("compare_sha256") != _sha256_file(a.compare_log):
        fails.append("compare log %s is not the run's compare.log (sha256 %s != %s)" % (a.compare_log, _sha256_file(a.compare_log), kv.get("compare_sha256")))
    roots = {}
    for r in a.root:
        l, _, p = r.partition("=")
        roots[l.strip("/")] = p.rstrip("/") or "/"
    try:
        now = inputs_hash(roots, a.inputs)
    except FileNotFoundError as e:
        fails.append("missing input %s" % e)
        return
    if kv.get("inputs") != now:
        fails.append("run is stale: inputs changed since the measurement (%s != %s)" % (kv.get("inputs"), now))


def load_seen(path, fails):
    """seen.tsv from shoot-nd4.mjs: n<TAB>id<TAB>width<TAB>screen<TAB>markers; returns [(id, width, screen, [n])] or None."""
    if not os.path.isfile(path):
        fails.append("--seen %s: no such file" % path)
        return None
    rows = []
    with open(path, encoding="utf-8") as f:
        for i, line in enumerate(f.read().split("\n"), 1):
            if not line:
                continue
            c = line.split("\t")
            if len(c) != 5 or not c[2].isdigit():
                fails.append("--seen %s line %d: need 5 columns n,id,width,screen,markers (old 3-column format?): %r" % (path, i, line))
                return None
            # "hand:" prefix = a by-hand shot (back-walk handSeen); kept as a "hand" mark so R1 can skip it
            hand = c[4].startswith("hand:")
            mk = c[4][5:] if hand else c[4]
            rows.append((c[1], int(c[2]), c[3], (["hand"] if hand else []) + ([] if mk in ("", "-") else mk.split(","))))
    if not rows:
        fails.append("--seen %s is empty" % path)
        return None
    return rows


def load_screen_ok(path):
    ok = set()
    if path and os.path.isfile(path):
        with open(path, encoding="utf-8") as f:
            for line in f.read().split("\n"):
                c = line.split("\t")
                if line.startswith("#") or len(c) < 2 or c[0] == "id":
                    continue
                ok.add((c[0], c[1]))
    return ok


def check_seen(a, rows, fails):
    """R1 foreign marker, R2 screen state per id across widths; exceptions from --screen-ok (id, width or *)."""
    ok = load_screen_ok(a.screen_ok)
    skip = lambda sid, w: (sid, str(w)) in ok or (sid, "*") in ok
    n2id = {}
    with open(a.inventory, newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            if (r.get("n") or "").strip().isdigit():
                n2id[r["n"].strip()] = r["id"]
    # One PNG per (id, width): a hand shot of the leg (handSeen) overwrites the observer's frame and appends its own
    # line to seen.tsv, so the earlier line describes a frame that no longer exists. Judge by the last line per pair.
    last = {}
    for row in rows:
        last[(row[0], row[1])] = row
    rows = list(last.values())
    # R1 rule: inventory has one n per id, so a screen's own marker is exactly its n; a row fails only if markers
    # are visible and none is the row's own. A foreign marker next to the own one is fine (a game or sheet drawn over
    # a conversation shows both); never fails on markers "-".
    for sid, w, _, marks in rows:
        # a by-hand shot confirms the screen by the readiness selector (shotReady/handSeen); its panel has no own data-nd4-n
        if "hand" in marks or not marks or skip(sid, w):
            continue
        foreign = [m for m in marks if n2id.get(m) != sid]
        if not any(n2id.get(m) == sid for m in marks):
            fails.append("R1 foreign marker: %s at %d shows data-nd4-n %s (%s), not its own" % (
                sid, w, ",".join(foreign) or ",".join(marks), ",".join(n2id.get(m, "?") for m in foreign or marks)))
    by_id = {}
    for sid, w, scr, _ in rows:
        if scr != "-" and not skip(sid, w):
            by_id.setdefault(sid, {}).setdefault(scr, set()).add(w)
    for sid, scrs in sorted(by_id.items()):
        if len(scrs) > 1:
            fails.append("R2 screen differs across widths: %s %s" % (sid, "; ".join(
                "%s at %s" % (scr, "/".join(map(str, sorted(ws)))) for scr, ws in sorted(scrs.items()))))


def check_completeness(a, pairs, brief, fails):
    """--inventory + --excluded: every inventory screen with a numeric n x every width is in the report or in the excluded table."""
    expected = set()
    with open(a.inventory, newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            if (r.get("n") or "").strip().isdigit():
                expected.update((r["id"], w) for w in WIDTHS)
    ids = {i for i, _ in expected}
    excluded = {}
    with open(a.excluded, newline="", encoding="utf-8") as f:
        rows = list(csv.reader(f, delimiter="\t"))
    if not rows or rows[0] != ["id", "width", "kind", "reason"]:
        fails.append("%s: header must be id<TAB>width<TAB>kind<TAB>reason" % a.excluded)
    for n, r in enumerate(rows[1:], 2):
        if not r:
            continue
        if len(r) != 4 or not r[1].isdigit():
            fails.append("excluded line %d malformed: %r" % (n, r))
            continue
        sid, width, kind, reason = r[0], int(r[1]), r[2], r[3].strip()
        key = (sid, width)
        if sid not in ids:
            fails.append("excluded line %d: id %s is not in %s" % (n, sid, a.inventory))
        if width not in WIDTHS:
            fails.append("excluded line %d: width %d is not one of %s" % (n, width, "/".join(map(str, WIDTHS))))
        if key in excluded:
            fails.append("excluded line %d: duplicate %s at %d" % (n, sid, width))
        excluded[key] = kind
        if key in pairs:
            fails.append("excluded line %d: %s at %d is excluded but measured (it is in the report)" % (n, sid, width))
        if kind not in EXCLUDED_KINDS:
            fails.append("excluded line %d: kind %r not in %s" % (n, kind, "|".join(EXCLUDED_KINDS)))
            continue
        if not reason:
            fails.append("excluded line %d: %s at %d has an empty reason" % (n, sid, width))
            continue
        m = re.search(r"BRIEF_REWORK_EN\.md:(\d+)", reason)
        task = re.search(r"\bT-\d{3}\b", reason)
        commit = re.search(r"\b[0-9a-f]{7,40}\b", reason)
        if kind == "no-mockup" and not m:
            fails.append("excluded line %d: no-mockup reason must contain BRIEF_REWORK_EN.md:<n>: %r" % (n, reason))
        elif kind == "follow-up" and not task:
            fails.append("excluded line %d: follow-up reason must contain a task id T-NNN: %r" % (n, reason))
        elif kind == "no-screen" and not (m or commit or task):
            fails.append("excluded line %d: no-screen reason must contain BRIEF_REWORK_EN.md:<n>, a commit or T-NNN: %r" % (n, reason))
        if m and kind != "follow-up":
            bl = int(m.group(1))
            if not (1 <= bl <= len(brief)):
                fails.append("excluded line %d: brief line %d outside %s" % (n, bl, a.brief))
            elif sid not in brief[bl - 1]:
                fails.append("excluded line %d: brief line %d does not contain %s" % (n, bl, sid))
    for sid, w in sorted(expected):
        if (sid, w) not in pairs and (sid, w) not in excluded:
            fails.append("pair %s at %d is missing: not in the report and not in %s" % (sid, w, a.excluded))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--report", default=os.path.join(ROOT, "out", "nd4-compare", "report.csv"))
    ap.add_argument("--reasons", default=os.path.join(ROOT, "docs", "newdesign4", "pairs-over-15.tsv"))
    ap.add_argument("--brief", default=os.path.join(ROOT, "docs", "newdesign4", "BRIEF_REWORK_EN.md"))
    ap.add_argument("--compare-log")
    ap.add_argument("--inventory", help="inventory.csv: with --excluded, checks every screen x 390/820/1440 is measured or excluded")
    ap.add_argument("--excluded", help="pairs-excluded.tsv: id<TAB>width<TAB>kind<TAB>reason")
    ap.add_argument("--min-pairs", type=int, default=MIN_PAIRS)  # tests only: synthetic reports are small
    ap.add_argument("--run", help="pairs-run.txt saved by scripts/app-nd4-pairs/save-report.py: ties --report and --compare-log to one clean run on the current inputs")
    ap.add_argument("--seen", help="seen.tsv (n,id,width,screen,markers) from shoot-nd4.mjs; required with --inventory or --run; with --run its sha256 must equal seen=<sha256> in the nd4-run line")
    ap.add_argument("--screen-ok", default=os.path.join(ROOT, "docs", "newdesign4", "pairs-screen-ok.tsv"), help="R1/R2 exceptions: id<TAB>width|*<TAB>reason")
    ap.add_argument("--print-inputs-hash", action="store_true")
    ap.add_argument("--root", action="append", default=[], metavar="LOGICAL=PHYSICAL")
    ap.add_argument("--container-roots", action="store_true")
    ap.add_argument("--inputs", nargs="+", help="logical paths instead of the built-in list (tests)")
    a = ap.parse_args()
    if a.print_inputs_hash:
        return print_inputs_hash(a)
    if bool(a.inventory) != bool(a.excluded):
        print("nd4-pairs-gate: --inventory and --excluded go together", file=sys.stderr)
        return 2
    fails = []

    pairs = {}
    mismatch = 0
    with open(a.report, newline="") as f:
        for r in csv.DictReader(f):
            k = (r["id"], int(r["width"]))
            pairs[k] = float(r["score"])
            if r.get("frame") == "mismatch":
                mismatch += 1
                fails.append("frame=mismatch: %s at %d" % k)

    with open(a.brief, encoding="utf-8") as f:
        brief = f.read().split("\n")
    reasons = {}
    with open(a.reasons, newline="") as f:
        rows = list(csv.reader(f, delimiter="\t"))
    if not rows or rows[0] != ["id", "width", "kind", "brief_line"]:
        fails.append("%s: header must be id<TAB>width<TAB>kind<TAB>brief_line" % a.reasons)
    for n, r in enumerate(rows[1:], 2):
        if not r:
            continue
        if len(r) != 4 or not r[1].isdigit():
            fails.append("tsv line %d malformed: %r" % (n, r))
            continue
        sid, width, kind, bl = r[0], int(r[1]), r[2], r[3]
        reasons[(sid, width)] = kind
        if (sid, width) not in pairs:
            fails.append("tsv line %d: %s at %d is not in the report" % (n, sid, width))
        elif pairs[(sid, width)] <= THRESHOLD - STALE_BAND:
            fails.append("tsv line %d: %s at %d scores %.2f <= %d, no reason needed" % (n, sid, width, pairs[(sid, width)], THRESHOLD - STALE_BAND))
        if kind not in KINDS:
            fails.append("tsv line %d: kind %r not in %s" % (n, kind, "|".join(KINDS)))
        if not bl.isdigit() or not (1 <= int(bl) <= len(brief)):
            fails.append("tsv line %d: brief_line %r outside %s" % (n, bl, a.brief))
        elif sid not in brief[int(bl) - 1]:
            fails.append("tsv line %d: brief line %s does not contain %s" % (n, bl, sid))

    over = [k for k, s in pairs.items() if s > THRESHOLD]
    le15 = len(pairs) - len(over)
    unexplained = [k for k in over if k not in reasons]
    for sid, w in sorted(unexplained):
        fails.append("%s at %d scores %.2f > %d and has no row in %s" % (sid, w, pairs[(sid, w)], THRESHOLD, a.reasons))

    if a.inventory:
        check_completeness(a, pairs, brief, fails)

    if a.seen or a.inventory or a.run:
        if not a.seen:
            fails.append("--seen is required with --inventory/--run (seen.tsv from shoot-nd4.mjs)")
        elif not a.inventory:
            fails.append("--seen needs --inventory (R1 maps n to id)")
        else:
            rows = load_seen(a.seen, fails)
            if rows is not None:
                check_seen(a, rows, fails)

    if len(pairs) < a.min_pairs:
        fails.append("report has %d pairs, fewer than MIN_PAIRS=%d" % (len(pairs), a.min_pairs))

    skipped = 0
    if a.compare_log:
        with open(a.compare_log, encoding="utf-8") as f:
            log = f.read().split("\n")
        skipped = sum(1 for l in log if re.search(r"\bskipped\b", l))
        if not any(l.startswith("compared ") for l in log):
            fails.append("compare log %s has no 'compared' line" % a.compare_log)
        print("nd4-pairs-gate: skipped %d pair(s) without a mockup" % skipped)

    if a.run:
        check_run(a, fails)

    for m in fails:
        print("nd4-pairs-gate: FAIL " + m)
    rc = 1 if fails else 0
    print("nd4-pairs: rc=%d pairs=%d le15=%d over=%d unexplained=%d skipped=%d mismatch=%d" % (
        rc, len(pairs), le15, len(over), len(unexplained), skipped, mismatch))
    return rc


if __name__ == "__main__":
    sys.exit(main())
