#!/usr/bin/env python3
"""Проверка файла аудита дизайна docs/design/audit-*.md (формат: docs/design/audit-format.md)."""
import argparse
import csv
import re
import sys
from pathlib import Path

WIDTHS = {"390", "820", "1440", "1920"}
FIELDS = ("Кадр", "Замер", "Что не так", "Как лучше")
HEAD = re.compile(r"^###\s+(F\d+)\s*·\s*вес\s+(\d+)\s*·\s*(\S+)\s*·\s*(\d+)\s*$")
HEAD_ANY = re.compile(r"^###\s+(F\d+)\b")
NEWBIE = "Путь новичка"
LACONIC = "Лаконичность и пустое место"
REQUIRED_SCREENS = ("splash", "splash-lang", "register-*", "feed")  # ids as in app-screen-map.csv; frames of node screens carry the node- prefix


def parse(text):
    """-> (sections, errors); sections = [(name, [finding dict])]"""
    sections, errors = [], []
    cur = None
    for line in text.splitlines():
        if line.startswith("## "):
            cur = (line[3:].strip(), [])
            sections.append(cur)
        elif line.startswith("### "):
            m = HEAD.match(line.strip())
            if cur is None:
                errors.append(("файл", "находка вне раздела: " + line.strip()))
                continue
            if m:
                f = {"fid": m[1], "weight": int(m[2]), "screen": m[3], "width": m[4], "fields": {}}
            else:
                a = HEAD_ANY.match(line.strip())
                f = {"fid": a[1] if a else (line[4:].strip() or "?"), "bad_head": line.strip(), "fields": {}}
            cur[1].append(f)
        elif cur and cur[1]:
            m = re.match(r"^-\s+([^:]+):\s*(.*)$", line)
            if m and m[1].strip() in FIELDS:
                cur[1][-1]["fields"][m[1].strip()] = m[2].strip()
    return sections, errors


def check(root, md):
    errs = []
    sections, e0 = parse(Path(md).read_text(encoding="utf-8"))
    errs += e0
    names = [s[0] for s in sections]
    for need in (NEWBIE, LACONIC):
        if need not in names:
            errs.append((need, "нет раздела"))
    if NEWBIE in names and names[0] != NEWBIE:
        errs.append((NEWBIE, "раздел должен идти первым"))
    ids = set()
    csv_path = root / "docs/design/app-screen-map.csv"
    if csv_path.exists():
        with open(csv_path, encoding="utf-8", newline="") as fh:
            ids = {r["id"] for r in csv.DictReader(fh)}
    else:
        errs.append(("app-screen-map.csv", "нет файла " + str(csv_path)))
    seen, total = set(), 0
    for name, findings in sections:
        prev = None
        for f in findings:
            total += 1
            fid = f["fid"]
            if fid in seen:
                errs.append((fid, "номер повторяется"))
            seen.add(fid)
            if "bad_head" in f:
                errs.append((fid, "заголовок не по формату «### Fnn · вес N · <id> · <ширина>»: " + f["bad_head"]))
                continue
            if not 1 <= f["weight"] <= 5:
                errs.append((fid, "вес %d вне 1..5" % f["weight"]))
            if f["width"] not in WIDTHS:
                errs.append((fid, "ширина %s не из 390/820/1440/1920" % f["width"]))
            if ids and f["screen"] not in ids:
                errs.append((fid, "id экрана %s нет в app-screen-map.csv" % f["screen"]))
            for k in FIELDS:
                if not f["fields"].get(k):
                    errs.append((fid, "нет или пусто: " + k))
            shot = f["fields"].get("Кадр")
            if shot and not (root / shot).is_file():
                errs.append((fid, "кадр не существует: " + shot))
            if prev is not None and f["weight"] > prev:
                errs.append((fid, "порядок: вес %d после %d в разделе «%s»" % (f["weight"], prev, name)))
            prev = f["weight"]
    for name, findings in sections:
        if name == NEWBIE:
            have = {f.get("screen") for f in findings}
            for req in REQUIRED_SCREENS:
                if req == "register-*":
                    ok = any(s and s.startswith("register-") for s in have)
                else:
                    ok = req in have
                if not ok:
                    errs.append((NEWBIE, "нет находки на экран " + req))
    return errs, total


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("file")
    ap.add_argument("--root", default=str(Path(__file__).resolve().parent.parent.parent))
    a = ap.parse_args(argv)
    errs, total = check(Path(a.root), a.file)
    if errs:
        for who, what in errs:
            print("audit: %s: %s" % (who, what))
        return 1
    print("audit: ok, findings=%d" % total)
    return 0


if __name__ == "__main__":
    sys.exit(main())
