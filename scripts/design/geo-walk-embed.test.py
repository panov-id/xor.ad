#!/usr/bin/env python3
"""geo-walk-embed.py --check: green on the repo as it is; red (rc 1, a legible line) when a tile file or the embedded block is changed."""
import os, shutil, subprocess, sys, tempfile, unittest

HERE = os.path.dirname(os.path.abspath(__file__))


def copy_to(tmp):
    d = os.path.join(tmp, "scripts", "design")
    os.makedirs(d)
    for n in ("geo-walk-embed.py", "back-walk.mjs"):
        shutil.copy(os.path.join(HERE, n), d)
    shutil.copytree(os.path.join(HERE, "geo-walk"), os.path.join(d, "geo-walk"))
    return d


def check(d):
    return subprocess.run([sys.executable, "-I", os.path.join(d, "geo-walk-embed.py"), "--check"], capture_output=True, text=True)


class T(unittest.TestCase):
    def test_repo_green(self):
        r = subprocess.run([sys.executable, "-I", os.path.join(HERE, "geo-walk-embed.py"), "--check"], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr)

    def test_tile_changed_is_red(self):
        with tempfile.TemporaryDirectory() as tmp:
            d = copy_to(tmp)
            with open(os.path.join(d, "geo-walk", "34_33.json"), "a") as f:
                f.write(" ")
            r = check(d)
            self.assertEqual(r.returncode, 1)
            self.assertIn("differs from scripts/design/geo-walk", r.stderr)

    def test_block_changed_is_red(self):
        with tempfile.TemporaryDirectory() as tmp:
            d = copy_to(tmp)
            p = os.path.join(d, "back-walk.mjs")
            s = open(p).read().replace('"24_12": ', '"24_13": ', 1)
            open(p, "w").write(s)
            self.assertEqual(check(d).returncode, 1)


if __name__ == "__main__":
    unittest.main()
