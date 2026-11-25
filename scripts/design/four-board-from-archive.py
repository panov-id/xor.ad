#!/usr/bin/env python3
"""Generate the four-in-a-row board colours in app/tokens/kit.css from the archive sheet 239
(app/src/nd4/raw/s239-four-turn-tablet.gen.tsx, generated from docs/newdesign4).

The sheet draws the board as one svg: a rounded rect tinted by the accent, empty holes, the player's pieces in the
accent and the other side's in the text colour. The block between the markers in kit.css is replaced;
--check fails when kit.css differs from the sheet.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SHEET = ROOT / "app/src/nd4/raw/s239-four-turn-tablet.gen.tsx"
KIT = ROOT / "app/tokens/kit.css"
BEGIN, END = "/* four board: generated from s239-four-turn-tablet.gen.tsx by scripts/design/four-board-from-archive.py */", "/* four board: end */"
ANCHOR = '.tg-cell[data-stand="theirs"] {'


def sheet_board(text: str) -> dict:
    rect = re.search(r'<rect x="0" y="0" width="([\d.]+)" height="([\d.]+)" rx="([\d.]+)" fillOpacity="([\d.]+)" style=\{\{ "fill": \'var\(--([a-z-]+)\)\'', text)
    fills = re.findall(r'<circle [^>]*style=\{\{ "fill": \'var\(--([a-z0-9-]+)(?:, (#[0-9a-f]+))?\)\'', text)
    if not rect or not fills:
        sys.exit("four-board: the sheet has no tinted board rect or no holes")
    kinds = {}
    for var, fallback in fills:
        kinds.setdefault(var, fallback)
    pieces = [v for v in kinds if not v.startswith("kit-")]
    holes = [v for v in kinds if v.startswith("kit-")]
    if len(holes) != 1 or len(pieces) != 2 or "accent" not in pieces:
        sys.exit(f"four-board: expected one hole colour and two piece colours, got {kinds}")
    theirs = next(v for v in pieces if v != "accent")
    r = re.search(r'<circle cx="[\d.]+" cy="[\d.]+" r="([\d.]+)" style=\{\{ "fill"', text)   # a hole, not an icon dot
    w, h = float(rect.group(1)), float(rect.group(2))
    return {"tint": rect.group(5), "tint_pct": round(float(rect.group(4)) * 100), "radius": float(rect.group(3)),
            "w": w, "h": h, "cell_pct": round(200 * float(r.group(1)) / w, 2),
            "hole": f"var(--{holes[0]}, {kinds[holes[0]]})", "mine": "var(--accent)", "theirs": f"var(--{theirs})"}


def block(a: dict) -> str:
    return "\n".join([
        BEGIN,
        "/* the sheet's svg board: 7 equal columns over its whole width, the hole a fixed share of it */",
        f".tg-four {{ width: 100%; aspect-ratio: {a['w']:g} / {a['h']:g}; grid-template-columns: repeat(7, 1fr); container-type: inline-size; border-radius: {a['radius']:g}px; background: color-mix(in srgb, var(--{a['tint']}) {a['tint_pct']}%, transparent); }}",
        ".tg-col { gap: 0; grid-template-rows: repeat(6, 1fr); place-items: center; }",
        f".tg-cell {{ width: {a['cell_pct']:g}cqw; height: {a['cell_pct']:g}cqw; background: {a['hole']}; box-shadow: none; }}",
        f".tg-cell[data-stand=\"mine\"] {{ background: {a['mine']}; box-shadow: none; }}",
        f".tg-cell[data-stand=\"theirs\"] {{ background: {a['theirs']}; box-shadow: none; }}",
        END,
    ])


def main() -> int:
    a = sheet_board(SHEET.read_text())
    css = KIT.read_text()
    new = block(a)
    if BEGIN in css:
        if css.count(BEGIN) != 1 or css.count(END) != 1 or css.index(END) < css.index(BEGIN):
            sys.exit("four-board: kit.css has a broken generated block (its begin and end markers do not pair)")
        out = re.sub(re.escape(BEGIN) + r".*?" + re.escape(END), lambda _: new, css, flags=re.S)
    else:
        i = css.find(ANCHOR)
        if i < 0:
            sys.exit("four-board: kit.css has no theirs-cell rule to put the block after")
        j = css.index("\n", i) + 1
        out = css[:j] + new + "\n" + css[j:]
    if "--check" in sys.argv:
        if out != css:
            print("four-board: kit.css differs from sheet 239; run scripts/design/four-board-from-archive.py")
            return 1
        print("four-board: kit.css equals sheet 239")
        return 0
    KIT.write_text(out)
    print(f"four-board: written from sheet 239: {a}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
