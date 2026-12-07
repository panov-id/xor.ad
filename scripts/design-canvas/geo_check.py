#!/usr/bin/env python3
"""geo_check: sheet geometry measured at shooting time (T-038.0).

Usage: python3 -I geo_check.py <DIR>   (DIR holds <sheet>.geo.json written by shots.mjs next to the PNGs)
Prints "<sheet>: <what is wrong>" per violation and a final "geo_check: OK ..." / "geo_check: FAIL ...".
rc 0 = OK, 1 = FAIL (violations, a missing/unreadable geo.json of any checked sheet, or no geo.json at all), 2 = usage.

Schema of <sheet>.geo.json (written by shots.mjs, function measure(); all numbers are CSS px, page coordinates):
  {"sheet": "<name>", "h": <board h from canvas.json>,
   "frames":   [{"x","y","w","h"}, ...],                  # device frames (.ph .dev .phone .frame; .scr when it holds none of them)
   "notes":    [{"text","x","y","w","h"}, ...],           # service notes (dnote enote lnote note ann verdict badge tag side dash mark)
   "overflow": [{"sel","text","sw","cw","sh","ch"}, ...], # elements with own text and scrollWidth>clientWidth or scrollHeight>clientHeight
   "content":  {"docH": <documentElement.scrollHeight>},
   "rows":     {"<text>": {"found": bool, "visible": bool}, ...},   # strings that must be visible inside a frame
   "confirm":  null | {"text": {"x","y","w","h"}, "button": {"x","y","w","h"}}}  # «Подтвердить ход» text Range and its button
Rules (sheet lists come from the acceptance criteria of T-029 A5, T-032 A4, T-033 A3, T-035 A3, T-031 A3/T-038 A4):
  NOTES    a note does not overlap any frame;
  OVERFLOW no captions with overflow (scrollWidth>clientWidth+1 or scrollHeight>clientHeight+1);
  HEIGHT   content height docH <= board h (kit-nav-*, widths-rules);
  ROWS     every required string found and visible in a frame (td-move-138-*);
  CONFIRM  «Подтвердить ход» has >= 24 px between text and button edge on the left and on the right
           (widths-table-1440/1920/2560; top/bottom are not measured: a 56 px button holds a 17 px line).
Only stdlib.
"""
import json
import os
import sys

TOL = 1.0          # px tolerance for overflow / height
MIN_PAD = 24       # px, «Подтвердить ход»

NOTES = ["td-oq-64-390", "td-51-help-390", "ed-feed-talks-1440", "widths-table-1440x720", "q-79-ab-390",
         "td-chapaev-223-390"]                                                          # T-029 A5
MOVE138 = ["td-move-138-390", "td-move-138-820", "td-move-138-1440"]                   # T-033
OVERFLOW = (["nr-261", "nr-262", "nr-125", "nr-126", "nr-032", "map-scale-1km", "map-scale-3km", "map-scale-10km",
             "map-scale-300m", "q-31-ab-390"]                                           # T-032 A4
            + MOVE138                                                                   # T-033 A3
            + ["kit-nav-phone", "kit-nav-tablet", "kit-nav-laptop", "widths-rules", "map-labels", "map-night",
               "map-loading", "map-no-land-data", "nav-me-place-1440"])                 # T-035 A3
HEIGHT = ["kit-nav-phone", "kit-nav-tablet", "kit-nav-laptop", "widths-rules"]          # T-035 A3
ROWS = MOVE138
ROW_TEXTS = ("Это устройство", "Не переедет")                                           # T-033 A3
CONFIRM = ["widths-table-1440", "widths-table-1920", "widths-table-2560"]               # T-031 / T-038 A4


def overlap(a, b):
    w = min(a["x"] + a["w"], b["x"] + b["w"]) - max(a["x"], b["x"])
    h = min(a["y"] + a["h"], b["y"] + b["h"]) - max(a["y"], b["y"])
    return w * h if w > 0 and h > 0 else 0


def check_sheet(sheet, g):
    out = []
    if sheet in NOTES:
        for n in g.get("notes", []):
            for f in g.get("frames", []):
                a = overlap(n, f)
                if a > 1:
                    out.append(f"{sheet}: пометка «{n.get('text', '')[:50]}» перекрывает кадр ({a:.0f} px²)")
                    break
    if sheet in OVERFLOW:
        for o in g.get("overflow", []):
            if o["sw"] > o["cw"] + TOL or o["sh"] > o["ch"] + TOL:
                out.append(f"{sheet}: подпись {o.get('sel', '?')} «{o.get('text', '')[:40]}» вылезает "
                           f"(scroll {o['sw']}x{o['sh']} > client {o['cw']}x{o['ch']})")
    if sheet in HEIGHT:
        docH, h = g.get("content", {}).get("docH"), g.get("h")
        if docH is None or h is None:
            out.append(f"{sheet}: нет content.docH или h")
        elif docH > h + TOL:
            out.append(f"{sheet}: содержимое {docH} px выше кадра {h} px")
    if sheet in ROWS:
        rows = g.get("rows", {})
        for t in ROW_TEXTS:
            r = rows.get(t)
            if not r or not r.get("found"):
                out.append(f"{sheet}: строка «{t}» не найдена в кадре")
            elif not r.get("visible"):
                out.append(f"{sheet}: строка «{t}» не видна (за кадром или обрезана)")
    if sheet in CONFIRM:
        c = g.get("confirm")
        if not c:
            out.append(f"{sheet}: кнопка «Подтвердить ход» не найдена")
        else:
            t, b = c["text"], c["button"]
            left = t["x"] - b["x"]
            right = (b["x"] + b["w"]) - (t["x"] + t["w"])
            for side, v in (("слева", left), ("справа", right)):
                if v < MIN_PAD:
                    out.append(f"{sheet}: «Подтвердить ход» отступ {side} {v:.1f} px < {MIN_PAD}")
    return out


def main(argv):
    if len(argv) != 2 or not os.path.isdir(argv[1]):
        print("usage: geo_check.py <каталог с *.geo.json>", file=sys.stderr)
        return 2
    d = argv[1]
    if not any(f.endswith(".geo.json") for f in os.listdir(d)):
        print(f"geo_check: FAIL нет ни одного *.geo.json в {d}")
        return 1
    sheets = []
    for lst in (NOTES, OVERFLOW, HEIGHT, ROWS, CONFIRM):
        for s in lst:
            if s not in sheets:
                sheets.append(s)
    bad = []
    for s in sheets:
        p = os.path.join(d, s + ".geo.json")
        if not os.path.isfile(p):
            bad.append(f"{s}: нет {s}.geo.json")
            continue
        try:
            with open(p, encoding="utf-8") as fh:
                g = json.load(fh)
            bad += check_sheet(s, g)
        except (ValueError, KeyError, TypeError) as e:
            bad.append(f"{s}: {s}.geo.json не разобран ({type(e).__name__}: {e})")
    for line in bad:
        print(line)
    if bad:
        print(f"geo_check: FAIL {len(bad)} нарушений, листов проверено {len(sheets)}")
        return 1
    print(f"geo_check: OK листов проверено {len(sheets)}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
