#!/usr/bin/env python3
"""check-design-baseline.py <report.json...> --baseline <audit-baseline.json> [--write]

Compares the design-audit violations of report-app.json / report-node.json (records[].violations and records[].notes,
the spacing off the scale, written by app/design-audit/measure.mjs) with the accepted list. The key of a violation is screen id, width, rule and selector;
the numbers ("up to 6.75x", "min 2.3:1", "x17") change from run to run and are not part of it.
  design: NEW <key>   a violation that is not in the baseline          -> rc 1
  design: GONE <key>  a baseline violation that no longer shows up     -> rc 0 (hint: rerun with --write)
--write rewrites the baseline from the reports.  rc 2: bad usage or input."""
import json
import re
import sys

# the rule is the first word; the selector is what is left after the numbers of the rule's own wording
_BY_RULE = (
    re.compile(r"^(gap-[xy]) \S+ = \S+ of (.+)$"),  # gap-y 547px = 46% of <panel>
    re.compile(r"^(measure) \S+ in (.+)$"),  # measure 828px in <sel>
    re.compile(r"^(spacing) (off-scale \S+) x\d+ of \d+$"),  # the set of values is the identity, the counts are not
    re.compile(r"^(\S+) (.+?) (?:clipped )?x\d+(?: |$)"),  # <rule> <sel> x3 up to 4.65x | <sel> clipped x1 (...)
)
_NUM = re.compile(r"[0-9]+(?:\.[0-9]+)?")


def violation_key(rec_id, width, text):
    for rx in _BY_RULE:
        m = rx.match(text)
        if m:
            return f"{rec_id}@{width} {m.group(1)} {m.group(2)}"
    rule, _, rest = text.partition(" ")
    return f"{rec_id}@{width} {rule} {_NUM.sub('N', rest)}"


def keys_of(paths):
    keys = set()
    for p in paths:
        with open(p, encoding="utf-8") as f:
            d = json.load(f)
        for r in d["records"]:
            for v in r.get("violations", []) + r.get("notes", []):
                keys.add(violation_key(r["id"], r["w"], v))
    return keys


def main(argv):
    reports, baseline, write, i = [], None, False, 0
    while i < len(argv):
        a = argv[i]
        if a == "--baseline" and i + 1 < len(argv):
            baseline = argv[i + 1]
            i += 1
        elif a == "--write":
            write = True
        elif a.startswith("-"):
            baseline = None
            break
        else:
            reports.append(a)
        i += 1
    if not reports or not baseline:
        print("usage: check-design-baseline.py <report.json...> --baseline <audit-baseline.json> [--write]", file=sys.stderr)
        return 2
    try:
        now = keys_of(reports)
    except (OSError, ValueError, KeyError) as ex:
        print(f"design: cannot read the reports: {ex}", file=sys.stderr)
        return 2
    if write:
        with open(baseline, "w", encoding="utf-8") as f:
            json.dump({"violations": sorted(now)}, f, ensure_ascii=False, indent=1)
            f.write("\n")
        print(f"design: baseline written, {len(now)} violations")
        return 0
    try:
        with open(baseline, encoding="utf-8") as f:
            old = set(json.load(f)["violations"])
    except (OSError, ValueError, KeyError) as ex:
        print(f"design: cannot read the baseline: {ex}", file=sys.stderr)
        return 2
    for k in sorted(now - old):
        print(f"design: NEW {k}")
    for k in sorted(old - now):
        print(f"design: GONE {k}")
    if old - now:
        print(f"design: {len(old - now)} gone: rerun with --write to shrink the baseline")
    print(f"design: {len(now)} violations, {len(now - old)} new, {len(old - now)} gone")
    return 1 if now - old else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
