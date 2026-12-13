#!/usr/bin/env python3
import os
import subprocess
import sys
import tempfile
import unittest

SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "nd4-pairs-gate.py")
TREE = {
    "app/src/a.ts": "alpha",
    "app/index.html": "<html>",
    "depth/core/c.ts": "core",
    "scripts/design/shoot-nd4.mjs": "shoot",
}
# logical prefix -> path inside the "container" layout
CONTAINER = {"app": "src/app", "depth/core": "src/depth/core", "scripts/design": "src/design"}
INPUTS = ["app", "depth/core", "scripts/design/shoot-nd4.mjs"]


def write(base, rel, text):
    p = os.path.join(base, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w") as f:
        f.write(text)


def build(base, container):
    for logical, text in TREE.items():
        rel = logical
        if container:
            for pre, phys in CONTAINER.items():
                if logical == pre or logical.startswith(pre + "/"):
                    rel = phys + logical[len(pre):]
        write(base, rel, text)


def run(base, container, inputs=INPUTS):
    cmd = [sys.executable, SCRIPT, "--print-inputs-hash", "--inputs"] + inputs
    layout = CONTAINER if container else {k: k for k in CONTAINER}
    for pre, phys in layout.items():
        cmd += ["--root", "%s=%s" % (pre, os.path.join(base, phys))]
    p = subprocess.run(cmd, capture_output=True, text=True)
    return p.returncode, p.stdout.strip(), p.stderr


class Hash(unittest.TestCase):
    def setUp(self):
        self.td = tempfile.TemporaryDirectory()
        self.repo = os.path.join(self.td.name, "repo")
        self.cont = os.path.join(self.td.name, "cont")
        build(self.repo, False)
        build(self.cont, True)

    def tearDown(self):
        self.td.cleanup()

    def test_same_hash_both_layouts(self):
        r1, h1, e1 = run(self.repo, False)
        r2, h2, e2 = run(self.cont, True)
        self.assertEqual((r1, r2), (0, 0), e1 + e2)
        self.assertEqual(h1, h2, "repo and container layouts must give one hash (logical paths hashed, not physical)")

    def test_byte_change_changes_hash(self):
        _, base, _ = run(self.repo, False)
        for logical in TREE:
            with self.subTest(logical=logical):
                p = os.path.join(self.repo, logical)
                old = open(p).read()
                write(self.repo, logical, old + "x")
                _, h, _ = run(self.repo, False)
                write(self.repo, logical, old)
                self.assertNotEqual(h, base, "a changed byte in %s must change the hash" % logical)

    def test_node_modules_ignored(self):
        _, base, _ = run(self.repo, False)
        write(self.repo, "app/node_modules/x/y.js", "junk")
        write(self.repo, "app/dist/z.js", "junk")
        _, h, _ = run(self.repo, False)
        self.assertEqual(h, base, "files in node_modules/dist must not affect the hash")

    def test_generated_geo_ignored(self):
        _, base, _ = run(self.repo, False)
        write(self.repo, "app/public/geo/0_1.json", "generated, git-ignored, absent in the container")
        _, h, _ = run(self.repo, False)
        self.assertEqual(h, base, "app/public/geo must not affect the hash")

    def test_missing_input_exit_2(self):
        rc, out, err = run(self.repo, False, INPUTS + ["no/such/input"])
        self.assertEqual(rc, 2, out + err)
        self.assertIn("missing input", err)

    def test_container_roots_map_to_src(self):
        # no /src on the host: the container layout is requested, so the first input is looked up under /src/app
        p = subprocess.run([sys.executable, SCRIPT, "--print-inputs-hash", "--container-roots"], capture_output=True, text=True)
        if os.path.isdir("/src/app"):
            self.skipTest("/src/app exists")
        self.assertEqual(p.returncode, 2, p.stdout + p.stderr)
        self.assertIn("(/src/app)", p.stderr)


if __name__ == "__main__":
    unittest.main()
