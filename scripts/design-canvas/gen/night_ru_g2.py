"""nr-108..nr-262 (10 files). T-022.3. Loaded by night_ru with _P = {out, md, items}."""
import re, html
OUT = _P["out"]

_cache = {}
def icon(n, idx, size=22, color="#f4ecdf", sw="2.3", fill="none"):
    if n not in _cache:
        t = _P["items"][n].replace("\n", "")
        _cache[n] = [re.sub(r'^<svg[^>]*>', '', s)[:-6] for s in re.findall(r'<svg.*?</svg>', t)]
    inner = _cache[n][idx].replace('fill="var(--ifill,none)"', f'fill="{fill}"')
    inner = re.sub(r'<(path|circle|rect|ellipse|line|polyline)([^>]*)/>', r'<\1\2></\1>', inner)
    return (f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 48 48" fill="none" stroke="{color}" '
            f'stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round" style="flex: none; display: block; color: {color}">{inner}</svg>')

ACC, ONACC = "#e8835a", "#1d1e22"
TXT, MUT = "#f4ecdf", "#aab2ca"

CSS = """body{margin:0}
@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.rise{animation:rise 360ms cubic-bezier(.2,.7,.2,1) both;animation-delay:calc(var(--d,0) * 40ms)}
.scr{position:relative;width:390px;height:844px;overflow:hidden;box-sizing:border-box;font-family:'Golos Text',system-ui,sans-serif;color:#f4ecdf;background:radial-gradient(45% 28% at 82% 6%,rgba(255,243,208,.22),rgba(255,243,208,0) 70%),radial-gradient(70% 45% at 20% 100%,rgba(255,190,110,.12),rgba(255,190,110,0) 70%),#16203a}
.sbar{position:absolute;top:0;left:0;right:0;height:46px;display:flex;align-items:center;justify-content:space-between;padding:6px 30px 0;box-sizing:border-box;font:600 15px 'Golos Text',sans-serif;color:#f4ecdf;z-index:6}
.notch{position:absolute;left:50%;top:10px;width:110px;height:32px;margin-left:-55px;border-radius:16px;background:#111;z-index:9}
.body{position:absolute;left:14px;right:14px;top:56px;display:flex;flex-direction:column}
.panel{background:linear-gradient(155deg,#283659,#212d4b 55%,#1c2744);box-shadow:inset 1px 1px 0 rgba(170,190,240,.12),0 14px 28px -16px rgba(0,0,0,.7)}
.glass{background:linear-gradient(160deg,rgba(52,66,106,.72),rgba(30,42,72,.6));-webkit-backdrop-filter:blur(16px) saturate(140%);backdrop-filter:blur(16px) saturate(140%);box-shadow:inset 0 0 0 1px rgba(170,190,240,.18),0 8px 20px -10px rgba(0,0,0,.6)}
.acc{background:linear-gradient(145deg,#f09468,#e8835a 55%,#d4704a);color:#1d1e22}
:where(button.b){border:0;margin:0;font:inherit;color:inherit;background:none;cursor:pointer;text-align:inherit;-webkit-tap-highlight-color:transparent;transition:transform 120ms ease-out,box-shadow 120ms ease-out}
button.b:active{transform:scale(.97)}
button.b:focus-visible,.field:focus-visible{outline:3px solid #8fb2e8;outline-offset:3px}
.help{width:44px;height:44px;border-radius:50%;flex:none;display:grid;place-items:center;box-shadow:inset 0 0 0 1.4px color-mix(in srgb,#aab2ca 55%,transparent);font:600 19px 'Source Serif 4',serif;color:#aab2ca}
.round{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;flex:none}
.cta{min-height:56px;box-sizing:border-box;padding:10px 20px;border-radius:22px;display:flex;align-items:center;justify-content:center;gap:10px;font:600 17px/1.25 'Golos Text',sans-serif;text-align:center;white-space:normal;overflow-wrap:normal;hyphens:manual;max-width:460px;box-shadow:inset 1px 1px 0 rgba(255,255,255,.3),0 14px 26px -12px rgba(160,70,40,.8)}
.sec{font:700 11.5px/1.3 'Golos Text',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#aab2ca;padding:2px 6px 0}
.h1{margin:0;font:600 26px/1.22 'Source Serif 4',serif;letter-spacing:-.005em;color:#f4ecdf;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.t1{font:600 15px/1.3 'Golos Text',sans-serif;color:#f4ecdf}
.t2{font:500 12.5px/1.35 'Golos Text',sans-serif;color:#aab2ca}
.row{display:flex;align-items:center;gap:14px;min-height:56px;box-sizing:border-box;padding:8px 16px;border-radius:18px;width:100%}
.tile{box-sizing:border-box;border-radius:24px;padding:13px 16px 16px;display:flex;flex-direction:column;gap:8px;width:100%}
.t-top{display:flex;justify-content:space-between;align-items:flex-start;gap:6px;min-height:22px}
.t-dist{font:700 15px/1.3 'Golos Text',sans-serif;color:#f4ecdf}
.t-likes{display:inline-flex;align-items:center;gap:3px;font:600 13px 'Golos Text',sans-serif;color:#aab2ca;white-space:nowrap}
.t-mine{width:24px;height:24px;border-radius:50%;background:#e8835a;display:grid;place-items:center;flex:none}
.t-text{margin:0;font-family:'Source Serif 4',Georgia,serif;font-weight:500;line-height:1.22;letter-spacing:-.01em;color:#f4ecdf}
.chip{min-height:44px;box-sizing:border-box;padding:0 14px 0 11px;border-radius:22px;display:inline-flex;align-items:center;font:600 13.5px 'Golos Text',sans-serif;flex:none}
.chip.off{background:#212d4b;color:#f4ecdf;box-shadow:inset 0 0 0 1.2px rgba(255,255,255,.10)}
.chip.on{background:#e8835a;color:#1d1e22}
.nav{position:absolute;left:12px;right:12px;bottom:12px;height:60px;box-sizing:border-box;border-radius:24px;display:flex;align-items:center;padding:0 10px;z-index:5}
.ptab{flex:1;height:48px;border-radius:16px;display:grid;place-items:center;position:relative}
.ptab i{position:absolute;bottom:4px;width:4px;height:4px;border-radius:50%;background:#e8835a;display:block}
.fade{display:block;height:2px;border-radius:1px;background:rgba(255,255,255,.12);overflow:hidden}
.fade i{display:block;height:100%;background:#e8835a}
.note{box-sizing:border-box;border-radius:14px;background:#fbf8f3;box-shadow:inset 0 0 0 1.5px #b65b3b;padding:10px 12px;font:500 12px/1.35 'Golos Text',sans-serif;color:#2a2926}
.sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
@media (prefers-reduced-motion: reduce){.rise{animation:none}button.b{transition:none}}"""

FONTS = ('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@500;600;700'
         '&amp;family=Source+Serif+4:wght@500;600&amp;display=swap">')

def plural(n):
    if n % 10 == 1 and n % 100 != 11: return "строка"
    if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14: return "строки"
    return "строк"

def help_btn():
    return '<button type="button" class="b help" aria-label="Как устроен этот экран">?</button>'

def nav(active):
    tabs = [("feed", "Лента", 3), ("tables", "Столы", 4), ("talks", "Беседы", 5), ("me", "Я", 6)]
    out = []
    for key, label, idx in tabs:
        on = key == active
        col = ACC if on else "#8d877d"
        cur = ' aria-current="page"' if on else ''
        dot = '<i></i>' if on else ''
        out.append(f'<button type="button" class="b ptab" aria-label="{label}"{cur}>'
                   f'{icon("108", idx, 25, col, fill="rgba(232,131,90,.12)" if on else "none")}{dot}</button>')
    return f'<nav class="nav glass" aria-label="Разделы">{"".join(out)}</nav>'

def tile_fs(text):
    n = len(text)
    return "25px" if n <= 40 else ("21px" if n <= 100 else "18px")

def tile(dist, text, likes=None, liked=False, d=0):
    right = ""
    if liked:
        right = f'<span class="t-mine"><span class="sr">Вы отметили</span>{icon("108", 0, 14, ONACC)}</span>'
    elif likes:
        right = f'<span class="t-likes"><span class="sr">Отметили: </span>{icon("108", 0, 15, MUT)}{likes}</span>'
    return (f'<button type="button" class="b tile panel rise" style="--d: {d}"><span class="t-top"><span class="t-dist">{dist}</span>{right}</span>'
            f'<span class="t-text" style="display: block; font-size: {tile_fs(text)}">{text}</span></button>')

MD = _P["md"]

def md_count(screen):
    sec = open(MD, encoding="utf-8").read().split("## Наш текст / нет в приложении", 1)[1]
    return sum(1 for ln in sec.splitlines() if ln.startswith(f"| {screen} |") and [c.strip() for c in ln.strip().strip("|").split("|")][-1] == "наш текст")

def page(n, title, inner, ours, navkey=None, bottom=86):
    ours = md_count(n)
    note = f'наш текст: {ours} {plural(ours)} · наше: фокус'
    scroll = "; min-height: 0; overflow: auto" if n == "126" else ""
    navh = nav(navkey) if navkey else ''
    return f"""<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>{n} · {title} · ночь · по-русски</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
{FONTS}
<style>
{CSS}
</style>
</helmet>
<div style="display: flex; align-items: flex-start; gap: 24px; width: 774px">
<div class="scr">
<i class="notch" aria-hidden="true"></i>
<div class="sbar" aria-hidden="true"><span>9:41</span><span style="display: flex; gap: 6px; align-items: center"><i style="width: 17px; height: 10px; border-radius: 2px; background: #f4ecdf; opacity: .85; display: block"></i><i style="width: 24px; height: 11px; border-radius: 3px; box-shadow: inset 0 0 0 1.4px #f4ecdf; display: block"></i></span></div>
<main class="body" style="bottom: {bottom}px{scroll}">
{inner}
</main>
{navh}
</div>
<div class="notes" style="width: 360px; flex: none; box-sizing: border-box; display: flex; flex-direction: column; gap: 12px">
<div class="note" style="position: static; width: auto">{note}</div>
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":774,"height":844}}}}'>
class Component extends DCLogic {{
  renderVals() {{
    return {{}};
  }}
}}
</script>
</body>
</html>
"""

P = {}

# ---- 108 Беседы
def talk(name, dist, line, pct, unread, d):
    w = 600 if unread else 500
    c = TXT if unread else MUT
    dot = '<i style="width: 10px; height: 10px; border-radius: 50%; background: #e8835a; flex: none; display: block"></i>' if unread else ''
    return (f'<button type="button" class="b panel rise" style="--d: {d}; display: flex; align-items: center; gap: 12px; padding: 12px 16px; border-radius: 22px; width: 100%; box-sizing: border-box">'
            f'<span style="flex: 1; min-width: 0; display: block"><span style="display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap">'
            f'<span style="font: 600 15.5px/1.25 \'Golos Text\', sans-serif; color: #f4ecdf">{name}</span><span class="t2">{dist}</span></span>'
            f'<span style="display: block; font: {w} 14px/1.35 \'Golos Text\', sans-serif; color: {c}; margin-top: 2px">{line}</span>'
            f'<span class="fade" role="img" aria-label="гаснет" style="margin-top: 8px"><i style="width: {pct}%"></i></span></span>{dot}</button>')
offers = "".join(
    f'<button type="button" class="b chip rise {"acc" if i == 0 else "panel"}" style="--d: {i+1}; gap: 8px; padding: 0 16px 0 12px; font-size: 14.5px; color: {ONACC if i == 0 else TXT}">'
    f'{icon("108", i, 18, ONACC if i == 0 else TXT)}{nm}</button>'
    for i, nm in enumerate(["Элени", "Андреас", "Мария"]))
P["108"] = ("Беседы", f"""<div style="display: flex; flex-direction: column; gap: 10px; height: 100%">
<div style="display: flex; align-items: center; justify-content: space-between; min-height: 44px"><span></span>{help_btn()}</div>
<span class="sec">вы оба отметили · поздоровайтесь</span>
<div style="display: flex; gap: 8px; flex-wrap: wrap">{offers}</div>
<span class="sec">разговоры</span>
<div style="display: flex; flex-direction: column; gap: 8px">
{talk("Никос, 44", "120 м", "Ваш ход, сосед", 45, True, 4)}
{talk("София, 52", "200 м", "Спасибо за лимоны!", 20, False, 5)}
{talk("Петрос, 36", "600 м", "Коляска ваша, заходите в 6", 75, False, 6)}
{talk("Костас, 47", "300 м", "Мицос дома, всем спасибо!", 88, False, 7)}
</div></div>""", 16, "talks", 86)

# ---- 109 Беседы пусто
P["109"] = ("Беседы · пусто", f"""<div style="display: flex; flex-direction: column; gap: 10px; height: 100%">
<div style="display: flex; align-items: center; justify-content: space-between; min-height: 44px"><span></span>{help_btn()}</div>
<div style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 0 18px 20px">
<span class="panel rise" style="--d: 1; width: 84px; height: 84px; border-radius: 50%; display: grid; place-items: center">{icon("109", 0, 40, ACC, "1.84")}</span>
<h1 class="h1 rise" style="--d: 2; margin-top: 20px">Бесед пока нет</h1>
<p style="margin: 8px 0 0; font: 500 15px/1.45 'Golos Text', sans-serif; color: #aab2ca">Беседа открывается, когда фраза нравится вам обоим.<br>Она гаснет вместе с фразой.</p>
<button type="button" class="b cta acc rise" style="--d: 3; width: 100%; margin-top: 26px">{icon("109", 1, 22, ONACC)}Смотреть фразы рядом</button>
</div></div>""", 1, "talks", 86)

# ---- 125 / 126 Я
def hub(idx_src, n, idx, label, sub, d, dot=False):
    dt = '<i style="position: absolute; top: 12px; right: 12px; width: 9px; height: 9px; border-radius: 50%; background: #e8835a; display: block"></i>' if dot else ''
    return (f'<button type="button" class="b panel rise" style="--d: {d}; position: relative; border-radius: 20px; padding: 14px; display: flex; flex-direction: column; gap: 12px; min-height: 96px; box-sizing: border-box">{dt}'
            f'{icon(n, idx, 28, TXT, "2.63")}<span style="display: flex; flex-direction: column; line-height: 1.25; min-width: 0">'
            f'<span style="font: 600 13.5px/1.25 \'Golos Text\', sans-serif; color: #f4ecdf; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; hyphens: manual">{label}</span>'
            f'<span class="t2" style="display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{sub}</span></span></button>')

def me(n, restrict):
    o = 2 if restrict else 0  # icon offset in archive list
    ban = ""
    if restrict:
        ban = (f'<button type="button" class="b rise" style="--d: 1; display: flex; align-items: center; gap: 12px; padding: 12px 12px 12px 16px; border-radius: 18px; background: #4a3236; width: 100%; box-sizing: border-box">'
               f'{icon(n, 1, 22, ACC)}<span style="flex: 1; line-height: 1.3; min-width: 0"><span style="display: block; font: 600 14.5px/1.3 \'Golos Text\', sans-serif; color: #f4ecdf">Нельзя публиковать фразы до пятницы</span>'
               f'<span style="display: block; font: 500 12.5px/1.35 \'Golos Text\', sans-serif; color: #aab2ca">Фраза нарушила правила. Посмотреть почему</span></span>{icon(n, 2, 18, ACC)}</button>')
    hubs = "".join([
        hub(0, n, 1 + o, "Кого я вижу", "18–60", 2),
        hub(0, n, 2 + o, "Вид", "Известняк", 3),
        hub(0, n, 3 + o, "Безопас&shy;ность", "&nbsp;", 4, True),
        hub(0, n, 4 + o, "Отойти", "&nbsp;", 5),
        hub(0, n, 5 + o, "Документы", "Условия v3", 6, True),
        hub(0, n, 6 + o, "Ограни&shy;чения", "активных: 1" if restrict else "&nbsp;", 7),
    ])
    return f"""<div style="display: flex; flex-direction: column; gap: 10px; height: 100%">
<div style="display: flex; align-items: center; gap: 12px; min-height: 56px; padding: 0 4px">
<div style="flex: 1; min-width: 0"><h1 class="h1">Элени, 34</h1><span style="display: block; font: 500 13px/1.3 'Golos Text', sans-serif; color: #aab2ca">Молос · в sosed с мая</span></div>
{help_btn()}
<button type="button" class="b round glass" aria-label="Изменить">{icon(n, 0, 23, TXT)}</button>
</div>
{ban}
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px">{hubs}</div>
<div style="display: flex; flex-direction: column; gap: 8px">
<span class="sec">вы сейчас</span>
{tile("здесь", "Нарды вечером в кафенио?", likes=2)}
<button type="button" class="b panel rise" style="--d: 3; display: flex; align-items: center; gap: 14px; min-height: 72px; padding: 0 14px; border-radius: 22px; width: 100%; box-sizing: border-box">
<span style="width: 46px; height: 46px; border-radius: 50%; background: rgba(255,255,255,.10); box-shadow: inset 0 0 0 1px rgba(255,255,255,.10); display: grid; place-items: center; flex: none">{icon(n, 8 + o, 26, TXT)}</span>
<span style="flex: 1; min-width: 0; line-height: 1.3"><span style="display: block; font: 600 16px/1.3 'Golos Text', sans-serif; color: #f4ecdf">Нарды · ваш стол</span><span style="display: block; font: 500 13px/1.3 'Golos Text', sans-serif; color: #aab2ca">ждём · 1 из 2</span></span>
<span style="display: flex; gap: 4px"><i style="width: 8px; height: 8px; border-radius: 50%; background: #e8835a; display: block"></i><i style="width: 8px; height: 8px; border-radius: 50%; box-shadow: inset 0 0 0 1.6px #aab2ca; display: block"></i></span>
</button>
</div>
<p class="rise" style="--d: 10; margin: auto 0 0; text-align: center; font: 500 13px/1.5 'Golos Text', sans-serif; color: #aab2ca">Соседи видят ваше имя и возраст, только когда симпатия взаимна.</p>
</div>"""
P["125"] = ("Я", me("125", False), 12, "me", 86)
P["126"] = ("Я · есть ограничение", me("126", True), 15, "me", 86)

# ---- 148 / 149 Кабинет
def cab_head(n):
    return (f'<div style="display: flex; align-items: center; gap: 12px; min-height: 52px">'
            f'<span class="acc" style="width: 48px; height: 48px; border-radius: 50%; display: grid; place-items: center; flex: none">{icon(n, 0, 24, ONACC)}</span>'
            f'<div style="flex: 1; min-width: 0; line-height: 1.25"><span style="display: block; font: 600 16.5px/1.25 \'Golos Text\', sans-serif; color: #f4ecdf">sosed для заведений</span>'
            f'<span class="t2" style="display: block">предложения для людей рядом</span></div></div>')
P["148"] = ("Кабинет · вход", f"""<div style="display: flex; flex-direction: column; gap: 12px; height: 100%">
{cab_head("148")}
<h1 class="h1" style="margin-top: 10px; font-size: 28px">Вход</h1>
<label class="panel rise" style="--d: 1; display: flex; align-items: center; gap: 12px; min-height: 60px; padding: 0 18px; border-radius: 18px; box-shadow: inset 0 0 0 1.6px #e8835a">{icon("148", 1, 20, MUT)}<input class="field" type="email" value="kalinda.cafe@gmail.com" aria-labelledby="nr148how" style="flex: 1; min-width: 0; min-height: 44px; border: 0; background: transparent; font: 500 16px 'Golos Text', sans-serif; color: #f4ecdf; caret-color: #e8835a; border-radius: 8px"></label>
<div style="display: flex; flex-direction: column; gap: 8px">
<div class="row panel rise" style="--d: 2">{icon("148", 2, 22, TXT)}<div style="flex: 1; min-width: 0; line-height: 1.3"><span id="nr148how" class="t1" style="display: block">Пришлём ссылку для входа на почту</span><span class="t2" style="display: block">без паролей</span></div></div>
<div class="row panel rise" style="--d: 3">{icon("148", 3, 22, TXT)}<div style="flex: 1; min-width: 0; line-height: 1.3"><span class="t1" style="display: block">Для кафе, баров, магазинов и студий</span></div></div>
</div>
<div style="margin-top: auto; display: flex; flex-direction: column; gap: 12px">
<p class="rise" style="--d: 4; margin: 0; text-align: center; font: 500 13px/1.5 'Golos Text', sans-serif; color: #aab2ca">Ссылка работает на любом устройстве 15 минут.</p>
<button type="button" class="b cta acc rise" style="--d: 5; min-height: 58px">{icon("148", 4, 22, ONACC)}Прислать ссылку</button>
</div></div>""", 3, None, 22)

P["149"] = ("Кабинет · письмо отправлено", f"""<div style="display: flex; flex-direction: column; gap: 16px; height: 100%">
{cab_head("149")}
<div style="margin: auto 0; display: flex; flex-direction: column; align-items: center; gap: 14px; text-align: center; padding: 0 10px">
<span class="acc rise" style="--d: 0; width: 112px; height: 112px; border-radius: 50%; box-shadow: 0 18px 34px -16px rgba(160,70,40,.8); display: grid; place-items: center">{icon("149", 1, 51, ONACC, "1.44")}</span>
<h1 class="h1" style="font-size: 28px">Проверьте почту</h1>
<p style="margin: 0; font: 500 15px/1.45 'Golos Text', sans-serif; color: #aab2ca; overflow-wrap: anywhere">Мы отправили ссылку на kalinda.cafe@gmail.com.<br>Она работает 15 минут.</p>
</div>
<button type="button" class="b panel" aria-disabled="true" style="min-height: 58px; border-radius: 22px; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 8px 20px; font: 600 16px/1.3 'Golos Text', sans-serif; color: #aab2ca; text-align: center; cursor: default">{icon("149", 2, 20, MUT)}Отправить ещё раз через 0:45</button>
</div>""", 5, None, 22)

# ---- 160 Точки · начало
P["160"] = ("Точки · начало партии", f"""<div style="display: flex; flex-direction: column; gap: 12px; height: 100%">
<div style="display: flex; align-items: center; gap: 12px; min-height: 48px">
<button type="button" class="b round glass" aria-label="Назад">{icon("160", 0, 23, TXT)}</button>
<h2 style="margin: 0; flex: 1; min-width: 0; font: 600 20px/1.22 'Source Serif 4', serif; color: #f4ecdf; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden">Точки · стол</h2>
<span style="display: flex; gap: 8px; align-items: center">{help_btn()}<button type="button" class="b round glass" aria-label="Ещё">{icon("160", 1, 23, TXT)}</button></span>
</div>
<h1 class="h1">Все места заняты</h1>
<div class="rise" style="--d: 1; display: flex; align-items: stretch; gap: 8px">
<div class="acc" style="flex: 1; min-width: 0; border-radius: 20px; padding: 14px 10px; text-align: center"><p style="margin: 0; font: 600 22px/1.22 'Source Serif 4', serif; color: #1d1e22">Вы</p><span style="font: 600 12px/1.25 'Golos Text', sans-serif; color: #1d1e22">готов</span></div>
<div class="panel" style="flex: 1; min-width: 0; border-radius: 20px; padding: 14px 10px; text-align: center"><p style="margin: 0; font: 600 22px/1.22 'Source Serif 4', serif; color: #f4ecdf">Никос, 44</p><span style="font: 500 12px/1.25 'Golos Text', sans-serif; color: #aab2ca">собирается</span></div>
</div>
<div class="panel rise" style="--d: 2; display: flex; align-items: center; gap: 12px; padding: 14px 16px; border-radius: 20px">{icon("160", 2, 26, ACC, "2.83")}<div style="line-height: 1.3"><span style="display: block; font: 600 15.5px/1.3 'Golos Text', sans-serif; color: #f4ecdf">Вы начинаете</span><span class="t2" style="display: block">выбрано случайно</span></div></div>
<div style="display: flex; flex-direction: column; gap: 8px">
<div class="row panel rise" style="--d: 3">{icon("160", 3, 22, TXT)}<span class="t1" style="flex: 1; min-width: 0">Точки · 5×5</span></div>
<div class="row panel rise" style="--d: 4">{icon("160", 4, 22, TXT)}<span class="t1" style="flex: 1; min-width: 0">1 мин на ход</span></div>
<button type="button" class="b row panel rise" style="--d: 5">{icon("160", 5, 22, TXT)}<span class="t1" style="flex: 1; min-width: 0">Правила</span>{icon("160", 6, 16, TXT)}</button>
</div>
<div style="margin-top: auto; display: flex; flex-direction: column; gap: 10px">
<p class="rise" style="--d: 4; margin: 0; text-align: center; font: 500 13px/1.5 'Golos Text', sans-serif; color: #aab2ca">Начнётся само через 10 с</p>
<div style="display: flex; gap: 10px; align-items: center">
<button type="button" class="b panel" aria-label="Выйти" style="width: 58px; height: 58px; border-radius: 50%; display: grid; place-items: center; flex: none">{icon("160", 7, 28, TXT)}</button>
<button type="button" class="b cta acc rise" style="--d: 6; flex: 1; min-width: 0; min-height: 58px">{icon("160", 8, 22, ONACC)}Готов</button>
</div></div></div>""", 7, None, 22)

# ---- 161 Точки · правила
def rule(i, head, text, d):
    return (f'<div class="panel rise" style="--d: {d}; display: flex; gap: 14px; padding: 12px 14px; border-radius: 18px">'
            f'<span style="width: 30px; height: 30px; border-radius: 50%; background: #16203a; color: #e8835a; font: 700 14px/30px \'Golos Text\', sans-serif; text-align: center; flex: none">{i}</span>'
            f'<div style="line-height: 1.35"><span class="t1" style="display: block">{head}</span><span style="display: block; font: 500 13.5px/1.35 \'Golos Text\', sans-serif; color: #aab2ca">{text}</span></div></div>')
sizes = "".join(
    f'<button type="button" class="b chip {"on" if i == 0 else "off"}" aria-pressed="{"true" if i == 0 else "false"}" style="flex: 1 1 auto; justify-content: center">{s}</button>'
    for i, s in enumerate(["5×5", "7×7", "9×9"]))
P["161"] = ("Точки · правила", f"""<div style="display: flex; flex-direction: column; gap: 10px; height: 100%">
<div style="display: flex; align-items: center; gap: 12px; min-height: 48px">
<button type="button" class="b round glass" aria-label="Закрыть">{icon("161", 0, 23, TXT)}</button>
<h1 class="h1" style="flex: 1; min-width: 0; font-size: 24px">Правила точек</h1>
{help_btn()}
</div>
<div class="rise" style="--d: 0; display: flex; flex-wrap: wrap; gap: 6px">{sizes}</div>
{rule(1, "Проводите линии", "По очереди соединяйте две соседние точки.", 1)}
{rule(2, "Закройте клетку", "Четвёртая сторона делает клетку вашей.", 2)}
{rule(3, "Ходите ещё", "Закрытая клетка даёт ещё одну линию.", 3)}
{rule(4, "Победа", "Больше всех клеток, когда поле заполнено.", 4)}
<div style="margin-top: auto">
<button type="button" class="b row panel rise" style="--d: 7">{icon("161", 1, 22, TXT)}<span class="t1" style="flex: 1; min-width: 0">Полные правила с картинками</span>{icon("161", 2, 16, TXT)}</button>
</div></div>""", 10, None, 22)

# ---- 261 / 262 лента
def feed_head(n):
    return (f'<div style="display: flex; gap: 8px; align-items: center">'
            f'<button type="button" class="b glass" style="flex: 1; min-width: 0; min-height: 44px; padding: 0 16px; border-radius: 22px; display: flex; align-items: center; gap: 8px">{icon(n, 0, 18, TXT)}'
            f'<span style="font: 600 14px \'Golos Text\', sans-serif; color: #f4ecdf">Молос</span><span style="font: 500 14px \'Golos Text\', sans-serif; color: #aab2ca">· 1 км</span></button>'
            f'<button type="button" class="b glass" aria-label="Лайкнутое" style="width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; flex: none">{icon(n, 1, 21, TXT)}</button>'
            f'{help_btn()}</div>'
            f'<div style="display: flex; gap: 6px; flex-wrap: wrap">'
            + "".join(f'<button type="button" class="b chip {"on" if i == 0 else "off"}" aria-pressed="{"true" if i == 0 else "false"}">{k}</button>'
                      for i, k in enumerate(["Все", "Соседи", "Занятия", "Вещи"]))
            + '</div>')

ad = ('<article class="tile" style="border: 1.6px dashed color-mix(in srgb,#e8835a 60%,transparent); background: #1c2744">'
      '<div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap"><span style="font: 700 12px/1.25 \'Golos Text\', sans-serif; color: #e8835a">Реклама</span>'
      '<span style="font: 500 11.5px/1.25 \'Golos Text\', sans-serif; color: #aab2ca">место под рекламу</span></div>'
      '<p class="t-text" style="font-size: 19px">Свежий хлеб до девяти в Pane &amp; Co, 300 м</p>'
      '<span style="font: 500 11.5px/1.3 \'Golos Text\', sans-serif; color: #aab2ca">в ленте, размером с фразу</span></article>')
col1 = "".join([
    tile("350 м", "Купаться в 7? Возьмите очки.", likes=2, d=0),
    tile("450 м", "Нарды вечером?", likes=3, d=2),
    ad,
    tile("600 м", "Отдам коляску в хорошем состоянии. Заберите сегодня.", d=4),
    tile("300 м", "Пропал серый кот у Молоса. Отзывается на Мицоса.", likes=6, d=6),
])
col2 = "".join([
    tile("120 м", "С нашего дерева слишком много лимонов. Берите, они на скамейке у двери.", liked=True, d=1),
    tile("80 м", "Воду отключили до 3? Кто знает почему?", likes=1, d=3),
    tile("200 м", "Пекарня ещё тёплая", likes=4, d=5),
    tile("150 м", "Гуляем с собакой в 8?", d=7),
])
P["261"] = ("Реклама · в ленте", f"""<div style="display: flex; flex-direction: column; gap: 12px; height: 100%">
{feed_head("261")}
<div style="flex: 1; min-height: 0; overflow: hidden; margin: 0 -14px; padding: 2px 14px 0">
<div style="display: flex; gap: 12px; align-items: flex-start">
<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 12px">{col1}</div>
<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 12px">{col2}</div>
</div></div></div>
<button type="button" class="b acc" aria-label="Написать фразу" style="position: absolute; right: 6px; bottom: 88px; width: 60px; height: 60px; border-radius: 50%; display: grid; place-items: center; z-index: 6; box-shadow: inset 1px 1px 0 rgba(255,255,255,.3),0 12px 22px -8px rgba(160,70,40,.7)">{icon("261", 8, 26, ONACC)}</button>""",
    25, "feed", 0)

P["262"] = ("Реклама · пустая лента", f"""<div style="display: flex; flex-direction: column; gap: 12px; height: 100%">
{feed_head("262")}
<div style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 0 18px 70px">
<span class="panel rise" style="--d: 1; width: 84px; height: 84px; border-radius: 50%; display: grid; place-items: center">{icon("262", 2, 40, ACC, "1.84")}</span>
<h1 class="h1 rise" style="--d: 2; margin-top: 20px">Здесь тихо</h1>
<p style="margin: 8px 0 0; font: 500 15px/1.45 'Golos Text', sans-serif; color: #aab2ca">Сейчас в радиусе 1 км нет фраз.<br>Ваша может стать первой.</p>
<div style="width: 100%; margin-top: 26px; display: flex; flex-direction: column; gap: 10px">
<button type="button" class="b cta acc rise" style="--d: 3">{icon("262", 3, 22, ONACC)}Сказать первую фразу</button>
<button type="button" class="b panel rise" style="--d: 4; min-height: 52px; border-radius: 22px; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 8px 20px; font: 600 15px/1.3 'Golos Text', sans-serif; color: #f4ecdf">{icon("262", 4, 20, TXT)}Смотреть дальше · 3 км</button>
<div class="rise" style="--d: 5; margin-top: 18px; width: 100%; min-height: 100px; box-sizing: border-box; border-radius: 18px; border: 1.6px dashed color-mix(in srgb,#e8835a 60%,transparent); background: #16203a; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; padding: 8px">
<span style="font: 700 11px/1.3 'Golos Text', sans-serif; letter-spacing: .08em; text-transform: uppercase; color: #e8835a">Место под рекламу</span>
<span style="font: 600 12.5px/1.3 'Golos Text', sans-serif; color: #f4ecdf">тихая лента</span>
<span style="font: 500 11.5px/1.3 'Golos Text', sans-serif; color: #aab2ca">320×100</span>
</div></div></div></div>""", 6, "feed", 86)

for n, (title, inner, ours, navkey, bottom) in P.items():
    open(f"{OUT}/nr-{n}.dc.html", "w", encoding="utf-8").write(page(n, title, inner, ours, navkey, bottom))
