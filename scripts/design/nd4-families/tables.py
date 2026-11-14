# Zone «tables»: the new table's wizard (screens 83-85) and the rest of 4 · Столы. Runs inside nd4-extract.py with its names
# (FAMILIES, _FRAME, _HELP, blocks); the archive markup is taken as is, a family only puts in data and moves.

# Screen 83 `new-table-1`: the twelve games and «Next». The archive draws Tavli lit; every tile is made in both looks from the
# archive's own two (Durak's plain, Tavli's lit), the app lights the chosen. The caption «Tavli · 2 players · about 20 min» is the
# app's: «about 20 min» is not the node's data and is left out.
_NT_GAMES = {"backgammon": "Tavli", "durak": "Durak", "chess": "Chess", "checkers": "Checkers", "dots": "Dots", "dominoes": "Dominoes",
             "reversi": "Reversi", "four": "Four in a row", "battleship": "Battleship", "poker": "Poker", "hangman": "Hangman", "chapayev": "Chapayev"}
_NT_IDS = " | ".join(f"'{g}'" for g in _NT_GAMES)
_NT_OF = {label: gid for gid, label in _NT_GAMES.items()}


def _nt_tiles():
    rx = r'<span class="btn" aria-label="(' + "|".join(map(re.escape, _NT_OF)) + r')" style="([^"]*)">(<svg[\s\S]*?</svg>)</span>'

    def rep(m):
        page = m.string
        plain = re.search(r'<span class="btn" aria-label="Durak" style="([^"]*)">', page)[1]
        lit = re.search(r'<span class="btn" aria-label="Tavli" style="([^"]*)">', page)[1]
        gid, style, svg = _NT_OF[m[1]], m[2], m[3]
        if style not in (plain, lit):
            raise SystemExit(f"new table: the {m[1]} tile is neither the plain nor the lit look")
        ink = lambda s, a, b: s.replace(f'stroke="{a}"', f'stroke="{b}"').replace(f"color:{a};", f"color:{b};")
        look = {True: (lit, ink(svg, "#2a2926", "#fff")), False: (plain, ink(svg, "#fff", "#2a2926"))}
        out = ""
        for on in (True, False):
            st, sv = look[on]
            out += (f'⟪{"on" if on else "off"}.{gid}⟫<span role="radio" aria-checked="⟦{"true" if on else "false"}⟧" tabIndex="⟦0⟧" onClick="⟦p.onPick.{gid}⟧" '
                    f'aria-label="⟦p.tileLabel.{gid}⟧" data-testid="new-table-game-{gid}" class="btn" style="{st}">{sv}</span>⟪/⟫')
        return out
    return (rx, rep)


FAMILIES["new-table-game"] = {
    "base": 83,
    "widths": {"tablet": "kypros-tablet.html", "laptop": "kypros-laptop.html"},
    "props": f"{{ backLabel: string; onBack: () => void; title: string; stepLabel: string; question: string; tileLabel: Record<{_NT_IDS}, string>; "
             f"on: Record<{_NT_IDS}, boolean>; off: Record<{_NT_IDS}, boolean>; onPick: Record<{_NT_IDS}, () => void>; caption: string; "
             f"nextText: string; shut: boolean; onNext: () => void }}",
    "sub": [*_FRAME,
        (r'<span class="btn" style="width:48px', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" data-testid="new-table-back" class="btn" style="width:48px'),
        (r'<p style="([^"]*)">New table</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'<span style="display:flex;gap:5px;margin-left:auto">', '<span role="progressbar" aria-valuenow="⟦1⟧" aria-valuemin="⟦1⟧" aria-valuemax="⟦3⟧" aria-label="⟦p.stepLabel⟧" data-testid="new-table-step" data-step="1" style="display:flex;gap:5px;margin-left:auto">'),
        (r'<span class="btn" aria-label="How this screen works"[\s\S]*?>\?</span>', ''),
        (r'>What do you want to play\?<', '>⟦p.question⟧<'),
        (r'<div class="rise" style="(--d:1;display:grid;grid-template-columns:[^"]*)">', r'<div role="radiogroup" aria-label="⟦p.question⟧" data-testid="new-table-games" class="rise" style="\1">'),
        _nt_tiles(),
        (r'>Tavli · 2 players · about 20 min<', ' data-testid="new-table-caption">⟦p.caption⟧<'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onNext⟧" aria-disabled="⟦p.shut⟧" data-testid="new-table-next" class="cta rise btn"'),
        (r'</svg>Next</span>', '</svg>⟦p.nextText⟧</span>'),
    ],
}


# Screen 84 `new-table-2`: the game, its variants, the seats' stepper, the name and «Next». The variants are as many as the game
# has (a slot; each card is new-table-set below), the name is the app's input inside the archive's pill, «Tavli is for two» is the
# app's line of seats. The help «?» is left out as on 83.
FAMILIES["new-table-how"] = {
    "base": 84,
    "widths": {"tablet": "kypros-tablet.html", "laptop": "kypros-laptop.html"},
    "props": "{ backLabel: string; onBack: () => void; title: string; stepLabel: string; icon: ReactNode; game: string; variantLabel: string; sets: ReactNode; "
             "seatsLabel: string; seats: string; lessLabel: string; onLess: () => void; less: boolean; moreLabel: string; onMore: () => void; more: boolean; seatsLine: string; "
             "name: ReactNode; error: ReactNode; nextText: string; onNext: () => void }",
    "sub": [*_FRAME,
        (r'<span class="btn" style="width:48px(;height:48px;border-radius:50%;display:grid;place-items:center;flex:none;background:linear-gradient\(160deg)', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" data-testid="new-table-back" class="btn" style="width:48px\1'),
        (r'<p style="([^"]*)">New table</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'<span style="display:flex;gap:5px;margin-left:auto">', '<span role="progressbar" aria-valuenow="⟦2⟧" aria-valuemin="⟦1⟧" aria-valuemax="⟦3⟧" aria-label="⟦p.stepLabel⟧" data-testid="new-table-step" data-step="2" style="display:flex;gap:5px;margin-left:auto">'),
        (r'<span class="btn" aria-label="How this screen works"[\s\S]*?>\?</span>', ''),
        (r'(<div class="rise" style="--d:1;display:flex;align-items:center;gap:12px;padding:0 4px">)<svg[\s\S]*?</svg>(<span [^>]*>)Tavli</span>', r'\1⟦p.icon⟧\2⟦p.game⟧</span>'),
        (r'(<span style="font:700 11\.5px[^"]*">)variant</span><div style="display:flex;gap:10px">[\s\S]*?pin the checker</span></div></div>',
         r'<span id="nt-variant" style="font:700 11.5px Golos Text;letter-spacing:.08em;text-transform:uppercase;color:#6f685d;padding:2px 6px 0;">⟦p.variantLabel⟧</span><div role="radiogroup" aria-labelledby="nt-variant" data-testid="new-table-set" style="display:flex;flex-wrap:wrap;gap:10px">⟦p.sets⟧</div>'),
        (r'<span style="(font:700 11\.5px[^"]*)">players</span>', r'<span id="nt-seats" style="\1">⟦p.seatsLabel⟧</span>'),
        (r'<div class="rise" style="--d:3;display:flex;align-items:center;gap:10px"><span class="btn" (style="[^"]*">)(<svg[\s\S]*?</svg>)</span>',
         r'<div class="rise" role="group" aria-labelledby="nt-seats" data-testid="new-table-seats" style="--d:3;display:flex;align-items:center;gap:10px"><span role="button" tabIndex="⟦0⟧" onClick="⟦p.onLess⟧" aria-label="⟦p.lessLabel⟧" aria-disabled="⟦!p.less⟧" data-testid="new-table-seats-less" class="btn" \1\2</span>'),
        (r'(display:grid;place-items:center;font:600 16px Golos Text;color:#2a2926")>2</div><span class="btn" (style="[^"]*">)',
         r'\1 aria-live="polite" data-testid="new-table-count">⟦p.seats⟧</div><span role="button" tabIndex="⟦0⟧" onClick="⟦p.onMore⟧" aria-label="⟦p.moreLabel⟧" aria-disabled="⟦!p.more⟧" data-testid="new-table-seats-more" class="btn" \2'),
        (r'>Tavli is for two<', '>⟦p.seatsLine⟧<'),
        (r'<div class="rise btn" (style="--d:4;[^"]*">)(<svg[\s\S]*?</svg>)<span [^>]*>Add a line, e\.g\. “first time, be kind”</span></div>',
         r'<div class="rise" \1\2⟦p.name⟧</div>⟦p.error⟧'),
        (r'<div class="btnrow" style="margin-top:auto;display:flex;gap:10px;align-items:center"><span class="btn" ',
         '<div class="btnrow" style="margin-top:auto;display:flex;gap:10px;align-items:center"><span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" class="btn" '),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onNext⟧" data-testid="new-table-next" class="cta rise btn"'),
        (r'</svg>Next</span>', '</svg>⟦p.nextText⟧</span>'),
    ],
}

# Screen 84's variant card in both looks: the archive draws «Portes» lit and «Plakoto» plain; a game's every variant is one of them.
for _look, _rx in (("on", r'<div class="rise btn" style="--d:2;flex:1;[\s\S]*?the classic</span></div>'),
                   ("off", r'<div class="rise btn" style="--d:3;flex:1;[\s\S]*?pin the checker</span></div>')):
    FAMILIES[f"new-table-set-{_look}"] = {
        "base": 84,
        "props": "{ id: string; name: string; note?: string; lang?: string; onPick: () => void }",
        "sub": [
            (r'^[\s\S]*?(' + _rx + r')[\s\S]*$', r'\1'),
            (r'^<div class="rise btn" style="--d:\d;flex:1;', f'<div role="radio" aria-checked="⟦{"true" if _look == "on" else "false"}⟧" tabIndex="⟦0⟧" onClick="⟦p.onPick⟧" lang="⟦p.lang⟧" data-testid="⟦p.id⟧" class="btn" style="flex:1 1 140px;'),
            (r'>(Portes|Plakoto)</span><br>', '>⟦p.name⟧</span>⟪note⟫<span><br>'),
            (r'>(the classic|pin the checker)</span></div>$', '>⟦p.note⟧</span></span>⟪/⟫</div>'),
        ],
    }


# Screen 85 `new-table-3`: the table as neighbours see it, how far it is seen and «Open table». The card is the archive's row with the
# app's words; «How far» is the node's four circles (area_radius 300/1000/3000/10000), each chip in the archive's lit (1 km) or plain
# (300 m) look; «Open for» is the node's open_for (db/097, owner 12.11.2026 «Срок на узле»).
_NT_FAR = {"r300": "300 m", "r1000": "1 km", "r3000": "3 km", "r10000": "10 km"}
_NT_FAR_IDS = " | ".join(f"'{r}'" for r in _NT_FAR)


def _nt_far():
    rx = r'<span class="btn" style="(flex:1;height:44px;[^"]*)">(300 m|1 km|3 km|10 km)</span>'
    def rep(m):
        page = m.string
        lit = re.search(r'<span class="btn" style="([^"]*)">1 km</span>', page)[1]
        plain = re.search(r'<span class="btn" style="([^"]*)">300 m</span>', page)[1]
        rid = {v: k for k, v in _NT_FAR.items()}[m[2]]
        return "".join(f'⟪{f}.{rid}⟫<span role="radio" aria-checked="⟦{"true" if f == "on" else "false"}⟧" tabIndex="⟦0⟧" onClick="⟦p.onFar.{rid}⟧" '
                       f'data-testid="new-table-far-{rid[1:]}" class="btn" style="{st}">⟦p.farText.{rid}⟧</span>⟪/⟫' for f, st in (("on", lit), ("off", plain)))
    return (rx, rep)


# «Open for» (owner 12.11.2026 «Срок на узле», db/097): the archive's four chips are the node's open_for 30/60/120/240,
# the archive's lit one (2 h) and plain one (30 min) drawn per chip as «How far» is.
_NT_FOR = {"m30": "30 min", "m60": "1 h", "m120": "2 h", "m240": "4 h"}
_NT_FOR_IDS = " | ".join(f"'{r}'" for r in _NT_FOR)


def _nt_for():
    rx = r'<div><span style="font:600 13px[^"]*">Open for</span><div class="rise" style="(--d:4;display:flex;gap:6px)">([\s\S]*?4 h</span>)</div></div>'
    def rep(m):
        lit = re.search(r'<span class="btn" style="([^"]*)">2 h</span>', m[2])[1]
        plain = re.search(r'<span class="btn" style="([^"]*)">30 min</span>', m[2])[1]
        chips = "".join(f'⟪{f}.{rid}⟫<span role="radio" aria-checked="⟦{"true" if f == "forOn" else "false"}⟧" tabIndex="⟦0⟧" onClick="⟦p.onFor.{rid}⟧" '
                        f'data-testid="new-table-for-{rid[1:]}" class="btn" style="{st}">⟦p.forText.{rid}⟧</span>⟪/⟫'
                        for rid in _NT_FOR for f, st in (("forOn", lit), ("forOff", plain)))
        return (f'<div><span id="nt-for" style="font:600 13px/1.25 Golos Text,serif;color:#6f685d;display:block;margin:0 4px 8px">⟦p.forLabel⟧</span>'
                f'<div class="rise" role="radiogroup" aria-labelledby="nt-for" data-testid="new-table-for" style="{m[1]}">{chips}</div></div>')
    return (rx, rep)


FAMILIES["new-table-see"] = {
    "base": 85,
    "widths": {"tablet": "kypros-tablet.html", "laptop": "kypros-laptop.html"},
    "props": f"{{ backLabel: string; onBack: () => void; title: string; stepLabel: string; seeLabel: string; icon: ReactNode; game: string; line: string; dots: ReactNode; "
             f"sitText: string; farLabel: string; farText: Record<{_NT_FAR_IDS}, string>; on: Record<{_NT_FAR_IDS}, boolean>; off: Record<{_NT_FAR_IDS}, boolean>; "
             f"onFar: Record<{_NT_FAR_IDS}, () => void>; forLabel: string; forText: Record<{_NT_FOR_IDS}, string>; forOn: Record<{_NT_FOR_IDS}, boolean>; "
             f"forOff: Record<{_NT_FOR_IDS}, boolean>; onFor: Record<{_NT_FOR_IDS}, () => void>; note: string; error: ReactNode; goText: string; busy: boolean; onGo: () => void }}",
    "sub": [*_FRAME,
        (r'<span class="btn" style="width:48px(;height:48px;border-radius:50%;display:grid;place-items:center;flex:none;background:linear-gradient\(160deg)', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" data-testid="new-table-back" class="btn" style="width:48px\1'),
        (r'<p style="([^"]*)">New table</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'<span style="display:flex;gap:5px;margin-left:auto">', '<span role="progressbar" aria-valuenow="⟦3⟧" aria-valuemin="⟦1⟧" aria-valuemax="⟦3⟧" aria-label="⟦p.stepLabel⟧" data-testid="new-table-step" data-step="3" style="display:flex;gap:5px;margin-left:auto">'),
        (r'<span class="btn" aria-label="How this screen works"[\s\S]*?>\?</span>', ''),
        (r'>How neighbours see it<', '>⟦p.seeLabel⟧<'),
        (r'<div class="rise" style="(--d:2;display:flex;align-items:center;gap:14px;height:72px;[^"]*)">', r'<div data-testid="new-table-preview" class="rise" style="\1">'),
        (r'(<span style="width:46px;height:46px;[^"]*">)<svg[\s\S]*?</svg></span>', r'\1⟦p.icon⟧</span>'),
        (r'>Tavli · Portes<', '>⟦p.game⟧<'),
        (r'>120 m · 1 of 2 · first time, be kind<', '>⟦p.line⟧<'),
        (r'<span style="display:flex;gap:4px"><i [^>]*></i><i [^>]*></i></span>', '<span style="display:flex;gap:4px">⟦p.dots⟧</span>'),
        (r'(<span )class="btn" (style="height:34px;[^"]*">)sit</span>', r'\1aria-hidden="true" \2⟦p.sitText⟧</span>'),
        (r'(<span style="font:600 13px[^"]*">)How far</span><div style="display:flex;gap:6px">', r'<span id="nt-far" style="font:600 13px/1.25 Golos Text,serif;color:#6f685d;display:block;margin:0 4px 8px">⟦p.farLabel⟧</span><div role="radiogroup" aria-labelledby="nt-far" data-testid="new-table-far" style="display:flex;gap:6px">'),
        _nt_far(),
        _nt_for(),
        (r'>No name until someone sits down with you\.<', ' role="status">⟦p.note⟧<'),
        (r'(<div class="btnrow" style="margin-top:auto;)', r'⟦p.error⟧\1'),
        (r'<div class="btnrow" style="margin-top:auto;display:flex;gap:10px;align-items:center"><span class="btn" ',
         '<div class="btnrow" style="margin-top:auto;display:flex;gap:10px;align-items:center"><span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" class="btn" '),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onGo⟧" aria-busy="⟦p.busy⟧" data-testid="new-table-go" class="cta rise btn"'),
        (r'</svg>Open table</span>', '</svg>⟦p.goText⟧</span>'),
    ],
}


# Screen 80 `tables-mine`: the person's own tables as the archive's rows. A table where they play is the lit row («Tavli with Nikos ·
# your move»); a table waiting for neighbours the plain row with the seat dots. The archive's time left («1 h 40 min», «4 min left»)
# is not the node's data (a table takes no time to live, brief 85) and is left out.
FAMILIES["table-mine-play"] = {
    "base": 80,
    "props": "{ icon: ReactNode; title: string; line: string; onOpen?: () => void }",
    "sub": [
        (r'^[\s\S]*?(<div class="rise" style="--d:1;display:flex;align-items:center;gap:14px;height:76px;[\s\S]*?your move · 4 min left</span></div><svg[\s\S]*?</svg></div>)[\s\S]*$', r'\1'),
        (r'^<div class="rise" style="--d:1;', '<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onOpen⟧" data-testid="table-open" class="rise" style="--d:1;'),
        (r'(<span style="width:46px;height:46px;[^"]*">)<svg[\s\S]*?</svg></span>', r'\1⟦p.icon⟧</span>'),
        (r'>Tavli with Nikos<', '>⟦p.title⟧<'),
        (r'>your move · 4 min left<', '>⟦p.line⟧<'),
    ],
}
FAMILIES["table-mine-wait"] = {
    "base": 80,
    "props": "{ icon: ReactNode; title: string; line: string; dots: ReactNode; onOpen?: () => void }",
    "sub": [
        (r'^[\s\S]*?(<div class="rise" style="--d:2;display:flex;align-items:center;gap:14px;height:72px;[\s\S]*?1 h 40 min</span></div></div>)[\s\S]*$', r'\1'),
        (r'^<div class="rise" style="--d:2;', '<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onOpen⟧" data-testid="table-open" class="rise" style="--d:2;'),
        (r'(<span style="width:46px;height:46px;[^"]*">)<svg[\s\S]*?</svg></span>', r'\1⟦p.icon⟧</span>'),
        (r'>Durak · your table<', '>⟦p.title⟧<'),
        (r'>waiting · 2 of 4 · seen within 1 km<', '>⟦p.line⟧<'),
        (r'<span style="display:flex;gap:4px">(?:<i [^>]*></i>)+</span>', '<span style="display:flex;gap:4px">⟦p.dots⟧</span>'),
        (r'<span style="font:600 12\.5px Golos Text;color:#6f685d">1 h 40 min</span>', ''),
    ],
}


# Screen 81 `tables-full`: the archive's note on top of the list — a bold line, a soft second line, a close cross. The app's note is the
# node's hourly cap on new tables (POST /tables refused), not «that table just filled up»: the node does not tell a seeker that.
FAMILIES["tables-note"] = {
    "base": 81,
    "props": "{ title: string; line: string; closeLabel: string; onClose: () => void }",
    "sub": [
        (r'^[\s\S]*?(<div class="rise" style="--d:0;display:flex;align-items:center;gap:12px;padding:10px 10px 10px 16px;border-radius:18px;background:#f0d9cd">[\s\S]*?aria-label="Close"[\s\S]*?</span></div>)[\s\S]*$', r'\1'),
        (r'^<div class="rise" style="--d:0;', '<div role="status" data-testid="tables-full" class="rise" style="--d:0;'),
        (r'>That Durak table just filled up\.<br>', '>⟦p.title⟧<br>'),
        (r'>Pick another one or start your own\.<', '>⟦p.line⟧<'),
        (r'<span class="btn" aria-label="Close" style="([^"]*)">', r'<button type="button" aria-label="⟦p.closeLabel⟧" onClick="⟦p.onClose⟧" data-testid="tables-full-close" class="btn" style="\1">'),
        (r'(data-testid="tables-full-close"[\s\S]*?</svg>)</span>', r'\1</button>'),
    ],
}
