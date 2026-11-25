#!/usr/bin/env python3
"""Generate the battleship placing grid colours in app/tokens/kit.css from the archive sheet 250
(app/src/nd4/raw/s250-battleship-place-tablet.gen.tsx, generated from docs/newdesign4).

The sheet draws the sea as svg rects: every cell a small rounded square tinted by the accent, the ships as
longer rounded bars in the text colour. The block between the markers in kit.css is replaced;
--check fails when kit.css differs from the sheet.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SHEET = ROOT / "app/src/nd4/raw/s250-battleship-place-tablet.gen.tsx"
KIT = ROOT / "app/tokens/kit.css"
BEGIN, END = "/* sea place: generated from s250-battleship-place-tablet.gen.tsx by scripts/design/sea-place-from-archive.py */", "/* sea place: end */"
ANCHOR = ".tg-fleet-grid > span[data-d] {"
RECT = r'<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="([\d.]+)" fillOpacity="([\d.]+)" style=\{\{ "fill": \'var\(--([a-z-]+)\)\''


def sheet_sea(text: str) -> dict:
    rects = re.findall(RECT, text)
    cells = [r for r in rects if r[2] == r[3]]
    ships = [r for r in rects if r[2] != r[3]]
    if len(cells) < 100 or not ships:
        sys.exit(f"sea-place: the sheet has {len(cells)} cells and {len(ships)} ships, want 100 and some")
    c, s = cells[0], ships[0]
    xs = sorted({float(r[0]) for r in cells})
    pitch = xs[1] - xs[0]
    if len({(r[4], r[5], r[6]) for r in cells}) != 1 or len({(r[4], r[5], r[6]) for r in ships}) != 1:
        sys.exit("sea-place: cells or ships are not drawn one way")
    return {"cell_r": float(c[4]), "cell_pct": round(float(c[5]) * 100), "cell_c": c[6], "gap_pct": round(100 * (pitch - float(c[2])) / pitch, 2),
            "ship_r": float(s[4]), "ship_pct": round(float(s[5]) * 100), "ship_c": s[6]}


def block(a: dict) -> str:
    return "\n".join([
        BEGIN,
        ".tg-fleet-grid { background: none; border-radius: 0; }",
        f".tg-fleet-grid > span {{ padding: {a['gap_pct'] / 2:g}%; box-shadow: none; background-color: color-mix(in srgb, var(--{a['cell_c']}) {a['cell_pct']}%, transparent); border-radius: {a['cell_r']:g}px; background-clip: content-box; }}",
        f".tg-fleet-grid > span[data-ship] {{ background-color: color-mix(in srgb, var(--{a['ship_c']}) {a['ship_pct']}%, transparent); border-radius: {a['ship_r']:g}px; }}",
        "/* a ship is one bar: its inner sides stay square (the radius above would undo the earlier side rules) */",
        ".tg-fleet-grid > span[data-l] { border-top-left-radius: 0; border-bottom-left-radius: 0; }",
        ".tg-fleet-grid > span[data-r] { border-top-right-radius: 0; border-bottom-right-radius: 0; }",
        ".tg-fleet-grid > span[data-u] { border-top-left-radius: 0; border-top-right-radius: 0; }",
        ".tg-fleet-grid > span[data-d] { border-bottom-left-radius: 0; border-bottom-right-radius: 0; }",
        END,
    ])


def main() -> int:
    a = sheet_sea(SHEET.read_text())
    css = KIT.read_text()
    new = block(a)
    if BEGIN in css:
        if css.count(BEGIN) != 1 or css.count(END) != 1 or css.index(END) < css.index(BEGIN):
            sys.exit("sea-place: kit.css has a broken generated block (its begin and end markers do not pair)")
        out = re.sub(re.escape(BEGIN) + r".*?" + re.escape(END), lambda _: new, css, flags=re.S)
    else:
        i = css.find(ANCHOR)
        if i < 0:
            sys.exit("sea-place: kit.css has no fleet-grid rule to put the block after")
        j = css.index("\n", i) + 1
        out = css[:j] + new + "\n" + css[j:]
    if "--check" in sys.argv:
        if out != css:
            print("sea-place: kit.css differs from sheet 250; run scripts/design/sea-place-from-archive.py")
            return 1
        print("sea-place: kit.css equals sheet 250")
        return 0
    KIT.write_text(out)
    print(f"sea-place: written from sheet 250: {a}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
