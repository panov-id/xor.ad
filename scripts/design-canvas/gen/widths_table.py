#!/usr/bin/env python3
"""Generates widths-table-*.dc.html: one template, variants by window size.
Usage: gen.py <project dir>"""
import sys
from pathlib import Path

OUT = _P["out"]
FRAMES = [(360, 780), (430, 932), (600, 960), (819, 1180), (1000, 900), (1440, 900),
          (1920, 1080), (2560, 1440), (1440, 720), (820, 1366)]

PANEL = ("background:linear-gradient(155deg,#fbf8f3,#f7f3ec 55%,#f2ece2);box-shadow:inset 1px 1px 0 rgba(255,255,255,.95),"
         "inset -1px -1px 0 rgba(80,60,30,.05),0 1px 2px rgba(80,60,30,.06),0 10px 22px -14px rgba(80,60,30,.35)")
GLASS = ("background:linear-gradient(160deg,rgba(255,255,255,.72),rgba(250,246,240,.55));-webkit-backdrop-filter:blur(16px) saturate(160%);"
         "backdrop-filter:blur(16px) saturate(160%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.75),0 6px 18px -8px rgba(60,45,25,.35)")
SCR_BG = ("radial-gradient(70% 45% at 15% 0%,rgba(255,236,205,.9),rgba(255,236,205,0) 70%),"
          "radial-gradient(60% 40% at 100% 100%,rgba(214,226,236,.55),rgba(214,226,236,0) 70%),"
          "url('data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27180%27 height=%27180%27%3E%3Cfilter id=%27n%27%3E%3CfeTurbulence type=%27fractalNoise%27 baseFrequency=%27.85%27 numOctaves=%272%27 stitchTiles=%27stitch%27/%3E%3CfeColorMatrix values=%270 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .08 0%27/%3E%3C/filter%3E%3Crect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23n)%27/%3E%3C/svg%3E') 0 0/180px 180px,"
          "url('data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27112%27 height=%27112%27%3E%3Cg fill=%27none%27 stroke=%27%239c8a6c%27 stroke-opacity=%270.1%27 stroke-width=%271.1%27%3E%3Cpath d=%27M56 0L112 56L56 112L0 56Z%27/%3E%3Ccircle cx=%2756%27 cy=%2756%27 r=%2716%27/%3E%3C/g%3E%3Cg fill=%27%239c8a6c%27 fill-opacity=%270.1%27%3E%3Cellipse cx=%2756%27 cy=%2747%27 rx=%273.2%27 ry=%277%27 transform=%27rotate(0 56 56)%27/%3E%3Cellipse cx=%2756%27 cy=%2747%27 rx=%273.2%27 ry=%277%27 transform=%27rotate(45 56 56)%27/%3E%3Cellipse cx=%2756%27 cy=%2747%27 rx=%273.2%27 ry=%277%27 transform=%27rotate(90 56 56)%27/%3E%3Cellipse cx=%2756%27 cy=%2747%27 rx=%273.2%27 ry=%277%27 transform=%27rotate(135 56 56)%27/%3E%3Cellipse cx=%2756%27 cy=%2747%27 rx=%273.2%27 ry=%277%27 transform=%27rotate(180 56 56)%27/%3E%3Cellipse cx=%2756%27 cy=%2747%27 rx=%273.2%27 ry=%277%27 transform=%27rotate(225 56 56)%27/%3E%3Cellipse cx=%2756%27 cy=%2747%27 rx=%273.2%27 ry=%277%27 transform=%27rotate(270 56 56)%27/%3E%3Cellipse cx=%2756%27 cy=%2747%27 rx=%273.2%27 ry=%277%27 transform=%27rotate(315 56 56)%27/%3E%3Ccircle cx=%270%27 cy=%270%27 r=%273%27/%3E%3Ccircle cx=%27112%27 cy=%27112%27 r=%273%27/%3E%3Ccircle cx=%270%27 cy=%27112%27 r=%273%27/%3E%3Ccircle cx=%27112%27 cy=%270%27 r=%273%27/%3E%3C/g%3E%3C/svg%3E') 0 0/112px 112px,#ebe5da")

ICON = {
    "back": '<path d="M28 10L14 24L28 38"></path>',
    "more": '<circle cx="11" cy="24" r="3.6" fill="currentColor" stroke="none"></circle><circle cx="24" cy="24" r="3.6" fill="currentColor" stroke="none"></circle><circle cx="37" cy="24" r="3.6" fill="currentColor" stroke="none"></circle>',
    "person": '<circle cx="24" cy="16" r="8"></circle><path d="M9 41C10 32 17 28 24 28S38 32 39 41"></path>',
    "feed": '<circle cx="24" cy="24" r="6"></circle><path d="M24 6A18 18 0 0 1 42 24M6 24A18 18 0 0 1 24 6"></path><path d="M42 24A18 18 0 0 1 24 42M24 42A18 18 0 0 1 6 24"></path>',
    "tables": '<rect x="7" y="7" width="34" height="34" rx="9"></rect><circle cx="16" cy="16" r="3" fill="currentColor" stroke="none"></circle><circle cx="32" cy="16" r="3" fill="currentColor" stroke="none"></circle><circle cx="24" cy="24" r="3" fill="currentColor" stroke="none"></circle><circle cx="16" cy="32" r="3" fill="currentColor" stroke="none"></circle><circle cx="32" cy="32" r="3" fill="currentColor" stroke="none"></circle>',
    "chats": '<path d="M7 10H33V28H17L9 35V28H7Z"></path><path d="M33 17H41V34H39V40L32 34H22V28"></path>',
    "pen": '<path d="M9 39L11 30L31 10L38 17L18 37Z"></path><path d="M27 14L34 21"></path>',
    "zoom": '<circle cx="21" cy="21" r="11"></circle><path d="M29 29L39 39"></path>',
    "eye": '<path d="M4 24C9 14 16 10 24 10S39 14 44 24C39 34 32 38 24 38S9 34 4 24Z"></path><circle cx="24" cy="24" r="6"></circle>',
    "check": '<path d="M10 25L20 35L38 14"></path>',
    "send": '<path d="M10 24H36M26 14L36 24L26 34"></path>',
}


def svg(name, size, color):
    return (f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 48 48" fill="none" stroke="{color}" '
            f'stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="flex: none; display: block; color: {color}">'
            f'{ICON[name]}</svg>')


def board_svg(side, radius):
    parts = []
    for r in range(8):
        for c in range(8):
            dark = (r + c) % 2 == 1
            fill = 'fill="#c2613f" fill-opacity="0.22"' if dark else 'fill="#fbf8f3"'
            parts.append(f'<rect x="{c*40}" y="{r*40}" width="40" height="40" {fill}></rect>')
    # Screen 90: move held 22 -> 18 with a capture; pieces as in the archive.
    parts.append('<circle cx="100" cy="220" r="13.6" fill="none" stroke="#c2613f" stroke-width="2.5" stroke-dasharray="5 5"></circle>')
    parts.append('<path d="M100 220 L140 180 L180 140" stroke="#c2613f" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round" fill="none"></path>')
    parts.append('<circle cx="180" cy="140" r="18.4" fill="none" stroke="#c2613f" stroke-width="3"></circle>')
    parts.append('<circle cx="140" cy="180" r="14.4" fill="#2a2926" fill-opacity=".25"></circle>')
    for x, y in ((20, 300), (100, 300), (220, 260), (300, 180), (180, 140)):
        parts.append(f'<circle cx="{x}" cy="{y}" r="14.4" fill="#c2613f"></circle>')
    for x, y in ((180, 60), (260, 60), (220, 100), (300, 100)):
        parts.append(f'<circle cx="{x}" cy="{y}" r="14.4" fill="#2a2926"></circle>')
    return (f'<svg role="img" aria-label="{{{{ s.boardLabel }}}}" viewBox="0 0 320 320" width="{side}" height="{side}" '
            f'style="display: block; border-radius: {radius}px; background: #fbf8f3; box-shadow: 0 0 0 1px #ebe3d6,0 16px 30px -18px rgba(60,40,20,.45)">'
            + "".join(parts) + '</svg>')


def header(ind):
    p = " " * ind
    return (f'{p}<div style="display: flex; align-items: center; gap: 12px; min-height: 48px">\n'
            f'{p}  <button type="button" class="glass back" aria-label="{{{{ s.back }}}}">{svg("back", 23, "#2a2926")}</button>\n'
            f'{p}  <h1 class="title">{{{{ s.title }}}}</h1>\n'
            f'{p}  <span style="margin-left: auto; display: flex; gap: 8px; align-items: center">\n'
            f'{p}    <button type="button" class="glass help" aria-label="{{{{ s.help }}}}">?</button>\n'
            f'{p}    <button type="button" class="glass back" aria-label="{{{{ s.more }}}}" aria-haspopup="dialog">{svg("more", 23, "#2a2926")}</button>\n'
            f'{p}  </span>\n'
            f'{p}</div>\n')


def players(ind, column):
    p = " " * ind
    d = "column" if column else "row"
    return (f'{p}<div class="rise" style="--d: 0; display: flex; flex-direction: {d}; gap: 8px">\n'
            f'{p}  <div class="pill" style="background: #b65b3b">{svg("person", 20, "#ffffff")}<div style="line-height: 1.25; min-width: 0"><span class="pn" style="color: #ffffff">{{{{ s.you }}}}</span><br><span class="pm" style="color: #ffffff">{{{{ s.youLine }}}}</span></div></div>\n'
            f'{p}  <div class="pill" style="{PANEL}">{svg("person", 20, "#2a2926")}<div style="line-height: 1.25; min-width: 0"><span class="pn" style="color: #2a2926">{{{{ s.them }}}}</span><br><span class="pm" style="color: #6f685d">{{{{ s.themLine }}}}</span></div></div>\n'
            f'{p}</div>\n')


def confirm(ind):
    p = " " * ind
    return (f'{p}<div class="rise" style="--d: 2; display: flex; flex-direction: column; gap: 8px; flex: none">\n'
            f'{p}  <p class="held">{{{{ s.held }}}}</p>\n'
            f'{p}  <div style="display: flex; gap: 10px">\n'
            f'{p}    <button type="button" class="b2">{svg("back", 20, "#2a2926")}{{{{ s.undo }}}}</button>\n'
            f'{p}    <button type="button" class="b1">{svg("check", 22, "#ffffff")}{{{{ s.confirm }}}}</button>\n'
            f'{p}  </div>\n'
            f'{p}</div>\n')


STRIP = 54  # strip with the board buttons under the board: 44 button + 10 gap (T-031: the board holds only pieces)


def board_block(ind, side, radius, floating):
    p = " " * ind
    talk = ""
    if floating:
        talk = (f'{p}      <button type="button" class="fab" aria-label="{{{{ s.talkOpen }}}}" aria-haspopup="dialog">{svg("chats", 20, "#2a2926")}<i class="badge">3</i></button>\n'
                f'{p}      <button type="button" class="fab" aria-label="{{{{ s.floatShow }}}}" aria-pressed="true">{svg("eye", 20, "#2a2926")}</button>\n')
    return (f'{p}<div class="rise" style="--d: 1; flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 10px">\n'
            f'{p}  <div style="position: relative; width: {side}px; height: {side}px; flex: none">\n'
            f'{p}    {board_svg(side, radius)}\n'
            f'{p}  </div>\n'
            f'{p}  <div style="width: {side}px; height: 44px; flex: none; display: flex; justify-content: space-between; align-items: center">\n'
            f'{p}    <span style="display: flex; gap: 8px">\n'
            + talk +
            f'{p}    </span>\n'
            f'{p}    <button type="button" class="fab" aria-label="{{{{ s.zoom }}}}">{svg("zoom", 22, "#2a2926")}</button>\n'
            f'{p}  </div>\n'
            f'{p}</div>\n')


def nav_phone():
    tabs = [("feed", "tabFeed", False), ("tables", "tabTables", True), ("chats", "tabChats", False), ("person", "tabMe", False)]
    out = []
    for icon, key, cur in tabs:
        col = "#b65b3b" if cur else "#6f685d"
        dot = '<i style="position: absolute; bottom: 4px; width: 4px; height: 4px; border-radius: 50%; background: #b65b3b; display: block"></i>' if cur else ""
        out.append(f'<button type="button" class="ptab" aria-label="{{{{ s.{key} }}}}"{" aria-current=\"page\"" if cur else ""}>{svg(icon, 25, col)}{dot}</button>')
    return (f'  <nav aria-label="{{{{ s.tabMain }}}}" style="position: absolute; left: 12px; right: 12px; bottom: 12px; height: 60px; box-sizing: border-box; border-radius: 24px; display: flex; align-items: center; padding: 0 10px; {GLASS}">'
            + "".join(out) + '</nav>\n')


def nav_rail(top, bottom, left, flow=False):
    tabs = [("feed", "tabFeed", False), ("tables", "tabTables", True), ("chats", "tabChats", False), ("person", "tabMe", False)]
    out = [f'<button type="button" class="rcta" aria-label="{{{{ s.newPhrase }}}}">{svg("pen", 24, "#ffffff")}</button>']
    for icon, key, cur in tabs:
        col = "#b65b3b" if cur else "#6f685d"
        out.append(f'<button type="button" class="ritem" aria-label="{{{{ s.{key} }}}}"{" aria-current=\"page\"" if cur else ""}>{svg(icon, 25, col)}</button>')
    place = "flex: none" if flow else f"position: absolute; left: {left}px; top: {top}px; bottom: {bottom}px"
    return (f'  <nav aria-label="{{{{ s.tabMain }}}}" style="{place}; width: 80px; box-sizing: border-box; border-radius: 24px; {PANEL}; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 16px 0">'
            + "".join(out) + '</nav>\n')


def nav_side():
    tabs = [("feed", "tabFeed", False), ("tables", "tabTables", True), ("chats", "tabChats", False), ("person", "tabMe", False)]
    out = [f'<button type="button" class="lcta">{svg("pen", 20, "#ffffff")}{{{{ s.newPhrase }}}}</button>']
    for icon, key, cur in tabs:
        col = "#b65b3b" if cur else "#6f685d"
        out.append(f'<button type="button" class="litem"{" aria-current=\"page\"" if cur else ""}>{svg(icon, 23, col)}{{{{ s.{key} }}}}</button>')
    out.append('<span style="margin-top: auto; padding: 0 14px; font: 600 13px \'Golos Text\', system-ui, sans-serif; color: #6f685d">sosed</span>')
    return (f'    <nav aria-label="{{{{ s.tabMain }}}}" style="width: 232px; flex: none; box-sizing: border-box; border-radius: 24px; {PANEL}; display: flex; flex-direction: column; gap: 4px; padding: 18px 14px">'
            + "".join(out) + '</nav>\n')


def note(text_key, style):
    return (f'  <p class="note" style="{style}">{{{{ s.{text_key} }}}}</p>\n')


NOTE = [""]  # service note of the sheet: sits beside the device frame, not inside it (RULES_RU.md, "Пометки вне кадра")
NOTE_GAP, NOTE_W = 24, 360


def body(W, H):
    NOTE[0] = ""
    if W < 600:
        pad = 14
        bottom = 14  # T-017.4.1: no <nav> on the table at phone width
        fixed = 48 + 56 + 82 + 30 + STRIP
        side = min(W - 2 * pad, H - pad - bottom - fixed)
        col = (f'  <main style="position: absolute; left: {pad}px; right: {pad}px; top: {pad}px; bottom: {bottom}px; display: flex; flex-direction: column; gap: 10px">\n'
               + header(4) + players(4, False) + board_block(4, side, 12, True) + confirm(4) + '  </main>\n')
        return col, side, "phone"
    if W < 1000:
        pad = 16  # window field from 600: archive kypros-tablet/-laptop left:16px;right:16px
        cw = W - 2 * pad - 80 - 16
        tall = H > 1180
        col_h = (1180 if tall else H) - 2 * pad
        fixed = 48 + 56 + 82 + 36 + STRIP
        side = min(cw, col_h - fixed)
        top = (H - col_h) // 2
        out = nav_rail(pad, pad, pad)
        out += (f'  <main style="position: absolute; left: {pad + 80 + 16}px; right: {pad}px; top: {top}px; height: {col_h}px; display: flex; flex-direction: column; gap: 12px">\n'
                + header(4) + players(4, False) + board_block(4, side, 18, True) + confirm(4) + '  </main>\n')
        if tall:
            NOTE[0] = note("ruleTall", f"position: absolute; left: {W + NOTE_GAP}px; top: 0; width: {NOTE_W}px")
            out += (f'  <i aria-hidden="true" style="position: absolute; left: {pad + 80 + 16}px; right: {pad}px; top: {top - 2}px; border-top: 2px dashed #b65b3b"></i>\n'
                    f'  <i aria-hidden="true" style="position: absolute; left: {pad + 80 + 16}px; right: {pad}px; top: {top + col_h}px; border-top: 2px dashed #b65b3b"></i>\n')
        return out, side, "tablet"
    pad = 16
    cw = min(W - 2 * pad, 1680)
    left = (W - cw) // 2
    ch = H - 2 * pad
    menu = 232 if W >= 1280 else 80
    # board and panel share one card: inset 20, gap 20; panel 340 (archive kypros-laptop screen 90 width:340px)
    side = min(cw - menu - 16 - 40 - 20 - 340, ch - 40 - STRIP)
    nav = nav_side() if W >= 1280 else "  " + nav_rail(0, 0, 0, flow=True)
    out = (f'  <div style="position: absolute; left: {left}px; width: {cw}px; top: {pad}px; height: {ch}px; display: flex; gap: 16px">\n'
           + nav
           + f'    <main style="flex: 1; min-width: 0; box-sizing: border-box; border-radius: 24px; {PANEL}; padding: 20px; display: flex; gap: 20px">\n'
           + board_block(6, side, 18, False)
           + f'      <aside aria-label="{{{{ s.panel }}}}" style="width: 340px; flex: none; box-sizing: border-box; display: flex; flex-direction: column; gap: 12px; min-height: 0">\n'
           + header(8) + players(8, True)
           + f'        <section aria-label="{{{{ s.talkWith }}}}" style="flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 8px; padding: 12px; border-radius: 20px; background: #fffdf9; box-shadow: inset 0 0 0 1px #ebe3d6; overflow: hidden">\n'
           + f'          <h2 style="margin: 0; font: 600 13px/1.25 \'Golos Text\', sans-serif; color: #6f685d; background: #fffdf9">{{{{ s.talkWith }}}}</h2>\n'
           + f'          <div style="flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: flex-end; gap: 6px; overflow: hidden">\n'
           + f'            <span aria-hidden="true" style="flex: 1 1 0; min-height: 0"></span>\n'
           + f'            <sc-for list="{{{{ msgs }}}}" as="m" hint-placeholder-count="3"><p class="msg" style="margin-left: {{{{ m.ml }}}}; border-radius: {{{{ m.r }}}}; background: {{{{ m.bg }}}}; color: {{{{ m.fg }}}}"><b style="font-weight: 600">{{{{ m.who }}}}</b> {{{{ m.text }}}}</p></sc-for>\n'
           + f'          </div>\n'
           + f'          <div style="display: flex; gap: 6px; align-items: center">\n'
           + f'            <label style="flex: 1; min-width: 0; height: 44px; box-sizing: border-box; border-radius: 22px; {PANEL}; display: flex; align-items: center; padding: 0 4px 0 16px"><input class="inp" type="text" placeholder="{{{{ s.message }}}}" aria-label="{{{{ s.message }}}}"><button type="button" class="send" aria-label="{{{{ s.send }}}}">{svg("send", 18, "#ffffff")}</button></label>\n'
           + f'          </div>\n'
           + f'        </section>\n'
           + confirm(8)
           + f'      </aside>\n'
           + f'    </main>\n'
           + f'  </div>\n')
    if H < 900:
        NOTE[0] = note("ruleShort", f"position: absolute; left: {W + NOTE_GAP}px; top: 0; width: {NOTE_W}px")
    return out, side, "laptop"


CSS = """body{margin:0}
@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.rise{animation:rise 360ms cubic-bezier(.2,.7,.2,1) both;animation-delay:calc(var(--d)*80ms)}
.scr{background:%SCR%}
.title{margin:0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 20px/1.22 'Source Serif 4',Georgia,serif;letter-spacing:-.005em;color:#2a2926}
.glass{flex:none;border:0;padding:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:#2a2926;%GLASS%;transition:transform 120ms ease-out,box-shadow 120ms ease-out}
.back{width:48px;height:48px}
.help{width:44px;height:44px;font:600 18px 'Source Serif 4',Georgia,serif}
.pill{flex:1;min-width:0;display:flex;align-items:center;gap:10px;height:56px;box-sizing:border-box;padding:0 14px;border-radius:20px}
.pn{font:600 14.5px/1.25 'Golos Text',sans-serif}
.pm{font:500 12.5px/1.25 'Golos Text',sans-serif}
.held{margin:0;text-align:center;font:600 14px/1.25 'Golos Text',sans-serif;color:#2a2926}
.b1,.b2{height:56px;border:0;border-radius:22px;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;white-space:nowrap;transition:transform 120ms ease-out,box-shadow 120ms ease-out}
.b2{flex:1;font:600 16px 'Golos Text',sans-serif;color:#2a2926;%PANEL%}
.b1{flex:1.5;font:600 17px 'Golos Text',sans-serif;color:#ffffff;background:#b65b3b;box-shadow:inset 1.5px 1.5px 0 rgba(255,255,255,.35),inset -2px -2px 0 rgba(0,0,0,.08),2px 3px 5px -1px rgba(40,50,80,.28),5px 7px 12px -5px rgba(40,50,80,.3)}
.fab{position:relative;width:44px;height:44px;border:0;padding:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;background:#fbf8f3;box-shadow:0 6px 16px -6px rgba(40,30,20,.5),inset 0 0 0 1px #ebe3d6;transition:transform 120ms ease-out,box-shadow 120ms ease-out}
.badge{position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:9px;background:#b65b3b;color:#ffffff;font:700 11px/18px 'Golos Text',sans-serif;font-style:normal;text-align:center}
.ptab{flex:1;height:48px;border:0;padding:0;margin:0;border-radius:16px;background:transparent;display:grid;place-items:center;position:relative;cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out,background-color 140ms ease-out}
.ritem{width:56px;height:52px;border:0;padding:0;margin:0;border-radius:16px;background:transparent;display:grid;place-items:center;cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out,background-color 140ms ease-out}
.ritem[aria-current]{background:#f0d9cd}
.rcta{width:56px;height:56px;border:0;padding:0;margin:0 0 10px;border-radius:50%;background:#b65b3b;box-shadow:inset 1.5px 1.5px 0 rgba(255,255,255,.35),inset -2px -2px 0 rgba(0,0,0,.08),2px 3px 5px -1px rgba(40,50,80,.28),5px 7px 12px -5px rgba(40,50,80,.3);display:grid;place-items:center;cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out}
.litem{display:flex;align-items:center;gap:14px;height:50px;padding:0 14px;border:0;margin:0;border-radius:16px;background:transparent;font:600 15px 'Golos Text',sans-serif;color:#2a2926;text-align:left;cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out,background-color 140ms ease-out}
.litem[aria-current]{background:#f0d9cd}
.lcta{height:52px;border:0;padding:0;margin:0 0 14px;border-radius:26px;background:#b65b3b;box-shadow:inset 1.5px 1.5px 0 rgba(255,255,255,.35),inset -2px -2px 0 rgba(0,0,0,.08),2px 3px 5px -1px rgba(40,50,80,.28),5px 7px 12px -5px rgba(40,50,80,.3);display:flex;align-items:center;justify-content:center;gap:8px;font:600 15px 'Golos Text',sans-serif;color:#ffffff;cursor:pointer;transition:transform 140ms ease-out,box-shadow 140ms ease-out}
.msg{margin:0;max-width:86%;padding:9px 13px;font:500 14px/1.35 'Golos Text',sans-serif}
.inp{flex:1;min-width:0;height:40px;border:0;padding:0;background:transparent;font:500 14px 'Golos Text',sans-serif;color:#2a2926}
.inp::placeholder{color:#6f685d}
.send{flex:none;width:44px;height:44px;border:0;padding:0;border-radius:50%;background:#b65b3b;display:grid;place-items:center;cursor:pointer}
.note{margin:0;box-sizing:border-box;padding:10px 14px;border-radius:14px;background:#fbf8f3;box-shadow:inset 0 0 0 1.5px #b65b3b;font:600 13.5px/1.4 'Golos Text',sans-serif;color:#2a2926;z-index:5}
.glass:hover,.fab:hover,.b1:hover,.b2:hover,.rcta:hover,.lcta:hover{transform:translateY(-1px)}
.ptab:hover,.ritem:hover:not([aria-current]),.litem:hover:not([aria-current]){background:#fbf8f3;transform:translateY(-1px)}
.glass:active,.fab:active,.b1:active,.b2:active,.ptab:active,.ritem:active,.rcta:active,.litem:active,.lcta:active,.send:active{box-shadow:inset 3px 4px 8px rgba(40,50,80,.28),inset -1px -1px 0 rgba(255,255,255,.35);transform:scale(.96)}
.glass:focus-visible,.fab:focus-visible,.b1:focus-visible,.b2:focus-visible,.ptab:focus-visible,.ritem:focus-visible,.rcta:focus-visible,.litem:focus-visible,.lcta:focus-visible,.send:focus-visible{outline:3px solid #2f62b8;outline-offset:3px}
.inp:focus-visible{outline:none}
label:focus-within{outline:3px solid #2f62b8;outline-offset:3px}
@media (prefers-reduced-motion: reduce){.rise{animation:none}.glass,.fab,.b1,.b2,.ptab,.ritem,.rcta,.litem,.lcta{transition:none}}"""


def page(W, H):
    inner, side, band = body(W, H)
    HIDE = "на столе меню прячется (архив 87, Table.tsx:239; shell.css:93); " if band == "phone" else ""
    rules = ""
    if "s.ruleShort" in NOTE[0]:
        full = min(min(W - 32, 1680) - (232 if W >= 1280 else 80) - 16 - 40 - 20 - 340, 900 - 32 - 40 - STRIP)
        rules += (f"        ruleShort: 'Ноутбук ниже 900: меню прижато к окну, «Я» не уходит; доска уменьшилась до высоты окна — "
                  f"{side} px вместо {full} px при {W}×900.',\n")
    if "s.ruleTall" in NOTE[0]:
        rules += "        ruleTall: 'Планшет выше 1180: стол стоит по центру, лишняя высота ушла в поля сверху и снизу (пунктир — высота стола как при 1180).',\n"

    band_ru = {"phone": "телефон", "tablet": "планшет", "laptop": "ноутбук"}[band]
    if band == "laptop":
        band_ru = ("планшет, меню 80" if W < 1280 else "ноутбук, меню 232") + "; доска и панель 340 в одной карточке: поля 20, зазор 20"
    css = CSS.replace("%SCR%", SCR_BG).replace("%GLASS%", GLASS).replace("%PANEL%", PANEL)
    frame_html = (f'''<div class="scr" style="position: relative; width: {W}px; height: {H}px; overflow: hidden; font-family: 'Golos Text', system-ui, sans-serif; color: #2a2926">
{inner}</div>
''')
    pw = W
    if NOTE[0]:
        css += "\n.bd{background:%s}" % SCR_BG  # board of a sheet with a note beside the frame
        pw = W + NOTE_GAP + NOTE_W
        frame_html = (f'''<div class="bd" style="position: relative; width: {pw}px; height: {H}px; font-family: 'Golos Text', system-ui, sans-serif; color: #2a2926">
<div class="scr" style="position: absolute; left: 0; top: 0; width: {W}px; height: {H}px; overflow: hidden">
{inner}</div>
{NOTE[0]}</div>
''')
    return f"""<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>Стол · {W}×{H}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@500;600;700&amp;family=Source+Serif+4:wght@600&amp;display=swap">
<style>
{css}
</style>
</helmet>
<!-- Стол {W}×{H}: {band_ru}; доска {side}px. Экраны 87 и 90 архива kypros; {HIDE}правила — widths-rules.dc.html. -->
{frame_html}</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{pw},"height":{H}}}}}'>
class Component extends DCLogic {{
  renderVals() {{
    // Строки — app/src/i18n.ts (ru): app.game.title, app.reg.back, app.tour.help, app.chat.more, app.start.you,
    // app.table.your_move, app.table.move_held, app.table.move_undo, app.table.move_confirm, app.table.zoom_in,
    // app.table.talk_open, app.table.float_show, app.table.talk_with, app.table.message, app.tab.*, app.faded.new.
    const name = 'Мари';
    return {{
      s: {{
        title: 'Игра · Шашки',
        back: 'Назад',
        help: 'Как устроен этот экран',
        more: 'Ещё',
        you: 'Вы',
        youLine: 'ваш ход · 4 мин',
        them: name,
        themLine: '44 · 120 м',
        boardLabel: 'Доска: шашки, ход выбран 22 → 18 со взятием',
        held: 'Ход выбран · 22 → 18',
        undo: 'Отменить',
        confirm: 'Подтвердить ход',
        zoom: 'Увеличить доску',
        talkOpen: 'Открыть беседу',
        floatShow: 'Показывать сообщения на доске',
        talkWith: 'Беседа с ' + name,
        message: 'Сообщение',
        send: 'Отправить',
        panel: 'Партия',
        tabMain: 'Разделы',
        tabFeed: 'Лента',
        tabTables: 'Столы',
        tabChats: 'Беседы',
        tabMe: 'Я',
        newPhrase: 'Новая фраза',
{rules}      }},
      msgs: [
        {{ who: name, text: 'Хороший ход, не заметила.', ml: '0', r: '16px 16px 16px 4px', bg: '#f7f3ec', fg: '#2a2926' }},
        {{ who: '', text: 'Повезло. Ваш ход.', ml: 'auto', r: '16px 16px 4px 16px', bg: '#b65b3b', fg: '#ffffff' }},
        {{ who: name, text: 'Кофе после партии?', ml: '0', r: '16px 16px 16px 4px', bg: '#f7f3ec', fg: '#2a2926' }},
      ],
    }};
  }}
}}
</script>
</body>
</html>
"""


for W, H in FRAMES:
    name = f"widths-table-{W}.dc.html" if (W, H) not in ((1440, 720), (820, 1366)) else f"widths-table-{W}x{H}.dc.html"
    t = page(W, H)
    (OUT / name).write_text(t, encoding="utf-8")
