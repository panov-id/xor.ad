#!/usr/bin/env python3
"""T-037 craft check (stdlib only).

1. kit-header/sheet/slider/tile/card: the "Наведение" card must differ from the "Обычное" card by
   background or box-shadow (computed: <style> class rules + inline style; .is-hover and :hover count as hover).
2. Original sheets nr-108/109/148/160/262 (criterion A4): an icon (svg stroke/fill) inside a button must be
   currentColor or the button's text colour.
   Added sheets nr-125/126/149/161/261: visibility rule instead: contrast of the icon's stroke/fill with its effective
   background >= 3:1 (WCAG 1.4.11). Effective background = background of the nearest ancestor of the icon (span.acc
   etc. inside the button included) whose computed background has hex colour stops: plain hex as is, gradient = mean of
   its hex stops (rgba stops/layers are ignored, i.e. the opaque layer below them is taken). Not found up to the root:
   the `.scr` (else `body`) rule's background of the sheet (the dark-theme screen colour).
3. Same nr sheets: a <button> with text whose class rule (not a bare tag rule) sets a background other than
   none/transparent must not end up with none/transparent after the cascade (e.g. `.acc` beaten by `button.b`).
Cascade: simple compound selectors `tag?(.class)*(:pseudo)?`, specificity (classes+pseudo, tags), then source order,
then inline style; descendant/child/attribute selectors are skipped.

Output: "sheet: state/button: what is wrong". rc 1 on errors or when no sheet is found.
Usage: craft_check.py [project-dir]
"""
import os
import re
import sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DEFAULT_DIR = os.path.join(ROOT, "docs", "design", "canvas", "project")
KITS = ["kit-header", "kit-sheet", "kit-slider", "kit-tile", "kit-card"]
ORIG_NRS = {"nr-108", "nr-109", "nr-148", "nr-160", "nr-262"}
NRS = ["nr-108", "nr-109", "nr-125", "nr-126", "nr-148", "nr-149", "nr-160", "nr-161", "nr-261", "nr-262"]
VOID = {"meta", "link", "br", "img", "input", "hr", "path", "circle", "rect", "line", "polyline", "polygon", "ellipse", "stop"}


class Node:
    def __init__(self, tag, attrs, parent):
        self.tag, self.attrs, self.parent = tag, dict(attrs), parent
        self.children, self.text = [], ""

    def classes(self):
        return set((self.attrs.get("class") or "").split())

    def walk(self):
        yield self
        for c in self.children:
            yield from c.walk()


class Parser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("root", [], None)
        self.cur = self.root
        self.css = ""
        self.in_style = False

    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs, self.cur)
        self.cur.children.append(n)
        if tag == "style":
            self.in_style = True
        if tag not in VOID:
            self.cur = n

    def handle_startendtag(self, tag, attrs):
        self.cur.children.append(Node(tag, attrs, self.cur))

    def handle_endtag(self, tag):
        if tag == "style":
            self.in_style = False
        n = self.cur
        while n is not None and n.tag != tag:
            n = n.parent
        if n is not None and n.parent is not None:
            self.cur = n.parent

    def handle_data(self, data):
        if self.in_style:
            self.css += data
        else:
            self.cur.text += data


def parse(path):
    p = Parser()
    with open(path, encoding="utf-8") as f:
        p.feed(f.read())
    return p.root, rules(p.css)


def decls(body):
    out = {}
    for part in re.split(r";(?![^(]*\))", body):
        if ":" in part:
            k, v = part.split(":", 1)
            out[k.strip().lower()] = v.strip()
    return out


def rules(css):
    """-> [(tag, classes:set, pseudo, specificity, order, decls, selector)] for simple compound selectors."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    out, order = [], 0
    pos = 0
    while True:
        i = css.find("{", pos)
        if i < 0:
            break
        sel = css[pos:i].strip()
        depth, j = 1, i + 1
        while j < len(css) and depth:
            depth += {"{": 1, "}": -1}.get(css[j], 0)
            j += 1
        body = css[i + 1:j - 1]
        pos = j
        if sel.startswith("@"):
            continue
        for s in sel.split(","):
            s = s.strip()
            m = re.fullmatch(r"([a-zA-Z][\w-]*)?((?:\.[\w-]+)*)((?::[\w-]+)?)", s)
            if not m or not (m.group(1) or m.group(2)):
                continue
            tag = (m.group(1) or "").lower()
            cl = set(m.group(2).split(".")[1:])
            order += 1
            spec = (len(cl) + (1 if m.group(3) else 0), 1 if tag else 0)
            out.append((tag, cl, m.group(3), spec, order, decls(body), s))
    return out


def cascade(node, rls, hover=False):
    """-> {prop: (specificity, order, value, selector)} after the cascade; inline style gets selector 'style'."""
    got = {}
    cl = node.classes()
    for tag, rcl, pseudo, spec, order, d, sel in rls:
        if tag and tag != node.tag:
            continue
        if not rcl <= cl:
            continue
        if pseudo and not (pseudo == ":hover" and hover):
            continue
        for k, v in d.items():
            if k not in got or (spec, order) >= got[k][:2]:
                got[k] = (spec, order, v, sel)
    for k, v in decls(node.attrs.get("style") or "").items():
        got[k] = ((99, 0), 10**9, v, "style")
    return got


def computed(node, rls, hover=False):
    return {k: v[2] for k, v in cascade(node, rls, hover).items()}


def norm(v):
    return re.sub(r"\s+", " ", (v or "").strip().lower())


def card_sig(card, rls):
    sig = []
    for n in card.walk():
        if n is card or n.tag in ("b", "svg", "path", "circle"):
            continue
        hover = "is-hover" in n.classes()
        c = computed(n, rls, hover)
        sig.append((norm(c.get("background") or c.get("background-color")), norm(c.get("box-shadow"))))
    return sig


def find_card(root, label):
    for n in root.walk():
        if n.tag in ("b", "span") and n.text.strip() == label and not n.children:
            a = n.parent
            while a is not None and "rise" not in a.classes():
                a = a.parent
            if a is not None:
                yield a


def check_kit(path, name, errs):
    root, rls = parse(path)
    hov = next(find_card(root, "Наведение"), None)
    nor = next(find_card(root, "Обычное"), None)
    if hov is None or nor is None:
        errs.append(f"{name}: Наведение/Обычное: карточка не найдена")
        return
    sh, sn = card_sig(hov, rls), card_sig(nor, rls)
    if sh == sn:
        errs.append(f"{name}: Наведение: background и box-shadow совпадают с «Обычное»")
        return
    # kit with the same element count: at least one element must change; otherwise sets must differ
    if len(sh) == len(sn):
        diff = [(a, b) for a, b in zip(sn, sh) if a != b]
        if not diff:
            errs.append(f"{name}: Наведение: background и box-shadow совпадают с «Обычное»")
    elif set(sh) == set(sn):
        errs.append(f"{name}: Наведение: набор background/box-shadow совпадает с «Обычное»")


def text_color(btn, rls):
    """Button text colour: own, else inherited from the nearest ancestor that sets one."""
    n = btn
    while n is not None and n.tag != "root":
        c = computed(n, rls)
        v = norm(c.get("color"))
        if not v and c.get("font"):
            m = re.search(r"(#[0-9a-f]{3,8}|rgba?\([^)]*\))\s*$", norm(c["font"]))
            v = m.group(1) if m else ""
        if v and v not in ("inherit", "currentcolor"):
            return v
        n = n.parent
    return ""


def hexes(v):
    """Hex colours (#rgb/#rrggbb) in a CSS value -> [(r, g, b)] in source order."""
    out = []
    for h in re.findall(r"#([0-9a-f]{6}|[0-9a-f]{3})\b", norm(v)):
        if len(h) == 3:
            h = "".join(c * 2 for c in h)
        out.append(tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)))
    return out


def lum(c):
    def f(x):
        x /= 255
        return x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])


def contrast(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def hx(c):
    return "#%02x%02x%02x" % tuple(c)


def own_bg(node, rls):
    c = computed(node, rls)
    v = c.get("background") or c.get("background-color") or ""
    hs = hexes(v)
    if not hs or norm(v) in ("none", "transparent"):
        return None
    return tuple(round(sum(h[i] for h in hs) / len(hs)) for i in range(3))


def effective_bg(el, rls):
    n = el.parent
    while n is not None and n.tag != "root":
        bg = own_bg(n, rls)
        if bg:
            return bg
        n = n.parent
    for tag, cl, pseudo, spec, order, d, sel in rls:
        if not pseudo and (cl == {"scr"} and not tag or tag == "body" and not cl):
            hs = hexes(d.get("background") or d.get("background-color"))
            if hs:
                return hs[-1]
    return None


def check_nr_visible(root, rls, name, errs):
    """Added sheets: icon colour vs effective background >= 3:1."""
    for b in root.walk():
        if b.tag != "button" or not "".join(x.text for x in b.walk()).strip():
            continue
        label = norm(b.attrs.get("aria-label")) or norm(b.text) or ".".join(sorted(b.classes()))
        for e in b.walk():
            if e.tag not in ("svg", "path", "circle", "rect", "line", "polyline", "polygon", "ellipse"):
                continue
            st = decls(e.attrs.get("style") or "")
            for prop in ("stroke", "fill"):
                v = norm(st.get(prop) or e.attrs.get(prop))
                ic = hexes(v)
                if not ic:
                    continue
                bg = effective_bg(e, rls)
                if bg is None:
                    errs.append(f"{name}: кнопка «{label[:30]}»: фон иконки {v} не определён")
                    continue
                r = contrast(ic[0], bg)
                if r < 3:
                    errs.append(f"{name}: кнопка «{label[:30]}»: контраст иконки {hx(ic[0])} к фону {hx(bg)} = {r:.2f}:1 < 3")


def check_nr(path, name, errs):
    root, rls = parse(path)
    if name not in ORIG_NRS:
        check_nr_visible(root, rls, name, errs)
        return
    for b in root.walk():
        if b.tag != "button":
            continue
        if not "".join(x.text for x in b.walk()).strip():
            continue  # icon-only button (tab bar, round): state colour, no text to match
        want = text_color(b, rls)
        if not want:
            continue  # no text colour anywhere up the tree: nothing to compare with
        label = norm(b.attrs.get("aria-label")) or norm(b.text) or ".".join(sorted(b.classes()))
        for s in b.walk():
            if s.tag != "svg":
                continue
            for e in s.walk():
                if e.tag == "svg" or e.tag in ("path", "circle", "rect", "line", "polyline", "polygon", "ellipse"):
                    st = decls(e.attrs.get("style") or "")
                    for prop in ("stroke", "fill"):
                        v = norm(st.get(prop) or e.attrs.get(prop))
                        if v in ("", "none", "currentcolor", "inherit"):
                            continue
                        if v != want:
                            errs.append(f"{name}: кнопка «{label[:30]}»: {prop} иконки {v}, цвет текста {want or 'не задан'}")


def check_nr_bg(path, name, errs):
    """A class rule's visible background must survive the cascade on text buttons."""
    root, rls = parse(path)
    off = ("none", "transparent")
    for b in root.walk():
        if b.tag != "button" or not "".join(x.text for x in b.walk()).strip():
            continue
        cl = b.classes()
        want = [(sel, norm(d.get(k))) for tag, rcl, pseudo, spec, o, d, sel in rls
                if rcl and rcl <= cl and not pseudo and (not tag or tag == b.tag)
                for k in ("background", "background-color")
                if k in d and norm(d[k]) not in off and norm(d[k])]
        if not want:
            continue
        got = cascade(b, rls)
        fin = [got[k] for k in ("background", "background-color") if k in got]
        if not fin:
            continue
        top = max(fin, key=lambda x: x[:2])
        if norm(top[2]) in off:
            label = norm(b.attrs.get("aria-label")) or norm(" ".join("".join(x.text for x in b.walk()).split())) or ".".join(sorted(cl))
            errs.append(f"{name}: кнопка «{label[:30]}»: фон {want[0][0]} погашен правилом {top[3]} (background:{norm(top[2])})")


LABEL_NRS = ("nr-125", "nr-126")
LABEL_MAX = 10


def check_nr_labels(path, name, errs):
    """nr-125/126: text in an overflow:hidden element (no nowrap) with a word longer than LABEL_MAX letters needs a
    break point: hyphens:auto on the element or an ancestor, or a soft hyphen (U+00AD / &shy;) in the word."""
    root, rls = parse(path)
    for n in root.walk():
        c = computed(n, rls)
        if "hidden" not in norm(c.get("overflow")) or "nowrap" in norm(c.get("white-space")):
            continue
        a, auto = n, False
        while a is not None and a.tag != "root":
            if norm(computed(a, rls).get("hyphens")) == "auto":
                auto = True
                break
            a = a.parent
        if auto:
            continue
        for w in n.text.split():
            letters = len(re.findall(r"[^\W\d_]", w.replace("­", "")))
            if letters > LABEL_MAX and "­" not in w:
                errs.append(f"{name}: подпись «{w.strip('.,:;')}»: слово {letters} букв без переноса при overflow:hidden")


def main():
    d = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_DIR
    errs, found = [], 0
    for k in KITS:
        p = os.path.join(d, k + ".dc.html")
        if os.path.exists(p):
            found += 1
            check_kit(p, k, errs)
    for k in NRS:
        p = os.path.join(d, k + ".dc.html")
        if os.path.exists(p):
            found += 1
            check_nr(p, k, errs)
            check_nr_bg(p, k, errs)
            if k in LABEL_NRS:
                check_nr_labels(p, k, errs)
    if not found:
        print(f"craft_check: листов нет в {d}")
        return 1
    seen = set()
    for e in errs:
        if e not in seen:
            seen.add(e)
            print(e)
    print(f"craft_check: {'FAIL' if errs else 'OK'} ({len(seen)} ошибок, листов {found})")
    return 1 if errs else 0


if __name__ == "__main__":
    sys.exit(main())
