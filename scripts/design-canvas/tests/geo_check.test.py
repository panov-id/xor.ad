"""Tests for geo_check.py: python3 -I tests/geo_check.test.py (stdlib unittest). Samples: tests/geo/{good,bad}."""
import os
import subprocess
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
CHECK = os.path.join(HERE, "..", "geo_check.py")
GOOD = os.path.join(HERE, "geo", "good")
BAD = os.path.join(HERE, "geo", "bad")


def run(d):
    r = subprocess.run([sys.executable, "-I", CHECK, d], capture_output=True, text=True, timeout=60)
    return r.returncode, r.stdout + r.stderr


class GeoCheck(unittest.TestCase):
    def test_good(self):
        rc, out = run(GOOD)
        self.assertEqual(rc, 0, out)
        self.assertIn("geo_check: OK", out)

    def test_bad(self):
        rc, out = run(BAD)
        self.assertEqual(rc, 1, out)
        for want in (
            "td-oq-64-390: пометка",                    # note over frame
            "nr-125: подпись",                           # caption overflow
            "kit-nav-phone: содержимое 900 px выше кадра 820 px",
            "td-move-138-390: строка «Не переедет» не видна",
            "td-move-138-820: строка «Это устройство» не найдена",
            "widths-table-1440: «Подтвердить ход» отступ слева 10.0 px < 24",
            "widths-table-1920: «Подтвердить ход» отступ справа 20.0 px < 24",
            "widths-table-2560: нет widths-table-2560.geo.json",
        ):
            self.assertIn(want, out)
        self.assertIn("geo_check: FAIL", out)

    def test_empty_dir(self):
        with tempfile.TemporaryDirectory() as d:
            rc, out = run(d)
        self.assertEqual(rc, 1, out)
        self.assertIn("нет ни одного", out)

    def test_missing_one_sheet(self):
        with tempfile.TemporaryDirectory() as d:
            for f in os.listdir(GOOD):
                if f != "widths-rules.geo.json":
                    with open(os.path.join(GOOD, f), "rb") as s, open(os.path.join(d, f), "wb") as t:
                        t.write(s.read())
            rc, out = run(d)
        self.assertEqual(rc, 1, out)
        self.assertIn("widths-rules: нет widths-rules.geo.json", out)


if __name__ == "__main__":
    unittest.main()
