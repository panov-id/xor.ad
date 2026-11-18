# Game settings (GOALS §7 session 6): screens 163, 171, 179, 187, 195, 204, 213, 221, 229, 237, 245, 255 `<game>-settings`
# and 249 `battleship-fleet`. The twelve settings screens are one layout: «for the table» with rows of chips (the variant, the
# time of a move, the match), «just for you» with three switch rows, the lock note. Cut per game from its own screen (the chips
# differ), as the same body: the label words, the chip rows and the switch rows are slots; the app puts in what it has.
_SETTINGS = (("dots", 163), ("checkers", 171), ("chess", 179), ("durak", 187), ("hangman", 195), ("tavli", 204), ("domino", 213),
             ("chapayev", 221), ("reversi", 229), ("four", 237), ("battleship", 245), ("poker", 255))
# The archive's three chip rows are the variant, the time of a move and the match. The node keeps a move's time fixed
# (table-logic MOVE_SECONDS) and has no match length, so the family keeps the first row, as a slot for the table's own variant, and the
# switch rows the app has (the third, «Sound and vibration», has no setting behind it: it is the separate settings-switch family).
for _g, _n in _SETTINGS:
    FAMILIES[f"{_g}-settings"] = {
        "base": _n,
        "props": "{ group: string; variants: ReactNode; mine: string; switches: ReactNode; lock: string }",
        "sub": [
            (r'^[\s\S]*?(<span style="[^"]*">)for the table(</span>)(<div class="rise" style="--d:1;[^"]*">)[\s\S]*?</div>(<span style="[^"]*">)just for you(</span>)[\s\S]*?'
             r'(<div style="margin-top:auto"><div class="rise"[^>]*>)Table settings lock when the game starts\.(</div></div>)[\s\S]*$',
             r'<div data-testid="' + _g + r'-settings" style="display:flex;flex-direction:column;gap:9px;flex:1;min-height:0;width:100%;box-sizing:border-box">'
             r'\1⟦p.group⟧\2\3⟦p.variants⟧</div>\4⟦p.mine⟧\5⟦p.switches⟧\6⟦p.lock⟧\7</div>'),
        ],
    }

# One chip, taken from screen 163: the chosen one (the accent fill) and the other (the light pill); the app maps the table's values.
_CHIP = (r'^[\s\S]*?(<span class="btn" style="flex:1 1 auto;height:40px;[^"]*{look}[^"]*">){word}</span>[\s\S]*$')
for _name, _look, _word in (("settings-chip-on", "background:#c2613f", "5×5"), ("settings-chip", "background:linear-gradient", "7×7")):
    FAMILIES[_name] = {
        "base": 163,
        "props": "{ id: string; label: string; onPick: () => void }",
        "sub": [
            (_CHIP.format(look=_look, word=_word), r'\g<1>' + _word + '</span>'),
            (r'^<span class="btn"', '<span role="radio" aria-checked="⟦' + str(_name == "settings-chip-on").lower() + '⟧" tabIndex="⟦0⟧" onClick="⟦p.onPick⟧" data-testid="⟦`setting-${p.id}`⟧" class="btn"'),
            (r'>' + _word + '<', '>⟦p.label⟧<'),
        ],
    }

# One switch row, from screen 163: «Confirm moves» is on (the accent track, the knob right), «Sound and vibration» is off (the pale
# track, the knob left). The app gives the icon, the words and the flip.
_ROW = (r'^[\s\S]*?(<div class="rise" style="--d:{d};display:flex;align-items:center;gap:14px;min-height:56px;[^"]*">)<svg[\s\S]*?</svg>'
        r'<div style="flex:1;line-height:1.3"><span style="[^"]*">{a}</span><br><span style="[^"]*">{b}</span></div>(<span style="width:50px;[^"]*">'
        r'<i style="[^"]*"></i></span></div>)[\s\S]*$')
for _name, _d, _a, _b in (("settings-switch-on", 4, "Confirm moves", "on by default on phones"), ("settings-switch", 6, "Sound and vibration", "on your move")):
    FAMILIES[_name] = {
        "base": 163,
        "props": "{ id: string; icon: ReactNode; title: string; line: string; onFlip: () => void }",
        "sub": [
            (_ROW.format(d=_d, a=_a, b=_b), r'\1<svg></svg><div style="flex:1;line-height:1.3"><span style="font:600 15px/1.25 Golos Text,serif;color:#2a2926;">' + _a +
             r'</span><br><span style="font:500 12.5px/1.25 Golos Text,serif;color:#6f685d;">' + _b + r'</span></div>\2'),
            (r'^<div class="rise"', '<div role="switch" aria-checked="⟦' + str(_name == "settings-switch-on").lower() + '⟧" tabIndex="⟦0⟧" onClick="⟦p.onFlip⟧" data-testid="⟦`switch-${p.id}`⟧" class="rise btn"'),
            (r'<svg></svg>', '⟦p.icon⟧'),
            (r'>' + _a + '<', '>⟦p.title⟧<'),
            (r'>' + _b + '<', '>⟦p.line⟧<'),
        ],
    }

# Screen 249 `battleship-fleet`: the board's «My fleet · 3 left» pill (pressed: the accent fill) and the line over the board «Your
# fleet · Nikos hit 2 of 11». The pill turns my own sea on over the other's; the line says what the sea shows.
FAMILIES["battleship-fleet"] = {
    "base": 249,
    "props": "{ icon: ReactNode; label: string; on: boolean; onPick: () => void }",
    "sub": [
        (r'^[\s\S]*?(<span class="btn" aria-pressed="true" style="position:absolute;left:50%;[^"]*"><svg[\s\S]*?</svg>My fleet · 3 left</span>)[\s\S]*$', r'\1'),
        (r'^<span class="btn" aria-pressed="true"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onPick⟧" data-testid="fleet-pill" class="btn" aria-pressed="⟦p.on⟧"'),
        (r'(data-testid="fleet-pill"[^>]*>)<svg[\s\S]*?</svg>My fleet · 3 left</span>', r'\1⟦p.icon⟧⟦p.label⟧</span>'),
    ],
}
FAMILIES["battleship-fleet-line"] = {
    "base": 249,
    "props": "{ line: string }",
    "sub": [
        (r'^[\s\S]*?(<div class="rise" style="--d:1;text-align:center"><span style="[^"]*">)Your fleet · Nikos hit 2 of 11(</span></div>)[\s\S]*$', r'\1⟦p.line⟧\2'),
        (r'^<div class="rise"', '<div role="status" data-testid="fleet-line" class="rise"'),
    ],
}
