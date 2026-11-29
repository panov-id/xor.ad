#!/usr/bin/env python3
"""Rule «the archive layout is the reference» (brief, «Что в пакете»/«What is in the pack»), checked on the full brief (RU and EN).
Machine part: (1) the rule sentence is in the brief; (2) every item of «Наши правки»/«Our edits» (the only place the app departs from the archive on purpose)
is followed by a ↳ line, its source/reason; an item with no ↳ is a departure with no reason. Not machine-checkable: that no OTHER item silently departs.
Source traces (T-003.2.1), on the lines the designer copy keeps (not ↳, not «Found along the way», not the «Ours to fix» block):
(3) no inline «код:»/«code:» in an item (its place is the ↳ line); (4) every «(см. «Найдено…», пункт «…»)» points to an item that exists in «Найдено по ходу работы»;
(5) every Latin quote «…» is in the visible text of at least one sheet (docs/newdesign4/kit/*/screens/*.html: tags removed, white space ignored, so a
quote split by <b> still matches; «a / b» and «a · b» are checked part by part) or is listed with a reason in quotes-off-sheet.txt (our proposed words, the app's
words, names of brief sections). Why here and not in check-sources: this one reads the whole brief (RU and EN) and has no ↳ to hang on; check-sources reads only items with a ↳ line.
Sheets are not narrowed by screen number: a sheet file holds all screens of one theme and width in one page.
usage: brief-rules.py <BRIEF_RU.md> <BRIEF_EN.md>. Exit 1 on a miss."""
import glob, html, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
SHEETS = os.path.join(HERE, "..", "..", "docs/newdesign4/kit/sosed-design-2026-10-29/screens/*.html")
cp = lambda s: re.sub(r"\s+", "", s.replace("’", "'"))
FOUND = r"## (Найдено по ходу|Found along)"
REF = r"\s*\((?:см\.|see) «(?:Найдено по ходу работы|Found along the way)»,\s*(?:пункт|item) «(.*)»\)\s*$"
if len(sys.argv) < 3: print("usage: brief-rules.py <brief RU> <brief EN>", file=sys.stderr); sys.exit(2)
SPEC = ((sys.argv[1], "Вёрстка архива — образец: менять её только там, где это говорит пункт брифа", r"## Наши правки"),
        (sys.argv[2], "The archive layout is the reference: change it only where an item of this brief says so", r"## Our edits"))
bad = 0
sheets = None
ALLOW = {}
for l in open(os.path.join(HERE, "quotes-off-sheet.txt"), encoding="utf-8") if os.path.isfile(os.path.join(HERE, "quotes-off-sheet.txt")) else []:
    if l.strip() and not l.startswith("#"): ALLOW[l.split(" | ")[0].strip()] = l
def sheet_text():
    global sheets
    if sheets is None:
        sheets = cp(" ".join(re.sub(r"<[^>]+>", "", re.sub(r"(?is)<(script|style)\b.*?</\1>", "", open(f, errors="replace").read())) for f in glob.glob(SHEETS)))
        sheets = cp(html.unescape(sheets))
        if len(sheets) < 100000: print("sheets: no text found under", SHEETS); sys.exit(1)
    return sheets
def visible(L):
    """indexes of the lines the designer copy keeps: not ↳, not the «Found along the way» section, not the «Ours to fix» block"""
    skip = ours = False; keep = []
    for i, l in enumerate(L):
        if re.match(FOUND, l): skip = True; continue
        if skip and l.startswith("## "): skip = False
        if l.startswith(("Above 15, 19 pairs. Ours to fix", "Выше 15, 19 пар. Чиним мы")): ours = True; continue
        if ours and l.startswith(("Out of the count", "Вне счёта", "Disputed, out of the count", "Спорные, вне счёта")): ours = False
        if not (skip or ours or l.lstrip().startswith("↳")): keep.append(i)
    return keep
for path, rule, head in SPEC:
    L = open(path).read().split("\n")
    if not any(rule in l for l in L): print(f"{path}: rule sentence missing: «{rule}»"); bad += 1
    s = [i for i, l in enumerate(L) if re.match(head, l)]
    if not s: print(f"{path}: section {head} not found"); bad += 1; continue
    e = next((i for i in range(s[0] + 1, len(L)) if L[i].startswith("## ")), len(L))
    items = [i for i in range(s[0] + 1, e) if L[i].startswith("- ")]
    for i in items:
        if not (i + 1 < len(L) and L[i + 1].startswith("  ↳ ")): print(f"{path}:{i+1} departure with no reason (no ↳ line): {L[i][:70]}"); bad += 1
    print(f"{path}: {len(items)} departure items checked")
    fs = next(i for i, l in enumerate(L) if re.match(FOUND, l)); fe = next((i for i in range(fs + 1, len(L)) if L[i].startswith("## ")), len(L))
    found = [re.sub(r"\s+", " ", re.sub(r"^- (\[[^\]]*\] )?", "", m.replace("**", ""))) for m in re.split(r"\n(?=- )", "\n".join(L[fs:fe])) if m.startswith("- ")]  # items of the section; a pointer is a cut-off start of one
    nq = nref = 0
    for i in visible(L):
        l = L[i]
        if re.search(r"(?<![\w-])(?:код|code): ", l): print(f"{path}:{i+1} inline source (код:/code:) in an item, move it to its ↳ line: {l[:70]}"); bad += 1
        m = re.search(REF, l)
        if m:
            nref += 1
            if not any(f.startswith(m.group(1)) for f in found): print(f"{path}:{i+1} points to a «Found along the way» item that does not exist: «{m.group(1)[:60]}»"); bad += 1
            l = l[:m.start()]
        for q in re.findall(r"«([^«»]+)»", l):
            if not re.search(r"[A-Za-z]", q) or re.search(r"[А-Яа-яЁё]", q) or q in ALLOW: continue
            nq += 1
            if any(cp(x) not in sheet_text() for x in re.split(r" / | · | … ", q) if cp(x)): print(f"{path}:{i+1} quote «{q}» is not in the visible text of any sheet (fix the quote or list it in quotes-off-sheet.txt with a reason)"); bad += 1
    print(f"{path}: {nref} pointers, {nq} quotes checked against the sheets")
sys.exit(1 if bad else 0)
