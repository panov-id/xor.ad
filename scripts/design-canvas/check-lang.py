#!/usr/bin/env python3
"""Язык листов правок ed-*.dc.html (T-036).

Кадр - каждый section.ph. Пометка - элемент с классом .badge .tag .lnote .side
(закрытый список, docs/design/canvas/RULES_RU.md, «Язык листов правок»); её
содержимое не проверяется. Язык листа - по видимому тексту первого section.ph
вне пометок (атрибуты не учитываются): без кириллицы - английский. У английского
листа во всех кадрах проверяется видимый текст вне пометок и атрибуты
aria-label, title, placeholder (собственные атрибуты section.ph - подпись кадра,
не интерфейс - не проверяются). Ошибка: «лист: кадр N: текст». rc 1 при ошибках.
"""
import glob
import os
import re
import sys
from html.parser import HTMLParser

NOTE = {"badge", "tag", "lnote", "side"}
ATTRS = ("aria-label", "title", "placeholder")
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
CYR = re.compile(r"[А-Яа-яЁё]")
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "docs", "design", "canvas", "project")


class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []  # (tag, is_note, is_frame)
        self.frames = []  # [{"text": [], "attrs": []}]
        self.skip = 0  # script/style

    def cur(self):
        return self.frames[-1] if self.frames and any(f for _, _, f in self.stack) else None

    def in_note(self):
        return any(n for _, n, _ in self.stack)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = set((a.get("class") or "").split())
        is_frame = tag == "section" and "ph" in classes
        if is_frame:
            self.frames.append({"text": [], "attrs": []})
        if tag in ("script", "style"):
            self.skip += 1
        fr = self.cur()
        if fr is not None and not is_frame and not self.in_note() and not (classes & NOTE):
            for k in ATTRS:
                if a.get(k):
                    fr["attrs"].append("%s=\"%s\"" % (k, a[k]))
        if tag not in VOID:
            self.stack.append((tag, bool(classes & NOTE), is_frame))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if tag in ("script", "style") and self.skip:
            self.skip -= 1
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        fr = self.cur()
        if fr is None or self.skip or self.in_note():
            return
        t = " ".join(data.split())
        if t:
            fr["text"].append(t)


def check(path):
    p = P()
    with open(path, encoding="utf-8") as f:
        p.feed(f.read())
    name = os.path.basename(path)
    if not p.frames:
        return []
    first = " ".join(p.frames[0]["text"])
    if CYR.search(first):
        return []  # русский лист
    errs = []
    for n, fr in enumerate(p.frames, 1):
        for t in fr["text"] + fr["attrs"]:
            if CYR.search(t):
                errs.append("%s: кадр %d: %s" % (name, n, t))
    return errs


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else ROOT
    errs = []
    paths = sorted(glob.glob(os.path.join(root, "ed-*.dc.html")))
    if not paths:  # an empty set proves nothing: a wrong path must not read as «ok»
        print("check-lang: нет листов ed-*.dc.html в %s" % root)
        return 1
    for path in paths:
        errs += check(path)
    for e in errs:
        print(e)
    print("check-lang: %s" % ("ошибок %d" % len(errs) if errs else "ok"))
    return 1 if errs else 0


if __name__ == "__main__":
    sys.exit(main())
