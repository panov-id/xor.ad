"""Longest Russian string of each place on 18 archive screens -> docs/design/ru-longest.md.

  python3 -I -B scripts/design-canvas/ru-longest.py           write the md
  python3 -I -B scripts/design-canvas/ru-longest.py --check   verify the md (rc 1 on any error, messages «NNN: ...»)
  python3 -I -B scripts/design-canvas/ru-longest.py --cases   self-check on temporary copies
Stdlib only. Repo root is taken from this script's path.
"""
import html, importlib.util, json, re, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "app/src/nd4/raw"
TEXTS = ROOT / "app/src/nd4/texts"
CANVAS = ROOT / "docs/design/canvas/project"
OUT = ROOT / "docs/design/ru-longest.md"
SCREENS = "001 002 017 018 031 032 079 080 108 109 125 126 148 149 160 161 261 262".split()
SPLIT = re.compile(r"(?<!\\) \| ")
BAD_RU = ("(English-only key", "(no English yet")


def app_pairs():
    """key -> (ru, en) from strings() of scripts/designer-pack/pack.py (imported by path, not copied)."""
    spec = importlib.util.spec_from_file_location("pack", ROOT / "scripts/designer-pack/pack.py")
    pack = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(pack)
    out = {}
    for line in pack.strings((ROOT / "app/src/i18n.ts").read_text(encoding="utf-8")).splitlines():
        if not line.startswith("| ") or line.startswith("| key ") or line.startswith("|---"):
            continue
        p = SPLIT.split(line[2:].rstrip().removesuffix(" |").removesuffix("|"))
        if len(p) != 3:
            continue
        ru, en = p[1], p[2]
        if ru.startswith(BAD_RU) or en.startswith(BAD_RU) or en.startswith("(a Russian-only"):
            continue
        out[p[0]] = (ru, en)
    return out


def wizard_pairs():
    """wizard-N.ru.json maps the EN text (the id) to its RU; wizard-N.en.json lists the same ids."""
    out = {}
    for ru_f in sorted(TEXTS.glob("wizard-*.ru.json")):
        ru = json.loads(ru_f.read_text(encoding="utf-8"))
        for k, v in ru.items():
            out[f"{ru_f.name.split('.')[0]}:{k}"] = (v.replace("|", "\\|"), k.replace("|", "\\|"))
    return out


def norm(s):
    return re.sub(r"\s+", " ", s).strip()


def en_texts(path):
    src = path.read_text(encoding="utf-8")
    found = [m[1] for m in re.finditer(r">([^<>{}]+)<", src)]
    found += [m[2] for m in re.finditer(r'\b(placeholder|aria-label|title|alt)="([^"]*)"', src)]
    seen, out = set(), []
    for t in found:
        t = norm(html.unescape(t))
        if re.search(r"[A-Za-z]", t) and t not in seen:
            seen.add(t)
            out.append(t)
    return out


def esc(s):
    return s.replace("|", "\\|")


def build():
    app, wiz = app_pairs(), wizard_pairs()
    by_en = {}
    for k, (ru, en) in app.items():
        by_en.setdefault(norm(en.replace(" / ", " ")), []).append((k, ru))
    rows, miss = [], []
    for n in SCREENS:
        f = next(RAW.glob(f"s{n}-*-phone.gen.tsx"))
        is_wiz = "-wizard-" in f.name
        for en in en_texts(f):
            cand = list(by_en.get(en, []))
            if is_wiz:
                cand += [(k, ru) for k, (ru, e) in wiz.items() if norm(e) == en]
            if cand:
                k, ru = max(cand, key=lambda c: len(c[1]))
                rows.append((n, en, k, ru))
            else:
                miss.append((n, en))
    return rows, miss


# user text: written by people, not in the app; the limit is in code (file:line holds the number)
SAMPLE = "Лимонов слишком много — берите"  # a real RU phrase (wizard-1.ru.json), repeated up to N characters
LIMITS = [
    ("031", "фраза соседа", 128, "relay/node/src/routes/feed.ts:48"),
    ("032", "фраза соседа", 128, "relay/node/src/routes/feed.ts:48"),
    ("002", "имя", 24, "depth/core/register.ts:12"),
]
# 032 was an exception (all strings written by people) until T-024 put the wizard strings into strings(): «350 m» now
# matches wizard-1, so 032 has an app string and needs no exception (30.11). Its phrase limit stays in LIMITS.
EXCEPTIONS = []


# our text that has a RU in the frames: EN -> (RU, source); the RU is a similar app key, its EN differs
MANUAL = {
    "Who I see": ("Кого я вижу", "похоже на ключ app.me.hub_visibility (EN иной: Visibility)"),
    "Security": ("Безопасность", "похоже на ключ app.me.hub_security (EN иной: Safety)"),
    "A phrase broke the rules. See why": ("Посмотреть почему", "похоже на ключ app.me.restriction_why (EN иной: See why)"),
    "The link works on any device for 15 minutes.": (
        "Ссылка работает на любом устройстве 15 минут.",
        "похоже на ключ app.cabinet.link_note (EN иной: The link works on any device for {n} minutes.)"),
    "Check your inbox": ("Проверьте почту", "похоже на ключ app.cabinet.sent_title (EN иной: Check your mail)"),
}
OUR = "наш текст"
COUNTER = re.compile(r"наш текст:\s*(\d+)")


def our_row(n, en):
    ru, src = MANUAL.get(en, ("—", OUR))
    return f"| {n} | {esc(en)} | {esc(ru)} | {src} |"


def sample(n):
    return ((SAMPLE + " ") * (n // len(SAMPLE) + 2))[:n]


def render(rows, miss):
    L = ["# Самые длинные русские строки мест, 18 экранов архива", "",
         "Источник: EN-строки экрана из `app/src/nd4/raw/sNNN-*-phone.gen.tsx`; для каждой ищется ключ с точно таким же EN "
         "в строках приложения (`strings()` из `scripts/designer-pack/pack.py`: i18n.ts, depth, web); для экранов мастера "
         "ещё `app/src/nd4/texts/wizard-*.{en,ru}.json` (ключ `wizard-N:<EN>`). Найден ключ: берётся его RU.", "",
         "Правило: место = элемент экрана, здесь каждая найденная строка экрана — своё место (точного деления нет, место названо её EN); "
         "если на один EN есть несколько ключей, берётся самая длинная RU. Генерация: `scripts/design-canvas/ru-longest.py`.", "",
         "## Легенда", "",
         "- «наш текст: N» на кадре nr-NNN: сколько строк этого экрана не нашлось в приложении и написано нами.",
         "- «наше: фокус» и «наше: фон кнопок …»: наши решения вместо архива (кольцо фокуса, фон ради контраста).",
         "- Исключение (032): экран без строк приложения, предел длины берётся из кода.", "",
         "## Строки приложения", "",
         "| экран | место (EN) | ключ | RU | символов |", "|---|---|---|---|---|"]
    L += [f"| {n} | {esc(en)} | {k} | {ru} | {len(ru)} |" for n, en, k, ru in rows]
    L += ["", "## Пользовательский текст", "",
          "Тексты пишут люди, в приложении их нет. Здесь наш текст: предел приложения и образец ровно в предел "
          "(реальная русская фраза, повторённая до N символов).", "",
          "| экран | место | предел | файл:строка | образец | символов |", "|---|---|---|---|---|---|"]
    L += [f"| {n} | {pl} | {lim} | {loc} | {sample(lim)} | {lim} |" for n, pl, lim, loc in LIMITS]
    L += ["", "## Исключения", "", "Экраны без совпадений в строках приложения; у каждого есть строка предела выше.", "",
          "| экран | причина |", "|---|---|"]
    L += [f"| {n} | {why} |" for n, why in EXCEPTIONS]
    L += ["", "## Наш текст / нет в приложении", "",
          "Строки архива без русской пары в приложении. Их длину на кадрах держат правила переноса wrap-*; "
          "переводить ли их в приложение — решение владельца.", "", "| экран | EN | RU | источник |", "|---|---|---|---|"]
    L += [our_row(n, en) for n, en in miss]
    return "\n".join(L) + "\n"


def sections(md):
    parts, cur = {"main": []}, "main"
    for line in md.splitlines():
        if line.startswith("## "):
            cur = line[3:].strip()
            parts[cur] = []
        else:
            parts[cur].append(line)
    return parts


def table(lines, cols):
    out = []
    for line in lines:
        m = re.match(r"\| (\d{3}) \| (.*) \|$", line)
        if m and len(p := SPLIT.split(m[2])) == cols - 1:
            out.append((m[1], *p))
    return out


def parse(md):
    return table(sections(md)["Строки приложения"], 5)


def check(md, canvas, sources, root=ROOT):
    """sources: set of allowed RU strings. Returns (errors «NNN: ...», matched screens, exception screens)."""
    err, sec = [], sections(md)
    rows = parse(md)
    for n, place, key, ru, cnt in rows:
        if ru not in sources:
            err.append(f"{n}: RU не найдена в источнике: {ru}")
        if cnt != str(len(ru)):
            err.append(f"{n}: число символов {cnt} не равно {len(ru)}: {ru}")
    limits = table(sec.get("Пользовательский текст", []), 6)
    for n, place, lim, loc, smp, cnt in limits:
        f, _, ln = loc.rpartition(":")
        try:
            text = (root / f).read_text(encoding="utf-8").splitlines()[int(ln) - 1]
        except (OSError, ValueError, IndexError):
            err.append(f"{n}: {loc} не читается")
            continue
        if not re.search(rf"(?<!\d){re.escape(lim)}(?!\d)", text):
            err.append(f"{n}: предел {lim} не найден в {loc}")
        if not lim.isdigit() or len(smp) != int(lim) or cnt != lim:
            err.append(f"{n}: образец {len(smp)} символов, предел {lim}, в таблице {cnt}")
        elif not any(((q + " ") * (len(smp) // len(q) + 2)).startswith(smp) for q in sources if len(q) > 3 and q in SAMPLE):
            err.append(f"{n}: образец не повтор реальной фразы: {smp}")
    cache = {}
    for n, ru in [(r[0], r[3]) for r in rows] + [(l[0], l[4]) for l in limits]:
        f = canvas / f"nr-{n}.dc.html"
        if n not in cache:
            cache[n] = norm(html.unescape(f.read_text(encoding="utf-8"))) if f.exists() else None
        if cache[n] is None:
            err.append(f"{n}: нет файла {f.name}: {ru}")
        elif norm(ru.replace("\\|", "|")) not in cache[n]:
            err.append(f"{n}: RU нет в {f.name}: {ru}")
    ours = table(sec.get("Наш текст / нет в приложении", []), 4)
    for n, en, ru, src in ours:
        if en in MANUAL:
            if (ru, src) != MANUAL[en]:
                err.append(f"{n}: {en}: RU и источник не как в словаре: {ru} / {src}")
        elif ru != "—" or src != OUR:
            err.append(f"{n}: {en}: нет в словаре, ждём «—» и «{OUR}»: {ru} / {src}")
    have = {(n, en, ru) for n, en, ru, _ in ours} | {(r[0], r[1], r[3]) for r in rows}
    for n in SCREENS:
        f = canvas / f"nr-{n}.dc.html"
        if not f.exists():
            continue
        txt = norm(html.unescape(f.read_text(encoding="utf-8")))
        for en, (ru, _) in MANUAL.items():
            if ru in txt and (n, en, ru) not in have and not any(r[0] == n and r[3] == ru for r in rows):
                err.append(f"{n}: в {f.name} стоит RU «{ru}» из словаря, в md нет строки: {en}")
        cm = COUNTER.search(txt)
        cnt = sum(1 for o in ours if o[0] == n and o[3] == OUR)
        if not cm:
            if cnt:
                err.append(f"{n}: нет подписи «наш текст»")
        else:
            if int(cm[1]) != cnt:
                err.append(f"{n}: счётчик «наш текст: {cm[1]}» в {f.name}, в md строк «наш текст»: {cnt}")
    for en, (ru, _) in MANUAL.items():
        if ru not in sources and ru not in {q.replace("{n}", "15") for q in sources}:
            err.append(f"000: RU словаря не найдена в источнике: {ru}")
    matched = {r[0] for r in rows}
    exc = {e[0] for e in table(sec.get("Исключения", []), 2)}
    limited = {l[0] for l in limits}
    for n in sorted(exc):
        if n not in SCREENS:
            err.append(f"{n}: исключение для экрана вне списка")
        if n in matched:
            err.append(f"{n}: исключение, но совпадения есть")
        if n not in limited:
            err.append(f"{n}: исключение без строки предела")
    for n in SCREENS:
        if n not in matched and n not in exc:
            err.append(f"{n}: нет ни одного совпадения на экране и нет исключения")
    return err, matched, exc - matched


def sources():
    s = {ru for ru, _ in app_pairs().values()} | {ru for ru, _ in wizard_pairs().values()}
    return s


def summary(matched, exc):
    return f"screens: {len(matched)} matched + {len(exc)} exceptions = {len(matched | exc)}"


def verdict(err, matched, exc):
    return not err and len(matched | exc) == len(SCREENS)  # the sum is over distinct screens of the first table and the exceptions


def run_cases():
    rows, miss = build()
    md = render(rows, miss)
    src = sources()
    res = []
    with tempfile.TemporaryDirectory() as t:
        t = Path(t)
        def mk(name, body_rows):
            d = t / name
            d.mkdir()
            for n in SCREENS:
                txt = " ".join([r[3] for r in body_rows if r[0] == n] + [sample(l[2]) for l in LIMITS if l[0] == n])
                cnt = sum(1 for o in table(sections(md)["Наш текст / нет в приложении"], 4) if o[0] == n and o[3] == OUR)
                man = " ".join(v[0] for e, v in MANUAL.items() if any(m[0] == n and m[1] == e for m in miss))
                (d / f"nr-{n}.dc.html").write_text(
                    "<p>" + html.escape(txt + " " + man) + f"</p><p>наш текст: {cnt} строк</p>", encoding="utf-8")
            return d
        canvas = mk("ok", rows)
        e, m, x = check(md, canvas, src)
        res.append(("эталон: 0 ошибок, 18 экранов", verdict(e, m, x)))
        first = rows[0]
        bad = md.replace(f"| {first[3]} |", f"| {first[3]}Ъ |", 1)
        e = check(bad, canvas, src)[0]
        res.append(("изменённая строка: ошибка источника", any("не найдена в источнике" in x for x in e)))
        c2 = mk("short", [r for r in rows if r != first])
        e = check(md, c2, src)[0]
        res.append(("строка не в nr-файле: ошибка", any(f"{first[0]}: RU нет в" in x for x in e)))
        no = "\n".join(l for l in md.splitlines() if not l.startswith(f"| {SCREENS[-1]} ")) + "\n"
        e = check(no, canvas, src)[0]
        res.append(("экран без совпадений и без исключения: красный", any(x.startswith(f"{SCREENS[-1]}: нет ни одного") for x in e)))
        e = check(md, t / "none", src)[0]
        res.append(("нет nr-файлов: «нет файла»", any("нет файла" in x for x in e)))
        # the exception cases inject a test exception for 032 themselves: the live list may be empty (since T-024)
        global EXCEPTIONS
        live_exc = EXCEPTIONS
        EXCEPTIONS = [("032", "тест: экран без строк приложения")]
        mdx = render(rows, miss)
        EXCEPTIONS = live_exc
        nl = "\n".join(l for l in mdx.splitlines() if not (l.startswith("| 032 ") and "| relay/" in l)) + "\n"
        e = check(nl, canvas, src)[0]
        res.append(("исключение без строки предела: красный", any("исключение без строки предела" in x for x in e)))
        wl = md.replace("feed.ts:48", "feed.ts:1")
        e = check(wl, canvas, src)[0]
        res.append(("предел не по файл:строка: красный", any("не найден в" in x for x in e)))
        e, m, x = check(mdx, canvas, src)  # 032 has app strings now, so an exception for it must be red
        res.append(("исключение для экрана с совпадениями: красный", not verdict(e, m, x) and any("исключение, но совпадения есть" in y for y in e)))
        nrf = canvas / "nr-125.dc.html"
        keep = nrf.read_text(encoding="utf-8")
        nrf.write_text(keep.replace("наш текст: ", "наш текст: 9", 1), encoding="utf-8")
        e = check(md, canvas, src)[0]
        res.append(("счётчик не равен числу строк в md: красный", any("счётчик" in x for x in e)))
        nrf.write_text(keep, encoding="utf-8")
        e = check(md, canvas, src)[0]
        res.append(("счётчик равен: зелёный", not any("счётчик" in x for x in e)))
        nrf.write_text(re.sub(r"наш текст: \d+ строк", "", keep), encoding="utf-8")
        e = check(md, canvas, src)[0]
        res.append(("подписи нет, а в md есть: красный", any("125: нет подписи «наш текст»" in x for x in e)))
        nrf.write_text(keep, encoding="utf-8")
        nrf.write_text(keep + "<p>Кого я вижу</p>", encoding="utf-8")
        e = check(md.replace("| 125 | Who I see | Кого я вижу |", "| 125 | Who I see | — |"), canvas, src)[0]
        res.append(("RU из словаря в nr, в md нет: красный", any("из словаря" in x or "не как в словаре" in x for x in e)))
        nrf.write_text(keep, encoding="utf-8")
        res.append(("сумма 17 из 18 без ошибок: красный", not verdict([], set(SCREENS[:16]), {SCREENS[16]})))
    for name, ok in res:
        print(("OK   " if ok else "FAIL ") + name)
    good = sum(ok for _, ok in res)
    print(f"{good} of {len(res)}")
    return good == len(res)


def main():
    a = sys.argv[1:]
    if a == ["--cases"]:
        sys.exit(0 if run_cases() else 1)
    if a == ["--check"]:
        if not OUT.exists():
            print("000: нет docs/design/ru-longest.md")
            sys.exit(1)
        err, matched, exc = check(OUT.read_text(encoding="utf-8"), CANVAS, sources())
        print("\n".join(err))
        print(summary(matched, exc))
        sys.exit(0 if verdict(err, matched, exc) else 1)
    if a:
        print(__doc__)
        sys.exit(2)
    rows, miss = build()
    OUT.write_text(render(rows, miss), encoding="utf-8")
    print(f"{len(rows)} совпадений, {len(miss)} без совпадения, экранов {len({r[0] for r in rows})}")


main()
