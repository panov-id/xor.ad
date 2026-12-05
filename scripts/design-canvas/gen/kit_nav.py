"""kit-nav-{phone,tablet,laptop}.dc.html generator (T-022.1)."""
# Shared pieces for kit artboards (values from docs/design/tokens.md and kypros-*.html)
OUT = None  # set by build()

BG = "#ebe5da"
PANEL = "linear-gradient(155deg,#fbf8f3,#f7f3ec 55%,#f2ece2)"
SOLID = "#fbf8f3"
TEXT = "#2a2926"
MUTED = "#6f685d"
LINE = "#c4c7cf"
ACC = "#b65b3b"
BAR = "#d9dce2"
BAR_SOFT = "#e9ebef"
SOFT = "#f0d9cd"
PRIMARY = "#b65b3b"
SH_PANEL = "inset 1px 1px 0 rgba(255,255,255,.95),inset -1px -1px 0 rgba(80,60,30,.05),0 1px 2px rgba(80,60,30,.06),0 10px 22px -14px rgba(80,60,30,.35)"
SH_TILE = "inset 2px 2px 0 rgba(255,255,255,.55), inset -1.5px -1.5px 0 rgba(40,50,80,.10), 3px 4px 6px -2px rgba(40,50,80,0.22), 10px 14px 24px -10px rgba(40,50,80,0.38)"
SH_ACC = "inset 1.5px 1.5px 0 rgba(255,255,255,.35), inset -2px -2px 0 rgba(0,0,0,.08), 2px 3px 5px -1px rgba(40,50,80,0.28), 5px 7px 12px -5px rgba(40,50,80,0.3)"
SH_CHIP = "inset 1px 1px 0 rgba(255,255,255,.35), 3px 5px 8px -2px rgba(40,50,80,0.35), 9px 13px 20px -8px rgba(40,50,80,0.35)"
SH_PRESSED = "inset 3px 4px 8px rgba(40,50,80,.28), inset -1px -1px 0 rgba(255,255,255,.35)"
GLASS = "linear-gradient(160deg,rgba(255,255,255,.72),rgba(250,246,240,.55))"
SH_GLASS = "inset 0 0 0 1px rgba(255,255,255,.75),0 6px 18px -8px rgba(60,45,25,.35)"
BLUR = "-webkit-backdrop-filter:blur(16px) saturate(160%);backdrop-filter:blur(16px) saturate(160%)"
FOCUS = "outline:3px solid #2f62b8;outline-offset:3px"
F = "'Golos Text', system-ui, sans-serif"

PATHS = {
    "nearby": '<circle cx="24" cy="24" r="6" fill="{fill}"></circle><path d="M24 6A18 18 0 0 1 42 24M6 24A18 18 0 0 1 24 6"></path><path d="M42 24A18 18 0 0 1 24 42M24 42A18 18 0 0 1 6 24"></path>',
    "tables": '<rect x="7" y="7" width="34" height="34" rx="9" fill="{fill}"></rect><circle cx="16" cy="16" r="3" fill="currentColor" stroke="none"></circle><circle cx="32" cy="16" r="3" fill="currentColor" stroke="none"></circle><circle cx="24" cy="24" r="3" fill="currentColor" stroke="none"></circle><circle cx="16" cy="32" r="3" fill="currentColor" stroke="none"></circle><circle cx="32" cy="32" r="3" fill="currentColor" stroke="none"></circle>',
    "talks": '<path d="M7 10H33V28H17L9 35V28H7Z" fill="{fill}"></path><path d="M33 17H41V34H39V40L32 34H22V28"></path>',
    "me": '<circle cx="24" cy="16" r="8" fill="{fill}"></circle><path d="M9 41C10 32 17 28 24 28S38 32 39 41"></path>',
    "pen": '<path d="M9 39L11 30L31 10L38 17L18 37Z" fill="{fill}"></path><path d="M27 14L34 21"></path>',
    "eye": '<path d="M4 24C9 14 16 10 24 10S39 14 44 24C39 34 32 38 24 38S9 34 4 24Z" fill="{fill}"></path><circle cx="24" cy="24" r="6"></circle>',
    "search": '<circle cx="21" cy="21" r="11" fill="{fill}"></circle><path d="M29 29L39 39"></path>',
    "check": '<path d="M12 25L20 33L36 15" fill="{fill}"></path>',
    "retry": '<path d="M38 24A14 14 0 1 1 33.9 14.1" fill="{fill}"></path><path d="M34 6V15H25"></path>',
    "slot": '<rect x="10" y="10" width="28" height="28" rx="7" stroke-dasharray="4 4" fill="{fill}"></rect>',
}


def icon(name, size, color, fill="none", label=None):
    a = f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    return (f'<svg {a} width="{size}" height="{size}" viewBox="0 0 48 48" fill="none" stroke="{color}" '
            f'stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="flex: none; display: block; color: {color}">'
            + PATHS[name].format(fill=fill) + '</svg>')


def spinner(size, color, track="rgba(255,255,255,.35)"):
    return (f'<svg class="spin" aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" style="flex: none; display: block">'
            f'<circle cx="12" cy="12" r="9" stroke="{track}" stroke-width="2.6"></circle>'
            f'<path d="M12 3A9 9 0 0 1 21 12" stroke="{color}" stroke-width="2.6" stroke-linecap="round"></path></svg>')


def bang(size=18):
    # error mark: accent disc with white "!" (white on #b65b3b = 4.62:1)
    return (f'<span aria-hidden="true" style="flex: none; width: {size}px; height: {size}px; border-radius: 50%; background: #b65b3b; color: #ffffff; '
            f'display: inline-grid; place-items: center; font: 700 11px/1 {F}">!</span>')


STATES = ["Обычное", "Нажато", "Фокус", "Наведение", "Выключено", "Загрузка", "Ошибка", "Пусто"]

BASE_CSS = """body{margin:0}
@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.rise{animation:rise 360ms cubic-bezier(.2,.7,.2,1) both}
.d1{animation-delay:40ms}.d2{animation-delay:80ms}.d3{animation-delay:120ms}.d4{animation-delay:160ms}
.d5{animation-delay:200ms}.d6{animation-delay:240ms}.d7{animation-delay:280ms}.d8{animation-delay:320ms}
@keyframes spin{to{transform:rotate(360deg)}}
.spin{animation:spin 900ms linear infinite;transform-origin:50% 50%}
"""
RM_CSS = "@media (prefers-reduced-motion: reduce){.rise,.spin{animation:none}.live,.live *{transition:none !important}.live *::-webkit-slider-thumb{transition:none !important}.live *::-moz-range-thumb{transition:none !important}}\n"


def cell(i, name, stage, note):
    return f'''      <div class="rise d{i + 1}" style="display: flex; flex-direction: column; gap: 8px; min-width: 0">
        <div style="height: 150px; border-radius: 16px; background: #ebe5da; display: grid; place-items: center; position: relative; overflow: hidden">
{stage}
        </div>
        <span style="font: 600 13px {F}; color: #2a2926">{name}</span>
        <span style="font: 500 12.5px/1.35 {F}; color: #6f685d">{note}</span>
      </div>
'''


def page(fname, title, source, stages, notes, live_title, live, specs, css, live_w=420, top_note="", H=820):
    assert len(stages) == 8 and len(notes) == 8
    cells = "".join(cell(i, STATES[i], stages[i], notes[i]) for i in range(8))
    spec_rows = "".join(
        f'        <div style="display: flex; justify-content: space-between; gap: 12px; padding: 7px 0; border-top: 1px solid #c4c7cf"><span style="font: 600 12.5px {F}; color: #2a2926">{k}</span><span style="font: 500 12.5px/1.35 {F}; color: #6f685d; text-align: right">{v}</span></div>\n'
        for k, v in specs)
    html = f'''<!doctype html>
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
{BASE_CSS}{css}{RM_CSS}</style>
</helmet>
<div style="width: 1440px; height: {H}px; box-sizing: border-box; padding: 40px 56px; background: #ebe5da; font-family: {F}; color: #2a2926; display: flex; flex-direction: column; gap: 22px; overflow: hidden">
  <div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 24px">
    <div style="display: flex; flex-direction: column; gap: 6px; min-width: 0">
      <h2 style="margin: 0; font: 600 30px/1.2 'Source Serif 4', Georgia, serif; color: #2a2926">{title}</h2>
      <p style="margin: 0; font: 500 14px/1.45 {F}; color: #2a2926">{source}</p>
    </div>
    <span style="flex: none; padding: 8px 16px; border-radius: 999px; background: #fbf8f3; color: #2a2926; box-shadow: inset 0 0 0 1.5px #c4c7cf; font: 600 13px {F}; display: inline-flex; align-items: center; gap: 8px"><i style="width: 12px; height: 12px; border-radius: 50%; background: #b65b3b; display: block"></i>Известняк · день · Сердолик</span>
  </div>
  <div style="flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) {live_w}px; gap: 20px">
    <section style="border-radius: 24px; background: {PANEL}; box-shadow: {SH_PANEL}; padding: 20px 22px; display: flex; flex-direction: column; gap: 14px; min-width: 0">
      <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px">
        <h3 style="margin: 0; font: 600 16px {F}; color: #2a2926">Состояния</h3>
        <span style="font: 500 12.5px {F}; color: #6f685d">{top_note}</span>
      </div>
      <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px 14px">
{cells}      </div>
    </section>
    <section class="rise d4" style="border-radius: 24px; background: {PANEL}; box-shadow: {SH_PANEL}; padding: 20px 22px; display: flex; flex-direction: column; gap: 14px; min-width: 0">
      <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px">
        <h3 style="margin: 0; font: 600 16px {F}; color: #2a2926">{live_title}</h3>
        <span style="font: 500 12.5px {F}; color: #6f685d">наведи, нажми, Tab</span>
      </div>
{live}
      <div style="display: flex; flex-direction: column; margin-top: auto">
{spec_rows}      </div>
    </section>
  </div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1440,"height":{H}}}}}'>
class Component extends DCLogic {{
  renderVals() {{
    return {{}};
  }}
}}
</script>
</body>
</html>
'''
    open(str(OUT / fname), "w", encoding="utf-8").write(html)


def build(out, repo):
    global OUT
    OUT = out

    TABS = [("nearby", "Лента"), ("tables", "Столы"), ("talks", "Беседы"), ("me", "Я")]
    AFILL = "rgba(182,91,59,.12)"
    INACT = "#8d877d"
    TR = "transition: transform 140ms ease-out, box-shadow 140ms ease-out, background-color 140ms ease-out"

    # ---------------- phone ----------------
    def ptab(name, st="normal", active=False):
        color = ACC if active else INACT
        fill = AFILL if active else "none"
        extra, inner, badge = "", "", ""
        if st == "pressed":
            extra = f"background: {SOLID}; box-shadow: {SH_PRESSED}; transform: scale(.96);"
        elif st == "focus":
            extra = FOCUS + ";"
        elif st == "hover":
            extra = f"background: {SOLID}; box-shadow: {SH_PANEL}; transform: translateY(-1px);"
        elif st == "disabled":
            color = LINE
        if st == "loading":
            inner = f'<i style="position: absolute; bottom: 2px; display: block">{spinner(8, ACC, "rgba(182,91,59,.25)")}</i>'
        elif active:
            inner = f'<i style="position: absolute; bottom: 4px; width: 4px; height: 4px; border-radius: 50%; background: {ACC}; display: block"></i>'
        if st == "error":
            badge = f'<i style="position: absolute; top: 2px; right: 50%; margin-right: -24px; display: block">{bang(18)}</i>'
        return (f'<span style="flex: 1; height: 48px; border-radius: 16px; display: grid; place-items: center; position: relative; {extra}">'
                f'{icon(name, 25, color, fill)}{inner}{badge}</span>')


    def pbar(inner, w=180):
        return (f'          <div style="width: {w}px; height: 60px; box-sizing: border-box; border-radius: 24px; display: flex; align-items: center; gap: 4px; padding: 0 10px; '
                f'background: {GLASS}; {BLUR}; box-shadow: {SH_GLASS}">{inner}</div>')


    st = ["normal", "pressed", "focus", "hover", "disabled", "loading", "error", "normal"]
    stages = []
    for i, s in enumerate(st):
        left = ptab("nearby", "normal", True)
        if i == 5:
            right = ptab("tables", "loading", True)
            left = ptab("nearby", "normal", False)
        elif i == 7:
            right = ptab("talks", "normal", True)
            left = ptab("nearby", "normal", False)
        else:
            right = ptab("tables", s)
        stages.append(pbar(left + right))
    notes = [
        "Слева выбранная «Лента»: значок и точка 4px акцентом. Справа «Столы», значок #8d877d.",
        "Касание: --shadow-pressed и scale(.96), как .btn:active в архиве.",
        "Кольцо 3px #2f62b8, отступ 3px, вокруг поля касания 48px.",
        "Только мышь (планшет с мышью): сдвиг на 1px вверх, подложка #fbf8f3 и --shadow-panel.",
        "В архиве нет. Ближайший смысл: вкладка недоступна, значок #c4c7cf, aria-disabled.",
        "Вкладка открыта, раздел грузится: точку-метку заменяет кольцо 8px.",
        "Раздел не загрузился: знак 18px, как счётчик бесед в архиве, но с «!».",
        "Пустой раздел («Беседы» без бесед): вкладка та же, счётчика нет. Пустоту рисует экран.",
    ]
    live_tabs = "".join(
        f'<button type="button" class="ptab" aria-label="{lab}"{" aria-current=\"page\"" if i == 0 else ""}>'
        f'{icon(n, 25, ACC if i == 0 else INACT, AFILL if i == 0 else "none")}'
        + (f'<i style="position: absolute; bottom: 4px; width: 4px; height: 4px; border-radius: 50%; background: {ACC}; display: block"></i>' if i == 0 else "")
        + '</button>' for i, (n, lab) in enumerate(TABS))
    live = f'''      <div class="live" style="position: relative; height: 236px; border-radius: 28px; background: #ebe5da; overflow: hidden">
        <div style="position: absolute; left: 18px; right: 18px; top: 18px; display: flex; flex-direction: column; gap: 10px">
          <div style="height: 64px; border-radius: 24px; background: {PANEL}; box-shadow: {SH_PANEL}"></div>
          <div style="height: 64px; border-radius: 24px; background: {PANEL}; box-shadow: {SH_PANEL}"></div>
        </div>
        <nav aria-label="Разделы" style="position: absolute; left: 12px; right: 12px; bottom: 12px; height: 60px; box-sizing: border-box; border-radius: 24px; display: flex; align-items: center; padding: 0 10px; background: {GLASS}; {BLUR}; box-shadow: {SH_GLASS}">{live_tabs}</nav>
      </div>
      <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); padding: 0 15px; text-align: center; font: 600 12.5px {F}; color: #6f685d"><span>Лента</span><span>Столы</span><span>Беседы</span><span>Я</span></div>
      <p style="margin: 0; font: 500 12.5px/1.4 {F}; color: #6f685d">Подписей под значками в архиве нет: имя в aria-label (Nearby, Tables, Talks, Me). Выбранная в архиве синяя #2f5a8f — вопрос брифа (стр. 260); здесь акцент, как на планшете.</p>'''
    css = f""".ptab{{flex:1;height:48px;border:0;padding:0;margin:0;border-radius:16px;background:transparent;display:grid;place-items:center;position:relative;cursor:pointer;{TR.replace('transition: ', 'transition:')}}}
.ptab:hover{{background:#fbf8f3;box-shadow:{SH_PANEL};transform:translateY(-1px)}}
.ptab:active{{background:#fbf8f3;box-shadow:{SH_PRESSED};transform:scale(.96)}}
.ptab:focus-visible{{{FOCUS}}}
"""
    specs = [("панель", "отступ 12px · высота 60px · радиус 24px"),
             ("вкладка", "flex 1 · высота 48px · значок 25px"),
             ("метка", "точка 4px, снизу 4px · заливка 12%"),
             ("стекло", "blur 16px · saturate 160%")]
    page("kit-nav-phone.dc.html", "Меню телефона",
         "kypros-phone.html: &lt;nav&gt; внизу, одинаковый на 39 экранах; 4 вкладки — Лента (в архиве Nearby), Столы, Беседы, Я.",
         stages, notes, "Живой экземпляр · 376 (в архиве 390)", live, specs, css, top_note="переход 140 мс ease-out")

    # ---------------- tablet ----------------
    def ritem(name, st="normal", active=False, label=""):
        color = ACC if active else INACT
        bg = f"background: {SOFT};" if active else ""
        extra, add = "", ""
        if st == "pressed":
            extra = f"background: {SOLID}; box-shadow: {SH_PRESSED}; transform: scale(.96);"
        elif st == "focus":
            extra = FOCUS + ";"
        elif st == "hover":
            extra = f"background: {SOLID}; box-shadow: {SH_PANEL}; transform: translateY(-1px);"
        elif st == "disabled":
            color = LINE
        ic = icon(name, 25, color)
        if st == "loading":
            bg = f"background: {SOFT};"
            ic = spinner(25, ACC, "rgba(182,91,59,.2)")
        if st == "error":
            add = f'<i style="position: absolute; top: 4px; right: 6px; display: block">{bang(18)}</i>'
        return f'<span style="width: 56px; height: 52px; border-radius: 16px; display: grid; place-items: center; position: relative; {bg}{extra}">{ic}{add}</span>'


    def rail(inner):
        return (f'          <div style="width: 80px; box-sizing: border-box; border-radius: 24px; background: {PANEL}; box-shadow: {SH_PANEL}; '
                f'display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 16px 0">{inner}</div>')


    stages = []
    for i, s in enumerate(st):
        top = ritem("nearby", "normal", True)
        if i == 5:
            top, sub = ritem("nearby"), ritem("tables", "loading")
        elif i == 7:
            top, sub = ritem("nearby"), ritem("talks", "normal", True)
        else:
            sub = ritem("tables", s)
        stages.append(rail(top + sub))
    notes = [
        "Сверху выбранная «Лента»: подложка — акцент 14% в #fbf8f3, значок акцентом. Ниже «Столы».",
        "Касание: --shadow-pressed и scale(.96), как .btn:active в архиве.",
        "Кольцо 3px #2f62b8, отступ 3px, по форме кнопки 56×52, радиус 16px.",
        "Мышь: сдвиг на 1px вверх, подложка #fbf8f3 и --shadow-panel.",
        "В архиве нет. Ближайший смысл: раздел недоступен, значок #c4c7cf, aria-disabled.",
        "Раздел открывается: подложка выбранной, вместо значка кольцо 25px.",
        "Раздел не загрузился: знак «!» 18px в углу кнопки.",
        "«Беседы» без бесед: выбрана, вид обычный, счётчика нет. Пустоту рисует экран.",
    ]
    items = "".join(
        f'<button type="button" class="ritem" aria-label="{lab}"{" aria-current=\"page\"" if i == 0 else ""}>{icon(n, 25, ACC if i == 0 else INACT)}</button>'
        for i, (n, lab) in enumerate(TABS))
    live = f'''      <div class="live" style="height: 370px; border-radius: 28px; background: #ebe5da; box-sizing: border-box; padding: 16px; display: flex; gap: 16px">
        <nav aria-label="Разделы" style="width: 80px; flex: none; box-sizing: border-box; border-radius: 24px; background: {PANEL}; box-shadow: {SH_PANEL}; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 16px 0">
          <button type="button" class="rcta" aria-label="Новая фраза">{icon("pen", 24, "#ffffff")}</button>
          {items}
        </nav>
        <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 12px">
          <div style="height: 96px; border-radius: 24px; background: {PANEL}; box-shadow: {SH_PANEL}"></div>
          <div style="height: 96px; border-radius: 24px; background: {PANEL}; box-shadow: {SH_PANEL}"></div>
          <div style="height: 96px; border-radius: 24px; background: {PANEL}; box-shadow: {SH_PANEL}"></div>
        </div>
      </div>
      <p style="margin: 0; font: 500 12.5px/1.4 {F}; color: #6f685d">Сверху «Новая фраза», ниже Лента, Столы, Беседы, Я; подписей нет, имя в aria-label. Поля экрана и зазор 16px. Выбранный фон #f0d9cd — из архива. Под белым текстом — ровный #b65b3b (4,62:1), рельеф только тенью --shadow-acc; архивный градиент --primary под белым текстом даёт около 4.2:1 — вопрос владельцу.</p>'''
    css = f""".ritem{{width:56px;height:52px;border:0;padding:0;margin:0;border-radius:16px;background:transparent;display:grid;place-items:center;cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out,background-color 140ms ease-out}}
.ritem[aria-current]{{background:{SOFT}}}
.ritem:hover{{background:#fbf8f3;box-shadow:{SH_PANEL};transform:translateY(-1px)}}
.ritem:active{{background:#fbf8f3;box-shadow:{SH_PRESSED};transform:scale(.96)}}
.ritem:focus-visible{{{FOCUS}}}
.rcta{{width:56px;height:56px;border:0;padding:0;margin:0 0 10px;border-radius:50%;background:{PRIMARY};box-shadow:{SH_ACC};display:grid;place-items:center;cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out}}
.rcta:hover{{box-shadow:{SH_CHIP};transform:translateY(-1px)}}
.rcta:active{{box-shadow:{SH_PRESSED};transform:scale(.96)}}
.rcta:focus-visible{{{FOCUS}}}
"""
    specs = [("рельс", "80px · радиус 24px · padding 16px 0"),
             ("раздел", "56×52px · радиус 16px · gap 8px"),
             ("новая фраза", "круг 56px · отступ снизу 10px")]
    page("kit-nav-tablet.dc.html", "Меню планшета",
         "kypros-tablet.html: &lt;nav&gt; шириной 80px слева, 260 вхождений; «New phrase», Nearby, Tables, Talks, Me.",
         stages, notes, "Живой экземпляр · 820", live, specs, css, live_w=340, top_note="переход 140 мс ease-out", H=980)

    # ---------------- laptop ----------------
    def litem(name, lab, st="normal", active=False):
        color = ACC if active else INACT
        tcol = TEXT
        bg = f"background: {SOFT};" if active else ""
        extra, add = "", ""
        if st == "pressed":
            extra = f"background: {SOLID}; box-shadow: {SH_PRESSED}; transform: scale(.96);"
        elif st == "focus":
            extra = FOCUS + ";"
        elif st == "hover":
            extra = f"background: {SOLID}; box-shadow: {SH_PANEL}; transform: translateY(-1px);"
        elif st == "disabled":
            color, tcol = LINE, MUTED
        ic = icon(name, 23, color)
        if st == "loading":
            bg = f"background: {SOFT};"
            ic = spinner(23, ACC, "rgba(182,91,59,.2)")
        if st == "error":
            add = f'<span style="margin-left: auto">{bang(18)}</span>'
        return (f'<span style="display: flex; align-items: center; gap: 14px; height: 50px; padding: 0 14px; border-radius: 16px; '
                f'font: 600 15px {F}; color: {tcol}; {bg}{extra}">{ic}{lab}{add}</span>')


    def side(inner):
        return (f'          <div style="width: 184px; box-sizing: border-box; border-radius: 24px; background: {PANEL}; box-shadow: {SH_PANEL}; '
                f'display: flex; flex-direction: column; gap: 4px; padding: 14px 10px">{inner}</div>')


    stages = []
    for i, s in enumerate(st):
        top = litem("nearby", "Лента", "normal", True)
        if i == 5:
            top, sub = litem("nearby", "Лента"), litem("tables", "Столы", "loading")
        elif i == 7:
            top, sub = litem("nearby", "Лента"), litem("talks", "Беседы", "normal", True)
        else:
            sub = litem("tables", "Столы", s)
        stages.append(side(top + sub))
    notes = [
        "Выбрана «Лента»: подложка акцент 14%, значок акцентом, подпись #2a2926.",
        "Нажатие: --shadow-pressed и scale(.96), как .btn:active в архиве.",
        "Кольцо 3px #2f62b8, отступ 3px, по строке 50px, радиус 16px.",
        "Мышь: сдвиг на 1px вверх, подложка #fbf8f3 и --shadow-panel.",
        "В архиве нет. Ближайший смысл: раздел недоступен, подпись #6f685d, aria-disabled.",
        "Раздел открывается: подложка выбранной, вместо значка кольцо 23px.",
        "Раздел не загрузился: знак «!» 18px в конце строки.",
        "«Беседы» без бесед: выбрана, счётчика нет. Пустоту рисует правая часть экрана.",
    ]
    items = "".join(
        f'<button type="button" class="litem"{" aria-current=\"page\"" if i == 0 else ""}>{icon(n, 23, ACC if i == 0 else INACT)}{lab}</button>'
        for i, (n, lab) in enumerate(TABS))
    live = f'''      <div class="live" style="height: 364px; border-radius: 28px; background: #ebe5da; box-sizing: border-box; padding: 16px; display: flex; gap: 16px">
        <nav aria-label="Разделы" style="width: 232px; flex: none; box-sizing: border-box; border-radius: 24px; background: {PANEL}; box-shadow: {SH_PANEL}; display: flex; flex-direction: column; gap: 4px; padding: 18px 14px">
          <button type="button" class="lcta">{icon("pen", 20, "#ffffff")}Новая фраза</button>
          {items}
          <span style="margin-top: auto; padding: 0 14px; font: 600 13px {F}; color: #6f685d">sosed</span>
        </nav>
        <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 12px">
          <div style="height: 44px; border-radius: 22px; background: {GLASS}; box-shadow: {SH_GLASS}"></div>
          <div style="flex: 1; border-radius: 24px; background: {PANEL}; box-shadow: {SH_PANEL}"></div>
        </div>
      </div>
      <p style="margin: 0; font: 500 12.5px/1.4 {F}; color: #6f685d">Верхнего меню в архиве нет: справа сверху строка места 44px и фильтры — это шапка (kit-header). Подпись выбранной в архиве акцентом (3,41:1 на подложке), здесь #2a2926; «sosed» без opacity .6. Выбранный фон #f0d9cd — из архива. Под белым текстом — ровный #b65b3b (4,62:1), рельеф только тенью --shadow-acc; архивный градиент --primary под белым текстом даёт около 4.2:1 — вопрос владельцу.</p>'''
    css = f""".litem{{display:flex;align-items:center;gap:14px;height:50px;padding:0 14px;border:0;margin:0;border-radius:16px;background:transparent;font:600 15px 'Golos Text',sans-serif;color:#2a2926;text-align:left;cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out,background-color 140ms ease-out}}
.litem[aria-current]{{background:{SOFT}}}
.litem:hover:not([aria-current]){{background:#fbf8f3;box-shadow:{SH_PANEL};transform:translateY(-1px)}}
.litem:active:not([aria-current]){{background:#fbf8f3;box-shadow:{SH_PRESSED};transform:scale(.96)}}
.litem:focus-visible{{{FOCUS}}}
.lcta{{height:52px;border:0;padding:0;margin:0 0 14px;border-radius:26px;background:{PRIMARY};box-shadow:{SH_ACC};display:flex;align-items:center;justify-content:center;gap:8px;font:600 15px 'Golos Text',sans-serif;color:#ffffff;cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out}}
.lcta:hover{{box-shadow:{SH_CHIP};transform:translateY(-1px)}}
.lcta:active{{box-shadow:{SH_PRESSED};transform:scale(.96)}}
.lcta:focus-visible{{{FOCUS}}}
"""
    specs = [("меню", "232px · радиус 24px · padding 18px 14px"),
             ("строка", "50px · padding 0 14px · радиус 16px"),
             ("новая фраза", "52px · радиус 26px · 600 15px")]
    page("kit-nav-laptop.dc.html", "Меню ноутбука",
         "kypros-laptop.html: &lt;nav&gt; шириной 232px слева, 260 вхождений; «New phrase», разделы с подписями, внизу «sosed».",
         stages, notes, "Живой экземпляр · 1440", live, specs, css, live_w=340, top_note="переход 140 мс ease-out", H=1100)
