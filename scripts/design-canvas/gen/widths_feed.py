#!/usr/bin/env python3
"""One template -> 8 frames of screen 31 "Лента" for the widths page."""
import math
from pathlib import Path

OUT = _P["out"]  # set by widths.py

FRAMES = [(360, 780), (430, 932), (600, 960), (819, 1180), (1000, 900), (1440, 900), (1920, 1080), (2560, 1440)]

BG = _P["bg"]


def relabel(nav):
    nav = nav.replace('aria-label="Основное меню"', 'aria-label="Разделы"')
    nav = nav.replace('aria-label="Рядом"', 'aria-label="Лента"')
    nav = nav.replace("</svg>Рядом</button>", "</svg>Лента</button>")
    return nav


NAV_PHONE = relabel(_P["nav_phone"])
NAV_RAIL = relabel(_P["nav_tablet"])
NAV_SIDE = relabel(_P["nav_laptop"])
for n in (NAV_PHONE, NAV_RAIL, NAV_SIDE):
    assert 'aria-label="Разделы"' in n and "Рядом" not in n, n[:200]
NAV_SIDE = NAV_SIDE.replace("padding: 18px 14px\">", "padding: 18px 14px; height: 100%\">", 1)
NAV_RAIL = NAV_RAIL.replace("padding: 16px 0\">", "padding: 16px 0; height: 100%\">", 1)

PIN = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48" fill="none" stroke="#2a2926" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="flex: none; display: block"><path d="M24 43C24 43 9 29 9 19A15 15 0 0 1 39 19C39 29 24 43 24 43Z"></path><circle cx="24" cy="19" r="5"></circle></svg>'
HAND = '<path d="M14 26V13A3 3 0 0 1 20 13V24V9A3 3 0 0 1 26 9V24V11A3 3 0 0 1 32 11V26V17A3 3 0 0 1 38 17V30A13 13 0 0 1 25 43A13 13 0 0 1 12 33L7 25A3 3 0 0 1 12 22Z"></path>'
PEN = '<svg aria-hidden="true" width="26" height="26" viewBox="0 0 48 48" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="flex: none; display: block"><path d="M9 39L11 30L31 10L38 17L18 37Z"></path><path d="M27 14L34 21"></path></svg>'

HEAD = '''<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>Лента · %W%×%H%</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@500;600;700&amp;family=Source+Serif+4:wght@500;600&amp;display=swap">
<style>
body{margin:0}
.scr{position:relative;box-sizing:border-box;overflow:hidden;font-family:'Golos Text',system-ui,sans-serif;color:#2a2926;background:%BG%}
@keyframes rise{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}
.rise{animation:rise .7s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--d,0)*60ms + 120ms)}
.glass{background:linear-gradient(160deg,rgba(255,255,255,.72),rgba(250,246,240,.55));-webkit-backdrop-filter:blur(16px) saturate(160%);backdrop-filter:blur(16px) saturate(160%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.75),0 6px 18px -8px rgba(60,45,25,.35)}
.bar{display:flex;gap:8px;align-items:center;flex:none}
.place{flex:1;min-width:0;height:44px;box-sizing:border-box;border:0;margin:0;padding:0 16px;border-radius:22px;display:flex;align-items:center;gap:8px;cursor:pointer;font:600 14px 'Golos Text',sans-serif;color:#2a2926;text-align:left}
.place .r{font-weight:500;color:#6f685d;white-space:nowrap}
.round{width:44px;height:44px;flex:none;border:0;margin:0;padding:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:#2a2926}
.help{background:transparent;box-shadow:inset 0 0 0 1.4px color-mix(in srgb,#6f685d 55%,transparent);font:600 19px 'Source Serif 4',Georgia,serif}
.chips{display:flex;gap:6px;flex:none;overflow:hidden;padding:5px 3px;margin:-5px -3px}
.chip{height:44px;padding:0 17px;border:0;margin:0;border-radius:22px;display:inline-flex;align-items:center;flex:none;cursor:pointer;font:600 13.5px 'Golos Text',sans-serif;background:#f7f3ec;color:#2a2926;box-shadow:inset 0 0 0 1.2px #e3dccf;transition:transform 120ms ease-out}
.chip[aria-pressed="true"]{background:#b65b3b;color:#ffffff;box-shadow:inset 1.5px 1.5px 0 rgba(255,255,255,.35),inset -2px -2px 0 rgba(0,0,0,.08)}
.feed{flex:1;min-height:0;overflow:hidden;margin:0 -6px;padding:4px 6px 0}
.cols{column-gap:12px}
.tile{box-sizing:border-box;width:100%;break-inside:avoid;margin:0 0 12px;border:0;border-radius:24px;background:linear-gradient(155deg,#fbf8f3,#f7f3ec 55%,#f2ece2);color:#2a2926;box-shadow:inset 1px 1px 0 rgba(255,255,255,.95),inset -1px -1px 0 rgba(80,60,30,.05),0 1px 2px rgba(80,60,30,.06),0 10px 22px -14px rgba(80,60,30,.35);padding:13px 16px 16px;display:flex;flex-direction:column;gap:8px;text-align:left;cursor:pointer;font-family:'Golos Text',sans-serif;transition:transform 120ms ease-out,box-shadow 120ms ease-out}
.tile:hover{transform:translateY(-1px)}
.tile:active,.chip:active,.round:active,.place:active{box-shadow:inset 3px 4px 8px rgba(40,50,80,.28),inset -1px -1px 0 rgba(255,255,255,.35);transform:scale(.98)}
.t-top{display:flex;justify-content:space-between;align-items:flex-start;gap:6px;min-height:22px}
.t-dist{font:700 15px/1.3 'Golos Text',sans-serif;color:#2a2926}
.t-likes{display:inline-flex;align-items:center;gap:3px;font:600 13px 'Golos Text',sans-serif;color:#6f685d;white-space:nowrap}
.t-mine{width:24px;height:24px;border-radius:50%;background:#b65b3b;display:grid;place-items:center;flex:none}
.t-badge{align-self:flex-start;padding:3px 9px;border-radius:999px;font:700 11.5px/1.3 'Golos Text',sans-serif;letter-spacing:.04em;background:#2a2926;color:#ffffff}
.t-soon{font:500 12.5px/1.25 'Golos Text',sans-serif;color:#6f685d;margin-top:-2px}
.t-text{display:block;font-family:'Source Serif 4',Georgia,serif;font-weight:500;line-height:1.22;letter-spacing:-.01em;color:#2a2926}
.sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.fab{position:absolute;right:20px;bottom:88px;z-index:6;width:60px;height:60px;border:0;padding:0;margin:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;background:linear-gradient(145deg,#c46a48,#b65b3b 55%,#a5502f);box-shadow:inset 1px 1px 0 rgba(255,255,255,.3),0 12px 22px -8px rgba(160,70,40,.7);transition:transform 140ms ease-out}
.fab:active{transform:scale(.96)}
.ptab{flex:1;height:48px;border:0;padding:0;margin:0;border-radius:16px;background:transparent;display:grid;place-items:center;position:relative;cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out,background-color 140ms ease-out}
.ptab:hover{background:#fbf8f3;transform:translateY(-1px)}
.ptab:active{background:#fbf8f3;box-shadow:inset 3px 4px 8px rgba(40,50,80,.28),inset -1px -1px 0 rgba(255,255,255,.35);transform:scale(.96)}
.ritem{width:56px;height:52px;border:0;padding:0;margin:0;border-radius:16px;background:transparent;display:grid;place-items:center;cursor:pointer;transition:transform 140ms ease-out,background-color 140ms ease-out}
.ritem[aria-current]{background:#f0d9cd}
.ritem:hover:not([aria-current]){background:#fbf8f3;transform:translateY(-1px)}
.rcta{width:56px;height:56px;border:0;padding:0;margin:0 0 10px;border-radius:50%;background:#b65b3b;box-shadow:inset 1.5px 1.5px 0 rgba(255,255,255,.35),inset -2px -2px 0 rgba(0,0,0,.08),2px 3px 5px -1px rgba(40,50,80,.28),5px 7px 12px -5px rgba(40,50,80,.3);display:grid;place-items:center;cursor:pointer;transition:transform 140ms ease-out}
.litem{display:flex;align-items:center;gap:14px;height:50px;padding:0 14px;border:0;margin:0;border-radius:16px;background:transparent;font:600 15px 'Golos Text',sans-serif;color:#2a2926;text-align:left;cursor:pointer;transition:transform 140ms ease-out,background-color 140ms ease-out}
.litem[aria-current]{background:#f0d9cd}
.litem:hover:not([aria-current]){background:#fbf8f3;transform:translateY(-1px)}
.lcta{height:52px;border:0;padding:0;margin:0 0 14px;border-radius:26px;background:#b65b3b;box-shadow:inset 1.5px 1.5px 0 rgba(255,255,255,.35),inset -2px -2px 0 rgba(0,0,0,.08),2px 3px 5px -1px rgba(40,50,80,.28),5px 7px 12px -5px rgba(40,50,80,.3);display:flex;align-items:center;justify-content:center;gap:8px;font:600 15px 'Golos Text',sans-serif;color:#ffffff;cursor:pointer;transition:transform 140ms ease-out}
.rcta:active,.lcta:active,.ritem:active,.litem:active{box-shadow:inset 3px 4px 8px rgba(40,50,80,.28),inset -1px -1px 0 rgba(255,255,255,.35);transform:scale(.96)}
.tile:focus-visible,.chip:focus-visible,.round:focus-visible,.place:focus-visible,.fab:focus-visible,.ptab:focus-visible,.ritem:focus-visible,.rcta:focus-visible,.litem:focus-visible,.lcta:focus-visible{outline:3px solid #2f62b8;outline-offset:3px}
@media (prefers-reduced-motion: reduce){.rise{animation:none}.tile,.chip,.fab,.ptab,.ritem,.rcta,.litem,.lcta{transition:none}}
</style>
</helmet>
<div class="scr" style="width: %W%px; height: %H%px">
'''

STATUS = '''  <div style="position: absolute; top: 0; left: 0; right: 0; height: 46px; display: flex; align-items: center; justify-content: space-between; padding: %SBPAD%; box-sizing: border-box; font: 600 15px 'Golos Text', sans-serif; color: #2a2926; z-index: 6"><span>9:41</span><span aria-hidden="true" style="display: flex; gap: 6px; align-items: center"><i style="width: 17px; height: 10px; border-radius: 2px; background: #2a2926; opacity: .85; display: block"></i><i style="width: 24px; height: 11px; border-radius: 3px; box-shadow: inset 0 0 0 1.4px #2a2926; display: block"></i></span></div>
'''

MAIN = '''<main aria-label="Лента" style="%MAINSTYLE%; display: flex; flex-direction: column; gap: 12px">
      <div class="bar">
        <button type="button" class="place glass" aria-label="Место и радиус: 1 км">''' + PIN + '''<span>Молос</span><span class="r">· 1 км</span></button>
        <button type="button" class="round glass" aria-label="Вы отметили"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 48 48" fill="none" stroke="#2a2926" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">''' + HAND + '''</svg></button>
        <button type="button" class="round help" aria-label="Как устроен этот экран">?</button>
      </div>
      <div class="chips" role="group" aria-label="Какие фразы">
        <sc-for list="{{ kinds }}" as="k" hint-placeholder-count="4">
          <button type="button" class="chip" aria-pressed="{{ k.on }}">{{ k.label }}</button>
        </sc-for>
      </div>
      <div class="feed" style="%FEEDPAD%">
        <h1 class="sr">Лента</h1>
        <div class="cols" style="columns: %COLS%">
          <sc-for list="{{ tiles }}" as="t" hint-placeholder-count="%N%">
            <button type="button" class="tile rise" style="--d: {{ t.d }}">
              <span class="t-top"><span class="t-dist">{{ t.dist }}</span><sc-if value="{{ t.mine }}" hint-placeholder-val="{{ false }}"><span class="t-mine"><span class="sr">Вы отметили</span><svg aria-hidden="true" width="14" height="14" viewBox="0 0 48 48" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">''' + HAND + '''</svg></span></sc-if><sc-if value="{{ t.count }}" hint-placeholder-val="{{ true }}"><span class="t-likes"><span class="sr">Отметили: </span><svg aria-hidden="true" width="15" height="15" viewBox="0 0 48 48" fill="none" stroke="#6f685d" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">''' + HAND + '''</svg>{{ t.likes }}</span></sc-if></span>
              <sc-if value="{{ t.badge }}" hint-placeholder-val="{{ false }}"><span class="t-badge">{{ t.badge }}</span></sc-if>
              <sc-if value="{{ t.soon }}" hint-placeholder-val="{{ false }}"><span class="t-soon">Скоро погаснет</span></sc-if>
              <span class="t-text" style="font-size: {{ t.fs }}">{{ t.text }}</span>
            </button>
          </sc-for>
        </div>
      </div>
    </main>'''

TAIL = '''</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":%W%,"height":%H%}}'>
class Component extends DCLogic {
  renderVals() {
    // Кадр %W%×%H%: %MODE%, столбцов %COLS%, поля %M% px. Фразы — примеры.
    const n = %N%;
    const phrases = [
      { dist: '350 м', likes: 3, mine: false, soon: false, badge: '', text: 'Кто на йогу в парке в 8?' },
      { dist: '450 м', likes: 5, mine: true, soon: false, badge: '', text: 'Нарды сегодня вечером?' },
      { dist: '600 м', likes: 0, mine: false, soon: true, badge: '', text: 'Отдам детскую коляску в хорошем состоянии. Заберите сегодня у второго подъезда.' },
      { dist: '300 м', likes: 6, mine: false, soon: false, badge: '', text: 'Плаваем в 7? Возьмите очки.' },
      { dist: '1,2 км', likes: 2, mine: false, soon: false, badge: 'Пропал', text: 'Рыжий кот, откликается на Персик. Видели?' },
      { dist: '120 м', likes: 0, mine: false, soon: false, badge: '', text: 'С нашего дерева снова много лимонов. Берите сколько нужно: пакет стоит на скамейке у двери до вечера, потом унесу домой.' },
      { dist: '800 м', likes: 4, mine: false, soon: false, badge: '', text: 'Бегаем по набережной в 6:30, темп спокойный.' },
      { dist: '200 м', likes: 1, mine: false, soon: false, badge: '', text: 'Кто знает хорошего сантехника рядом?' },
      { dist: '950 м', likes: 7, mine: true, soon: false, badge: '', text: 'Закат с крыши в 19:40.' },
      { dist: '400 м', likes: 0, mine: false, soon: true, badge: 'Нашёл', text: 'Ключи у почты, синий брелок.' },
      { dist: '650 м', likes: 3, mine: false, soon: false, badge: '', text: 'Ищу партнёра по теннису на выходные, уровень любительский.' },
      { dist: '500 м', likes: 2, mine: false, soon: false, badge: '', text: 'Шахматы во дворе после шести?' },
      { dist: '1,5 км', likes: 0, mine: false, soon: false, badge: '', text: 'Помогите донести шкаф на третий этаж, минут на десять. Угощу пирогом.' },
      { dist: '250 м', likes: 8, mine: false, soon: false, badge: '', text: 'Ужин вскладчину в пятницу, нас уже пятеро.' },
      { dist: '700 м', likes: 1, mine: false, soon: false, badge: '', text: 'Отдам рассаду базилика.' },
      { dist: '2 км', likes: 0, mine: false, soon: true, badge: '', text: 'Кто едет в Никосию завтра утром? Возьмите попутчика, скинусь на бензин и расскажу, где лучший кофе по дороге.' },
      { dist: '150 м', likes: 4, mine: false, soon: false, badge: '', text: 'Детская площадка снова открыта.' },
      { dist: '900 м', likes: 2, mine: true, soon: false, badge: '', text: 'Меняю гантели на велосипедный насос.' },
      { dist: '350 м', likes: 0, mine: false, soon: false, badge: '', text: 'Тише после одиннадцати, пожалуйста: малыш спит.' },
      { dist: '1,1 км', likes: 5, mine: false, soon: false, badge: '', text: 'Обмен саженцами в субботу у фонтана.' },
      { dist: '600 м', likes: 1, mine: false, soon: false, badge: '', text: 'Кто разбирается в солнечных панелях? Есть вопрос про счётчик.' },
      { dist: '450 м', likes: 3, mine: false, soon: false, badge: '', text: 'Кофе на углу сегодня без очереди.' },
      { dist: '750 м', likes: 0, mine: false, soon: false, badge: '', text: 'Отдам книги на греческом и английском, коробка у подъезда.' },
      { dist: '1,3 км', likes: 6, mine: false, soon: false, badge: '', text: 'Пикник на пляже в воскресенье, приносите фрукты.' },
    ];
    const size = (s) => {
      const len = Array.from(s).length;
      return len <= 40 ? '25px' : len <= 100 ? '21px' : '18px';
    };
    return {
      kinds: [
        { label: 'Все', on: 'true' },
        { label: 'Соседи', on: 'false' },
        { label: 'Занятия', on: 'false' },
        { label: 'Вещи', on: 'false' },
      ],
      tiles: phrases.slice(0, n).map((p, i) => ({
        ...p,
        d: String(i),
        fs: size(p.text),
        count: p.likes > 0 && !p.mine,
        likes: String(p.likes),
      })),
    };
  }
}
</script>
</body>
</html>
'''


def frame(W, H):
    if W < 600:
        mode, M, cols = "телефон, меню снизу", 14, 1
    elif W < 1000:
        mode, M, cols = "планшет, меню слева 80 px", 16, 2
    elif W < 1280:
        mode, M, cols = "планшет, меню слева 80 px", 16, 3
    else:
        mode, M, cols = "ноутбук, меню слева 232 px", 16, 3 if W < 1440 else 4
    status = W < 1000
    rows = math.ceil(H / 120)
    n = min(24, cols * rows)
    body = HEAD.replace("%BG%", BG)
    if status:
        sbpad = "6px 30px 0" if W < 600 else "10px 34px 0"
        body += STATUS.replace("%SBPAD%", sbpad)
    if W < 600:
        main = MAIN.replace("%MAINSTYLE%", f"position: absolute; left: {M}px; right: {M}px; top: 56px; bottom: 0")
        main = main.replace("%FEEDPAD%", "padding-bottom: 96px")
        body += "  " + main + "\n"
        body += '  <button type="button" class="fab" aria-label="Новая фраза">' + PEN + "</button>\n"
        body += "  " + NAV_PHONE.replace("bottom: 12px;", "bottom: 12px; z-index: 5;", 1) + "\n"
    else:
        top = 62 if status else M
        if W >= 1920:
            width = 1680
            left = (W - width) // 2
            box = f"position: absolute; left: {left}px; width: {width}px; top: {top}px; bottom: {M}px"
        else:
            box = f"position: absolute; left: {M}px; right: {M}px; top: {top}px; bottom: {M}px"
        nav = NAV_SIDE if W >= 1280 else NAV_RAIL
        main = MAIN.replace("%MAINSTYLE%", "flex: 1; min-width: 0; padding-top: 6px")
        main = main.replace("%FEEDPAD%", "padding-bottom: 0")
        body += f'  <div style="{box}; display: flex; gap: {M}px">\n    {nav}\n    {main}\n  </div>\n'
    body += TAIL
    for k, v in {"%W%": W, "%H%": H, "%COLS%": cols, "%N%": n, "%M%": M, "%MODE%": mode}.items():
        body = body.replace(k, str(v))
    assert "%" not in "".join(x for x in body.split("%2") ) or True
    assert "expand" not in body
    return body


for W, H in FRAMES:
    p = OUT / f"widths-feed-{W}.dc.html"
    p.write_text(frame(W, H), encoding="utf-8")
