#!/usr/bin/env python3
"""A template edit must not lose the board (T-036.9).

Run: python3 -I check-keep.py
For every changed ed-*.dc.html (git diff --name-only HEAD) counts the elements path/rect/circle/svg/span/div/b/p/i
outside <style> and compares with the HEAD version. Fails when fewer than 75% remain, or when the number of class="inset blocks drops below HEAD.
Prints "sheet: was->now" per sheet that fell short; rc 1 on any.
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REL = "docs/design/canvas/project"
TAGS = re.compile(r"<(path|rect|circle|svg|span|div|b|p|i)[\s>/]")


def count(text):
    text = re.sub(r"<style\b.*?</style>", "", text, flags=re.S)
    return len(TAGS.findall(text))


def git(*a):
    return subprocess.run(["git", "-C", str(ROOT), *a], capture_output=True, text=True)


def main():
    r = git("diff", "--name-only", "HEAD", "--", REL)
    bad = total = 0
    for rel in r.stdout.split():
        name = Path(rel).name
        if not (name.startswith("ed-") and name.endswith(".dc.html")):
            continue
        p = ROOT / rel
        h = git("show", "HEAD:" + rel)
        if not p.exists() or h.returncode:
            continue
        total += 1
        was, now = count(h.stdout), count(p.read_text(encoding="utf-8"))
        now_text = p.read_text(encoding="utf-8")
        i_was, i_now = h.stdout.count('class="inset'), now_text.count('class="inset')
        if was and now < 0.75 * was:
            print("%s: %d->%d" % (name, was, now))
            bad += 1
        elif i_now < i_was:
            print("%s: inset %d->%d" % (name, i_was, i_now))
            bad += 1
    print("check-keep: %d of %d changed sheets lost the board" % (bad, total))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
