#!/usr/bin/env python3
"""save-report: cuts the artifacts of one app-nd4-pairs run out of its flow-compose log.

usage: save-report.py <log> [--out docs/newdesign4]
writes pairs-report.csv (the `report: ` lines), pairs-compare.log (the ND4-COMPARE block, byte for byte as run.sh hashed it)
and pairs-run.txt (the nd4-run line, the last nd4-pairs line, `log: <name>`). exit 2 and no files touched when the log
lacks the nd4-run line or the compare block, or when the hashes of what was cut differ from the ones the run printed."""
import argparse
import hashlib
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def die(msg):
    print("save-report: " + msg, file=sys.stderr)
    return 2


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("log")
    ap.add_argument("--out", default=os.path.join(ROOT, "docs", "newdesign4"))
    a = ap.parse_args()
    with open(a.log, encoding="utf-8", newline="") as f:
        lines = f.read().split("\n")
    run_l = [l for l in lines if l.startswith("nd4-run: ")]
    if len(run_l) != 1:
        return die("expected one 'nd4-run:' line in %s, found %d" % (a.log, len(run_l)))
    kv = dict(re.findall(r"(\w+)=(\S+)", run_l[0]))
    try:
        b = lines.index("=====ND4-COMPARE-BEGIN=====")
        e = lines.index("=====ND4-COMPARE-END=====", b)
    except ValueError:
        return die("no ND4-COMPARE block in %s" % a.log)
    end_l = [l for l in lines if l.startswith("nd4-pairs: ") and "walk_rc=" in l]
    if not end_l:
        return die("no final 'nd4-pairs: ... walk_rc=' line in %s" % a.log)
    report = "".join(l[len("report: "):] + "\n" for l in lines if l.startswith("report: "))
    compare = "".join(l + "\n" for l in lines[b + 1:e])
    rs = hashlib.sha256(report.encode()).hexdigest()
    cs = hashlib.sha256(compare.encode()).hexdigest()
    if rs != kv.get("report_sha256"):
        return die("report.csv rebuilt from the log has sha256 %s, the run printed %s" % (rs, kv.get("report_sha256")))
    if cs != kv.get("compare_sha256"):
        return die("compare block has sha256 %s, the run printed %s" % (cs, kv.get("compare_sha256")))
    os.makedirs(a.out, exist_ok=True)
    for name, text in (("pairs-report.csv", report), ("pairs-compare.log", compare),
                       ("pairs-run.txt", run_l[0] + "\n" + end_l[-1] + "\nlog: " + os.path.basename(a.log) + "\n")):
        with open(os.path.join(a.out, name), "w", encoding="utf-8", newline="") as f:
            f.write(text)
    print("save-report: wrote pairs-report.csv pairs-compare.log pairs-run.txt to %s" % a.out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
