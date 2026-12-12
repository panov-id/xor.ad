#!/usr/bin/env python3
import os
import subprocess
import sys
import tempfile
import unittest

GATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "nd4-pairs-gate.py")
BRIEF = "line one\nscreen A1 here\nscreen B2 here\n"
HEAD = "id\twidth\tkind\tbrief_line\n"
REPORT = "id,width,score,shot,frame\nA1,390,10.00,a,ok\nB2,390,20.00,b,ok\n"
GOOD_TSV = HEAD + "B2\t390\towner-decision\t3\n"
GOOD_LOG = "compared 2 of 2; median 15.00; worst: B2 20.00\n"


def run(report=REPORT, tsv=GOOD_TSV, log=GOOD_LOG, min_pairs=0):
    with tempfile.TemporaryDirectory() as d:
        paths = {}
        for name, text in (("report", report), ("tsv", tsv), ("brief", BRIEF), ("log", log)):
            paths[name] = os.path.join(d, name)
            with open(paths[name], "w") as f:
                f.write(text or "")
        cmd = [sys.executable, GATE, "--report", paths["report"], "--reasons", paths["tsv"], "--brief", paths["brief"], "--min-pairs", str(min_pairs)]
        if log is not None:
            cmd += ["--compare-log", paths["log"]]
        p = subprocess.run(cmd, capture_output=True, text=True)
        return p.returncode, p.stdout


class Gate(unittest.TestCase):
    def fail_with(self, text, **kw):
        rc, out = run(**kw)
        self.assertEqual(rc, 1, out)
        self.assertIn("nd4-pairs-gate: FAIL", out)
        self.assertIn(text, out)
        return out

    def test_green(self):
        rc, out = run()
        self.assertEqual(rc, 0, out)
        last = out.strip().split("\n")[-1]
        self.assertEqual(last, "nd4-pairs: rc=0 pairs=2 le15=1 over=1 unexplained=0 skipped=0 mismatch=0")

    def test_a_over_without_reason(self):
        out = self.fail_with("B2 at 390 scores 20.00 > 15", tsv=HEAD)
        self.assertIn("unexplained=1", out)

    def test_b_reason_for_pair_le15(self):
        self.fail_with("A1 at 390 scores 10.00 <= 14", tsv=GOOD_TSV + "A1\t390\towner-decision\t2\n")

    def test_b_reason_in_noise_band(self):
        # T-006.13: a row for a pair at 14.91 (run-to-run noise around 15) is kept; at 13.99 it is stale
        edge = "id,width,score,shot,frame\nA1,390,14.91,a,ok\nB2,390,20.00,b,ok\n"
        rc, out = run(report=edge, tsv=GOOD_TSV + "A1\t390\towner-decision\t2\n")
        self.assertEqual(rc, 0, out)
        self.fail_with("A1 at 390 scores 13.99 <= 14", report=edge.replace("14.91", "13.99"), tsv=GOOD_TSV + "A1\t390\towner-decision\t2\n")

    def test_b_reason_for_missing_pair(self):
        self.fail_with("Z9 at 390 is not in the report", tsv=GOOD_TSV + "Z9\t390\towner-decision\t2\n")

    def test_c_bad_kind(self):
        self.fail_with("kind 'whatever'", tsv=HEAD + "B2\t390\twhatever\t3\n")

    def test_c_brief_line_outside(self):
        self.fail_with("brief_line '99' outside", tsv=HEAD + "B2\t390\towner-decision\t99\n")

    def test_c_brief_line_without_id(self):
        self.fail_with("brief line 2 does not contain B2", tsv=HEAD + "B2\t390\towner-decision\t2\n")

    def test_d_mismatch(self):
        out = self.fail_with("frame=mismatch: A1 at 390", report=REPORT.replace("a,ok", "a,mismatch"))
        self.assertIn("mismatch=1", out)

    def test_e_min_pairs(self):
        rc, out = run(min_pairs=5)
        self.assertEqual(rc, 1, out)
        self.assertIn("fewer than MIN_PAIRS=5", out)

    def test_e_default_floor(self):
        # the floor without --min-pairs is the first container measurement (T-006.3: 725 pairs), not 0
        rc, out = run(min_pairs=0)
        self.assertEqual(rc, 0, out)
        with tempfile.TemporaryDirectory() as d:
            for n, txt in (("r", REPORT), ("t", GOOD_TSV), ("b", BRIEF)):
                with open(os.path.join(d, n), "w") as f:
                    f.write(txt)
            p = subprocess.run([sys.executable, GATE, "--report", d + "/r", "--reasons", d + "/t", "--brief", d + "/b"], capture_output=True, text=True)
        self.assertEqual(p.returncode, 1, p.stdout)
        self.assertIn("fewer than MIN_PAIRS=725", p.stdout)

    def test_f_skipped_counted(self):
        rc, out = run(log="no mockup for C3 at 390, skipped\nno mockup for C3 at 820, skipped\n" + GOOD_LOG)
        self.assertEqual(rc, 0, out)
        self.assertIn("skipped=2", out.strip().split("\n")[-1])

    def test_f_no_compared_line(self):
        self.fail_with("has no 'compared' line", log="no mockup for C3 at 390, skipped\n")


if __name__ == "__main__":
    unittest.main()
