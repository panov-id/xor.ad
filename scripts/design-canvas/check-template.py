#!/usr/bin/env python3
"""Every edit sheet (ed-*.dc.html) is on the reference template of ed-012-check-390 (T-036).

Run: python3 -I check-template.py [project dir]
Default: docs/design/canvas/project next to the repository.
A sheet passes when it has
  - at least one frame <section class="ph ...">, each with a <span class="st"> status bar (9:41);
  - the notes column <aside class="side ...">;
  - no frame of an older template: an element with class dev, cap or phone.
Prints "sheet: what is wrong" per problem and a total; rc 1 on any problem.
"""
import sys
from html.parser import HTMLParser
from pathlib import Path

DEFAULT = Path(__file__).resolve().parents[2] / "docs/design/canvas/project"
OLD = {"dev", "cap", "phone"}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}


class Sheet(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []  # (tag, is_frame)
        self.frames = []  # per frame: has status bar
        self.side = 0
        self.old = set()

    def handle_starttag(self, tag, attrs):
        cls = set((dict(attrs).get("class") or "").split())
        is_frame = tag == "section" and "ph" in cls
        if is_frame:
            self.frames.append(False)
        if tag == "span" and "st" in cls and any(f for _, f in self.stack):
            self.frames[-1] = True
        if tag == "aside" and "side" in cls:
            self.side += 1
        self.old |= cls & OLD
        if tag not in VOID:
            self.stack.append((tag, is_frame))

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break


def check(path):
    p = Sheet()
    p.feed(path.read_text(encoding="utf-8"))
    errs = []
    if not p.frames:
        errs.append("no frame <section class=\"ph\">")
    for i, ok in enumerate(p.frames, 1):
        if not ok:
            errs.append("frame %d has no <span class=\"st\"> status bar" % i)
    if not p.side:
        errs.append("no notes column <aside class=\"side\">")
    if p.old:
        errs.append("older template classes: " + ", ".join(sorted(p.old)))
    return errs


def main(argv):
    root = Path(argv[1]) if len(argv) > 1 else DEFAULT
    sheets = sorted(root.glob("ed-*.dc.html"))
    if not sheets:
        print("check-template: no ed-*.dc.html in %s" % root)
        return 1
    bad = 0
    for s in sheets:
        for e in check(s):
            print("%s: %s" % (s.name, e))
        bad += bool(check(s))
    print("check-template: %d of %d sheets off the template" % (bad, len(sheets)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
