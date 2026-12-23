import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

CHECK = Path(__file__).resolve().parent / "check-audit.py"
SHOT = "testing/shots/a.png"
SCREENS = ["splash", "splash-lang", "register-name", "feed", "me"]


def finding(fid, w, screen, width="1440", shot=SHOT, head=None):
    out = [head or "### %s · вес %s · %s · %s" % (fid, w, screen, width)]
    if shot is not None:
        out.append("- Кадр: " + shot)
    out += ["- Замер: m", "- Что не так: x", "- Как лучше: y"]
    return "\n".join(out)


def doc(newbie=None, laconic=None, order=("n", "l")):
    if newbie is None:
        newbie = [finding("F01", 5, "splash"), finding("F02", 4, "splash-lang"),
                  finding("F03", 3, "register-name"), finding("F04", 2, "feed")]
    if laconic is None:
        laconic = [finding("F07", 4, "me", "1920")]
    parts = {"n": "## Путь новичка\n" + "\n".join(newbie),
             "l": "## Лаконичность и пустое место\n" + "\n".join(laconic)}
    return "# Аудит\n" + "\n".join(parts[k] for k in order) + "\n## Остальное\n…\n"


class T(unittest.TestCase):
    def setUp(self):
        self.td = tempfile.TemporaryDirectory()
        self.root = Path(self.td.name)
        (self.root / "docs/design").mkdir(parents=True)
        (self.root / "docs/design/app-screen-map.csv").write_text(
            "id,route\n" + "".join("%s,/\n" % s for s in SCREENS), encoding="utf-8")
        (self.root / "testing/shots").mkdir(parents=True)
        (self.root / SHOT).write_bytes(b"\x89PNG")

    def tearDown(self):
        self.td.cleanup()

    def run_check(self, text):
        p = self.root / "audit.md"
        p.write_text(text, encoding="utf-8")
        r = subprocess.run([sys.executable, "-I", str(CHECK), str(p), "--root", str(self.root)],
                           capture_output=True, text=True)
        return r.returncode, r.stdout

    def red(self, text, needle):
        rc, out = self.run_check(text)
        self.assertEqual(rc, 1, out)
        self.assertIn(needle, out)

    def test_green(self):
        rc, out = self.run_check(doc())
        self.assertEqual((rc, out.strip()), (0, "audit: ok, findings=5"))

    def test_no_shot_line(self):
        self.red(doc(laconic=[finding("F07", 4, "me", shot=None)]), "F07: нет или пусто: Кадр")

    def test_shot_missing_file(self):
        self.red(doc(laconic=[finding("F07", 4, "me", shot="testing/shots/none.png")]), "кадр не существует")

    def test_no_weight(self):
        self.red(doc(laconic=[finding("F07", 4, "me", head="### F07 · me · 1920")]), "F07: заголовок не по формату")

    def test_order(self):
        self.red(doc(laconic=[finding("F07", 2, "me"), finding("F08", 4, "me")]), "F08: порядок")

    def test_no_section(self):
        self.red(doc(order=("n",)), "Лаконичность и пустое место: нет раздела")

    def test_newbie_not_first(self):
        self.red(doc(order=("l", "n")), "должен идти первым")

    def test_missing_screen(self):
        nb = [finding("F01", 5, "splash"), finding("F02", 4, "splash-lang"), finding("F03", 3, "register-name")]
        self.red(doc(newbie=nb), "нет находки на экран feed")

    def test_duplicate_id(self):
        self.red(doc(laconic=[finding("F01", 4, "me")]), "F01: номер повторяется")

    def test_bad_weight_width_screen(self):
        self.red(doc(laconic=[finding("F07", 6, "me", "1000")]), "F07: вес 6 вне 1..5")
        self.red(doc(laconic=[finding("F07", 4, "nope")]), "нет в app-screen-map.csv")


if __name__ == "__main__":
    unittest.main()
