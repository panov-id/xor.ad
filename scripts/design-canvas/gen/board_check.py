#!/usr/bin/env python3
"""board_check: T-031. Reads the BUILT widths-table-*.dc.html sheets (not the generator) and checks the checkers board:
  1. every <circle> inside the board <svg> has its centre on a dark square (fill of the <rect> under the centre
     equals the dark fill);
  2. the conversation, "eye" and zoom buttons are not descendants of the board container.
Usage: python3 -I board_check.py [sheets dir]   (default docs/design/canvas/project)
Exit 0 and "board_check: OK 10 sheets", or FAIL lines and exit 1.

How "dark" is decided without the generator's formula: the board has two kinds of squares, told apart by
(fill, fill-opacity). The square at the top-left corner (smallest x, y) is light by the checkers rule; the
dark kind is the other one. The board must have exactly two kinds, 32 squares each.
The board container is the element that is the direct parent of <svg role="img"> (a div position:relative),
not the <svg> itself."""
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

VOID = {"br", "input", "link", "meta", "img", "hr", "source", "wbr", "col", "area", "base", "embed", "param", "track"}
BUTTON_KEYS = ("s.talkOpen", "s.floatShow", "s.zoom")  # conversation, eye, magnifier
HERE = Path(__file__).resolve().parent
DEFAULT_DIR = HERE.parents[2] / "docs/design/canvas/project"


def num(v, d=0.0):
    try:
        return float(v)
    except (TypeError, ValueError):
        return d


def transform_of(s):
    """(tx, ty, sx, sy) for translate()/scale() only; None when something else is used."""
    tx = ty = 0.0
    sx = sy = 1.0
    for name, args in re.findall(r"(\w+)\s*\(([^)]*)\)", s or ""):
        a = [float(x) for x in re.split(r"[\s,]+", args.strip()) if x]
        if name == "translate":
            tx += a[0] * sx
            ty += (a[1] if len(a) > 1 else 0) * sy
        elif name == "scale":
            sx *= a[0]
            sy *= a[1] if len(a) > 1 else a[0]
        else:
            return None
    return tx, ty, sx, sy


class Sheet(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []  # dicts: tag, attrs, container, tf
        self.rects = []  # (x, y, w, h, key)
        self.circles = []  # (cx, cy)
        self.in_board = 0  # depth of board svg
        self.container = None
        self.board_buttons = []  # labels of buttons inside the container
        self.all_labels = []
        self.bad = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        parent = self.stack[-1] if self.stack else None
        node = {"tag": tag, "a": a, "container": False, "tf": (0.0, 0.0, 1.0, 1.0)}
        if tag == "svg" and a.get("role") == "img" and not self.in_board:
            self.in_board = 1
            if parent is not None:
                parent["container"] = True
                self.container = parent
            node["board"] = True
        elif self.in_board:
            ptf = parent["tf"]
            t = transform_of(a.get("transform"))
            if t is None:
                self.bad.append(f"unsupported transform on <{tag}>: {a.get('transform')}")
                t = (0.0, 0.0, 1.0, 1.0)
            node["tf"] = (ptf[0] + t[0] * ptf[2], ptf[1] + t[1] * ptf[3], ptf[2] * t[2], ptf[3] * t[3])
            tx, ty, sx, sy = node["tf"]
            if tag == "rect":
                x, y, w, h = (num(a.get(k)) for k in ("x", "y", "width", "height"))
                key = (a.get("fill"), a.get("fill-opacity"))
                self.rects.append((tx + x * sx, ty + y * sy, w * sx, h * sy, key))
            elif tag == "circle":
                self.circles.append((tx + num(a.get("cx")) * sx, ty + num(a.get("cy")) * sy))
        if tag == "button":
            label = a.get("aria-label", "")
            self.all_labels.append(label)
            if any(p.get("container") for p in self.stack):
                self.board_buttons.append(label)
        if tag not in VOID:
            self.stack.append(node)

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i]["tag"] == tag:
                if self.stack[i].get("board"):
                    self.in_board = 0
                del self.stack[i:]
                return


def check_sheet(path):
    p = Sheet()
    p.feed(path.read_text(encoding="utf-8"))
    name = path.name
    out = [f"FAIL {name}: {m}" for m in p.bad]
    if p.container is None or not p.rects:
        return out + [f"FAIL {name}: board <svg role=img> or its container not found"]
    kinds = {}
    for r in p.rects:
        kinds.setdefault(r[4], []).append(r)
    top_left = min(p.rects, key=lambda r: (r[1], r[0]))
    if len(kinds) != 2 or any(len(v) != 32 for v in kinds.values()):
        return out + [f"FAIL {name}: board squares are not two kinds of 32: {({k: len(v) for k, v in kinds.items()})}"]
    dark = next(k for k in kinds if k != top_left[4])
    for cx, cy in p.circles:
        under = [r for r in p.rects if r[0] <= cx < r[0] + r[2] and r[1] <= cy < r[1] + r[3]]
        if not under:
            out.append(f"FAIL {name}: circle ({cx:g},{cy:g}) is outside every square")
            continue
        if under[0][4] != dark:
            col, row = int(under[0][0] // under[0][2]), int(under[0][1] // under[0][3])
            out.append(f"FAIL {name}: circle ({cx:g},{cy:g}) on a light square (row {row + 1}, col {col + 1})")
    for label in p.board_buttons:
        out.append(f"FAIL {name}: button {label} is inside the board container")
    for key in BUTTON_KEYS:
        needed = key == "s.zoom" or int(re.search(r"-(\d+)", name).group(1)) < 1000
        if needed and not any(key in l for l in p.all_labels):
            out.append(f"FAIL {name}: button {key} not found in the sheet (removed, not moved)")
    return out


def main(argv):
    d = Path(argv[1]) if len(argv) > 1 else DEFAULT_DIR
    sheets = sorted(d.glob("widths-table-*.dc.html"))
    if len(sheets) != 10:
        print(f"FAIL {d}: expected 10 widths-table-* sheets, found {len(sheets)}")
        return 1
    fails = []
    for s in sheets:
        fails += check_sheet(s)
    for f in fails:
        print(f)
    if fails:
        return 1
    print("board_check: OK 10 sheets")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
