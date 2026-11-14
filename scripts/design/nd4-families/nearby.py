# Zone «nearby»: screens of 3 · Рядом that a person fills in. Runs inside nd4-extract.py with its names (FAMILIES, _FRAME, _WIDTHS, blocks, BASE_FILE);
# the archive markup is taken as is, a family only puts in data and moves.

# Screens 59 `composer` and 60 `composer-refused`: «New phrase». The archive draws the phrase as a paragraph with a caret; the person writes
# in it, so the paragraph is a textarea in the same style (the caret is the browser's, in the accent). The place row shows the place and the circle,
# not a street and a distance (a phrase has no street; the distance is the app's own, none without a place). The line under the card is the node's
# count of live phrases left (the archive's «2 of 3 left this hour» is an hour limit the node does not have). 60 is shown when the node refuses:
# its title is the node's refusal; «The next one in 24 min» is not the node's data and is left out. The muted button stays pressable: it says the same text again (a refusal of the moment, like a lost line, may pass); a new text clears the refusal.
_CP_MODES = {"just me": "alone", "with a friend": "company", "a group": "party"}
_CP_ZONES = {"300 m": "z300", "1 km": "z1000", "3 km": "z3000", "10 km": "z10000"}
_CP_M = " | ".join(f"'{m}'" for m in _CP_MODES.values())
_CP_Z = " | ".join(f"'{z}'" for z in _CP_ZONES.values())
_CP_BACK = (r'<span class="btn" style="width:48px', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" data-testid="composer-back" class="btn" style="width:48px')
_CP_COMMON = [
    _CP_BACK, _HELP,
    (r'<p style="margin:0;font:600 24px([^"]*)">New phrase</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 24px\1">⟦p.title⟧</p>'),
    # the phrase: a paragraph in the archive, the field here
    (r'<p style="margin:0;font:500 24px/1\.22 ([^"]*)">[^<]*(?:<span class="caret"[^>]*></span>)?</p>',
     r'''<textarea value="⟦p.text⟧" onChange="⟦p.onText⟧" placeholder="⟦p.hint⟧" aria-label="⟦p.hint⟧" lang="⟦p.lang⟧" data-testid="text" data-size="⟦p.size⟧" '''
     r'''style="margin:0;font:500 ⟦p.fs ?? '24px'⟧/1.22 \1flex:1;width:100%;min-height:96px;padding:0;border:0;outline:0;resize:none;background:transparent;caret-color:var(--accent)"/>'''),
    (r'>\d+ / 140<', ' data-testid="counter">⟦p.count⟧<'),
    (r'>lives 4 h<', ' data-testid="life">⟦p.lifeText⟧<'),
]


def _cp_ink(s, a, b):
    return s.replace(f'stroke="{a}"', f'stroke="{b}"').replace(f"color:{a};", f"color:{b};")


def _cp_modes():
    rx = r'<span class="btn" aria-label="(just me|with a friend|a group)" style="([^"]*)">(<svg[\s\S]*?</svg>)(?:just me|with a friend|a group)</span>'

    def rep(m):
        page = m.string
        lit = re.search(r'aria-label="just me" style="([^"]*)"', page)[1]
        plain = re.search(r'aria-label="with a friend" style="([^"]*)"', page)[1]
        mid, style, svg = _CP_MODES[m[1]], m[2], m[3]
        if style not in (lit, plain):
            raise SystemExit(f"composer: the {m[1]} tile is neither the lit nor the plain look")
        look = {True: (lit, _cp_ink(svg, "#2a2926", "#fff")), False: (plain, _cp_ink(svg, "#fff", "#2a2926"))}
        out = ""
        for on in (True, False):
            st, sv = look[on]
            out += (f'⟪{"modeOn" if on else "modeOff"}.{mid}⟫<span role="radio" aria-checked="⟦{"true" if on else "false"}⟧" tabIndex="⟦0⟧" onClick="⟦p.onMode.{mid}⟧" '
                    f'aria-label="⟦p.modeLabel.{mid}⟧" data-testid="mode-{mid}" class="btn" style="{st}">{sv}⟦p.modeLabel.{mid}⟧</span>⟪/⟫')
        return out
    return (rx, rep)


def _cp_zones():
    rx = r'<span class="btn" style="(flex:1;height:44px;[^"]*)">(300 m|1 km|3 km|10 km)</span>'

    def rep(m):
        page = m.string
        plain = re.search(r'<span class="btn" style="(flex:1;height:44px;[^"]*)">300 m<', page)[1]
        lit = re.search(r'<span class="btn" style="(flex:1;height:44px;[^"]*)">1 km<', page)[1]
        if m[1] not in (plain, lit):
            raise SystemExit(f"composer: the {m[2]} chip is neither the plain nor the lit look")
        zid, metres = _CP_ZONES[m[2]], {"z300": 300, "z1000": 1000, "z3000": 3000, "z10000": 10000}[_CP_ZONES[m[2]]]
        out = ""
        for on, st in ((True, lit), (False, plain)):
            out += (f'⟪{"zoneOn" if on else "zoneOff"}.{zid}⟫<span role="radio" aria-checked="⟦{"true" if on else "false"}⟧" tabIndex="⟦0⟧" onClick="⟦p.onZone.{zid}⟧" '
                    f'data-testid="zone-{metres}" class="btn" style="{st}">⟦p.zoneLabel.{zid}⟧</span>⟪/⟫')
        return out
    return (rx, rep)


_CP_SEND = [
    (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onSend⟧" aria-disabled="⟦p.busy || !p.canSend⟧" aria-busy="⟦p.busy⟧" data-testid="send" class="cta rise btn"'),
    (r'</svg>Post</span>', '</svg>⟦p.sendText⟧</span>'),
]

FAMILIES["composer"] = {
    "base": 59,
    "widths": _WIDTHS,
    "props": f"{{ backLabel: string; onBack: () => void; title: string; text: string; fs?: string; lang?: string; size: string; onText: (e: ChangeEvent<HTMLTextAreaElement>) => void; hint: string; "
             f"count: string; lifeText: string; place: string; placeSub: string; onWhere?: () => void; "
             f"modeLabel: Record<{_CP_M}, string>; modeOn: Record<{_CP_M}, boolean>; modeOff: Record<{_CP_M}, boolean>; onMode: Record<{_CP_M}, () => void>; "
             f"farText: string; zoneLabel: Record<{_CP_Z}, string>; zoneOn: Record<{_CP_Z}, boolean>; zoneOff: Record<{_CP_Z}, boolean>; onZone: Record<{_CP_Z}, () => void>; "
             f"note: string; sendText: string; busy: boolean; canSend: boolean; onSend: () => void }}",
    "sub": [*_FRAME, *_CP_COMMON,
        (r'<div class="rise btn" style="(--d:2;display:flex;align-items:center;gap:12px;height:58px[^"]*)">',
         r'<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onWhere⟧" data-testid="composer-where" class="rise btn" style="\1">'),
        (r'>Kafeneio Lemesos<', ' data-testid="composer-place">⟦p.place⟧<'),
        (r'>Old Town · 120 m<', '>⟦p.placeSub⟧<'),
        # the three modes and the four circles: each drawn in both looks, from the archive's own two; the app lights the chosen
        _cp_modes(),
        (r'<div class="rise" style="--d:4"><span style="([^"]*)">How far</span><div style="display:flex;gap:6px">',
         r'<div role="radiogroup" aria-label="⟦p.farText⟧" class="rise" style="--d:4"><span style="\1">⟦p.farText⟧</span><div style="display:flex;gap:6px">'),
        _cp_zones(),
        (r'>Checked in a minute · 2 of 3 left this hour<', ' data-testid="live-left">⟦p.note⟧<'),
        *_CP_SEND,
    ],
}

FAMILIES["composer-refused"] = {
    "base": 60,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; onBack: () => void; title: string; text: string; fs?: string; lang?: string; size: string; onText: (e: ChangeEvent<HTMLTextAreaElement>) => void; hint: string; "
             "count: string; lifeText: string; why: string; sendText: string; busy: boolean; onSend: () => void }",
    "sub": [*_FRAME, *_CP_COMMON,
        (r'>3 phrases this hour<', ' role="alert" data-testid="refused">⟦p.why⟧<'),
        (r'<br><span style="font:500 13\.5px/1\.25 Golos Text,serif;color:#6f685d;">The next one in 24 min\. Your draft stays here\.</span>', ''),
        (r'<span class="btn" style="(height:58px;border-radius:22px;background:[^"]*)">', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onSend⟧" aria-busy="⟦p.busy⟧" data-testid="send" class="btn" style="\1">'),
        (r'</svg>Post in 24 min</span>', '</svg>⟦p.sendText⟧</span>'),
    ],
}


# Screen 61 `composer-offer`: «New phrase» opened from a venue's offer (screen 62's «Say it with this offer»). The phrase carries the picked
# offer's chip; in place of «who» and «how far», the offers nearby, the picked one lit. The node keeps no link from a phrase to a venue's offer:
# the picked offer's discount and its venue go into the phrase's discount_value and conditions (relay/node/src/routes/feed.ts), as the
# neighbour's offer is drawn in the feed (BACKEND_GAPS 61). Two rows, each drawn in the archive's lit and plain looks.
_CO_ROW = (r'<div class="rise btn" style="(--d:[34];[^"]*)">(<svg[\s\S]*?</svg>)<div style="([^"]*)"><span style="([^"]*)">[^<]*</span><br>'
           r'<span style="([^"]*)">[^<]*</span></div>((?:<span[^>]*>)?<svg[\s\S]*?</svg>(?:</span>)?)</div>')


def _co_rows(m):
    rows = re.findall(_CO_ROW, m[0])
    if len(rows) != 2:
        raise SystemExit("composer-offer: screen 61 no longer draws two offers")
    out = []
    for i in range(2):
        for flag, (style, svg, box, a, b, tail) in (("lit", rows[0]), ("dim", rows[1])):
            style = re.sub(r"--d:\d", f"--d:{3 + i}", style)
            out.append(f'⟪{flag}[{i}]⟫<div role="radio" tabIndex="⟦0⟧" onClick="⟦p.onOffer({i})⟧" aria-checked="⟦p.lit[{i}]⟧" data-testid="composer-offer" class="rise btn" style="{style}">'
                       f'{svg}<div style="{box}"><span style="{a}">⟦p.offers[{i}]?.title⟧</span><br><span style="{b}">⟦p.offers[{i}]?.sub⟧</span></div>{tail}</div>⟪/⟫')
    return f'<div role="radiogroup" aria-label="⟦p.nearText⟧" style="display:contents">{"".join(out)}</div>'


FAMILIES["composer-offer"] = {
    "base": 61,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; onBack: () => void; title: string; text: string; fs?: string; lang?: string; size: string; onText: (e: ChangeEvent<HTMLTextAreaElement>) => void; hint: string; "
             "count: string; lifeText: string; chip: string; nearText: string; offers: ({ title: string; sub: string } | undefined)[]; lit: boolean[]; dim: boolean[]; "
             "onOffer: (i: number) => () => void; note: string; sendText: string; busy: boolean; canSend: boolean; onSend: () => void }",
    "sub": [*_FRAME, *_CP_COMMON,
        (r'(<div style="margin-top:12px;display:inline-flex;[^"]*">)(<svg[\s\S]*?</svg>)−15% for two · Kalinda</div>', r'⟪chip⟫\1\2<span data-testid="composer-chip">⟦p.chip⟧</span></div>⟪/⟫'),
        (r'(<span style="font:700 11\.5px[^"]*">)offers nearby</span>', r'\1⟦p.nearText⟧</span>'),
        (r'(?:' + _CO_ROW + r'){2}', _co_rows),
        (r'(<div class="rise" style="--d:4;text-align:center;[^"]*")>Both of you show the phrase at the counter\.</div>', r'\1 data-testid="composer-offer-note">⟦p.note⟧</div>'),
        *_CP_SEND,
    ],
}


# Screen 65 `lost-compose`: «Lost a pet». A lost notice is a phrase of kind "lost" on the node (routes/feed.ts SEND_KINDS): one live at a
# time, three days. The archive's three rows (who, signs, last seen) are fields; the node takes one text, so the app joins them
# (lost-logic.ts). The kind row: «Phrase» goes back to the plain composer; «Lost» and «Found» are this screen, lit by `stray`
# (owner 12.11.2026 «Сделать объявление «нашёл»»: a found pet or thing is the node's kind "stray", db/096). The tab not lit takes
# the archive's plain look, its icon in the text colour; the lit one the accent, its icon white. The radius chips are the composer's.
_LC_FIELD = r'<div style="(display:flex;align-items:center;gap:10px;height:52px;[^"]*)"><span style="([^"]*)">(Who|Signs|Last seen)</span><span style="([^"]*)">[^<]*</span></div>'


def _lc_field(m):
    key = {"Who": "who", "Signs": "signs", "Last seen": "seen"}[m[3]]
    box = re.sub(r";box-shadow:inset 0 0 0 1\.6px #c2613f", "", m[1])
    return (f'<label style="{box}"><span style="{m[2]}">⟦p.label.{key}⟧</span><input type="text" value="⟦p.value.{key}⟧" onChange="⟦p.onField.{key}⟧" '
            f'placeholder="⟦p.hint.{key}⟧" maxLength="⟦p.max⟧" data-testid="lost-{key}" style="flex:1;min-width:0;height:100%;padding:0;border:0;outline:0;background:transparent;{m[4]}"/></label>')


def _lc_kinds(m):
    tabs = re.findall(r'<span class="btn" style="([^"]*)">(<svg[\s\S]*?</svg>)(Phrase|Lost|Found)</span>', m[0])
    if [t[2] for t in tabs] != ["Phrase", "Lost", "Found"]:
        raise SystemExit("lost-compose: the kind row is no longer Phrase, Lost, Found")
    (ps, pv, _), (ls, lv, _), (fs, fv, _) = tabs
    plain = lambda v: v.replace('stroke="#fff"', '').replace("color:#fff", "color:var(--text);stroke:var(--text)")
    lit = lambda v: re.sub(r"color:var\(--text\);?(stroke:var\(--text\))?", "color:#fff", v).replace('<svg ', '<svg stroke="#fff" ', 1) if 'stroke="#fff"' not in v else v

    def tab(kind, text, on):
        style, icon = (ls, lit(lv if kind == "lost" else fv)) if on else (fs, plain(lv if kind == "lost" else fv))
        click = "onLost" if kind == "lost" else "onStray"
        return (f'⟪{"" if on else "not"}{"Lost" if kind == "lost" else "Stray"}⟫<span role="button" tabIndex="⟦0⟧" onClick="⟦p.{click}⟧" '
                f'aria-current="⟦{"true" if on else "false"}⟧" data-testid="lost-kind-{kind}" class="btn" style="{style}">{icon}⟦p.{text}⟧</span>⟪/⟫')
    return (f'{m[1]}<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onPhrase⟧" data-testid="lost-kind-phrase" class="btn" style="{ps}">{pv}⟦p.phraseText⟧</span>'
            + tab("lost", "lostText", True) + tab("lost", "lostText", False) + tab("stray", "foundText", True) + tab("stray", "foundText", False) + '</div>')


def _lc_zones():
    """The radius chips of 65: the archive lights one of four (not the composer's 1 km), so the plain look is the one three share."""
    rx = r'<span class="btn" style="(flex:1;height:44px;[^"]*)">(300 m|1 km|3 km|10 km)</span>'

    def rep(m):
        looks = re.findall(rx, m.string)
        styles = [s for s, _ in looks]
        plain = max(set(styles), key=styles.count)
        lit = [s for s in styles if s != plain]
        if len(looks) != 4 or len(lit) != 1:
            raise SystemExit("lost-compose: the radius row is no longer four chips with one lit")
        zid = _CP_ZONES[m[2]]
        metres = {"z300": 300, "z1000": 1000, "z3000": 3000, "z10000": 10000}[zid]
        return "".join(f'⟪{"zoneOn" if on else "zoneOff"}.{zid}⟫<span role="radio" aria-checked="⟦{"true" if on else "false"}⟧" tabIndex="⟦0⟧" onClick="⟦p.onZone.{zid}⟧" '
                       f'data-testid="zone-{metres}" class="btn" style="{st}">⟦p.zoneLabel.{zid}⟧</span>⟪/⟫' for on, st in ((True, lit[0]), (False, plain)))
    return (rx, rep)


FAMILIES["lost-compose"] = {
    "base": 65,
    "widths": _WIDTHS,
    "props": f"{{ backLabel: string; onBack: () => void; title: string; phraseText: string; lostText: string; onPhrase: () => void; "
             "foundText: string; Lost: boolean; notLost: boolean; Stray: boolean; notStray: boolean; onLost: () => void; onStray: () => void; "
             "label: Record<'who' | 'signs' | 'seen', string>; hint: Record<'who' | 'signs' | 'seen', string>; value: Record<'who' | 'signs' | 'seen', string>; "
             "onField: Record<'who' | 'signs' | 'seen', (e: ChangeEvent<HTMLInputElement>) => void>; max: number; farText: string; "
             f"zoneLabel: Record<{_CP_Z}, string>; zoneOn: Record<{_CP_Z}, boolean>; zoneOff: Record<{_CP_Z}, boolean>; onZone: Record<{_CP_Z}, () => void>; "
             "note: string; sendText: string; busy: boolean; canSend: boolean; onSend: () => void }",
    "sub": [*_FRAME, _CP_BACK, _HELP,
        (r'<p style="([^"]*)">Lost a pet</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'(<div class="rise" style="--d:1;display:flex;gap:6px">)(?:<span class="btn" style="[^"]*"><svg[\s\S]*?</svg>(?:Phrase|Lost|Found)</span>){3}</div>', _lc_kinds),
        (_LC_FIELD, _lc_field),
        (r'>How far<', '>⟦p.farText⟧<'),
        _lc_zones(),
        (r'>Lives 3 days, you can extend\. Next — a flyer to print, with a photo\.<', ' data-testid="lost-note">⟦p.note⟧<'),
        *_CP_SEND,
    ],
}


# newdesign4 66 `lost-open`: one's own lost notice open: the kind and age, the words, how many neighbours saw it,
# their marks on a map (the archive's map picture is a sample: the app gives its own as p.map), message the owner, «I saw him here».
_LO_BTN48 = '<span class="btn" style="width:48px'
FAMILIES["lost-open"] = {
    "base": 66,
    "widths": _WIDTHS,
    # the laptop draws 66 as the pane beside the feed (kypros-laptop.html block 66)
    "side": ("kypros-laptop.html",),
    "props": "{ backLabel: string; onBack: () => void; canComplain: boolean; menuLabel: string; onMenu: () => void; kindText: string; since: string; text: string; "
             "seenText: string; map: ReactNode; zoomIn: string; zoomOut: string; onZoomIn: () => void; onZoomOut: () => void; "
             "messageLabel: string; onMessage: () => void; canSee: boolean; seenHere: string; onSeen: () => void }",
    "sub": [*_FRAME,
        # «…» files a complaint (three end a notice): not on one's own notice; the app asks a second tap (LostOpen.tsx)
        (r'(>\?</span>)' + _LO_BTN48 + r'([^"]*)">(<svg[\s\S]*?</svg>)</span>',
         r'\1⟪canComplain⟫<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onMenu⟧" aria-label="⟦p.menuLabel⟧" data-testid="lost-menu" class="btn" style="width:48px\2">\3</span>⟪/⟫'),
        _CP_BACK, _HELP,
        (r'(</svg>)Lost</span>', r'\1⟦p.kindText⟧</span>'),
        (r'>since Tuesday · 300 m<', ' data-testid="lost-since">⟦p.since⟧<'),
        (r'<p style="([^"]*)">Grey cat, Mitsos\. Shy, answers to his name\. Near Molos\.</p>', r'<p data-testid="lost-text" style="\1">⟦p.text⟧</p>'),
        (r'>seen by neighbours · 3<', ' data-testid="lost-seen-count">⟦p.seenText⟧<'),
        (r'(<div class="rise" style="--d:2;position:relative;[^"]*">)<svg[\s\S]*?</svg>(<div style="position:absolute;right:10px)', '\\1⟦p.map⟧\\2'),
        (r'<span style="(width:36px;height:36px;[^"]*)">\+</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onZoomIn⟧" aria-label="⟦p.zoomIn⟧" data-testid="map-in" class="btn" style="\1">+</span>'),
        (r'<span style="(width:36px;height:36px;[^"]*)">–</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onZoomOut⟧" aria-label="⟦p.zoomOut⟧" data-testid="map-out" class="btn" style="\1">–</span>'),
        (r'<span aria-label="Message the owner" class="btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onMessage⟧" aria-label="⟦p.messageLabel⟧" data-testid="lost-message" class="btn"'),
        # the author is not offered «I saw him here»: the node refuses a mark on one's own notice (routes/lost.ts, 409)
        (r'<span class="cta rise btn"', '⟪canSee⟫<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onSeen⟧" data-testid="lost-seen-here" class="cta rise btn"'),
        (r'(</svg>)I saw him here</span>', r'\1⟦p.seenHere⟧</span>⟪/⟫'),
    ],
}


# newdesign4 67 `lost-seen`: «Seen him?» — a neighbour marks where and when they saw the pet. The node keeps a mark as words
# (relay/node/src/routes/lost.ts: where, when of now/15m/1h/earlier), no coordinates, so the archive's map is the app's own p.map
# and the line «Add a line» is the «where» field (BACKEND_GAPS 66). The four time chips are the node's four `when` values.
_LS_WHEN = {"now": "now", "15 min ago": "m15", "1 h ago": "h1", "earlier": "earlier"}  # keys, not the node's 15m/1h: a JSX member needs a name
_LS_W = " | ".join(f"'{w}'" for w in _LS_WHEN.values())


def _ls_when():
    rx = r'<span class="btn" style="(flex:1 1 auto;height:40px;[^"]*)">(now|15 min ago|1 h ago|earlier)</span>'

    def rep(m):
        styles = [s for s, _ in re.findall(rx, m.string)]
        plain = max(set(styles), key=styles.count)
        lit = [s for s in styles if s != plain]
        if len(styles) != 4 or len(lit) != 1:
            raise SystemExit("lost-seen: the time row is no longer four chips with one lit")
        k = _LS_WHEN[m[2]]
        return "".join(f'⟪{"whenOn" if on else "whenOff"}.{k}⟫<span role="radio" aria-checked="⟦{"true" if on else "false"}⟧" tabIndex="⟦0⟧" onClick="⟦p.onWhen.{k}⟧" '
                       f'data-testid="when-{ {'m15': '15m', 'h1': '1h'}.get(k, k)}" class="btn" style="{st}">⟦p.whenLabel.{k}⟧</span>⟪/⟫' for on, st in ((True, lit[0]), (False, plain)))
    return (rx, rep)


FAMILIES["lost-seen"] = {
    "base": 67,
    "widths": _WIDTHS,
    # the laptop draws 67 as the pane beside the feed, like 66 (kypros-laptop.html block 67)
    "side": ("kypros-laptop.html",),
    "props": f"{{ backLabel: string; onBack: () => void; title: string; hintText: string; map: ReactNode; zoomIn: string; zoomOut: string; "
             "onZoomIn: () => void; onZoomOut: () => void; "
             f"whenLabel: Record<{_LS_W}, string>; whenOn: Record<{_LS_W}, boolean>; whenOff: Record<{_LS_W}, boolean>; onWhen: Record<{_LS_W}, () => void>; "
             "where: string; whereHint: string; onWhere: (e: ChangeEvent<HTMLInputElement>) => void; max: number; "
             "note: string; sendText: string; busy: boolean; canSend: boolean; onSend: () => void }",
    "sub": [*_FRAME, _CP_BACK, _HELP,
        (r'<p style="([^"]*)">Seen him\?</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'>Where exactly\? Move the map so the pin is on the spot\.<', ' data-testid="seen-hint">⟦p.hintText⟧<'),
        (r'(<div class="rise" style="--d:2;position:relative;[^"]*">)<svg[\s\S]*?</svg>(<div style="position:absolute;right:10px)', '\\1⟦p.map⟧\\2'),
        (r'<span style="(width:36px;height:36px;[^"]*)">\+</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onZoomIn⟧" aria-label="⟦p.zoomIn⟧" data-testid="map-in" class="btn" style="\1">+</span>'),
        (r'<span style="(width:36px;height:36px;[^"]*)">–</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onZoomOut⟧" aria-label="⟦p.zoomOut⟧" data-testid="map-out" class="btn" style="\1">–</span>'),
        _ls_when(),
        (r'<div class="rise" style="(--d:4;display:flex;align-items:center;gap:10px;height:50px;[^"]*)">(<svg[\s\S]*?</svg>)<span style="([^"]*)">Add a line, e\.g\. “under the blue car”</span></div>',
         r'<label class="rise" style="\1">\2<input type="text" value="⟦p.where⟧" onChange="⟦p.onWhere⟧" placeholder="⟦p.whereHint⟧" aria-label="⟦p.whereHint⟧" maxLength="⟦p.max⟧" '
         r'data-testid="seen-where" style="flex:1;min-width:0;height:100%;padding:0;border:0;outline:0;background:transparent;\3"/></label>'),
        (r'>The owner sees the spot and the time\. Your name stays hidden\.<', ' data-testid="seen-note">⟦p.note⟧<'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onSend⟧" aria-disabled="⟦p.busy || !p.canSend⟧" aria-busy="⟦p.busy⟧" data-testid="send" class="cta rise btn"'),
        (r'</svg>Send</span>', '</svg>⟦p.sendText⟧</span>'),
    ],
}


# newdesign4 68 `lost-print`: the flyer of one's own lost notice, A4. The words are the notice's (one text on the node: its first
# sentence is the head, the rest under it); the QR is the app's own, to `<origin>/l/<id>` (relay/node/src/routes/lost.ts page),
# so it always shows the notice as it is now. The photo is a file picked on this device and drawn here only: never sent.
# «Save PDF» and «Print A4» both hand the page to the browser's print (a PDF is a printer there); app/src/screens/flyer.css keeps only the sheet.
FAMILIES["lost-print"] = {
    "base": 68,
    "widths": _WIDTHS,
    "width_skip": {"laptop": {16, 17, 18}},  # the laptop's flyer has no three tips
    "props": "{ backLabel: string; onBack: () => void; title: string; lostWord: string; photo: ReactNode; head: string; text: string; "
             "qrBox: string; qrPath: string; qrText: string; qrNote: string; photoNote: string; changeText: string; "
             "onPhoto: (e: ChangeEvent<HTMLInputElement>) => void; tipNear: string; tipWhere: string; tipFresh: string; "
             "pdfText: string; onPdf: () => void; printText: string; onPrint: () => void }",
    "sub": [*_FRAME, _CP_BACK, _HELP,
        (r'<p style="([^"]*)">Flyer</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'<div style="(width:\d+px;aspect-ratio:210/297;[^"]*)">', r'<div data-testid="flyer" style="\1">'),
        (r'>LOST<', '>⟦p.lostWord⟧<'),
        (r'(<div style="position:relative;height:\d+px;border-radius[^"]*">)', '\\1⟦p.photo⟧'),
        (r'>Grey cat · Mitsos<', ' data-testid="flyer-head">⟦p.head⟧<'),
        (r'>Shy, answers to his name\. Last seen near Molos, by the kiosk, on Tuesday\.<', ' data-testid="flyer-text">⟦p.text⟧<'),
        (r'<svg width="(\d+)" height="\d+" viewBox="0 0 \d+ \d+" style="([^"]*)">(?:<rect [^>]*/>)+</svg>',
         r'<svg width="\1" height="\1" viewBox="⟦p.qrBox⟧" style="\2" data-testid="flyer-qr" shape-rendering="crispEdges"><path d="⟦p.qrPath⟧" fill="#2a2926"/></svg>'),
        (r'>Seen him\? Point your camera — mark where\.<br/?>', '>⟦p.qrText⟧<br/>'),
        (r'>No app needed · sosed<', '>⟦p.qrNote⟧<'),
        (r'>Photo stays on this phone — never uploaded<', ' data-testid="flyer-photo-note">⟦p.photoNote⟧<'),
        (r'<span style="(margin-left:auto;font:600 13px Golos Text;[^"]*)">Change</span>',
         r'<label data-testid="flyer-photo" style="\1">⟦p.changeText⟧<input type="file" accept="image/*" onChange="⟦p.onPhoto⟧" data-testid="flyer-photo-input" style="display:none"/></label>'),
        (r'>Within 300 m of where he was last seen<', '>⟦p.tipNear⟧<'),
        (r'>Kiosks, cafés, vets, bus stops<', '>⟦p.tipWhere⟧<'),
        (r'>QR always shows the latest — no need to reprint<', '>⟦p.tipFresh⟧<'),
        (r'<span class="btn" style="(flex:1;height:\d+px;[^"]*)">(<svg[\s\S]*?</svg>)Save PDF</span>',
         r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onPdf⟧" data-testid="flyer-pdf" class="btn" style="\1">\2⟦p.pdfText⟧</span>'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onPrint⟧" data-testid="flyer-print" class="cta rise btn"'),
        (r'</svg>Print A4</span>', '</svg>⟦p.printText⟧</span>'),
    ],
}


# newdesign4 69 `lost-scan`: a lost notice's page for whoever scanned its flyer, no sign-up (relay/node/src/routes/lost.ts GET /l/:id:
# kind, text, how many marks; never where, never who). The archive's map of marks is a sample: the page has only the count, so its
# place is the app's own p.map. «I saw him» is 67's form sent without a seat (POST /l/:id/seen); «Open sosed» is the app's start.
FAMILIES["lost-scan"] = {
    "base": 69,
    "widths": _WIDTHS,
    "side": ("kypros-laptop.html",),
    "props": "{ backLabel: string; onBack: () => void; kindText: string; head: string; rest: string; seenText: string; map: ReactNode; "
             "zoomIn: string; zoomOut: string; onZoomIn: () => void; onZoomOut: () => void; note: string; openText: string; onOpen: () => void; "
             "seenHere: string; onSeen: () => void }",
    "sub": [*_FRAME, _CP_BACK, _HELP,
        (r'(</svg>)Lost</span>', r'\1⟦p.kindText⟧</span>'),
        (r'<p style="([^"]*)">Grey cat, Mitsos</p>', r'<p role="heading" aria-level="⟦1⟧" data-testid="scan-head" style="\1">⟦p.head⟧</p>'),
        (r'>lost near Molos · since Tue<', ' data-testid="scan-rest">⟦p.rest⟧<'),
        (r'>seen by neighbours · 3<', ' data-testid="scan-seen-count">⟦p.seenText⟧<'),
        (r'(<div class="rise" style="--d:2;position:relative;[^"]*">)<svg[\s\S]*?</svg>(<div style="position:absolute;right:10px)', '\\1⟦p.map⟧\\2'),
        (r'<span style="(width:36px;height:36px;[^"]*)">\+</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onZoomIn⟧" aria-label="⟦p.zoomIn⟧" data-testid="map-in" class="btn" style="\1">+</span>'),
        (r'<span style="(width:36px;height:36px;[^"]*)">–</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onZoomOut⟧" aria-label="⟦p.zoomOut⟧" data-testid="map-out" class="btn" style="\1">–</span>'),
        (r'>No sign-up needed to help\. Join sosed to see more from your street\.<', ' data-testid="scan-note">⟦p.note⟧<'),
        (r'<span class="btn" style="(flex:1;height:\d+px;[^"]*)">(<svg[\s\S]*?</svg>)Open sosed</span>',
         r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onOpen⟧" data-testid="scan-open" class="btn" style="\1">\2⟦p.openText⟧</span>'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onSeen⟧" data-testid="scan-seen-here" class="cta rise btn"'),
        (r'(</svg>)I saw him</span>', r'\1⟦p.seenHere⟧</span>'),
    ],
}


# newdesign4 70 `lost-found`: the author marked the notice found (relay/node/src/routes/feed.ts POST /feed/:id/found: the row turns
# found for a day; /l/<id> says found). The archive's helpers line counts neighbours' marks; flyer scans are not counted by the node,
# so p.helped is the app's words. «Say thanks on the street» opens a new phrase.
FAMILIES["lost-found"] = {
    "base": 70,
    "widths": _WIDTHS,
    "side": ("kypros-laptop.html",),
    "props": "{ backLabel: string; onBack: () => void; head: string; lineA: string; lineB: string; helped: string; helpedNote: string; thanksText: string; onThanks: () => void }",
    "sub": [*_FRAME, _CP_BACK, _HELP,
        (r'<p style="([^"]*)">Mitsos is home</p>', r'<p role="heading" aria-level="⟦1⟧" data-testid="found-head" style="\1">⟦p.head⟧</p>'),
        (r'>Glad he’s back\. The phrase turns into<br/?>“Found” and fades in a day\.<', '>⟦p.lineA⟧<br/>⟦p.lineB⟧<'),
        (r'>3 neighbours helped · 2 flyers scanned 41 times<', ' data-testid="found-helped">⟦p.helped⟧<'),
        (r'>We’ll send them a thank-you\. The flyers’ QR now says “Found, thank you!”\.<', ' data-testid="found-note">⟦p.helpedNote⟧<'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onThanks⟧" data-testid="found-thanks" class="cta rise btn"'),
        (r'(</svg>)Say thanks on the street</span>', r'\1⟦p.thanksText⟧</span>'),
    ],
}


# newdesign4 76 `spot-gone`: a spot's code that no longer opens (the node's GET /s/:code answers "gone" for an old, full, closed or
# unknown code alike). Words only; «Open my street» is the feed.
FAMILIES["spot-gone"] = {
    "base": 76,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; onBack: () => void; head: string; lineA: string; lineB: string; hint: string; streetText: string; onStreet: () => void }",
    "sub": [*_FRAME, _CP_BACK, _HELP,
        (r'<p style="([^"]*)">This code is old</p>', r'<p role="heading" aria-level="⟦1⟧" data-testid="spot-gone-head" style="\1">⟦p.head⟧</p>'),
        (r'>The organiser changed it, or the spot<br/?>is full or closed\. Ask for the new one\.<', '>⟦p.lineA⟧<br/>⟦p.lineB⟧<'),
        (r'>Live codes change every minute — scan the screen at the door\.<', ' data-testid="spot-gone-hint">⟦p.hint⟧<'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onStreet⟧" data-testid="spot-gone-street" class="cta rise btn"'),
        (r'(</svg>)Open my street</span>', r'\1⟦p.streetText⟧</span>'),
    ],
}


# newdesign4 72 `spot-poster`: a spot's poster, laid out on the device as the lost flyer is (68): the picture is chosen here and never
# sent; the QR carries the spot's paper code link (<storefront>/s/<code>, the node's GET /s/:code). A4, A3 or a 10 cm sticker.
def _sp_size(key):
    return (r'<span class="btn" style="(flex:1 1 auto;height:40px;[^"]*)">' + {"a4": "A4", "a3": "A3", "sticker": r"Sticker 10 cm"}[key] + '</span>',
            r'<span role="radio" tabIndex="⟦0⟧" aria-checked="⟦p.size === ' + repr(key) + r'⟧" onClick="⟦p.onSize.' + key + r'⟧" data-testid="poster-size-' + key + r'" class="btn" style="\1">⟦p.sizeText.' + key + '⟧</span>')
FAMILIES["spot-poster"] = {
    "base": 72,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; onBack: () => void; title: string; photo: ReactNode; checkIn: string; name: string; "
             "qrBox: string; qrPath: string; qrText: string; qrText2: string; closedNote: string; photoNote: string; changeText: string; "
             "onPhoto: (e: ChangeEvent<HTMLInputElement>) => void; size: 'a4' | 'a3' | 'sticker'; sizeText: { a4: string; a3: string; sticker: string }; "
             "onSize: { a4: () => void; a3: () => void; sticker: () => void }; pdfText: string; onPdf: () => void; printText: string; onPrint: () => void }",
    "sub": [*_FRAME, _CP_BACK, _HELP,
        (r'<p style="([^"]*)">Poster</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'<div style="(width:\d+px;aspect-ratio:297/420;[^"]*)">', r'<div data-testid="poster" style="\1">'),
        (r'(<div style="position:relative;height:\d+px;border-radius[^"]*">)', '\\1⟦p.photo⟧'),
        (r'>Check in here<', '>⟦p.checkIn⟧<'),
        (r'>Warehouse · Saturday<', ' data-testid="poster-name">⟦p.name⟧<'),
        (r'<svg width="(\d+)" height="\d+" viewBox="0 0 \d+ \d+" style="([^"]*)">(?:<rect [^>]*/>)+</svg>',
         r'<svg width="\1" height="\1" viewBox="⟦p.qrBox⟧" style="\2" data-testid="poster-qr" shape-rendering="crispEdges"><path d="⟦p.qrPath⟧" fill="#2a2926"/></svg>'),
        (r'>Point your camera\.<br/?>See what people here are saying\.<br/?>', '>⟦p.qrText⟧<br/>⟦p.qrText2⟧<br/>'),
        (r'>Closed spot · only with this code<', '>⟦p.closedNote⟧<'),
        (r'>Your picture stays on this phone<', ' data-testid="poster-photo-note">⟦p.photoNote⟧<'),
        (r'<span style="(margin-left:auto;font:600 13px Golos Text;[^"]*)">Change</span>',
         r'<label data-testid="poster-photo" style="\1">⟦p.changeText⟧<input type="file" accept="image/*" onChange="⟦p.onPhoto⟧" data-testid="poster-photo-input" style="display:none"/></label>'),
        _sp_size("a4"), _sp_size("a3"), _sp_size("sticker"),
        (r'<span class="btn" style="(flex:1;height:\d+px;[^"]*)">(<svg[\s\S]*?</svg>)Save PDF</span>',
         r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onPdf⟧" data-testid="poster-pdf" class="btn" style="\1">\2⟦p.pdfText⟧</span>'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onPrint⟧" data-testid="poster-print" class="cta rise btn"'),
        (r'</svg>Print</span>', '</svg>⟦p.printText⟧</span>'),
    ],
}


# newdesign4 71 `spot-new`: «New spot» — the organiser names it and picks closed, the code's kind, the term and the cap, the node's
# fields of db/094 (hours 1..24 per owner 09.11, the 4 chips read 2/6/12/24 hours; cap 50/300/none). The archive lights one chip per row; the family draws each
# chip twice (lit and plain) behind a flag, as lost-seen's time row does. The switch is drawn on and off the same way.
_SN_ROWS = {
    "kind": ({"Live on a screen": "live", "Paper": "paper"}, "spot-kind-"),
    "term": ({"Tonight": "h2", "Weekend": "h6", "Week": "h12", "Always": "h24"}, "spot-hours-"),  # owner 09.11: hours ≤24, the archive's 4 chips keep their place
    "cap": ({"50": "c50", "300": "c300", "No limit": "none"}, "spot-cap-"),
}


def _sn_row(row):
    labels, tid = _SN_ROWS[row]
    alt = "|".join(re.escape(k) for k in labels)
    rx = r'<span class="btn" style="(flex:1 1 auto;height:40px;[^"]*)">(' + alt + r')</span>'

    def rep(m):
        found = re.findall(r'<div class="rise" style="--d:\d;display:flex;flex-wrap:wrap;gap:6px">((?:<span class="btn"[^>]*>[^<]*</span>)+)</div>', m.string)
        group = next(g for g in found if m[2] in re.findall(r'>([^<]*)</span>', g))
        styles = re.findall(r'<span class="btn" style="([^"]*)">', group)
        # the lit chip is the one with white text on a solid fill: by count the 2-chip kind row is a 1:1 tie and the hash
        # seed picked the plain one (review-panel 09.11)
        lit = [s for s in styles if s.endswith("color:#fff")]
        plain = next((s for s in styles if not s.endswith("color:#fff")), "")
        if len(styles) != len(labels) or len(lit) != 1:
            raise SystemExit(f"spot-new: the {row} row is no longer {len(labels)} chips with one lit")
        k = labels[m[2]]
        return "".join(f'⟪{row}{"On" if on else "Off"}.{k}⟫<span role="radio" aria-checked="⟦{"true" if on else "false"}⟧" tabIndex="⟦0⟧" onClick="⟦p.on_{row}.{k}⟧" '
                       f'data-testid="{tid}{k}" class="btn" style="{st}">⟦p.{row}Label.{k}⟧</span>⟪/⟫' for on, st in ((True, lit[0]), (False, plain)))
    return (rx, rep)


def _sn_type(row):
    return " | ".join(f"'{v}'" for v in _SN_ROWS[row][0].values())


_SN_SWITCH_OFF = "width:50px;height:30px;border-radius:15px;background:color-mix(in srgb,#6f685d 30%,transparent);position:relative;flex:none"
FAMILIES["spot-new"] = {
    "base": 71,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; onBack: () => void; title: string; lead: string; nameLabel: string; name: string; nameHint: string; "
             "onName: (e: ChangeEvent<HTMLInputElement>) => void; nameMax: number; closedTitle: string; closedNote: string; closedOn: boolean; closedOff: boolean; onClosed: () => void; "
             "kindHead: string; kindNote: string; termHead: string; capHead: string; "
             + "; ".join(f"{r}Label: Record<{_sn_type(r)}, string>; {r}On: Record<{_sn_type(r)}, boolean>; {r}Off: Record<{_sn_type(r)}, boolean>; on_{r}: Record<{_sn_type(r)}, () => void>"
                         for r in _SN_ROWS)
             + "; makeText: string; busy: boolean; canMake: boolean; onMake: () => void }",
    "sub": [*_FRAME, _CP_BACK, _HELP,
        (r'<p style="([^"]*)">New spot</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'>A code people scan to join — a party, an entrance, a club\.<', ' data-testid="spot-new-lead">⟦p.lead⟧<'),
        (r'<div class="rise" style="(--d:1;display:flex;align-items:center;gap:10px;height:54px;[^"]*)"><span style="([^"]*)">Name</span><span style="([^"]*)">Warehouse · Saturday</span></div>',
         r'<label class="rise" style="\1"><span style="\2">⟦p.nameLabel⟧</span><input type="text" value="⟦p.name⟧" onChange="⟦p.onName⟧" placeholder="⟦p.nameHint⟧" aria-label="⟦p.nameLabel⟧" '
         r'maxLength="⟦p.nameMax⟧" data-testid="spot-name" style="flex:1;min-width:0;height:100%;padding:0;border:0;outline:0;background:transparent;\3"/></label>'),
        (r'>Closed spot<', '>⟦p.closedTitle⟧<'),
        (r'>Not in anyone’s feed\. Only people with the code see its phrases<', ' data-testid="spot-closed-note">⟦p.closedNote⟧<'),
        (r'<span style="(width:50px;height:30px;border-radius:15px;background:#c2613f;position:relative;flex:none)"><i style="position:absolute;right:3px;([^"]*)"></i></span>',
         r'⟪closedOn⟫<span role="switch" aria-checked="⟦true⟧" tabIndex="⟦0⟧" onClick="⟦p.onClosed⟧" aria-label="⟦p.closedTitle⟧" data-testid="spot-closed" class="btn" style="\1"><i style="position:absolute;right:3px;\2"></i></span>⟪/⟫'
         r'⟪closedOff⟫<span role="switch" aria-checked="⟦false⟧" tabIndex="⟦0⟧" onClick="⟦p.onClosed⟧" aria-label="⟦p.closedTitle⟧" data-testid="spot-closed" class="btn" style="' + _SN_SWITCH_OFF + r'"><i style="position:absolute;left:3px;\2"></i></span>⟪/⟫'),
        (r'>code<', '>⟦p.kindHead⟧<'),
        (r'>Live changes every minute — a forwarded screenshot dies fast\.<', ' data-testid="spot-kind-note">⟦p.kindNote⟧<'),
        (r'>open for<', '>⟦p.termHead⟧<'),
        (r'>how many people<', '>⟦p.capHead⟧<'),
        _sn_row("kind"), _sn_row("term"), _sn_row("cap"),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onMake⟧" aria-disabled="⟦p.busy || !p.canMake⟧" aria-busy="⟦p.busy⟧" data-testid="spot-make" class="cta rise btn"'),
        (r'</svg>Make the code</span>', '</svg>⟦p.makeText⟧</span>'),
    ],
}


# newdesign4 74 `spot-scan`: the sheet a scanned spot's code opens over the street feed (the node's GET /s/:code «live», then
# POST /spots/join). The scrim and the box are the archive's; the feed under it is the app's own. The pinned card's useful lines
# are SpotPinLine (spot-pin-line.gen.tsx, the archive's first line, taken by render_spot_pin_line); none when the host pinned none.
# The archive's 820 and 1440 of screen 74 draw the feed with no sheet: the phone's sheet is the one sheet at every width.
FAMILIES["spot-scan"] = {
    "base": 74,
    "props": "{ onClose: () => void; closeLabel: string; name: string; meta: string; pinHead?: string; pinned?: string; lines?: ReactNode; "
             "note: string; notNowText: string; checkInText: string; onCheckIn: () => void; busy: boolean }",
    "sub": [
        (r'^[\s\S]*?(<div style="position:absolute;inset:0;z-index:20;[\s\S]*?Check in</span></div></div></div>)[\s\S]*$', r'\1'),
        (r'^<div style="(position:absolute;inset:0;z-index:20;[^"]*)"></div><div class="wpop" style=',
         r'<div role="button" tabIndex="⟦-1⟧" onClick="⟦p.onClose⟧" aria-label="⟦p.closeLabel⟧" data-testid="spot-scan-close" style="\1"></div>'
         r'<div class="wpop" role="dialog" aria-modal="⟦true⟧" aria-labelledby="spot-scan-name" data-testid="spot-scan" style='),
        (r'<p style="([^"]*)">Warehouse · Saturday</p>', r'<p id="spot-scan-name" role="heading" aria-level="⟦2⟧" data-testid="spot-scan-name" style="\1">⟦p.name⟧</p>'),
        (r'>46 of 300 in · open till 6:00<', ' data-testid="spot-scan-meta">⟦p.meta⟧<'),
        (r'>From the host · pinned<', '>⟦p.pinHead⟧<'),
        (r'>Welcome! Be kind, look after each other\.<', ' data-testid="spot-scan-pinned">⟦p.pinned⟧<'),
        (r'(<div style="display:flex;flex-direction:column;gap:2px">)<div style="display:flex;align-items:center;gap:8px;min-height:24px">[\s\S]*?Wi-Fi: warehouse · pass sunrise26</span></div>',
         r'\1⟦p.lines⟧'),
        # the card only for a member: a stranger's preview carries no pinned text (routes/spots.ts GET /s/:code)
        (r'(<div style="margin:14px 0 4px">[\s\S]*?⟦p\.lines⟧</div></div></div>)', r'⟪pinned⟫\1⟪/⟫'),
        (r'>A closed spot: only people with the code see its phrases\. Your street feed stays as it is\.<', ' data-testid="spot-scan-note">⟦p.note⟧<'),
        (r'<span class="btn" style="(flex:1;height:56px;[^"]*)">Not now</span>',
         r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onClose⟧" data-testid="spot-scan-not-now" class="btn" style="\1">⟦p.notNowText⟧</span>'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onCheckIn⟧" aria-disabled="⟦p.busy⟧" aria-busy="⟦p.busy⟧" data-testid="spot-check-in" class="cta rise btn"'),
        (r'(</svg>)Check in</span>', r'\1⟦p.checkInText⟧</span>'),
        (r'^([\s\S]*)$', r'<>\1</>'),
    ],
}


# newdesign4 75 `spot-feed`: a spot from inside — its name, how many are in and the end, «Leave», the host's pinned card (SpotPinLine per
# useful line), the spot's phrases (the app's feed tiles, FeedTile from screen 283, with «here» for the distance) and the phone's «write».
# The phone's file only: a wider file's [data-feed] cut (feed()) would keep the tiles and drop the head and the card; the phone's
# screen stands at every width until the wide cut takes a head (debt, BACKEND_GAPS 75).
FAMILIES["spot-feed"] = {
    "base": 75,
    "props": "{ backLabel: string; onBack: () => void; title: string; name: string; meta: string; leaveText: string; onLeave: () => void; "
             "pinHead?: string; pinned?: string; lines?: ReactNode; feed: ReactNode; writeLabel: string; onWrite?: () => void }",
    "sub": [*_FRAME,
        (r'>\?</span><span class="btn" style="width:48px', '>?</span><span aria-hidden="true" class="btn" style="width:48px'),
        (_CP_BACK[0], _CP_BACK[1].replace('composer-back', 'spot-feed-back')), _HELP,
        (r'<p style="([^"]*)">Spot</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'<span style="(font:700 14px/1\.25 Golos Text,serif;[^"]*)">Warehouse · Saturday</span>', r'<span data-testid="spot-feed-name" style="\1">⟦p.name⟧</span>'),
        (r'>46 in · only people with the code · till 6:00<', ' data-testid="spot-feed-meta">⟦p.meta⟧<'),
        (r'<span style="(font:600 13px Golos Text;[^"]*)">Leave</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onLeave⟧" data-testid="spot-leave" class="btn" style="\1">⟦p.leaveText⟧</span>'),
        (r'>From the host · pinned<', '>⟦p.pinHead⟧<'),
        (r'<p style="([^"]*)">Welcome! Be kind, look after each other\.</p>', r'<p data-testid="spot-feed-pinned" style="\1">⟦p.pinned⟧</p>'),
        (r'(<div style="display:flex;flex-direction:column;gap:2px">)<div style="display:flex;align-items:center;gap:8px;min-height:24px">[\s\S]*?Taxi — ask at the door</span></div>',
         r'\1⟦p.lines⟧'),
        (r'(<div class="rise" style="[^"]*"><div style="display:flex;align-items:center;gap:6px">[\s\S]*?⟦p\.lines⟧</div></div>)', r'⟪pinned⟫\1⟪/⟫'),
        (r'(<div style="[^"]*" data-feed>)<div data-feed [\s\S]*?</article></div></div></div>', r'\1⟦p.feed⟧'),
        (r'(<span class="fab" style="[^"]*">[\s\S]*?</svg></span>)', r'⟪onWrite⟫\1⟪/⟫'),
        (r'<span class="fab" style=', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onWrite⟧" aria-label="⟦p.writeLabel⟧" data-testid="spot-write" class="fab" style='),
        (r'<nav[\s\S]*?</nav>', ''),
    ],
}


# newdesign4 77 `spot-mine`: the organiser's own spot — its name, closed or open, the node's three counts (scans, in now of the cap,
# phrases), the rows to the pinned message (78), the live door code (73), a new paper code (POST /spots/:id/rotate), the end (extend,
# POST /spots/:id/extend) and the closed mark, the note that only counts are shown, and «Close the spot now» (POST /spots/:id/close).
FAMILIES["spot-mine"] = {
    "base": 77,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; onBack: () => void; title: string; name: string; kind: string; scans: string; scansText: string; inside: string; "
             "insideText: string; phrases: string; phrasesText: string; pinHead: string; pinned: string; onPin: () => void; doorText: string; "
             "doorMark: string; onDoor: () => void; rotateText: string; rotateNote: string; onRotate: () => void; tillText: string; till: string; "
             "onTill: () => void; closedText: string; closedMark: string; note: string; closeText: string; onClose: () => void; busy: boolean }",
    "sub": [*_FRAME,
        (r'<span class="btn" style="width:48px', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" data-testid="spot-mine-back" class="btn" style="width:48px'),
        _HELP,
        (r'<p style="([^"]*)">Your spot</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'>Warehouse · Saturday<', ' data-testid="spot-mine-name">⟦p.name⟧<'),
        (r'(<svg[\s\S]*?</svg>)Closed spot</span></div>', r'\1⟦p.kind⟧</span></div>'),
        (r'>128</p>', ' data-testid="spot-mine-scans">⟦p.scans⟧</p>'), (r'>scans<', '>⟦p.scansText⟧<'),
        (r'>46/300</p>', ' data-testid="spot-mine-inside">⟦p.inside⟧</p>'), (r'>in now<', '>⟦p.insideText⟧<'),
        (r'>31</p>', ' data-testid="spot-mine-phrases">⟦p.phrases⟧</p>'), (r'>phrases<', '>⟦p.phrasesText⟧<'),
        (r'<div class="rise btn" style="([^"]*)">((?:(?!<div class="rise btn")[\s\S])*?)>Pinned message<', r'<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onPin⟧" data-testid="spot-mine-pin" class="rise btn" style="\1">\2>⟦p.pinHead⟧<'),
        (r'>Second room opens at 2…<', ' data-testid="spot-mine-pinned">⟦p.pinned⟧<'),
        (r'<div class="rise btn" style="([^"]*)">((?:(?!<div class="rise btn")[\s\S])*?)>Door code<', r'<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onDoor⟧" data-testid="spot-mine-door" class="rise btn" style="\1">\2>⟦p.doorText⟧<'),
        (r'>live<', '>⟦p.doorMark⟧<'),
        (r'<div class="rise btn" style="([^"]*)">((?:(?!<div class="rise btn")[\s\S])*?)>Change paper code<', r'<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onRotate⟧" aria-disabled="⟦p.busy⟧" data-testid="spot-mine-rotate" class="rise btn" style="\1">\2>⟦p.rotateText⟧<'),
        (r'>old posters and photos stop working; who’s in stays<', '>⟦p.rotateNote⟧<'),
        (r'<div class="rise btn" style="([^"]*)">((?:(?!<div class="rise btn")[\s\S])*?)>Open till<', r'<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onTill⟧" aria-disabled="⟦p.busy⟧" data-testid="spot-mine-extend" class="rise btn" style="\1">\2>⟦p.tillText⟧<'),
        (r'>6:00<', ' data-testid="spot-mine-till">⟦p.till⟧<'),
        (r'<div class="rise btn" style="([^"]*)">((?:(?!<div class="rise btn")[\s\S])*?)>Closed spot<', r'<div class="rise" style="\1">\2>⟦p.closedText⟧<'),
        (r'>on<', '>⟦p.closedMark⟧<'),
        (r'>You see counts only — never who scanned\.<', '>⟦p.note⟧<'),
        (r'<span class="btn" style="([^"]*)">(<svg[\s\S]*?</svg>)Close the spot now</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onClose⟧" aria-disabled="⟦p.busy⟧" data-testid="spot-close" class="btn" style="\1">\2⟦p.closeText⟧</span>'),
    ],
}


# newdesign4 78 `spot-pin`: the organiser writes the pinned message — the first line (140 at most, the node's PINNED_FIRST_LINE),
# the useful lines under it (SpotPinRow, spot-pin-row.gen.tsx, repeated), four chips that start a line with its word, the note that
# only people with the code see it, and «Pin» (PATCH /spots/:id/pinned, the lines joined by a line break).
FAMILIES["spot-pin"] = {
    "base": 78,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; onBack: () => void; title: string; head: string; onHead: (e: { target: { value: string } }) => void; headLabel: string; headMax: number; "
             "count: string; usefulText: string; lines: ReactNode; chipTimes: string; chipLost: string; chipRules: string; chipAddress: string; "
             "onTimes: () => void; onLost: () => void; onRules: () => void; onAddress: () => void; note: string; pinText: string; onPin: () => void; busy: boolean }",
    "sub": [*_FRAME,
        (r'<span class="btn" style="width:48px', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" data-testid="spot-pin-back" class="btn" style="width:48px'),
        _HELP,
        (r'<p style="([^"]*)">Pinned message</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'<p style="([^"]*)">Welcome! Be kind, look after each other\.</p>',
         r'<textarea value="⟦p.head⟧" onChange="⟦p.onHead⟧" aria-label="⟦p.headLabel⟧" maxLength="⟦p.headMax⟧" rows="⟦2⟧" data-testid="spot-pin-head" style="\1width:100%;border:0;background:transparent;padding:0;resize:none;outline:none"></textarea>'),
        (r'>40 / 140<', ' data-testid="spot-pin-count">⟦p.count⟧<'),
        (r'>useful info<', '>⟦p.usefulText⟧<'),
        (r'(<div style="[^"]*">)<div class="rise" style="[^"]*"><svg[\s\S]*?Taxi — ask at the door</span><span style="margin-left:auto"><svg[\s\S]*?</svg></span></div></div>', r'\1⟦p.lines⟧</div>'),
        (r'<span class="btn" style="([^"]*)">\+ Times</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onTimes⟧" data-testid="spot-pin-chip" class="btn" style="\1">+ ⟦p.chipTimes⟧</span>'),
        (r'<span class="btn" style="([^"]*)">\+ Lost &(?:amp;)? found</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onLost⟧" data-testid="spot-pin-chip" class="btn" style="\1">+ ⟦p.chipLost⟧</span>'),
        (r'<span class="btn" style="([^"]*)">\+ Rules</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onRules⟧" data-testid="spot-pin-chip" class="btn" style="\1">+ ⟦p.chipRules⟧</span>'),
        (r'<span class="btn" style="([^"]*)">\+ Address</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onAddress⟧" data-testid="spot-pin-chip" class="btn" style="\1">+ ⟦p.chipAddress⟧</span>'),
        (r'>Stays on top until the spot closes\. Only people with the code see it — fine for a Wi-Fi password\.<', ' data-testid="spot-pin-note">⟦p.note⟧<'),
        (r'<span class="cta rise btn" style="([^"]*)">(<svg[\s\S]*?</svg>)Pin</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onPin⟧" aria-disabled="⟦p.busy⟧" data-testid="spot-pin-save" class="cta rise btn" style="\1">\2⟦p.pinText⟧</span>'),
    ],
}


# newdesign4 73 `spot-live`: the organiser shows the door code at the entrance — a QR of <origin>/s/<live code> (GET /spots/:id/live,
# the code short-lived and renewed before it ends), the ring and «new code in m:ss», the counts line (in now of the cap, till), «Pause»
# (hides the code and stops renewing) and «Full screen».
FAMILIES["spot-live"] = {
    "base": 73,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; onBack: () => void; title: string; name: string; qrBox: string; qrPath: string; ring: string; left: string; "
             "counts: string; pauseText: string; onPause: () => void; fullText: string; onFull: () => void }",
    "sub": [*_FRAME,
        (r'<span class="btn" style="width:48px', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" data-testid="spot-live-back" class="btn" style="width:48px'),
        _HELP,
        (r'<p style="([^"]*)">Door code</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'>Warehouse · Saturday<', ' data-testid="spot-live-name">⟦p.name⟧<'),
        (r'<svg width="(\d+)" height="\d+" viewBox="0 0 \d+ \d+" style="([^"]*)">(?:<rect [^>]*/>)+</svg>',
         r'<svg width="\1" height="\1" viewBox="⟦p.qrBox⟧" style="\2" data-testid="spot-live-qr" shape-rendering="crispEdges"><path d="⟦p.qrPath⟧" fill="#2a2926"/></svg>'),
        (r'stroke-dasharray="75\.4" stroke-dashoffset="30"', 'stroke-dasharray="75.4" stroke-dashoffset="⟦p.ring⟧"'),
        (r'>new code in 0:36<', ' data-testid="spot-live-left">⟦p.left⟧<'),
        (r'>46 of 300 in · till 6:00<', ' data-testid="spot-live-counts">⟦p.counts⟧<'),
        (r'<span class="btn" style="([^"]*)">(<svg[\s\S]*?</svg>)Pause</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onPause⟧" data-testid="spot-live-pause" class="btn" style="\1">\2⟦p.pauseText⟧</span>'),
        (r'<span class="cta rise btn" style="([^"]*)">(<svg[\s\S]*?</svg>)Full screen</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onFull⟧" data-testid="spot-live-full" class="cta rise btn" style="\1">\2⟦p.fullText⟧</span>'),
    ],
}


# newdesign4 57 `notice`: the report is a screen of its own in the archive (back, «Report», ?), not a bottom sheet (owner 12.11
# «старые артефакты»); the body between the head and the end is NoticeBody57 (nd4-extract.py render_notice)
FAMILIES["notice-frame"] = {
    "base": 57,
    "widths": _WIDTHS,
    "props": "{ title: string; backLabel: string; onBack: () => void; body: ReactNode }",
    "sub": [*_FRAME, _HELP,
        (r'<span class="btn" style="width:48px', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" data-testid="notice-back" class="btn" style="width:48px'),
        (r'<p style="([^"]*)">Report</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'<div class="rise" style="[^"]*"><svg[\s\S]*?Send report</span></div>', '⟦p.body⟧'),
    ],
}


# newdesign4 58 `notice-sent`: a complaint about a phrase is taken: the tick, «Thanks, we've got it», two lines (who looks and that the
# phrase is hidden for the sender) and «Back to phrases». The words come from the app: the complaint is read by the moderation model.
FAMILIES["notice-sent"] = {
    "base": 58,
    "widths": _WIDTHS,
    "props": "{ head: string; lineA: string; lineB: string; backText: string; onBack: () => void; backLabel: string }",
    "sub": [*_FRAME, _CP_BACK, _HELP,
        (r'<p style="([^"]*)">Thanks, we’ve got it</p>', r'<p role="heading" aria-level="⟦1⟧" data-testid="noticed" style="\1">⟦p.head⟧</p>'),
        (r'>A moderator looks within a day\.<br/?>You won’t see this phrase again\.<', ' data-testid="noticed-lines">⟦p.lineA⟧<br/>⟦p.lineB⟧<'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" data-testid="noticed-back" class="cta rise btn"'),
        (r'(</svg>)Back to phrases</span>', r'\1⟦p.backText⟧</span>'),
    ],
}
