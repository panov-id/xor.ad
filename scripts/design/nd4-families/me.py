# Zone «6 · Я» (docs/newdesign4/inventory.csv): the families of the Me sub-screens. Runs inside nd4-extract.py with its
# names (FAMILIES, _FRAME, _BACK, _HELP, _WIDTHS); the archive markup is taken as is, a family puts in data and handlers.
# A list the archive draws with fixed rows is one family per row, as `place-row` is: the row's two looks (lit, idle) both
# come from the archive and a flag picks one; the screen holds the list as a slot.

_SPAN = r'<span class="btn" style="(flex:1;height:84px;[^"]*)">(<svg[\s\S]*?</svg>)([^<]+)</span>'


def _away_spans(block: str) -> str:
    """Screen 142's three spans: the archive draws the middle one lit; both looks are its own, a flag picks one per span."""
    spans = re.findall(_SPAN, block)
    lit = next(s for s in spans if "color:#fff" in s[0])
    idle = next(s for s in spans if "color:#fff" not in s[0])
    out = []
    for i in range(3):
        for flag, (style, svg, _) in (("on", lit), ("off", idle)):
            out.append(f'⟪{flag}[{i}]⟫<span role="radio" tabIndex="⟦0⟧" onClick="⟦p.onPick({i})⟧" aria-checked="⟦{"true" if flag == "on" else "false"}⟧" '
                       f'data-testid="⟦p.ids[{i}]⟧" class="btn" style="{style}">{svg}⟦p.spans[{i}]⟧</span>⟪/⟫')
    return '<div role="radiogroup" aria-label="⟦p.spansLabel⟧" class="rise" style="--d:1;display:flex;gap:8px">' + "".join(out) + "</div>"


_SEARCH = (r'(<span class="btn" aria-label="How this screen works"[^>]*>\?</span>)<span class="btn"', r'\1<span aria-hidden="true" class="btn"')

# Screen 129 `lang`: the languages as tiles, the page's own lit; «Done» keeps the pick (and reloads in it when it differs).
FAMILIES["me-lang"] = {
    "base": 129,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; backId: string; onBack: () => void; title: string; list: ReactNode; listLabel: string; doneText: string; doneLabel: string; onDone: () => void }",
    "sub": [*_FRAME, _BACK, _HELP,
        (r'<p style="margin:0;font:600 (\d+)px([^"]*)">Language</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>'),
        (r'(<div) (style="display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\);[^"]*">)(?:<span class="rise btn"[\s\S]*?</span></span>)+</div>',
         r'\1 role="radiogroup" aria-label="⟦p.listLabel⟧" data-testid="lang-list" \2⟦p.list⟧</div>'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onDone⟧" aria-label="⟦p.doneLabel⟧" data-testid="lang-go" class="cta rise btn"'),
        (r'</svg>Done</span>', '</svg>⟦p.doneText⟧</span>'),
    ],
    # the wider files draw a search button after «?» that the app has no list to search; it stays drawn, not pressable
    "width_sub": {"tablet": [_SEARCH], "laptop": [_SEARCH]},
}

# One tile of screen 129 (the archive's first is lit, its second idle): `on` picks the look.
FAMILIES["me-lang-tile"] = {
    "base": 129,
    "widths": _WIDTHS,
    "props": "{ on: boolean; off: boolean; d: number; lang: string; testid: string; native: string; other: string; onPick: () => void }",
    "sub": [
        (r'^[\s\S]*?(<span class="rise btn" style="--d:0;[\s\S]*?</span></span>)(<span class="rise btn" style="--d:1;[\s\S]*?</span></span>)[\s\S]*$',
         r'<>⟪on⟫\1⟪/⟫⟪off⟫\2⟪/⟫</>'),
        (r'<span class="rise btn" style="--d:[01];',
         '<span role="radio" tabIndex="⟦0⟧" onClick="⟦p.onPick⟧" lang="⟦p.lang⟧" aria-checked="⟦p.on⟧" data-testid="⟦p.testid⟧" class="rise btn" style="--d:⟦p.d⟧;'),
        (r'(<span style="font:600 16px[^"]*">)[^<]*(</span><br>)', r'\1⟦p.native⟧\2'),
        (r'(<span style="font:500 12\.5px[^"]*">)[^<]*(</span></span>)', r'\1⟦p.other⟧\2'),
    ],
}

# Screen 142 `step-away`: three spans (the archive's hour, day, week are the app's three spans), what the break costs, the button.
FAMILIES["me-away"] = {
    "base": 142,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; backId: string; onBack: () => void; title: string; spansLabel: string; spans: string[]; ids: string[]; on: boolean[]; off: boolean[]; onPick: (i: number) => () => void; "
             "costs: string[]; note: string; error: ReactNode; goText: string; goOff: boolean; busy: boolean; onGo: () => void }",
    "sub": [*_FRAME, _BACK, _HELP,
        (r'<p style="margin:0;font:600 (\d+)px([^"]*)">Step away</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>'),
        (r'<div class="rise" style="--d:1;display:flex;gap:8px">((?:' + _SPAN + r'){3})</div>', lambda m: _away_spans(m[1])),
        (r'<div class="rise" style="--d:2;border-radius:20px;', '<div data-testid="away-price" class="rise" style="--d:2;border-radius:20px;'),
        (r'>Your phrases are hidden<', '>⟦p.costs[0]⟧<'),
        (r'>Your tables close<', '>⟦p.costs[1]⟧<'),
        (r'>Talks pause, nothing fades<', '>⟦p.costs[2]⟧<'),
        (r'>Come back any time — just open sosed\.</div>', '>⟦p.note⟧</div>⟦p.error⟧'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onGo⟧" aria-disabled="⟦p.goOff⟧" aria-busy="⟦p.busy⟧" data-testid="away-go" class="cta rise btn"'),
        (r'</svg>Step away for a day</span>', '</svg>⟦p.goText⟧</span>'),
    ],
}

# Screen 143 `away`: the door's mark, the title, what it means (the clock is the app's), the way back at once.
FAMILIES["me-gone"] = {
    "base": 143,
    "widths": _WIDTHS,
    "props": "{ title: string; line: ReactNode; backText: string; onBack: () => void; busy: boolean; error: ReactNode }",
    "sub": [*_FRAME,
        (r'<p style="margin:0;font:600 (\d+)px([^"]*)">You stepped away</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>'),
        (r'(<span style="font:500 15px/1\.25 Golos Text,serif;color:#6f685d;line-height:1\.45")>Back automatically[\s\S]*?until then\.</span>', r'\1 data-testid="away-line">⟦p.line⟧</span>⟦p.error⟧'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-disabled="⟦p.busy⟧" aria-busy="⟦p.busy⟧" data-testid="away-return" class="cta rise btn"'),
        (r'</svg>I’m back</span>', '</svg>⟦p.backText⟧</span>'),
    ],
}

# Screen 141 `departure-done`: the move is over. The archive's back arrow stays drawn, not pressable: nothing is left to go back to.
FAMILIES["me-moved"] = {
    "base": 141,
    "widths": _WIDTHS,
    "props": "{ title: string; line: ReactNode; okText: string; onOk: () => void }",
    "sub": [*_FRAME, _HELP,
        (r'<span class="btn" style="width:48px', '<span aria-hidden="true" class="btn" style="width:48px'),
        (r'<p style="margin:0;font:600 (\d+)px([^"]*)">Moved</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>'),
        (r'(<span style="font:500 15px/1\.25 Golos Text,serif;color:#6f685d;line-height:1\.45")>sosed now lives[\s\S]*?in a minute\.</span>', r'\1 data-testid="move-done">⟦p.line⟧</span>'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onOk⟧" data-testid="move-exit" class="cta rise btn"'),
        (r'</svg>OK</span>', '</svg>⟦p.okText⟧</span>'),
    ],
}


# ---- Screen 128 `theme` ("Look"): four stones, when (sun, day, night), eight gems, and the row that opens the language. ----
# The archive draws one pick lit in each group; both looks of every member come from the archive's own members (the lit
# one and an idle one) and a flag per member picks one, as `_away_spans` does. The first gem is the app's carnelian: its
# colour stays carnelian whatever gem is picked (the archive's #c2613f is the page's accent, which would follow the pick): --gem-carnelian.
_C0 = "⟦'var(--gem-carnelian)'⟧"  # app/tokens/nd4-themes.gen.css: carnelian by day and by night, not the picked accent
_STONE = r'<span class="rise btn" style="(--d:\d;position:relative;display:flex;flex-direction:column;[^"]*)">(<span style="width:44px[^"]*"></span>)<span style="(font:600 12px[^"]*)">([^<]*)</span></span>'
_WHEN = r'<span style="(flex:1;height:38px;[^"]*)">(<svg[\s\S]*?</svg>)([^<]+)</span>'
_GEM = r'<span class="rise btn" aria-label="\w+" style="(--d:\d+;width:34px;[^"]*)">((?:<svg[\s\S]*?</svg>)?)</span>'


def _with_d(style: str, d: int) -> str:
    return re.sub(r"^--d:\d+", f"--d:{d}", style)


def _theme_stones(block: str) -> str:
    stones = re.findall(_STONE, block)
    lit, idle = stones[0][0], stones[1][0]
    out = []
    for i, (style, swatch, font, _) in enumerate(stones):
        for flag, st in (("themeOn", style if i == 0 else _with_d(lit, i)), ("themeOff", _with_d(idle, 0) if i == 0 else style)):
            out.append(f'⟪{flag}[{i}]⟫<span role="radio" tabIndex="⟦0⟧" onClick="⟦p.onTheme({i})⟧" aria-checked="⟦{"true" if flag == "themeOn" else "false"}⟧" '
                       f'data-testid="⟦p.themeIds[{i}]⟧" class="rise btn" style="{st}">{swatch}<span style="{font}">⟦p.themeNames[{i}]⟧</span></span>⟪/⟫')
    return ('<div role="radiogroup" aria-label="⟦p.styleLabel⟧" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">' + "".join(out) + "</div>")


def _theme_whens_inner(block: str) -> str:
    """The three segments of «when»: the lit look is the first segment's, the idle one the second's; the icons are each segment's own."""
    segs = re.findall(_WHEN, block)
    (lit, lit_svg, _), (idle, idle_svg, _) = segs[0], segs[1]
    open_lit, open_idle = re.match(r"<svg[^>]*>", lit_svg)[0], re.match(r"<svg[^>]*>", idle_svg)[0]
    out = []
    for i, (style, svg, _) in enumerate(segs):
        body = svg[re.match(r"<svg[^>]*>", svg).end():]
        for flag, st, op in (("whenOn", lit, open_lit), ("whenOff", idle, open_idle)):
            out.append(f'⟪{flag}[{i}]⟫<span role="radio" tabIndex="⟦0⟧" onClick="⟦p.onWhen({i})⟧" aria-checked="⟦{"true" if flag == "whenOn" else "false"}⟧" '
                       f'data-testid="⟦p.whenIds[{i}]⟧" style="{st}">{op}{body}⟦p.whenNames[{i}]⟧</span>⟪/⟫')
    return "".join(out)


def _theme_gems(block: str) -> str:
    gems = re.findall(_GEM, block)
    cols = [re.search(r"background:(#[0-9a-f]{6})", s)[1] for s, _ in gems]
    lit0, check = gems[0]
    out = []
    for i, (style, _) in enumerate(gems):
        lit = lit0 if i == 0 else _with_d(lit0.replace(cols[0], cols[i]), 4 + i)
        idle = _with_d(gems[1][0].replace(cols[1], cols[0]), 4) if i == 0 else style
        if i == 0:
            lit, idle = lit.replace(cols[0], _C0), idle.replace(cols[0], _C0)
        for flag, st, inner in (("accentOn", lit, check), ("accentOff", idle, "")):
            out.append(f'⟪{flag}[{i}]⟫<span role="radio" tabIndex="⟦0⟧" onClick="⟦p.onAccent({i})⟧" aria-checked="⟦{"true" if flag == "accentOn" else "false"}⟧" '
                       f'aria-label="⟦p.accentNames[{i}]⟧" data-testid="⟦p.accentIds[{i}]⟧" class="rise btn" style="{st}">{inner}</span>⟪/⟫')
    return '<div role="radiogroup" aria-label="⟦p.accentLabel⟧" style="display:flex;justify-content:space-between;align-items:center;padding:0 2px">' + "".join(out) + "</div>"


FAMILIES["me-theme"] = {
    "base": 128,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; backId: string; onBack: () => void; title: string; sub: string; styleLabel: string; whenLabel: string; accentLabel: string; "
             "themeNames: string[]; themeIds: string[]; themeOn: boolean[]; themeOff: boolean[]; onTheme: (i: number) => () => void; "
             "whenNames: string[]; whenIds: string[]; whenOn: boolean[]; whenOff: boolean[]; onWhen: (i: number) => () => void; "
             "accentNames: string[]; accentIds: string[]; accentOn: boolean[]; accentOff: boolean[]; onAccent: (i: number) => () => void; "
             "langText: string; langValue: string; onLang: () => void }",
    "sub": [*_FRAME, _BACK, _HELP,
        (r'<p style="margin:0;font:600 (\d+)px([^"]*)">Look</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>'),
        (r'>style, colour, language</span>', '>⟦p.sub⟧</span>'),
        (r'>style</span>', '>⟦p.styleLabel⟧</span>'),
        (r'>when</span>', '>⟦p.whenLabel⟧</span>'),
        (r'>accent</span>', '>⟦p.accentLabel⟧</span>'),
        (r'<div style="display:grid;grid-template-columns:repeat\(4,1fr\);gap:8px">((?:' + _STONE + r'){4})</div>', lambda m: _theme_stones(m[1])),
        (r'<div (style="display:flex;gap:4px;padding:4px;border-radius:23px;[^"]*">)((?:<span style="flex:1;height:38px;[^"]*">(?:<svg[\s\S]*?</svg>)[^<]+</span>){3})</div>',
         lambda m: '<div role="radiogroup" aria-label="⟦p.whenLabel⟧" ' + m[1] + _theme_whens_inner(m[2]) + "</div>"),
        (r'<div style="display:flex;justify-content:space-between;align-items:center;padding:0 2px">((?:' + _GEM + r')+)</div>', lambda m: _theme_gems(m[1])),
        (r'<div class="rise btn" style="--d:7;display:flex;align-items:center;gap:14px;min-height:56px;',
         '<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onLang⟧" data-testid="theme-lang" class="rise btn" style="--d:7;display:flex;align-items:center;gap:14px;min-height:56px;'),
        (r'>Language</span>', '>⟦p.langText⟧</span>'),
        (r'>English</span>', '>⟦p.langValue⟧</span>'),
    ],
}

# ---- Screen 144 `legal` ("Documents"): the documents as tiles, what changed, the consent, Accept. ----
_BOX_OFF = re.search(r'<span style="width:24px;height:24px;border-radius:7px;box-shadow:inset 0 0 0 1\.8px #6f685d;flex:none"></span>', "".join(blocks(BASE_FILE)))[0]


def _legal_tile(m) -> str:
    """The archive's first tile (it alone draws the «changed» dot) as the pattern; the three icons are the three tiles' own."""
    svgs = [re.search(r"<svg[\s\S]*?</svg>", t)[0] for t in (m[1], m[2], m[3])]
    t = re.sub(r'<i style="position:absolute[^>]*></i>', lambda d: f"⟪changed⟫{d[0]}⟪/⟫", m[1], count=1)
    t = t.replace(svgs[0], "⟪doc⟫" + svgs[0] + "⟪/⟫⟪eye⟫" + svgs[1] + "⟪/⟫⟪phrase⟫" + svgs[2] + "⟪/⟫", 1)
    return "<>" + t + "</>"


FAMILIES["me-legal-tile"] = {
    "base": 144,
    "widths": _WIDTHS,
    "props": "{ changed: boolean; doc: boolean; eye: boolean; phrase: boolean; d: number; testid: string; changedAttr: string; onOpen: () => void; name: string; meta: string }",
    "sub": [
        (r'^[\s\S]*?(<span class="rise btn" style="--d:1;[\s\S]*?</span></span></span>)(<span class="rise btn" style="--d:2;[\s\S]*?</span></span></span>)(<span class="rise btn" style="--d:3;[\s\S]*?</span></span></span>)[\s\S]*$',
         _legal_tile),
        (r'<span class="rise btn" style="--d:1;',
         '<span role="link" tabIndex="⟦0⟧" onClick="⟦p.onOpen⟧" data-testid="⟦p.testid⟧" data-changed="⟦p.changedAttr⟧" class="rise btn" style="--d:⟦p.d⟧;'),
        (r'(-webkit-box-orient:vertical;overflow:hidden;font:600 13\.5px[^"]*">)Terms(</span>)', r'\1⟦p.name⟧\2'),
        (r'(text-overflow:ellipsis">)v3 · Sep(</span>)', r'\1⟦p.meta⟧\2'),
    ],
}

FAMILIES["me-legal"] = {
    "base": 144,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; backId: string; onBack: () => void; title: string; list: ReactNode; listLabel: string; notice: boolean; noticeId: string; noticeTitle: string; noticeText: string; "
             "pending: boolean; agreed: boolean; notAgreed: boolean; onAgree: () => void; agreeText: string; error: ReactNode; acceptText: string; acceptOff: boolean; busy: boolean; onAccept: () => void }",
    "sub": [*_FRAME, _BACK, _HELP,
        (r'<p style="margin:0;font:600 (\d+)px([^"]*)">Documents</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>'),
        (r'(<div) (style="display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\);[^"]*">)(?:<span class="rise btn"[\s\S]*?</span></span></span>)+</div>',
         r'\1 role="list" aria-label="⟦p.listLabel⟧" \2⟦p.list⟧</div>'),
        (r'(<div class="rise") (style="--d:4;border-radius:20px;padding:14px 16px;[^"]*">)(<span[^>]*>)What changed in Terms v3(</span>)(<span[^>]*>)Venues can attach offers to phrases\. Offers never see who you are\.(</span>)(</div>)',
         r'⟪notice⟫\1 role="status" data-testid="⟦p.noticeId⟧" \2\3⟦p.noticeTitle⟧\4⟪noticeText⟫\5⟦p.noticeText⟧\6⟪/⟫\7⟪/⟫'),
        (r'<div class="rise btn" (style="--d:5;display:flex;align-items:center;gap:12px;padding:4px">)(<span style="width:24px;height:24px;border-radius:7px;background:#c2613f;display:grid;place-items:center">[\s\S]*?</span>)(<span[^>]*>)I’ve read Terms v3(</span></div>)',
         lambda m: ('⟪pending⟫<div role="checkbox" tabIndex="⟦0⟧" onClick="⟦p.onAgree⟧" aria-checked="⟦p.agreed⟧" data-testid="legal-agree" class="rise btn" ' + m[1]
                    + "⟪agreed⟫" + m[2] + "⟪/⟫⟪notAgreed⟫" + _BOX_OFF + "⟪/⟫" + m[3] + "⟦p.agreeText⟧" + m[4] + "⟪/⟫")),
        (r'(<div style="margin-top:auto;display:flex;flex-direction:column">)(<span class="cta rise btn"[\s\S]*?</svg>)Accept(</span></div>)',
         r'⟦p.error⟧⟪pending⟫\1\2⟦p.acceptText⟧\3⟪/⟫'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onAccept⟧" aria-disabled="⟦p.acceptOff⟧" aria-busy="⟦p.busy⟧" data-testid="legal-accept" class="cta rise btn"'),
    ],
}

# ---- Screen 145 `statements` ("Restriction"): the coral card with what was restricted, four lines of facts, Appeal and OK. ----
_CARD = r'<div class="rise" style="--d:1;border-radius:22px;padding:16px;background:#f0d9cd">'

FAMILIES["me-statements"] = {
    "base": 145,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; backId: string; onBack: () => void; title: string; body: ReactNode; appealText: string; appealOff: boolean; ways: boolean; onAppeal: () => void; okText: string; onOk: () => void }",
    "sub": [*_FRAME, _BACK, _HELP,
        (r'<p style="margin:0;font:600 (\d+)px([^"]*)">Restriction</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>'),
        (r'(' + _CARD + r'[\s\S]*?)(<div class="btnrow")', r'⟦p.body⟧\2'),
        (r'<span class="btn" (style="flex:1;height:56px;[^"]*">)(<svg[\s\S]*?</svg>)Appeal</span>',
         r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onAppeal⟧" aria-label="⟦p.appealText⟧" aria-disabled="⟦p.appealOff⟧" aria-expanded="⟦p.ways⟧" data-testid="statements-appeal" class="btn" \1\2⟦p.appealText⟧</span>'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onOk⟧" data-testid="statements-ok" class="cta rise btn"'),
        (r'</svg>OK</span>', '</svg>⟦p.okText⟧</span>'),
    ],
}

# One statement: the card and its four lines (what, why, who decided, what next).
FAMILIES["me-statement"] = {
    "base": 145,
    "widths": _WIDTHS,
    "props": "{ head: string; line: string; rows: Array<[string, string]>; next: string; onNext: () => void }",
    "sub": [
        (r'^[\s\S]*?(' + _CARD + r'[\s\S]*?)<div class="btnrow"[\s\S]*$', r'<>\1</>'),
        (r'<div class="rise" style="--d:1;border-radius:22px;', '<div data-testid="statement" class="rise" style="--d:1;border-radius:22px;'),
        # the lines that say what, why and who decided are text, not buttons: the archive's press look goes; the last one, with the chevron, opens the ways to appeal
        (r'<div class="rise btn" (style="--d:[234];display:flex;)', r'<div class="rise" \1'),
        (r'<div class="rise btn" (style="--d:5;display:flex;)', r'<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onNext⟧" class="rise btn" \1'),
        (r'>No new phrases till Friday<', '>⟦p.head⟧<'),
        (r'>tables and talks still work<', '>⟦p.line⟧<'),
        (r'>The phrase<', '>⟦p.rows[0][0]⟧<'),
        (r'>“Selling puppies, DM me…”<', '>⟦p.rows[0][1]⟧<'),
        (r'>Why<', '>⟦p.rows[1][0]⟧<'),
        (r'>Selling animals isn’t allowed<', '>⟦p.rows[1][1]⟧<'),
        (r'>Decided by a person<', '>⟦p.rows[2][0]⟧<'),
        (r'>27 Oct · moderator<', '>⟦p.rows[2][1]⟧<'),
        (r'>Community rules<', '>⟦p.next⟧<'),
    ],
}

# What the Appeal button opens: the archive's «who decided» line with its second line left out.
FAMILIES["me-statement-ways"] = {
    "base": 145,
    "widths": _WIDTHS,
    "props": "{ text: string }",
    "sub": [
        (r'^[\s\S]*?(<div class="rise btn" )(style="--d:4;[^"]*">)(<svg[\s\S]*?</svg>)(<div style="flex:1;min-width:0;line-height:1\.3"><span[^>]*>)Decided by a person(</span>)<br><span[^>]*>27 Oct · moderator</span>(</div></div>)[\s\S]*$',
         r'<div class="rise" role="note" data-testid="statements-ways" \2\3\4⟦p.text⟧\5\6'),
    ],
}

# ---- Screen 125 `me` (126 `me-restrict` adds the coral line): the hub. The name line opens the profile hub, the place line the place,
# the pen the name; six tiles as the archive draws them, each opening its screen, with the archive's dot where something waits.
# «You now» (the live phrase, one's table) is left out: GET /identities/me gives a phrase's id and life, not its text, and no table
# (brief 07.11). The phone's tab bar is the app's own (shell/TabBar), put in where the archive draws its <nav>.
_HUB_TILES = [("Who I see", "18–60", "visibility"), ("Look", "Cyprus", "look"), ("Security", "&nbsp;", "security"),
              ("Step away", "&nbsp;", "away"), ("Documents", "Terms v3", "legal"), ("Restrictions", "&nbsp;", "restrictions")]
_HUB_KEYS = " | ".join(f"'{k}'" for _, _, k in _HUB_TILES)


def _hub_tile(word, value, key):
    rx = (r'<span class="rise btn" style="(--d:\d+;[^"]*)">(<i style="position:absolute;top:12px;right:12px;[^"]*"></i>)?(<svg[\s\S]*?</svg>)'
          r'(<span[^>]*><span[^>]*>)' + re.escape(word) + r'(</span><span[^>]*>)' + re.escape(value) + r'(</span></span></span>)')

    def rep(m):
        dot = m[2] or '<i style="position:absolute;top:12px;right:12px;width:9px;height:9px;border-radius:50%;background:#c2613f"></i>'
        return (f'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onTile.{key}⟧" data-testid="⟦p.tileId.{key}⟧" class="rise btn" style="{m[1]}">'
                f'⟪dot.{key}⟫{dot}⟪/⟫{m[3]}{m[4]}⟦p.tileText.{key}⟧{m[5]}⟦p.tileValue.{key}⟧{m[6]}')
    return (rx, rep)


FAMILIES["me-hub"] = {
    "base": 125,
    "widths": _WIDTHS,
    "optional": {126: "banner"},
    "optional_sub": [
        (r'<div class="rise btn" style="--d:1;', '<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onBanner⟧" data-testid="me-statements" class="rise btn" style="--d:1;'),
        (r'>You can’t post phrases till Friday<', '>⟦p.bannerTitle⟧<'),
        (r'>A phrase broke the rules\. See why<', '>⟦p.bannerText⟧<'),
    ],
    "width_skip": {w: {15} for w in ("tablet", "laptop")},  # the phone's <nav>: a wider file's screen has its rail cut off
    "props": f"{{ title: string; onTitle: () => void; titleLabel: string; meta: string; onMeta: () => void; editLabel: string; onEdit?: () => void; "
             f"onTile: Record<{_HUB_KEYS}, () => void>; tileId: Record<{_HUB_KEYS}, string>; tileText: Record<{_HUB_KEYS}, string>; "
             f"tileValue: Record<{_HUB_KEYS}, string>; dot: Record<{_HUB_KEYS}, boolean>; foot: string; banner?: boolean; bannerTitle?: string; "
             f"bannerText?: string; onBanner?: () => void; tabBar?: ReactNode }}",
    "sub": [*_FRAME, _HELP,
        (r'<p style="margin:0;font:600 (\d+)px([^"]*)">Eleni, 34</p>',
         r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2"><span role="button" tabIndex="⟦0⟧" onClick="⟦p.onTitle⟧" aria-label="⟦p.titleLabel⟧" data-testid="me-hub-profile"><span data-testid="me-name-age">⟦p.title⟧</span></span></p>'),
        (r'<span style="([^"]*)">Molos · on sosed since May</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onMeta⟧" data-testid="me-place" style="\1">⟦p.meta⟧</span>'),
        (r'<span aria-label="Edit profile" class="btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onEdit⟧" aria-disabled="⟦!p.onEdit⟧" aria-label="⟦p.editLabel⟧" data-testid="me-name" class="btn"'),
        *[_hub_tile(*t) for t in _HUB_TILES],
        (r'<div style="display:flex;flex-direction:column;gap:8px"><span[^>]*>you now</span>[\s\S]*?(?=<div style="margin-top:auto">)', ''),
        (r'>Neighbours see your name and age only after you both like\.<', ' data-testid="me-foot">⟦p.foot⟧<'),
        (r'<nav[\s\S]*?</nav>', '⟦p.tabBar⟧'),
    ],
}

# Screen 127 `me-profile`: the name with its counter, the age with − and +, two lines of what an edit goes through, what
# neighbours see after a mutual like, Save. The two rule lines are the node's (relay/node/src/routes/profile.ts name_frozen,
# lib/rate_limit.ts profile_patch 10 a day), not the archive's «once a day / twice a year»; the distance «· 350 m» is not
# drawn (a neighbour's distance is theirs, the person's own page does not know it).
FAMILIES["me-profile"] = {
    "base": 127,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; backId: string; onBack: () => void; title: string; nameLabel: string; name: string; onName: (e: ChangeEvent<HTMLInputElement>) => void; "
             "nameMax: number; left: string; ageLabel: string; age: string; lessLabel: string; onLess: () => void; moreLabel: string; onMore: () => void; "
             "nameRule: string; ageRule: string; seeTitle: string; seeName: string; seeLine: string; error?: string; saveText: string; saveOff: boolean; onSave: () => void }",
    "sub": [*_FRAME, _BACK, _HELP,
        (r'<p style="margin:0;font:600 (\d+)px([^"]*)">Profile</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>'),
        (r'>Name</span></div>', '>⟦p.nameLabel⟧</span></div>'),
        (r'>Age</span></div>', '>⟦p.ageLabel⟧</span></div>'),
        (r'<span style="(font:500 18px Golos Text;color:#2a2926)">Eleni</span><i class=caret[^>]*></i>',
         r'<input type="text" value="⟦p.name⟧" onChange="⟦p.onName⟧" aria-label="⟦p.nameLabel⟧" maxLength="⟦p.nameMax⟧" data-testid="edit-name" '
         r'style="flex:1;min-width:0;height:100%;padding:0;border:0;outline:0;background:transparent;\1"/>'),
        (r'>5 / 20<', ' data-testid="edit-left">⟦p.left⟧<'),
        (r'<span class="btn" style="(width:54px;height:54px[^"]*)">(<svg[\s\S]*?</svg>)</span>(<span style="flex:1;[^"]*"><p style="[^"]*")>34</p></span><span class="btn" style="(width:54px;height:54px[^"]*)">(<svg[\s\S]*?</svg>)</span>',
         r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onLess⟧" aria-label="⟦p.lessLabel⟧" data-testid="edit-age-less" class="btn" style="\1">\2</span>'
         r'\3 data-testid="edit-age" aria-live="polite">⟦p.age⟧</p></span>'
         r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onMore⟧" aria-label="⟦p.moreLabel⟧" data-testid="edit-age-more" class="btn" style="\4">\5</span>'),
        (r'>Name — once a day<', ' data-testid="edit-name-rule">⟦p.nameRule⟧<'),
        (r'>Age — twice a year<', ' data-testid="edit-age-rule">⟦p.ageRule⟧<'),
        (r'>After a mutual like neighbours see<', '>⟦p.seeTitle⟧<'),
        (r'>Eleni, 34</span> <span[^>]*>· 350 m</span>', ' data-testid="edit-see">⟦p.seeName⟧</span>'),
        (r'>Before that you’re just a distance\.<', '>⟦p.seeLine⟧<'),
        (r'<div class="btnrow"', r'⟪error⟫<p role="alert" data-testid="error" style="margin:0;text-align:center;font:500 13.5px/1.35 Golos Text,serif;color:#b0563a">⟦p.error⟧</p>⟪/⟫<div class="btnrow"'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onSave⟧" aria-disabled="⟦p.saveOff⟧" data-testid="edit-save" class="cta rise btn"'),
        (r'</svg>Save</span>', '</svg>⟦p.saveText⟧</span>'),
    ],
}

# Screen 130 `me-visibility` «Who I see»: the age band's card, the hidden phrases, the blocked, the foot. The card's track is the
# archive's, its fill and knobs set by --a/--b (0..1) and the app's two range inputs laid over it (p.inputs); the rows are the
# archive's own (me-vis-rows.gen.tsx: render_vis_rows) put in as slots, the lists being the app's.
FAMILIES["me-visibility"] = {
    "base": 130,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; backId: string; onBack: () => void; title: string; ageLabel: string; range: string; a: number; b: number; inputs: ReactNode; "
             "ageNote: string; hiddenHead: string; hidden: ReactNode; blockedHead: string; blocked: ReactNode; blockedNote?: string; error?: string; foot: string }",
    "sub": [*_FRAME, _BACK, _HELP,
        (r'<p style="margin:0;font:600 (\d+)px([^"]*)">Who I see</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>'),
        (r'>Age</span>', '>⟦p.ageLabel⟧</span>'),
        (r'>18 – 60</p>', ' data-testid="filter-value">⟦p.range⟧</p>'),
        (r'<div style="(position:relative;height:6px;[^"]*)">', r'<div class="k-nd-track" style="--a:⟦p.a⟧;--b:⟦p.b⟧;\1">'),
        (r'left:8%;right:30%;', 'left:calc(var(--a) * 100%);right:calc((1 - var(--b)) * 100%);'),
        (r'left:calc\(8% - 13px\)', 'left:calc(var(--a) * 100% - 13px)'),
        (r'(left:calc\()70%( - 13px\)[^>]*></i>)</div>', r'\1var(--b) * 100%\2⟦p.inputs⟧</div>'),
        (r'>Under 18 see only under 18, and the other way\.<', ' data-testid="filter-range">⟦p.ageNote⟧<'),
        (r'>hidden phrases · 2</span>[\s\S]*?(<span[^>]*>)blocked · 1</span>[\s\S]*?</svg><div style="flex:1;min-width:0;line-height:1\.3">[\s\S]*?Unblock</span></div>',
         r' data-testid="me-hidden-head">⟦p.hiddenHead⟧</span><div role="list" data-testid="me-hidden-list" style="display:contents">⟦p.hidden⟧</div>'
         r'\1⟦p.blockedHead⟧</span><div role="list" data-testid="me-blocked-list" style="display:contents">⟦p.blocked⟧</div>'
         r'⟪blockedNote⟫<span role="status" data-testid="blocked-note" style="font:500 12.5px/1.25 Golos Text,serif;color:#6f685d;padding:0 6px">⟦p.blockedNote⟧</span>⟪/⟫'),
        (r'<div style="margin-top:auto">', r'⟪error⟫<p role="alert" data-testid="error" style="margin:0;text-align:center;font:500 13.5px/1.35 Golos Text,serif;color:#b0563a">⟦p.error⟧</p>⟪/⟫<div style="margin-top:auto">'),
        (r'>Nobody is told that you filtered, hid or blocked them\.<', ' data-testid="me-vis-foot">⟦p.foot⟧<'),
    ],
}

# Screen 131 `me-security` «Security»: three tiles (PIN, paper code, move) on the hub's own tile markup, the row «How sosed keeps
# you safe» (opens the documents, 144: the archive draws no screen behind it; asked in the brief) and «Start over». The paper
# code's «made in May» and its dot are not the app's: the device does not keep when its code was made, so the value is blank.
_SEC_TILES = [("Change PIN", "&nbsp;", "pin"), ("New paper code", "made in May", "reissue"), ("Move to a new device", "&nbsp;", "move")]
_SEC_KEYS = " | ".join(f"'{k}'" for _, _, k in _SEC_TILES)
FAMILIES["me-security"] = {
    "base": 131,
    "widths": _WIDTHS,
    "props": f"{{ backLabel: string; backId: string; onBack: () => void; title: string; onTile: Record<{_SEC_KEYS}, () => void>; "
             f"tileId: Record<{_SEC_KEYS}, string>; tileText: Record<{_SEC_KEYS}, string>; tileValue: Record<{_SEC_KEYS}, string>; "
             f"dot: Record<{_SEC_KEYS}, boolean>; safeText: string; onSafe: () => void; resetText: string; resetNote: string; onReset: () => void }}",
    "sub": [*_FRAME, _BACK, _HELP,
        (r'<p style="margin:0;font:600 (\d+)px([^"]*)">Security</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>'),
        *[_hub_tile(*t) for t in _SEC_TILES],
        (r'<div class="rise btn" style="(--d:4;[^"]*)">([\s\S]*?)>How sosed keeps you safe<',
         r'<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onSafe⟧" data-testid="me-safe" class="rise btn" style="\1">\2 data-testid="me-safe-text">⟦p.safeText⟧<'),
        (r'<div class="rise btn" style="(--d:5;[^"]*)">([\s\S]*?)>Start over<([\s\S]*?)>deletes everything on this device<',
         r'<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onReset⟧" data-testid="me-reset" class="rise btn" style="\1">\2>⟦p.resetText⟧<\3 data-testid="me-reset-note">⟦p.resetNote⟧<'),
    ],
}


# Screen 138 `departure-1`: the first step of moving away — the big line «Move sosed» with «Everything comes along. / This
# device forgets you after the move.», then rows of what the move does («Talks · 3 active», «Keys · safety codes stay»,
# «This device · forgets you»). Two families: the head, and one row the app repeats with its icon, name and value.
FAMILIES["move-head"] = {
    "base": 138,
    "props": "{ title: string; line: ReactNode }",
    "sub": [
        (r'^[\s\S]*?(<div style="padding:6px 4px 0"><p[^>]*>Move sosed</p><span[^>]*>Everything comes along\.<br>This device forgets you after the move\.</span></div>)[\s\S]*$', r'\1'),
        (r'^<div style="padding:6px 4px 0"', '<div data-testid="move-head" style="padding:6px 4px 0"'),
        (r'>Move sosed<', '>⟦p.title⟧<'),
        (r'>Everything comes along\.<br>This device forgets you after the move\.<', '>⟦p.line⟧<'),
    ],
}
FAMILIES["move-row"] = {
    "base": 138,
    "props": "{ testid: string; icon: ReactNode; name: string; value: string }",
    "sub": [
        (r'^[\s\S]*?(<div class="rise btn" style="--d:1;[^"]*"><svg[\s\S]*?</svg><div[^>]*><span[^>]*>Talks</span></div><span[^>]*>3 active</span></div>)[\s\S]*$', r'\1'),
        (r'^<div class="rise btn" style="--d:1;', '<div data-testid="⟦p.testid⟧" class="rise" style="--d:1;'),
        (r'(data-testid="⟦p\.testid⟧"[^>]*>)<svg[\s\S]*?</svg>', r'\1⟦p.icon⟧'),
        (r'>Talks<', '>⟦p.name⟧<'),
        (r'>3 active<', '>⟦p.value⟧<'),
    ],
}


# Screen 140 `departure-3`: one of the four check signs, a tall light cell (the archive's «5 2 7 4»); the app repeats it.
FAMILIES["move-digit"] = {
    "base": 140,
    "props": "{ sign: string }",
    "sub": [
        (r'^[\s\S]*?(<span style="width:64px;height:80px;[^"]*"><p[^>]*>5</p></span>)[\s\S]*$', r'\1'),
        (r'>5<', '>⟦p.sign⟧<'),
    ],
}
