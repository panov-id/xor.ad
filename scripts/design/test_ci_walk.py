"""ci-walk.sh against a stand-in `docker`: a broken walk must end red and still leave its frames."""
import base64
import io
import os
import stat
import subprocess
import tarfile
import tempfile
import unittest

SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ci-walk.sh")


def archive(kind):
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz") as tf:
        for name in ("splash-390.png", "report.json"):
            info = tarfile.TarInfo(name)
            info.size = 2
            tf.addfile(info, io.BytesIO(b"{}"))
    body = base64.b64encode(buf.getvalue()).decode()
    return f"====={kind}-TAR-BEGIN=====\n{body}\n====={kind}-TAR-END====="


class T(unittest.TestCase):
    def setUp(self):
        d = tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.d = d.name

    def walk(self, leg, output, rc):
        with open(os.path.join(self.d, "said"), "w") as f:
            f.write(output + "\n")
        fake = os.path.join(self.d, "docker")
        with open(fake, "w") as f:
            f.write(f'#!/bin/sh\necho "$@" > "{self.d}/args"\ncat "{self.d}/said"\nexit {rc}\n')
        os.chmod(fake, os.stat(fake).st_mode | stat.S_IXUSR)
        env = dict(os.environ, PATH=self.d + os.pathsep + os.environ["PATH"])
        r = subprocess.run(["bash", SCRIPT, leg, os.path.join(self.d, "w")], env=env, capture_output=True, text=True)
        return r.returncode, r.stdout + r.stderr

    def frame(self, leg):
        return os.path.isfile(os.path.join(self.d, "w", "shots", leg, "splash-390.png"))

    def test_green_walk(self):
        for leg, kind, said in (("app", "APP-SHOTS", "app-shots walk"), ("node", "APP-WALK-LOST", "app-walk-lost t082")):
            rc, out = self.walk(leg, archive(kind), 0)
            self.assertEqual(rc, 0, out)
            self.assertTrue(self.frame(leg), out)
            with open(os.path.join(self.d, "args")) as f:
                self.assertTrue(f.read().strip().endswith(said))

    def test_broken_walk_is_red_and_keeps_frames(self):
        rc, out = self.walk("node", "walk-node: NOT-REACHED feed path=/ shows=splash\n" + archive("APP-WALK-LOST"), 1)
        self.assertEqual(rc, 1, "a walk that ended with rc=1 passed as green:\n" + out)
        self.assertIn("NOT-REACHED feed", out)
        self.assertTrue(self.frame("node"), out)

    def test_no_archive_is_red(self):
        rc, out = self.walk("app", "app-shots: rc=0 png=0", 0)
        self.assertEqual(rc, 1, out)

    def test_usage(self):
        self.assertEqual(self.walk("web", "", 0)[0], 2)


if __name__ == "__main__":
    unittest.main()
