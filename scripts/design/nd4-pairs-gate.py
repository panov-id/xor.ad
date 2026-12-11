#!/usr/bin/env python3
"""nd4-pairs-gate: every screen/width pair scoring above 15 in nd4-compare's report.csv must have a reason in pairs-over-15.tsv."""
import argparse
import csv
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
THRESHOLD = 15
MIN_PAIRS = 0  # ставится в T-006.3 по первому замеру
KINDS = ("owner-decision", "missing-feature", "awaiting-designer")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--report", default=os.path.join(ROOT, "out", "nd4-compare", "report.csv"))
    ap.add_argument("--reasons", default=os.path.join(ROOT, "docs", "newdesign4", "pairs-over-15.tsv"))
    ap.add_argument("--brief", default=os.path.join(ROOT, "docs", "newdesign4", "BRIEF_REWORK_EN.md"))
    ap.add_argument("--compare-log")
    a = ap.parse_args()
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
        elif pairs[(sid, width)] <= THRESHOLD:
            fails.append("tsv line %d: %s at %d scores %.2f <= %d, no reason needed" % (n, sid, width, pairs[(sid, width)], THRESHOLD))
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

    if len(pairs) < MIN_PAIRS:
        fails.append("report has %d pairs, fewer than MIN_PAIRS=%d" % (len(pairs), MIN_PAIRS))

    skipped = 0
    if a.compare_log:
        with open(a.compare_log, encoding="utf-8") as f:
            log = f.read().split("\n")
        skipped = sum(1 for l in log if re.search(r"\bskipped\b", l))
        if not any(l.startswith("compared ") for l in log):
            fails.append("compare log %s has no 'compared' line" % a.compare_log)
        print("nd4-pairs-gate: skipped %d pair(s) without a mockup" % skipped)

    for m in fails:
        print("nd4-pairs-gate: FAIL " + m)
    rc = 1 if fails else 0
    print("nd4-pairs: rc=%d pairs=%d le15=%d over=%d unexplained=%d skipped=%d mismatch=%d" % (
        rc, len(pairs), le15, len(over), len(unexplained), skipped, mismatch))
    return rc


if __name__ == "__main__":
    sys.exit(main())
