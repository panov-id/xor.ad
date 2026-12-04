#!/usr/bin/env python3
"""notes_check: no service note may sit inside a device frame.

Usage: python3 -I notes_check.py [DIR]   (DIR default: docs/design/canvas/project)
Prints "FAIL <sheet> <note class> in <frame class>" per violation and a total line.
rc=1 on violations, 0 otherwise. Only stdlib. Rule: docs/design/canvas/RULES_RU.md.
"""
import os
import sys
from html.parser import HTMLParser

# Device frame = the phone/tablet/laptop screen: interface only, no service notes inside.
# These classes are frames by themselves (found in the sheets, see RULES_RU.md).
FRAME_CLASSES = ("ph", "dev", "phone", "frame")
# `scr` is a frame only when it IS the screen (no FRAME_CLASSES element inside);
# in sheets where it is a board holding .ph/.dev/.phone/.frame, those inner ones are the frames.
SCR_CLASS = "scr"
# Tags that can be a frame (excludes <p class="ph"> placeholders etc.).
FRAME_TAGS = ("div", "section", "main", "article", "aside")
# Service notes: explanations, "как надо" / "убрать" markers, verdicts, sheet labels.
# An entry is "class" (any tag) or "tag.class" when the bare class is also used by the interface:
# i.badge is a counter on a button, span.tag is a status chip, .side is a column of a UI row.
NOTE_CLASSES = ("dnote", "enote", "lnote", "note", "ann", "verdict", "span.badge", "em.tag", "aside.side",
                "dash", "mark")
# A frame descendant whose OWN text holds one of these is a service note whatever its class (or none).
# Match is case-sensitive, on the element's own text nodes (not on descendants' text).
NOTE_TEXT = ("Решено", "архив, лист", "как надо", "наш текст", "наше:", "убрать")
# Elements that are interface despite a marker word: (sheet name prefix, text fragment) -> reason.
TEXT_EXCEPTIONS = {
    ("ed-solo-", "Решено!"): "ed-solo-*.dc.html: «Решено!» is the puzzle-solved title of the app screen (span.bold, 22px), interface text",
}
# Whole sheets that have no device frame: their .scr is a rule specimen (a width column with a ruler and a «Правило»
# table), not an app screen, so service text inside it is the specimen itself. Prefix -> reason (RULES_RU.md «Листы-образцы»).
SPEC_SHEETS = {
    "wrap-": "wrap-title/button/caption-*: spec sheets of the wrap/ellipsis rules (wrap.py), .scr = width specimen "
             "(«колонка 362 px», ruler, «Правило» panel — wrap-caption-390.dc.html:53-66), not an app screen",
}

VOID = {"br", "img", "input", "meta", "link", "hr", "source", "wbr", "col", "area", "base", "embed", "track", "param"}
DEFAULT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "docs", "design", "canvas", "project")


class Node:
    __slots__ = ("tag", "classes", "parent", "children", "text")

    def __init__(self, tag, classes, parent):
        self.tag, self.classes, self.parent, self.children, self.text = tag, classes, parent, [], ""


class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("#root", (), None)
        self.cur = self.root
        self.nodes = []

    def handle_starttag(self, tag, attrs):
        cls = tuple((dict(attrs).get("class") or "").split())
        n = Node(tag, cls, self.cur)
        self.cur.children.append(n)
        self.nodes.append(n)
        if tag not in VOID:
            self.cur = n

    def handle_startendtag(self, tag, attrs):
        cls = tuple((dict(attrs).get("class") or "").split())
        n = Node(tag, cls, self.cur)
        self.cur.children.append(n)
        self.nodes.append(n)

    def handle_data(self, data):
        self.cur.text += data

    def handle_endtag(self, tag):
        n = self.cur
        while n is not self.root and n.tag != tag:
            n = n.parent
        if n is not self.root:
            self.cur = n.parent


def descendants(n):
    for c in n.children:
        yield c
        yield from descendants(c)


def frame_class(n, has_inner):
    """Class name making n a device frame, or None."""
    if n.tag in FRAME_TAGS:
        for c in FRAME_CLASSES:
            if c in n.classes:
                return c
    if SCR_CLASS in n.classes and not has_inner.get(id(n)):
        return SCR_CLASS
    return None


def check_sheet(path):
    with open(path, encoding="utf-8") as f:
        t = Tree()
        t.feed(f.read())
    # does a node contain a FRAME_CLASSES frame inside (then scr is a board, not a frame)
    has_inner = {}
    for n in t.nodes:
        if n.tag in FRAME_TAGS and any(c in n.classes for c in FRAME_CLASSES):
            p = n.parent
            while p is not None:
                has_inner[id(p)] = True
                p = p.parent
    found = []
    for n in t.nodes:
        nc = [c for c in n.classes if c in NOTE_CLASSES or (n.tag + "." + c) in NOTE_CLASSES]
        if not nc:
            own = " ".join(n.text.split())
            hit = [w for w in NOTE_TEXT if w in own]
            if hit and not any(os.path.basename(path).startswith(sh) and fr in own for (sh, fr) in TEXT_EXCEPTIONS):
                nc = ["текст«%s»" % hit[0]]
        if not nc:
            continue
        p = n.parent
        while p is not None:
            fc = frame_class(p, has_inner)
            if fc:
                found.append((nc[0], fc))
                break
            p = p.parent
    return found


def main(argv):
    d = argv[1] if len(argv) > 1 else DEFAULT_DIR
    bad_sheets = 0
    total = 0
    for name in sorted(os.listdir(d)):
        if not name.endswith(".dc.html"):
            continue
        if any(name.startswith(p) for p in SPEC_SHEETS):
            continue
        found = check_sheet(os.path.join(d, name))
        if found:
            bad_sheets += 1
        for note, frame in sorted(set(found)):
            print("FAIL %s %s в %s" % (name, note, frame))
        total += len(set(found))
    print("notes_check: %d нарушений в %d листах" % (total, bad_sheets))
    return 1 if total else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
