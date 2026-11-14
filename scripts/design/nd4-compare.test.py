#!/usr/bin/env python3
"""Tests for nd4-compare.py. Run: python scripts/design/nd4-compare.test.py"""
import csv
import importlib.util
import os
import tempfile

from PIL import Image, ImageOps

here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("nd4", os.path.join(here, "nd4-compare.py"))
nd4 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(nd4)

tmp = tempfile.mkdtemp()


def img(invert=False):
    im = Image.new("RGB", (390, 200), (0, 0, 0))
    im.paste((255, 255, 255), (0, 0, 195, 200))
    return ImageOps.invert(im) if invert else im


def setup(shot_id, shot_img):
    mocks = os.path.join(tmp, "m-" + shot_id)
    os.makedirs(os.path.join(mocks, "phone-kypros-day"), exist_ok=True)
    img().save(os.path.join(mocks, "phone-kypros-day", "001-%s.png" % shot_id))
    shots = os.path.join(tmp, "s-" + shot_id)
    os.makedirs(shots, exist_ok=True)
    shot_img.save(os.path.join(shots, "%s-390.png" % shot_id))
    inv = os.path.join(tmp, "inv.csv")
    with open(inv, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["n", "id", "title", "zone", "status", "code", "into"])
        w.writerow([1, "aaa", "t", "z", "keep", "", ""])
        w.writerow([2, "bbb", "t", "z", "drop", "", ""])
    return ["--shots", shots, "--out", os.path.join(tmp, "o-" + shot_id),
            "--mockups", mocks, "--inventory", inv]


def run(shot_id, shot_img):
    a = setup(shot_id, shot_img)
    rc = nd4.main(a)
    with open(os.path.join(a[3], "report.csv")) as f:
        return rc, list(csv.DictReader(f))


ok = 0
rc, rows = run("aaa", img())
assert rc == 0 and float(rows[0]["score"]) == 0, "identical must score 0, got %r" % rows
ok += 1
a = setup("aaa", img(invert=True))
assert nd4.main(a) == 0
with open(os.path.join(a[3], "report.csv")) as f:
    inv_score = float(list(csv.DictReader(f))[0]["score"])
assert inv_score > 50, "inverted must score > 50, got %r" % inv_score
ok += 1
a = setup("zzz", img())
assert nd4.main(a) == 1, "unknown id must return 1"
ok += 1
# every back-walk shot name resolves to an archive screen: names read from back-walk.mjs
import re as _re
walk = open(os.path.join(nd4.ROOT, "scripts/design/back-walk.mjs"), encoding="utf-8").read()
names = set(_re.findall(r'shots\("([a-z0-9-]+)"\)', walk)) | set(_re.findall(r'SHOTS_DIR\}/([a-z0-9-]+)-\$\{width\}', walk))
crowd = open(os.path.join(nd4.ROOT, "scripts/flow/crowd.mjs"), encoding="utf-8").read()
names |= set(_re.findall(r'pairShot\([a-z.]+, *"([a-z0-9-]+)"', crowd)) | set(_re.findall(r'widePair\([a-z.]+, *"([a-z0-9-]+)"', crowd))
inv = nd4.inventory_ids(nd4.INV)
lost = sorted(n for n in names if nd4.ALIAS.get(n, n) not in inv)
assert not lost, "back-walk shot names with no archive screen (add to ALIAS in nd4-compare.py): " + ", ".join(lost)
ok += 1
# two shots of one screen (an ALIAS and the id itself) are both compared, each under its own name
nd4.ALIAS["aaa-shake"] = "aaa"
a = setup("aaa", img())
img(True).save(os.path.join(a[1], "aaa-shake-390.png"))
assert nd4.main(a) == 0
got = sorted(r["shot"] for r in csv.DictReader(open(os.path.join(a[3], "report.csv"))))
assert got == ["aaa", "aaa-shake"], "two shots of one screen must both reach the report, got %s" % got
assert os.path.exists(os.path.join(a[3], "aaa-shake-390.png")) and os.path.exists(os.path.join(a[3], "aaa-390.png")), "side-by-side files overwrite each other"
ok += 1
# a shot with no width («register-1.png», the crowd's phone pair) is not a screen «register» at width 1
a = setup("aaa", img())
img().save(os.path.join(a[1], "bbb-1.png"))
assert nd4.main(a) == 0, "a shot named <id>-1.png must be skipped, not read as screen <id> at width 1"
ok += 1
# a shot at another frame than its mockup (the tablet shot at 844 against 1180) is marked, not scored as if equal
a = setup("aaa", Image.new("RGB", (390, 600), (0, 0, 0)))
a[1], a[3] = a[1] + "-frame", a[3] + "-frame"; os.makedirs(a[1], exist_ok=True)
Image.new("RGB", (390, 600), (0, 0, 0)).save(os.path.join(a[1], "aaa-390.png"))
assert nd4.main(a) == 0
fr = {r["shot"]: r["frame"] for r in csv.DictReader(open(os.path.join(a[3], "report.csv")))}
assert fr.get("aaa") == "mismatch", "a shot 390x600 against a mockup 390x200 must be marked frame mismatch: %r" % fr
ok += 1
print("%d of 7 ok (walk and crowd names %d)" % (ok, len(names)))
