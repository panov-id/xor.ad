#!/usr/bin/env python3
"""Cases for pack.py: python3 -I pack.cases.py LAYOUTS OURS. Temp copies only; plants faults, packs.
Leak patterns are read from pack.py's LEAK, one planted sample per pattern, so a new pattern without a sample fails."""
import re, shutil, subprocess, sys, tempfile, zipfile
from pathlib import Path

PACK = Path(__file__).with_name("pack.py")
lay, ours = Path(sys.argv[1]), Path(sys.argv[2])
tmp = Path(tempfile.mkdtemp())
failed = total = 0
made = []
SAMPLE = {"/home/": "/home/someone/x", "/tmp/": "/tmp/x/y", "eugene": "Eugene", "evgeny": "Evgeny", "panov": "Panov", "ev\\.panov": "ev.panov",
          "BEGIN [A-Z ]*PRIVATE KEY": "-----BEGIN RSA PRIVATE KEY-----", "sk-[A-Za-z0-9]{20}": "sk-" + "a" * 24,
          "GITHUB_TOKEN": "GITHUB_TOKEN=x", "\\.env\\.deploy": "deploy/.env.deploy", "secrets\\.env": "secrets.env",
          "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}": "13c0ae10-00e7-4997-9958-7a56026998b5",
          "relay\\.panov\\.id": "https://report.relay.panov.id/x", "panov\\.id": "id.panov.id", "localhost": "http://localhost:5173/",
          "127\\.0\\.0\\.1": "127.0.0.1:8787", "\\b(?:10\\.\\d+|192\\.168)\\.\\d+\\.\\d+": "host 192.168.1.5",
          "evgenii": "Evgenii", "psytican": "PSYTICAN", "sk-ant-": "sk-ant-api03", "sk-proj-": "sk-proj-abc",
          "ghp_[A-Za-z0-9]{20}": "ghp_" + "a" * 22, "(?-i:AKIA[0-9A-Z]{16})": "AKIA" + "A" * 16,
          "eyJ[A-Za-z0-9_-]{10,}\\.": "eyJhbGciOiJIUzI1NiJ9.x", "postgres(?:ql)?://\\S*:\\S*@": "postgres://relay:pw@db:5432/relay",
          "(?:PASSWORD|SECRET|API_KEY)=": "SMTP_PASSWORD=hunter2",
          "\\bxor\\.ad\\b": "relay.xor.ad", "\\bT-\\d{3}\\b": "see T-011", "our (?:wiring )?debt": "our debt", "наш долг": "наш долг",
          "found along": "Found along the way", "найдено по ходу": "Найдено по ходу", "app/src/": "app/src/i18n.ts", "scripts/": "scripts/x.sh",
          "/root/": "/root/.ssh", "~/\\.ssh": "~/.ssh/id", "id_ed25519": "id_ed25519", "C:\\\\Users\\\\": "C:\\Users\\me",
          "\\b172\\.(?:1[6-9]|2\\d|3[01])\\.\\d+\\.\\d+": "host 172.20.1.2", "ssh-ed25519 ": "ssh-ed25519 AAAA", "xoxb-": "xoxb-123",
          "(?-i:AIza[0-9A-Za-z_-]{20,})": "AIza" + "a" * 24, "glpat-": "glpat-abc"}


def run(l, o, name):
    r = subprocess.run([sys.executable, "-I", str(PACK), str(l), str(o), str(tmp / name)], capture_output=True, text=True)
    return r.returncode, r.stdout + r.stderr


def case(name, ok, detail=""):
    global failed, total
    total += 1
    for d in made:  # copies are big: free each one once its case is judged
        shutil.rmtree(d, ignore_errors=True)
    made.clear()
    if not ok:
        failed += 1
        print("FAIL", name, str(detail).strip()[:200])


def copy(src, name):
    d = tmp / name
    shutil.copytree(src, d)
    made.append(d)
    return d


rc, out = run(lay, ours, "good.zip")
case("clean pack packs", rc == 0, out)
if rc == 0:
    z = zipfile.ZipFile(tmp / "good.zip")
    names = z.namelist()
    want = sorted(p.name for p in lay.iterdir())
    got = sorted(n.split("/layouts/", 1)[1] for n in names if "/layouts/" in n and "/ours/" not in n)
    case("every layout file is in the zip", want == got, f"{len(want)} vs {len(got)}")
    rows = [l for l in z.read("sosed-designer-pack/INDEX.md").decode().splitlines() if re.match(r"\| \d{3} \|", l)]
    case("index has one row per archive screen", len(rows) == len({p.name[:3] for p in lay.glob("*.html")}), len(rows))
    idx = z.read("sosed-designer-pack/INDEX.md").decode()
    gaps = sum(l.split("|")[4].count("—") for l in rows)
    m = re.search(r"(\d+) of (\d+) missing", idx)
    case("index legend counts the missing shots", bool(m) and int(m.group(1)) == gaps and int(m.group(2)) == 3 * len(rows),
         (m and m.group(0), gaps))
    r = re.search(r"не хватает (\d+) из (\d+)", idx)
    case("index Russian legend has the same count", bool(r and m) and r.groups() == m.groups(), r and r.group(0))
    st = z.read("sosed-designer-pack/STRINGS.md").decode() if "sosed-designer-pack/STRINGS.md" in names else ""
    src = (Path(__file__).resolve().parents[2] / "app/src/i18n.ts").read_text(encoding="utf-8")
    ru_block = src.split("\n  ru: {\n", 1)[1].split("\n  en: {\n", 1)[0]
    keys = set(re.findall(r'^\s+"([A-Za-z0-9_.-]+)": "', ru_block, re.M))
    import json as _j
    root = Path(__file__).resolve().parents[2]
    for loc in ("depth/ink/locales", "web/src/locales"):
        keys |= set(_j.loads((root / loc / "ru.json").read_text(encoding="utf-8")))
    rows_st = set(re.findall(r"^\| ([A-Za-z0-9_.-]+) \|", st, re.M)) - {"key"}  # the header row
    case("STRINGS.md has every RU key the app merges (depth, web, APP)", bool(keys) and keys <= rows_st, f"{len(keys)} vs {len(rows_st)}: {sorted(keys - rows_st)[:3]}")
    case("STRINGS.md carries a web locale string", "| common.back |" in st)
    case("INDEX links STRINGS.md", "(STRINGS.md)" in idx)
    en_keys = set(re.findall(r'^\s+"([A-Za-z0-9_.-]+)": "', src.split("\n  en: {\n", 1)[1], re.M))
    for loc in ("depth/ink/locales", "web/src/locales"):
        en_keys |= set(_j.loads((root / loc / "en.json").read_text(encoding="utf-8")))
    marked = set(re.findall(r"^\| ([A-Za-z0-9_.-]+) \| .* \| \(no English yet, the app shows the Russian\) ", st, re.M))
    plural = {k for k in keys - en_keys if re.search(r"\.(?:few|many)\Z", k) and (re.sub(r"\.(?:few|many)\Z", ".other", k) in en_keys or re.sub(r"\.(?:few|many)\Z", "", k) in en_keys)}
    case("STRINGS.md marks exactly the keys with no English", marked == keys - en_keys - plural and " | — |" not in st, f"{len(marked)} vs {len(keys - en_keys - plural)}")
    case("STRINGS.md names Russian-only plural forms", bool(plural) and all(f"| {k} | " in st and "(a Russian-only plural form" in st.split(f"| {k} | ", 1)[1].split("\n", 1)[0] for k in plural), len(plural))
    case("STRINGS.md header explains both markers in RU and EN", all(m in "\n".join(st.splitlines()[:2]) for m in ("no English string", "Russian number form", "приложение показывает русскую", "русская форма числа")))
    case("STRINGS.md header names no repo path", not re.search(r"app/src|/locales|i18n\.ts", "\n".join(st.splitlines()[:2])))
    wiz_rows = re.findall(r"^\| (wizard-\d:.+?) \| .* \| .* \|$", st, re.M)
    wiz_n = sum(len(_j.loads((root / f"app/src/nd4/texts/wizard-{n}.en.json").read_text(encoding="utf-8"))) for n in range(1, 5))
    case("STRINGS.md counts its keys, wizard included", wiz_n > 0 and len(wiz_rows) == wiz_n and f"{len(keys | en_keys) + wiz_n} keys." in st, f"want {len(keys | en_keys)} + {wiz_n}, rows {len(wiz_rows)}")
    case("STRINGS.md carries the wizard strings", "\n| wizard-1:Skip | Пропустить | Skip |\n" in st and "| Скажите своей улице |" in st, wiz_n)
    for doc in ("BRIEF_REWORK_RU.md", "BRIEF_REWORK_EN.md"):
        bt = z.read(f"sosed-designer-pack/{doc}").decode("utf-8")
        case(f"{doc} designer copy has no source lines", "↳" not in bt and "owner-decisions-" not in bt and "relay/node/src" not in bt)
    case("STRINGS.md carries English-only keys", bool(en_keys - keys) and all(f"| {k} | " in st for k in en_keys - keys), sorted(en_keys - keys)[:3])
    case("STRINGS.md carries the RU check-step strings", "| app.reg.check_again | Показать код снова | Show the code again |" in st)
    case("index explains an empty brief cell", "«—» under «brief lines»" in idx and "«—» в столбце «brief lines»" in idx)
    for doc in ("BRIEF_REWORK_RU.md", "BRIEF_REWORK_EN.md", "SCREEN_DATA_RU.md", "SCREEN_DATA_EN.md"):
        case(f"{doc} is in the zip", f"sosed-designer-pack/{doc}" in names)
    for doc, cut, keep in (("BRIEF_REWORK_RU.md", "## Найдено по ходу работы", "## Открытые вопросы"),
                           ("BRIEF_REWORK_EN.md", "## Found along the way", "## Open questions")):
        t = z.read(f"sosed-designer-pack/{doc}").decode()
        case(f"{doc}: designer copy ends before the internal tail", cut not in t and keep in t
             and "## Reconciliation" not in t and "## Итог сверки" not in t)
    # one implementation: the brief in the zip equals designer-copy.py's output for the same brief; the planted mutant (a rule lost in the copy pack.py loads) must go red
    import importlib.util as _iu
    def real_copy(doc, lang, dc=PACK.with_name("designer-copy.py")):
        sp = _iu.spec_from_file_location("dc_" + lang, dc); m = _iu.module_from_spec(sp); sp.loader.exec_module(m)
        return m.copy((ROOT / "docs/newdesign4" / doc).read_text(encoding="utf-8"), lang)
    ROOT = Path(__file__).resolve().parents[2]
    zb = {lang: z.read(f"sosed-designer-pack/BRIEF_REWORK_{lang}.md").decode() for lang in ("RU", "EN")}
    def brief_problems(zb):
        bad = [f"{l} differs from designer-copy.py" for l in ("RU", "EN") if zb[l] != real_copy(f"BRIEF_REWORK_{l}.md", l)]
        for l, t in zb.items():
            bad += [f"{l} holds «{m}»" for m in ("(;", "↳", "Найдено по ходу", "Found along") if m in t]
            bad += [f"{l} holds «{m.group()}»" for m in re.finditer(r"(?<![\w-])(?:код|code): ", t)]
            bad += [f"{l}:{i + 1} holds node/узел" for i, x in enumerate(t.split("\n")) if re.search(r"\bnodes?\b|\bузе?л", x, re.I)]
        if len(zb["RU"].splitlines()) != len(zb["EN"].splitlines()):
            bad.append(f"RU {len(zb['RU'].splitlines())} and EN {len(zb['EN'].splitlines())} lines differ")
        return bad
    case("zip briefs equal designer-copy.py, have no source traces, RU and EN have the same line count", not brief_problems(zb), brief_problems(zb)[:3])
    mut = tmp / "mutant"
    (mut / "scripts/designer-pack").mkdir(parents=True)
    for d in ("docs", "app", "depth", "web"):
        (mut / d).symlink_to(ROOT / d)
    shutil.copy(PACK, mut / "scripts/designer-pack/pack.py")
    dcs = PACK.with_name("designer-copy.py").read_text(encoding="utf-8")
    assert '"Каждая строка говорит", ' in dcs
    (mut / "scripts/designer-pack/designer-copy.py").write_text(dcs.replace('"Каждая строка говорит", ', "", 1), encoding="utf-8")
    r = subprocess.run([sys.executable, "-I", str(mut / "scripts/designer-pack/pack.py"), str(lay), str(ours), str(tmp / "mut.zip")], capture_output=True, text=True)
    mz = zipfile.ZipFile(tmp / "mut.zip") if r.returncode == 0 else None
    mb = {l: mz.read(f"sosed-designer-pack/BRIEF_REWORK_{l}.md").decode() for l in ("RU", "EN")} if mz else None
    pr = brief_problems(mb) if mb else []
    print("  mutant (pack loads a designer-copy.py that lost one rule):", pr[:2] or r.stdout + r.stderr)
    case("mutant: a zip brief cut by another implementation is caught (pack refuses it, or the equality check goes red)", r.returncode == 1 or bool(pr), r.stdout + r.stderr)
    links = re.findall(r"\]\(([^)]+)\)", z.read("sosed-designer-pack/INDEX.md").decode())
    case("every index link resolves inside the zip", all(f"sosed-designer-pack/{l}" in names for l in links),
         [l for l in links if f"sosed-designer-pack/{l}" not in names][:3])

# leak patterns, read from pack.py: each must have a sample, each sample must be refused
src = PACK.read_text()
leak = re.search(r'LEAK = re\.compile\((.*?), re\.I\)', src, re.S)
leak = [None, "".join(re.findall(r'r"(.*?)"\s*(?:\n|$)', leak[1]))]
leak.append("")
full, patterns, depth, cur = leak[1] + leak[2], [], 0, ""
for ch in full.replace("\\\\", "\x00\x00"):  # split on top-level "|" only; escaped pairs hidden
    depth += (ch == "(") - (ch == ")")
    if ch == "|" and depth == 0:
        patterns.append(cur)
        cur = ""
    else:
        cur += ch
patterns.append(cur)
patterns = [x.replace("\x00", "\\") for x in patterns]
case("every leak pattern has a planted sample", set(patterns) == set(SAMPLE), set(patterns) ^ set(SAMPLE))
first = sorted(lay.glob("*.html"))[0].name
for i, (pattern, text) in enumerate(SAMPLE.items()):
    l2 = copy(lay, f"leak{i}")
    (l2 / first).write_text((l2 / first).read_text() + text)
    rc, out = run(l2, ours, "leak.zip")
    case(f"planted «{text[:20]}» is refused", rc == 1 and "REFUSED" in out, out)
# the archive's own demo mail is not a leak
l4 = copy(lay, "demo-mail")
(l4 / first).write_text((l4 / first).read_text() + "kalinda.cafe@gmail.com")
rc, out = run(l4, ours, "demo.zip")
case("archive demo mail passes", rc == 0, out)
# product brands and archive file names are not leaks
l5 = copy(lay, "brands")
(l5 / first).write_text((l5 / first).read_text() + "sosed.place neighbro.place sosed neighbro sosed-design-2026-10-29_2.zip kypros-phone.html")
rc, out = run(l5, ours, "brands.zip")
case("brands and archive file names pass", rc == 0 and "packed" in out, out)

# designer copy: internal words above the cut are refused, a brief with no cut heading is refused
import importlib.util
spec = importlib.util.spec_from_file_location("pack", PACK); pk = importlib.util.module_from_spec(spec); spec.loader.exec_module(pk)
def refused(name, text):
    try:
        pk.designer_copy(name, text.encode())
    except SystemExit as e:
        return e.code == 1
    return False
for planted in ("x: our wiring debt.\n", "x — долг подключения.\n", "see «Reconciliation over»\n"):  # «our debt»/«наш долг» are cut by designer-copy.py itself; the pack guard stays for the forms it does not cut
    case(f"designer copy refuses «{planted.strip()}»", refused("BRIEF_REWORK_EN.md", "# B\n" + planted + "## Found along the way\nlog\n"))
def lines_refused(ru, en):
    try:
        pk.same_lines(ru, en)
    except SystemExit as e:
        return e.code == 1
    return False
case("brief copies with different line counts are refused", lines_refused(b"a\nb\n", b"a\n"))
case("a line separator U+2028 counts as a line", lines_refused("a\u2028b\n".encode(), b"a b\n"))
def index_refused(ru, en):
    try:
        pk.index({("045", "x"): {("045", "x", 390)}}, set(), ru, en)
    except SystemExit as e:
        return e.code == 1
    return False
case("INDEX refuses a RU line whose EN twin names another screen", index_refused("a\nscreen 045 here\n", "screen 045 here\na\n"))
case("INDEX passes when the EN twin names the same screen", not index_refused("a\nscreen 045 here\n", "b\nsheet 045 there\n"))
case("brief copies with equal line counts pass", not lines_refused(b"a\nb\n", b"x\ny\n"))
case("brief with no internal heading is refused", refused("BRIEF_REWORK_EN.md", "# B\nclean\n"))
case("clean brief passes and loses its tail", pk.designer_copy("BRIEF_REWORK_EN.md",
     "# B\nok (see «Found along the way», item x)\n## Found along the way\nour debt\n".encode()) == b"# B\nok\n")
case("see-clause with inner brackets is cut whole", pk.designer_copy("BRIEF_REWORK_EN.md",
     "a (see «Found along the way», item «x (tablet).»)\n## Found along the way\n".encode()) == b"a\n")  # designer-copy.py cuts the pointer to the end of its line (the brief writes it there)
for j, ext in enumerate(('<img src="https://cdn.example/x.png">', '<img srcset="https://cdn.example/x.png 2x">', "<style>@import 'http://x/y.css'</style>", "<div style=\"background:url(../x.png)\">",
                          '<script src="https://cdn.example/a.js"></script>', '<link rel="stylesheet" href="https://cdn.example/a.css">',
                          "<style>@font-face{src:url(http://cdn.example/f.woff2)}</style>", '<svg><use href="https://cdn.example/s.svg#i"/></svg>',
                          '<meta http-equiv="refresh" content="0; url=https://x.example/">', "<meta http-equiv=refresh content='0;url=https://x.example/'>",
                          '<img srcset="a.png 1x, https://cdn.example/x.png 2x">')):
    l9 = copy(lay, f"ext{j}")
    (l9 / first).write_text((l9 / first).read_text() + ext)
    rc, out = run(l9, ours, "ext.zip")
    case(f"layout loading «{ext[:24]}» is refused", rc == 1 and "may load only" in out, out)
l7 = copy(lay, "nostyle")
(l7 / "styles-820.css").unlink()
rc, out = run(l7, ours, "nostyle.zip")
case("missing styles file is refused", rc == 1 and "incomplete" in out, out)
l8 = copy(lay, "shortw")
(l8 / sorted(p.name for p in l8.glob("*-1440.html"))[0]).unlink()
rc, out = run(l8, ours, "shortw.zip")
case("screen short of a width is refused", rc == 1 and "incomplete" in out, out)
if (tmp / "good.zip").exists():
    row1 = [l for l in zipfile.ZipFile(tmp / "good.zip").read("sosed-designer-pack/INDEX.md").decode().splitlines() if l.startswith("| 001 |")]
    br = zipfile.ZipFile(tmp / "good.zip").read("sosed-designer-pack/BRIEF_REWORK_RU.md").decode().splitlines()
    hits = row1[0].rsplit("|", 2)[1].strip().split(", ") if row1 else []
    case("index row 001 names no section-number lines", all(h == "—" or not br[int(h) - 1].startswith("- Задание") for h in hits), hits)
case("screen data with a debt word is refused", refused("SCREEN_DATA_EN.md", "x: our debt\n"))

l3 = copy(lay, "stray")
(l3 / "notes.txt").write_text("internal")
rc, out = run(l3, ours, "stray.zip")
case("stray file in layouts is refused", rc == 1 and "not a layout" in out, out)
o3 = copy(ours, "badshot")
(o3 / "Shot 1.webp").write_bytes(b"x")
rc, out = run(lay, o3, "badshot.zip")
case("badly named shot is refused", rc == 1 and "is not <inventory id>" in out, out)
o4 = copy(ours, "foreign")
(o4 / "not-an-archive-screen-390.webp").write_bytes(b"x")
rc, out = run(lay, o4, "foreign.zip")
case("shot of a non-archive screen is left out and counted", rc == 0 and "not-an-archive-screen" not in
     "".join(zipfile.ZipFile(tmp / "foreign.zip").namelist()) and "left out:" in out, out)
# new faults: undecodable byte, fake webp, real-header webp with secret, symlink
l5 = copy(lay, "badbyte")
(l5 / first).write_bytes((l5 / first).read_bytes() + b"\xff /home/x GITHUB_TOKEN=abc")
rc, out = run(l5, ours, "badbyte.zip")
case("undecodable byte plus secret is refused", rc == 1 and "REFUSED" in out, out)
shot = sorted(ours.glob("*.webp"))[0]
sid = [p.name for p in lay.glob("*.html")][0][4:].rsplit("-", 1)[0]
wname = f"{sid}-390.webp"
o5 = copy(ours, "fakewebp")
(o5 / wname).write_bytes(b"<html>plain text</html>")
rc, out = run(lay, o5, "fakewebp.zip")
case("text named .webp is refused", rc == 1 and "RIFF/WEBP" in out, out)
o6 = copy(ours, "secretwebp")
body = b"WEBP /home/someone \xff"
(o6 / wname).write_bytes(b"RIFF" + len(body).to_bytes(4, "little") + body)
rc, out = run(lay, o6, "secretwebp.zip")
case("real-header webp with secret is refused", rc == 1 and "/home/" in out, out)
real = shot.read_bytes()
o7 = copy(ours, "tailwebp")
(o7 / wname).write_bytes(real + b"tail")
rc, out = run(lay, o7, "tailwebp.zip")
case("webp with bytes after its RIFF is refused", rc == 1 and "outside its RIFF" in out, out)
o8 = copy(ours, "exifwebp")
chunk = b"EXIF" + (6).to_bytes(4, "little") + b"Author"
body = real[8:] + chunk
(o8 / wname).write_bytes(b"RIFF" + len(body).to_bytes(4, "little") + body)
rc, out = run(lay, o8, "exifwebp.zip")
case("webp with an EXIF chunk is refused", rc == 1 and "EXIF chunk" in out, out)
for tag, probe in (("fetch", "<script>fetch('x')</script>"), ("onerror", '<img alt="" onerror="go()">'), ("form", '<form method="post"></form>'),
                   ("iframe", "<iframe></iframe>"), ("object", "<object></object>"), ("embed", "<embed>"), ("base", "<base>"),
                   ("xhr", "<script>new XMLHttpRequest()</script>"), ("websocket", "<script>new WebSocket('w')</script>"),
                   ("beacon", "<script>navigator.sendBeacon('b')</script>"), ("import", "<script>import('m')</script>"),
                   ("preconnect", '<link rel="preconnect">'), ("prefetch", '<link rel="prefetch">'), ("dns-prefetch", '<link rel="dns-prefetch">'),
                   ("static-import", "<script type=\"module\">import x from 'https://cdn.example/m.js'</script>")):
    ln = copy(lay, f"net-{tag}")
    f = sorted(ln.glob("*.html"))[0]
    f.write_text(f.read_text(encoding="utf-8").replace("</body>", probe + "</body>", 1), encoding="utf-8")
    rc, out = run(ln, ours, f"net-{tag}.zip")
    case(f"layout with {tag} is refused", rc == 1 and "may not call out" in out, out)
l6 = copy(lay, "symlink")
(l6 / "styles-820.css").unlink()
(l6 / "styles-820.css").symlink_to("/etc/hostname")
rc, out = run(l6, ours, "symlink.zip")
case("symlink in layouts is refused", rc == 1 and "link" in out, out)
o7 = copy(ours, "symshot")
(o7 / wname).unlink(missing_ok=True)
(o7 / wname).symlink_to("/etc/hostname")
rc, out = run(lay, o7, "symshot.zip")
case("symlink shot is refused", rc == 1 and "link" in out, out)
rc, out = run(lay, ours, "x.zip") if False else (subprocess.run([sys.executable, "-I", str(PACK)], capture_output=True).returncode, "")
case("wrong argument count exits 2", rc == 2, rc)

shutil.rmtree(tmp, ignore_errors=True)
print(f"{total - failed} of {total} passed")
sys.exit(1 if failed else 0)
