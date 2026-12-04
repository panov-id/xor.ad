"""nav-sub-{table,chat,wait}-{phone,tablet,laptop}.dc.html (9 files). T-022.2.

Inputs: widths-table-1440 and widths-table-819 from `out` (written by widths just before).
"""
import json
import re
from pathlib import Path

CSS = NAV_L = NAV_T = BOARD = ""


def _init(out):
    """Styles, menus and the board come only from `out` (widths-table-1440 and -819)."""
    global CSS, NAV_L, NAV_T, BOARD
    T1440 = (Path(out) / "widths-table-1440.dc.html").read_text(encoding="utf-8")
    T819 = (Path(out) / "widths-table-819.dc.html").read_text(encoding="utf-8")
    CSS = T1440.split("<style>", 1)[1].split("</style>", 1)[0].strip("\n")
    NAV_L = re.search(r'<nav aria-label="\{\{ s\.tabMain \}\}" style="width: 232px.*?</nav>', T1440, re.S).group(0)
    NAV_T = re.search(r'<nav aria-label="\{\{ s\.tabMain \}\}" style="position: absolute; left: 16px; top: 16px; bottom: 16px; width: 80px.*?</nav>', T819, re.S).group(0)
    BOARD = re.search(r'<svg role="img" aria-label="\{\{ s\.boardLabel \}\}".*?</svg>', T1440, re.S).group(0)
    BOARD = BOARD.replace('style="display: block; border-radius: 18px;', 'style="display: block; border-radius: 16px;')

TABS = ["tabFeed", "tabTables", "tabChats", "tabMe"]


def set_active(nav, cls, active):
    """Moves aria-current and the accent colour of the tab icons to the tab `active`."""
    parts = re.split(r'(<button type="button" class="%s".*?</button>)' % cls, nav, flags=re.S)
    i = 0
    out = []
    for p in parts:
        if p.startswith('<button type="button" class="%s"' % cls):
            on = TABS[i] == active
            p = p.replace(' aria-current="page"', "")
            col = "#b65b3b" if on else "#6f685d"
            p = re.sub(r'stroke="#(?:b65b3b|6f685d)"', f'stroke="{col}"', p)
            p = re.sub(r'color: #(?:b65b3b|6f685d)', f'color: {col}', p)
            if on:
                p = p.replace(f'class="{cls}"', f'class="{cls}" aria-current="page"', 1)
            i += 1
        out.append(p)
    assert i == 4, (cls, i)
    return "".join(out)


EXTRA_CSS = """
.verdict{margin:0;box-sizing:border-box;padding:12px 14px;border-radius:16px;background:#fbf8f3;box-shadow:inset 0 0 0 1.5px #b65b3b;display:flex;flex-direction:column;gap:4px}
.vk{margin:0;font:700 16px/1.25 'Golos Text',sans-serif;color:#2a2926}
.vl{margin:0;font:500 12.5px/1.35 'Golos Text',sans-serif;color:#2a2926}
.vl b{font-weight:600;color:#6f685d}
.card{box-sizing:border-box;border-radius:20px;background:#fffdf9;box-shadow:inset 0 0 0 1px #ebe3d6}
.row{width:100%;min-height:64px;box-sizing:border-box;display:flex;align-items:center;gap:12px;padding:8px 12px;border:0;margin:0;border-radius:16px;background:transparent;text-align:left;cursor:pointer;font-family:'Golos Text',sans-serif;color:#2a2926;transition:transform 140ms ease-out,background-color 140ms ease-out}
.row[aria-current="page"]{background:#f0d9cd}
.row:hover:not([aria-current="page"]){background:#fbf8f3}
.row:focus-visible{outline:3px solid #2f62b8;outline-offset:3px}
.av{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:#f7f3ec;box-shadow:inset 0 0 0 1px #ebe3d6}
.rn{display:block;font:600 15px/1.25 'Golos Text',sans-serif;color:#2a2926}
.rm{display:block;font:500 12.5px/1.3 'Golos Text',sans-serif;color:#6f685d}
.state{margin:0;font:600 15px/1.3 'Golos Text',sans-serif;color:#b65b3b}
.wnote{margin:0;font:500 14px/1.45 'Golos Text',sans-serif;color:#2a2926}
.sub{margin:0;font:500 12.5px/1.3 'Golos Text',sans-serif;color:#2a2926}
.h2{margin:0;font:600 20px/1.22 'Source Serif 4',Georgia,serif;color:#2a2926}
@media (prefers-reduced-motion: reduce){.row{transition:none}}
""".strip("\n")

ICON = {
    "back": '<svg aria-hidden="true" width="23" height="23" viewBox="0 0 48 48" fill="none" stroke="#2a2926" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="flex: none; display: block; color: #2a2926"><path d="M28 10L14 24L28 38"></path></svg>',
    "more": '<svg aria-hidden="true" width="23" height="23" viewBox="0 0 48 48" fill="none" stroke="#2a2926" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="flex: none; display: block; color: #2a2926"><circle cx="11" cy="24" r="3.6" fill="currentColor" stroke="none"></circle><circle cx="24" cy="24" r="3.6" fill="currentColor" stroke="none"></circle><circle cx="37" cy="24" r="3.6" fill="currentColor" stroke="none"></circle></svg>',
    "send": '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="flex: none; display: block; color: #ffffff"><path d="M10 24H36M26 14L36 24L26 34"></path></svg>',
    "me": '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48" fill="none" stroke="#2a2926" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="flex: none; display: block; color: #2a2926"><circle cx="24" cy="16" r="8"></circle><path d="M9 41C10 32 17 28 24 28S38 32 39 41"></path></svg>',
    "talk": '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="flex: none; display: block; color: #ffffff"><path d="M7 10H33V28H17L9 35V28H7Z"></path><path d="M33 17H41V34H39V40L32 34H22V28"></path></svg>',
}

PANEL = "background:linear-gradient(155deg,#fbf8f3,#f7f3ec 55%,#f2ece2);box-shadow:inset 1px 1px 0 rgba(255,255,255,.95),inset -1px -1px 0 rgba(80,60,30,.05),0 1px 2px rgba(80,60,30,.06),0 10px 22px -14px rgba(80,60,30,.35)"


def header(more=True, help_=True):
    right = ""
    if help_ or more:
        right = '\n        <span style="margin-left: auto; display: flex; gap: 8px; align-items: center">'
        if help_:
            right += '\n          <button type="button" class="glass help" aria-label="{{ s.help }}">?</button>'
        if more:
            right += '\n          <button type="button" class="glass back" aria-label="{{ s.more }}" aria-haspopup="dialog">' + ICON["more"] + '</button>'
        right += '\n        </span>'
    return ('      <div style="display: flex; align-items: center; gap: 12px; min-height: 48px; flex: none">\n'
            '        <button type="button" class="glass back" aria-label="{{ s.back }}">' + ICON["back"] + '</button>\n'
            '        <h1 class="title">{{ s.title }}</h1>' + right + '\n      </div>\n')


# The note is a service block: it sits beside the device frame, not inside it (RULES_RU.md, "Пометки вне кадра").
NOTE_GAP, NOTE_W = 24, 360
VERDICT = ('  <section class="verdict rise" style="--d: 0; position: absolute; left: %LEFT%px; top: 0; width: ' + str(NOTE_W) + 'px" aria-label="{{ s.vHead }}">\n'
           '    <p class="vk">{{ s.verdict }}</p>\n'
           '    <p class="vl"><b>{{ s.whyL }}</b> {{ s.why }}</p>\n'
           '    <p class="vl"><b>{{ s.srcL }}</b> {{ s.src }}</p>\n'
           '    <p class="vl"><b>{{ s.retL }}</b> {{ s.ret }}</p>\n'
           '  </section>\n')

COMPOSER = ('      <div style="display: flex; gap: 6px; align-items: center; flex: none">\n'
            '        <label style="flex: 1; min-width: 0; height: 52px; box-sizing: border-box; border-radius: 26px; ' + PANEL + '; display: flex; align-items: center; padding: 0 4px 0 16px"><input class="inp" type="text" placeholder="{{ s.message }}" aria-label="{{ s.message }}"><button type="button" class="send" aria-label="{{ s.send }}">' + ICON["send"] + '</button></label>\n'
            '      </div>\n')

MSGS = ('      <div class="card rise" style="--d: 1; flex: 1; min-height: 0; padding: 12px; display: flex; flex-direction: column; justify-content: flex-end; gap: 6px; overflow: hidden">\n'
        '        <sc-for list="{{ msgs }}" as="m" hint-placeholder-count="4"><p class="msg" style="margin-left: {{ m.ml }}; border-radius: {{ m.r }}; background: {{ m.bg }}; color: {{ m.fg }}">{{ m.text }}</p></sc-for>\n'
        '      </div>\n')


def board(size):
    b = BOARD.replace('width="760" height="760"', f'width="{size}" height="{size}"')
    return ('      <div class="rise" style="--d: 1; flex: 1; min-height: 0; display: flex; justify-content: center; align-items: center">\n'
            f'        <div style="position: relative; width: {size}px; height: {size}px; flex: none">{b}</div>\n'
            '      </div>\n')


PLAYERS = ('      <div class="rise" style="--d: 0; display: flex; gap: 8px; flex: none">\n'
           '        <div class="pill" style="background: #b65b3b">' + ICON["me"].replace("#2a2926", "#ffffff") + '<div style="line-height: 1.25; min-width: 0"><span class="pn" style="color: #ffffff">{{ s.you }}</span><br><span class="pm" style="color: #ffffff">{{ s.youLine }}</span></div></div>\n'
           '        <div class="pill" style="' + PANEL + '">' + ICON["me"] + '<div style="line-height: 1.25; min-width: 0"><span class="pn" style="color: #2a2926">{{ s.them }}</span><br><span class="pm" style="color: #6f685d">{{ s.themLine }}</span></div></div>\n'
           '      </div>\n')

WAIT = ('      <div class="card rise" style="--d: 1; flex: none; padding: 18px; display: flex; flex-direction: column; gap: 12px">\n'
        '        <div style="display: flex; align-items: center; gap: 12px"><span class="av">' + ICON["me"] + '</span><div style="min-width: 0"><span class="rn">{{ s.them }}</span><span class="rm">{{ s.themLine }}</span></div></div>\n'
        '        <p class="state">{{ s.state }}</p>\n'
        '        <p class="wnote">{{ s.note }}</p>\n'
        '      </div>\n'
        '      <div style="flex: 1; min-height: 0"></div>\n')

LIST = ('    <section aria-label="{{ s.listTitle }}" style="width: 360px; flex: none; box-sizing: border-box; border-radius: 24px; ' + PANEL + '; padding: 18px 14px; display: flex; flex-direction: column; gap: 6px">\n'
        '      <h2 class="h2" style="padding: 0 6px 8px">{{ s.listTitle }}</h2>\n'
        '      <sc-for list="{{ rows }}" as="r" hint-placeholder-count="4"><button type="button" class="row" aria-current="{{ r.cur }}"><span class="av">' + ICON["me"] + '</span><span style="min-width: 0"><span class="rn">{{ r.name }}</span><span class="rm">{{ r.line }}</span></span></button></sc-for>\n'
        '    </section>\n')


def body(kind, width):
    if kind == "table":
        size = {"phone": 320, "tablet": 560, "laptop": 640}[width]
        if width == "laptop":
            return None  # laptop table has its own layout
        return header() + PLAYERS + board(size) + COMPOSER.replace("{{ s.message }}", "{{ s.message }}")
    if kind == "chat":
        return header(help_=True, more=True) + MSGS + COMPOSER
    return header(more=False) + WAIT + COMPOSER


def frame(kind, width, w, h, active):
    if width == "phone":
        inner = body(kind, width)
        return (f'<div class="scr" style="position: relative; width: {w}px; height: {h}px; overflow: hidden; font-family: \'Golos Text\', system-ui, sans-serif; color: #2a2926">\n'
                '  <main style="position: absolute; left: 14px; right: 14px; top: 14px; bottom: 14px; display: flex; flex-direction: column; gap: 10px">\n'
                + inner +
                '  </main>\n</div>\n')
    if width == "tablet":
        inner = body(kind, width)
        return (f'<div class="scr" style="position: relative; width: {w}px; height: {h}px; overflow: hidden; font-family: \'Golos Text\', system-ui, sans-serif; color: #2a2926">\n'
                '  ' + set_active(NAV_T, "ritem", active) + '\n'
                f'  <main style="position: absolute; left: 112px; right: 16px; top: 16px; bottom: 16px; display: flex; flex-direction: column; gap: 12px">\n'
                + inner +
                '  </main>\n</div>\n')
    # laptop: menu 232, then the list and the pane (chat, wait) or the board and the panel 340 (table)
    nav = set_active(NAV_L, "litem", active)
    if kind == "table":
        main = ('    <main style="flex: 1; min-width: 0; box-sizing: border-box; border-radius: 24px; ' + PANEL + '; padding: 20px; display: flex; gap: 20px">\n'
                + board(700).replace("      ", "      ", 1) +
                '      <aside aria-label="{{ s.panel }}" style="width: 340px; flex: none; box-sizing: border-box; display: flex; flex-direction: column; gap: 12px; min-height: 0">\n'
                + header() + PLAYERS.replace('display: flex; gap: 8px; flex: none', 'display: flex; flex-direction: column; gap: 8px; flex: none') +
                '      <div style="flex: 1; min-height: 0"></div>\n' + COMPOSER +
                '      </aside>\n    </main>\n')
    else:
        inner = body(kind, width)
        main = (LIST +
                '    <main style="flex: 1; min-width: 0; box-sizing: border-box; border-radius: 24px; ' + PANEL + '; padding: 20px; display: flex; flex-direction: column; gap: 12px">\n'
                + inner + '    </main>\n')
    return (f'<div class="scr" style="position: relative; width: {w}px; height: {h}px; overflow: hidden; font-family: \'Golos Text\', system-ui, sans-serif; color: #2a2926">\n'
            f'  <div style="position: absolute; left: 16px; right: 16px; top: 16px; bottom: 16px; display: flex; gap: 16px">\n'
            '    ' + nav + '\n' + main +
            '  </div>\n</div>\n')


SIZES = {"phone": (390, 844), "tablet": (820, 1180), "laptop": (1440, 900)}
KIND_RU = {"table": "Стол", "chat": "Беседа", "wait": "Ожидание матча"}
WIDTH_RU = {"phone": "телефон", "tablet": "планшет", "laptop": "ноутбук"}

HIDE, KEEP = "Меню прячется", "Меню остаётся"
D = {
    ("table", "phone"): (HIDE, "на телефоне партия занимает весь экран; в архиве на листах стола меню нет.",
                         "kypros-phone.html:115 (листы 87, 90: без тега nav); приложение: Table.tsx:239 Rail railOnly, shell.css:93 display:none.",
                         "кнопка «Назад» в шапке (Table.tsx:205) ведёт к списку столов."),
    ("table", "tablet"): (KEEP, "рельс 80 стоит рядом с доской на всех игровых листах планшета.",
                          "kypros-tablet.html:169 (листы 87, 90: тег nav 80px); приложение: Table.tsx:239 RailTablet.",
                          "кнопка «Назад» или вкладка «Столы» в рельсе."),
    ("table", "laptop"): (KEEP, "меню 232 слева, доска и панель 340 справа, как на листах 87 и 90.",
                          "kypros-laptop.html:169 (листы 87, 90: тег nav 232px); приложение: Table.tsx:239 Rail, wide.css:163 display:flex.",
                          "кнопка «Назад» в панели или вкладка «Столы» в меню."),
    ("chat", "phone"): (HIDE, "беседа на телефоне — отдельный экран, внизу поле сообщения вместо меню.",
                        "kypros-phone.html:115 (лист 113: без тега nav); приложение: Chat.tsx:242 шапка и строки без Rail.",
                        "кнопка «Назад» в шапке (Chat.tsx:129) ведёт к беседам."),
    ("chat", "tablet"): (KEEP, "беседа открыта рядом с рельсом 80, как на листе 113 планшета.",
                         "kypros-tablet.html:169 (лист 113: тег nav 80px); приложение: Chat.tsx:217 RailTablet.",
                         "кнопка «Назад» или вкладка «Беседы» в рельсе."),
    ("chat", "laptop"): (KEEP, "беседа открывается панелью рядом со списком; меню 232 не уходит.",
                         "kypros-laptop.html:169 (лист 113: тег nav 232px); приложение: App.tsx:465 Chat frame=\"pane\", Inbox.tsx:140 TabBar.",
                         "кнопка «Назад» закрывает панель (App.tsx:465); вкладка «Беседы» в меню."),
    ("wait", "phone"): (HIDE, "ожидание ответа — подэкран беседы, меню снизу нет.",
                        "kypros-phone.html:115 (лист 111: без тега nav); приложение: Match.tsx:34 Rail railOnly, shell.css:93 display:none.",
                        "кнопка «Назад» в шапке (MatchWaiting.tsx:75) ведёт к беседам."),
    ("wait", "tablet"): (KEEP, "ожидание стоит рядом с рельсом 80, как на листе 111 планшета.",
                         "kypros-tablet.html:169 (лист 111: тег nav 80px); приложение: Match.tsx:32 RailTablet.",
                         "кнопка «Назад» или вкладка «Беседы» в рельсе."),
    ("wait", "laptop"): (KEEP, "ожидание открывается панелью рядом со списком бесед; меню 232 не уходит.",
                         "kypros-laptop.html:169 (лист 111: тег nav 232px); приложение: App.tsx:466 Match frame=\"pane\".",
                         "кнопка «Назад» закрывает панель; вкладка «Беседы» в меню."),
}

NAME = "Мари"
COMMON = {
    "back": "Назад", "help": "Как устроен этот экран", "more": "Ещё",
    "tabMain": "Разделы", "tabFeed": "Лента", "tabTables": "Столы", "tabChats": "Беседы", "tabMe": "Я",
    "newPhrase": "Новая фраза", "message": "Сообщение", "send": "Отправить",
    "vHead": "Меню на подэкране", "whyL": "Почему:", "srcL": "Источник:", "retL": "Как вернуться:",
}
KIND_S = {
    "table": {"title": "Игра · Шашки", "you": "Вы", "youLine": "ваш ход · 4 мин", "them": NAME, "themLine": "44 · 120 м",
              "boardLabel": "Доска: шашки, ход выбран 22 → 18 со взятием", "panel": "Партия"},
    "chat": {"title": NAME + ", 44", "listTitle": "Беседы"},
    "wait": {"title": "Ждём ответа", "them": NAME, "themLine": "44 · 120 м", "state": "«да» — пока нет",
             "note": "Вы сказали «да». Когда " + NAME + " тоже скажет «да», беседа откроется. Что напишете сейчас — уйдёт тогда.",
             "listTitle": "Беседы"},
}
KEYS = {
    "table": "app.game.title, app.reg.back, app.tour.help, app.chat.more, app.start.you, app.table.your_move, app.table.message, app.chat.send, app.tab.*, app.faded.new",
    "chat": "app.reg.back, app.tour.help, app.chat.more, app.talks.title, app.talks.open, app.talks.minutes, app.chat.placeholder, app.chat.send, app.tab.*, app.faded.new",
    "wait": "app.wait.title, app.wait.state, app.wait.note, app.wait.message, app.reg.back, app.tour.help, app.talks.title, app.chat.send, app.tab.*, app.faded.new",
}
MSGS_V = [
    {"text": "Привет! Видела вашу фразу про кофе.", "ml": "0", "r": "16px 16px 16px 4px", "bg": "#f7f3ec", "fg": "#2a2926"},
    {"text": "Привет. Да, ищу, с кем выпить кофе утром.", "ml": "auto", "r": "16px 16px 4px 16px", "bg": "#b65b3b", "fg": "#ffffff"},
    {"text": "Я рядом, в 120 м. Завтра в девять?", "ml": "0", "r": "16px 16px 16px 4px", "bg": "#f7f3ec", "fg": "#2a2926"},
    {"text": "Давайте.", "ml": "auto", "r": "16px 16px 4px 16px", "bg": "#b65b3b", "fg": "#ffffff"},
]
ROWS = {
    "chat": [{"name": NAME, "line": "38 мин до угасания", "cur": "page"},
             {"name": "Андреас", "line": "беседа идёт", "cur": "false"},
             {"name": "Елена", "line": "12 мин до угасания", "cur": "false"}],
    "wait": [{"name": NAME, "line": "«да» — пока нет", "cur": "page"},
             {"name": "Андреас", "line": "беседа идёт", "cur": "false"},
             {"name": "Елена", "line": "12 мин до угасания", "cur": "false"}],
}


def page(kind, width):
    w, h = SIZES[width]
    verdict, why, src, ret = D[(kind, width)]
    active = "tabTables" if kind == "table" else "tabChats"
    s = dict(COMMON, **KIND_S[kind], verdict=verdict, why=why, src=src, ret=ret)
    vals = {"s": s}
    if kind == "chat":
        vals["msgs"] = MSGS_V
    if kind in ("chat", "wait") and width == "laptop":
        vals["rows"] = ROWS[kind]
    js_vals = json.dumps(vals, ensure_ascii=False, indent=2)
    js_vals = "\n".join(("    " + l if i else l) for i, l in enumerate(js_vals.splitlines()))
    BG = re.search(r"\.scr\{background:(.*?)\}\n", CSS, re.S).group(1)
    pw = w + NOTE_GAP + NOTE_W
    board_html = (f'<div class="bd" style="position: relative; width: {pw}px; height: {h}px">\n'
                  + frame(kind, width, w, h, active).replace("position: relative; width", "position: absolute; left: 0; top: 0; width", 1)
                  + VERDICT.replace("%LEFT%", str(w + NOTE_GAP)) + "</div>\n")
    title = f"{KIND_RU[kind]} · {WIDTH_RU[width]} · {w}×{h}"
    rules = {"phone": "телефон <600: меню снизу, на подэкране прячется",
             "tablet": "планшет 600–1279: рельс 80 слева",
             "laptop": "ноутбук от 1280: меню 232, панель 340"}[width]
    return f"""<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@500;600;700&amp;family=Source+Serif+4:wght@600&amp;display=swap">
<style>
{CSS}
{EXTRA_CSS}
.bd{{background:{BG}}}
</style>
</helmet>
<!-- {title}: {verdict}. {rules}. Источник: {src} Правила ширин — widths-rules.dc.html. -->
{board_html}</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{pw},"height":{h}}}}}'>
class Component extends DCLogic {{
  renderVals() {{
    // Строки — app/src/i18n.ts (ru): {KEYS[kind]}.
    // Решение по меню — вопрос docs/newdesign4/BRIEF_REWORK_RU.md:63; источник — в s.src.
    return {js_vals};
  }}
}}
</script>
</body>
</html>
"""


def build(out, repo):
    _init(out)
    for kind in ("table", "chat", "wait"):
        for width in ("phone", "tablet", "laptop"):
            (Path(out) / f"nav-sub-{kind}-{width}.dc.html").write_text(page(kind, width), encoding="utf-8")
