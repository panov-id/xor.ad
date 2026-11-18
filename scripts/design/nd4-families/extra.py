# Zone «extra»: five screens that were drawn raw only (docs/newdesign4/inventory.csv, status «new») and are now cut from their own archive markup:
# 33 nearby-scroll-up, 91 board-zoom, 103 tables-watch, 114 chat-stickers, 208 tavli-whole. Runs inside nd4-extract.py with its names
# (FAMILIES, _WIDTHS, blocks, re); the archive markup is taken as is, a family only puts in data and moves.


def _extra_same_at_widths(n: int, rx: str, what: str) -> None:
    """A piece cut from the phone's screen is used at every width: the tablet's and the laptop's screen must hold the same markup, or this stops."""
    for src in (BASE_FILE, "kypros-tablet.html", "kypros-laptop.html"):
        if not re.search(rx, blocks(src)[n - 1]):
            raise SystemExit(f"extra: {what} is not the same in {src} screen {n}; one file no longer serves the widths")


# Screen 33 `nearby-scroll-up` (phone only: 820 and 1440 draw 33 as 31): scrolling up past the head brings the veil back with the
# place line and the kind chips «All / Neighbours / Activities / Things» under it. The node has no kinds of phrase (BACKEND_GAPS 33), so the
# app draws «All» lit and the other three shut (aria-disabled, no handler) until the node has kinds; the chips come in as a slot.
_FS_CHIP = r'<span class="btn" style="height:34px;padding:0 15px;border-radius:17px;display:inline-flex;align-items:center;font:600 13px Golos Text;flex:none;{look}">{word}</span>'
FAMILIES["feed-scroll-up"] = {
    "base": 33,
    "props": "{ name: string; sub: string; placeLabel: string; onPlace: () => void; kindsLabel: string; chips: ReactNode }",
    "sub": [
        (r'^[\s\S]*?(<div style="position:absolute;left:0;right:0;top:0;height:170px;z-index:4;[^"]*"></div>'
         r'<div style="position:absolute;left:14px;right:14px;top:44px;z-index:5">[\s\S]*?Things</span></div></div></div>)<span class="fab"[\s\S]*$', r'<>\1</>'),
        (r'<div style="position:absolute;left:0;right:0;top:0;height:170px;', '<div aria-hidden="true" style="position:fixed;left:0;right:0;top:0;height:170px;pointer-events:none;'),
        (r'<div style="position:absolute;left:14px;right:14px;top:44px;z-index:5"><div style="display:flex;align-items:center;justify-content:center;gap:6px;height:36px">',
         '<div data-testid="feed-scroll-up" style="position:fixed;left:14px;right:14px;top:44px;z-index:5"><div role="button" tabIndex="⟦0⟧" onClick="⟦p.onPlace⟧" aria-label="⟦p.placeLabel⟧" '
         'data-testid="feed-scroll-up-head" class="btn" style="display:flex;align-items:center;justify-content:center;gap:6px;height:36px">'),
        (r'>Molos<', '>⟦p.name⟧<'),
        (r'>· 1 km<', '>⟦p.sub⟧<'),
        (r'(<div style="display:flex;gap:6px;overflow:hidden;flex:none">)[\s\S]*?(</div></div></div></>)$',
         r'<div role="group" aria-label="⟦p.kindsLabel⟧" data-testid="feed-kinds" style="display:flex;gap:6px;overflow:hidden;flex:none">⟦p.chips⟧\2'),
    ],
}
for _name, _word, _look in (("feed-kind-on", "All", r'background:#c2613f;color:#fff'), ("feed-kind-off", "Neighbours", r'background:#f7f3ec;color:#2a2926;box-shadow:inset 0 0 0 1\.2px #ebe3d6')):
    FAMILIES[_name] = {
        "base": 33,
        "props": "{ label: string; testid: string; onPick?: () => void }",
        "sub": [
            (r'^[\s\S]*?(' + _FS_CHIP.format(look=_look, word=_word) + r')[\s\S]*$', r'\1'),
            (r'^<span class="btn" style="', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onPick⟧" aria-pressed="⟦' + ("true" if _name.endswith("on") else "false") + '⟧" '
             'aria-disabled="⟦p.onPick ? undefined : true⟧" data-testid="⟦p.testid⟧" class="btn" style="'),
            (r'>' + _word + '<', '>⟦p.label⟧<'),
        ],
    }


# Screen 91 `board-zoom` (the magnifier on the big boards, owner 12.11b «Все доски»): the line over the board, the small map with the frame of the
# part seen, «−» bottom right; screen 90 draws the same key with «+» on the whole board. The board itself and its dragging are the app's
# (Table.tsx Zoomed). The frame is the part seen in percents of the map. The map and the keys are drawn by the phone's 90/91 only (820 and 1440 draw the
# line and a board that fits); the app keeps the owner's 12.11b: the magnifier at every width, with the phone's map and keys.
_extra_same_at_widths(91, r'Zoomed in · drag to move around</span></div>', "the zoom line")
FAMILIES["zoom-line"] = {
    "base": 91,
    "props": "{ text: string }",
    "sub": [
        (r'^[\s\S]*?(<div style="text-align:center"><span style="font:600 13\.5px/1\.25 Golos Text,serif;color:#c2613f;">Zoomed in · drag to move around</span></div>)[\s\S]*$', r'\1'),
        (r'^<div style="text-align:center">', '<div role="status" data-testid="zoom-line" style="text-align:center">'),
        (r'>Zoomed in · drag to move around<', '>⟦p.text⟧<'),
    ],
}
FAMILIES["zoom-map"] = {
    "base": 91,
    "props": "{ x: string; y: string; w: string; h: string }",
    "sub": [
        (r'^[\s\S]*?(<span style="position:absolute;left:10px;top:10px;width:70px;height:70px;[^"]*"><i style="position:absolute;left:14px;top:14px;width:35px;height:35px;[^"]*"></i></span>)[\s\S]*$', r'\1'),
        (r'^<span style="', '<span aria-hidden="true" data-testid="zoom-map" style="'),
        (r'<i style="position:absolute;left:14px;top:14px;width:35px;height:35px;', '<i data-testid="zoom-frame" style="position:absolute;left:⟦p.x⟧;top:⟦p.y⟧;width:⟦p.w⟧;height:⟦p.h⟧;'),
    ],
}
for _name, _base, _label, _sign, _tid in (("zoom-fit", 91, "Fit board", "−", "zoom-fit"), ("zoom-in", 90, "Zoom in", "+", "zoom-in")):
    FAMILIES[_name] = {
        "base": _base,
        "props": "{ label: string; onClick: () => void }",
        "sub": [
            (r'^[\s\S]*?(<span class="btn" aria-label="' + _label + r'" style="[^"]*"><svg[\s\S]*?</svg><i [^>]*>' + re.escape(_sign) + r'</i></span>)[\s\S]*$', r'\1'),
            (r'^<span class="btn" aria-label="' + _label + '"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onClick⟧" aria-label="⟦p.label⟧" data-testid="' + _tid + '" class="btn"'),
        ],
    }


# Screen 103 `tables-watch`: the list of 79 with a full table, whose button says «watch» and whose line counts the watchers. The row is 79's
# row (table-nearby) with the seats all taken; the dots are a slot (one family, one dot) so the app draws as many as the table has seats.
FAMILIES["table-watch"] = {
    "base": 103,
    "props": "{ face: ReactNode; title: string; meta: string; dots: ReactNode; seatsLabel: string; watchLabel: string; onOpen?: () => void }",
    "sub": [
        (r'^[\s\S]*?(<div class="rise" style="--d:\d;display:flex;align-items:center;gap:14px;height:72px[^"]*">(?:(?!<div class="rise")[\s\S])*?>watch</span></div></div>)[\s\S]*$', r'\1'),
        (r'^<div class="rise" style="', '<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onOpen⟧" aria-disabled="⟦p.onOpen ? undefined : true⟧" aria-label="⟦p.seatsLabel⟧" data-testid="table-open" data-watch="⟦true⟧" class="rise btn" style="'),
        (r'<svg[\s\S]*?</svg>', '⟦p.face⟧'),
        (r'>Chess<', '>⟦p.title⟧<'),
        (r'>450 m · 2 of 2 · 3 watch<', '>⟦p.meta⟧<'),
        (r'<span style="display:flex;gap:4px">(?:<i [^>]*></i>)+</span>', '<span style="display:flex;gap:4px">⟦p.dots⟧</span>'),
        (r'<span class="btn" style="height:34px', '<span aria-hidden="true" class="btn" style="height:34px'),
        (r'>watch<', '>⟦p.watchLabel⟧<'),
    ],
}
FAMILIES["table-watch-dot"] = {
    "base": 103,
    "props": "{ seat: number }",
    "sub": [
        (r'^[\s\S]*?>450 m · 2 of 2 · 3 watch<[\s\S]*?(<i style="width:8px;height:8px;border-radius:50%;background:#c2613f"></i>)[\s\S]*$', r'\1'),
        (r'^<i style="', '<i data-seat="⟦p.seat⟧" style="'),
    ],
}


# Screen 114 `chat-stickers`: the talk (113) with the stickers sheet over it — the veil, the sheet with «Stickers · 6 a minute» and a grid of
# four; at 820 and 1440 the sheet stands in the middle of the pane. The grid's items are 101's (game-sticker: the same markup); the set is
# the owner's of 13.10 (depth/core/sticker.ts STICKER_IDS), not the archive's twelve (BRIEF_REWORK 13.11). The veil closes the sheet.
FAMILIES["chat-stickers"] = {
    "base": 114,
    "whole": True,   # at 1440 the sheet stands over the whole screen with its rails, outside the pane
    "widths": _WIDTHS,
    "props": "{ title: string; onClose: () => void; items: ReactNode }",
    "sub": [
        (r'^[\s\S]*?(<div style="position:absolute;inset:0;z-index:20;[^"]*"></div><div class="wpop" style="[^"]*">(?:<i [^>]*></i>)?'
         r'<span style="[^"]*">Stickers · 6 a minute</span><div style="display:grid;grid-template-columns:repeat\(4,1fr\);gap:8px">)[\s\S]*?</span></span></div></div>[\s\S]*$',
         r'<>\1⟦p.items⟧</div></div></>'),
        (r'^<><div style="position:absolute;inset:0;z-index:20;', '<><div aria-hidden="true" onClick="⟦p.onClose⟧" data-testid="stickers-veil" style="position:absolute;inset:0;z-index:20;'),
        (r'<div class="wpop"', '<div role="dialog" aria-label="⟦p.title⟧" data-testid="chat-stickers" class="wpop"'),
        (r'>Stickers · 6 a minute<', '>⟦p.title⟧<'),
    ],
}


# Screen 208 `tavli-whole`: 206 with «Whole board» lit under the board's name and the line «whole board · tap a half to zoom in». The switch is
# both looks of each pill (the archive's lit and plain), the app picks by the flags; the line is the app's words. The node keeps the men
# (relay tables_portes.ts), so the board's drawing is the app's (boards.tsx), not the archive's sample men.
_extra_same_at_widths(208, r'<span class="btn" style="[^"]*">Your half</span><span class="btn" style="[^"]*background:#c2613f;color:#fff">Whole board</span>', "the half / whole switch")
_BG_SWITCH = (r'^[\s\S]*?(<div style="display:flex;justify-content:center">)(<div style="display:flex;gap:4px;padding:4px;border-radius:18px;[^"]*">)'
              r'<span class="btn" style="([^"]*)">Your half</span><span class="btn" style="([^"]*)">Whole board</span></div></div>[\s\S]*$')


def _bg_switch(m):
    plain, lit = m[3], m[4]
    if "background:#c2613f" in plain or "background:#c2613f" not in lit:
        raise SystemExit("tavli-whole: the lit look of the switch is not the whole board's")
    pills = ""
    for key, handler in (("half", "onHalf"), ("whole", "onWhole")):
        for flag, look in (("On", lit), ("Off", plain)):
            pills += (f'⟪{key}{flag}⟫<span role="radio" aria-checked="⟦{"true" if flag == "On" else "false"}⟧" tabIndex="⟦0⟧" onClick="⟦p.{handler}⟧" '
                      f'data-testid="bg-{key}" class="btn" style="{look}">⟦p.{key}Label⟧</span>⟪/⟫')
    box = m[2].replace("<div style=", '<div role="radiogroup" aria-label="⟦p.label⟧" data-testid="bg-seg" style=', 1)
    return m[1] + box + pills + "</div></div>"


FAMILIES["bg-switch"] = {
    "base": 208,
    "props": "{ label: string; halfLabel: string; wholeLabel: string; halfOn: boolean; halfOff: boolean; wholeOn: boolean; wholeOff: boolean; onHalf: () => void; onWhole: () => void }",
    "sub": [(_BG_SWITCH, _bg_switch)],
}
FAMILIES["bg-hint"] = {
    "base": 208,
    "props": "{ text: string }",
    "sub": [
        (r'^[\s\S]*?(<div class="rise" style="--d:1;text-align:center"><span style="font:600 14px/1\.25 Golos Text,serif;color:#c2613f;">whole board · tap a half to zoom in</span></div>)[\s\S]*$', r'\1'),
        (r'^<div class="rise" style="', '<div role="status" data-testid="bg-hint" class="rise" style="'),
        (r'>whole board · tap a half to zoom in<', '>⟦p.text⟧<'),
    ],
}
