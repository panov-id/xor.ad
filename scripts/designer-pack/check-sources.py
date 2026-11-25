#!/usr/bin/env python3
"""Check the source notes of the designer brief.

A source note is a line starting with `  ↳ ` under a bullet, holding items
separated by ` · `, each `<kind>: <ref>` with kind in код/code, карта/map,
память/memory, док/doc. Checks: every bullet of the new sections has a note;
every code/doc ref `path:line` exists and the line is within the file; every
map ref is a line of docs/map.edges; every memory ref is a file in the project
memory or a brain ledger id. Exit 1 on any defect, printing each.
"""
import os, re, sys

REPO = "/home/eugene-panov/Projects/panov-id/xor.ad"
MEM = "/home/eugene-panov/.claude/projects/-home-eugene-panov-Projects-panov-id-xor-ad/memory"
KINDS = {"код": "code", "code": "code", "карта": "map", "map": "map",
         "память": "memory", "memory": "memory", "док": "doc", "doc": "doc"}
START = re.compile(r"^## (Наши правки|Our edits)")
STOP = re.compile(r"^## (Найдено по ходу работы|Found along the way|Открытые вопросы|Open questions)")  # a question needs no source: it points to its «Found along the way» item


WARN = []


def check(path):
    edges = set(l.strip() for l in open(os.path.join(REPO, "docs/map.edges")))
    lines = open(path).read().split("\n")
    bad, bullets, notes, refs = [], 0, 0, 0
    inside = False
    for i, l in enumerate(lines):
        if START.match(l):
            inside = True
        if STOP.match(l):
            inside = False
        if not inside:
            continue
        if l.startswith("- "):
            bullets += 1
            nxt = lines[i + 1] if i + 1 < len(lines) else ""
            if not nxt.startswith("  ↳ "):
                bad.append(f"{path}:{i+1}: bullet without a source note")
        if l.startswith("  ↳ "):
            notes += 1
            sheets = re.findall(r"app/src/nd4/raw/[\w.-]+\.gen\.tsx", l)
            if sheets:
                norm = lambda s: re.sub(r"[’']", "'", re.sub(r"<[^>]+>|\s+", " ", s))
                text = norm(" ".join(open(os.path.join(REPO, s), errors="replace").read()
                                     for s in sheets if os.path.isfile(os.path.join(REPO, s))))
                text = re.sub(r"\s+", " ", text)
                for q in re.findall(r"«([^»]+)»", lines[i - 1]):
                    parts = [x.strip() for x in re.split(r" / | · ", norm(q)) if x.strip()]
                    if re.search(r"[A-Za-z]", q) and not re.search(r"[А-Яа-яЁё]", q) \
                            and any(x not in text for x in parts):
                        WARN.append(f"{path}:{i}: quote «{q}» not on cited sheets")
            for item in l[4:].split(" · "):
                m = re.match(r"\s*(\S+?): `?([^`]+)`?\s*$", item)
                if not m or m.group(1) not in KINDS:
                    bad.append(f"{path}:{i+1}: unreadable source «{item}»")
                    continue
                kind, ref = KINDS[m.group(1)], m.group(2).strip()
                refs += 1
                if kind in ("code", "doc"):
                    fm = re.match(r"(.+?):(\d+)(?:-(\d+))?$", ref)
                    f = fm.group(1) if fm else ref
                    full = f if f.startswith("/") else os.path.join(REPO, f)
                    if not os.path.isfile(full):
                        bad.append(f"{path}:{i+1}: missing file {f}")
                    elif fm:
                        n = sum(1 for _ in open(full, errors="replace"))
                        if int(fm.group(3) or fm.group(2)) > n:
                            bad.append(f"{path}:{i+1}: {f} has {n} lines, ref {ref}")
                elif kind == "map":
                    if ref not in edges:
                        bad.append(f"{path}:{i+1}: no map edge «{ref}»")
                elif kind == "memory":
                    mm = re.match(r"(.+?\.md)(?::(\d+))?$", ref)
                    if re.match(r"ledger:\d+$", ref):
                        pass
                    elif not mm or not os.path.isfile(os.path.join(MEM, mm.group(1))):
                        bad.append(f"{path}:{i+1}: no memory «{ref}»")
                    elif not mm.group(2):
                        bad.append(f"{path}:{i+1}: memory {ref} has no line number")
                    elif int(mm.group(2)) > sum(1 for _ in open(os.path.join(MEM, mm.group(1)))):
                        bad.append(f"{path}:{i+1}: memory {ref} past the end")
    return bad, bullets, notes, refs


def main():
    import atexit
    atexit.register(lambda: [print('WARN', w) for w in WARN] or print('quotes off-sheet', len(WARN)))
    paths = sys.argv[1:] or [os.path.join(REPO, "docs/newdesign4/BRIEF_REWORK_RU.md"),
                             os.path.join(REPO, "docs/newdesign4/BRIEF_REWORK_EN.md")]
    allbad, counts = [], []
    for p in paths:
        bad, b, n, r = check(p)
        allbad += bad
        counts.append((os.path.basename(p), b, n, r))
    for c in counts:
        print(f"{c[0]}: bullets {c[1]}, notes {c[2]}, refs {c[3]}")
    if len(counts) == 2 and counts[0][1:3] != counts[1][1:3]:
        allbad.append(f"RU/EN differ: {counts[0][1:3]} vs {counts[1][1:3]}")
    if counts and all(c[1] == 0 for c in counts):
        allbad.append("no bullets in the sourced sections")
    for b in allbad:
        print("BAD", b)
    print("CHECK", "FAIL" if allbad else "OK", f"defects {len(allbad)}")
    sys.exit(1 if allbad else 0)


if __name__ == "__main__":
    main()
