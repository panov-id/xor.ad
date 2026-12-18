#!/usr/bin/env python3
"""T-070.2: nd4-pairs-gate --seen (R1 foreign marker, R2 screen per width, exceptions, seen sha256 in nd4-run)."""
import hashlib
import os
import subprocess
import sys
import tempfile
import unittest

GATE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "nd4-pairs-gate.py")
REASONS = "id\twidth\tkind\tbrief_line\n"
REPORT = "id,width,score,shot,frame\noffer,820,5.00,a,ok\nchat,390,5.00,b,ok\nchat,820,5.00,c,ok\n"
LOG = "compared 3 of 3; median 5.00\n"
INV = "n,id,title\n10,offer,o\n63,offer-exit,x\n11,chat,c\n"
CLEAN = "10\toffer\t820\toffer\t10\n11\tchat\t390\tchat\t11\n11\tchat\t820\tchat\t-\n"


def sha(t):
    return hashlib.sha256(t.encode()).hexdigest()


INV2 = INV + "113,chat-game-board,g\n"


def run(seen=CLEAN, inv=INV, ok=None, run_seen_sha=None, with_run=False, skip_seen=False):
    with tempfile.TemporaryDirectory() as d:
        def w(name, text):
            p = os.path.join(d, name)
            with open(p, "w") as f:
                f.write(text)
            return p
        report, log = w("report", REPORT), w("log", LOG)
        # every inventory pair not in REPORT is excluded so the completeness check stays quiet
        excl = "id\twidth\tkind\treason\n"
        for sid in ("offer-exit", "chat-game-board") if "chat-game-board" in inv else ("offer-exit",):
            for x in (390, 820, 1440):
                excl += "%s\t%d\tno-mockup\tBRIEF_REWORK_EN.md:1\n" % (sid, x)
        excl += "offer\t390\tfollow-up\tT-001\noffer\t1440\tfollow-up\tT-001\nchat\t1440\tfollow-up\tT-001\n"
        cmd = [sys.executable, GATE, "--report", report, "--reasons", w("reasons", REASONS), "--brief", w("brief", "line one offer-exit chat-game-board\n"),
               "--compare-log", log, "--min-pairs", "0", "--inventory", w("inv", inv), "--excluded", w("excl", excl),
               "--screen-ok", w("ok", ok if ok is not None else "# none\nid\twidth\treason\n")]
        if not skip_seen:
            cmd += ["--seen", w("seen", seen)]
        if with_run:
            w("tree", "x")
            tree = ["--root", "t=" + os.path.join(d, "tree"), "--inputs", "t"]
            inh = subprocess.run([sys.executable, GATE, "--print-inputs-hash"] + tree, capture_output=True, text=True).stdout.strip()
            line = "nd4-run: report_sha256=%s compare_sha256=%s inputs=%s seen=%s\nnd4-pairs: rc=0 walk_rc=0\n" % (
                sha(REPORT), sha(LOG), inh, run_seen_sha or sha(seen))
            cmd += ["--run", w("run", line)] + tree
        p = subprocess.run(cmd, capture_output=True, text=True)
        return p.returncode, p.stdout + p.stderr


class Screen(unittest.TestCase):
    def test_clean(self):
        rc, out = run()
        self.assertEqual(rc, 0, out)

    def test_foreign_marker(self):
        rc, out = run(seen="10\toffer\t820\toffer\t63\n11\tchat\t390\tchat\t11\n11\tchat\t820\tchat\t-\n")
        self.assertEqual(rc, 1, out)
        self.assertRegex(out, r"nd4-pairs-gate: FAIL R1 .*offer at 820")

    def test_only_foreign_names_id(self):
        rc, out = run(seen="10\toffer\t820\toffer\t63\n11\tchat\t390\tchat\t11\n11\tchat\t820\tchat\t-\n")
        self.assertEqual(rc, 1, out)
        self.assertIn("R1 foreign marker: offer at 820 shows data-nd4-n 63 (offer-exit), not its own", out)

    def test_own_next_to_foreign_ok(self):
        rc, out = run(seen="10\toffer\t820\toffer\t10\n11\tchat\t390\tchat\t63,11\n11\tchat\t820\tchat\t-\n")
        self.assertEqual(rc, 0, out)

    def test_screen_differs(self):
        rc, out = run(seen="10\toffer\t820\toffer\t10\n11\tchat\t390\tchat:1\t11\n11\tchat\t820\tchat\t-\n")
        self.assertEqual(rc, 1, out)
        self.assertRegex(out, r"nd4-pairs-gate: FAIL R2 .*chat")

    def test_exception(self):
        bad = "10\toffer\t820\toffer\t63\n11\tchat\t390\tchat:1\t11\n11\tchat\t820\tchat\t-\n"
        rc, out = run(seen=bad, ok="id\twidth\treason\noffer\t820\tx\nchat\t*\ty\n")
        self.assertEqual(rc, 0, out)

    def test_last_line_wins_clean(self):
        # first line of chat 820 is foreign with another screen, the last (hand shot overwrote the frame) is clean
        rc, out = run(seen="10\toffer\t820\toffer\t10\n11\tchat\t390\tchat\t11\n10\tchat\t820\tinbox\t63\n11\tchat\t820\tchat\t11\n")
        self.assertEqual(rc, 0, out)

    def test_last_line_wins_foreign(self):
        rc, out = run(seen="10\toffer\t820\toffer\t10\n11\tchat\t390\tchat\t11\n11\tchat\t820\tchat\t11\n10\tchat\t820\tchat\t63\n")
        self.assertNotEqual(rc, 0, out)
        self.assertIn("R1 foreign marker: chat at 820", out)

    def test_hand_prefix_not_judged_by_r1(self):
        rc, out = run(seen=CLEAN + "113\tchat-game-board\t390\tchat\thand:11\n", inv=INV2)
        self.assertEqual(rc, 0, out)

    def test_no_prefix_foreign_fails_with_id(self):
        rc, out = run(seen=CLEAN + "113\tchat-game-board\t390\tchat\t11\n", inv=INV2)
        self.assertNotEqual(rc, 0, out)
        self.assertIn("R1 foreign marker: chat-game-board at 390", out)

    def test_no_seen(self):
        rc, out = run(skip_seen=True)
        self.assertEqual(rc, 1, out)
        self.assertIn("--seen is required", out)

    def test_three_columns(self):
        rc, out = run(seen="10\toffer\t820\n")
        self.assertEqual(rc, 1, out)
        self.assertIn("need 5 columns", out)

    def test_run_seen_sha_ok(self):
        rc, out = run(with_run=True)
        self.assertEqual(rc, 0, out)

    def test_run_seen_sha_mismatch(self):
        rc, out = run(with_run=True, run_seen_sha="0" * 64)
        self.assertEqual(rc, 1, out)
        self.assertIn("is not the run's seen.tsv", out)


if __name__ == "__main__":
    unittest.main()
