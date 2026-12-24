#!/usr/bin/env python3
"""Checks of the rw-* sheets of the canvas page "redesign" (T-089).

usage: redesign_check.py cover|charm|space|motion [--section <name>] [--root <repo root>]
       redesign_check.py path|ads [--root <repo root>]
  cover   every screen of app-screen-map.csv stands once on each of 390, 820, 1440, is not empty and not a twin
  charm   the frames keep the app background, no houses, no terracotta slabs, emoji in the feed
  space   padding, margin and gap only from the scale; cards, buttons, rows and the like are never without padding
  motion  every section sheet moves and has a reduced-motion variant
  path    rw-path-390/820/1440 stand on the page "redesign" and list every screen
  ads     rw-ads-map names every ad slot once, with class, size and reason; a sold slot has an example and an empty view
--section limits cover (no canvas.json entry needed), charm, space and motion to one section's sheets.
rc=0 ok, rc=1 violations (one "FAIL ..." line each). Only stdlib.
"""
import argparse
import csv
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

SECTIONS = ("entry", "feed", "talks", "tables", "lost", "spots", "me", "move", "offers")
WIDTHS = (390, 820, 1440)
CANVAS = Path("docs/design/canvas/project")
SRC = Path("docs/design/canvas/redesign/src")
SCREENS = Path("docs/design/app-screen-map.csv")
ADS_TS = Path("app/src/shell/ads-logic.ts")
AD_CLASSES = ("sell", "reserve", "never")
MOVES = re.compile(r"@keyframes\s|(?<![-\w])transition(?:-duration)?\s*:\s*(?!none\b|0s\b)")
REDUCED = re.compile(r"@media[^{]*prefers-reduced-motion|matchMedia\([^)]*prefers-reduced-motion")
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
HIDDEN = re.compile(r"display\s*:\s*none|visibility\s*:\s*hidden")
MENU = {"nav", "rail", "bar"}

SCALE = {0, 1, 2, 4, 8, 12, 16, 20, 24, 32, 40, 56}
SPACING = re.compile(r"^(?:padding(?:-[\w-]+)?|margin(?:-[\w-]+)?|(?:grid-)?(?:row-|column-)?gap)$")
# исключения шкалы
FREE = {"cap", "toc", "tg", "nav", "fl"}         # правила этих классов и их потомков; .brd — только сам
FRAME_FIELDS = {48, 72, 80, 84, 96}              # верх и низ кадра .w390 и .pane под меню
PADDED = {"card", "fld", "btn", "tile", "row", "sq", "chip", "bub", "sheet", "list", "seg"}

SLABS = {"ph", "pane", "fill", "card", "list", "sheet", "hallo"}
TERRACOTTA = re.compile(r"#(?:b65b3b|a5502f|c06442|d0714d|c56a47)(?![0-9a-f])|var\(\s*--accent(?:-2)?\s*[,)]", re.I)
HOUSES = {"house", "houses", "facade", "facades", "window", "windows", "roof", "roofs", "building", "buildings"}
EMOJI = re.compile("[\U0001F300-\U0001FAFF\u2600-\u27BF\u2B50\u2B55]")


# ---------- разметка ----------

class Node:
    def __init__(self, tag, attrs):
        self.tag, self.attrs, self.kids = tag, attrs, []
        self.classes = set(attrs.get("class", "").split())


class Sheet(HTMLParser):
    """A tree of the sheet; style and script bodies are collected apart from the text."""

    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.tree = Node("#root", {})
        self.stack, self.css, self.script, self.raw = [self.tree], [], [], None
        self.feed(source)
        self.close()

    def handle_starttag(self, tag, attrs):
        node = Node(tag, {k: v or "" for k, v in attrs})
        self.stack[-1].kids.append(node)
        if tag not in VOID:
            self.stack.append(node)
        if tag in ("style", "script"):
            self.raw = tag

    def handle_endtag(self, tag):
        if tag == self.raw:
            self.raw = None
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        if self.raw == "style":
            self.css.append(data)
        elif self.raw == "script":
            self.script.append(data)
        else:
            self.stack[-1].kids.append(data)

    def elements(self):
        return walk(self.tree)

    def rules(self):
        return css_rules("\n".join(self.css))


def walk(node):
    for k in node.kids:
        if isinstance(k, Node):
            yield k
            yield from walk(k)


def hidden(node):
    return "hidden" in node.attrs or bool(HIDDEN.search(node.attrs.get("style", "")))


def read(path):
    return Sheet(path.read_text(encoding="utf-8"))


# ---------- CSS ----------

def scan(css):
    """(piece, delimiter) pairs; quotes, brackets and comments do not split."""
    buf, quote, depth, i = [], "", 0, 0
    while i < len(css):
        c = css[i]
        if quote:
            buf.append(c)
            if c == "\\":
                buf.append(css[i + 1:i + 2])
                i += 1
            elif c == quote:
                quote = ""
        elif css.startswith("/*", i):
            end = css.find("*/", i + 2)
            i = len(css) if end < 0 else end + 1
            buf.append(" ")
        elif c in "\"'":
            quote = c
            buf.append(c)
        elif c in "([":
            depth += 1
            buf.append(c)
        elif c in ")]":
            depth -= 1
            buf.append(c)
        elif c in "{};" and depth <= 0:
            yield "".join(buf).strip(), c
            buf = []
        else:
            buf.append(c)
        i += 1
    yield "".join(buf).strip(), ""


def decl(piece):
    prop, sep, value = piece.partition(":")
    prop = prop.strip()
    value = re.sub(r"\s*!important\s*$", "", value.strip())
    return (prop if prop.startswith("--") else prop.lower(), value) if sep else None


def css_rules(css):
    """[(selector, [(property, value)])] of every block, those nested in at-rules included."""
    stack, out = [("", [])], []
    for piece, end in scan(css):
        if end == "{":
            stack.append((piece, []))
            continue
        if piece and decl(piece):
            stack[-1][1].append(decl(piece))
        if end == "}" and len(stack) > 1:
            sel, decls = stack.pop()
            if decls:
                out.append((sel, decls))
    return out


def style_decls(node):
    return [d for d in (decl(p) for p, _ in scan(node.attrs.get("style", ""))) if d]


def split_top(text, seps):
    parts, depth, cur = [], 0, ""
    for c in text:
        depth += (c in "([") - (c in ")]")
        if c in seps and depth == 0:
            parts.append(cur)
            cur = ""
        else:
            cur += c
    return [p.strip() for p in parts + [cur] if p.strip()]


def selectors(sel):
    """Every comma part as its list of compounds."""
    return [split_top(part, " \t\r\n>+~") for part in split_top(sel, ",")]


def classes_of(compound):
    return set(re.findall(r"\.([A-Za-z_][\w-]*)", re.sub(r"\([^)]*\)|\[[^\]]*\]", "", compound)))


# ---------- общее ----------

def screen_ids(root):
    f = root / SCREENS
    if not f.is_file():
        return None
    with f.open(encoding="utf-8", newline="") as h:
        return [r["id"] for r in csv.DictReader(h) if r.get("id")]


def boards_of(root):
    f = root / CANVAS / "canvas.json"
    if not f.is_file():
        return None, [f"нет файла {CANVAS}/canvas.json"]
    try:
        return json.loads(f.read_text(encoding="utf-8")).get("boards", {}), []
    except ValueError as e:
        return None, [f"canvas.json не разбирается: {e}"]


def on_page(name, boards):
    if name not in boards:
        return [f"{name}: нет в canvas.json boards"]
    if boards[name].get("page") != "redesign":
        return [f"{name}: страница {boards[name].get('page')!r}, нужна 'redesign'"]
    return []


def section_sheets(root, section):
    """(existing section sheets as (name, section, width), a FAIL line per missing one)."""
    found, errs = [], []
    for s in [section] if section else SECTIONS:
        for w in WIDTHS:
            name = f"rw-{s}-{w}.dc.html"
            if (root / CANVAS / name).is_file():
                found.append((name, s, w))
            else:
                errs.append(f"{name}: файла нет")
    return found, errs


def style_sheets(root, section):
    """Sheets of charm and space: without --section every rw-* one except the path."""
    found, errs = section_sheets(root, section)
    names = [n for n, _, _ in found]
    if not section:
        names += [f.name for f in sorted((root / CANVAS).glob("rw-*.dc.html"))
                  if not f.name.startswith("rw-path-") and f.name not in names]
    return names, {n for n, _, _ in found}, errs


# ---------- cover ----------

def content(frame, width):
    """(visible words outside the menu, has a drawing outside the menu, markup without ids and spaces)."""
    words, drawing, markup = [], False, []

    def go(node, seen):
        nonlocal drawing
        for k in node.kids:
            if isinstance(k, str):
                text = re.sub(r"\s+", "", k)
                if text:
                    markup.append(text)
                    if seen:
                        words.extend(t for t in k.split() if re.search(r"\w", t))
                continue
            if (k.tag == "nav" and "nav" in k.classes) or k.classes & (MENU - {"nav"}):
                continue
            shown = seen and not hidden(k) and f"no{width}" not in k.classes and k.tag not in ("style", "script")
            drawing = drawing or (shown and k.tag == "svg")
            attrs = sorted((a, re.sub(r"\s+", "", v)) for a, v in k.attrs.items()
                           if a not in ("id", "data-screen", "data-press"))
            markup.append(f"<{k.tag}{attrs}>")
            go(k, shown)
            markup.append(f"</{k.tag}>")

    go(frame, not hidden(frame))
    return words, drawing, "".join(markup)


def check_cover(root, section):
    ids = screen_ids(root)
    if not ids:
        return [f"{SCREENS}: файла нет или в нём нет id"]
    want, errs = ids, []
    if section:
        src = root / SRC / f"{section}.html"
        if not src.is_file():
            return [f"{SRC}/{section}.html: файла нет"]
        want = re.findall(r'<screen\s[^>]*?(?<![-\w])id="([^"]*)"', src.read_text(encoding="utf-8"))
        if not want:
            return [f"{SRC}/{section}.html: нет ни одного <screen id>"]
        errs += [f"{section}.html: id {i!r} не из {SCREENS.name}" for i in want if i not in ids]
        boards = None
    else:
        boards, bad = boards_of(root)
        errs += bad
    found, missing = section_sheets(root, section)
    errs += missing
    where, twins = {}, {}
    for name, _, width in found:
        if boards is not None:
            errs += on_page(name, boards)
        for el in read(root / CANVAS / name).elements():
            if "data-screen" not in el.attrs:
                continue
            i = el.attrs["data-screen"]
            where.setdefault((i, width), []).append(name)
            if i not in ids:
                errs.append(f"{name}: id {i!r} не из {SCREENS.name}")
            elif i not in want:
                errs.append(f"{name}: id {i!r} не из раздела {section} (нет в {section}.html)")
            sizes = {c for c in el.classes if re.fullmatch(r"w\d+", c)}
            if sizes != {f"w{width}"} or el.attrs.get("data-width") != str(width):
                errs.append(f"{name}: у {i} класс {' '.join(sorted(sizes)) or 'без ширины'} и data-width="
                            f"{el.attrs.get('data-width')!r}, нужны w{width} и '{width}'")
            words, drawing, markup = content(el, width)
            if len(words) < 2 and not drawing:
                errs.append(f"{name}: {i} пустой: вне меню нет ни двух видимых слов, ни svg")
                continue
            other = twins.setdefault((width, markup), (i, name))
            if other[0] != i:
                errs.append(f"{name}: {i} повторяет содержимое {other[0]} ({other[1]})")
    for i in want:
        for w in WIDTHS:
            sheets = where.get((i, w), [])
            if not sheets:
                errs.append(f"rw-{section or '*'}-{w}: экрана {i} нет")
            elif len(sheets) > 1:
                errs.append(f"{', '.join(sheets)}: экран {i} на ширине {w} стоит {len(sheets)} раз, нужен один")
    return errs


# ---------- charm ----------

def on_frame(compounds, frames):
    """Does the selector's subject hit a .ph element itself (pseudo-elements do not)."""
    subject = compounds[-1]
    if "::" in subject or re.search(r":(before|after)\b", subject):
        return False
    cls, ids = classes_of(subject), set(re.findall(r"#([\w-]+)", subject))
    tag = re.match(r"[a-zA-Z*][\w-]*|\*", subject)
    tag = tag.group(0) if tag else ""
    if "ph" in cls or "data-screen" in subject or "data-demo" in subject:
        return True
    if tag == "*" and not cls:
        return False
    if not (cls or ids or tag == "section"):
        return False
    return any(cls <= f.classes and ids <= {f.attrs.get("id")} and tag in ("", "*", f.tag) for f in frames)


def full_cover(decls):
    d = dict(decls)
    return d.get("inset") in ("0", "0px") or (d.get("width") == "100%" and d.get("height") == "100%")


def charm_sheet(name, s, required):
    errs = []
    elements = list(s.elements())
    frames = [e for e in elements if "ph" in e.classes]
    rules = s.rules()
    if required or frames:
        scr, painted = [], False
        for sel, decls in rules:
            if any(p == [".ph"] for p in selectors(sel)):
                scr += [v for k, v in decls if k == "--scr"]
                painted = painted or any(k == "background" and v == "var(--scr)" for k, v in decls)
        if not scr or "data:image/svg" not in scr[-1]:
            errs.append(f"{name}: .ph: нет --scr с узором data:image/svg")
        if not painted:
            errs.append(f"{name}: .ph: нет background:var(--scr)")
    blocks = [(sel, decls, any(on_frame(p, frames) for p in selectors(sel)),
               any(classes_of(p[-1]) & SLABS for p in selectors(sel))) for sel, decls in rules]
    blocks += [(f"style у <{e.tag} class={e.attrs.get('class', '')!r}>", style_decls(e), "ph" in e.classes,
                bool(e.classes & SLABS)) for e in elements if e.attrs.get("style")]
    for sel, decls, frame, slab in blocks:
        for prop, value in decls:
            if frame and prop == "--scr" and "data:image/svg" not in value:
                errs.append(f"{name}: {sel}: фон кадра перекрыт: --scr без узора")
            if not prop.startswith("background"):
                continue
            if frame and not (prop == "background" and value == "var(--scr)"):
                errs.append(f"{name}: {sel}: фон .ph перекрыт: {prop}:{value[:60]}")
            if (frame or slab or full_cover(decls)) and TERRACOTTA.search(value):
                errs.append(f"{name}: {sel}: терракота заливкой: {prop}:{value[:60]}")
    banned = set()
    for e in elements:
        banned |= {t for t in e.classes | {e.attrs.get("id", "")} if set(re.split(r"[-_]+", t.lower())) & HOUSES}
    for sel, _ in rules:
        bare = re.sub(r"\([^)]*\)|\[[^\]]*\]", "", sel)
        banned |= {t for t in re.findall(r"[.#]([A-Za-z_][\w-]*)", bare) if set(re.split(r"[-_]+", t.lower())) & HOUSES}
    errs += [f"{name}: класс или id {t!r}: домов на листах нет" for t in sorted(banned)]
    return errs


def said_emoji(s):
    return any(EMOJI.search(t) for e in s.elements() if "data-said" in e.attrs
               for n in [e, *walk(e)] for t in n.kids if isinstance(t, str))


def check_charm(root, section):
    names, required, errs = style_sheets(root, section)
    emoji = False
    for name in names:
        s = read(root / CANVAS / name)
        errs += charm_sheet(name, s, name in required or name.startswith("rw-base-"))
        emoji = emoji or (name.startswith("rw-feed-") and said_emoji(s))
    if section in (None, "feed") and not emoji:
        errs.append("rw-feed-*: ни на одном листе ленты нет эмодзи внутри data-said")
    return errs


# ---------- space ----------

def off_scale(value):
    return [x for x in re.findall(r"(-?(?:\d*\.)?\d+)px", value) if abs(float(x)) not in SCALE]


def exempt(compounds, prop, value):
    every = set().union(*(classes_of(c) for c in compounds))
    subject = classes_of(compounds[-1])
    if every & FREE or "brd" in subject:
        return True
    if prop == "margin" and "sheet" in subject and every & {"w820", "w1440"}:
        return True
    return frame_field(subject, prop, value)


def frame_field(classes, prop, value):
    if not classes & {"w390", "pane"} or prop not in ("padding", "padding-top", "padding-bottom"):
        return False
    parts = value.split()
    for i, part in enumerate(parts):
        vertical = prop != "padding" or (len(parts) > 1 and i in (0, 2))
        if any(not (vertical and abs(float(x)) in FRAME_FIELDS) for x in off_scale(part)):
            return False
    return True


def zero_padding(prop, value):
    return prop.startswith("padding") and any(re.fullmatch(r"-?0(?:\.0+)?(?:px|r?em|%)?", p) for p in value.split())


def space_sheet(name, s):
    errs = []
    for sel, decls in s.rules():
        parts = selectors(sel)
        padded = any(classes_of(p[-1]) & PADDED and "::" not in p[-1] for p in parts)
        for prop, value in decls:
            if SPACING.match(prop) and off_scale(value) and not all(exempt(p, prop, value) for p in parts):
                errs.append(f"{name}: {sel}: {prop}:{value} вне шкалы отступов")
            if padded and zero_padding(prop, value):
                errs.append(f"{name}: {sel}: нулевой padding: {prop}:{value}")
    for e in s.elements():
        label = f"style у <{e.tag} class={e.attrs.get('class', '')!r}>"
        for prop, value in style_decls(e):
            free = e.classes & (FREE | {"brd"}) or frame_field(e.classes, prop, value)
            if SPACING.match(prop) and off_scale(value) and not free:
                errs.append(f"{name}: {label}: {prop}:{value} вне шкалы отступов")
            if e.classes & PADDED and zero_padding(prop, value):
                errs.append(f"{name}: {label}: нулевой padding: {prop}:{value}")
    return errs


def check_space(root, section):
    names, _, errs = style_sheets(root, section)
    for name in names:
        errs += space_sheet(name, read(root / CANVAS / name))
    return errs


# ---------- motion, path, ads ----------

def check_motion(root, section):
    found, errs = section_sheets(root, section)
    for name, _, _ in found:
        s = read(root / CANVAS / name)
        styles = [e.attrs["style"] + ";" for e in s.elements() if e.attrs.get("style")]
        code = re.sub(r"/\*.*?\*/", " ", "\n".join(s.css + s.script + styles), flags=re.S)
        if not MOVES.search(code):
            errs.append(f"{name}: нет ни @keyframes, ни transition")
        if not REDUCED.search(code):
            errs.append(f"{name}: нет варианта prefers-reduced-motion")
    return errs


def check_path(root, section):
    ids = screen_ids(root)
    if not ids:
        return [f"{SCREENS}: файла нет или в нём нет id"]
    boards, errs = boards_of(root)
    for w in WIDTHS:
        name = f"rw-path-{w}.dc.html"
        if boards is not None:
            errs += on_page(name, boards)
        f = root / CANVAS / name
        if not f.is_file():
            errs.append(f"{name}: файла нет в {CANVAS}")
            continue
        pressed = {e.attrs.get("data-press") for e in read(f).elements()}
        errs += [f"{name}: нет data-press=\"toc-{i}\"" for i in ids if f"toc-{i}" not in pressed]
    return errs


def slot_keys(root):
    ts = (root / ADS_TS).read_text(encoding="utf-8")
    block = re.search(r"export const AD_SLOTS = \{(.*?)^\} as const", ts, re.S | re.M)
    return re.findall(r'^\s*"?([A-Za-z][\w-]*)"?\s*:\s*\{', block.group(1), re.M) if block else []


def slot_examples(node, out, slots=(), unseen=False):
    """slot -> the visible words inside its data-slot-example."""
    for k in node.kids:
        if isinstance(k, str):
            if k.strip() and not unseen:
                for slot in slots:
                    out[slot].append(k.strip())
        elif k.tag not in ("style", "script"):
            inner = slots
            if "data-slot-example" in k.attrs:
                out.setdefault(k.attrs["data-slot-example"], [])
                inner = slots + (k.attrs["data-slot-example"],)
            slot_examples(k, out, inner, unseen or hidden(k))


def check_ads(root, section):
    if not (root / ADS_TS).is_file():
        return [f"нет файла {ADS_TS}"]
    keys = slot_keys(root)
    if not keys:
        return [f"{ADS_TS}: ключи AD_SLOTS не разобраны"]
    keys.append("native")
    proj = root / CANVAS
    amap = proj / "rw-ads-map.dc.html"
    if not amap.is_file():
        return ["rw-ads-map.dc.html: файла нет"]
    rows = {}
    for e in read(amap).elements():
        if "data-slot" in e.attrs:
            rows.setdefault(e.attrs["data-slot"], []).append(e.attrs)
    examples, empties = {}, set()
    for sheet in sorted(proj.glob("rw-*.dc.html")):
        s = read(sheet)
        slot_examples(s.tree, examples)
        empties |= {e.attrs.get("data-slot-empty") for e in s.elements()}
    errs = [f"rw-ads-map: лишний ключ data-slot={k!r}" for k in rows if k not in keys]
    for k in keys:
        found = rows.get(k, [])
        if len(found) != 1:
            errs.append(f"rw-ads-map: строк data-slot={k} {len(found)}, нужна одна")
            continue
        row = found[0]
        for attr in ("data-size", "data-why"):
            if not row.get(attr, "").strip():
                errs.append(f"rw-ads-map: у {k} пустой {attr}")
        cls = row.get("data-class", "")
        if cls not in AD_CLASSES:
            errs.append(f"rw-ads-map: у {k} data-class={cls!r}, нужно {'|'.join(AD_CLASSES)}")
        if cls == "sell":
            if k not in examples:
                errs.append(f"{k}: продаётся, но ни на одном rw-листе нет data-slot-example={k}")
            elif "Реклама" not in examples[k] or len(examples[k]) < 2:
                errs.append(f"{k}: пример пустой или скрытый, нужны видимые «Реклама» и текст баннера")
            if k not in empties:
                errs.append(f"{k}: продаётся, но ни на одном rw-листе нет data-slot-empty={k}")
    return errs


CHECKS = {"cover": check_cover, "charm": check_charm, "space": check_space, "motion": check_motion,
          "path": check_path, "ads": check_ads}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("check", choices=CHECKS)
    ap.add_argument("--section", choices=SECTIONS)
    ap.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[2])
    a = ap.parse_args()
    if a.section and a.check in ("path", "ads"):
        ap.error(f"--section не относится к {a.check}")
    errs = CHECKS[a.check](a.root, a.section)
    for e in errs:
        print("FAIL " + e)
    print(f"redesign_check {a.check}: " + (f"FAIL {len(errs)}" if errs else "OK"))
    return 1 if errs else 0


if __name__ == "__main__":
    sys.exit(main())
