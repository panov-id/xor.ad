#!/usr/bin/env python3
"""redesign_check.py on a temporary repo: one green case per subcommand and one red per rule."""
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "redesign_check.py"
STEPS = ("splash", "register", "feed", "card", "match", "chat", "table")
SHEETS = [f"rd-{s}-{w}.dc.html" for s in STEPS for w in (390, 1440)] + ["rd-flow-390.dc.html", "rd-ads-map.dc.html"]
STYLE = "<style>@keyframes a{to{opacity:1}}@media (prefers-reduced-motion:reduce){*{animation:none}}</style>"
CAPTION = "<p>280 мс · cubic-bezier(.2,.7,.2,1)</p>"
ROWS = ('<div data-slot="quiet-feed" data-class="sell" data-size="320x100" data-why="w"></div>'
        '<div data-slot="rules" data-class="never" data-size="320x100" data-why="w"></div>'
        '<div data-slot="native" data-class="reserve" data-size="tile" data-why="w"></div>'
        '<i data-slot-example="quiet-feed"><small>Реклама</small><br><b>Кофе</b></i><i data-slot-empty="quiet-feed"></i>')
TS = ('export const AD_SLOTS = {\n  "quiet-feed": { place: "q" },\n  "rules": { place: "r" },\n} as const;\n')


class RedesignCheck(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.proj = self.root / "docs/design/canvas/project"
        self.proj.mkdir(parents=True)
        (self.root / "app/src/shell").mkdir(parents=True)
        (self.root / "app/src/shell/ads-logic.ts").write_text(TS, encoding="utf-8")
        for n in SHEETS:
            (self.proj / n).write_text(STYLE + CAPTION + (ROWS if n == "rd-ads-map.dc.html" else ""), encoding="utf-8")
        self.canvas({n: {"page": "redesign"} for n in SHEETS})

    def canvas(self, boards):
        (self.proj / "canvas.json").write_text(json.dumps({"boards": boards}), encoding="utf-8")

    def edit(self, name, old, new):
        f = self.proj / name
        text = f.read_text(encoding="utf-8")
        self.assertIn(old, text)
        f.write_text(text.replace(old, new), encoding="utf-8")

    def run_check(self, check):
        return subprocess.run([sys.executable, "-I", "-B", str(SCRIPT), check, "--root", str(self.root)],
                              capture_output=True, text=True)

    def red(self, check, message):
        r = self.run_check(check)
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn(message, r.stdout)

    def test_green(self):
        for check in ("path", "ads", "motion"):
            r = self.run_check(check)
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_path_no_file(self):
        (self.proj / "rd-chat-1440.dc.html").unlink()
        self.red("path", "rd-chat-1440.dc.html: файла нет")

    def test_path_no_board(self):
        self.canvas({n: {"page": "redesign"} for n in SHEETS if n != "rd-flow-390.dc.html"})
        self.red("path", "rd-flow-390.dc.html: нет в canvas.json boards")

    def test_path_other_page(self):
        self.canvas({n: {"page": "top" if n == "rd-feed-390.dc.html" else "redesign"} for n in SHEETS})
        self.red("path", "rd-feed-390.dc.html: страница 'top'")

    def test_ads_missing_row(self):
        self.edit("rd-ads-map.dc.html", 'data-slot="native"', 'data-x="native"')
        self.red("ads", "строк data-slot=native 0")

    def test_ads_double_row(self):
        self.edit("rd-ads-map.dc.html", 'data-slot="rules"', 'data-slot="quiet-feed"')
        self.red("ads", "строк data-slot=quiet-feed 2")

    def test_ads_extra_key(self):
        self.edit("rd-ads-map.dc.html", "<i data-slot-example", '<b data-slot="nope"></b><i data-slot-example')
        self.red("ads", "лишний ключ data-slot='nope'")

    def test_ads_empty_size(self):
        self.edit("rd-ads-map.dc.html", 'data-size="tile"', 'data-size=""')
        self.red("ads", "у native пустой data-size")

    def test_ads_empty_why(self):
        self.edit("rd-ads-map.dc.html", 'data-size="tile" data-why="w"', 'data-size="tile"')
        self.red("ads", "у native пустой data-why")

    def test_ads_bad_class(self):
        self.edit("rd-ads-map.dc.html", 'data-class="never"', 'data-class="maybe"')
        self.red("ads", "у rules data-class='maybe'")

    def test_ads_no_example(self):
        self.edit("rd-ads-map.dc.html", "data-slot-example", "data-x")
        self.red("ads", "нет data-slot-example=quiet-feed")

    def test_ads_blank_example(self):
        self.edit("rd-ads-map.dc.html", "<small>Реклама</small><br><b>Кофе</b>", "")
        self.red("ads", "quiet-feed: пример пустой или скрытый")

    def test_ads_unmarked_example(self):
        self.edit("rd-ads-map.dc.html", "<small>Реклама</small>", "<small>Рядом</small>")
        self.red("ads", "quiet-feed: пример пустой или скрытый")

    def test_ads_hidden_example(self):
        self.edit("rd-ads-map.dc.html", '<i data-slot-example="quiet-feed">',
                  '<i data-slot-example="quiet-feed" style="display: none">')
        self.red("ads", "quiet-feed: пример пустой или скрытый")

    def test_ads_no_empty(self):
        self.edit("rd-ads-map.dc.html", "data-slot-empty", "data-x")
        self.red("ads", "нет data-slot-empty=quiet-feed")

    def test_motion_still(self):
        self.edit("rd-card-390.dc.html", "@keyframes a{to{opacity:1}}", "b{transition:none}")
        self.red("motion", "rd-card-390.dc.html: нет ни @keyframes")

    def test_motion_no_reduced(self):
        self.edit("rd-flow-390.dc.html", "@media (prefers-reduced-motion:reduce)", "@media (hover:hover)")
        self.red("motion", "rd-flow-390.dc.html: нет варианта prefers-reduced-motion")

    def test_motion_no_caption(self):
        self.edit("rd-match-390.dc.html", CAPTION, "<p>быстро</p>")
        self.red("motion", "rd-match-390.dc.html: нет подписи")

    def test_motion_no_file(self):
        (self.proj / "rd-table-390.dc.html").unlink()
        self.red("motion", "rd-table-390.dc.html: файла нет")


if __name__ == "__main__":
    unittest.main()
