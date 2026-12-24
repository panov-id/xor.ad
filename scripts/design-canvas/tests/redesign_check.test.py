#!/usr/bin/env python3
"""redesign_check.py on a temporary repo of minimal sheets: green per rule and one red per condition."""
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "redesign_check.py"
SECTIONS = ("entry", "feed", "talks", "tables", "lost", "spots", "me", "move", "offers")
WIDTHS = (390, 820, 1440)
IDS = [f"{s}-one" for s in SECTIONS]
PROJ = "docs/design/canvas/project"
SRC = "docs/design/canvas/redesign/src"
CSS = ('.ph{--scr:url("data:image/svg+xml,%3Csvg%3E%3C/svg%3E") 0 0/112px 112px,#ebe5da}\n'
       ".brd{background:#ddd5c6}\n.ph{position:absolute;background:var(--scr)}\n"
       ".w390{padding:48px 16px 20px}\n.w390.tabbed .pane{padding-bottom:72px}\n"
       ".w820 .sheet,.w1440 .sheet{margin:-220px 0 0 -240px}\n"
       ".card{padding:20px;gap:12px}\n.hnd{color:var(--accent)}\n"
       ".cap{margin:3px}.toc{padding:5px}.tg h3{padding:6px}.nav button{gap:7px}.fl{margin:-20px 0 0 -20px}\n"
       "@keyframes a{to{opacity:1}}\n@media (prefers-reduced-motion:reduce){.brd *{animation:none !important}}\n")
ROWS = ('<div data-slot="quiet-feed" data-class="sell" data-size="320x100" data-why="w"></div>'
        '<div data-slot="rules" data-class="never" data-size="320x100" data-why="w"></div>'
        '<div data-slot="native" data-class="reserve" data-size="tile" data-why="w"></div>'
        '<i data-slot-example="quiet-feed"><small>Реклама</small><br><b>Кофе</b></i><i data-slot-empty="quiet-feed"></i>')
TS = 'export const AD_SLOTS = {\n  "quiet-feed": { place: "q" },\n  "rules": { place: "r" },\n} as const;\n'
FEED = "rw-feed-390.dc.html"


def frame(section, width, screen=None, inner=None):
    screen = screen or f"{section}-one"
    if inner is None:
        inner = f'<div class="pane"><div class="card">экран {screen} тут</div><p data-said>Привет 🌊</p></div>'
    return f'<section class="ph w{width} s-{section}" data-screen="{screen}" data-width="{width}">{inner}</section>'


def page(body):
    return f"<!doctype html><html><head><helmet><style>\n{CSS}</style></helmet></head><body><div class=\"brd\">{body}</div></body></html>"


class RedesignCheck(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        for d in (PROJ, SRC, "app/src/shell"):
            (self.root / d).mkdir(parents=True)
        self.proj = self.root / PROJ
        (self.root / "docs/design/app-screen-map.csv").write_text(
            "id,route\n" + "".join(f"{i},/\n" for i in IDS), encoding="utf-8")
        (self.root / "app/src/shell/ads-logic.ts").write_text(TS, encoding="utf-8")
        self.sheets = []
        for s in SECTIONS:
            (self.root / SRC / f"{s}.html").write_text(f'<screen id="{s}-one" title="t">x</screen>', encoding="utf-8")
            for w in WIDTHS:
                self.put(f"rw-{s}-{w}.dc.html", page(frame(s, w)))
        toc = "".join(f'<button data-press="toc-{i}">{i}</button>' for i in IDS)
        for w in WIDTHS:
            self.put(f"rw-path-{w}.dc.html", page(toc))
        self.put("rw-ads-map.dc.html", page(ROWS))
        self.canvas()

    def put(self, name, text):
        (self.proj / name).write_text(text, encoding="utf-8")
        if name not in self.sheets:
            self.sheets.append(name)

    def canvas(self, skip=(), other=()):
        boards = {n: {"page": "top" if n in other else "redesign"} for n in self.sheets if n not in skip}
        (self.proj / "canvas.json").write_text(json.dumps({"boards": boards}), encoding="utf-8")

    def edit(self, name, old, new):
        f = self.proj / name
        text = f.read_text(encoding="utf-8")
        self.assertIn(old, text)
        f.write_text(text.replace(old, new), encoding="utf-8")

    def css(self, rule, name=FEED):
        self.edit(name, "</style>", rule + "</style>")

    def body(self, markup, name=FEED):
        self.edit(name, '<div class="pane">', '<div class="pane">' + markup)

    def run_check(self, *args):
        return subprocess.run([sys.executable, "-I", "-B", str(SCRIPT), *args, "--root", str(self.root)],
                              capture_output=True, text=True)

    def green(self, *args):
        r = self.run_check(*args)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def red(self, message, *args):
        r = self.run_check(*args)
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn(message, r.stdout)
        self.assertEqual(r.stderr, "")

    # ----- green -----
    def test_green_all(self):
        for check in ("cover", "charm", "space", "motion", "path", "ads"):
            self.green(check)

    def test_green_section(self):
        (self.proj / "canvas.json").unlink()
        (self.proj / "rw-talks-390.dc.html").unlink()
        for check in ("cover", "charm", "space", "motion"):
            self.green(check, "--section", "feed")

    # ----- cover -----
    def test_cover_no_screen(self):
        self.edit(FEED, "data-screen", "data-demo")
        self.red("rw-*-390: экрана feed-one нет", "cover")

    def test_cover_twice(self):
        self.edit(FEED, "</div></body>", frame("feed", 390) + "</div></body>")
        self.red("экран feed-one на ширине 390 стоит 2 раз", "cover")

    def test_cover_no_sheet(self):
        (self.proj / FEED).unlink()
        self.red("rw-feed-390.dc.html: файла нет", "cover")

    def test_cover_no_board(self):
        self.canvas(skip=(FEED,))
        self.red("rw-feed-390.dc.html: нет в canvas.json boards", "cover")

    def test_cover_other_page(self):
        self.canvas(other=(FEED,))
        self.red("rw-feed-390.dc.html: страница 'top'", "cover")

    def test_cover_no_canvas(self):
        (self.proj / "canvas.json").unlink()
        self.red("нет файла", "cover")

    def test_cover_width_class(self):
        self.edit(FEED, "ph w390", "ph w820")
        self.red("у feed-one класс w820", "cover")

    def test_cover_data_width(self):
        self.edit(FEED, 'data-width="390"', 'data-width="820"')
        self.red("data-width='820', нужны w390", "cover")

    def empty(self, inner):
        self.put(FEED, page(frame("feed", 390, inner=inner)))
        self.red("rw-feed-390.dc.html: feed-one пустой", "cover")

    def test_cover_empty(self):
        self.empty('<div class="pane"> слово </div>')

    def test_cover_only_menu(self):
        for menu in ('<nav class="nav"><svg></svg>Лента Столы</nav>', '<nav class="rail"><svg></svg>a b</nav>',
                     '<div class="bar"><svg></svg>a b</div>'):
            self.empty(menu)

    def test_cover_hidden_text(self):
        self.empty('<div style="display:none">два слова <svg></svg></div><p class="no390">ещё два</p>')

    def test_cover_svg_is_content(self):
        for w in WIDTHS:
            self.put(f"rw-feed-{w}.dc.html", page(frame("feed", w, inner="<svg></svg>")))
        self.green("cover")

    def test_cover_twins(self):
        same = '<div class="pane" id="a" data-press="x">одно и то же</div>'
        self.put(FEED, page(frame("feed", 390, inner=same)))
        self.put("rw-talks-390.dc.html", page(frame("talks", 390, inner='<div class="pane" id="b">одно  и то же</div>')))
        self.red("talks-one повторяет содержимое feed-one", "cover")

    def test_cover_unknown_id(self):
        self.edit(FEED, "</div></body>", frame("feed", 390, "ghost") + "</div></body>")
        self.red("id 'ghost' не из app-screen-map.csv", "cover")

    def test_cover_section_missing_width(self):
        self.edit("rw-feed-820.dc.html", "data-screen", "data-demo")
        self.red("rw-feed-820: экрана feed-one нет", "cover", "--section", "feed")

    def test_cover_section_src_id_unknown(self):
        (self.root / SRC / "feed.html").write_text('<screen id="feed-one"></screen><screen id="ghost"></screen>', encoding="utf-8")
        self.red("feed.html: id 'ghost' не из", "cover", "--section", "feed")

    def test_cover_section_foreign_id(self):
        self.edit(FEED, "</div></body>", frame("feed", 390, "talks-one") + "</div></body>")
        self.red("id 'talks-one' не из раздела feed", "cover", "--section", "feed")

    def test_cover_section_no_src(self):
        (self.root / SRC / "feed.html").unlink()
        self.red("feed.html: файла нет", "cover", "--section", "feed")

    # ----- charm -----
    def test_charm_no_sheet(self):
        (self.proj / FEED).unlink()
        self.red("rw-feed-390.dc.html: файла нет", "charm")

    def test_charm_no_scr(self):
        self.edit(FEED, "--scr:url(", "--old:url(")
        self.red("нет --scr с узором", "charm")

    def test_charm_scr_without_pattern(self):
        self.edit(FEED, "data:image/svg", "data:image/png")
        self.red("нет --scr с узором", "charm")

    def test_charm_no_background(self):
        self.edit(FEED, "background:var(--scr)", "color:red")
        self.red("нет background:var(--scr)", "charm")

    def test_charm_background_overridden_by_rule(self):
        for rule in (".ph{background:#fff}", ".s-feed{background-image:none}", ".brd .w390{background:#000}",
                     "@media (hover:hover){section{background:red}}"):
            with self.subTest(rule):
                self.put(FEED, page(frame("feed", 390)))
                self.css(rule)
                self.red("фон .ph перекрыт", "charm", "--section", "feed")

    def test_charm_background_overridden_by_style(self):
        self.edit(FEED, 'data-width="390"', 'data-width="390" style="background: #fff"')
        self.red("фон .ph перекрыт", "charm")

    def test_charm_scr_overridden_by_style(self):
        self.edit(FEED, 'data-width="390"', 'data-width="390" style="--scr: none"')
        self.red("--scr без узора", "charm")

    def test_charm_houses(self):
        for word in ("house", "facade", "window", "roof", "building"):
            for mark in (f'<i class="{word}"></i>', f'<i id="{word}-1"></i>'):
                with self.subTest(mark):
                    self.put(FEED, page(frame("feed", 390)))
                    self.body(mark)
                    self.red("домов на листах нет", "charm", "--section", "feed")

    def test_charm_terracotta_slabs(self):
        colors = ("#b65b3b", "#A5502F", "#c06442", "#d0714d", "#c56a47", "var(--accent)", "var(--accent-2)")
        for n, cls in enumerate(("pane", "fill", "card", "list", "sheet", "hallo", "card")):
            with self.subTest(cls):
                self.put(FEED, page(frame("feed", 390)))
                self.css(f".{cls}{{background:linear-gradient(1deg,{colors[n]},#fff)}}")
                self.red("терракота заливкой", "charm", "--section", "feed")

    def test_charm_terracotta_frame_and_style(self):
        self.css(".ph{background:var(--accent)}")
        self.red("терракота заливкой", "charm")
        self.put(FEED, page(frame("feed", 390)))
        self.body('<div class="card" style="background-color: #b65b3b">x</div>')
        self.red("терракота заливкой", "charm")

    def test_charm_terracotta_full_cover(self):
        for rule in (".x{width:100%;height:100%;background:#b65b3b}", ".x{inset:0;background:var(--accent)}"):
            with self.subTest(rule):
                self.put(FEED, page(frame("feed", 390)))
                self.css(rule)
                self.red("терракота заливкой", "charm", "--section", "feed")
        for style in ("width:100%;height:100%;background:#b65b3b", "inset:0;background:#b65b3b"):
            with self.subTest(style):
                self.put(FEED, page(frame("feed", 390)))
                self.body(f'<i style="{style}"></i>')
                self.red("терракота заливкой", "charm", "--section", "feed")

    def test_charm_small_terracotta_is_fine(self):
        self.css(".cnt{width:24px;height:24px;background:var(--accent)}.card::selection{color:#b65b3b}")
        self.green("charm")

    def test_charm_no_emoji(self):
        for w in WIDTHS:
            self.edit(f"rw-feed-{w}.dc.html", "🌊", "!")
        self.red("нет эмодзи внутри data-said", "charm")
        self.red("нет эмодзи внутри data-said", "charm", "--section", "feed")
        self.green("charm", "--section", "talks")

    # ----- space -----
    def test_space_no_sheet(self):
        (self.proj / FEED).unlink()
        self.red("rw-feed-390.dc.html: файла нет", "space")

    def bad_rule(self, rule, message="вне шкалы"):
        self.put(FEED, page(frame("feed", 390)))
        self.css(rule)
        self.red(message, "space", "--section", "feed")

    def test_space_css_off_scale(self):
        for prop in ("padding", "padding-left", "margin", "margin-top", "gap", "row-gap", "column-gap"):
            with self.subTest(prop):
                self.bad_rule(f".x{{{prop}:13px}}")

    def test_space_negative_and_mixed(self):
        self.bad_rule(".x{margin:0 -13px}")
        self.bad_rule(".x{padding:8px 10px}")
        self.put(FEED, page(frame("feed", 390)))
        self.css(".x{margin:-12px 0 0 -56px;padding:1px 2px;width:13px}")
        self.green("space")

    def test_space_exceptions_are_narrow(self):
        for rule in (".brd .x{padding:13px}", ".x .sheet{margin:-220px}", ".w390{padding:16px 48px}",
                     ".pane{gap:72px}", ".w390{padding-left:48px}", ".card{padding-bottom:72px}",
                     ".toc,.x{padding:5px}"):
            with self.subTest(rule):
                self.bad_rule(rule)

    def test_space_style_off_scale(self):
        self.body('<div style="margin-left: 13px">x</div>')
        self.red("margin-left:13px вне шкалы", "space")

    def test_space_checks_other_sheets_not_path(self):
        self.css(".x{gap:13px}", "rw-path-390.dc.html")
        self.green("space")
        self.green("charm")
        self.css(".x{gap:13px}", "rw-ads-map.dc.html")
        self.red("rw-ads-map.dc.html: .x: gap:13px вне шкалы", "space")

    def test_space_zero_padding_css(self):
        for cls in ("card", "fld", "btn", "tile", "row", "sq", "chip", "bub", "sheet", "list", "seg"):
            with self.subTest(cls):
                self.bad_rule(f".brd .{cls}{{padding:0 !important}}", "нулевой padding")
        self.bad_rule(".card{padding-top:0px}", "нулевой padding")
        self.bad_rule(".card.sel{padding:0 16px}", "нулевой padding")

    def test_space_zero_padding_style(self):
        self.body('<div class="card" style="padding: 0">x</div>')
        self.red("нулевой padding", "space")

    # ----- motion -----
    def test_motion_no_sheet(self):
        (self.proj / FEED).unlink()
        self.red("rw-feed-390.dc.html: файла нет", "motion")

    def test_motion_still(self):
        self.edit(FEED, "@keyframes a{to{opacity:1}}", "b{transition:none}")
        self.red("rw-feed-390.dc.html: нет ни @keyframes", "motion")

    def test_motion_no_reduced(self):
        self.edit(FEED, "@media (prefers-reduced-motion:reduce)", "@media (hover:hover)")
        self.red("rw-feed-390.dc.html: нет варианта prefers-reduced-motion", "motion")

    # ----- path -----
    def test_path_no_file(self):
        (self.proj / "rw-path-820.dc.html").unlink()
        self.red("rw-path-820.dc.html: файла нет", "path")

    def test_path_no_board(self):
        self.canvas(skip=("rw-path-390.dc.html",))
        self.red("rw-path-390.dc.html: нет в canvas.json boards", "path")

    def test_path_other_page(self):
        self.canvas(other=("rw-path-1440.dc.html",))
        self.red("rw-path-1440.dc.html: страница 'top'", "path")

    def test_path_no_toc(self):
        self.edit("rw-path-1440.dc.html", 'data-press="toc-me-one"', 'data-press="me-one"')
        self.red('rw-path-1440.dc.html: нет data-press="toc-me-one"', "path")

    # ----- ads -----
    def ads(self, old, new, message):
        self.edit("rw-ads-map.dc.html", old, new)
        self.red(message, "ads")

    def test_ads_no_map(self):
        (self.proj / "rw-ads-map.dc.html").unlink()
        self.red("rw-ads-map.dc.html: файла нет", "ads")

    def test_ads_missing_row(self):
        self.ads('data-slot="native"', 'data-x="native"', "строк data-slot=native 0")

    def test_ads_double_row(self):
        self.ads('data-slot="rules"', 'data-slot="quiet-feed"', "строк data-slot=quiet-feed 2")

    def test_ads_extra_key(self):
        self.ads("<i data-slot-example", '<b data-slot="nope"></b><i data-slot-example', "лишний ключ data-slot='nope'")

    def test_ads_empty_size(self):
        self.ads('data-size="tile"', 'data-size=""', "у native пустой data-size")

    def test_ads_empty_why(self):
        self.ads('data-size="tile" data-why="w"', 'data-size="tile"', "у native пустой data-why")

    def test_ads_bad_class(self):
        self.ads('data-class="never"', 'data-class="maybe"', "у rules data-class='maybe'")

    def test_ads_no_example(self):
        self.ads("data-slot-example", "data-x", "нет data-slot-example=quiet-feed")

    def test_ads_blank_example(self):
        self.ads("<small>Реклама</small><br><b>Кофе</b>", "", "quiet-feed: пример пустой или скрытый")

    def test_ads_unmarked_example(self):
        self.ads("<small>Реклама</small>", "<small>Рядом</small>", "quiet-feed: пример пустой или скрытый")

    def test_ads_hidden_example(self):
        self.ads('<i data-slot-example="quiet-feed">', '<i data-slot-example="quiet-feed" style="display: none">',
                 "quiet-feed: пример пустой или скрытый")

    def test_ads_no_empty(self):
        self.ads("data-slot-empty", "data-x", "нет data-slot-empty=quiet-feed")

    def test_ads_example_on_section_sheet(self):
        example = '<i data-slot-example="quiet-feed"><small>Реклама</small><br><b>Кофе</b></i>'
        self.edit("rw-ads-map.dc.html", example, "")
        self.body(example)
        self.green("ads")


if __name__ == "__main__":
    unittest.main()
