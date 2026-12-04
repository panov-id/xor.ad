"""nr-001..080 (8 files). T-022.3. Loaded by night_ru with _P = {out, md, items}."""
import re, html
from pathlib import Path
OUT = _P["out"]

def svgs(n):
    t = _P["items"][n]
    return [m.group(0) for m in re.finditer(r'<svg.*?</svg>', t, flags=re.S)]

SV = {n: svgs(n) for n in ['01', '02', '17', '18', '31', '32', '79', '80']}

def ic(n, i, recolor=None, size=None):
    s = SV[n][i]
    s = s.replace('--ifill:none;', '').replace('fill="var(--ifill,none)"', 'fill="none"')
    s = re.sub(r'--ifill:[^;"]*;?', '', s)
    s = s.replace('var(--ifill,none)', 'none')
    if recolor:
        for a, b in recolor.items():
            s = s.replace(a, b)
    if size:
        s = re.sub(r'width="\d+" height="\d+"', f'width="{size}" height="{size}"', s, count=1)
    if 'aria-hidden' not in s:
        s = s.replace('<svg ', '<svg aria-hidden="true" ', 1)
    s = s.replace('/>', '></path>') if False else s
    return s

ON = '#1d1e22'
SAMPLE128 = 'Лимонов слишком много — берите Лимонов слишком много — берите Лимонов слишком много — берите Лимонов слишком много — берите Лимо'
NAME24 = 'Лимонов слишком много — '
assert len(SAMPLE128) == 128 and len(NAME24) == 24

CSS = """body{margin:0}
@keyframes rise{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}
@keyframes caret{50%{opacity:0}}
.rise{animation:rise .7s cubic-bezier(.2,.8,.2,1) both}
.scr{position:relative;width:390px;height:844px;overflow:hidden;box-sizing:border-box;background:radial-gradient(45% 28% at 82% 6%,rgba(255,243,208,.10),rgba(255,243,208,0) 70%),radial-gradient(70% 45% at 20% 100%,rgba(255,190,110,.06),rgba(255,190,110,0) 70%),#16203a;font-family:'Golos Text',system-ui,sans-serif;color:#f4ecdf}
.sb{position:absolute;top:0;left:0;right:0;height:46px;display:flex;align-items:center;justify-content:space-between;padding:6px 26px 0;box-sizing:border-box;font:600 15px 'Golos Text',sans-serif;color:#f4ecdf;z-index:8}
.note{box-sizing:border-box;border-radius:14px;background:#fbf8f3;box-shadow:inset 0 0 0 1.5px #b65b3b;padding:10px 12px;font:500 12px/1.35 'Golos Text',sans-serif;color:#2a2926}
.pnl{background:linear-gradient(155deg,#283659,#212d4b 55%,#1c2744);box-shadow:inset 1px 1px 0 rgba(170,190,240,.12),0 14px 28px -16px rgba(0,0,0,.7)}
.glass{background:linear-gradient(160deg,rgba(52,66,106,.72),rgba(30,42,72,.6));-webkit-backdrop-filter:blur(16px) saturate(140%);backdrop-filter:blur(16px) saturate(140%);box-shadow:inset 0 0 0 1px rgba(170,190,240,.18),0 8px 20px -10px rgba(0,0,0,.6)}
.b{border:0;margin:0;padding:0;font:inherit;color:inherit;background:none;cursor:pointer;transition:transform 120ms ease-out,box-shadow 120ms ease-out}
.b:active{transform:scale(.96)}
.b:focus-visible,a:focus-visible{outline:3px solid #8fb2e8;outline-offset:3px}
.rnd{width:46px;height:46px;min-width:44px;border-radius:50%;display:grid;place-items:center;flex:none}
.r44{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;flex:none}
.help{font:600 19px 'Source Serif 4',serif;color:#aab2ca}
.cta{min-height:58px;box-sizing:border-box;padding:10px 18px;border-radius:22px;display:flex;align-items:center;justify-content:center;gap:10px;font:600 17px/1.25 'Golos Text',sans-serif;color:#1d1e22;background:linear-gradient(145deg,#f09468,#e8835a 55%,#d4704a);box-shadow:inset 1px 1px 0 rgba(255,255,255,.3),0 14px 26px -12px rgba(160,70,40,.8);flex:1;min-width:0;text-align:center;white-space:normal;overflow-wrap:normal;hyphens:manual;max-width:460px}
.cta[disabled]{color:#aab2ca;background:transparent;box-shadow:inset 0 0 0 1.5px #5a5a62;cursor:default}
.h1{margin:0;font:600 30px/1.22 'Source Serif 4',Georgia,serif;letter-spacing:-.005em;color:#f4ecdf;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden}
.sub{font:500 15px/1.45 'Golos Text',sans-serif;color:#aab2ca;display:block;margin-top:8px}
.dots{display:flex;gap:5px}.dots i{display:block;height:6px;border-radius:3px;width:8px;background:#aab2ca;opacity:.35}.dots i.on{width:22px;background:#e8835a;opacity:1}.dots i.done{background:#e8835a;opacity:1}
.skip{min-height:44px;min-width:44px;display:inline-flex;align-items:center;justify-content:flex-end;font:600 14px 'Golos Text',sans-serif;color:#f4ecdf;text-decoration:underline;text-underline-offset:3px}
.lnk{min-height:44px;display:inline-flex;align-items:center;color:#aab2ca;text-decoration:underline;text-underline-offset:3px}
.tile{position:relative;box-sizing:border-box;border-radius:24px;padding:13px 16px 16px;display:flex;flex-direction:column;gap:8px;text-align:left;color:#f4ecdf;width:100%}
.t-top{display:flex;justify-content:space-between;align-items:flex-start;gap:6px;min-height:22px}
.t-dist{font:700 15px/1.3 'Golos Text',sans-serif;color:#f4ecdf}
.t-likes{display:inline-flex;align-items:center;gap:3px;font:600 13px 'Golos Text',sans-serif;color:#aab2ca;white-space:nowrap}
.t-mine{width:24px;height:24px;border-radius:50%;background:#e8835a;display:grid;place-items:center;flex:none}
.t-text{display:block;margin:0;font-family:'Source Serif 4',Georgia,serif;font-weight:500;line-height:1.22;letter-spacing:-.01em;color:#f4ecdf}
.sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.chips{display:flex;gap:6px;flex-wrap:nowrap;overflow:hidden;flex:none}
.chip{min-height:44px;padding:0 15px;border-radius:22px;display:inline-flex;align-items:center;font:600 13px 'Golos Text',sans-serif;flex:none;background:#212d4b;color:#f4ecdf}
.chip.on{background:#e8835a;color:#1d1e22}
.chip.ic{width:44px;padding:0;justify-content:center}
.pill{flex:1;min-width:0;min-height:44px;padding:0 16px;border-radius:22px;display:flex;align-items:center;gap:8px}
.pill b{font:600 14px 'Golos Text',sans-serif;color:#f4ecdf}.pill span{font:500 14px 'Golos Text',sans-serif;color:#aab2ca}
.fab{position:absolute;right:20px;bottom:88px;width:60px;height:60px;border-radius:50%;display:grid;place-items:center;z-index:6;background:linear-gradient(145deg,#f09468,#e8835a 55%,#d4704a);box-shadow:inset 1px 1px 0 rgba(255,255,255,.3),0 12px 22px -8px rgba(160,70,40,.7)}
nav.tabs{position:absolute;left:12px;right:12px;bottom:12px;height:60px;box-sizing:border-box;border-radius:24px;display:flex;align-items:center;padding:0 10px;z-index:5}
.ptab{flex:1;height:48px;border:0;padding:0;margin:0;border-radius:16px;background:transparent;display:grid;place-items:center;position:relative;cursor:pointer;transition:transform 140ms ease-out,background-color 140ms ease-out}
.ptab:hover{background:rgba(255,255,255,.06)}
.ptab:active{transform:scale(.96)}
.ptab:focus-visible{outline:3px solid #8fb2e8;outline-offset:3px}
.ptab i{position:absolute;bottom:4px;width:4px;height:4px;border-radius:50%;background:#e8835a;display:block}
.sec{font:700 11.5px/1.3 'Golos Text',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#aab2ca;padding:2px 6px 0}
.row{display:flex;align-items:center;gap:14px;min-height:72px;box-sizing:border-box;padding:12px 14px;border-radius:22px}
.row .ico{width:46px;height:46px;border-radius:50%;background:rgba(255,255,255,.10);display:grid;place-items:center;flex:none}
.row .txt{flex:1;min-width:0;line-height:1.3;display:flex;flex-direction:column;gap:2px}
.row .ttl{font:600 16px/1.25 'Golos Text',sans-serif;color:#f4ecdf;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden;hyphens:auto}
.row .cap{display:block;font:500 13px/1.3 'Golos Text',sans-serif;color:#aab2ca;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row .side{display:flex;flex-direction:column;align-items:flex-end;gap:7px;flex:none}
.seats{display:flex;gap:4px}.seats i{display:block;width:8px;height:8px;border-radius:50%;box-shadow:inset 0 0 0 1.4px #aab2ca}.seats i.on{background:#e8835a;box-shadow:none}
.sit{min-height:44px;padding:0 16px;border-radius:22px;background:#3a2830;display:grid;place-items:center;font:600 13.5px 'Golos Text',sans-serif;color:#e8835a}
.mine{display:flex;align-items:center;gap:14px;min-height:76px;box-sizing:border-box;padding:12px 16px;border-radius:24px;background:linear-gradient(145deg,#f09468,#e8835a 55%,#d4704a);box-shadow:inset 1px 1px 0 rgba(255,255,255,.3),0 14px 26px -12px rgba(160,70,40,.8);text-align:left;width:100%}
.mine .ico{width:46px;height:46px;border-radius:50%;background:rgba(255,255,255,.92);display:grid;place-items:center;flex:none}
.mine .ttl{font:600 17px/1.25 'Golos Text',sans-serif;color:#1d1e22;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden;hyphens:auto}
.mine .cap{display:block;font:500 13px/1.3 'Golos Text',sans-serif;color:#1d1e22;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.newt{flex:1;aspect-ratio:1;max-height:84px;border-radius:20px;display:grid;place-items:center}
.fl{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;display:grid;place-items:center;opacity:.55}
.fld{width:100%;min-height:58px;box-sizing:border-box;border-radius:18px;display:flex;align-items:center;gap:10px;padding:8px 16px}
.lab{font:600 12.5px 'Golos Text',sans-serif;color:#aab2ca;padding-left:4px}
.caret{display:inline-block;width:2px;height:24px;background:#e8835a;animation:caret 1s steps(1) infinite;flex:none}
.bub{max-width:80%;padding:10px 14px;font:500 14px/1.35 'Golos Text',sans-serif;border-radius:18px;box-sizing:border-box}
@media (prefers-reduced-motion: reduce){.rise,.caret{animation:none}.b,.ptab{transition:none}}
"""

MD = _P["md"]

def md_count(screen):
    sec = open(MD, encoding='utf-8').read().split('## Наш текст / нет в приложении', 1)[1]
    return sum(1 for ln in sec.splitlines() if ln.startswith(f'| {screen} |') and [c.strip() for c in ln.strip().strip('|').split('|')][-1] == 'наш текст')

def status_text(screen, body):
    n = md_count(screen)
    ours = (['фон кнопок #3a2830 (архив #4a3236 — 4,35:1)'] if 'class="b sit"' in body else []) + ['фокус']
    word = 'строка' if n % 10 == 1 and n % 100 != 11 else ('строки' if n % 10 in (2, 3, 4) and n % 100 not in (12, 13, 14) else 'строк')
    return f'наш текст: {n} {word} · наше: {", ".join(ours)}'

def status(screen, body):
    return '<div class="sb"><span>9:41</span></div>'

NAVSVG = {
 'Лента': '<circle cx="24" cy="24" r="6" fill="none"></circle><path d="M24 6A18 18 0 0 1 42 24M6 24A18 18 0 0 1 24 6"></path><path d="M42 24A18 18 0 0 1 24 42M24 42A18 18 0 0 1 6 24"></path>',
 'Столы': '<rect x="7" y="7" width="34" height="34" rx="9" fill="none"></rect><circle cx="16" cy="16" r="3" fill="currentColor" stroke="none"></circle><circle cx="32" cy="16" r="3" fill="currentColor" stroke="none"></circle><circle cx="24" cy="24" r="3" fill="currentColor" stroke="none"></circle><circle cx="16" cy="32" r="3" fill="currentColor" stroke="none"></circle><circle cx="32" cy="32" r="3" fill="currentColor" stroke="none"></circle>',
 'Беседы': '<path d="M7 10H33V28H17L9 35V28H7Z" fill="none"></path><path d="M33 17H41V34H39V40L32 34H22V28"></path>',
 'Я': '<circle cx="24" cy="16" r="8" fill="none"></circle><path d="M9 41C10 32 17 28 24 28S38 32 39 41"></path>',
}

def nav(active):
    out = '<nav class="tabs glass" aria-label="Разделы">'
    for k, p in NAVSVG.items():
        c = '#e8835a' if k == active else '#aab2ca'
        cur = ' aria-current="page"' if k == active else ''
        dot = '<i></i>' if k == active else ''
        out += (f'<button type="button" class="ptab" aria-label="{k}"{cur}><svg aria-hidden="true" width="25" height="25" viewBox="0 0 48 48" fill="none" stroke="{c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="flex:none;display:block;color:{c}">{p}</svg>{dot}</button>')
    return out + '</nav>'

HEART15 = None

def likes_icon():
    return ic('17', 0)

def fs(text):
    n = len(text)
    return 25 if n <= 40 else (21 if n <= 100 else 18)

def tile(dist, text, likes=None, mine=False, extra_style='', size=None, cls='pnl'):
    top = f'<span class="t-top"><span class="t-dist">{dist}</span>'
    if mine:
        top += '<span class="t-mine"><span class="sr">вы отметили</span>' + ic('31', 5, {'#fff': ON}) + '</span>'
    elif likes:
        top += f'<span class="t-likes"><span class="sr">Отметили: </span>{likes_icon()}{likes}</span>'
    top += '</span>'
    f = size or fs(text)
    return (f'<button type="button" class="b tile {cls} rise" style="{extra_style}">{top}'
            f'<span class="t-text" style="font-size:{f}px">{text}</span></button>')

def page(n, title, body, our):
    return f'''<!doctype html>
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
{CSS}</style>
</helmet>
<div style="display:flex;align-items:flex-start;gap:24px;width:774px">
<div class="scr">
{status(n, body)}
{body}
</div>
<div class="notes" style="width:360px;flex:none;box-sizing:border-box;display:flex;flex-direction:column;gap:12px">
<div class="note" style="position:static;width:auto">{status_text(n, body)}</div>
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
'''

def header_places(right_buttons):
    return ('<div style="display:flex;gap:8px;align-items:center">'
            '<button type="button" class="b pill glass">' + ic('31', 0) + '<b>Молос</b><span>· 1 км</span></button>'
            + right_buttons +
            '<button type="button" class="b r44 glass help" aria-label="Как устроен этот экран">?</button></div>')

FILES = {}

# ---------- 001
our = ['sosed', 'v 1.0.3', 'Поделиться sosed']
pos = [(13, 10), (74, 10), (16, 27), (80, 25), (13, 46), (84, 44), (13, 63), (82, 61), (30, 10), (56, 10), (36, 70), (60, 69)]
fl = ''.join(f'<span class="fl" style="left:{x}%;top:{y}%">{ic("01", i + 1)}</span>' for i, (x, y) in enumerate(pos))
body = f'''<div style="position:absolute;left:14px;right:14px;top:52px;bottom:22px;display:flex;flex-direction:column;gap:14px">
<section class="pnl rise" style="position:relative;flex:1;min-height:0;border-radius:24px;padding:34px 20px 110px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px">
{fl}
<div style="position:relative;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center">
{ic("01", 0)}
<p style="margin:0;font:600 46px/1.22 'Source Serif 4',serif;color:#f4ecdf;letter-spacing:-.005em">sosed</p>
<span style="font:500 15px/1.25 'Golos Text',sans-serif;color:#aab2ca">Люди с твоей улицы.</span>
</div>
<button type="button" class="b r44 glass" aria-label="Поделиться sosed" style="position:absolute;left:50%;margin-left:-22px;bottom:56px;z-index:3">{ic("01", 13)}</button>
<div style="position:absolute;left:0;right:0;bottom:6px;display:flex;justify-content:center;align-items:center;gap:6px;font:500 12.5px 'Golos Text',sans-serif;color:#aab2ca">
<a href="#" class="lnk">Условия</a><span aria-hidden="true">·</span><a href="#" class="lnk">Приватность</a><span aria-hidden="true">·</span><span>v 1.0.3</span>
</div>
</section>
<div style="display:flex;gap:10px;align-items:stretch">
<button type="button" class="b pnl" style="min-height:58px;padding:0 18px;border-radius:22px;display:flex;align-items:center;gap:8px;font:600 15px 'Golos Text',sans-serif;color:#f4ecdf;flex:none">{ic("01", 14)}<span class="sr">Язык: </span>Русский{ic("01", 15)}</button>
<button type="button" class="b cta rise">Продолжить</button>
</div>
</div>'''
FILES['001'] = ('001 · ночь · по-русски', body, our)

# ---------- 002
our = ['Назад', 'Меньше', 'Больше', 'Я соглашаюсь с', NAME24.strip()]
body = f'''<div style="position:absolute;left:14px;right:14px;top:52px;bottom:22px;display:flex;flex-direction:column;gap:16px">
<div style="display:flex;align-items:center;justify-content:space-between;min-height:48px">
<button type="button" class="b rnd glass" aria-label="Назад">{ic("02", 0)}</button>
<span class="dots" aria-hidden="true"><i class="on"></i><i></i><i></i></span>
<span style="width:46px"></span>
</div>
<div style="padding:6px 4px 0">
<h1 class="h1">Кто вы?</h1>
<span class="sub" style="font-size:14px;margin-top:6px;line-height:1.4">Соседи увидят это, только<br>когда вы оба поставите лайк.</span>
</div>
<label style="display:flex;flex-direction:column;gap:6px">
<span class="lab">Название</span>
<span class="fld pnl"><span style="font:500 18px/1.3 'Golos Text',sans-serif;color:#f4ecdf;min-width:0;overflow-wrap:anywhere">{NAME24}</span><span class="caret"></span><span style="margin-left:auto;font:500 12.5px 'Golos Text',sans-serif;color:#aab2ca;flex:none">24 / 24</span></span>
</label>
<div style="display:flex;flex-direction:column;gap:6px">
<span class="lab">Возраст</span>
<div style="display:flex;gap:8px">
<button type="button" class="b pnl" aria-label="Меньше" style="width:58px;height:58px;border-radius:18px;display:grid;place-items:center;flex:none">{ic("02", 1)}</button>
<span class="pnl" style="flex:1;height:58px;border-radius:18px;display:grid;place-items:center;font:600 22px 'Source Serif 4',serif;color:#f4ecdf">34</span>
<button type="button" class="b pnl" aria-label="Больше" style="width:58px;height:58px;border-radius:18px;display:grid;place-items:center;flex:none">{ic("02", 2)}</button>
</div>
</div>
<label style="display:flex;align-items:flex-start;gap:12px;padding:4px;min-height:44px;box-sizing:border-box">
<input type="checkbox" style="width:24px;height:24px;margin:10px 0 0;flex:none;accent-color:#e8835a">
<span style="font:500 13.5px/1.4 'Golos Text',sans-serif;color:#aab2ca">Я соглашаюсь с <a href="#" class="lnk" style="color:#f4ecdf;min-height:44px">Условия</a> и <a href="#" class="lnk" style="color:#f4ecdf;min-height:44px">Приватность</a></span>
</label>
<div style="margin-top:auto;display:flex;flex-direction:column;gap:14px">
<div style="text-align:center;font:500 13px/1.5 'Golos Text',sans-serif;color:#aab2ca">Уже есть sosed?<br><a href="#" class="lnk">Бумажный код</a> · <a href="#" class="lnk">Переезд с другого устройства</a></div>
<button type="button" class="b cta" disabled aria-disabled="true">Продолжить</button>
</div>
</div>'''
FILES['002'] = ('002 · ночь · по-русски', body, our)

# ---------- 017
our = ['Отметили:']
body = f'''<div style="position:absolute;left:14px;right:14px;top:52px;bottom:22px;display:flex;flex-direction:column;gap:18px">
<div style="display:flex;align-items:center;justify-content:space-between;min-height:48px">
<span style="width:46px"></span>
<span class="dots" aria-hidden="true"><i class="on"></i><i></i><i></i><i></i><i></i></span>
<a href="#" class="skip">Пропустить</a>
</div>
<div style="flex:1;min-height:0;display:flex;align-items:center;justify-content:center;position:relative">
<div style="position:relative;width:330px;height:340px">
<div style="position:absolute;left:0;top:10px;width:176px;opacity:.5;transform:rotate(-5deg);filter:blur(.4px)">{tile("120 м", "Лимонов слишком много — берите", "3", size=21)}</div>
<div style="position:absolute;right:0;top:40px;width:160px;opacity:.5;transform:rotate(5deg);filter:blur(.4px)">{tile("350 м", "Купаться в 7?", "2", size=25)}</div>
<div style="position:absolute;left:50%;top:150px;width:236px;margin-left:-118px">{tile("здесь", "Нарды вечером в кафенио?", size=21)}</div>
</div>
</div>
<div style="padding:0 4px">
<h1 class="h1">Скажите своей улице</h1>
<span class="sub">Короткая фраза для тех, кто рядом.<br>Она живёт несколько часов и гаснет.</span>
</div>
<div style="display:flex;gap:10px;align-items:center"><button type="button" class="b cta rise">Следующая</button></div>
</div>'''
FILES['017'] = ('017 · ночь · по-русски', body, our)

# ---------- 018
our = ['Отметили:', 'Назад']
EMO = '🙂'
body = f'''<div style="position:absolute;left:14px;right:14px;top:52px;bottom:22px;display:flex;flex-direction:column;gap:18px">
<div style="display:flex;align-items:center;justify-content:space-between;min-height:48px">
<span style="width:46px"></span>
<span class="dots" aria-hidden="true"><i class="done"></i><i class="on"></i><i></i><i></i><i></i></span>
<a href="#" class="skip">Пропустить</a>
</div>
<div style="flex:1;min-height:0;display:flex;align-items:center;justify-content:center;position:relative">
<div style="width:300px;display:flex;flex-direction:column;gap:10px">
{tile("350 м", "Купаться в 7? Возьмите очки.", "1", size=21)}
<div style="display:flex;justify-content:center"><button type="button" class="b" aria-label="Отметь" style="width:60px;height:60px;border-radius:50%;background:linear-gradient(145deg,#f09468,#e8835a 55%,#d4704a);display:grid;place-items:center;box-shadow:inset 1px 1px 0 rgba(255,255,255,.3),0 12px 22px -8px rgba(160,70,40,.7)">{ic("18", 1, {"#fff": ON})}</button></div>
<div style="display:flex;flex-direction:column;gap:6px;margin-top:14px">
<div style="display:flex;justify-content:center"><span style="display:inline-flex;align-items:center;gap:5px;font:600 12.5px/1.3 'Golos Text',sans-serif;color:#aab2ca;text-align:center">{ic("18", 2)}Вы отметили друг друга · Элени, 34</span></div>
<div class="bub pnl" style="align-self:flex-start;color:#f4ecdf;border-radius:18px 18px 18px 6px">Привет! У киоска возле лестницы?</div>
<div class="bub" style="align-self:flex-end;color:#1d1e22;background:linear-gradient(145deg,#f09468,#e8835a 55%,#d4704a);border-radius:18px 18px 6px 18px">Да, до встречи в 7 {EMO}</div>
</div>
</div>
</div>
<div style="padding:0 4px">
<h1 class="h1">Отметьте фразу</h1>
<span class="sub">Если отметили друг друга, можно поговорить.<br>Имена видны только тогда.</span>
</div>
<div style="display:flex;gap:10px;align-items:center">
<button type="button" class="b pnl" aria-label="Назад" style="width:58px;height:58px;border-radius:50%;display:grid;place-items:center;flex:none">{ic("18", 3)}</button>
<button type="button" class="b cta rise">Следующая</button>
</div>
</div>'''
FILES['018'] = ('018 · ночь · по-русски', body, our)

# ---------- 031
PH = {
 'swim': 'Купаться в 7? Возьмите очки.',
 'tavli': 'Нарды вечером?',
 'stroller': 'Отдам коляску в хорошем состоянии. Заберите сегодня.',
 'cat': 'Потерялся серый кот у Молоса. Отзывается на Мицоса.',
 'water': 'Воды нет до трёх? Кто знает почему?',
 'bakery': 'Пекарня ещё тёплая',
 'dog': 'Погулять с собакой в 8?',
 'chess': 'Шахматы на набережной в 6',
 'yoga': 'Йога на пляже на рассвете, все уровни',
 'keys': 'Нашёл ключи с синей биркой у киоска.',
 'seeds': 'Лишняя рассада помидоров, бесплатно',
}
FAB = ic('31', 8, {'#fff': ON})
c1 = (tile('350 м', PH['swim'], '2') + tile('450 м', PH['tavli'], '3') + tile('600 м', PH['stroller']) + tile('300 м', PH['cat'], '6'))
c2 = (tile('120 м', SAMPLE128, mine=True) + tile('80 м', PH['water'], '1') + tile('200 м', PH['bakery'], '4') + tile('150 м', PH['dog']))
our = ['Молос', '· 1 км', '350 м', '450 м', '600 м', '300 м', '120 м', '80 м', '200 м', '150 м',
       PH['swim'], PH['tavli'], PH['stroller'], PH['cat'], PH['water'], PH['bakery'], PH['dog'], SAMPLE128,
       'Отметили:', 'вы отметили', 'Новая фраза']
body = f'''<div style="position:absolute;left:14px;right:14px;top:56px;bottom:0;display:flex;flex-direction:column;gap:12px">
{header_places('<button type="button" class="b r44 glass" aria-label="Лайкнутое">' + ic("31", 1) + '</button>')}
<div class="chips"><button type="button" class="b chip on" aria-pressed="true">Все</button><button type="button" class="b chip">Соседи</button><button type="button" class="b chip">Занятия</button><button type="button" class="b chip">Вещи</button></div>
<div style="flex:1;min-height:0;overflow:hidden;margin:0 -14px;padding:2px 14px 0">
<div style="display:flex;gap:12px;align-items:flex-start">
<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:12px">{c1}</div>
<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:12px">{c2}</div>
</div>
</div>
</div>
<button type="button" class="b fab" aria-label="Новая фраза">{FAB}</button>
{nav("Лента")}'''
FILES['031'] = ('031 · ночь · по-русски', body, our)

# ---------- 032
c1 = (tile('600 м', PH['stroller']) + tile('300 м', PH['cat'], '6') + tile('150 м', PH['dog']) + tile('700 м', PH['chess'], '2') + tile('900 м', PH['yoga'], '3'))
c2 = (tile('80 м', PH['water'], '1') + tile('200 м', PH['bakery'], '4') + tile('90 м', SAMPLE128, mine=True) + tile('250 м', PH['keys']) + tile('350 м', PH['seeds'], '1'))
our = ['Молос', '· 1 км', '600 м', '300 м', '150 м', '700 м', '900 м', '80 м', '200 м', '90 м', '250 м', '350 м',
       PH['stroller'], PH['cat'], PH['dog'], PH['chess'], PH['yoga'], PH['water'], PH['bakery'], PH['keys'], PH['seeds'], SAMPLE128,
       'Отметили:', 'вы отметили', 'Новая фраза']
body = f'''<div style="position:absolute;left:14px;right:14px;top:60px;bottom:0;overflow:hidden">
<div style="display:flex;gap:12px;align-items:flex-start">
<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:12px;margin-top:-24px">{c1}</div>
<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:12px;margin-top:-58px">{c2}</div>
</div>
</div>
<div aria-hidden="true" style="position:absolute;left:0;right:0;top:0;height:122px;z-index:4;background:linear-gradient(180deg,#16203a 0,#16203a 94px,rgba(22,32,58,0) 100%)"></div>
<div style="position:absolute;left:14px;right:14px;top:44px;z-index:5;display:flex;justify-content:center">
<button type="button" class="b glass" style="display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 12px;border-radius:22px">{ic("31", 0)}<span style="font:600 14px 'Golos Text',sans-serif;color:#f4ecdf">Молос</span><span style="font:500 14px 'Golos Text',sans-serif;color:#aab2ca">· 1 км</span>{ic("01", 15)}</button>
</div>
<button type="button" class="b fab" aria-label="Новая фраза">{FAB}</button>
{nav("Лента")}'''
FILES['032'] = ('032 · ночь · по-русски', body, our)

# ---------- 079 / 080
GAMES = [('Нарды', 2), ('Дурак', 3), ('Шахматы', 4), ('Шашки', 5), ('Точки', 6), ('Домино', 7)]

def chips(active):
    s = '<div class="chips">'
    s += f'<button type="button" class="b chip{" on" if active == "all" else ""}" aria-pressed="{"true" if active == "all" else "false"}">Все</button>'
    s += f'<button type="button" class="b chip{" on" if active == "mine" else ""}" aria-pressed="{"true" if active == "mine" else "false"}">Мои</button>'
    for name, i in GAMES:
        s += f'<button type="button" class="b chip ic" aria-label="{name}">{ic("79", i)}</button>'
    return s + '</div>'

def seats(on, total):
    return '<span class="seats" aria-hidden="true">' + ''.join('<i class="on"></i>' if k < on else '<i></i>' for k in range(total)) + '</span>'

MINE = (f'<button type="button" class="b mine rise"><span class="ico">{ic("79", 8)}</span>'
        f'<span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px"><span class="ttl">Нарды с Никосом</span><span class="cap">ваш ход · осталось 4 мин</span></span>{ic("79", 9, {"#fff": ON})}</button>')

def row(icon, title, cap, side):
    return (f'<div class="row pnl rise"><span class="ico">{icon}</span><span class="txt"><span class="ttl">{title}</span><span class="cap">{cap}</span></span><span class="side">{side}</span></div>')

NEWT = '<button type="button" class="b r44 glass" aria-label="Новый стол">' + ic('79', 1) + '</button>'
our = ['Молос', '· 1 км', 'Мои', 'Нарды', 'Дурак', 'Шахматы', 'Шашки', 'Точки', 'Домино', 'Нарды с Никосом', 'ваш ход · осталось 4 мин',
       'открыты рядом', '450 м · 3 из 4', '600 м · 1 из 2', '800 м · 1 из 2', 'начать игру',
       'Новый стол: нарды', 'Новый стол: дурак', 'Новый стол: шахматы', 'Новый стол: шашки', 'Все игры']
rows = (row(ic('79', 10), 'Дурак', '450 м · 3 из 4', seats(3, 4) + '<button type="button" class="b sit">сесть</button>')
        + row(ic('79', 11), 'Шахматы', '600 м · 1 из 2', seats(1, 2) + '<button type="button" class="b sit">сесть</button>')
        + row(ic('79', 12), 'Домино', '800 м · 1 из 2', seats(1, 2) + '<button type="button" class="b sit">сесть</button>'))
newt = ''.join(f'<button type="button" class="b newt pnl" aria-label="{lab}">{ic("79", i)}</button>' for lab, i in
               [('Новый стол: нарды', 13), ('Новый стол: дурак', 14), ('Новый стол: шахматы', 15), ('Новый стол: шашки', 16), ('Все игры', 17)])
body = f'''<div style="position:absolute;left:14px;right:14px;top:56px;bottom:86px;display:flex;flex-direction:column;gap:10px">
{header_places(NEWT)}
{chips("all")}
{MINE}
<span class="sec">открыты рядом</span>
{rows}
<div class="rise" style="display:flex;flex-direction:column;gap:8px">
<span class="sec">начать игру</span>
<div style="display:flex;gap:8px">{newt}</div>
</div>
</div>
{nav("Столы")}'''
FILES['079'] = ('079 · ночь · по-русски', body, our)

our = ['Молос', '· 1 км', 'Мои', 'Нарды', 'Дурак', 'Шахматы', 'Шашки', 'Точки', 'Домино', 'Нарды с Никосом', 'ваш ход · осталось 4 мин',
       'ждём соседей', 'Дурак · ваш стол', 'ждём · 2 из 4 · видно в пределах 1 км', '1 ч 40 мин', 'Шахматы · ваш стол', 'ждём · 1 из 2', '25 мин']
rows = (row(ic('80', 10), 'Дурак · ваш стол', 'ждём · 2 из 4 · видно в пределах 1 км', seats(2, 4) + '<span style="font:600 12.5px \'Golos Text\',sans-serif;color:#aab2ca">1 ч 40 мин</span>')
        + row(ic('80', 11), 'Шахматы · ваш стол', 'ждём · 1 из 2', seats(1, 2) + '<span style="font:600 12.5px \'Golos Text\',sans-serif;color:#aab2ca">25 мин</span>'))
body = f'''<div style="position:absolute;left:14px;right:14px;top:56px;bottom:86px;display:flex;flex-direction:column;gap:10px">
{header_places(NEWT)}
{chips("mine")}
{MINE}
<span class="sec">ждём соседей</span>
{rows}
</div>
{nav("Столы")}'''
FILES['080'] = ('080 · ночь · по-русски', body, our)

for n, (title, body, our) in FILES.items():
    for s in our:
        assert html.unescape(s) in html.unescape(body) or s == 'Отметили:' or s == 'вы отметили', (n, s)
    open(f'{OUT}/nr-{n}.dc.html', 'w', encoding='utf-8').write(page(n, title, body, our))
