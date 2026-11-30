"""nr-*.dc.html (18 files: nr-001..080 and nr-108..262). T-022.3.

Inputs: docs/design/ru-longest.md (the «наш текст» counter per screen) and the archive
docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-night-phone.html (only the icons
<svg> of the screens the boards redraw). The two generators are night_ru_g1.py and night_ru_g2.py.
"""
import importlib.util
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ARCHIVE = "docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-night-phone.html"


def _load(name, params):
    spec = importlib.util.spec_from_file_location(name, HERE / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    mod._P = params
    spec.loader.exec_module(mod)
    return mod


def _items(repo):
    t = (repo / ARCHIVE).read_text(encoding="utf-8")
    items = {}
    for part in re.split(r'<div class="item">', t)[1:]:
        m = re.match(r'\s*<div class="cap">(\d+) ', part)
        if m:
            items[m.group(1)] = part
    return items


def build(out, repo):
    p = {
        "out": Path(out),
        "md": str(repo / "docs/design/ru-longest.md"),
        "items": _items(repo),
    }
    _load("night_ru_g1", p)
    _load("night_ru_g2", p)
