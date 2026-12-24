#!/usr/bin/env python3
"""Рекламные листы страницы «Редизайн» (T-089.8): rw-ads-390, -820, -1440 (примеры мест) и rw-ads-map (карта).

Источник: docs/design/canvas/redesign/src/ads.html. Экраны примеров берутся из разделов (feed.html, tables.html),
поэтому вид «без рекламы» — это сам экран раздела, а не его копия.

  <banner slot="…" size="100|50|250|200|tile" ico="…" title="…" text="…"/>   баннер вымышленного рекламодателя
  <demo slot="…" title="…" widths="390,820,1440" …>…</demo>                  пара кадров: с рекламой и без неё
    from="<раздел>:<экран>"   основа кадра; тело <demo> встаёт вместо куска от swap до till (till нет — до конца)
    section, tab              когда from нет: раздел, чьи стили нужны, и вкладка меню
    aside="<раздел>:<экран>"  панель справа взять у этого экрана; без двоеточия — свой <aside-block> из ads.html
    put="body|tile|aside|bar" где баннер: метка <ad/> в теле, третья плитка, низ панели справа, под меню
    at="…"                    для put="body" без метки: баннер ставится сразу после этой строки разметки
  <pic r="x y w h;…" a="x y w h" wide/>  схема экрана на карте: серые части и место баннера
  <map-frame id="…" title="…">…</map-frame>  лист карты 1440×900

Запуск: python3 -I -B scripts/design-canvas/gen/rw_ads.py
"""
import html
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from rw import CAP, EDGE, GAP, ICONS, OUT, SIZES, SRC, attrs, expand, frame, ico, load, page  # noqa: E402

COLS = {390: 6, 820: 4, 1440: 4}
STATIC = "  renderVals() { return {}; }"


def cut(text, start, stop, new):
    i = text.find(start)
    j = text.find(stop, i) if stop else len(text)
    if i < 0 or j < 0:
        sys.exit(f"ads: в экране нет {start!r} или {stop!r}")
    return text[:i] + new + text[j:]


def banner(b):
    if b["ico"] not in ICONS:
        sys.exit(f"ads: нет значка {b['ico']!r}")
    size = b["size"]
    cls = "tile ad a-tile" if size == "tile" else f"ad a-{size}"
    big = {"250": 40, "200": 28}.get(size, 24)
    return (f'<div class="{cls}" data-slot-example="{b["slot"]}"><span class="ai">{ico(b["ico"], big)}</span>'
            f'<span class="al">Реклама</span><b>{html.escape(b["title"])}</b><small>{html.escape(b["text"])}</small></div>')


def source(ref, cache):
    section, _, name = ref.partition(":")
    if section not in cache:
        cache[section] = load(section)[1]
    for s in cache[section]:
        if s["id"] == name:
            return s
    sys.exit(f"ads: нет экрана {ref}")


def third_tile(body, ad):
    parts = re.split(r'(?=<\w+ class="tile[ "])', body)
    if len(parts) < 4:
        sys.exit("ads: в ленте меньше трёх плиток")
    return "".join(parts[:3]) + ad + "".join(parts[3:])


def demo(a, inner, banners, asides, cache, sold):
    slot = a["slot"]
    ad = banner(banners[slot]) if sold else ""
    if "from" in a:
        s = dict(source(a["from"], cache))
        if "swap" in a:
            s["body"] = cut(s["body"], html.unescape(a["swap"]), html.unescape(a.get("till", "")), expand(inner))
    else:
        s = {"section": a["section"], "body": expand(inner), "aside_html": ""}
        if a.get("tab"):
            s["tab"] = a["tab"]
    if "aside" in a:
        s["aside_html"] = source(a["aside"], cache)["aside_html"] if ":" in a["aside"] else asides[a["aside"]]
    put = a.get("put", "body")
    if put == "tile" and sold:
        s["body"] = third_tile(s["body"], ad)
    elif put == "aside":
        s["aside_html"] += ad
    elif put == "body":
        mark = "<ad/>" if "<ad/>" in s["body"] else html.unescape(a["at"])
        if mark not in s["body"]:
            sys.exit(f"ads: {slot}: в экране нет {mark!r}")
        s["body"] = s["body"].replace(mark, ad if mark == "<ad/>" else mark + ad, 1)
    s["section"] += " s-ads" + (f" on-{slot}" if sold else "")
    s["id"] = f"{slot}-{'on' if sold else 'off'}"

    def draw(w, place):
        out = frame(s, w, place, "data-demo")
        if put == "bar" and sold:
            if '<div class="brand">' not in out:
                sys.exit(f"ads: {slot}: в меню нет знака")
            out = out.replace('<div class="brand">', ad + '<div class="brand">', 1)
        if not sold:
            out = out.replace('data-demo="', f'data-slot-empty="{slot}" data-demo="', 1)
        elif f'data-slot-example="{slot}"' not in out:
            sys.exit(f"ads: {slot}: баннер не встал на {w}")
        return re.sub(r'\sdata-go="[^"]*"', "", out)
    return draw


def pic(a):
    w, h = (180, 112) if "wide" in a else (90, 120)
    box = lambda r, fill: '<rect x="{}" y="{}" width="{}" height="{}" rx="5" fill="{}"/>'.format(*r.split(), fill)
    return (f'<svg class="pic" width="{w}" height="{h}" viewBox="0 0 {w} {h}" aria-hidden="true"><rect width="{w}" height="{h}" rx="12" fill="#e6dccb"/>'
            + "".join(box(r, "#fbf8f3") for r in a["r"].split(";")) + box(a["a"], "#b65b3b") + "</svg>")


def main():
    t = (SRC / "ads.html").read_text(encoding="utf-8")
    css = "\n".join([load("feed")[0], load("tables")[0], *re.findall(r"<style>(.*?)</style>", t, re.S)])
    banners = {b["slot"]: b for b in (attrs(m) for m in re.findall(r"<banner\s([^>]*?)/>", t))}
    asides = {attrs(m.group(1))["id"]: expand(m.group(2)) for m in re.finditer(r"<aside-block\s([^>]*)>(.*?)</aside-block>", t, re.S)}
    demos = [(attrs(m.group(1)), m.group(2).strip()) for m in re.finditer(r"<demo\s([^>]*)>(.*?)</demo>", t, re.S)]
    cache = {}
    for w, (fw, fh, _) in SIZES.items():
        frames = []
        for a, inner in demos:
            if str(w) in a["widths"].split(","):
                frames += [(f"{a['title']}: с рекламой", demo(a, inner, banners, asides, cache, True)),
                           (f"{a['title']}: без рекламы", demo(a, inner, banners, asides, cache, False))]
        cols, rows = COLS[w], -(-len(frames) // COLS[w])
        body = []
        for i, (title, draw) in enumerate(frames):
            x, y = EDGE + (i % cols) * (fw + GAP), EDGE + (i // cols) * (fh + CAP + GAP)
            body += [f'<p class="cap" style="left: {x}px; top: {y}px">{html.escape(title)}</p>', draw(w, f"left: {x}px; top: {y + CAP}px")]
        bw, bh = 2 * EDGE + cols * fw + (cols - 1) * GAP, 2 * EDGE + rows * (fh + CAP) + (rows - 1) * GAP
        out = OUT / f"rw-ads-{w}.dc.html"
        out.write_text(page(f"Рекламные места · {w}", css, "\n".join(body), bw, bh, STATIC), encoding="utf-8")
        print(f"{out.name} {bw}x{bh} кадров {len(frames)}")
    t = re.sub(r"<pic\s([^>]*?)/>", lambda m: pic({**attrs(m.group(1)), **({"wide": 1} if m.group(1).endswith("wide") else {})}), t)
    body, y = [], EDGE
    for m in re.finditer(r"<map-frame\s([^>]*)>(.*?)</map-frame>", t, re.S):
        a = attrs(m.group(1))
        s = {"id": a["id"], "section": "ads", "body": expand(m.group(2).strip())}
        body += [f'<p class="cap" style="left: {EDGE}px; top: {y}px">{html.escape(a["title"])}</p>', frame(s, 1440, f"left: {EDGE}px; top: {y + CAP}px", "data-demo")]
        y += 900 + CAP + GAP
    out = OUT / "rw-ads-map.dc.html"
    out.write_text(page("Карта рекламных мест", re.findall(r"<style>(.*?)</style>", t, re.S)[0], "\n".join(body), 1440 + 2 * EDGE, y - GAP + EDGE, STATIC), encoding="utf-8")
    print(f"{out.name} {1440 + 2 * EDGE}x{y - GAP + EDGE} мест {len(set(re.findall(r'data-slot=.([a-z-]+)', chr(10).join(body))))}")


if __name__ == "__main__":
    main()
