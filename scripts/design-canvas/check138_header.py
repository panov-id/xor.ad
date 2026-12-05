#!/usr/bin/env python3
"""check138_header: header of screen 138 (move) on the three td-move-138-* sheets, checked in the frame, not in the whole file.

Usage: python3 -I check138_header.py [DIR]   (DIR default: docs/design/canvas/project; sheets td-move-138-{390,820,1440}.dc.html)
Per sheet:
  (a) text of an element with class h-sub (the header in the frame, outside .notes/.dnote) holds «Почти всё переедет с вами.»;
  (b) outside HTML comments and outside the notes column (.notes, .dnote) there is no «Всё переедет с вами» not preceded by «Почти »;
  (c) the sheet holds «решение владельца 04.12» and «i18n.ts:696», and no «i18n.ts:716»;
  (d) no stale phrases «оставлена только вторая фраза», «слов для замены не выдумано» — neither in a comment nor in a note.
Prints "<sheet>: <what is wrong>" per error. rc 1 on errors, 0 otherwise. Only stdlib.
"""
import os
import re
import sys
from html.parser import HTMLParser

SHEETS = ("td-move-138-390.dc.html", "td-move-138-820.dc.html", "td-move-138-1440.dc.html")
PHRASE = "Почти всё переедет с вами."
BARE = re.compile(r"(?<!Почти )всё переедет с вами", re.IGNORECASE)
STALE = ("оставлена только вторая фраза", "слов для замены не выдумано")
NOTE_CLASSES = ("notes", "dnote")
VOID = {"br", "img", "input", "meta", "link", "hr", "source", "wbr", "col", "area", "base", "embed", "track", "param"}
DEFAULT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "docs", "design", "canvas", "project")


class Sheet(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []        # (tag, is_note, is_hsub)
        self.hsub = []         # texts of h-sub elements outside notes
        self.outside = []      # text outside comments and outside notes
        self._hsub_buf = []    # open h-sub buffers

    def handle_starttag(self, tag, attrs):
        if tag in VOID:
            return
        classes = (dict(attrs).get("class") or "").split()
        is_note = any(c in NOTE_CLASSES for c in classes)
        in_note = is_note or any(s[1] for s in self.stack)
        is_hsub = "h-sub" in classes and not in_note
        self.stack.append((tag, is_note, is_hsub))
        if is_hsub:
            self._hsub_buf.append([])

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                for s in self.stack[i:]:
                    if s[2]:
                        self.hsub.append("".join(self._hsub_buf.pop()))
                del self.stack[i:]
                return

    def handle_data(self, data):
        for buf in self._hsub_buf:
            buf.append(data)
        if not any(s[1] for s in self.stack):
            self.outside.append(data)


def norm(s):
    return re.sub(r"\s+", " ", s)


def check(path, name):
    errs = []
    raw = open(path, encoding="utf-8").read()
    p = Sheet()
    p.feed(raw)
    p.close()
    if not p.hsub:
        errs.append(f"{name}: no element with class h-sub in the frame")
    elif not any(PHRASE in norm(t) for t in p.hsub):
        errs.append(f"{name}: h-sub does not hold «{PHRASE}» (h-sub: {[norm(t).strip() for t in p.hsub]})")
    m = BARE.search(norm("".join(p.outside)))
    if m:
        errs.append(f"{name}: «Всё переедет с вами» without «Почти» outside the notes column")
    text_all = norm(raw)
    for need in ("решение владельца 04.12", "i18n.ts:696"):
        if need not in text_all:
            errs.append(f"{name}: no «{need}»")
    if "i18n.ts:716" in text_all:
        errs.append(f"{name}: stale reference «i18n.ts:716»")
    low = text_all.lower()
    for s in STALE:
        if s in low:
            errs.append(f"{name}: stale phrase «{s}»")
    return errs


def main(argv):
    d = argv[1] if len(argv) > 1 else DEFAULT_DIR
    errs = []
    for n in SHEETS:
        path = os.path.join(d, n)
        if not os.path.isfile(path):
            errs.append(f"{n}: file not found in {d}")
            continue
        errs += check(path, n)
    for e in errs:
        print(e)
    print(f"check138_header: {len(errs)} error(s)")
    return 1 if errs else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
