"""map-labels, map-scale-{300m,1km,3km,10km}.dc.html (5 files). T-022.2.

Inputs from the repo: web/src/geo/cities.json, app/src/screens/me/villages-cy.json,
scripts/design-canvas/gen/geo/<lat>_<lon>.json: copies of the two Natural Earth tiles 34_32, 34_33 from app/public/geo
(gitignored there, built by scripts/geo/build-land.sh), so a clean clone can rebuild. Nothing is read from `out`.
"""
import json, math, os

P = ""
OUT = ""
ALL = []
C = (34.6841, 33.0379)  # Limassol, cities.json
M = 111320
W = 600
VIEW = 1.6
LABELS = 6
K = math.cos(math.radians(C[0]))


def wrap(lon):
    return ((((lon + 180) % 360) + 360) % 360) - 180


def px(r):
    return W / 2 / (r * VIEW)


def to_view(lat, lon, s):
    return W / 2 + wrap(lon - C[1]) * K * M * s, W / 2 - (lat - C[0]) * M * s


def lum(h):
    h = h.lstrip("#")
    v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    v = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in v]
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]


def ratio(a, b):
    la, lb = sorted([lum(a), lum(b)], reverse=True)
    return (la + 0.05) / (lb + 0.05)


def mix(a, b, t):
    a = [int(a[i:i + 2], 16) for i in (1, 3, 5)]
    b = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#%02x%02x%02x" % tuple(round(x * t + y * (1 - t)) for x, y in zip(a, b))


SEA = mix("#8cc3dc", "#ebe5da", 0.38)
R_SEA = ratio("#6f685d", SEA)
R_LAND = ratio("#6f685d", "#fbf8f3")


def fmt(x):
    return ("%.1f" % x).replace(".", ",")


def land_paths(r):
    if r < 3000:
        return ""
    s = px(r)
    dLat = W / 2 / s / M
    dLon = W / 2 / s / M / K
    out = []
    for y in range(math.floor(C[0] - dLat), math.floor(C[0] + dLat) + 1):
        for x in range(math.floor(C[1] - dLon), math.floor(C[1] + dLon) + 1):
            f = "%s/scripts/design-canvas/gen/geo/%d_%d.json" % (P, y, wrap(x))
            if not os.path.exists(f):
                continue
            t = json.load(open(f))
            d = ""
            for ring in t["r"]:
                seg = ""
                for i in range(0, len(ring) - 1, 2):
                    a, b = to_view(y + ring[i + 1] / 1000, x + ring[i] / 1000, s)
                    a = max(-40, min(W + 40, a)); b = max(-40, min(W + 40, b))
                    seg += ("L" if i else "M") + "%.1f %.1f" % (a, b)
                if seg:
                    d += seg + "Z"
            out.append('<path class="land" fill-rule="evenodd" d="%s"></path>' % d)
    return "".join(out)


def places(r):
    s = px(r)
    out = []
    for p in ALL:
        x, y = to_view(p[2], p[3], s)
        if x < 0 or y < 0 or x > W or y > W:
            continue
        out.append({"name": p[0], "x": x, "y": y, "pop": p[4], "label": len(out) < LABELS})
    return out


def ring_count(pl):
    return sum(1 for c in pl if math.hypot(c["x"] - W / 2, c["y"] - W / 2) <= W / 2 / VIEW)


TW = 7.3  # estimated width of one label char, 600 12.5px Golos Text (upper bound)


def _bbox(x, y, anchor, name):
    w = TW * len(name)
    x0, x1 = (x - w, x) if anchor == "end" else (x, x + w)
    return x0, y - 10, x1, y + 3


def _bad(bb, taken):
    x0, y0, x1, y1 = bb
    if x0 < 8 or x1 > W - 8 or y0 < 8 or y1 > W - 8:
        return True
    nx = min(max(W / 2, x0), x1); ny = min(max(W / 2, y0), y1)
    dn = math.hypot(nx - W / 2, ny - W / 2)
    df = math.hypot(max(abs(x0 - W / 2), abs(x1 - W / 2)), max(abs(y0 - W / 2), abs(y1 - W / 2)))
    if dn <= 187.5 + 3 and df >= 187.5 - 3:  # ring: r +- (stroke 2 / 2 + 2)
        return True
    if dn < 14 + 3:  # pin: r 14 + white stroke
        return True
    if x1 > 8 and x0 < 220 and y1 > 540 and y0 < 592:  # scale panel 16..212 x 548..584 with a margin
        return True
    return any(x0 < t[2] + 2 and x1 > t[0] - 2 and y0 < t[3] + 2 and y1 > t[1] - 2 for t in taken)


def city_svg(pl):
    g = []
    taken = []
    seen = {}
    for c in pl:
        under = math.hypot(c["x"] - W / 2, c["y"] - W / 2) < 20
        left = c["x"] > W * 0.6
        dx = 22 if under else 8
        dot = '<circle class="cdot" cx="%.1f" cy="%.1f" r="%d"></circle>' % (c["x"], c["y"], 3 if c["label"] else 2)
        txt = ""
        if c["label"]:
            key = (round(c["x"], 1), round(c["y"], 1))
            if key in seen:  # the same place under a second spelling: same spot, shown on purpose
                tx, ty, an = seen[key]
            else:
                cand = []
                for lf in (left, not left):
                    for dy in (4, -9, 17, -22, 30, -35):
                        for ddx in (dx, dx + 8, dx + 16, dx + 32, dx + 48):
                            cand.append((c["x"] - ddx if lf else c["x"] + ddx, c["y"] + dy, "end" if lf else "start"))
                for dy in (4, -9, 17, -22, 30, -35):  # last resort: flush to the frame edge, a field of 10 px
                    cand.append((W - 10, c["y"] + dy, "end"))
                    cand.append((10, c["y"] + dy, "start"))
                pick = next((k for k in cand if not _bad(_bbox(k[0], k[1], k[2], c["name"]), taken)), None)
                if pick is None:  # no free spot: fail the build instead of laying the label over something
                    raise SystemExit("map_scale: no free spot for label %r at (%.1f, %.1f)" % (c["name"], c["x"], c["y"]))
                tx, ty, an = pick
                seen[key] = pick
                taken.append(_bbox(tx, ty, an, c["name"]))
            txt = '<text class="ctext" x="%.1f" y="%.1f" text-anchor="%s">%s</text>' % (tx, ty, an, c["name"])
        g.append("<g>" + dot + txt + "</g>")
    return "".join(g)


HEAD = """<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>%s</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@500;600;700&amp;family=Source+Serif+4:wght@500;600&amp;display=swap">
<style>
body{margin:0}
.map{position:relative;flex:none;width:600px;height:600px;border-radius:30px;overflow:hidden;box-shadow:inset 1px 1px 0 rgba(255,255,255,.95),inset -1px -1px 0 rgba(80,60,30,.05),0 1px 2px rgba(80,60,30,.06),0 10px 22px -14px rgba(80,60,30,.35)}
.map svg{position:absolute;inset:0;display:block}
.land{fill:#fbf8f3;stroke:color-mix(in srgb,#6f685d 45%%,transparent);stroke-width:1.2;stroke-linejoin:round}
.cdot{fill:#2a2926;fill-opacity:.7}
.ctext{font:600 12.5px 'Golos Text',sans-serif;fill:#2a2926}
.ring{fill:#c2613f;fill-opacity:.08;stroke:#c2613f;stroke-width:2;transition:r 360ms cubic-bezier(.2,.7,.2,1)}
.pin{fill:#c2613f;stroke:#ffffff;stroke-width:3}
.pindot{fill:#ffffff}
.bar{stroke:#2a2926;stroke-width:3;stroke-linecap:square}
.barbg{fill:#fbf8f3;fill-opacity:.92}
.bartext{font:600 13px 'Golos Text',sans-serif;fill:#2a2926}
.grid{stroke:#2a2926;stroke-opacity:.14;stroke-width:1;opacity:1;transition:opacity 220ms cubic-bezier(.2,.7,.2,1)}
.grid[data-off="true"]{opacity:0}
.box{fill:none;stroke:#2f62b8;stroke-width:1.2;stroke-dasharray:3 2;opacity:1;transition:opacity 220ms cubic-bezier(.2,.7,.2,1)}
.box[data-off="true"]{opacity:0}
.kseg{flex:1;height:48px;min-width:44px;border:0;margin:0;padding:0;border-radius:16px;display:grid;place-items:center;white-space:nowrap;font:600 15px 'Golos Text',sans-serif;color:#2a2926;background:linear-gradient(155deg,#fbf8f3,#f7f3ec 55%%,#f2ece2);box-shadow:inset 1px 1px 0 rgba(255,255,255,.95),inset -1px -1px 0 rgba(80,60,30,.05),0 1px 2px rgba(80,60,30,.06),0 10px 22px -14px rgba(80,60,30,.35);cursor:default;transition:transform 140ms ease-out,box-shadow 140ms ease-out,background-color 140ms ease-out}
.kseg[aria-pressed="true"]{background:#b65b3b;color:#ffffff;box-shadow:inset 1.5px 1.5px 0 rgba(255,255,255,.35), inset -2px -2px 0 rgba(0,0,0,.08), 2px 3px 5px -1px rgba(40,50,80,0.28), 5px 7px 12px -5px rgba(40,50,80,0.3)}
.kseg:focus-visible{outline:3px solid #2f62b8;outline-offset:3px}
.btn{height:48px;min-width:44px;padding:0 20px;border:0;border-radius:16px;font:600 15px 'Golos Text',sans-serif;color:#2a2926;cursor:pointer;background:linear-gradient(155deg,#fbf8f3,#f7f3ec 55%%,#f2ece2);box-shadow:inset 1px 1px 0 rgba(255,255,255,.95),inset -1px -1px 0 rgba(80,60,30,.05),0 1px 2px rgba(80,60,30,.06),0 10px 22px -14px rgba(80,60,30,.35);transition:transform 200ms ease,box-shadow 200ms ease}
.btn:hover{transform:translateY(-1px)}
.btn:active{box-shadow:inset 3px 4px 8px rgba(40,50,80,.28), inset -1px -1px 0 rgba(255,255,255,.35);transform:scale(.96)}
.btn:focus-visible{outline:3px solid #2f62b8;outline-offset:3px}
.btn[aria-pressed="true"]{box-shadow:inset 3px 4px 8px rgba(40,50,80,.28), inset -1px -1px 0 rgba(255,255,255,.35)}
.card{box-sizing:border-box;border-radius:22px;padding:14px 20px;background:linear-gradient(155deg,#fbf8f3,#f7f3ec 55%%,#f2ece2);box-shadow:inset 1px 1px 0 rgba(255,255,255,.95),inset -1px -1px 0 rgba(80,60,30,.05),0 1px 2px rgba(80,60,30,.06),0 10px 22px -14px rgba(80,60,30,.35);display:flex;flex-direction:column;gap:5px}
.card b{font:600 15px/1.3 'Golos Text',sans-serif;color:#2a2926}
.card p{margin:0;font:500 13px/1.45 'Golos Text',sans-serif;color:#2a2926}
.card small{font:500 12px/1.4 'Golos Text',sans-serif;color:#6f685d}
.big{font:600 44px/1 'Source Serif 4',Georgia,serif;color:#2a2926;white-space:nowrap}
.tag{display:inline-block;font:600 12px/1.3 'Golos Text',sans-serif;color:#2a2926;background:#f2ece2;border-radius:8px;padding:2px 8px}
.under{font:600 14px/1.3 'Golos Text',sans-serif;color:#2a2926}
@media (prefers-reduced-motion: reduce){
.ring,.grid,.box{transition:none}
.kseg,.btn{transition:none}
.btn:hover,.btn:active{transform:none}
}
</style>
</helmet>
"""

FOOT = """</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1440,"height":900}}'>
class Component extends DCLogic {
  renderVals() {
    const on = this.state?.on !== false;
    return {
      off: on ? 'false' : 'true',
      pressed: on ? 'true' : 'false',
      toggleLabel: on ? '%s: вкл' : '%s: выкл',
      toggle: () => this.setState({ on: !on }),
    };
  }
}
</script>
</body>
</html>
"""

ROOT_OPEN = '<div style="width: 1440px; height: 900px; box-sizing: border-box; padding: 40px 48px 36px; background: #ebe5da; font-family: \'Golos Text\', system-ui, sans-serif; color: #2a2926; display: flex; flex-direction: column; gap: 18px; overflow: hidden">'

RADII = [(300, "300\u00a0м", "300m"), (1000, "1\u00a0км", "1km"), (3000, "3\u00a0км", "3km"), (10000, "10\u00a0км", "10km")]


def m_text(m):
    if m >= 1000:
        return fmt(m / 1000) + "\u00a0км"
    return "%d\u00a0м" % round(m)


def scale_board(r, label, slug):
    s = px(r)
    m100 = 100 / s
    m100_900 = 100 / (450 / (r * VIEW))
    pl = places(r)
    nl = sum(1 for c in pl if c["label"])
    inr = ring_count(pl)
    land = land_paths(r)
    bg = SEA if land else "#fbf8f3"
    grid = "".join('<line x1="%d" y1="0" x2="%d" y2="600"></line><line x1="0" y1="%d" x2="600" y2="%d"></line>' % (i, i, i, i) for i in range(0, 601, 100))
    btns = "".join('<button type="button" class="kseg" aria-pressed="%s">%s</button>' % ("true" if rr == r else "false", ll) for rr, ll, _ in RADII)
    labelled = ", ".join(c["name"] for c in pl if c["label"])
    if land:
        landcard = ('<div class="card"><b>Суша есть</b><p>С 3 км приложение запрашивает плитки суши (LAND_FROM = 3000, place-map.ts:13, :39-41). '
                    'Здесь это плитки 34_32 и 34_33 (Natural Earth, app/public/geo). Море — color-mix(#8cc3dc 38%%, #ebe5da) = %s, суша #fbf8f3, '
                    'берег #6f685d 45%% толщиной 1,2 px (экраны 24–25 архива).</p></div>') % SEA
    else:
        landcard = ('<div class="card"><b>Суши нет — как в приложении</b><p>Ниже 3 км плитки суши не запрашиваются (LAND_FROM = 3000, place-map.ts:13, :39-41): '
                    'на карте только точки мест, круг и «вы». Фон #fbf8f3, как на экране 23 архива. Берега на этом радиусе не рисуем: '
                    'Natural Earth даёт берег Кипра отрезками около 3 км (place-map.ts:12).</p></div>')
    dup = ""
    names = [c["name"] for c in pl if c["label"]]
    if r >= 3000:
        dup = '<p>Среди шести подписей — одно место дважды: Germasogeia и Germasógeia, Kato Polemidia и Káto Polemídia ложатся друг на друга (разбор — кадр «Подписи городов»).</p>'
    if r == 1000:
        dup = '<p>Пять из шести подписей — места с населением 0 из villages-cy.json: при равном населении порядок — как в файле.</p>'
    body = ROOT_OPEN + """
  <div style="display: flex; align-items: flex-end; justify-content: space-between; gap: 24px">
    <div style="display: flex; flex-direction: column; gap: 6px">
      <h2 style="margin: 0; font: 600 30px/1.2 'Source Serif 4', Georgia, serif; color: #2a2926">Масштаб карты места · %(label)s</h2>
      <p style="margin: 0; font: 500 13.5px/1.45 'Golos Text', sans-serif; color: #2a2926">Схема по коду приложения: вид 600×600, центр — Limassol (34.6841, 33.0379), места — web/src/geo/cities.json и villages-cy.json, отбор и подписи — правилом citiesOn (place-map.ts:72-82).</p>
    </div>
    <div class="big">%(label)s</div>
  </div>
  <div style="display: flex; gap: 36px; flex: 1; min-height: 0">
    <div style="flex: none; display: flex; flex-direction: column; gap: 10px">
      <div class="map" role="img" aria-label="Карта: суша, города и круг радиуса · %(label)s" style="background: %(bg)s">
        <svg width="600" height="600" viewBox="0 0 600 600" aria-hidden="true">
          %(land)s
          <g class="grid" data-off="{{ off }}">%(grid)s</g>
          %(cities)s
          <circle class="ring" cx="300" cy="300" r="187.5"></circle>
          <circle class="pin" cx="300" cy="300" r="14"></circle>
          <circle class="pindot" cx="300" cy="300" r="4"></circle>
          <rect class="barbg" x="16" y="548" width="196" height="36" rx="10"></rect>
          <line class="bar" x1="28" y1="572" x2="128" y2="572"></line>
          <line class="bar" x1="28" y1="566" x2="28" y2="572"></line>
          <line class="bar" x1="128" y1="566" x2="128" y2="572"></line>
          <text class="bartext" x="138" y="577">%(m100)s</text>
        </svg>
      </div>
      <div class="under">Возле Limassol · %(label)s</div>
    </div>
    <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 10px">
      <div style="display: flex; gap: 6px" role="group" aria-label="Радиус">%(btns)s</div>
      <div style="display: flex; gap: 12px; align-items: center">
        <button class="btn" type="button" aria-pressed="{{ pressed }}" onClick="{{ toggle }}">{{ toggleLabel }}</button>
        <span style="font: 500 13px/1.4 'Golos Text', sans-serif; color: #2a2926">Сетка — клетка 100 px</span>
      </div>
      <div class="card"><b>Масштаб: 100 px = %(m100)s</b><p>Пиксели на метр — короткая сторона вида / 2 / (радиус × 1,6) (pxPerM, place-map.ts:22-25; VIEW = 1,6, :11). Масштаб зависит от размера вида: на экране архива 900×900 — 100 px = %(m100_900)s.</p></div>
      <div class="card"><b>Круг радиуса %(label)s — 187,5 px</b><p>Круг всегда короткая сторона / 3,2 (Place.tsx:115): на любом радиусе он одного размера, меняется масштаб под ним. Смена радиуса — 360 мс cubic-bezier(.2,.7,.2,1), как в кадре «Смена радиуса».</p></div>
      <div class="card"><b>Видно мест: %(n)d · в круге: %(inr)d · подписей: %(nl)d</b><p>Точка — каждое место в кадре, подписаны первые шесть по населению (LABELS = 6, place-map.ts:15): %(labelled)s.</p>%(dup)s</div>
      %(landcard)s
    </div>
  </div>
</div>
""" % dict(label=label, bg=bg, land=land, grid=grid, cities=city_svg(pl), m100=m_text(m100), m100_900=m_text(m100_900),
           btns=btns, n=len(pl), inr=inr, nl=nl, labelled=labelled, dup=dup, landcard=landcard)
    html = HEAD % ("Масштаб карты · " + label) + body + FOOT % ("Сетка", "Сетка")
    open(OUT + "map-scale-%s.dc.html" % slug, "w", encoding="utf-8").write(html)


# ---- labels board ----
def mini(title, sub, inner, boxes):
    return """<div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px">
          <svg width="250" height="150" viewBox="0 0 250 150" role="img" aria-label="%s" style="display: block; border-radius: 18px; background: #fbf8f3">%s<g class="box" data-off="{{ off }}">%s</g></svg>
          <span style="font: 600 13px/1.3 'Golos Text', sans-serif; color: #2a2926">%s</span>
          <span style="font: 500 12.5px/1.35 'Golos Text', sans-serif; color: #2a2926">%s</span>
        </div>""" % (title + ": " + sub, inner, boxes, title, sub)


def dot(x, y, r=3):
    return '<circle class="cdot" cx="%d" cy="%d" r="%d"></circle>' % (x, y, r)


def txt(x, y, s, anchor="start"):
    return '<text class="ctext" x="%d" y="%d" text-anchor="%s">%s</text>' % (x, y, anchor, s)


def box(x, y, w, h=17):
    return '<rect x="%d" y="%d" width="%d" height="%d" rx="3"></rect>' % (x, y, w, h)


# A: same place twice (measured at 3 km and 10 km)
a_before = dot(60, 75) + txt(68, 79, "Germasogeia") + '<text class="ctext" x="68" y="79" text-anchor="start" style="fill: #2a2926">Germasógeia</text>'
a_after = dot(60, 75) + txt(68, 79, "Germasogeia")
a_b = box(66, 66, 84) + box(66, 66, 86)
a_a = box(66, 66, 84)
# B: two labels collide -> smaller flips to the left
b_before = dot(130, 70) + txt(138, 74, "Kato Polemidia") + dot(100, 80) + txt(108, 84, "Ýpsonas")
b_after = dot(130, 70) + txt(138, 74, "Kato Polemidia") + dot(100, 80) + txt(92, 84, "Ýpsonas", "end")
b_b = box(136, 61, 102) + box(106, 71, 58)
b_a = box(136, 61, 102) + box(34, 71, 60)
# C: no room on either side -> smallest label hidden, dot stays (r 2)
c_before = dot(50, 70) + txt(58, 74, "Limassol") + dot(128, 66) + txt(136, 70, "Mesa Geitonia") + dot(80, 80) + txt(88, 84, "Agia Fyla")
c_after = dot(50, 70) + txt(58, 74, "Limassol") + dot(128, 66) + txt(136, 70, "Mesa Geitonia") + dot(80, 80, 2)
c_b = box(56, 61, 62) + box(134, 57, 96) + box(86, 71, 66)
c_a = box(56, 61, 62) + box(134, 57, 96)

pairs = [
    ("1 · одно место дважды", a_before, a_b, a_after, a_a,
     "Germasogeia (cities.json) и Germasógeia (villages-cy.json) — одна точка 34.7207, 33.0845: обе подписаны поверх друг друга.",
     "Одна подпись: имена, равные без диакритики, в одной точке — одно место. Шестой слот берёт следующий."),
    ("2 · подписи задевают друг друга", b_before, b_b, b_after, b_a,
     "Рамки двух подписей пересекаются: в коде проверки нет.",
     "Меньший по населению переносится на другую сторону точки."),
    ("3 · места нет ни с одной стороны", c_before, c_b, c_after, c_a,
     "Третья подпись пересекает обе соседние с любой стороны.",
     "Меньший по населению теряет подпись, точка остаётся (r 2, как у неподписанных)."),
]
ROW = """<div style="display: flex; flex-direction: column; gap: 8px">
        <div style="font: 600 14px/1.3 'Golos Text', sans-serif; color: #2a2926">%s</div>
        <div style="display: flex; gap: 16px">%s%s</div>
      </div>"""

LAB = ROOT_OPEN + """
  <div style="display: flex; flex-direction: column; gap: 6px">
    <h2 style="margin: 0; font: 600 30px/1.2 'Source Serif 4', Georgia, serif; color: #2a2926">Подписи городов на карте места</h2>
    <p style="margin: 0; font: 500 13.5px/1.45 'Golos Text', sans-serif; color: #2a2926">Что подписываем, сколько и что делаем при наложении. Что есть в коде — со ссылкой на файл и строку; чего в коде нет — помечено «наше предложение».</p>
  </div>
  <div style="display: flex; gap: 36px; flex: 1; min-height: 0">
    <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 10px">
      <div class="card"><b>Подписей не больше 6</b><p>LABELS = 6 (app/src/screens/me/place-map.ts:15). Подписаны первые шесть мест в кадре по населению: список отсортирован от большего к меньшему (mergePlaces, :66-70), citiesOn ставит подпись первым шести (:72-82). Остальные места — точки без подписи: r 2 против r 3 у подписанных (Place.tsx:128-129).</p></div>
      <div class="card"><b>Сторона подписи — из кода</b><p>Справа от точки на 8 px; в правых 40%% кадра (x &gt; 0,6 ширины) — слева, выравнивание по концу; место под «вы» (ближе 20 px к центру) — отступ 22 px (Place.tsx:124-126).</p></div>
      <div class="card"><b>Наложение — в коде правила нет</b><p>Ни citiesOn (place-map.ts:72-82), ни отрисовка (Place.tsx:122-131) не сравнивают рамки подписей. Замер на данных приложения, центр Limassol, вид 600×600: на 3 км и 10 км две пары подписей лежат одна на другой — Germasogeia / Germasógeia и Kato Polemidia / Káto Polemídia (mergePlaces склеивает только точное совпадение имени и точки, :66-70).</p></div>
      <div class="card"><b>Кого прячем первым — наше предложение</b><p>Идём по тому же порядку — по населению. Каждую подпись сверяем с уже поставленными и с «вы» (круг 14 px + обводка 3 px), поле 4 px: задевает — пробуем другую сторону точки; не влезает — подпись прячем, точка остаётся. Так подписи получают места покрупнее; спрятанный слот берёт следующий, пока не наберётся 6. Повтор имени без диакритики в той же точке — одна подпись.</p></div>
      <div class="card"><b>Цвет подписи — наше предложение</b><p>В архиве подпись #6f685d 12,5 px (экраны 23–29). На море %(sea)s это %(rs)s:1 — ниже 4,5:1, поэтому на карте подпись #2a2926; #6f685d — только на светлых панелях.</p></div>
      <div style="display: flex; gap: 12px; align-items: center">
        <button class="btn" type="button" aria-pressed="{{ pressed }}" onClick="{{ toggle }}">{{ toggleLabel }}</button>
        <span style="font: 500 13px/1.4 'Golos Text', sans-serif; color: #2a2926">Пунктир — рамка подписи с полем 4 px</span>
      </div>
    </div>
    <div style="flex: none; width: 560px; display: flex; flex-direction: column; gap: 14px">
      %(rows)s
    </div>
  </div>
</div>
"""


def build(out, repo):
    global P, OUT, ALL
    P = str(repo)
    OUT = str(out) + "/"
    cities = json.load(open(P + "/web/src/geo/cities.json"))["cities"]
    vill = json.load(open(P + "/app/src/screens/me/villages-cy.json"))["cities"]
    seen = {(p[0], p[2], p[3]) for p in cities}
    ALL = sorted(cities + [p for p in vill if (p[0], p[2], p[3]) not in seen], key=lambda p: -p[4])
    for r, l, sl in RADII:
        scale_board(r, l, sl)
    rows = ""
    for t, b, bb, a, ab, sb, sa in pairs:
        rows += ROW % (t, mini("До", sb, b, bb), mini("После · наше предложение", sa, a, ab))
    lab_body = LAB % dict(sea=SEA, rs=fmt(R_SEA).replace(",0", ",0"), rows=rows)
    open(OUT + "map-labels.dc.html", "w", encoding="utf-8").write(HEAD % "Подписи городов" + lab_body + FOOT % ("Рамки", "Рамки"))
