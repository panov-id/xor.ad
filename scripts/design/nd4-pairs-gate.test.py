#!/usr/bin/env python3
import hashlib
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
        # the floor without --min-pairs is the full container measurement (T-066.6: 836 pairs, all archive pairs but the excluded), not 0
        rc, out = run(min_pairs=0)
        self.assertEqual(rc, 0, out)
        with tempfile.TemporaryDirectory() as d:
            for n, txt in (("r", REPORT), ("t", GOOD_TSV), ("b", BRIEF)):
                with open(os.path.join(d, n), "w") as f:
                    f.write(txt)
            p = subprocess.run([sys.executable, GATE, "--report", d + "/r", "--reasons", d + "/t", "--brief", d + "/b"], capture_output=True, text=True)
        self.assertEqual(p.returncode, 1, p.stdout)
        self.assertIn("fewer than MIN_PAIRS=836", p.stdout)

    def test_f_skipped_counted(self):
        rc, out = run(log="no mockup for C3 at 390, skipped\nno mockup for C3 at 820, skipped\n" + GOOD_LOG)
        self.assertEqual(rc, 0, out)
        self.assertIn("skipped=2", out.strip().split("\n")[-1])

    def test_f_no_compared_line(self):
        self.fail_with("has no 'compared' line", log="no mockup for C3 at 390, skipped\n")


def sha(text):
    return hashlib.sha256(text.encode()).hexdigest()


SEEN_AB = "1\tA1\t390\tscreen-a\t1\n2\tB2\t390\tscreen-b\t2\n"
EXC_HEAD = "id\twidth\tkind\treason\n"


class RunFile(unittest.TestCase):
    """--run pairs-run.txt: report, compare.log and inputs must be the ones of one clean run"""

    def setUp(self):
        self.td = tempfile.TemporaryDirectory()
        self.d = self.td.name
        os.makedirs(self.d + "/tree")
        self.put("tree/in.txt", "input one")
        self.put("report", REPORT)
        self.put("tsv", GOOD_TSV)
        self.put("brief", BRIEF)
        self.put("log", GOOD_LOG)
        self.put("seen", SEEN_AB)
        self.put("inv", "n,id,title\n1,A1,a\n2,B2,b\n")
        self.put("exc", EXC_HEAD + "".join("%s\t%d\tno-mockup\tBRIEF_REWORK_EN.md:%d\n" % (i, w, ln) for i, ln in (("A1", 2), ("B2", 3)) for w in (820, 1440)))
        self.inputs_hash = self.hash_now()
        self.write_run()

    def tearDown(self):
        self.td.cleanup()

    def put(self, name, text):
        with open(os.path.join(self.d, name), "w") as f:
            f.write(text)

    def hash_now(self):
        p = subprocess.run([sys.executable, GATE, "--print-inputs-hash", "--inputs", "t", "--root", "t=" + self.d + "/tree"], capture_output=True, text=True)
        self.assertEqual(p.returncode, 0, p.stderr)
        return p.stdout.strip()

    def write_run(self, rc=0, walk_rc=0, report_sha=None, compare_sha=None, inputs=None):
        self.put("run", "nd4-run: report_sha256=%s compare_sha256=%s inputs=%s seen=%s\nnd4-pairs: rc=%d pairs=2 walk_rc=%d\nlog: x.log\n" % (
            report_sha or sha(REPORT), compare_sha or sha(GOOD_LOG), inputs or self.inputs_hash, sha(SEEN_AB), rc, walk_rc))

    def gate(self, with_run=True, with_log=True):
        cmd = [sys.executable, GATE, "--report", self.d + "/report", "--reasons", self.d + "/tsv", "--brief", self.d + "/brief",
               "--min-pairs", "0", "--inputs", "t", "--root", "t=" + self.d + "/tree",
               "--inventory", self.d + "/inv", "--excluded", self.d + "/exc", "--seen", self.d + "/seen"]
        if with_log:
            cmd += ["--compare-log", self.d + "/log"]
        if with_run:
            cmd += ["--run", self.d + "/run"]
        p = subprocess.run(cmd, capture_output=True, text=True)
        return p.returncode, p.stdout

    def fail_with(self, text, **kw):
        rc, out = self.gate(**kw)
        self.assertEqual(rc, 1, out)
        self.assertIn(text, out)

    def test_green(self):
        rc, out = self.gate()
        self.assertEqual(rc, 0, out)

    def test_without_run_as_before(self):
        self.write_run(rc=1)
        rc, out = self.gate(with_run=False)
        self.assertEqual(rc, 0, out)

    def test_a_rc_not_zero(self):
        self.write_run(rc=1)
        self.fail_with("run did not end clean")

    def test_a_walk_rc_not_zero(self):
        self.write_run(walk_rc=1)
        self.fail_with("run did not end clean")

    def test_b_foreign_report(self):
        self.put("report", REPORT.replace("10.00", "10.01"))
        self.fail_with("is not the run's report")

    def test_c_foreign_compare_log(self):
        self.put("log", GOOD_LOG + "extra\n")
        self.fail_with("is not the run's compare.log")

    def test_c_compare_log_required(self):
        self.fail_with("--run needs --compare-log", with_log=False)

    def test_d_inputs_changed(self):
        old = self.inputs_hash
        self.put("tree/in.txt", "input two")
        rc, out = self.gate()
        self.assertEqual(rc, 1, out)
        self.assertIn("run is stale: inputs changed since the measurement (%s != %s)" % (old, self.hash_now()), out)


SEEN_ABC = "1\tA1\t390\tscreen-a\t1\n2\tB2\t390\tscreen-b\t2\n3\tC3\t390\tscreen-c\t3\n"
INV = "n,id,title\n1,A1,a\n2,B2,b\n,M1,moved\n3,C3,c\n"
EXC_HEAD = "id\twidth\tkind\treason\n"
BRIEF2 = "line one\nscreen A1 here\nscreen B2 here\nscreen C3 here\n"


def full_report(skip=(), extra=()):
    rows = ["id,width,score,shot,frame"]
    for i in ("A1", "B2", "C3"):
        for w in (390, 820, 1440):
            if (i, w) not in skip:
                rows.append("%s,%d,10.00,s,ok" % (i, w))
    return "\n".join(rows + list(extra)) + "\n"


def run_complete(report, exc, inv=INV):
    with tempfile.TemporaryDirectory() as d:
        paths = {}
        for name, text in (("report", report), ("exc", exc), ("brief", BRIEF2), ("inv", inv), ("tsv", HEAD), ("seen", SEEN_ABC)):
            paths[name] = os.path.join(d, name)
            with open(paths[name], "w") as f:
                f.write(text)
        cmd = [sys.executable, GATE, "--report", paths["report"], "--reasons", paths["tsv"], "--brief", paths["brief"],
               "--min-pairs", "0", "--inventory", paths["inv"], "--excluded", paths["exc"], "--seen", paths["seen"]]
        p = subprocess.run(cmd, capture_output=True, text=True)
        return p.returncode, p.stdout


class Complete(unittest.TestCase):
    def fail_with(self, text, report, exc):
        rc, out = run_complete(report, exc)
        self.assertEqual(rc, 1, out)
        self.assertIn("nd4-pairs-gate: FAIL", out)
        self.assertIn(text, out)

    def test_green(self):
        rc, out = run_complete(full_report(skip=[("B2", 820)]), EXC_HEAD + "B2\t820\tno-mockup\tBRIEF_REWORK_EN.md:3\n")
        self.assertEqual(rc, 0, out)

    def test_a_missing_pair(self):
        self.fail_with("pair C3 at 1440 is missing: not in the report and not in", full_report(skip=[("C3", 1440)]), EXC_HEAD)

    def test_b_empty_reason(self):
        self.fail_with("B2 at 820 has an empty reason", full_report(skip=[("B2", 820)]), EXC_HEAD + "B2\t820\tno-mockup\t\n")

    def test_c_excluded_but_measured(self):
        self.fail_with("B2 at 820 is excluded but measured", full_report(), EXC_HEAD + "B2\t820\tno-mockup\tBRIEF_REWORK_EN.md:3\n")

    def test_d_unknown_id_and_moved(self):
        self.fail_with("id M1 is not in", full_report(), EXC_HEAD + "M1\t390\tno-screen\tabc1234 x\n")

    def test_d_bad_width(self):
        self.fail_with("width 700 is not one of", full_report(), EXC_HEAD + "B2\t700\tno-screen\tabc1234 x\n")

    def test_d_duplicate(self):
        row = "B2\t820\tno-mockup\tBRIEF_REWORK_EN.md:3\n"
        self.fail_with("duplicate B2 at 820", full_report(skip=[("B2", 820)]), EXC_HEAD + row + row)

    def test_e_reason_format(self):
        r = full_report(skip=[("B2", 820)])
        self.fail_with("no-mockup reason must contain BRIEF_REWORK_EN.md", r, EXC_HEAD + "B2\t820\tno-mockup\tbecause\n")
        self.fail_with("follow-up reason must contain a task id", r, EXC_HEAD + "B2\t820\tfollow-up\tlater\n")

    def test_e_brief_line_without_id(self):
        self.fail_with("brief line 2 does not contain B2", full_report(skip=[("B2", 820)]), EXC_HEAD + "B2\t820\tno-mockup\tBRIEF_REWORK_EN.md:2\n")

    def test_f_follow_up_green(self):
        rc, out = run_complete(full_report(skip=[("B2", 820)]), EXC_HEAD + "B2\t820\tfollow-up\tT-066\n")
        self.assertEqual(rc, 0, out)


if __name__ == "__main__":
    unittest.main()
