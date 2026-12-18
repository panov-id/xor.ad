#!/usr/bin/env python3
import base64
import hashlib
import io
import os
import subprocess
import sys
import tarfile
import tempfile
import unittest

SAVE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "save-report.py")
REPORT = "id,width,score,shot,frame\nA1,390,10.00,a,ok\nB2,390,20.00,b,ok\n"
COMPARE = "warn: x\n  indented line\ncompared 2 of 2; median 15.00\n"


def sha(t):
    return hashlib.sha256(t.encode()).hexdigest()


SEEN = "1\tA1\t390\tscreen-a\t1\n"


def tar_b64(seen=SEEN):
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz") as t:
        ti = tarfile.TarInfo("./seen.tsv")
        ti.size = len(seen.encode())
        t.addfile(ti, io.BytesIO(seen.encode()))
    return base64.b64encode(buf.getvalue()).decode()


def make_log(report=REPORT, compare=COMPARE, rs=None, cs=None, block=True, seen_sha=None, tar=True):
    out = ["app-nd4-pairs: pass 1 walk_rc=0", "nd4-pairs: rc=0 pairs=2 le15=1 over=1 unexplained=0 skipped=0 mismatch=0",
           "nd4-run: report_sha256=%s compare_sha256=%s inputs=abc seen=%s" % (rs or sha(report), cs or sha(compare), seen_sha or sha(SEEN))]
    if block:
        out += ["=====ND4-COMPARE-BEGIN====="] + compare.rstrip("\n").split("\n") + ["=====ND4-COMPARE-END====="]
    out += ["=====ND4-PAIRS-TAR-BEGIN=====", (tar_b64() if tar else "QUJD"), "=====ND4-PAIRS-TAR-END====="]
    out += ["report: " + l for l in report.rstrip("\n").split("\n")]
    out += ["nd4-pairs: rc=0 pairs=2 le15=1 over=1 unexplained=0 skipped=0 mismatch=0 walk_rc=0"]
    return "\n".join(out) + "\n"


class Save(unittest.TestCase):
    def setUp(self):
        self.td = tempfile.TemporaryDirectory()
        self.d = self.td.name

    def tearDown(self):
        self.td.cleanup()

    def run_save(self, text, name="my.log"):
        log = os.path.join(self.d, name)
        with open(log, "w") as f:
            f.write(text)
        out = os.path.join(self.d, "out")
        p = subprocess.run([sys.executable, SAVE, log, "--out", out], capture_output=True, text=True)
        return p.returncode, p.stderr, out

    def refused(self, text, msg):
        rc, err, out = self.run_save(text)
        self.assertEqual(rc, 2, err)
        self.assertIn(msg, err)
        self.assertFalse(os.path.exists(out), "files were written despite the refusal")

    def test_green(self):
        rc, err, out = self.run_save(make_log())
        self.assertEqual(rc, 0, err)
        with open(out + "/pairs-report.csv") as f:
            self.assertEqual(f.read(), REPORT)
        with open(out + "/pairs-compare.log") as f:
            self.assertEqual(f.read(), COMPARE)
        with open(out + "/pairs-run.txt") as f:
            run = f.read().split("\n")
        self.assertTrue(run[0].startswith("nd4-run: report_sha256=" + sha(REPORT)))
        self.assertTrue(run[1].endswith("walk_rc=0"))
        self.assertEqual(run[2], "log: my.log")
        with open(out + "/pairs-seen.tsv") as f:
            self.assertEqual(f.read(), SEEN)

    def test_foreign_seen_hash(self):
        self.refused(make_log(seen_sha="0" * 64), "seen.tsv from the tar has sha256")

    def test_no_seen_in_tar(self):
        self.refused(make_log(tar=False), "no seen.tsv in the ND4-PAIRS-TAR block")

    def test_foreign_report_hash(self):
        self.refused(make_log(rs="0" * 64), "report.csv rebuilt from the log")

    def test_foreign_compare_hash(self):
        self.refused(make_log(cs="0" * 64), "compare block has sha256")

    def test_no_run_line(self):
        self.refused(make_log().replace("nd4-run: ", "nd4-xx: "), "expected one 'nd4-run:' line")

    def test_no_compare_block(self):
        self.refused(make_log(block=False), "no ND4-COMPARE block")


if __name__ == "__main__":
    unittest.main()
