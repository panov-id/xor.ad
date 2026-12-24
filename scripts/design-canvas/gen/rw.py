#!/usr/bin/env python3
"""Листы rw-* страницы «Редизайн» из описаний экранов (T-089).

Источник: docs/design/canvas/redesign/src/<раздел>.html, стиль src/base.css; вид кадра — фон приложения из
app/tokens/nd4-kit.css, значки — app/src/shell/proto-icons.gen.ts, знак — app/src/screens/Splash.tsx.

Экран в источнике:
  <screen id="feed" title="Лента" tab="feed" aside="talks">…разметка…</screen>
    tab    feed|tables|talks|me — меню приложения с этой вкладкой; нет — экран без меню
    aside  id блока <aside-block id="…"> того же файла: панель справа на 1440
  <ico n="hand" s="22"/>   значок приложения; <mark s="72"/> — знак sosed
  data-go="<id экрана>"    переход; работает на листах rw-path-*, на листе раздела ничего не делает
  <tiles>…</tiles>         плитки (class="tile …") по столбцам: 2 на 390, 3 на 820 и 1440
  data-said                слова соседа: только здесь разрешены эмодзи
  .no390 / .no820 / .no1440 — не показывать на этой ширине
  <style>…</style> в начале файла — стили раздела, начинать селектор с .s-<раздел>

  rw.py build [раздел …]   собрать листы разделов (без имён — все) на 390, 820, 1440
  rw.py path               собрать rw-path-390, -820, -1440 из всех разделов
  rw.py boards             вписать собранные листы в canvas.json
"""
import csv
import html
import json
import re
import sys
from pathlib import Path

R = Path(__file__).resolve().parents[3]
SRC = R / "docs/design/canvas/redesign/src"
OUT = R / "docs/design/canvas/project"
SECTIONS = [("entry", "Вход"), ("feed", "Лента и фразы"), ("talks", "Взаимность и беседы"), ("tables", "Столы и игры"),
            ("lost", "Пропажи"), ("spots", "Точки и ссылки"), ("me", "«Я» и отлучка"), ("move", "Перенос на новое устройство"),
            ("offers", "Скидки и кабинет")]
SIZES = {390: (390, 844, 6), 820: (820, 1180, 4), 1440: (1440, 900, 5)}
TABS = [("feed", "feed", "Лента", "feed-cards"), ("tables", "dice", "Столы", "tables-filled"),
        ("talks", "talks", "Беседы", "inbox-chats"), ("me", "me", "Я", "me")]
# значков нет в proto-icons: вкладка ленты и рука (та же, что плавает на заставке — splash-art.gen.ts)
NAV_ICONS = {"feed": '<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="6"/>',
             "hand": '<path d="M14 26V13A3 3 0 0 1 20 13V24V9A3 3 0 0 1 26 9V24V11A3 3 0 0 1 32 11V26V17A3 3 0 0 1 38 17V30A13 13 0 0 1 25 43A13 13 0 0 1 12 33L7 25A3 3 0 0 1 12 22Z"/>'}
FONTS = ("https://fonts.googleapis.com/css2?family=Golos+Text:wght@500;600;700&amp;family=Source+Serif+4:wght@500;600"
         "&amp;display=swap")
GAP, CAP, EDGE = 40, 36, 40


def app_icons():
    t = (R / "app/src/shell/proto-icons.gen.ts").read_text(encoding="utf-8")
    got = {m.group(1): json.loads(m.group(2)) for m in re.finditer(r'^\s*"([\w-]+)":\s*("(?:[^"\\]|\\.)*")', t, re.M)}
    return {**got, **NAV_ICONS}


ICONS = app_icons()


def background():
    t = (R / "app/tokens/nd4-kit.css").read_text(encoding="utf-8")
    block = t[t.index(':root[data-theme="limestone"][data-time="day"]'):]
    bg = re.search(r"--kit-scr-bg: (.*?);\n", block).group(1)
    # зерно (feTurbulence, 8 % прозрачности) на 22 кадрах одного листа рисуется минутами; узор и свет остаются как в приложении
    return re.sub(r'url\("[^"]*feTurbulence[^"]*"\) 0 0/180px 180px,', "", bg)


def ico(name, size=22, stroke=2.8):
    if name not in ICONS:
        sys.exit(f"нет значка {name!r}; есть: {' '.join(sorted(ICONS))}")
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="{stroke}" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex: none">{ICONS[name].replace("var(--ifill,none)", "none")}</svg>')


def mark(size=72):
    cells = "".join(f'<rect x="{x}" y="{y}" width="8" height="8" fill="#b65b3b"/>' for y in (25, 40) for x in (17, 32, 47))
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 96 96" aria-hidden="true" style="flex: none"><circle cx="48" cy="48" r="46" fill="#b65b3b"/>'
            '<g transform="translate(17,18) scale(0.86)"><path d="M48 6 V18 M42 8 L54 4" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'
            f'<path d="M10 18 H62 V56 H30 L18 66 V56 H10 Z" fill="#fff"/>{cells}</g></svg>')


def attrs(s):
    return dict(re.findall(r'([\w-]+)="([^"]*)"', s))


def expand(t):
    t = re.sub(r"<ico\s([^>]*?)/>", lambda m: (lambda a: ico(a["n"], a.get("s", 22), a.get("w", 2.8)))(attrs(m.group(1))), t)
    return re.sub(r"<mark\s([^>]*?)/>", lambda m: mark(attrs(m.group(1)).get("s", 72)), t)


def load(section):
    t = (SRC / f"{section}.html").read_text(encoding="utf-8")
    css = "\n".join(re.findall(r"<style>(.*?)</style>", t, re.S))
    asides = {attrs(m.group(1))["id"]: expand(m.group(2)) for m in re.finditer(r"<aside-block\s([^>]*)>(.*?)</aside-block>", t, re.S)}
    screens = []
    for m in re.finditer(r"<screen\s([^>]*)>(.*?)</screen>", t, re.S):
        a = attrs(m.group(1))
        screens.append({**a, "body": expand(m.group(2).strip()), "section": section,
                        "aside_html": asides.get(a.get("aside"), "") if a.get("aside") else ""})
        if a.get("aside") and a["aside"] not in asides:
            sys.exit(f"{section}: {a['id']}: нет <aside-block id={a['aside']!r}>")
    return css, screens


def tiles(t, w):
    """<tiles>…</tiles> — плитки по столбцам: 2 на 390, 3 шире. Разложены заранее, без CSS columns."""
    n = 2 if w == 390 else 3

    def cols(m):
        items = [x.strip() for x in re.split(r'(?=<\w+ class="tile[ "])', m.group(1)) if x.strip()]
        return '<div class="tiles">' + "".join('<div class="tc">' + "".join(items[i::n]) + "</div>" for i in range(n)) + "</div>"
    return re.sub(r"<tiles>(.*?)</tiles>", cols, t, flags=re.S)


def shell(s, w):
    tab, body = s.get("tab"), f'<div class="pane">{tiles(s["body"], w)}</div>'
    if not tab:
        return body
    if w == 390:
        return body + '<nav class="nav" aria-label="Разделы">' + "".join(
            f'<button type="button" data-go="{go}"{" aria-current=" + chr(34) + "page" + chr(34) if k == tab else ""}>{ico(i, 24)}{n}</button>'
            for k, i, n, go in TABS) + "</nav>"
    if w == 820:
        return ('<nav class="rail" aria-label="Разделы"><button class="new" type="button" aria-label="Сказать" data-go="composer">'
                + ico("pen", 24) + "</button>" + "".join(
                    f'<button type="button" aria-label="{n}" data-go="{go}"{" aria-current=" + chr(34) + "page" + chr(34) if k == tab else ""}>{ico(i, 26)}</button>'
                    for k, i, n, go in TABS) + "</nav>" + body)
    return ('<nav class="bar" aria-label="Разделы"><button class="new" type="button" data-go="composer">' + ico("pen", 20) + "Сказать</button>"
            + "".join(f'<button type="button" data-go="{go}"{" aria-current=" + chr(34) + "page" + chr(34) if k == tab else ""}>{ico(i, 24)}{n}</button>'
                      for k, i, n, go in TABS)
            + f'<div class="brand">{mark(28)}sosed</div></nav>' + body
            + (f'<aside class="aside">{s["aside_html"]}</aside>' if s["aside_html"] else ""))


def frame(s, w, place, key="data-screen"):
    cls = f'ph w{w} s-{s["section"]}' + (" tabbed" if s.get("tab") else "")
    return f'<section class="{cls}" {key}="{s["id"]}" data-width="{w}" style="{place}">{shell(s, w)}</section>'


def page(title, css, body, w, h, logic):
    base = (SRC / "base.css").read_text(encoding="utf-8")
    base = re.sub(r"/\*.*?\*/\n?", "", base, flags=re.S)
    preview = json.dumps({"$preview": {"width": w, "height": h}}, separators=(",", ":"))
    return (f'<!doctype html>\n<html lang="ru">\n<head>\n<meta charset="utf-8">\n<title>{html.escape(title)}</title>\n'
            f'<script src="./support.js"></script>\n</head>\n<body>\n<x-dc>\n<helmet>\n<link rel="stylesheet" href="{FONTS}">\n<style>\n'
            f".ph{{--scr:{background()}}}\n{base}{css}\n</style>\n</helmet>\n"
            f'<div class="brd" style="width: {w}px; height: {h}px">\n{body}\n</div>\n</x-dc>\n'
            f"<script type=\"text/x-dc\" data-dc-script data-props='{preview}'>\nclass Component extends DCLogic {{\n{logic}\n}}\n</script>\n</body>\n</html>\n")


def build(section, name):
    css, screens = load(section)
    key = "data-screen" if section != "base" else "data-demo"
    for w, (fw, fh, cols) in SIZES.items():
        cols = min(cols, len(screens))
        rows = -(-len(screens) // cols)
        bw, bh = 2 * EDGE + cols * fw + (cols - 1) * GAP, 2 * EDGE + rows * (fh + CAP) + (rows - 1) * GAP
        body = []
        for i, s in enumerate(screens):
            x, y = EDGE + (i % cols) * (fw + GAP), EDGE + (i // cols) * (fh + CAP + GAP)
            body.append(f'<p class="cap" style="left: {x}px; top: {y}px">{html.escape(s["title"])}</p>')
            body.append(re.sub(r'\sdata-go="[^"]*"', "", frame(s, w, f"left: {x}px; top: {y + CAP}px", key)))
        out = OUT / f"rw-{section}-{w}.dc.html"
        out.write_text(page(f"{name} · {w}", css, "\n".join(body), bw, bh, "  renderVals() { return {}; }"), encoding="utf-8")
        print(f"{out.name} {bw}x{bh} экранов {len(screens)}")


def path():
    order = [r["id"] for r in csv.DictReader((R / "docs/design/app-screen-map.csv").open(encoding="utf-8"))]
    css, parts, toc = [], [], []
    for section, name in SECTIONS:
        c, screens = load(section)
        css.append(c)
        parts += screens
        toc.append((name, screens))
    ids = [s["id"] for s in parts]
    if sorted(ids) != sorted(order):
        sys.exit(f"path: не все экраны: нет {sorted(set(order) - set(ids))}, лишние {sorted(set(ids) - set(order))}")
    var = {i: re.sub(r"\W", "_", i) for i in ids}
    bad = sorted({g for s in parts for w in SIZES for g in re.findall(r'data-go="([^"]*)"', shell(s, w)) if g not in var})
    if bad:
        sys.exit(f"path: data-go ведёт в несуществующий экран: {bad}")
    first = "loading"
    logic = ("  renderVals() {\n    const at = (this.state && this.state.at) || '" + first + "';\n    const v = {};\n"
             "    for (const id of " + json.dumps(ids) + ") {\n      const k = id.replace(/\\W/g, '_');\n"
             "      v['at_' + k] = at === id;\n      v['cur_' + k] = at === id ? 'true' : 'false';\n"
             "      v['go_' + k] = () => this.setState({ at: id });\n    }\n    return v;\n  }")
    for w, (fw, fh, _) in SIZES.items():
        side, h = 1040, max(fh, 1180) + 2 * EDGE
        frames = []
        for s in parts:
            f = frame(s, w, f"left: {EDGE}px; top: {EDGE}px")
            f = re.sub(r'data-go="([^"]*)"', lambda m: f'data-press="{m.group(1)}" onClick="{{{{ go_{var[m.group(1)]} }}}}"', f)
            frames.append(f'<sc-if value="{{{{ at_{var[s["id"]]} }}}}" hint-placeholder-val="{{{{ {"true" if s["id"] == first else "false"} }}}}">{f}</sc-if>')
        groups = "".join(
            f'<div class="tg"><h3>{html.escape(n)} · {len(ss)}</h3>' + "".join(
                f'<button type="button" data-press="toc-{s["id"]}" data-on="{{{{ cur_{var[s["id"]]} }}}}" onClick="{{{{ go_{var[s["id"]]} }}}}">{html.escape(s["title"])}</button>'
                for s in ss) + "</div>" for n, ss in toc)
        toc_css = (".toc{position:absolute;columns:4;column-gap:16px}.tg{margin:0 0 16px}.tg h3{break-after:avoid;font:600 15px/1.3 'Source Serif 4',serif;margin:0 0 4px;padding:4px 8px}"
                   ".tg button{display:block;width:100%;padding:4px 8px;border-radius:8px;font:500 13px/1.35 'Golos Text',sans-serif}"
                   ".tg button[data-on=\"true\"]{background:#b65b3b;color:#fff}")
        body = "\n".join(frames) + f'\n<aside class="toc" style="left: {EDGE * 2 + fw}px; top: {EDGE}px; width: {side}px" aria-label="Все экраны">{groups}</aside>'
        bw = fw + side + 3 * EDGE
        out = OUT / f"rw-path-{w}.dc.html"
        out.write_text(page(f"Весь путь · {w}", "\n".join(css) + toc_css, body, bw, h, logic), encoding="utf-8")
        print(f"{out.name} {bw}x{h} экранов {len(parts)}")


def boards():
    cj = OUT / "canvas.json"
    raw = cj.read_text(encoding="utf-8")
    c = json.loads(raw)
    dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":")) + ("\n" if raw.endswith("\n") else "")
    if dump(c) != raw:
        sys.exit("canvas.json: запись по-другому, чем файл в репо — остановился")
    # rd-*: отвергнутые листы T-088, их место занимают rw-*
    old = [k for k in c["boards"] if k.startswith(("rw-", "rd-"))]
    for k in old:
        del c["boards"][k]
    c["order"] = [k for k in c["order"] if not k.startswith(("rw-", "rd-"))]
    y = 0
    for key, name in [("path", "Весь путь")] + SECTIONS + [("ads", "Реклама"), ("base", "Основа")]:
        x, tall = 0, 0
        files = sorted(OUT.glob(f"rw-{key}-*.dc.html"), key=lambda f: (not re.search(r"-(\d+)\.dc", f.name), [int(n) for n in re.findall(r"-(\d+)\.dc", f.name)], f.name))
        for f in files:
            p = re.search(r'"width":(\d+),"height":(\d+)', f.read_text(encoding="utf-8"))
            w, h = int(p.group(1)), int(p.group(2))
            title = re.search(r"<title>(.*?)</title>", f.read_text(encoding="utf-8")).group(1)
            c["boards"][f.name] = {"x": x, "y": y, "w": w, "h": h, "title": html.unescape(title), "page": "redesign", "is_interactive": key == "path"}
            c["order"].append(f.name)
            x, tall = x + w + 200, max(tall, h)
        y += tall + 240 if files else 0
    cj.write_text(dump(c), encoding="utf-8")
    print("canvas.json: листов rw-*", sum(k.startswith("rw-") for k in c["boards"]))


def main():
    cmd, names = (sys.argv[1] if len(sys.argv) > 1 else ""), sys.argv[2:]
    known = dict(SECTIONS, base="Основа")
    if cmd == "build":
        for n in names or [k for k, _ in SECTIONS]:
            build(n, known[n])
    elif cmd == "path":
        path()
    elif cmd == "boards":
        boards()
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
