import contextlib
import importlib.util
import io
import json
import os
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("cdb", os.path.join(HERE, "check-design-baseline.py"))
cdb = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cdb)

BASE = [
    "contrast section > span.nd-dim x1 min 3.04:1 (need 4.5, 13px, \"v 1.0.0\")",
    "stretched-w ul.k-langs > li > button x9 up to 3.66x",
    "gap-y 547px = 46% of main.k-screen[data-screen=splash]",
    "overflow div > p.sr-only clipped x1 (scrollWidth 286px > 8px, \"Not yet\")",
    "measure 828px in div.k-note > div > p",
]


class T(unittest.TestCase):
    def setUp(self):
        self.d = tempfile.TemporaryDirectory()
        self.addCleanup(self.d.cleanup)
        self.base = os.path.join(self.d.name, "base.json")

    def report(self, name, viol, w=390):
        # as measure.mjs writes it: spacing goes to the notes, the rest are violations
        notes = [v for v in viol if v.startswith("spacing")]
        p = os.path.join(self.d.name, name)
        with open(p, "w") as f:
            json.dump({"records": [{"id": "splash", "w": w, "violations": [v for v in viol if v not in notes], "notes": notes}]}, f)
        return p

    def run_main(self, args):
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            rc = cdb.main(args)
        return rc, out.getvalue()

    def written(self):
        r = self.report("r0.json", BASE)
        self.assertEqual(self.run_main([r, "--baseline", self.base, "--write"])[0], 0)

    def test_green_on_baseline(self):
        self.written()
        rc, out = self.run_main([self.report("r1.json", BASE), "--baseline", self.base])
        self.assertEqual(rc, 0, out)

    def test_green_when_only_numbers_change(self):
        self.written()
        changed = [v.replace("3.04", "2.9").replace("x9", "x17").replace("3.66", "6.75").replace("547", "600").replace("286", "300") for v in BASE]
        self.assertNotEqual(changed, BASE)
        rc, out = self.run_main([self.report("r2.json", changed), "--baseline", self.base])
        self.assertEqual(rc, 0, out)
        self.assertNotIn("design: NEW", out)

    def test_red_on_new_violation(self):
        self.written()
        new = BASE + ["stretched-w main > button.splash-cta x1 up to 4.00x"]
        rc, out = self.run_main([self.report("r3.json", new), "--baseline", self.base])
        self.assertEqual(rc, 1, out)
        self.assertIn("design: NEW splash@390 stretched-w main > button.splash-cta", out)

    def test_red_on_new_width(self):
        self.written()
        rc, out = self.run_main([self.report("r4.json", BASE, w=820), "--baseline", self.base])
        self.assertEqual(rc, 1, out)
        self.assertIn("design: NEW splash@820", out)

    def test_gone_is_green_with_hint(self):
        self.written()
        rc, out = self.run_main([self.report("r5.json", BASE[:3]), "--baseline", self.base])
        self.assertEqual(rc, 0, out)
        self.assertIn("design: GONE splash@390 overflow div > p.sr-only", out)

    def test_spacing_key_is_the_set_of_values(self):
        first = self.report("s0.json", ["spacing off-scale 10px,14px x37 of 120"])
        self.assertEqual(self.run_main([first, "--baseline", self.base, "--write"])[0], 0)
        rc, out = self.run_main([self.report("s1.json", ["spacing off-scale 10px,14px x5 of 90"]), "--baseline", self.base])
        self.assertEqual(rc, 0, out)
        self.assertNotIn("design: NEW", out)
        rc, out = self.run_main([self.report("s2.json", ["spacing off-scale 10px,14px,18px x37 of 120"]), "--baseline", self.base])
        self.assertEqual(rc, 1, out)
        self.assertIn("design: NEW splash@390 spacing off-scale 10px,14px,18px", out)

    def test_usage(self):
        self.assertEqual(self.run_main([])[0], 2)


if __name__ == "__main__":
    unittest.main()
