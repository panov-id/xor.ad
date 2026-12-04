"""wrap-{title,button,caption}-{390,820,1440}.dc.html (9 files). T-022.3. No inputs: all text is in this module."""
import json
from pathlib import Path

OUT = None
SIZES = {390: 844, 820: 1180, 1440: 900}
ARCH = "как в архиве"
OURS = "наше предложение"

PANEL = ("background:linear-gradient(155deg,#fbf8f3,#f7f3ec 55%,#f2ece2);box-shadow:inset 1px 1px 0 rgba(255,255,255,.95),"
         "inset -1px -1px 0 rgba(80,60,30,.05),0 1px 2px rgba(80,60,30,.06),0 10px 22px -14px rgba(80,60,30,.35)")

CSS = """body{margin:0}
@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.rise{animation:rise 360ms cubic-bezier(.2,.7,.2,1) both}
.d1{animation-delay:40ms}.d2{animation-delay:80ms}.d3{animation-delay:120ms}
.scr{box-sizing:border-box;position:relative;background:#ebe5da;font-family:'Golos Text',system-ui,sans-serif;color:#2a2926;overflow:hidden;display:flex}
.menu{flex:none;box-sizing:border-box;background:#fbf8f3;box-shadow:inset -1px 0 0 #c4c7cf;display:flex;flex-direction:column;align-items:center;padding-top:18px;gap:6px;font:600 12.5px/1.3 'Golos Text',sans-serif;color:#2a2926;text-align:center}
.main{flex:1;min-width:0;box-sizing:border-box;overflow-y:auto;display:flex;gap:24px;justify-content:center;align-items:flex-start}
.col{box-sizing:border-box;flex:none;display:flex;flex-direction:column;gap:12px;min-width:0}
.side{box-sizing:border-box;flex:none;width:420px;display:flex;flex-direction:column;gap:12px}
.bt{margin:0;font:600 19px/1.2 'Source Serif 4',Georgia,serif;color:#2a2926}
.bs{margin:0;font:500 12.5px/1.4 'Golos Text',sans-serif;color:#2a2926}
.pan{border-radius:20px;PANEL;padding:12px 14px;display:flex;flex-direction:column;gap:6px;color:#2a2926}
.pan h3{margin:0;font:600 13.5px/1.3 'Golos Text',sans-serif;color:#2a2926}
.row{display:grid;grid-template-columns:76px minmax(0,1fr);gap:8px;padding:4px 0;border-top:1px solid #c4c7cf;align-items:start}
.row .k{font:600 12px/1.35 'Golos Text',sans-serif;color:#2a2926}
.row .v{font:500 12px/1.35 'Golos Text',sans-serif;color:#2a2926}
.row .s{display:block;margin-top:2px;font:500 11.5px/1.3 'Golos Text',sans-serif;color:#6f685d}
.ruler{position:relative;height:18px;border-left:1.5px solid #2a2926;border-right:1.5px solid #2a2926;display:flex;align-items:center;justify-content:center}
.ruler::before{content:"";position:absolute;left:0;right:0;top:50%;border-top:1px dashed #2a2926}
.ruler span{position:relative;padding:0 8px;background:#ebe5da;font:600 12px 'Golos Text',sans-serif;color:#2a2926}
.ex{display:flex;flex-direction:column;gap:5px;min-width:0}
.key{font:500 11.5px/1.35 'Golos Text',sans-serif;color:#2a2926}
.key b{font-weight:600}
.tag{display:inline-block;padding:1px 7px;border-radius:999px;box-shadow:inset 0 0 0 1px #2a2926;font:600 11px/1.5 'Golos Text',sans-serif;color:#2a2926}
.focusable:focus-visible{outline:3px solid #2f62b8;outline-offset:3px}
@media (prefers-reduced-motion: reduce){.rise{animation:none}.live,.live *{transition:none !important}}
""".replace("PANEL", PANEL)

HEAD_CSS = """.frame{box-sizing:border-box;width:100%;border-radius:20px;padding:8px 0;background:#ebe5da;box-shadow:inset 0 0 0 1.5px #c4c7cf}
.bar{display:flex;align-items:center;gap:12px;min-height:48px;padding:0 8px}
.h-title{margin:0;flex:1;min-width:0;font:600 24px/1.22 'Source Serif 4',Georgia,serif;letter-spacing:-.005em;color:#2a2926;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:normal;hyphens:manual}
.glass{flex:none;border:0;padding:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:#2a2926;background:linear-gradient(160deg,rgba(255,255,255,.72),rgba(250,246,240,.55));box-shadow:inset 0 0 0 1px rgba(255,255,255,.75),0 6px 18px -8px rgba(60,45,25,.35);transition:transform 120ms ease-out, box-shadow 120ms ease-out}
.back{width:48px;height:48px}
.help{width:44px;height:44px;font:600 18px 'Source Serif 4',Georgia,serif}
.glass:hover{transform:translateY(-1px)}
.glass:active{box-shadow:inset 3px 4px 8px rgba(40,50,80,.28), inset -1px -1px 0 rgba(255,255,255,.35);transform:scale(.96)}
.glass:focus-visible{outline:3px solid #2f62b8;outline-offset:3px}
"""

BTN_CSS = """.bpri{box-sizing:border-box;width:100%;min-width:96px;max-width:MAXpx;min-height:58px;border:0;margin:0;padding:8px 22px;border-radius:22px;display:flex;align-items:center;justify-content:center;gap:10px;font:600 17px/1.2 'Golos Text',sans-serif;color:#ffffff;background:#b65b3b;text-align:center;overflow-wrap:normal;hyphens:manual;box-shadow:inset 1.5px 1.5px 0 rgba(255,255,255,.35), inset -2px -2px 0 rgba(0,0,0,.08), 2px 3px 5px -1px rgba(40,50,80,0.28), 5px 7px 12px -5px rgba(40,50,80,0.3);cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out}
.bpri:hover{transform:translateY(-1px)}
.bpri:active{box-shadow:inset 3px 4px 8px rgba(40,50,80,.28), inset -1px -1px 0 rgba(255,255,255,.35);transform:scale(.96)}
.bq{box-sizing:border-box;min-width:96px;max-width:MAXpx;min-height:58px;border:0;margin:0;padding:8px 18px;border-radius:22px;display:flex;align-items:center;justify-content:center;text-align:center;font:600 16px/1.2 'Golos Text',sans-serif;color:#2a2926;background:linear-gradient(155deg,#fbf8f3,#f7f3ec 55%,#f2ece2);overflow-wrap:normal;hyphens:manual;box-shadow:inset 1px 1px 0 rgba(255,255,255,.95),inset -1px -1px 0 rgba(80,60,30,.05),0 1px 2px rgba(80,60,30,.06),0 10px 22px -14px rgba(80,60,30,.35);cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out}
.bq:hover{transform:translateY(-1px)}
.bq:active{background:#fbf8f3;box-shadow:inset 3px 4px 8px rgba(40,50,80,.28), inset -1px -1px 0 rgba(255,255,255,.35);transform:scale(.96)}
.btxt{flex:none;min-height:44px;min-width:44px;border:0;margin:0;padding:0 12px;border-radius:14px;background:transparent;font:600 14px/1.25 'Golos Text',sans-serif;color:#2a2926;white-space:nowrap;cursor:pointer}
.bpri:focus-visible,.bq:focus-visible,.btxt:focus-visible{outline:3px solid #2f62b8;outline-offset:3px}
.pair{display:flex;gap:12px;align-items:center}
.pair > .bq{flex:1 1 0}
.stage{border-radius:20px;background:#ebe5da;box-shadow:inset 0 0 0 1.5px #c4c7cf;padding:10px;display:flex;flex-direction:column;gap:10px;align-items:stretch}
"""

CAP_CSS = """.tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.tile{box-sizing:border-box;width:100%;min-height:96px;border:0;margin:0;border-radius:24px;PANEL;color:#2a2926;padding:13px 16px 16px;display:grid;grid-template-columns:minmax(0,1fr);align-content:start;gap:6px;min-width:0;overflow:hidden;text-align:left;cursor:pointer;font-family:'Golos Text',sans-serif;transition:transform 120ms ease-out, box-shadow 120ms ease-out}
.tile:hover{transform:translateY(-1px)}
.tile:active{box-shadow:inset 3px 4px 8px rgba(40,50,80,.28), inset -1px -1px 0 rgba(255,255,255,.35);transform:translateY(1px)}
.tile:focus-visible{outline:3px solid #2f62b8;outline-offset:3px}
.t-name{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.5em;font:600 13.5px/1.25 'Golos Text',sans-serif;color:#2a2926;hyphens:manual}
.t-sub{display:block;min-width:0;max-width:100%;font:500 12.5px/1.25 'Golos Text',sans-serif;color:#6f685d;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.card{box-sizing:border-box;border-radius:26px;PANEL;padding:20px 22px;display:flex;flex-direction:column;gap:10px;color:#2a2926}
.c-text{margin:0;font:500 26px/1.22 'Source Serif 4',Georgia,serif;letter-spacing:-.01em;color:#2a2926}
.c-fade{margin:0;font:500 12.5px/1.35 'Golos Text',sans-serif;color:#6f685d}
.c-note{margin:0;font:500 13.5px/1.4 'Golos Text',sans-serif;color:#2a2926;hyphens:auto;overflow-wrap:normal}
.c-line{display:block;font:500 12.5px/1.25 'Golos Text',sans-serif;color:#6f685d;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
""".replace("PANEL", PANEL)


def geom(w):
    if w == 390:
        return dict(menu=0, pad=14, col=362, note="390 − 2×14 полей = 362; меню — полоса снизу",
                    hdr=362 - 48 - 12 - 12 - 44 - 16, btn=362, tile=(362 - 12) // 2)
    menu = 80 if w == 820 else 232
    free = w - menu - 32
    col = min(free, 560)
    return dict(menu=menu, pad=16, col=col,
                note=f"{w} − меню {menu} − 2×16 полей = {free} → колонка не шире 560 = {col}",
                hdr=col - 48 - 12 - 12 - 44 - 16, btn=min(col, 460), tile=(col - 12) // 2)


def rows_js(rows):
    return json.dumps([{"k": k, "v": v, "s": s} for k, v, s in rows], ensure_ascii=False, indent=8)


def rules_panel(title):
    return f"""<section class="pan rise d1" aria-label="{title}">
        <h3>{title}</h3>
        <sc-for list="{{{{ rules }}}}" as="r" hint-placeholder-count="7">
          <div class="row"><span class="k">{{{{ r.k }}}}</span><span class="v">{{{{ r.v }}}}<span class="s">{{{{ r.s }}}}</span></span></div>
        </sc-for>
      </section>"""


def page(kind, w, h, title, extra_css, rules, body):
    g = geom(w)
    menu = ""
    if g["menu"]:
        lab = "рельс 80" if g["menu"] == 80 else "меню 232"
        menu = f'<nav class="menu" style="width: {g["menu"]}px" aria-label="Меню">{lab}</nav>'
    rp = rules_panel("Правило")
    if w == 1440:
        main = f"""<div class="col" style="width: {g['col']}px">
      {head(kind, w, g)}
      {body}
    </div>
    <div class="side">
      {rp}
    </div>"""
    else:
        main = f"""<div class="col" style="width: {g['col']}px">
      {head(kind, w, g)}
      {rp}
      {body}
    </div>"""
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
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@500;600;700&amp;family=Source+Serif+4:wght@500;600&amp;display=swap">
<style>
{CSS}{extra_css}</style>
</helmet>
<div class="scr" lang="ru" style="width: {w}px; height: {h}px">
  {menu}
  <main class="main" style="padding: {g['pad']}px">
    {main}
  </main>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
  renderVals() {{
    return {{
      rules: {rows_js(rules)},
    }};
  }}
}}
</script>
</body>
</html>
"""


NAMES = {"title": "Заголовок", "button": "Кнопка", "caption": "Подпись"}


def head(kind, w, g):
    return f"""<h2 class="bt">{NAMES[kind]} · перенос и обрезка · {w}</h2>
      <p class="bs">Известняк · день. Строки — из app/src/i18n.ts (RU) и app/src/nd4/texts; «наш текст» — искусственно длинная строка для края.</p>
      <div class="ruler" aria-label="Ширина колонки"><span>колонка {g['col']} px</span></div>
      <p class="bs">{g['note']}.</p>"""


def ex(label, key, inner, ours=False):
    tag = '<span class="tag">наш текст</span> ' if ours else ""
    return f"""<div class="ex">
        {inner}
        <span class="key">{tag}<b>{label}</b> · {key}</span>
      </div>"""


def header(text):
    return f"""<div class="frame"><div class="bar">
          <button class="glass back" type="button" aria-label="Назад"><svg aria-hidden="true" width="23" height="23" viewBox="0 0 48 48" fill="none" stroke="#2a2926" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M28 10L14 24L28 38"></path></svg></button>
          <p class="h-title" role="heading" aria-level="1">{text}</p>
          <button class="glass help" type="button" aria-label="Как это работает">?</button>
        </div></div>"""


def title_board(w, h):
    g = geom(w)
    rules = [
        ("Строк", "до 2, затем многоточие (line-clamp 2)", OURS + "; архив: без обрезки"),
        ("Перенос", "по словам, слово не рвётся", OURS),
        ("hyphens", "нет (manual); lang=\"ru\" есть", OURS + "; в архиве нет ни того, ни другого"),
        ("Шрифт", "600 24px/1.22 Source Serif 4", ARCH + ", экран 49"),
        ("Ширина", f"{g['hdr']} = {g['col']} − 48 − 12 − 12 − 44 − 16", OURS + ", колонка по widths-rules"),
        ("Высота", "48; две строки ≈ 59 — растёт по высоте", OURS),
        ("Кит", ".h-title сейчас nowrap → 2 строки", "kit-header.dc.html:24"),
    ]
    body = f"""<section class="ex rise d2" aria-label="Примеры">
      {ex("Место", "app.place.title · i18n.ts:802 · коротко", header("Место"))}
      {ex("Перенос на другое устройство", "app.move.out_title · i18n.ts:180 · самая длинная в шапке (move-parts.tsx:33)", header("Перенос на другое устройство"))}
      {ex("край: 3-я строка уходит в многоточие", "строка не из приложения", header("Перенос на другое устройство, восстановление по бумажному коду и новый ПИН для этого устройства"), ours=True)}
      </section>"""
    return page("title", w, h, f"Заголовок · перенос и обрезка · {w}", HEAD_CSS, rules, body)


def button_board(w, h):
    g = geom(w)
    mx = g["btn"]
    rules = [
        ("Строк", "до 2; многоточия нет никогда", OURS + "; архив: .cta 58px без переноса"),
        ("Растёт", f"по ширине до {mx}, затем 2-я строка", OURS),
        ("Высота", "58 держится и при 2 строках (2×17×1.2 + 2×8)", "58 — " + ARCH + " (.cta)"),
        ("Ширина", f"min 96, max 460; здесь max {mx}", "max 460 — " + ARCH + "; min 96 — " + OURS),
        ("Слово", "не рвётся: «Пропустить», «Заблокировать» целиком", OURS),
        ("hyphens", "нет (manual)", OURS),
        ("Текстом", "«Пропустить»: nowrap, касание 44×44", "nowrap — " + ARCH + " (.btn 40); 44 — " + OURS),
    ]
    mxs = f"max-width: {mx}px"
    body = f"""<section class="ex rise d2 live" aria-label="Примеры">
      {ex("Назад", "app.reg.back · i18n.ts:35 · коротко, min 96", f'<div class="stage"><button type="button" class="bq" style="align-self: flex-start">Назад</button></div>')}
      {ex("Пропустить · Дальше", "wizard-1..4.ru.json «Skip» / «Next»; app.tour.skip · i18n.ts:217", f'<div class="stage"><div class="pair"><button type="button" class="btxt">Пропустить</button><button type="button" class="bpri" style="flex: 1; {mxs}">Дальше</button></div></div>')}
      {ex("Скрыть фразу · Заблокировать", "wizard-4.ru.json «Hide this phrase» / «Block» · две тихие в ряд", f'<div class="stage"><div class="pair" style="{mxs}"><button type="button" class="bq">Скрыть фразу</button><button type="button" class="bq">Заблокировать</button></div></div>')}
      {ex("Сообщить о неверной ссылке", "app.offer.report · i18n.ts:1147", f'<div class="stage"><button type="button" class="bq" style="width: 100%; {mxs}">Сообщить о неверной ссылке</button></div>')}
      {ex("Нажмите ещё раз, чтобы закрыть навсегда", "app.spot_mine.close_sure · i18n.ts:443 · самая длинная (в app 56px, 600 16px — spot-mine.gen.tsx)", f'<div class="stage"><button type="button" class="bpri" style="{mxs}">Нажмите ещё раз, чтобы закрыть навсегда</button></div>')}
      </section>"""
    return page("button", w, h, f"Кнопка · перенос и обрезка · {w}", BTN_CSS.replace("MAX", str(mx)), rules, body)


def caption_board(w, h):
    g = geom(w)
    inner = g["tile"] - 32
    rules = [
        ("Имя плитки", "до 2 строк, многоточие; без переноса внутри слова (hyphens:manual)", ARCH + " (line-clamp 2, 24 места)"),
        ("Строка", "1 строка, многоточие (nowrap, ellipsis)", ARCH + " (12.5px, 24 места)"),
        ("Пояснение", "все строки, без обрезки; hyphens:auto", OURS),
        ("lang", "lang=\"ru\" — без него hyphens:auto не делит", OURS + "; в архиве <html> без lang"),
        ("Ширина", f"плитка {g['tile']} = ({g['col']} − 12) / 2; текст {inner}", OURS + "; 2 колонки и зазор 12 — архив"),
        ("Цвет", "#6f685d только на панели, на фоне — #2a2926", "#6f685d на #ebe5da = 4,39:1"),
    ]
    body = f"""<section class="ex rise d2 live" aria-label="Примеры">
      {ex("Профиль · Безопасность", "app.me.hub_profile/_sub · i18n.ts:723–724; app.me.hub_security/_sub · :727–728", '<div class="tiles"><button type="button" class="tile"><span class="t-name">Профиль</span><span class="t-sub">имя, возраст</span></button><button type="button" class="tile"><span class="t-name">Безопасность</span><span class="t-sub">ПИН, бумажный код</span></button></div>')}
      {ex("Строка в 1 строку — многоточие", "app.me.hidden · i18n.ts:722 + app.hidden.hint · :733; app.place.title · :802 + app.place.note · :842 (самая длинная подпись, 112 знаков)", '<div class="tiles"><button type="button" class="tile"><span class="t-name">Скрытые фразы</span><span class="t-sub">Скрытые фразы уходят со временем.</span></button><button type="button" class="tile"><span class="t-name">Место</span><span class="t-sub">Используется только район, никогда не точное место.</span></button></div>')}
      {ex("Фраза гаснет · пояснение целиком", "wizard-1.ru.json «Swim at 7?»; app.feed.fades · i18n.ts:144; app.place.note · i18n.ts:842", '<div class="card"><p class="c-text">Купаться в 7?</p><span class="c-line">Фраза гаснет</span><p class="c-note">Используется только район, никогда не точное место.<br>Код места (кафе, площадь) — просто наведите на него камеру.</p></div>')}
      </section>"""
    return page("caption", w, h, f"Подпись · перенос и обрезка · {w}", CAP_CSS, rules, body)



def build(out, repo):
    global OUT
    OUT = Path(out)
    for w, h in SIZES.items():
        for kind, fn in (("title", title_board), ("button", button_board), ("caption", caption_board)):
            (OUT / f"wrap-{kind}-{w}.dc.html").write_text(fn(w, h), encoding="utf-8")
