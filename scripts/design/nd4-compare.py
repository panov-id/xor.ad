#!/usr/bin/env python3
"""Score app screenshots against newdesign4 mockup PNGs by screen id.

Usage: nd4-compare.py --shots DIR --out DIR [--mockups DIR] [--inventory CSV]

Shots are named <id>-<width>.png (width 390, 820 or 1440).
Mockups: docs/newdesign4/kit/sosed-design-2026-10-29/png/{phone,tablet,laptop}-kypros-day/NNN-<id>.png
  phone = 390 (real mockup pixels 390x844), tablet = 820 (real mockup pixels 428x608
  on the sample checked), laptop = 1440 (real 780x479 on the sample checked).
  Mockup real sizes differ from the nominal widths, so the mockup is scaled to the
  shot width, then both are cropped to the same height.
Score: mean absolute difference of 64-px-wide greyscale downscales, 0..100 (0 = same).
Output: OUT/<id>-<width>.png side by side (mockup | shot), OUT/report.csv (id,width,score).
Exit 1 if a shot id is not in the inventory (status keep/new).
"""
import argparse
import csv
import glob
import os
import re
import statistics
import sys

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
MOCK = os.path.join(ROOT, "docs/newdesign4/kit/sosed-design-2026-10-29/png")
INV = os.path.join(ROOT, "docs/newdesign4/inventory.csv")
DIRS = {390: "phone-kypros-day", 820: "tablet-kypros-day", 1440: "laptop-kypros-day"}


# back-walk.mjs shot names -> archive screen id (the comment next to each shot names the screen)
ALIAS = {
    "dominoes-turn": "domino-turn",     # 215
    "game-over": "game-lost",           # 94
    "game-seats": "chat-hidden",        # 89
    "game-talk": "game-chat",           # 88
    "game-wait": "checkers-wait",       # 172
    "locked-shake": "locked",           # 9, wrong PIN shake
    "poker-raise": "poker-bet",         # 259
    "rules-full": "dots-full-rules",    # 162
    "rules-short": "dots-rules",        # 161
    "solo-guest": "table-solo-guest",   # 107
    # scripts/flow/crowd.mjs pairShot names (WIDE_PAIRS=1)
    "card": "card-in",                  # 51, the old prototype id
    "feed": "nearby",                   # 31
    "splash": "splash-lang", "wizard-place": "wizard-5",            # 1
    "register-3-check": "register-3",   # 5, the paper code's check step
    "tables-solo": "tables",            # 79, the list with my solo table
    "table-start": "dots-start",        # 160
}


def inventory_ids(path):
    with open(path, newline="", encoding="utf-8") as f:
        return {r["id"] for r in csv.DictReader(f) if r["status"] in ("keep", "new")}


def prepare(mock, shot):
    """Scale mockup to shot width, crop both to the same height."""
    w = shot.width
    mock = mock.resize((w, max(1, round(mock.height * w / mock.width))), Image.LANCZOS)
    h = min(mock.height, shot.height)
    return mock.crop((0, 0, w, h)), shot.crop((0, 0, w, h))


def score(a, b):
    """Mean abs diff of 64-px-wide greyscale downscales, 0..100."""
    h = max(1, round(a.height * 64 / a.width))
    ga = a.convert("L").resize((64, h), Image.LANCZOS)
    gb = b.convert("L").resize((64, h), Image.LANCZOS)
    pa, pb = list(ga.getdata()), list(gb.getdata())
    return sum(abs(x - y) for x, y in zip(pa, pb)) / len(pa) / 255 * 100


def find_mockup(mockups, sid, width):
    d = DIRS.get(width)
    if not d:
        return None
    hits = glob.glob(os.path.join(mockups, d, "[0-9][0-9][0-9]-%s.png" % glob.escape(sid)))
    return hits[0] if hits else None


def main(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument("--shots", required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--mockups", default=MOCK)
    p.add_argument("--inventory", default=INV)
    args = p.parse_args(argv)

    ids = inventory_ids(args.inventory)
    shots = []
    for f in sorted(glob.glob(os.path.join(args.shots, "*.png"))):
        m = re.fullmatch(r"(.+)-(390|820|1440)\.png", os.path.basename(f))  # a phone pair «register-1.png» has no width
        if m:
            shots.append((ALIAS.get(m.group(1), m.group(1)), int(m.group(2)), f, m.group(1)))
    bad = sorted({s for s, _, _, _ in shots if s not in ids})
    if bad:
        print("unknown screen id (not in inventory): " + ", ".join(bad), file=sys.stderr)
        return 1

    os.makedirs(args.out, exist_ok=True)
    rows = []
    for sid, width, f, name in shots:
        mp = find_mockup(args.mockups, sid, width)
        if not mp:
            print("no mockup for %s at %d, skipped" % (sid, width), file=sys.stderr)
            continue
        mo, so = Image.open(mp).convert("RGB"), Image.open(f).convert("RGB")
        # the frame: a shot taken at another height than the mockup's (820x844 against the archive's 820x1180) is cropped to the
        # shorter and scores the crop, not the screen (13.11: the crowd shot the tablet at 844)
        frame = "ok" if abs(so.height / so.width - mo.height / mo.width) <= 0.02 else "mismatch"
        if frame != "ok":
            print("frame mismatch: %s at %d, shot %dx%d against mockup %dx%d" % (name, width, so.width, so.height, mo.width, mo.height), file=sys.stderr)
        mock, shot = prepare(mo, so)
        s = score(mock, shot)
        side = Image.new("RGB", (mock.width * 2 + 10, mock.height), (255, 0, 255))
        side.paste(mock, (0, 0))
        side.paste(shot, (mock.width + 10, 0))
        side.save(os.path.join(args.out, "%s-%d.png" % (name, width)))
        rows.append((sid, width, s, name, frame))

    with open(os.path.join(args.out, "report.csv"), "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["id", "width", "score", "shot", "frame"])
        for sid, width, s, name, frame in rows:
            w.writerow([sid, width, "%.2f" % s, name, frame])
    worst = sorted(rows, key=lambda r: -r[2])[:3]
    med = statistics.median([r[2] for r in rows]) if rows else 0.0
    print("compared %d of %d; median %.2f; worst: %s" % (
        len(rows), len(shots), med, ", ".join("%s %.2f" % (r[0], r[2]) for r in worst)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
