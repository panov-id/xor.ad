#!/usr/bin/env python3
"""check128: the 128-character example phrase on 7 canvas sheets must be a whole phrase.

Usage: python3 -I check128.py [DIR]   (DIR default: docs/design/canvas/project)
Each sheet needs exactly one element with data-example="128"; its text (tags stripped,
entities decoded, whitespace collapsed and trimmed) is exactly 128 characters, is one of the
APPROVED whole phrases, does not end on ".." or an ellipsis, and the element is not inside a hidden
block (hidden, aria-hidden="true", style display:none / visibility:hidden on it or an ancestor).
Prints "FAIL <sheet>: <reason>" per failure; rc 1 on any failure, else "check128: OK 7 sheets", rc 0.
Brief: docs/newdesign4/BRIEF_REWORK_RU.md:221. Only stdlib.
"""
import os
import re
import sys
from html.parser import HTMLParser

SHEETS = ("td-37-long-390", "td-limit-128-390", "td-limit-128-820", "td-limit-128-1440",
          "td-limit-128-37-390", "td-limit-128-37-820", "td-limit-128-37-1440")
DEFAULT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..",
                           "docs", "design", "canvas", "project")
VOID = {"br", "img", "input", "meta", "link", "hr", "source", "wbr", "col", "area", "base", "embed", "track", "param"}
SKIP = {"script", "style"}
# Approved whole phrases (verbatim from the sheets). Element text must equal one of them.
APPROVED = (
    "С нашего дерева много лимонов. Берите, сколько нужно: пакет стоит на скамейке у второго подъезда до вечера, а потом унесу домой.",
    "Лимонов слишком много — берите, сколько хотите: пакет стоит на нашей скамейке у второго подъезда до вечера, а потом унесу домой.",
)
for _p in APPROVED:  # guard against a damaged list
    assert len(_p) == 128 and _p[-1] in ".!?", "check128: APPROVED damaged: %r" % _p[:30]
HIDE_STYLE = re.compile(r"display\s*:\s*none|visibility\s*:\s*hidden", re.I)


def is_hidden(attrs):
    a = dict(attrs)
    return ("hidden" in a or (a.get("aria-hidden") or "").strip().lower() == "true"
            or bool(HIDE_STYLE.search(a.get("style") or "")))


class Finder(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = 0          # depth inside script/style
        self.stack = []        # open tags
        self.cur = None        # [open depth, [text parts]] of the element being read
        self.hid = []          # hidden flag per open tag (parallel to stack)
        self.found = []        # texts of finished data-example="128" elements

    def handle_starttag(self, tag, attrs):
        if self.skip:
            if tag in SKIP:
                self.skip += 1
            return
        if tag in SKIP:
            self.skip = 1
            return
        if tag in VOID:
            return
        self.stack.append(tag)
        self.hid.append(is_hidden(attrs))
        if self.cur is None and dict(attrs).get("data-example") == "128":
            self.cur = [len(self.stack), [], any(self.hid)]
        elif self.cur is None:
            pass
        # nested data-example inside an open one is still counted separately below
        elif dict(attrs).get("data-example") == "128":
            self.found.append(None)  # nested duplicate: counted, text not taken

    def handle_startendtag(self, tag, attrs):
        if not self.skip and tag not in VOID and dict(attrs).get("data-example") == "128":
            self.found.append(("", False))

    def handle_endtag(self, tag):
        if self.skip:
            if tag in SKIP:
                self.skip -= 1
            return
        if tag in VOID or tag not in self.stack:
            return
        while self.stack:
            top = self.stack.pop()
            self.hid.pop()
            if self.cur is not None and len(self.stack) + 1 == self.cur[0]:
                self.found.append((" ".join("".join(self.cur[1]).split()), self.cur[2]))
                self.cur = None
            if top == tag:
                break

    def handle_data(self, data):
        if not self.skip and self.cur is not None:
            self.cur[1].append(data)


def check(path):
    if not os.path.isfile(path):
        return "нет файла"
    with open(path, encoding="utf-8") as f:
        p = Finder()
        p.feed(f.read())
        p.close()
    if p.cur is not None:  # unclosed element: take what was read
        p.found.append((" ".join("".join(p.cur[1]).split()), p.cur[2]))
    if not p.found:
        return "нет элемента data-example=\"128\""
    if len(p.found) != 1:
        return "элементов %d" % len(p.found)
    if p.found[0] is None:
        return "вложенный дубликат"
    text, hidden = p.found[0]
    if hidden:
        return "пример в скрытом блоке"
    if text.endswith("..") or text.endswith("\u2026"):
        return "многоточие на конце"
    if len(text) != 128:
        return "длина %d" % len(text)
    if text[-1] not in ".!?":
        return "конец на %r" % text[-1]
    if text not in APPROVED:
        return "фраза не из утверждённых"
    return None


def main(argv):
    root = os.path.normpath(argv[1] if len(argv) > 1 else DEFAULT_DIR)
    fails = 0
    for name in SHEETS:
        why = check(os.path.join(root, name + ".dc.html"))
        if why:
            fails += 1
            print("FAIL %s: %s" % (name, why))
    if fails:
        print("check128: %d of %d sheets failed" % (fails, len(SHEETS)))
        return 1
    print("check128: OK %d sheets" % len(SHEETS))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
