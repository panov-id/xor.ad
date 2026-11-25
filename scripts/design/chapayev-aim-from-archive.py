#!/usr/bin/env python3
"""Generate the chapayev aim style in app/tokens/kit.css from the archive sheet 223
(app/src/nd4/raw/s223-chapayev-turn-tablet.gen.tsx, itself generated from docs/newdesign4 kit).

The sheet draws the board on a 40-px grid; the app's aim svg uses a viewBox of 8 cells, so lengths are divided by 40.
The block between the markers in kit.css is replaced; run with --check to fail when kit.css differs from the sheet.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SHEET = ROOT / "app/src/nd4/raw/s223-chapayev-turn-tablet.gen.tsx"
KIT = ROOT / "app/tokens/kit.css"
BEGIN, END = "/* chapayev aim: generated from s223-chapayev-turn-tablet.gen.tsx by scripts/design/chapayev-aim-from-archive.py */", "/* chapayev aim: end */"
CELL = 40.0


def sheet_aim(text: str) -> dict:
    # the shaft: the dashed path; the head: the open chevron right after it
    shaft = re.search(r'<path d="M[\d.]+ [\d.]+ L[\d.]+ [\d.]+" strokeWidth="([\d.]+)" strokeDasharray="([\d.]+) ([\d.]+)"[^>]*"stroke": \'var\(--([a-z-]+)\)\'', text)
    head = re.search(r'<path d="M[\d.]+ [\d.]+ L[\d.]+ [\d.]+ L[\d.]+ [\d.]+" fill="none" strokeWidth="([\d.]+)"', text)
    if not shaft or not head:
        sys.exit("chapayev-aim: the sheet has no dashed aim path or no open head")
    rings = len(re.findall(r"outline|strokeDasharray=\"[\d.]+ [\d.]+\"[^>]*r=", text))
    return {"w": float(shaft.group(1)) / CELL, "dash": float(shaft.group(2)) / CELL, "gap": float(shaft.group(3)) / CELL,
            "color": shaft.group(4), "head_w": float(head.group(1)), "rings": rings}


def block(a: dict) -> str:
    n = lambda v: f"{v:.4g}"
    return "\n".join([
        BEGIN,
        "/* the sheet shows no reach dots and no ring on the picked piece */",
        ".tg-pc[data-reach]:not([data-stand=\"theirs\"]) span { width: 0; }",
        f".tg-aim {{ position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; stroke: var(--{a['color']}); stroke-width: {n(a['w'])}; stroke-dasharray: {n(a['dash'])} {n(a['gap'])}; stroke-linecap: round; fill: none; }}",
        f".tg-aim marker path {{ fill: none; stroke: var(--{a['color']}); stroke-width: {n(a['head_w'] / 5)}; stroke-linecap: round; }}",
        END,
    ])


def main() -> int:
    a = sheet_aim(SHEET.read_text())
    css = KIT.read_text()
    new = block(a)
    if BEGIN in css:
        if css.count(BEGIN) != 1 or css.count(END) != 1 or css.index(END) < css.index(BEGIN):
            sys.exit("chapayev-aim: kit.css has a broken generated block (its begin and end markers do not pair)")
        out = re.sub(re.escape(BEGIN) + r".*?" + re.escape(END), lambda _: new, css, flags=re.S)
    else:
        old = re.compile(r"^\.tg-pc\[data-reach\]:not\(\[data-stand=\"theirs\"\]\) span \{[^\n]*\n\.tg-aim \{[^\n]*\n\.tg-aim marker path \{[^\n]*\n", re.M)
        if not old.search(css):
            sys.exit("chapayev-aim: kit.css has neither the generated block nor the hand-written aim rules")
        out = old.sub(lambda _: new + "\n", css, count=1)
        # the ring on the picked piece: the sheet has none, the theirs-in-reach ring stays
        out = out.replace('.tg-pc[data-picked] span, .tg-pc[data-reach][data-stand="theirs"] span {', '.tg-pc[data-reach][data-stand="theirs"] span {', 1)
    if "--check" in sys.argv:
        if out != css:
            print("chapayev-aim: kit.css differs from sheet 223; run scripts/design/chapayev-aim-from-archive.py")
            return 1
        print("chapayev-aim: kit.css equals sheet 223")
        return 0
    KIT.write_text(out)
    print(f"chapayev-aim: written from sheet 223: {a}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
