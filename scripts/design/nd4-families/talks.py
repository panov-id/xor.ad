# Zone «talks»: the conversation (screens 113, 118, 119 and the rest of 5 · Беседы). Runs inside nd4-extract.py with its names
# (FAMILIES, _FRAME, _BACK, _HELP, _WIDTHS, blocks, BASE_FILE); the archive markup is taken as is, a family only puts in data and moves.

# Screen 113 `talk`, the phone's: the talk (the tablet's is chat-tablet.gen.tsx, made by render_chat_tablet in nd4-extract.py). The head, the phrase's line and the shape of the column are the archive's; the lines (a live list), the foot
# (stickers, the field) and the ended talk's body are the app's, put into the two slots. The distance «350 m» is not drawn: a talk has
# no place to measure from (as chat-tablet before it). `left` is the share of the hour left (the archive's bar), `line` the words under the name.
_CHAT_PROPS = ("{ backLabel: string; onBack: () => void; who: string; line: string; overMark?: string; left: string; leftLabel: string; moreLabel: string; "
               "onMore?: () => void; helpLabel: string; help?: () => void; starter?: string; lines: ReactNode; foot?: ReactNode }")
FAMILIES["talk"] = {
    "base": 113,
    "props": _CHAT_PROPS,
    "sub": [*_FRAME,
        (r'<span class="btn" (style="width:48px;[^"]*">)(<svg[\s\S]*?</svg>)</span>(<div style="flex:1;min-width:0;line-height:1\.25">)',
         r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" data-testid="chat-back" class="btn" \1\2</span>\3'),
        (r'(<span style="font:600 16\.5px[^"]*")>Eleni, 34<', r'\1 role="heading" aria-level="⟦1⟧">⟦p.who⟧<'),
        (r'<span style="font:500 12\.5px[^"]*">350 m</span>', ''),
        (r'(<i style="width:50px;[^"]*")>(<i style="display:block;)width:30%;', r'\1 role="img" aria-label="⟦p.leftLabel⟧" data-testid="chat-ring">\2width:⟦p.left⟧;'),
        (r'>fades in 3 h<', ' data-over="⟦p.overMark⟧">⟦p.line⟧<'),
        (r'(<span class="btn" aria-label="How this screen works")([\s\S]*?>\?</span>)',
         r'⟪help⟫<span role="button" tabIndex="⟦0⟧" onClick="⟦p.help⟧" aria-label="⟦p.helpLabel⟧" data-testid="chat-help" class="btn"\2⟪/⟫'),
        (r'<span class="btn" (style="width:48px;[^"]*">)(<svg(?:(?!</svg>)[\s\S])*</svg>)</span>(</div><div class="rise" style="--d:0)',
         r'⟪onMore⟫<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onMore⟧" aria-label="⟦p.moreLabel⟧" data-testid="chat-more" class="btn" \1\2</span>⟪/⟫\3'),
        (r'(<div class="rise" style="--d:0;[\s\S]*?)>Anyone up for a swim at Dasoudi tomorrow at 7\?</span></div>',
         r'⟪starter⟫\1 data-testid="starter-chip">⟦p.starter⟧</span></div>⟪/⟫'),
        (r'<div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:8px">[\s\S]*?See you at 7 then 🙂</div></div>',
         r'<div style="flex:1;min-height:0;display:flex;flex-direction:column;justify-content:flex-end;gap:8px">⟦p.lines⟧</div>'),
        (r'<div style="display:flex;gap:6px"><span class="btn" aria-label="Wave"[\s\S]*?aria-label="Send"[\s\S]*?</svg></span></div>', '⟦p.foot⟧'),
    ],
}

# Screen 118 `chat-game`: the twelve games and «Offer». The archive draws the chosen game (chess) lit; every tile is made in both looks from
# the archive's own two (a plain tile, the lit one: the background and the stroke), the app lights the chosen. The archive's «about 30 min»
# is not the node's data and is left out: the caption is the game's name.
_GAME_TILES = {"backgammon": "Tavli", "durak": "Durak", "chess": "Chess", "checkers": "Checkers", "dots": "Dots", "dominoes": "Dominoes",
               "reversi": "Reversi", "four": "Four in a row", "battleship": "Battleship", "poker": "Poker", "hangman": "Hangman", "chapayev": "Chapayev"}
_GAME_IDS = " | ".join(f"'{g}'" for g in _GAME_TILES)


_GAME_OF = {label: gid for gid, label in _GAME_TILES.items()}


def _game_tiles():
    rx = r'<span class="btn" aria-label="(' + "|".join(map(re.escape, _GAME_OF)) + r')" style="([^"]*)">(<svg[\s\S]*?</svg>)</span>'

    def rep(m):
        page = m.string  # the whole screen as it stands: the plain look is Durak's, the lit one Chess's
        plain = re.search(r'<span class="btn" aria-label="Durak" style="([^"]*)">', page)[1]
        lit = re.search(r'<span class="btn" aria-label="Chess" style="([^"]*)">', page)[1]
        gid, style, svg = _GAME_OF[m[1]], m[2], m[3]
        if style not in (plain, lit):
            raise SystemExit(f"chat game: the {m[1]} tile is neither the plain nor the lit look")
        ink = lambda s, a, b: s.replace(f'stroke="{a}"', f'stroke="{b}"').replace(f"color:{a};", f"color:{b};")
        look = {True: (lit, ink(svg, "#2a2926", "#fff")), False: (plain, ink(svg, "#fff", "#2a2926"))}
        out = ""
        for on in (True, False):
            st, sv = look[on]
            out += (f'⟪{"on" if on else "off"}.{gid}⟫<span role="radio" aria-checked="⟦{"true" if on else "false"}⟧" tabIndex="⟦0⟧" onClick="⟦p.onPick.{gid}⟧" '
                    f'aria-label="⟦p.tileLabel.{gid}⟧" data-testid="game-pick-{gid}" class="btn" style="{st}">{sv}</span>⟪/⟫')
        return out
    return (rx, rep)


FAMILIES["chat-game"] = {
    "base": 118,
    "widths": {"tablet": "kypros-tablet.html"},
    "props": f"{{ backLabel: string; onBack: () => void; title: string; tileLabel: Record<{_GAME_IDS}, string>; on: Record<{_GAME_IDS}, boolean>; off: Record<{_GAME_IDS}, boolean>; "
             f"onPick: Record<{_GAME_IDS}, () => void>; error: ReactNode; caption: string; offerText: string; busy: boolean; onOffer: () => void }}",
    "sub": [*_FRAME,
        (r'<span class="btn" style="width:48px', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" data-testid="game-hide" class="btn" style="width:48px'),
        _HELP,
        (r'<p style="margin:0;font:600 (\d+)px([^"]*)">Play with Eleni</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>'),
        (r'<div class="rise" style="(--d:1;display:grid;grid-template-columns:[^"]*)">', r'<div role="radiogroup" aria-label="⟦p.title⟧" class="rise" style="\1">'),
        _game_tiles(),
        (r'(<div style="margin-top:auto;display:flex;flex-direction:column;gap:12px">)', r'⟦p.error⟧\1'),
        (r'>Chess · about 30 min<', ' data-testid="game-caption">⟦p.caption⟧<'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onOffer⟧" aria-disabled="⟦p.busy⟧" data-testid="game-propose" class="cta rise btn"'),
        (r'</svg>Offer chess</span>', '</svg>⟦p.offerText⟧</span>'),
    ],
}

# Screen 119 `chat-game-offer`: the proposal's card in the talk (the card only; the line before it and the foot are the talk's). Mine waits for
# the answer (no buttons); theirs has «Not now» and «Play». The archive's «about 30 min · in this talk» is left out as in 118.
FAMILIES["chat-offer"] = {
    "base": 119,
    "props": "{ cardId?: string; mark: ReactNode; titleId?: string; title: string; answers: boolean; busy: boolean; declineText: string; onDecline: () => void; acceptText: string; onAccept: () => void }",
    "sub": [
        (r'^[\s\S]*?(<div class="rise" style="--d:2;border-radius:22px;padding:14px 16px[\s\S]*?Play</span></div></div></div>)[\s\S]*$', r'\1'),
        (r'^<div class="rise" style="', '<div data-testid="⟦p.cardId⟧" class="rise" style="'),
        (r'(<span style="width:46px[^"]*">)<svg[\s\S]*?</svg></span>', r'\1⟦p.mark⟧</span>'),
        (r'<span style="(font:600 15\.5px[^"]*)">Eleni offers chess</span><br><span [^>]*>about 30 min · in this talk</span>', r'<span data-testid="⟦p.titleId⟧" style="\1">⟦p.title⟧</span>'),
        (r'(<div class="btnrow"[\s\S]*?Play</span></div></div>)', r'⟪answers⟫\1⟪/⟫'),
        (r'<span class="btn" (style="flex:1;height:48px;[^"]*">)<svg[\s\S]*?</svg>Not now</span>',
         r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onDecline⟧" aria-disabled="⟦p.busy⟧" data-testid="game-decline" class="btn" \1⟦p.declineText⟧</span>'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onAccept⟧" aria-disabled="⟦p.busy⟧" data-testid="game-accept" class="cta rise btn"'),
        (r'</svg>Play</span>', '</svg>⟦p.acceptText⟧</span>'),
    ],
}

# The two sheets over the talk. Each is the archive's dim and box (the scrim, the handle, the title) taken from the screen; the tiles inside are
# the app's (chat-parts.gen.tsx: MenuTile, SpanTile, SpanTileOn, also from the archive). Dim and box close with the sheet: `onClose`.
_DIM = (r'^<div style="(position:absolute;inset:0;z-index:20;[^"]*)"></div><div class="wpop" style=',
        r'<div role="button" tabIndex="⟦-1⟧" onClick="⟦p.onClose⟧" aria-label="⟦p.closeLabel⟧" data-testid="menu-close" style="\1"></div>'
        r'<div class="wpop" role="dialog" aria-modal="⟦true⟧" aria-labelledby="chm-title" data-testid="chat-menu" style=')

# Screen 116 `chat-more`: six tiles in two rows of three. The archive's fourth tile is «Report», the app's is «New keys» (no report in a talk yet):
# the tiles are the app's, the sheet is the archive's.
FAMILIES["chat-more"] = {
    "base": 116,
    "props": "{ onClose: () => void; closeLabel: string; title: string; row1: ReactNode; row2: ReactNode }",
    "sub": [
        (r'^[\s\S]*?(<div style="position:absolute;inset:0;z-index:20;[\s\S]*?Block</span></div></div></div>)[\s\S]*$', r'\1'),
        _DIM,
        (r'<span style="(font:600 15px[^"]*)">Talk with Eleni</span>', r'<span id="chm-title" role="heading" aria-level="⟦2⟧" style="\1">⟦p.title⟧</span>'),
        (r'(<div style="display:flex;flex-direction:column;gap:8px">)<div style="display:flex;gap:8px">[\s\S]*?Block</span></div></div>',
         r'\1<div style="display:flex;gap:8px">⟦p.row1⟧</div><div style="display:flex;gap:8px">⟦p.row2⟧</div></div>'),
        (r'^([\s\S]*)$', r'<>\1</>'),  # two siblings, the scrim and the box
    ],
}

# Screen 117 `chat-fade`: the archive draws a two-sided «keep this talk» choice (the shorter choice wins, the other's pick, «Keep 1 day»). The app
# changes its own span at once (chat_state changeSpan): the other's choice and the confirm button have no data or move to draw, they are cut; the
# explanation under the title is the app's words about the silence.
FAMILIES["chat-fade"] = {
    "base": 117,
    "props": "{ onClose: () => void; closeLabel: string; title: string; lead: string; tiles: ReactNode }",
    "sub": [
        (r'^[\s\S]*?(<div style="position:absolute;inset:0;z-index:20;[\s\S]*?Keep 1 day</span></div></div>)[\s\S]*$', r'\1'),
        _DIM,
        (r'<p (style="margin:0;font:600 22px[^"]*")>Keep this talk</p>', r'<p id="chm-title" role="heading" aria-level="⟦2⟧" \1>⟦p.title⟧</p>'),
        (r'>Both of you have to choose it\.<br>The shorter choice wins\.<', ' data-testid="span-lead">⟦p.lead⟧<'),
        (r'<div style="display:flex;gap:6px"><span class="btn"[\s\S]*?a week</span></div>', '<div role="radiogroup" aria-labelledby="chm-title" style="display:flex;gap:6px">⟦p.tiles⟧</div>'),
        (r'<div style="display:flex;align-items:center;gap:10px;margin-top:14px;padding:12px 14px;[\s\S]*?Eleni chose 3 days</span></div>', ''),
        (r'<div style="margin-top:14px;display:flex;flex-direction:column"><span class="cta rise btn"[\s\S]*?Keep 1 day</span></div>', ''),
        (r'^([\s\S]*)$', r'<>\1</>'),
    ],
}

# Screen 123 `chat-end-confirm`: the screen's frame and its back; the body (the mark, the question, the two answers) is confirm.gen.tsx's, also the archive's.
FAMILIES["chat-end-confirm"] = {
    "base": 123,
    "props": "{ backLabel: string; onBack: () => void; body: ReactNode }",
    "sub": [*_FRAME,
        (r'<span class="btn" style="width:46px', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" data-testid="menu-back" class="btn" style="width:46px'),
        (r'<div style="margin:auto 0;[\s\S]*?</svg>[^<]+</span></div></div>', '⟦p.body⟧'),
    ],
}
