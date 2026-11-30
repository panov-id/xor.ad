#!/usr/bin/env python3
"""to-draw-check: every item of the brief section «Что дорисовать» is covered
by docs/design/to-draw.md (manifest `| бриф:строка | пункт | артборды |`).

Run: python3 -I -B /abs/scripts/design-canvas/to-draw-check.py [--cases]
     [--root DIR] [--brief F] [--manifest F] [--canvas-dir DIR]
     [--section <heading prefix>]...   section mode (T-020): items of the given
     `## ` sections, manifest default docs/design/edits.md
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

SECTION = "## Что дорисовать"
WIDTHS = (390, 820, 1440)
WISHES = ("05a", "131", "138")

# Items that need not have all of 390/820/1440: item text prefix -> why.
# Only this explicit list; no automatic rules (a word like «только» exempts nothing).
EXCEPTIONS = {
    "Ширины: поведение на": "про другие ширины (1000-1439, 1920, 2560, 360, 430, 600-819)",
    "Кадры, которых в архиве нет": "точечные кадры: 49 и 50 только на 1440, 31 только на 390, кадры 37",
    "Открытые вопросы, где просят кадр": "ширины у каждого вопроса свои (по вопросу), не общий набор",
    "Фокус клавиатуры у каждого": "закрывается листами кита прежних задач на их ширинах",
    "Карта места: состояние": "закрывается листами карты прежних задач на их ширинах",
    "Русские тексты или хотя бы": "закрывается русскими листами прежних задач на их ширинах",
    "Движение между экранами": "закрывается листами движения прежних задач на их ширинах",
}

# Section mode (--section). Keys are the start of the item text (no «**»), not line numbers.
# A «—» (no artboards, «лист верен») is accepted only for items with «как нарисовано»
# and for these: key -> reason.
NOTHING_TO_DRAW = {
    "Экран 16 «site»": "вне брифа, владелец 30.11",
    "Владелец 12.11. Радиус, экран 48": "лист верен (300 м, 1 км, 3 км, 10 км), 100 м убрано; рисовать нечего",
    "Владелец 02.11. Рекламные экраны 261": "за флагом, люди их пока не видят; оставить, без правок",
    "Владелец 12.11. Обжалование, экран 146": "лист оставить; обжалование входит в альфу",
}
# Items that name widths: all of them must be present. Others: at least one artboard.
WIDTHS_NAMED = {
    "Владелец 27.10. Морской бой, экран 250": (390, 820, 1440),
    "Владелец 29.11. Экраны 01–16 (Вход), 05a": (390, 820, 1440),
    "Владелец 29.11. Одиночная задача": (390, 820),
}
AS_DRAWN = "как нарисовано"
DASHES = ("—", "–", "-")


def norm(text):
    return text.replace("*", "")


def lookup(table, text):
    t = norm(text)
    for k, v in table.items():
        if t.startswith(k):
            return v
    return None


def brief_items(path, sections=None):
    """-> [(line_no, text)] of '- ' lines inside the section(s), found by heading."""
    out, inside = [], False
    with open(path, encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            if line.startswith("## "):
                if inside and not sections:
                    break
                if sections:
                    inside = any(line[3:].startswith(x) for x in sections)
                else:
                    inside = line.startswith(SECTION)
                continue
            if inside and line.startswith("- "):
                out.append((n, line[2:].strip()))
    return out


def width_exempt(text):
    return any(text.lstrip("*").startswith(p) for p in EXCEPTIONS)


DASH_ROWS, DASH_TEXT = set(), {}


def parse_manifest(path):
    rows = []  # (key_cell, item_cell, [boards])
    with open(path, encoding="utf-8") as f:
        for line in f:
            if not line.lstrip().startswith("|"):
                continue
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if len(cells) < 3 or set(cells[0]) <= set("-: ") or cells[0] == "бриф:строка":
                continue
            boards = [b for b in re.split(r"[\s,;]+|<br\s*/?>", cells[2].replace("`", "")) if b]
            dash = bool(boards) and all(b in DASHES for b in boards)
            boards = [] if dash else [b if b.endswith(".html") else b + ".dc.html" for b in boards]
            rows.append((cells[0], cells[1], boards))
            if dash:
                DASH_ROWS.add(id(rows[-1]))
                DASH_TEXT[id(rows[-1])] = " ".join(cells)
    return rows


def check_sections(brief, manifest, canvas_dir, sections):
    errs, bad = [], set()
    items = brief_items(brief, sections)
    if not items:
        return ["бриф:0: разделы %s не найдены или пусты" % ", ".join(sections)], 0, 0
    try:
        rows = parse_manifest(manifest)
    except OSError as e:
        return ["бриф:0: манифест не читается: %s" % e], 0, len(items)
    with open(os.path.join(canvas_dir, "project", "canvas.json"), encoding="utf-8") as f:
        boards = json.load(f).get("boards", {})
    by_line, dash_line = {}, {}
    for r in rows:
        m = re.fullmatch(r"(?:бриф:)?(\d+)", r[0].replace(" ", ""))
        if m:
            by_line.setdefault(int(m.group(1)), []).extend(r[2])
            if id(r) in DASH_ROWS:
                dash_line[int(m.group(1))] = DASH_TEXT[id(r)]
    for n, text in items:
        if n not in by_line:
            errs.append("бриф:%d: пункта нет в манифесте" % n)
            bad.add(n)
            continue
        ws = set()
        for b in by_line[n]:
            if b not in boards:
                errs.append("бриф:%d: артборда %s нет в canvas.json" % (n, b))
                bad.add(n)
            else:
                ws.add(boards[b].get("w"))
            if not os.path.isfile(os.path.join(canvas_dir, "project", b)):
                errs.append("бриф:%d: нет файла project/%s" % (n, b))
                bad.add(n)
        if n in dash_line:
            if lookup(NOTHING_TO_DRAW, text) is None and AS_DRAWN not in text:
                errs.append("бриф:%d: «—» допустим только у «как нарисовано» и NOTHING_TO_DRAW" % n)
                bad.add(n)
            elif "лист верен" not in dash_line[n]:
                errs.append("бриф:%d: у «—» нет пометки «лист верен»" % n)
                bad.add(n)
            continue
        if not by_line[n]:
            errs.append("бриф:%d: у пункта нет артбордов" % n)
            bad.add(n)
            continue
        named = lookup(WIDTHS_NAMED, text)
        if named:
            miss = [w for w in named if w not in ws]
            if miss:
                errs.append("бриф:%d: нет ширин %s (есть %s)" % (
                    n, "/".join(map(str, miss)), "/".join(str(w) for w in sorted(x for x in ws if x)) or "-"))
                bad.add(n)
    return errs, len(items) - len(bad), len(items)


def check(brief, manifest, canvas_dir):
    errs = []
    items = brief_items(brief)
    if not items:
        return ["бриф:0: раздел «Что дорисовать» не найден или пуст"], 0, 0
    try:
        rows = parse_manifest(manifest)
    except OSError as e:
        return ["бриф:0: манифест не читается: %s" % e], 0, len(items)
    with open(os.path.join(canvas_dir, "project", "canvas.json"), encoding="utf-8") as f:
        boards = json.load(f).get("boards", {})
    by_line = {}
    for key, _item, bs in rows:
        m = re.fullmatch(r"(?:бриф:)?(\d+)", key.replace(" ", ""))
        if m:
            by_line.setdefault(int(m.group(1)), []).extend(bs)
    bad = set()
    for n, text in items:
        if n not in by_line:
            errs.append("бриф:%d: пункта нет в манифесте" % n)
            bad.add(n)
            continue
        ws = set()
        for b in by_line[n]:
            if b not in boards:
                errs.append("бриф:%d: артборда %s нет в canvas.json" % (n, b))
                bad.add(n)
            else:
                ws.add(boards[b].get("w"))
            if not os.path.isfile(os.path.join(canvas_dir, "project", b)):
                errs.append("бриф:%d: нет файла project/%s" % (n, b))
                bad.add(n)
        if not by_line[n]:
            errs.append("бриф:%d: у пункта нет артбордов" % n)
            bad.add(n)
        elif not width_exempt(text):
            miss = [w for w in WIDTHS if w not in ws]
            if miss:
                errs.append("бриф:%d: нет ширин %s (есть %s)" % (
                    n, "/".join(map(str, miss)), "/".join(str(w) for w in sorted(x for x in ws if x)) or "-"))
                bad.add(n)
    for tok in WISHES:
        hit = [r for r in rows if not re.fullmatch(r"(?:бриф:)?\d+", r[0].replace(" ", ""))
               and (re.search(r"(?<!\w)%s(?!\w)" % tok, r[0]) or re.search(r"(?<!\w)%s(?!\w)" % tok, r[1]))]
        if not hit:
            errs.append("бриф:0: пожелание %s не в манифесте" % tok)
        else:
            for r in hit:
                for b in r[2]:
                    if b not in boards or not os.path.isfile(os.path.join(canvas_dir, "project", b)):
                        errs.append("бриф:0: пожелание %s: артборд %s без записи или файла" % (tok, b))
    return errs, len(items) - len(bad), len(items)


def report(errs, ok, total):
    for e in errs:
        print(e)
    print("to-draw: %d of %d items covered" % (ok, total))
    return 1 if errs else 0


# ---------------------------------------------------------------- --cases
def build_etalon(root, brief_src):
    shutil.copy(brief_src, os.path.join(root, "brief.md"))
    os.makedirs(os.path.join(root, "project"))
    cj, rows = {}, []

    def add(name, w):
        cj[name] = {"x": 0, "y": 0, "w": w, "h": 800, "title": name, "page": "widths"}
        open(os.path.join(root, "project", name), "w").close()

    for n, text in brief_items(brief_src):
        ws = (1440,) if width_exempt(text) else WIDTHS
        names = ["td-%d-%d.dc.html" % (n, w) for w in ws]
        for nm, w in zip(names, ws):
            add(nm, w)
        rows.append("| бриф:%d | пункт %d | %s |" % (n, n, ", ".join(names)))
    for tok in WISHES:
        nm = "wish-%s.dc.html" % tok
        add(nm, 390)
        rows.append("| пожелания:%s | желание | %s |" % (tok, nm))
    with open(os.path.join(root, "project", "canvas.json"), "w") as f:
        json.dump({"boards": cj}, f)
    write_manifest(root, rows)
    return rows


def write_manifest(root, rows):
    with open(os.path.join(root, "to-draw.md"), "w", encoding="utf-8") as f:
        f.write("| бриф:строка | пункт | артборды |\n|---|---|---|\n" + "\n".join(rows) + "\n")


def run_case(root, sections=()):
    extra = [a for s_ in sections for a in ("--section", s_)]
    r = subprocess.run([sys.executable, "-I", "-B", os.path.abspath(__file__),
                        "--brief", os.path.join(root, "brief.md"),
                        "--manifest", os.path.join(root, "to-draw.md"),
                        "--canvas-dir", root] + extra, capture_output=True, text=True)
    return r.returncode, r.stdout


TEST_SECTIONS = ("Наши правки", "Пожелания")


def build_sections_etalon(root, brief_src):
    shutil.copy(brief_src, os.path.join(root, "brief.md"))
    os.makedirs(os.path.join(root, "project"))
    cj, rows = {}, []
    for n, text in brief_items(brief_src, TEST_SECTIONS):
        named = lookup(WIDTHS_NAMED, text)
        if lookup(NOTHING_TO_DRAW, text) is not None or AS_DRAWN in text:
            rows.append("| бриф:%d | лист верен | — |" % n)
            continue
        names = []
        for w in named or (1440,):
            nm = "ed-%d-%d.dc.html" % (n, w)
            cj[nm] = {"x": 0, "y": 0, "w": w, "h": 800, "title": nm, "page": "widths"}
            open(os.path.join(root, "project", nm), "w").close()
            names.append(nm)
        rows.append("| бриф:%d | пункт %d | %s |" % (n, n, ", ".join(names)))
    with open(os.path.join(root, "project", "canvas.json"), "w") as f:
        json.dump({"boards": cj}, f)
    write_manifest(root, rows)
    return rows


def section_cases(brief, results):
    items = brief_items(brief, TEST_SECTIONS)
    tmp = tempfile.mkdtemp(prefix="tds-", dir=os.environ.get("TMPDIR") or None)

    def case(name, mutate, want_rc, want_text):
        root = os.path.join(tmp, re.sub(r"\W", "_", name))
        os.makedirs(root)
        rows = build_sections_etalon(root, brief)
        mutate(root, rows)
        rc, out = run_case(root, TEST_SECTIONS)
        ok = rc == want_rc and want_text in out
        print("%s  [разделы] %s" % ("ok  " if ok else "FAIL", name) + ("" if ok else "\n" + out))
        results.append(ok)

    def first(pred):
        return next(n for n, t in items if pred(t))

    n89 = first(lambda t: lookup(WIDTHS_NAMED, t) == (390, 820, 1440) and norm(t).startswith("Владелец 27.10. Морской"))
    plain = first(lambda t: lookup(WIDTHS_NAMED, t) is None and lookup(NOTHING_TO_DRAW, t) is None and AS_DRAWN not in t)
    nothing = first(lambda t: lookup(NOTHING_TO_DRAW, t) is not None)

    def rewrite(root, fn):
        p = os.path.join(root, "to-draw.md")
        write_manifest(root, fn([l for l in open(p, encoding="utf-8").read().split("\n")[2:] if l]))

    case("эталон", lambda r, rows: None, 0, "to-draw: %d of %d items covered" % (len(items), len(items)))
    case("пропущенный пункт", lambda r, rows: rewrite(r, lambda L: [l for l in L if not l.startswith("| бриф:%d " % plain)]),
         1, "бриф:%d: пункта нет в манифесте" % plain)
    case("«—» у пункта вне списка", lambda r, rows: rewrite(r, lambda L: ["| бриф:%d | лист верен | — |" % plain if l.startswith("| бриф:%d " % plain) else l for l in L]),
         1, "бриф:%d: «—» допустим только" % plain)
    case("«—» у NOTHING_TO_DRAW проходит", lambda r, rows: None, 0, "items covered")
    case("у :89 нет 820", lambda r, rows: rewrite(r, lambda L: [l.replace("ed-%d-820.dc.html, " % n89, "") if l.startswith("| бриф:%d " % n89) else l for l in L]),
         1, "бриф:%d: нет ширин 820" % n89)
    case("артборд без файла", lambda r, rows: os.remove(os.path.join(r, "project", "ed-%d-1440.dc.html" % plain)),
         1, "бриф:%d: нет файла" % plain)
    case("у пункта без названных ширин нет артбордов", lambda r, rows: rewrite(r, lambda L: ["| бриф:%d | пункт | |" % plain if l.startswith("| бриф:%d " % plain) else l for l in L]),
         1, "бриф:%d: у пункта нет артбордов" % plain)
    shutil.rmtree(tmp, ignore_errors=True)


def cases():
    brief = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "docs", "newdesign4", "BRIEF_REWORK_RU.md")
    brief = os.path.abspath(brief)
    items = brief_items(brief)
    plain = next(n for n, t in items if not width_exempt(t))
    exempt = next((n for n, t in items if width_exempt(t)), None)
    word = next((n for n, t in items if "только" in t and not width_exempt(t)), None)
    tmp = tempfile.mkdtemp(prefix="tdc-", dir=os.environ.get("TMPDIR") or None)
    results = []

    def case(name, mutate, want_rc, want_text):
        root = os.path.join(tmp, re.sub(r"\W", "_", name))
        os.makedirs(root)
        rows = build_etalon(root, brief)
        mutate(root, rows)
        rc, out = run_case(root)
        ok = rc == want_rc and want_text in out
        print("%s  %s" % ("ok  " if ok else "FAIL", name) + ("" if ok else "\n" + out))
        results.append(ok)

    def noop(root, rows):
        pass

    def drop_row(root, rows):
        write_manifest(root, [r for r in rows if not r.startswith("| бриф:%d " % plain)])

    def drop_file(root, rows):
        os.remove(os.path.join(root, "project", "td-%d-820.dc.html" % plain))

    def drop_canvas(root, rows):
        p = os.path.join(root, "project", "canvas.json")
        d = json.load(open(p))
        del d["boards"]["td-%d-390.dc.html" % plain]
        json.dump(d, open(p, "w"))

    def drop_820(root, rows):
        write_manifest(root, [r.replace("td-%d-820.dc.html, " % plain, "") if r.startswith("| бриф:%d " % plain) else r for r in rows])

    def drop_138(root, rows):
        write_manifest(root, [r for r in rows if "138" not in r])

    def exempt_ok(root, rows):
        pass

    def only_no820(root, rows):
        write_manifest(root, [r.replace("td-%d-820.dc.html, " % word, "") if r.startswith("| бриф:%d " % word) else r for r in rows])

    case("эталон", noop, 0, "to-draw: %d of %d items covered" % (len(items), len(items)))
    case("пункт без строки", drop_row, 1, "бриф:%d: пункта нет в манифесте" % plain)
    case("артборд без файла", drop_file, 1, "бриф:%d: нет файла" % plain)
    case("артборд не в canvas.json", drop_canvas, 1, "бриф:%d: артборда" % plain)
    case("нет ширины 820", drop_820, 1, "бриф:%d: нет ширин 820" % plain)
    case("нет 138", drop_138, 1, "пожелание 138")
    if word is not None:
        case("«только» вне EXCEPTIONS без 820", only_no820, 1, "бриф:%d: нет ширин 820" % word)
    if exempt is not None:
        case("пункт с оговоркой (только 1440) проходит", exempt_ok, 0, "items covered")
    shutil.rmtree(tmp, ignore_errors=True)
    section_cases(brief, results)
    print("cases: %d of %d" % (sum(results), len(results)))
    return 0 if all(results) else 1


def main(argv):
    root = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
    opt = {"--brief": os.path.join(root, "docs/newdesign4/BRIEF_REWORK_RU.md"),
           "--manifest": os.path.join(root, "docs/design/to-draw.md"),
           "--canvas-dir": os.path.join(root, "docs/design/canvas")}
    if "--cases" in argv:
        return cases()
    sections, manifest_given = [], False
    i = 0
    while i < len(argv):
        if argv[i] == "--section" and i + 1 < len(argv):
            sections.append(argv[i + 1])
            i += 2
        elif argv[i] in opt and i + 1 < len(argv):
            manifest_given = manifest_given or argv[i] == "--manifest"
            opt[argv[i]] = argv[i + 1]
            i += 2
        else:
            print(__doc__)
            return 2
    if sections:
        if not manifest_given:
            opt["--manifest"] = os.path.join(root, "docs/design/edits.md")
        return report(*check_sections(opt["--brief"], opt["--manifest"], opt["--canvas-dir"], sections))
    return report(*check(opt["--brief"], opt["--manifest"], opt["--canvas-dir"]))


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
