#!/usr/bin/env python3
"""One template, eight frames: widths-me-<W>.dc.html (screen «Я» on the «Ширины» page).

Usage: gen.py <project dir>
"""
import sys
from pathlib import Path

FRAMES = [(360, 780), (430, 932), (600, 960), (819, 1180), (1000, 900), (1440, 900), (1920, 1080), (2560, 1440)]

PANEL = ("background:linear-gradient(155deg,#fbf8f3,#f7f3ec 55%,#f2ece2);"
         "box-shadow:inset 1px 1px 0 rgba(255,255,255,.95),inset -1px -1px 0 rgba(80,60,30,.05),"
         "0 1px 2px rgba(80,60,30,.06),0 10px 22px -14px rgba(80,60,30,.35)")
GLASS = ("background:linear-gradient(160deg,rgba(255,255,255,.72),rgba(250,246,240,.55));"
         "-webkit-backdrop-filter:blur(16px) saturate(160%);backdrop-filter:blur(16px) saturate(160%);"
         "box-shadow:inset 0 0 0 1px rgba(255,255,255,.75),0 6px 18px -8px rgba(60,45,25,.35)")
SCREEN_BG = ("radial-gradient(70% 45% at 15% 0%,rgba(255,236,205,.9),rgba(255,236,205,0) 70%),"
             "radial-gradient(60% 40% at 100% 100%,rgba(214,226,236,.55),rgba(214,226,236,0) 70%),#ebe5da")

# icons: archive kypros-*.html (screen 125 tiles, kit-nav-* menu)
ICON = {
    "near": '<circle cx="24" cy="24" r="6" fill="none"></circle><path d="M24 6A18 18 0 0 1 42 24M6 24A18 18 0 0 1 24 6"></path><path d="M42 24A18 18 0 0 1 24 42M24 42A18 18 0 0 1 6 24"></path>',
    "tables": '<rect x="7" y="7" width="34" height="34" rx="9" fill="none"></rect><circle cx="16" cy="16" r="3" fill="currentColor" stroke="none"></circle><circle cx="32" cy="16" r="3" fill="currentColor" stroke="none"></circle><circle cx="24" cy="24" r="3" fill="currentColor" stroke="none"></circle><circle cx="16" cy="32" r="3" fill="currentColor" stroke="none"></circle><circle cx="32" cy="32" r="3" fill="currentColor" stroke="none"></circle>',
    "talks": '<path d="M7 10H33V28H17L9 35V28H7Z" fill="none"></path><path d="M33 17H41V34H39V40L32 34H22V28"></path>',
    "me": '<circle cx="24" cy="16" r="8" fill="none"></circle><path d="M9 41C10 32 17 28 24 28S38 32 39 41"></path>',
    "pen": '<path d="M9 39L11 30L31 10L38 17L18 37Z" fill="none"></path><path d="M27 14L34 21"></path>',
    "eye": '<path d="M4 24C9 14 16 10 24 10S39 14 44 24C39 34 32 38 24 38S9 34 4 24Z" fill="none"></path><circle cx="24" cy="24" r="6"></circle>',
    "look": '<circle cx="24" cy="24" r="17"></circle><path d="M24 7A17 17 0 0 0 24 41Z" fill="currentColor" stroke="none"></path>',
    "shield": '<path d="M24 5L39 11V23C39 32 33 39 24 43C15 39 9 32 9 23V11Z" fill="none"></path><path d="M17 24L22 29L31 19"></path>',
    "door": '<path d="M10 43V7H30V43" fill="none"></path><path d="M30 13H38V43H6"></path><circle cx="24" cy="26" r="2.6" fill="currentColor" stroke="none"></circle>',
    "doc": '<path d="M11 5H30L38 13V43H11Z" fill="none"></path><path d="M29 5V14H38"></path><path d="M17 30L22 35L31 25"></path>',
    "warn": '<path d="M24 6L43 40H5Z" fill="none"></path><path d="M24 18V28"></path><circle cx="24" cy="34" r="2.6" fill="currentColor" stroke="none"></circle>',
    "close": '<path d="M14 14L34 34M34 14L14 34"></path>',
    "chev": '<path d="M19 10L33 24L19 38"></path>',
    "back": '<path d="M28 10L14 24L28 38"></path>',
}


def svg(name, size, color, sw="2.3"):
    return (f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 48 48" fill="none" stroke="{color}" '
            f'stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round" style="flex: none; display: block; color: {color}">'
            f'{ICON[name]}</svg>')


# content: app/src/screens/me/Me.tsx (tiles), app/src/i18n.ts app.me.*, app.theme.*, app.help.label
TILES = [("eye", "Кого я вижу", "25–35"), ("look", "Вид", "Известняк"), ("shield", "Безопасность", "&nbsp;"),
         ("door", "Отойти", "&nbsp;"), ("doc", "Документы", "&nbsp;"), ("warn", "Ограничения", "&nbsp;")]
NAV = [("near", "Рядом"), ("tables", "Столы"), ("talks", "Беседы"), ("me", "Я")]
# app/src/screens/me/Hubs.tsx SecurityPage: pin.item, reissue.item, move.item, app.me.safe, reset.item + app.me.reset_note
SECURITY = [("Сменить ПИН", None), ("Новый бумажный код", None), ("Перенести на другое устройство", None),
            ("Как sosed тебя бережёт", None), ("Начать заново", "стирает всё на этом устройстве")]


CUR = ' aria-current="page"'


def band(w):
    return "phone" if w < 600 else "tablet" if w < 1280 else "laptop"


PANEL_W = 340   # archive kypros-laptop screen 90: width:340px
COL_MIN = 420   # below this the column gives way to the sub-page


def has_panel(w):
    return w >= 1000


def field(w):
    return 14 if w < 600 else 16  # archive: left:14px on phone, 16px on tablet 820 and laptop 1440


def hub(w, on_bg):
    """The «Я» column (archive 125): header, 3 x 2 tiles, foot. on_bg: the column stands on the screen, not on a panel."""
    meta_c = "#2a2926" if on_bg else "#6f685d"
    open_sub = has_panel(w)
    tiles = []
    for i, (ic, name, val) in enumerate(TILES):
        cur = open_sub and name == "Безопасность"
        attr = ' aria-current="true"' if cur else ""
        cls = "tile rise sel" if cur else "tile rise"
        tiles.append(
            f'<button type="button" class="{cls}"{attr} style="--d:{i + 2}">{svg(ic, 28, "#2a2926", "2.6")}'
            f'<span class="t-txt"><span class="t-name">{name}</span><span class="t-val">{val}</span></span></button>')
    # «Безопасность» (93.35px at 13.5px, weight 500 metrics) does not fit a 3-column tile (76px) at 360: two columns below 500
    return f"""<div class="col" style="max-width: 560px; margin: 0 auto; height: 100%; box-sizing: border-box; display: flex; flex-direction: column; gap: 12px">
          <div class="head rise" style="--d:1">
            <div style="flex: 1; min-width: 0; display: flex; flex-direction: column">
              <h1 style="margin: 0"><button type="button" class="plain h-name">Елена, 34</button></h1>
              <button type="button" class="plain h-meta" style="color: {meta_c}">Молос · личность на этом устройстве</button>
            </div>
            <button type="button" class="glass help" aria-label="Как это работает">?</button>
            <button type="button" class="glass edit" aria-label="Изменить">{svg("pen", 23, "#2a2926")}</button>
          </div>
          <div class="grid" style="grid-template-columns: repeat({2 if w < 500 else 3}, minmax(0, 1fr))">
            {"".join(tiles)}
          </div>
          <p class="foot rise" style="--d:9; color: {meta_c}">Соседи видят ваше имя и возраст, только когда симпатия взаимна.</p>
        </div>"""


def nav_phone():
    tabs = []
    for ic, name in NAV:
        cur = name == "Я"
        col = "#b65b3b" if cur else "#8d877d"
        dot = '<i style="position: absolute; bottom: 4px; width: 4px; height: 4px; border-radius: 50%; background: #b65b3b; display: block"></i>' if cur else ""
        tabs.append(f'<button type="button" class="ptab" aria-label="{name}"{CUR if cur else ""}>{svg(ic, 25, col)}{dot}</button>')
    return (f'<nav aria-label="Разделы" style="position: absolute; left: 12px; right: 12px; bottom: 12px; height: 60px; '
            f'box-sizing: border-box; border-radius: 24px; display: flex; align-items: center; padding: 0 10px; z-index: 5; {GLASS}">'
            + "".join(tabs) + "</nav>")


def nav_tablet():
    items = []
    for ic, name in NAV:
        cur = name == "Я"
        col = "#b65b3b" if cur else "#8d877d"
        items.append(f'<button type="button" class="ritem" aria-label="{name}"{CUR if cur else ""}>{svg(ic, 25, col)}</button>')
    return (f'<nav aria-label="Разделы" style="width: 80px; flex: none; box-sizing: border-box; border-radius: 24px; {PANEL}; '
            f'display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 16px 0">'
            f'<button type="button" class="rcta" aria-label="Новая фраза">{svg("pen", 24, "#ffffff")}</button>'
            + "".join(items) + "</nav>")


def nav_laptop():
    items = []
    for ic, name in NAV:
        cur = name == "Я"
        col = "#b65b3b" if cur else "#8d877d"
        items.append(f'<button type="button" class="litem"{CUR if cur else ""}>{svg(ic, 23, col)}{name}</button>')
    return (f'<nav aria-label="Разделы" style="width: 232px; flex: none; box-sizing: border-box; border-radius: 24px; {PANEL}; '
            f'display: flex; flex-direction: column; gap: 4px; padding: 18px 14px">'
            f'<button type="button" class="lcta">{svg("pen", 20, "#ffffff")}Новая фраза</button>'
            + "".join(items)
            + '<span style="margin-top: auto; padding: 0 14px; font: 600 13px \'Golos Text\', system-ui, sans-serif; color: #6f685d">sosed</span></nav>')


def side_panel(replace_col=False):
    rows = []
    for i, (name, note) in enumerate(SECURITY):
        extra = f'<span class="r-note">{note}</span>' if note else ""
        gap = ' style="margin-top: 12px"' if i == 3 else ""
        rows.append(f'<button type="button" class="srow"{gap}><span class="r-txt"><span class="r-name">{name}</span>{extra}</span>'
                    f'{svg("chev", 20, "#2a2926")}</button>')
    if replace_col:
        lead = f'<button type="button" class="glass edit" aria-label="Назад">{svg("back", 22, "#2a2926")}</button>'
        tail = ""
    else:
        lead = ""
        tail = f'<button type="button" class="glass edit" aria-label="Закрыть">{svg("close", 22, "#2a2926")}</button>'
    cls = "side wide" if replace_col else "side"
    return f"""<aside class="{cls}" aria-label="Безопасность">
      <div style="display: flex; align-items: center; gap: 12px; min-height: 48px">
        {lead}<h2 style="margin: 0; flex: 1; min-width: 0; font: 600 24px/1.22 'Source Serif 4', Georgia, serif; letter-spacing: -.005em; color: #2a2926">Безопасность</h2>
        {tail}
      </div>
      {"".join(rows)}
    </aside>"""


CSS = """body{margin:0}
@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes side{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:none}}
.rise{animation:rise 360ms cubic-bezier(.2,.7,.2,1) both;animation-delay:calc(var(--d,0)*40ms)}
.head{display:flex;align-items:center;gap:12px;min-height:56px;padding:0 4px}
.plain{display:block;border:0;margin:0;padding:0;background:transparent;text-align:left;cursor:pointer;min-height:44px;border-radius:12px;color:#2a2926}
.h-name{font:600 26px/1.22 'Source Serif 4',Georgia,serif;letter-spacing:-.005em}
.h-meta{font:500 13px/1.25 'Golos Text',sans-serif;min-height:44px}
.glass{flex:none;border:0;padding:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:#2a2926;background:linear-gradient(160deg,rgba(255,255,255,.72),rgba(250,246,240,.55));-webkit-backdrop-filter:blur(16px) saturate(160%);backdrop-filter:blur(16px) saturate(160%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.75),0 6px 18px -8px rgba(60,45,25,.35);transition:transform 120ms ease-out,box-shadow 120ms ease-out}
.help{width:44px;height:44px;font:600 18px 'Source Serif 4',Georgia,serif}
.edit{width:48px;height:48px}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.tile{position:relative;border:0;margin:0;border-radius:20px;padding:14px;display:flex;flex-direction:column;justify-content:flex-start;align-items:flex-start;gap:12px;min-height:96px;text-align:left;cursor:pointer;background:linear-gradient(155deg,#fbf8f3,#f7f3ec 55%,#f2ece2);box-shadow:inset 1px 1px 0 rgba(255,255,255,.95),inset -1px -1px 0 rgba(80,60,30,.05),0 1px 2px rgba(80,60,30,.06),0 10px 22px -14px rgba(80,60,30,.35);transition:transform 140ms ease-out,box-shadow 140ms ease-out}
.tile.sel{background:#f0d9cd}
.t-txt{display:flex;flex-direction:column;line-height:1.25;min-width:0;width:100%}
.t-name{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.5em;font:600 13.5px/1.25 'Golos Text',sans-serif;color:#2a2926;hyphens:manual}
.t-val{font:500 12.5px/1.25 'Golos Text',sans-serif;color:#6f685d;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tile.sel .t-val{color:#2a2926}
.foot{margin:auto 0 0;text-align:center;font:500 13px/1.5 'Golos Text',sans-serif}
.ptab{flex:1;height:48px;border:0;padding:0;margin:0;border-radius:16px;background:transparent;display:grid;place-items:center;position:relative;cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out,background-color 140ms ease-out}
.ritem{width:56px;height:52px;border:0;padding:0;margin:0;border-radius:16px;background:transparent;display:grid;place-items:center;cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out,background-color 140ms ease-out}
.ritem[aria-current]{background:#f0d9cd}
.rcta{width:56px;height:56px;border:0;padding:0;margin:0 0 10px;border-radius:50%;background:#b65b3b;box-shadow:inset 1.5px 1.5px 0 rgba(255,255,255,.35),inset -2px -2px 0 rgba(0,0,0,.08),2px 3px 5px -1px rgba(40,50,80,.28),5px 7px 12px -5px rgba(40,50,80,.3);display:grid;place-items:center;cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out}
.litem{display:flex;align-items:center;gap:14px;height:50px;padding:0 14px;border:0;margin:0;border-radius:16px;background:transparent;font:600 15px 'Golos Text',sans-serif;color:#2a2926;text-align:left;cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out,background-color 140ms ease-out}
.litem[aria-current]{background:#f0d9cd}
.lcta{height:52px;border:0;padding:0;margin:0 0 14px;border-radius:26px;background:#b65b3b;box-shadow:inset 1.5px 1.5px 0 rgba(255,255,255,.35),inset -2px -2px 0 rgba(0,0,0,.08),2px 3px 5px -1px rgba(40,50,80,.28),5px 7px 12px -5px rgba(40,50,80,.3);display:flex;align-items:center;justify-content:center;gap:8px;font:600 15px 'Golos Text',sans-serif;color:#ffffff;cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out}
.side{width:340px;flex:none;height:100%;box-sizing:border-box;padding:20px;display:flex;flex-direction:column;gap:10px;background:linear-gradient(155deg,#fbf8f3,#f7f3ec 55%,#f2ece2);border-radius:24px;box-shadow:inset 1px 1px 0 rgba(255,255,255,.95),inset -1px -1px 0 rgba(80,60,30,.05),0 1px 2px rgba(80,60,30,.06),0 10px 22px -14px rgba(80,60,30,.35);animation:side 280ms cubic-bezier(.2,.7,.2,1) both}
.side.wide{width:auto;flex:1;max-width:560px}
.srow{display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 16px;border:0;margin:0;border-radius:18px;background:#fffdf9;box-shadow:inset 0 0 0 1px #ebe3d6;text-align:left;cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out}
.r-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.r-name{font:600 15px/1.3 'Golos Text',sans-serif;color:#2a2926}
.r-note{font:500 12.5px/1.3 'Golos Text',sans-serif;color:#6f685d}
.tile:hover,.ptab:hover,.ritem:hover:not([aria-current]),.litem:hover:not([aria-current]),.srow:hover,.glass:hover,.rcta:hover,.lcta:hover{transform:translateY(-1px)}
.ptab:hover,.ritem:hover:not([aria-current]),.litem:hover:not([aria-current]){background:#fbf8f3}
.tile:active,.ptab:active,.ritem:active,.litem:active,.srow:active,.glass:active,.rcta:active,.lcta:active,.plain:active{box-shadow:inset 3px 4px 8px rgba(40,50,80,.28),inset -1px -1px 0 rgba(255,255,255,.35);transform:scale(.96)}
.tile:focus-visible,.ptab:focus-visible,.ritem:focus-visible,.litem:focus-visible,.srow:focus-visible,.glass:focus-visible,.rcta:focus-visible,.lcta:focus-visible,.plain:focus-visible{outline:3px solid #2f62b8;outline-offset:3px}
@media (prefers-reduced-motion: reduce){.rise,.side{animation:none}.tile,.ptab,.ritem,.litem,.srow,.glass,.rcta,.lcta{transition:none}}"""


def body(w, h):
    f = field(w)
    b = band(w)
    if b == "phone":
        inner = f"""<div style="position: absolute; left: {f}px; right: {f}px; top: 24px; bottom: 86px">
        {hub(w, True)}
      </div>
      {nav_phone()}"""
    else:
        cw = min(w - 2 * f, 1680)
        left = (w - cw) // 2
        right = w - cw - left
        nav = nav_tablet() if b == "tablet" else nav_laptop()
        card = f"box-sizing: border-box; border-radius: 24px; {PANEL}; padding: 24px 14px"
        if not has_panel(w):
            content = f"""<main style="flex: 1; min-width: 0; height: 100%; {card}">
        {hub(w, False)}
        </main>"""
        else:
            menu = 80 if b == "tablet" else 232
            col = min(560, cw - menu - 16 - 16 - PANEL_W)
            if col >= COL_MIN:
                # the panel is the next column in the flow of main: column <=560 + 16 + 340
                content = f"""<main style="flex: 1; min-width: 0; height: 100%; display: flex; gap: 16px; justify-content: center">
        <div style="flex: 1 1 560px; max-width: 560px; min-width: 0; height: 100%; {card}">
        {hub(w, False)}
        </div>
        {side_panel()}
        </main>"""
            else:
                # column narrower than 420: the sub-page takes the column's place, with «Назад» (app.reg.back)
                content = f"""<main style="flex: 1; min-width: 0; height: 100%; display: flex; justify-content: center">
        {side_panel(replace_col=True)}
        </main>"""
        inner = f"""<div style="position: absolute; left: {left}px; right: {right}px; top: {f}px; bottom: {f}px; display: flex; gap: 16px">
        {nav}
        {content}
      </div>"""
    return f"""<div style="width: {w}px; height: {h}px; position: relative; overflow: hidden; box-sizing: border-box; background: {SCREEN_BG}; font-family: 'Golos Text', system-ui, sans-serif; color: #2a2926">
      {inner}
    </div>"""


def page(w, h):
    return f"""<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>Я · {w}×{h}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@500;600;700&amp;family=Source+Serif+4:wght@500;600&amp;display=swap">
<style>
{CSS}
</style>
</helmet>
{body(w, h)}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
  renderVals() {{
    return {{}};
  }}
}}
</script>
</body>
</html>
"""


def main():
    out = _P["out"]
    for w, h in FRAMES:
        (out / f"widths-me-{w}.dc.html").write_text(page(w, h), encoding="utf-8")


if __name__ == "__main__":
    main()
