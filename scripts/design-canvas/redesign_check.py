#!/usr/bin/env python3
"""Checks of the canvas page "redesign" (T-088).

usage: redesign_check.py path|ads|motion [--root <repo root>]
  path    the main path sheets exist and stand on the page "redesign"
  ads     rd-ads-map names every ad slot once, with class, size and reason; a sold slot has an example and an empty view
  motion  every step on 390 and rd-flow-390 moves, has a reduced-motion variant and a "ms · curve" caption
rc=0 ok, rc=1 violations (one "FAIL ..." line each). Only stdlib.
"""
import argparse
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

STEPS = ("splash", "register", "feed", "card", "match", "chat", "table")
PATH_SHEETS = [f"rd-{s}-{w}.dc.html" for s in STEPS for w in (390, 1440)] + ["rd-flow-390.dc.html", "rd-ads-map.dc.html"]
MOTION_SHEETS = [f"rd-{s}-390.dc.html" for s in STEPS] + ["rd-flow-390.dc.html"]
CLASSES = ("sell", "reserve", "never")
CANVAS = Path("docs/design/canvas/project")
ADS_TS = Path("app/src/shell/ads-logic.ts")
CAPTION = re.compile(r"\d\s*мс\s*·\s*(?:cubic-bezier\(|ease)")
MOVES = re.compile(r"@keyframes\s|(?<![-\w])transition(?:-duration)?\s*:\s*(?!none\b|0s\b)")
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
HIDDEN = re.compile(r"display\s*:\s*none|visibility\s*:\s*hidden")
REDUCED = re.compile(r"@media[^{]*prefers-reduced-motion|matchMedia\([^)]*prefers-reduced-motion")


class Sheet(HTMLParser):
    """Elements' attributes, the visible text, and the code (style and script bodies, style attributes)."""

    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.elements, self.text, self.code, self.raw = [], [], [], None
        self.open, self.examples = [], {}
        self.feed(source)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = {k: v or "" for k, v in attrs}
        self.elements.append(a)
        if tag not in VOID:
            hidden = "hidden" in a or bool(HIDDEN.search(a.get("style", "")))
            self.open.append((tag, a.get("data-slot-example"), hidden))
        if "data-slot-example" in a:
            self.examples.setdefault(a["data-slot-example"], [])
        if a.get("style"):
            self.code.append(a["style"] + ";")
        if tag in ("style", "script"):
            self.raw = tag

    def handle_endtag(self, tag):
        if tag == self.raw:
            self.raw = None
        for i in range(len(self.open) - 1, -1, -1):
            if self.open[i][0] == tag:
                del self.open[i:]
                break

    def handle_data(self, data):
        (self.code if self.raw else self.text).append(data)
        if self.raw or not data.strip() or any(hidden for _, _, hidden in self.open):
            return
        for _, slot, _ in self.open:
            if slot is not None:
                self.examples[slot].append(data.strip())


def read(path):
    return Sheet(path.read_text(encoding="utf-8"))


def check_path(root):
    proj = root / CANVAS
    cj = proj / "canvas.json"
    if not cj.is_file():
        return [f"нет файла {cj}"]
    boards = json.loads(cj.read_text(encoding="utf-8")).get("boards", {})
    errs = []
    for name in PATH_SHEETS:
        if not (proj / name).is_file():
            errs.append(f"{name}: файла нет в {CANVAS}")
        if name not in boards:
            errs.append(f"{name}: нет в canvas.json boards")
        elif boards[name].get("page") != "redesign":
            errs.append(f"{name}: страница {boards[name].get('page')!r}, нужна 'redesign'")
    return errs


def slot_keys(root):
    ts = (root / ADS_TS).read_text(encoding="utf-8")
    block = re.search(r"export const AD_SLOTS = \{(.*?)^\} as const", ts, re.S | re.M)
    return re.findall(r'^\s*"?([A-Za-z][\w-]*)"?\s*:\s*\{', block.group(1), re.M) if block else []


def check_ads(root):
    if not (root / ADS_TS).is_file():
        return [f"нет файла {ADS_TS}"]
    keys = slot_keys(root)
    if not keys:
        return [f"{ADS_TS}: ключи AD_SLOTS не разобраны"]
    keys.append("native")
    proj = root / CANVAS
    amap = proj / "rd-ads-map.dc.html"
    if not amap.is_file():
        return ["rd-ads-map.dc.html: файла нет"]
    rows = {}
    for a in read(amap).elements:
        if "data-slot" in a:
            rows.setdefault(a["data-slot"], []).append(a)
    examples, empties = {}, set()
    for sheet in sorted(proj.glob("rd-*.dc.html")):
        s = read(sheet)
        for k, words in s.examples.items():
            examples.setdefault(k, []).extend(words)
        for a in s.elements:
            empties.add(a.get("data-slot-empty"))
    errs = [f"rd-ads-map: лишний ключ data-slot={k!r}" for k in rows if k not in keys]
    for k in keys:
        found = rows.get(k, [])
        if len(found) != 1:
            errs.append(f"rd-ads-map: строк data-slot={k} {len(found)}, нужна одна")
            continue
        row = found[0]
        for attr in ("data-size", "data-why"):
            if not row.get(attr, "").strip():
                errs.append(f"rd-ads-map: у {k} пустой {attr}")
        cls = row.get("data-class", "")
        if cls not in CLASSES:
            errs.append(f"rd-ads-map: у {k} data-class={cls!r}, нужно {'|'.join(CLASSES)}")
        if cls == "sell":
            if k not in examples:
                errs.append(f"{k}: продаётся, но ни на одном rd-листе нет data-slot-example={k}")
            elif "Реклама" not in examples[k] or len(examples[k]) < 2:
                errs.append(f"{k}: пример пустой или скрытый, нужны видимые «Реклама» и текст баннера")
            if k not in empties:
                errs.append(f"{k}: продаётся, но ни на одном rd-листе нет data-slot-empty={k}")
    return errs


def check_motion(root):
    errs = []
    for name in MOTION_SHEETS:
        f = root / CANVAS / name
        if not f.is_file():
            errs.append(f"{name}: файла нет")
            continue
        s = read(f)
        code = re.sub(r"/\*.*?\*/", " ", "\n".join(s.code), flags=re.S)
        if not MOVES.search(code):
            errs.append(f"{name}: нет ни @keyframes, ни transition")
        if not REDUCED.search(code):
            errs.append(f"{name}: нет варианта prefers-reduced-motion")
        if not CAPTION.search(" ".join(s.text)):
            errs.append(f"{name}: нет подписи «<число> мс · cubic-bezier(…» или «<число> мс · ease…»")
    return errs


CHECKS = {"path": check_path, "ads": check_ads, "motion": check_motion}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("check", choices=CHECKS)
    ap.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[2])
    a = ap.parse_args()
    errs = CHECKS[a.check](a.root)
    for e in errs:
        print("FAIL " + e)
    print(f"redesign_check {a.check}: " + (f"FAIL {len(errs)}" if errs else "OK"))
    return 1 if errs else 0


if __name__ == "__main__":
    sys.exit(main())
