"""Tests for shots-unpack.py: python3 -I tests/shots_unpack.test.py (stdlib unittest)."""
import base64
import io
import os
import subprocess
import sys
import tarfile
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
UNPACK = os.path.join(HERE, "..", "shots-unpack.py")
# 1x1 PNG
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==")


def make_tar():
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz") as tf:
        for name, data in (("report.csv", b"pair,diff\nhome-820,0.1\n"), ("home-820.png", PNG)):
            ti = tarfile.TarInfo(name)
            ti.size = len(data)
            tf.addfile(ti, io.BytesIO(data))
    return base64.b64encode(buf.getvalue()).decode()


class ShotsUnpack(unittest.TestCase):
    def test_nd4_pairs(self):
        b64 = make_tar()
        body = "noise line\nmore noise\n=====ND4-PAIRS-TAR-BEGIN=====\n"
        body += "\n".join(b64[i:i + 76] for i in range(0, len(b64), 76))
        body += "\n=====ND4-PAIRS-TAR-END=====\ntrailing noise\n"
        with tempfile.TemporaryDirectory() as tmp:
            src = os.path.join(tmp, "out.txt")
            dest = os.path.join(tmp, "dest")
            with open(src, "w") as fh:
                fh.write(body)
            r = subprocess.run([sys.executable, "-I", UNPACK, src, dest, "ND4-PAIRS"], capture_output=True, text=True, timeout=60)
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            for n in ("report.csv", "home-820.png"):
                self.assertTrue(os.path.isfile(os.path.join(dest, n)), f"{n} not unpacked: {r.stdout}{r.stderr}")

    def test_stray_log_line_inside_the_block(self):
        # T-082.7.6: a line of the container's other stream («walk-lost: walk.mjs rc=1») landed between the markers
        b64 = make_tar()
        body = "=====APP-WALK-LOST-TAR-BEGIN=====\nwalk-lost: walk.mjs rc=1\n" + b64 + "\n\n=====APP-WALK-LOST-TAR-END=====\n"
        with tempfile.TemporaryDirectory() as tmp:
            src = os.path.join(tmp, "out.txt")
            dest = os.path.join(tmp, "dest")
            with open(src, "w") as fh:
                fh.write(body)
            r = subprocess.run([sys.executable, "-I", UNPACK, src, dest, "APP-WALK-LOST"], capture_output=True, text=True, timeout=60)
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            self.assertTrue(os.path.isfile(os.path.join(dest, "home-820.png")), r.stdout + r.stderr)


if __name__ == "__main__":
    unittest.main()
