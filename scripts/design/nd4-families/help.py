# Zone «help and system screens»: link-gone (45), notif-ask (132), notif-settings (133), appeal (146), site (16). Runs inside nd4-extract.py
# with its names (FAMILIES, _FRAME, _BACK, _HELP, _WIDTHS, blocks, BASE_FILE); the archive markup is taken as is, a family only puts in data and moves.
# 34/35 `help-feed-1/2` are the feed's «?» tour: the ring and the card are tour.gen.tsx (screens 55, 86), Tour.tsx places them over the feed.

# Screen 45 `link-gone`: a link that opens nothing (a flyer's page that is gone, a notice past its hours). The same drawing as match-gone, at the three widths.
FAMILIES["link-gone"] = {
    "base": 45,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; backId: string; onBack: () => void; title: string; line: string; goText: string; onGo: () => void }",
    "sub": [*_FRAME, _BACK, _HELP,
        (r'<p style="margin:0;font:600 (\d+)px([^"]*)">This phrase has faded</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>'),
        (r'>Phrases live a few hours\.<br>See what’s around you now\.<', ' data-testid="tombstone">⟦p.line⟧<'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onGo⟧" data-testid="link-gone-go" class="cta rise btn"'),
        (r'</svg>See phrases nearby</span>', '</svg>⟦p.goText⟧</span>'),
    ],
}

# Screen 132 `notif-ask`: the three things a nudge is for, «Not now» and «Allow» (the browser's own question comes next). The close mark is «Not now».
FAMILIES["notif-ask"] = {
    "base": 132,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; backId: string; onBack: () => void; title: string; lead: string; kinds: string[]; note: string; "
             "notNowText: string; onNotNow: () => void; allowText: string; onAllow: () => void; busy: boolean }",
    "sub": [*_FRAME, _BACK, _HELP,
        (r'<p style="margin:0;font:600 (\d+)px([^"]*)">Want a nudge\?</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>'),
        (r'>Only for these three\. Never about<br>phrases nearby, never ads\.<', ' data-testid="notif-lead">⟦p.lead⟧<'),
        (r'>Someone liked you back<', ' data-testid="notif-kind-0">⟦p.kinds[0]⟧<'),
        (r'>New message in a talk<', ' data-testid="notif-kind-1">⟦p.kinds[1]⟧<'),
        (r'>Your move at a table<', ' data-testid="notif-kind-2">⟦p.kinds[2]⟧<'),
        # the three kinds are a list to read, not buttons
        (r'<div class="rise btn" (style="--d:[234];display:flex;align-items:center;gap:14px;min-height:56px;)', r'<div class="rise" \1'),
        (r'>Your browser asks next\. Change it anytime in Me → Notifications\.<', ' data-testid="notif-note">⟦p.note⟧<'),
        (r'<span class="btn" (style="flex:1;height:56px;[^"]*">)Not now</span>',
         r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onNotNow⟧" data-testid="notif-not-now" class="btn" \1⟦p.notNowText⟧</span>'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onAllow⟧" aria-disabled="⟦p.busy⟧" data-testid="notif-allow" class="cta rise btn"'),
        (r'</svg>Allow</span>', '</svg>⟦p.allowText⟧</span>'),
    ],
}


def _notif_rows():
    """Screen 133's four switches: the archive draws the first three on and «Offers» off; both looks of the switch are its own, a flag picks one per row."""
    rx = (r'<div class="rise" style="(--d:\d;display:flex;align-items:center;gap:14px;min-height:58px;[^"]*)">(<svg(?:(?!</svg>)[\s\S])*</svg>)'
          r'<div style="flex:1;line-height:1\.3"><span style="([^"]*)">[^<]*</span><br><span style="([^"]*)">[^<]*</span></div>'
          r'(<span style="width:50px;height:30px;[^"]*"><i style="[^"]*"></i></span>)</div>')
    def rep(m):
        i, switch = len(re.findall(rx, m.string[:m.start()])), m[5]
        page = m.string
        on = re.search(r'<span style="width:50px;height:30px;border-radius:15px;background:#c2613f;[^"]*"><i style="[^"]*"></i></span>', page)[0]
        off = re.search(r'<span style="width:50px;height:30px;border-radius:15px;background:#eadfd2;[^"]*"><i style="[^"]*"></i></span>', page)[0]
        if switch not in (on, off):
            raise SystemExit(f"notif settings: row {i} switch is neither the on nor the off look")
        row = (f'<div role="switch" tabIndex="⟦0⟧" aria-checked="⟦p.on[{i}]⟧" aria-label="⟦p.kinds[{i}]⟧" onClick="⟦p.onToggle({i})⟧" data-testid="notif-row-{i}" class="rise btn" style="{m[1]}">'
               f'{m[2]}<div style="flex:1;line-height:1.3"><span style="{m[3]}">⟦p.kinds[{i}]⟧</span><br><span style="{m[4]}">⟦p.subs[{i}]⟧</span></div>'
               f'⟪on[{i}]⟫{on}⟪/⟫⟪off[{i}]⟫{off}⟪/⟫</div>')
        return row
    return (rx, rep)


def _notif_chips():
    """The three quiet-hour chips: the archive lights the middle one; both looks are its own."""
    rx = r'<span class="btn" style="(flex:1 1 auto;height:40px;[^"]*)">(off|22:00–8:00|23:00–9:00)</span>'
    def rep(m):
        i = len(re.findall(rx, m.string[:m.start()]))
        page = m.string
        lit = next(s for s in re.findall(rx, page) if "background:#c2613f" in s[0])[0]
        idle = next(s for s in re.findall(rx, page) if "background:#c2613f" not in s[0])[0]
        if m[1] not in (lit, idle):
            raise SystemExit(f"notif settings: chip {i} is neither the lit nor the idle look")
        return "".join(f'⟪quiet{flag.title()}[{i}]⟫<span role="radio" tabIndex="⟦0⟧" aria-checked="⟦{"true" if flag == "on" else "false"}⟧" onClick="⟦p.onQuiet({i})⟧" '
                       f'data-testid="notif-quiet-{i}" class="btn" style="{st}">⟦p.quiet[{i}]⟧</span>⟪/⟫' for flag, st in (("on", lit), ("off", idle)))
    return (rx, rep)


# Screen 133 `notif-settings`: four switches and the quiet hours. The words of the rows and the hours are the app's data.
FAMILIES["notif-settings"] = {
    "base": 133,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; backId: string; onBack: () => void; title: string; kinds: string[]; subs: string[]; on: boolean[]; off: boolean[]; onToggle: (i: number) => () => void; "
             "quietLabel: string; quiet: string[]; quietOn: boolean[]; quietOff: boolean[]; onQuiet: (i: number) => () => void; note: string }",
    "sub": [*_FRAME, _BACK, _HELP,
        (r'<p style="margin:0;font:600 (\d+)px([^"]*)">Notifications</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>'),
        _notif_rows(),
        (r'>quiet hours<', ' data-testid="notif-quiet-label">⟦p.quietLabel⟧<'),
        _notif_chips(),
        (r'>Notifications never show names or message text on the lock screen\.<', ' data-testid="notif-lock-note">⟦p.note⟧<'),
    ],
}

# Screen 146 `appeal`: the restriction's card, the reason field, the answer's note, «Send appeal». The archive's note promises a second
# moderator within two days; the node has no appeal call (statements.ts APPEAL), so the note is the app's words about where to go.
FAMILIES["appeal"] = {
    "base": 146,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; backId: string; onBack: () => void; title: string; head: string; line: string; whyLabel: string; text: string; onText: (e: { target: { value: string } }) => void; "
             "max: number; count: string; note: string; sendText: string; onSend: () => void; busy: boolean }",
    "sub": [*_FRAME, _BACK, _HELP,
        (r'<p style="margin:0;font:600 (\d+)px([^"]*)">Appeal</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>'),
        (r'>No new phrases till Friday<', ' data-testid="appeal-head">⟦p.head⟧<'),
        (r'>“Selling puppies, DM me…” · selling animals<', ' data-testid="appeal-line">⟦p.line⟧<'),
        (r'>Why should it be looked at again\?<', ' data-testid="appeal-why">⟦p.whyLabel⟧<'),
        (r'<span style="(font:500 15px/1\.25 Golos Text,serif;color:#2a2926;)">They’re rescue puppies[^<]*</span><span class="caret"[^>]*></span>',
         r'<textarea value="⟦p.text⟧" onChange="⟦p.onText⟧" aria-label="⟦p.whyLabel⟧" maxLength="⟦p.max⟧" data-testid="appeal-text" style="\1display:block;width:100%;min-height:96px;border:0;background:transparent;padding:0;outline:none;resize:none" />'),
        (r'>64 / 500<', ' data-testid="appeal-count">⟦p.count⟧<'),
        (r'>A different moderator answers within 2 days\. You can appeal once\.<', ' data-testid="appeal-note">⟦p.note⟧<'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onSend⟧" aria-disabled="⟦p.busy⟧" data-testid="appeal-send" class="cta rise btn"'),
        (r'</svg>Send appeal</span>', '</svg>⟦p.sendText⟧</span>'),
    ],
}

# Screen 16 `site`: sosed's own page (its tablet and laptop drawings: the same words, wider). The six tiles and the words are the app's data; «Enter the app»
# goes to the app. The venues strip is drawn as it is and not pressable (the venue cabinet is another address); the line of links is a slot.
_SITE_TILES = [("Say it", "a short phrase near you, it fades"), ("Like", "talk only when you both like"), ("Play", "tavli, durak, chess with neighbours"),
               ("Lost a pet?", "a flyer to print, neighbours mark “seen here”"), ("Spots", "a closed feed for a party, by code"), ("Places", "cafés’ codes and offers for two")]
FAMILIES["site"] = {
    "base": 16,
    "widths": _WIDTHS,
    "props": "{ name: string; tagline: string; lead: string; enterText: string; onEnter: () => void; enterNote: string; tiles: string[]; tileSubs: string[]; "
             "venueTitle: string; venueSub: string; venueGo: string; foot: ReactNode }",
    "sub": [*_FRAME,
        (r'>sosed</p>', ' data-testid="site-name">⟦p.name⟧</p>'),
        (r'>The people on your street\.<', ' data-testid="site-tagline">⟦p.tagline⟧<'),
        (r'>Short phrases near you, games at the café, help when a cat goes missing\. No photos, no tracking\.<', ' data-testid="site-lead">⟦p.lead⟧<'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onEnter⟧" data-testid="site-enter" class="cta rise btn"'),
        (r'</svg>Enter the app</span>', '</svg>⟦p.enterText⟧</span>'),
        (r'>In the browser · nothing to install · 13\+<', ' data-testid="site-note">⟦p.enterNote⟧<'),
        *[(f">{re.escape(t)}</span><span", f' data-testid="site-tile-{i}">⟦p.tiles[{i}]⟧</span><span') for i, (t, _) in enumerate(_SITE_TILES)],
        *[(f">{re.escape(s)}<", f' data-testid="site-tile-sub-{i}">⟦p.tileSubs[{i}]⟧<') for i, (_, s) in enumerate(_SITE_TILES)],
        (r'>Have a café or a bar\?<', ' data-testid="site-venue">⟦p.venueTitle⟧<'),
        (r'>Free place code for your tables, offers for two<', '>⟦p.venueSub⟧<'),
        (r'>For venues <svg', '>⟦p.venueGo⟧ <svg'),
        (r'<span style="([^"]*)">I have a paper code · Rules · Privacy · Ελληνικά · Русский</span>', r'<span data-testid="site-foot" style="\1">⟦p.foot⟧</span>'),
    ],
}
