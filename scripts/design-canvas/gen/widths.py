"""widths-{feed,table,me}-*.dc.html (26 files). T-022.1.

Inputs: kit-nav-{phone,tablet,laptop}.dc.html from `out` (written by kit_nav just before)
and the archive screens docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html.
widths-rules.dc.html is handwritten and not generated here.
"""
import importlib.util
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ARCHIVE = "docs/newdesign4/kit/sosed-design-2026-10-29/screens"


def _load(name, params):
    spec = importlib.util.spec_from_file_location(name, HERE / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    mod._P = params
    spec.loader.exec_module(mod)
    return mod


def _nav(path):
    t = Path(path).read_text(encoding="utf-8")
    m = re.search(r"<nav .*?</nav>", t, re.S)
    assert m, f"no <nav> in {path}"
    return m.group(0)


def _scr_bg(repo):
    t = (repo / ARCHIVE / "kypros-phone.html").read_text(encoding="utf-8")
    m = re.search(r'class="scr" style="[^"]*?background:([^"]*)"', t)
    assert m, "no .scr background in kypros-phone.html"
    return m.group(1).strip()


def build(out, repo):
    p = {
        "out": Path(out),
        "bg": _scr_bg(repo),
        "nav_phone": _nav(Path(out) / "kit-nav-phone.dc.html"),
        "nav_tablet": _nav(Path(out) / "kit-nav-tablet.dc.html"),
        "nav_laptop": _nav(Path(out) / "kit-nav-laptop.dc.html"),
    }
    _load("widths_feed", p)
    _load("widths_table", p)
    _load("widths_me", p).main()
