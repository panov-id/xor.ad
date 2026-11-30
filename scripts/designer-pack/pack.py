#!/usr/bin/env python3
"""Designer pack: pack.py LAYOUTS OURS OUT.zip
LAYOUTS: cut archive layouts NNN-id-W.html + styles-W.css (scripts/designer-pack/layouts.py).
OURS: our app shots NNN-id-W.webp (scripts/designer-pack/shots.py).
Puts in: the brief RU/EN, screen data RU/EN, STRINGS.md (app strings RU/EN from app/src/i18n.ts), layouts/, layouts/ours/, INDEX.md (screen -> layout -> our shot -> brief lines).
Only names from the allow rules go in; any text with a leak pattern stops the pack. Exit 0 packed, 1 refused, 2 usage."""
import importlib.util, io, json, os, re, sys, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DOCS = {
    "BRIEF_REWORK_RU.md": ROOT / "docs/newdesign4/BRIEF_REWORK_RU.md",
    "BRIEF_REWORK_EN.md": ROOT / "docs/newdesign4/BRIEF_REWORK_EN.md",
    "SCREEN_DATA_RU.md": ROOT / "docs/newdesign4/SCREEN_DATA_RU.md",
    "SCREEN_DATA_EN.md": ROOT / "docs/newdesign4/SCREEN_DATA_EN.md",
}
WIDTHS = ("390", "820", "1440")
LAYOUT = re.compile(r"^(\d{3})-([a-z0-9-]+)-(390|820|1440)\.html\Z")
STYLE = re.compile(r"^styles-(390|820|1440)\.css\Z")
SHOT = re.compile(r"^([a-z0-9-]+)-(390|820|1440)\.webp\Z")  # app shots are named <inventory id>-<width> (shoot-nd4.mjs)
# what must never reach the designer: home paths, our user name and mail, keys, env files, session ids
# (not any @gmail: the archive's own demo cafe address kalinda.cafe@gmail.com sits in 9 layouts)
LEAK = re.compile(r"/home/|/tmp/|eugene|evgeny|panov|ev\.panov|BEGIN [A-Z ]*PRIVATE KEY|sk-[A-Za-z0-9]{20}|"
                  r"GITHUB_TOKEN|\.env\.deploy|secrets\.env|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|"
                  r"relay\.panov\.id|panov\.id|localhost|127\.0\.0\.1|\b(?:10\.\d+|192\.168)\.\d+\.\d+|evgenii|psytican|"
                  r"sk-ant-|sk-proj-|ghp_[A-Za-z0-9]{20}|(?-i:AKIA[0-9A-Z]{16})|eyJ[A-Za-z0-9_-]{10,}\.|"
                  r"postgres(?:ql)?://\S*:\S*@|(?:PASSWORD|SECRET|API_KEY)=|"
                  r"\bxor\.ad\b|\bT-\d{3}\b|our (?:wiring )?debt|наш долг|found along|найдено по ходу|"
                  r"app/src/|scripts/|/root/|~/\.ssh|id_ed25519|C:\\Users\\|"
                  r"\b172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+|"
                  r"ssh-ed25519 |xoxb-|(?-i:AIza[0-9A-Za-z_-]{20,})|glpat-", re.I)
EXT_REF = re.compile(r"""(?:\bsrc|\bhref|\bsrcset|\bposter|\bcontent=["']?\d+;\s*url)\s*=\s*["']?(?!data:|#|%23)([^"'\s>]+)|url\(\s*["']?(?!data:|#|%23)([^"')\s]+)|@import\s+["']([^"']+)""", re.I)
TEXT = (".md", ".html", ".css")
# a layout runs offline in the designer's browser: no network calls, forms, frames or handlers (lens r2 security 2)
NET = re.compile(r"\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|\bimport\s*\(|(?<!@)\bimport\s+(?:[\w*{}\s,]+\s+from\s+)?[\"'](?:https?:)?//|<\s*(?:form|iframe|object|embed|base|link\s[^>]*rel=[\"']?(?:preconnect|prefetch|dns-prefetch))\b|"
                 r"\s(?:on[a-z]+|formaction|ping|background)\s*=|image-set\s*\(|data:text/html", re.I)


def same_lines(ru, en):
    """INDEX cites RU line numbers for both briefs: the copies must split into the same number of lines, the way index() splits them."""
    r, e = len(ru.decode().splitlines()), len(en.decode().splitlines())
    if r != e:
        refuse(f"brief copies differ in lines (RU {r}, EN {e}): INDEX line numbers would not hold for EN")


def refuse(why):
    print("pack: REFUSED —", why)
    sys.exit(1)


def leak_check(name, data):
    if name.endswith(TEXT):  # text must decode, else the filter would fail open
        try:
            data = data.decode("utf-8")
        except UnicodeDecodeError as e:
            refuse(f"{name} is not UTF-8 (byte {e.start})")
    elif name.endswith(".webp"):
        if data[:4] != b"RIFF" or data[8:12] != b"WEBP":
            refuse(f"{name} has no RIFF/WEBP header")
        size = int.from_bytes(data[4:8], "little") + 8
        if size != len(data):
            refuse(f"{name} has {len(data) - size} bytes outside its RIFF")
        pos = 12
        while pos + 8 <= len(data):  # metadata chunks may carry an author, a device or a place
            cid = data[pos:pos + 4]
            if cid in (b"EXIF", b"XMP ", b"ICCP"):
                refuse(f"{name} carries a {cid.decode().strip()} chunk")
            pos += 8 + ((int.from_bytes(data[pos + 4:pos + 8], "little") + 1) & ~1)
        data = data.decode("latin-1")
    else:
        refuse(f"{name} has an unknown type")
    if name.startswith("layouts/") and name.endswith((".html", ".css")):  # opened offline: only its own styles file
        net = NET.search(data)
        if net:
            refuse(f"{name} holds «{net.group(0).strip()[:40]}»: a layout may not call out, post, frame or handle events")
        for m in EXT_REF.finditer(data):
            ref = next(g for g in m.groups() if g)
            if not STYLE.match(ref):
                refuse(f"{name} loads «{ref[:60]}»: a layout may load only styles-W.css")
    hit = LEAK.search(data)
    if hit:
        refuse(f"{name} holds «{hit.group(0)}» at char {hit.start()}")


# the designer copy of the brief is cut by designer-copy.py (one implementation, also run by brief.cases.py and criterion A5)
_spec = importlib.util.spec_from_file_location("designer_copy", Path(__file__).with_name("designer-copy.py"))
_dc = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_dc)
DOC_LEAK = re.compile(r"our (?:wiring )?debt|наш долг|долг подключения|«Found along the way»|«Найдено по ходу работы»|«Reconciliation|«Итог сверки", re.I)


def designer_copy(name, data):
    text = data.decode("utf-8")
    if name.startswith("BRIEF_REWORK_"):
        try:
            text = _dc.copy(text, "EN" if name.endswith("_EN.md") else "RU")
        except ValueError as e:
            refuse(f"{name}: {e}")
        node, trace = _dc.leftovers(text.split("\n"))
        if node or trace:
            refuse(f"{name} designer copy holds internal «{(node or trace)[0][1].strip()[:60]}» at line {(node or trace)[0][0]}")
    hit = DOC_LEAK.search(text)
    if hit:
        refuse(f"{name} designer copy holds internal «{hit.group(0)}» at char {hit.start()}")
    return text.encode("utf-8")


def read_plain(path):
    if path.is_symlink() or not path.is_file():
        refuse(f"{path} is a link or not a regular file")
    return path.read_bytes()


def index(screens, ours, brief_ru, brief_en):
    lines, en = brief_ru.splitlines(), brief_en.splitlines()
    off = []
    out = ["# Index: screen -> archive layout -> our shot -> brief lines (BRIEF_REWORK_RU.md; BRIEF_REWORK_EN.md has the same line numbers)", "",
           "| # | id | layouts 390 / 820 / 1440 | our shots 390 / 820 / 1440 | brief lines |", "|---|---|---|---|---|"]
    for (num, sid) in sorted(screens):
        lay = " · ".join(f"[{w}](layouts/{num}-{sid}-{w}.html)" if (num, sid, w) in screens[(num, sid)] else "—" for w in WIDTHS)
        shot = " · ".join(f"[{w}](layouts/ours/{num}-{sid}-{w}.webp)" if (num, sid, w) in ours else "—" for w in WIDTHS)
        n = int(num)  # a bare one-digit number is a section or a step, not a screen: it needs a screen word or zeros
        bare = rf"(?<![\d.])0*{n}(?![\d.])" if n >= 10 else rf"(?:(?<![\d.])0{{1,2}}{n}|(?:[Ss]creens?|[Ээ]кран\w*) {n})(?![\d.])"
        pat = re.compile(rf"{bare}|`{re.escape(sid)}`")
        hits = [str(i + 1) for i, l in enumerate(lines) if pat.search(l) and not l.startswith("|")]
        off += [f"{num}@{h}" for h in hits if int(h) > len(en) or not pat.search(en[int(h) - 1])]
        out.append(f"| {num} | {sid} | {lay} | {shot} | {', '.join(hits[:12]) or '—'} |")
    if off:
        refuse(f"INDEX cites RU lines that do not name the same screen in EN: {', '.join(off[:10])}")
    want = len(screens) * len(WIDTHS)
    have = sum(1 for (num, sid) in screens for w in WIDTHS if (num, sid, w) in ours)
    out[1:1] = ["", f"«—» under «our shots» means our app was not shot on that screen at that width: {want - have} of {want} missing "
                f"(our walk did not reach it, nothing to compare with). It is not a design ask; the archive layout is the target.", "",
                f"«—» в столбце «our shots»: наше приложение на этом экране и ширине не снято, не хватает {want - have} из {want} "
                f"(обход туда не дошёл, сравнивать не с чем). Это не задание дизайнеру; цель — вёрстка архива.", "",
                "«—» under «brief lines»: the brief has no change for that screen; build it as the layout shows. "
                "/ «—» в столбце «brief lines»: в брифе правок по экрану нет; верстать как в вёрстке.", "",
                "Russian and English strings of our app: [STRINGS.md](STRINGS.md). / Русские и английские строки приложения: [STRINGS.md](STRINGS.md).", ""]
    return "\n".join(out) + "\n"


I18N = ROOT / "app/src/i18n.ts"
# the app merges depth, web, APP in this order, a later key wins (app/src/i18n.ts makeSay, app/src/i18n-core.ts:92-95)
NO_EN = "(no English yet, the app shows the Russian) "  # makeSay falls back to RU, app/src/i18n-core.ts:94
RU_PLURAL = "(a Russian-only plural form; English uses .one / .other)"
LOCALES = (ROOT / "depth/ink/locales", ROOT / "web/src/locales")
WIZ = ROOT / "app/src/nd4/texts"  # wizard-N.en.json: list of EN; wizard-N.ru.json: dict EN -> RU; key wizard-N:<EN> (docs/design/ru-longest.md)


def wizard_rows():
    """[(key, ru, en)] of the first-run wizard, N = 1..4; the two files of a step must hold the same English strings."""
    esc = lambda v: str(v).replace("\n", " / ").replace("|", "\\|")
    rows = []
    for n in range(1, 5):
        en = json.loads(read_plain(WIZ / f"wizard-{n}.en.json"))
        ru = json.loads(read_plain(WIZ / f"wizard-{n}.ru.json"))
        if set(en) != set(ru):
            refuse(f"wizard-{n}: EN and RU files differ in {sorted(set(en) ^ set(ru))[:3]}")
        rows += [(f"wizard-{n}:{esc(e)}", esc(ru[e]), esc(e)) for e in en]
    return rows
I18N_LINE = re.compile(r'^\s+"([A-Za-z0-9_.-]+)": "((?:[^"\\]|\\.)*)",?\s*$')


def strings(src):
    """The app's own strings, RU next to EN, from the APP dictionary of app/src/i18n.ts (blocks «  ru: {» and «  en: {»)."""
    blocks, cur = {"ru": {}, "en": {}}, None
    for line in src.splitlines():
        if line in ("  ru: {", "  en: {"):
            cur = line.strip()[:2]
        elif line.startswith("  }"):
            cur = None
        elif cur and (m := I18N_LINE.match(line)):
            blocks[cur][m[1]] = m[2].replace("\\n", " / ").replace('\\"', '"').replace("|", "\\|")
    if len(blocks["ru"]) < 100 or len(blocks["en"]) < 100:
        refuse(f"i18n.ts strings not found: ru {len(blocks['ru'])}, en {len(blocks['en'])}")
    clean = lambda d: {k: str(v).replace("\n", " / ").replace("|", "\\|") for k, v in d.items()}
    ru, en = {}, {}
    for loc in LOCALES:
        ru.update(clean(json.loads(read_plain(loc / "ru.json")))); en.update(clean(json.loads(read_plain(loc / "en.json"))))
    ru.update(blocks["ru"]); en.update(blocks["en"])
    allk = sorted(set(ru) | set(en))
    ru = {k: ru.get(k, "(English-only key: the app shows the English) " + en.get(k, "")) for k in allk}
    wiz = wizard_rows()
    out = ["# App strings: RU and EN (from our app's dictionaries, merged as the app does). Our shots are taken in English; draw Russian with the RU column. «(no English yet…)»: no English string, the app shows the Russian; «(a Russian-only plural form…)»: a Russian number form (2–4, 5+) English does not have. Words in the strings: «node» means the server (the brief says «server»); «depth» is our terminal client, its strings are here for reference.",
           "# Строки приложения: RU и EN (из нашего приложения). Наши снимки сняты по-английски; русский текст брать из столбца RU. Пометка «(no English yet…)» — английской строки нет, приложение показывает русскую; «(a Russian-only plural form…)» — русская форма числа (2–4, 5+), в английском её нет, там .one / .other. В строках «узел» (node) — это сервер (в брифе он называется «сервер»); «depth» — наш терминальный клиент, его строки даны для справки.", "",
           f"{len(ru) + len(wiz)} keys. The key's first part is the area (app.reg = registration, app.feed = feed; wizard-N:<English> = step N of the first-run wizard). / {len(ru) + len(wiz)} ключей; первая часть ключа — раздел (wizard-N:<English> — шаг N мастера первого запуска).", "",
           "| key | RU | EN |", "|---|---|---|"]
    out += [f"| {k} | {ru[k]} | {en[k] if k in en else (RU_PLURAL if re.search(r'\.(?:few|many)\Z', k) and (re.sub(r'\.(?:few|many)\Z', '.other', k) in en or re.sub(r'\.(?:few|many)\Z', '', k) in en) else NO_EN + ru[k])} |" for k in sorted(ru)]
    out += [f"| {k} | {r} | {e} |" for k, r, e in wiz]
    return "\n".join(out) + "\n"


def main():
    if len(sys.argv) != 4:
        print(__doc__)
        sys.exit(2)
    lay_dir, ours_dir, out = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
    files, screens, ours, skipped = {}, {}, set(), []
    for name, path in DOCS.items():
        files[name] = designer_copy(name, read_plain(path))
    for f in sorted(os.listdir(lay_dir)):
        m = LAYOUT.match(f)
        if m:
            screens.setdefault((m[1], m[2]), set()).add((m[1], m[2], m[3]))
        elif not STYLE.match(f):
            refuse(f"layouts/{f} is not a layout or a style")
        files[f"layouts/{f}"] = read_plain(lay_dir / f)
    missing = [f"styles-{w}.css" for w in WIDTHS if f"layouts/styles-{w}.css" not in files]
    short = [f"{n}-{i}" for (n, i), ws in screens.items() if len(ws) != len(WIDTHS)]
    if not screens or missing or short:
        refuse(f"layouts incomplete: {len(screens)} screens, styles missing {missing}, screens short of a width {short[:5]}")
    number = {sid: num for num, sid in screens}  # layout names equal inventory ids (checked 20.11: 283 of 283)
    for f in sorted(os.listdir(ours_dir)):
        m = SHOT.match(f)
        if not m:
            refuse(f"our shot {f} is not <inventory id>-<width>.webp")
        if m[1] not in number:  # a screen of ours the archive does not draw: not the designer's subject
            skipped.append(f)
            continue
        num = number[m[1]]
        ours.add((num, m[1], m[2]))
        files[f"layouts/ours/{num}-{m[1]}-{m[2]}.webp"] = read_plain(ours_dir / f)
    files["STRINGS.md"] = strings(read_plain(I18N).decode("utf-8")).encode()
    same_lines(files["BRIEF_REWORK_RU.md"], files["BRIEF_REWORK_EN.md"])
    files["INDEX.md"] = index(screens, ours, files["BRIEF_REWORK_RU.md"].decode(), files["BRIEF_REWORK_EN.md"].decode()).encode()
    for name, data in files.items():
        leak_check(name, data)
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name in sorted(files):
            z.writestr(f"sosed-designer-pack/{name}", files[name])
    out.write_bytes(buf.getvalue())
    n_lay = sum(len(v) for v in screens.values())
    print(f"packed {len(files)} files: screens {len(screens)}, layouts {n_lay}, our shots {len(ours)} of {n_lay}, "
          f"{out.stat().st_size // 1024} KB -> {out.name}; shots of non-archive screens left out: {len(skipped)}")


if __name__ == "__main__":
    main()
