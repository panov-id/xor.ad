#!/usr/bin/env python3
"""The newdesign4 inventory (docs/newdesign4/inventory.csv) against the archive's own list of screens.

The inventory was built once from the old prototype's list; the prototype is gone (owner 14.11.2026, cleanup),
the inventory is now data that nd4-extract.py and nd4-compare.py read. Every archive screen must have
exactly one keep/new row, and every moved row must point to a screen of the archive.
"""
import csv
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCREENS = ROOT / "docs/newdesign4/kit/sosed-design-2026-10-29/screens.csv"
INV = ROOT / "docs/newdesign4/inventory.csv"


def check(screens=SCREENS, inv=INV):
    src = [r["id"] for r in csv.DictReader(open(screens, encoding="utf-8"))]
    rows = list(csv.DictReader(open(inv, encoding="utf-8")))
    live = [r["id"] for r in rows if r["status"] in ("keep", "new")]
    errors = []
    if sorted(live) != sorted(src):
        errors.append(f"screens differ: missing {sorted(set(src) - set(live))}, extra {sorted(set(live) - set(src))}")
    if len(live) != len(set(live)):
        errors.append("a screen has two rows")
    for r in rows:
        if r["status"] == "moved" and r["into"] not in src:
            errors.append(f"moved {r['id']} -> {r['into']}: not an archive screen")
        if r["status"] not in ("keep", "new", "moved"):
            errors.append(f"{r['id']}: unknown status {r['status']}")
    return len(src), errors


if __name__ == "__main__":
    n, errors = check()
    if n != 283:
        errors.append(f"archive lists {n} screens, expected 283")
    if errors:
        print("nd4-inventory: RED\n" + "\n".join(errors))
        sys.exit(1)
    print(f"nd4-inventory: {n} of {n} archive screens in docs/newdesign4/inventory.csv")
