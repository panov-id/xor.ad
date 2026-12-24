#!/usr/bin/env python3
"""Shape check for a Design canvas stored as files in <root>/project/.

Usage: check.py <root> [--page ID --min-boards N] [--require STR]
                       [--expect PATH ...] [--contrast] [--cases]
"""
import argparse
import html
import json
import os
import re
import shutil
import sys
import tempfile
from pathlib import Path

SEG = re.compile(r"^[A-Za-z0-9_][A-Za-z0-9_.-]*$")
EMOJI = re.compile("[\U0001F300-\U0001FAFF☀-➿]")
CHESS = {chr(c) for c in range(0x2654, 0x2660)}  # chess pieces ♔-♟: game symbols, not emoji (kypros-phone.html draws them as text)
SUPPORT = '<script src="./support.js"></script>'
PROPS = re.compile(r"""<script type="text/x-dc" data-dc-script data-props='([^']*)'""")
STYLE = re.compile(r"""style\s*=\s*(?:"([^"]*)"|'([^']*)')""")
COLOR = re.compile(r"(?<![-\w])color\s*:\s*([^;]+)")
BG = re.compile(r"(?<![-\w])background(?:-color)?\s*:\s*([^;]+)")
HEX = re.compile(r"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$")
FORBIDDEN = ["<iframe", "<object", "<embed", "innerHTML", "appendChild"]


def lum(h):
    h = h[1:]
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    ch = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    ch = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in ch]
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]


def ratio(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def allowed_emoji_lines(f=None):
    """RU strings (RU column) of the app-strings table of docs/design/ru-longest.md; none if the file is missing.

    The table is the section «## Строки приложения» (since T-020.6 a «## Легенда» stands before it); a file without
    that heading keeps the old layout: the table before the first «## »."""
    f = Path(f) if f else Path(__file__).resolve().parents[2] / "docs/design/ru-longest.md"
    if not f.is_file():
        return set()
    lines = f.read_text(encoding="utf-8").splitlines()
    if any(l.startswith("## Строки приложения") for l in lines):
        start = next(i for i, l in enumerate(lines) if l.startswith("## Строки приложения")) + 1
        lines = lines[start:]
    out = set()
    for line in lines:
        if line.startswith("## "):
            break
        cells = re.split(r"(?<!\\) \| ", line[2:].rstrip().removesuffix(" |")) if re.match(r"\| \d{3} \| ", line) else []
        if len(cells) == 5:
            out.add(cells[3].replace("\\|", "|"))
    return out


# a neighbour's own words on the rw-* sheets (T-089): people write emoji, the interface does not
SAID = re.compile(r"<(\w+)[^>]*\sdata-said(?=[\s>])[^>]*>[^<]*</\1>")


def stray_emoji(text, allowed):
    """First emoji outside a data-said element and not inside a line that equals an allowed RU string verbatim, else None."""
    text = SAID.sub("", text)
    for chunk in re.split(r"[\n<>]", html.unescape(text)):
        em = next((m for m in EMOJI.finditer(chunk) if m.group() not in CHESS), None)
        if em and chunk.strip() not in allowed:
            return em.group()
    return None


def check(root, page=None, min_boards=None, require=None, expect=(), contrast=False):
    """Returns (errors, board_count, skipped_contrast)."""
    errs, skipped = [], 0
    proj = Path(root) / "project"
    cj = proj / "canvas.json"
    if not cj.is_file():
        return ["canvas: FAIL no project/canvas.json"], 0, 0
    try:
        c = json.loads(cj.read_text(encoding="utf-8"))
    except Exception as e:
        return [f"canvas.json: invalid JSON ({e})"], 0, 0
    if not isinstance(c, dict):
        return ["canvas.json: not an object"], 0, 0
    if c.get("v") != 3:
        errs.append(f"canvas.json: v must be 3, got {c.get('v')!r}")
    for k in ("createdOnFiles", "title", "launch", "pages", "boards", "order", "notes", "designSystems"):
        if k not in c:
            errs.append(f"canvas.json: missing key {k}")
    pages = c.get("pages") if isinstance(c.get("pages"), list) else []
    page_ids = {p.get("id") for p in pages if isinstance(p, dict)}
    boards = c.get("boards") if isinstance(c.get("boards"), dict) else {}
    order = c.get("order") if isinstance(c.get("order"), list) else []
    if set(order) != set(boards) or len(order) != len(set(order)):
        errs.append("canvas.json: order and boards differ: "
                    + ", ".join(sorted(set(order) ^ set(boards))))

    texts = {}
    emoji_ok = allowed_emoji_lines()
    for path, b in boards.items():
        if not path.endswith(".dc.html") or not all(SEG.match(s) for s in path.split("/")):
            errs.append(f"{path}: bad board path")
        if not isinstance(b, dict):
            errs.append(f"{path}: board is not an object")
            continue
        for k in ("x", "y", "w", "h"):
            if not isinstance(b.get(k), (int, float)) or isinstance(b.get(k), bool):
                errs.append(f"{path}: board {k} missing or not a number")
        for k in ("w", "h"):
            v = b.get(k)
            if isinstance(v, (int, float)) and not (40 <= v <= 8000):
                errs.append(f"{path}: board {k}={v} outside 40..8000")
        if "page" in b and b["page"] not in page_ids:
            errs.append(f"{path}: page {b['page']!r} not in pages")
        f = proj / path
        if not f.is_file():
            errs.append(f"{path}: board has no file")
            continue
        t = f.read_text(encoding="utf-8")
        texts[path] = t
        if SUPPORT not in t.splitlines() and SUPPORT not in [l.strip() for l in t.splitlines()]:
            errs.append(f"{path}: no {SUPPORT}")
        if not re.search(r"<x-dc[\s>].*</x-dc>", t, re.S):
            errs.append(f"{path}: no <x-dc>...</x-dc>")
        m = PROPS.search(t)
        if not m:
            errs.append(f"{path}: no <script type=\"text/x-dc\" data-dc-script data-props='...'>")
        else:
            try:
                props = json.loads(html.unescape(m.group(1)))
                if b.get("expand") != "fill":
                    pv = props.get("$preview") if isinstance(props, dict) else None
                    if not isinstance(pv, dict):
                        errs.append(f"{path}: data-props has no $preview")
                    elif (pv.get("width"), pv.get("height")) != (b.get("w"), b.get("h")):
                        errs.append(f"{path}: $preview {pv.get('width')}x{pv.get('height')} "
                                    f"!= board {b.get('w')}x{b.get('h')}")
            except Exception as e:
                errs.append(f"{path}: data-props is not valid JSON ({e})")
        if "class Component extends DCLogic" not in t:
            errs.append(f"{path}: no 'class Component extends DCLogic'")
        for w in FORBIDDEN:
            if w in t:
                errs.append(f"{path}: forbidden {w}")
        if "lorem" in t.lower():
            errs.append(f"{path}: contains lorem")
        em = stray_emoji(t, emoji_ok)
        if em:
            errs.append(f"{path}: emoji U+{ord(em):04X}")
        if contrast:
            for sm in STYLE.finditer(t):
                st = sm.group(1) if sm.group(1) is not None else sm.group(2)
                cm, bm = COLOR.search(st), BG.search(st)
                if not (cm and bm):
                    continue
                fg, bg = cm.group(1).strip(), bm.group(1).strip()
                if HEX.match(fg) and HEX.match(bg):
                    r = ratio(fg, bg)
                    if r < 4.5:
                        errs.append(f"{path}: contrast {fg} on {bg} = {r:.2f}:1 (< 4.5:1)")
                else:
                    skipped += 1

    if proj.is_dir():
        for f in sorted(proj.rglob("*.dc.html")):
            rel = f.relative_to(proj).as_posix()
            if rel.startswith("ds/"):
                continue
            if rel not in boards:
                errs.append(f"{rel}: file is not in canvas.json boards")

    if min_boards is not None or require:
        if page is None:
            errs.append("args: --min-boards/--require need --page")
        else:
            on = [p for p, b in boards.items() if isinstance(b, dict) and b.get("page") == page]
            if min_boards is not None and len(on) < min_boards:
                errs.append(f"canvas.json: page {page!r} has {len(on)} boards, need {min_boards}")
            if require:
                for p in on:
                    if p in texts and require not in texts[p]:
                        errs.append(f"{p}: page {page!r} board lacks required {require!r}")
    for e in expect:
        if e not in boards:
            errs.append(f"{e}: expected board is missing")
    return errs, len(boards), skipped


def report(errs, n, skipped, contrast):
    if errs and errs[0].startswith("canvas: FAIL"):
        print(errs[0])
        return 1
    for e in errs:
        print(e)
    if contrast:
        print(f"contrast: {skipped} style(s) skipped (rgba/gradient/non-hex)")
    if errs:
        print(f"canvas: FAIL {len(errs)}")
        return 1
    print(f"canvas: OK {n} boards")
    return 0


GOOD = """<!doctype html>
<script src="./support.js"></script>
<x-dc><div style="color:#111111;background:#ffffff">Hello</div>%EXTRA%</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":%W%,"height":%H%},"t":"it&#39;s &amp; ok"}'>
class Component extends DCLogic {}
</script>
"""


def make(root, mutate=None):
    proj = Path(root) / "project"
    proj.mkdir(parents=True)
    names = ["a/one.dc.html", "a/two.dc.html"]
    boards = {n: {"x": 0, "y": i * 900, "w": 800, "h": 600, "page": "p1"} for i, n in enumerate(names)}
    canvas = {"v": 3, "createdOnFiles": {"v": 1, "at": "2026-11-30"}, "title": "t", "launch": {},
              "pages": [{"id": "p1", "name": "P1"}], "boards": boards, "order": names,
              "notes": {}, "designSystems": []}
    files = {n: GOOD.replace("%W%", "800").replace("%H%", "600").replace("%EXTRA%", "") for n in names}
    opts = {}
    if mutate:
        mutate(canvas, files, opts)
    (proj / "canvas.json").write_text(json.dumps(canvas), encoding="utf-8")
    for n, t in files.items():
        if t is None:
            continue
        (proj / n).parent.mkdir(parents=True, exist_ok=True)
        (proj / n).write_text(t, encoding="utf-8")
    return opts


def cases():
    base = os.environ.get("TMPDIR") or tempfile.gettempdir()
    tmp = tempfile.mkdtemp(prefix="dc-cases-", dir=base)
    A = "a/one.dc.html"

    def m_nofile(c, f, o): f[A] = None
    def m_noboard(c, f, o): f["a/extra.dc.html"] = f["a/two.dc.html"]
    def m_nosupport(c, f, o): f[A] = f[A].replace(SUPPORT, "")
    def m_preview(c, f, o): f[A] = f[A].replace('"width":800', '"width":801')
    def m_lorem(c, f, o): f[A] = f[A].replace("Hello", "Lorem ipsum")
    def m_emoji(c, f, o): f[A] = f[A].replace("Hello", "Hi \U0001F600")
    def m_emoji_ent(c, f, o): f[A] = f[A].replace("Hello", "Hi &#x1F642;")
    def m_emoji_ok(c, f, o): f[A] = f[A].replace("Hello", "Да, до встречи в 7 &#x1F642;")
    def m_emoji_near(c, f, o): f[A] = f[A].replace("Hello", "Да, до встречи в 7 \U0001F642 завтра")
    def m_said(c, f, o): f[A] = f[A].replace("Hello", "<p data-said>Hi \U0001F642</p>")
    def m_said_out(c, f, o): f[A] = f[A].replace("Hello", "<p data-said>Hi</p>\U0001F642")
    def m_chess(c, f, o): f[A] = f[A].replace("Hello", "Ход \u2654 e1")
    def m_sun(c, f, o): f[A] = f[A].replace("Hello", "Hi \u2600")
    def m_iframe(c, f, o): f[A] = f[A].replace("%EXTRA%", "").replace("</x-dc>", "<iframe></iframe></x-dc>")
    def m_contrast(c, f, o):
        f[A] = f[A].replace("color:#111111;background:#ffffff", "color:#777;background:#888")
        o["contrast"] = True
    def m_page(c, f, o): o.update(page="p1", min_boards=3)
    def m_require(c, f, o): o.update(page="p1", require="prefers-reduced-motion")
    def m_expect(c, f, o): o.update(expect=["a/nope.dc.html"])

    # (name, mutator, expected substring or None for green)
    table = [
        ("green", None, None),
        ("green with --contrast", lambda c, f, o: o.update(contrast=True), None),
        ("board without file", m_nofile, "board has no file"),
        ("file without board", m_noboard, "file is not in canvas.json boards"),
        ("no support.js", m_nosupport, "support.js"),
        ("$preview != w x h", m_preview, "$preview"),
        ("lorem", m_lorem, "lorem"),
        ("emoji", m_emoji, "emoji"),
        ("emoji as entity outside allowed string", m_emoji_ent, "emoji U+1F642"),
        ("emoji in verbatim ru-longest string", m_emoji_ok, None),
        ("emoji symbol, string not verbatim", m_emoji_near, "emoji U+1F642"),
        ("emoji in a neighbour's words (data-said)", m_said, None),
        ("emoji next to data-said, in the interface", m_said_out, "emoji U+1F642"),
        ("chess piece U+2654 in text", m_chess, None),
        ("emoji outside the chess list (U+2600)", m_sun, "emoji U+2600"),
        ("iframe", m_iframe, "forbidden <iframe"),
        ("contrast #777 on #888", m_contrast, "contrast #777 on #888"),
        ("--page under min-boards", m_page, "need 3"),
        ("--require missing", m_require, "lacks required"),
        ("--expect missing", m_expect, "expected board is missing"),
    ]
    ok = 0
    for i, (name, mut, want) in enumerate(table):
        root = Path(tmp) / f"c{i}"
        opts = make(root, mut)
        errs, n, sk = check(root, **opts)
        hit = [e for e in errs if want and want in e]
        passed = (not errs) if want is None else bool(hit)
        ok += passed
        shown = "OK" if want is None and passed else (hit[0] if hit else (errs[0] if errs else "no error raised"))
        print(f"{'PASS' if passed else 'FAIL'} {name}: {shown}")
    # empty root
    errs, _, _ = check(Path(tmp) / "nothing")
    passed = errs == ["canvas: FAIL no project/canvas.json"]
    ok += passed
    print(f"{'PASS' if passed else 'FAIL'} empty root: {errs[0]}")
    # ru-longest.md with a «## Легенда» before the app-strings table (layout since T-020.6)
    md = Path(tmp) / "ru-longest.md"
    md.write_text("# t\n\n## Легенда\n\n- x\n\n## Строки приложения\n\n| экран | место | ключ | RU | символов |\n"
                  "|---|---|---|---|---|\n| 018 | ok | wizard-2:ok | Да, до встречи в 7 \U0001F642 | 20 |\n\n## Наш текст\n",
                  encoding="utf-8")
    passed = "Да, до встречи в 7 \U0001F642" in allowed_emoji_lines(md)
    ok += passed
    print(f"{'PASS' if passed else 'FAIL'} ru-longest: legend before the app-strings table")
    total = len(table) + 2
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"{ok} of {total} passed")
    return 0 if ok == total else 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("root", nargs="?")
    ap.add_argument("--page")
    ap.add_argument("--min-boards", type=int)
    ap.add_argument("--require")
    ap.add_argument("--expect", nargs="+", default=[])
    ap.add_argument("--contrast", action="store_true")
    ap.add_argument("--cases", action="store_true")
    a = ap.parse_args()
    if a.cases:
        return cases()
    errs, n, sk = check(a.root, a.page, a.min_boards, a.require, a.expect, a.contrast)
    return report(errs, n, sk, a.contrast)


if __name__ == "__main__":
    sys.exit(main())
