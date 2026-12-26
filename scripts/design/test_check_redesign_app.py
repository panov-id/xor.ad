import contextlib
import csv
import hashlib
import importlib.util
import io
import json
import os
import tempfile
import unittest
from pathlib import Path

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("cra", os.path.join(HERE, "check-redesign-app.py"))
cra = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cra)

IDS = ["splash", "feed"]
WIDTHS = (390, 820, 1440)
OLD = "contrast section > span.nd-dim x1 min 3.04:1"
GAP = "gap-y 547px = 46% of main.k-screen"
SPACING = "spacing off-scale 10px,14px x37 of 120"


class Base(unittest.TestCase):
    def setUp(self):
        d = tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.root = Path(d.name)
        self.design = self.root / "docs/design"
        self.frames = self.root / "frames"
        self.sheets = self.root / "testing/screenshots/t089/final"
        for p in (self.design, self.frames, self.sheets):
            p.mkdir(parents=True)
        (self.design / "app-screen-map.csv").write_text("id,route\n" + "".join(f"{i},/\n" for i in IDS))

    def run_main(self, *args):
        out = io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
            rc = cra.main([*args, "--root", str(self.root)])
        return rc, out.getvalue()

    def assertRed(self, cmd, message):
        rc, out = self.run_main(cmd, str(self.frames))
        self.assertEqual(rc, 1, out)
        self.assertIn(message, out)

    def assertGreen(self, cmd):
        rc, out = self.run_main(cmd, str(self.frames))
        self.assertEqual((rc, out), (0, "OK\n"))


class Rules(Base):
    def setUp(self):
        super().setUp()
        self.records = {
            "app": [{"id": "splash", "w": w, "violations": [], "notes": []} for w in (*WIDTHS, 1920)],
            "node": [{"id": "feed", "w": w, "violations": [], "notes": []} for w in WIDTHS],
        }
        self.records["app"][0]["violations"] = [OLD]
        self.baseline("splash@390 contrast section > span.nd-dim")
        self.write()

    def baseline(self, *keys):
        (self.design / "audit-baseline.json").write_text(json.dumps({"violations": list(keys)}))

    def write(self):
        for name, records in self.records.items():
            (self.frames / f"report-{name}.json").write_text(json.dumps({"records": records}))

    def exceptions(self, text):
        (self.design / "redesign-exceptions.tsv").write_text(text)

    def test_green(self):
        self.assertGreen("rules")

    def test_red_no_report(self):
        for name in ("app", "node"):
            with self.subTest(name):
                self.write()
                (self.frames / f"report-{name}.json").unlink()
                self.assertRed("rules", f"no report: report-{name}.json")

    def test_red_empty_report(self):
        (self.frames / "report-node.json").write_text("")
        self.assertRed("rules", "FAIL empty report: report-node.json\n")

    def test_red_report_without_records(self):
        self.records["node"] = []
        self.write()
        self.assertRed("rules", "empty report: report-node.json has no records")

    def test_red_missing_width(self):
        for w in WIDTHS:
            with self.subTest(w):
                saved = list(self.records["node"])
                self.records["node"] = [r for r in saved if r["w"] != w]
                self.write()
                self.assertRed("rules", f"no record: feed at {w}")
                self.records["node"] = saved

    def test_red_new_violation(self):
        self.records["node"][1]["violations"] = ["touch main > a x2 smallest 10x10px (need 44)"]
        self.write()
        self.assertRed("rules", "new violation: feed@820 touch main > a")

    def test_red_gap_and_spacing_even_in_baseline(self):
        for text, rule, key in ((GAP, "gap-y", "gap-y main.k-screen"), (SPACING, "spacing", "spacing off-scale 10px,14px")):
            for n, w in enumerate(WIDTHS):
                with self.subTest(f"{rule} {w}"):
                    field = "notes" if rule == "spacing" else "violations"
                    self.records["node"][n][field] = [text]
                    self.write()
                    self.baseline("splash@390 contrast section > span.nd-dim", f"feed@{w} {key}")
                    self.assertRed("rules", f"FAIL forbidden {rule}: feed@{w} {key}")
                    self.records["node"][n][field] = []

    def test_green_gap_in_baseline_at_1920(self):
        self.records["app"][3]["violations"] = [GAP]
        self.write()
        self.baseline("splash@390 contrast section > span.nd-dim", "splash@1920 gap-y main.k-screen")
        self.assertGreen("rules")

    def test_green_with_exception(self):
        self.records["node"][1]["violations"] = ["touch main > a x2 smallest 10x10px (need 44)"]
        self.write()
        self.exceptions("feed@820 touch main > a\tthe sheet itself is like this\n")
        self.assertGreen("rules")

    def test_red_gap_and_spacing_even_with_exception(self):
        for text, field, key in ((GAP, "violations", "gap-y main.k-screen"), (SPACING, "notes", "spacing off-scale 10px,14px")):
            for n, w in enumerate(WIDTHS):
                with self.subTest(f"{key} {w}"):
                    self.records["node"][n][field] = [text]
                    self.write()
                    self.exceptions(f"feed@{w} {key}\tthe sheet itself is like this\n")
                    self.assertRed("rules", f"forbidden {key.split()[0]}: feed@{w} {key}")
                    self.records["node"][n][field] = []

    def test_red_exception_without_reason(self):
        self.records["node"][0]["violations"] = [GAP]
        self.write()
        for line in ("feed@390 gap-y main.k-screen\n", "feed@390 gap-y main.k-screen\t  \n"):
            with self.subTest(line):
                self.exceptions(line)
                self.assertRed("rules", "exception without a reason (line 1): feed@390 gap-y main.k-screen")

    def test_red_extra_exception(self):
        self.exceptions("feed@390 gap-y main.k-screen\tgone long ago\n")
        self.assertRed("rules", "extra exception, nothing to excuse (line 1): feed@390 gap-y main.k-screen")

    def test_red_repeated_exception(self):
        self.records["node"][0]["violations"] = [GAP]
        self.write()
        self.exceptions("feed@390 gap-y main.k-screen\ta\nfeed@390 gap-y main.k-screen\tb\n")
        self.assertRed("rules", "extra exception, the key is repeated (line 2)")


class Review(Base):
    def setUp(self):
        super().setUp()
        self.rows = []
        for i in IDS:
            for w in WIDTHS:
                name = f"{i}-{w}.png" if i == "splash" else f"node-{i}-{w}.png"
                self.rows.append({
                    "id": i, "width": str(w),
                    "app_sha256": self.png(self.frames / name),
                    "sheet_sha256": self.png(self.sheets / f"rw-entry-{w}.f-{i}.png"),
                    "verdict": "pass", "checked": f"{i}: header, card and buttons compared", "by": "reviewer",
                })
        self.write()

    def png(self, path):
        data = f"{path.name}".encode()
        path.write_bytes(data)
        return hashlib.sha256(data).hexdigest()

    def write(self, columns=cra.COLUMNS):
        with open(self.design / "redesign-review.csv", "w", newline="") as f:
            w = csv.DictWriter(f, columns, extrasaction="ignore")
            w.writeheader()
            w.writerows(self.rows)

    def spoil(self, column, value, message):
        self.rows[1][column] = value
        self.write()
        self.assertRed("review", message)

    def test_green(self):
        self.assertGreen("review")

    def test_green_sheets_key(self):
        other = self.root / "other"
        self.sheets.rename(other)
        rc, out = self.run_main("review", str(self.frames), "--sheets", str(other))
        self.assertEqual(rc, 0, out)

    def test_red_no_review_file(self):
        (self.design / "redesign-review.csv").unlink()
        self.assertRed("review", "cannot read docs/design/redesign-review.csv")

    def test_red_columns(self):
        self.write(cra.COLUMNS[:-1])
        self.assertRed("review", "wrong columns of redesign-review.csv")

    def test_red_no_row(self):
        del self.rows[1]
        self.write()
        self.assertRed("review", "no row: splash at 820")

    def test_red_two_rows(self):
        self.rows.append(dict(self.rows[1]))
        self.write()
        self.assertRed("review", "2 rows instead of one: splash at 820")

    def test_red_extra_row(self):
        for column, value in (("id", "ghost"), ("width", "1920")):
            with self.subTest(column):
                self.rows.append({**self.rows[0], column: value})
                self.write()
                self.assertRed("review", "extra row (line 8): ")
                self.rows.pop()

    def test_red_app_sha(self):
        self.spoil("app_sha256", "0" * 64, "app_sha256 is not that of the frame: splash at 820")

    def test_red_app_frame_changed(self):
        (self.frames / "node-feed-390.png").write_bytes(b"reshot")
        self.assertRed("review", "app_sha256 is not that of the frame: feed at 390")

    def test_red_no_app_frame(self):
        (self.frames / "splash-820.png").unlink()
        self.assertRed("review", "no app frame: splash at 820")

    def test_red_sheet_sha(self):
        self.spoil("sheet_sha256", "0" * 64, "sheet_sha256 is not that of the sheet: splash at 820")

    def test_red_ads_sheet_does_not_count(self):
        (self.sheets / "rw-entry-820.f-splash.png").rename(self.sheets / "rw-ads-820.f-splash.png")
        self.assertRed("review", "no sheet frame: splash at 820")

    def test_red_verdict(self):
        self.spoil("verdict", "fail", "verdict is not pass: splash at 820: 'fail'")

    def test_red_short_checked(self):
        for value in ("", "x" * 19):
            with self.subTest(value):
                self.spoil("checked", value, "checked is shorter than 20 characters: splash at 820")

    def test_red_same_checked_for_two_ids(self):
        self.spoil("checked", self.rows[3]["checked"], "same checked for different ids: feed, splash")

    def test_green_same_checked_within_one_id(self):
        self.assertEqual(self.rows[0]["checked"], self.rows[1]["checked"])
        self.assertGreen("review")

    def test_red_empty_by(self):
        self.spoil("by", " ", "by is empty: splash at 820")


class Call(Base):
    def test_usage(self):
        for args in ([], ["rules"], ["nope", "x"], ["rules", "x", "--bad"], ["rules", "x", "--sheets", "y"]):
            with self.subTest(args):
                self.assertEqual(self.run_main(*args)[0], 2)

    def test_red_no_ids(self):
        (self.design / "app-screen-map.csv").write_text("id,route\n")
        for cmd in ("rules", "review"):
            with self.subTest(cmd):
                self.assertRed(cmd, "no ids in docs/design/app-screen-map.csv")


if __name__ == "__main__":
    unittest.main()
