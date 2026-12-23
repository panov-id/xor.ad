# Zone «1 · Вход» (docs/newdesign4/inventory.csv): the registration steps 02..05 and the PIN door 06, 07.
# Runs inside nd4-extract.py (its names: FAMILIES, _FRAME, _WIDTHS, screen, BASE_FILE, re) and adds the families the way
# `match-waiting` does. The archive markup is taken as is; what a family puts in is data (words, values), moves (handlers)
# and the real fields that stand where the archive draws a sample (the name, the age, the PIN's dots).
# Not here: 01 splash-lang (the splash's own file), 08 forget-confirm (the `confirm` family), 09 locked, 10 restore, 11..13 arrival,
# 14 loading and 15 update (families in nd4-extract.py already), 16 site (not an app screen).

# The name card that stands by the form on a tablet and a laptop (and holds the PIN's line and dots on a phone, 06/07) is the
# archive's section of screen 01. Its pointer behaviour (icons step away from a finger, hop) and «share» are nd4/panel.ts,
# given as one `card` prop; the archive's own <script> for the icons is dropped.
_CARD_T = ("{ ref: (el: HTMLElement | null) => void; brand: string; tagline: string; shareLabel: string; onShare: () => void; "
           "termsHref: string; termsText: string; privacyHref: string; privacyText: string; version: string }")

_CARD = [
    (r'<script>[\s\S]*?</script>', ''),
    (r'<section class="rise" style=', '<section ref="⟦p.card.ref⟧" class="rise" style='),
    (r'>sosed<', '>⟦p.card.brand⟧<'),
    (r'<span class="btn" aria-label="Share sosed"',
     '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.card.onShare⟧" aria-label="⟦p.card.shareLabel⟧" data-testid="splash-share" class="btn"'),
    (r'<a href="#" style="([^"]*)">Terms</a><span>·</span><a href="#" style="([^"]*)">Privacy</a><span>·</span><span style="([^"]*)">v 1\.0\.3</span>',
     r'<a href="⟦p.card.termsHref⟧" target="_blank" rel="noopener noreferrer" data-testid="splash-terms" style="\1">⟦p.card.termsText⟧</a><span>·</span>'
     r'<a href="⟦p.card.privacyHref⟧" target="_blank" rel="noopener noreferrer" data-testid="splash-privacy" style="\2">⟦p.card.privacyText⟧</a>'
     r'<span>·</span><span style="\3">v ⟦p.card.version⟧</span>'),
]
_TAGLINE = (r'>The people on your street\.<', '>⟦p.card.tagline⟧<')

_BACK_REG = (r'<span class="btn" style="width:46px',
             '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" data-testid="register-back" class="btn" style="width:46px')
_STEPS = lambda n: (r'<span style="display:flex;gap:5px">(?=<i style="width:(?:22|8)px;height:6px)',
                    f'<span role="progressbar" aria-valuemin="⟦1⟧" aria-valuemax="⟦3⟧" aria-valuenow="⟦{n}⟧" aria-label="⟦p.stepLabel⟧" data-testid="steps" style="display:flex;gap:5px">')
_TITLE = (r'<p style="margin:0;font:600 (\d+)px([^"]*)">(?:Who are you\?|Make a PIN|Repeat the PIN|Your paper code)</p>',
          r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>')
# the archive's two lines are one string with a line break in it, drawn as the archive's <br> was
_SUB = (r'(<span style="font:500 14px/1\.25 Golos Text,serif;color:#6f685d;display:block;margin-top:6px;line-height:1\.4)(">)[^<]*(?:<br>[^<]*)?</span>',
        r'\1;white-space:pre-line\2⟦p.sub⟧</span>')
_TILE_RX = r'(<span style="font:500 13\.5px/1\.4 Golos Text;color:#2a2926">)[^<]*<br><span style="color:#6f685d">[^<]*</span></span>'
_TILE = (_TILE_RX, r'\1⟦p.tile⟧<br><span style="color:#6f685d">⟦p.quiet⟧</span></span>')
# on the repeat the quiet line is replaced by the accent «differs» line while the two do not match (the app's old Tile did the same)
_TILE_2B = (_TILE_RX, '\\1⟦p.tile⟧<br><span role="⟦p.mismatch ? \'alert\' : undefined⟧" data-testid="⟦p.mismatch ? \'pin-mismatch\' : undefined⟧" '
                      'style="color:⟦p.mismatch ? \'@c2613f\' : \'@6f685d\'⟧">⟦p.mismatch ?? p.quiet⟧</span></span>')

# The PIN's six places. The archive draws a dot, filled (accent) or an empty ring; the digit shows in the place of a dot while the eye
# key is pressed, in the archive's own figure style (the age number of screen 02). One real input lies over them, transparent.
_SPAN = 'width:26px;height:30px;display:grid;place-items:center'
_I = 'display:block;width:18px;height:18px;border-radius:50%'
_FILLED = _I + ';background:#c2613f'
_RING = _I + ';box-shadow:inset 0 0 0 2px #6f685d;opacity:.55'
_RING_ERR = _I + ';box-shadow:inset 0 0 0 2px #c2613f'
_DIGIT = "font:600 22px 'Source Serif 4',serif;color:#2a2926"
_FIELD_PROPS = ("filled: boolean[]; empty: boolean[]; digits: string[]; pinType: 'text' | 'password'; pinLabel: string; pin: string; "
                "onPin: (e: ChangeEvent<HTMLInputElement>) => void; fieldOff: boolean; invalid: boolean; inputRef?: (el: HTMLInputElement | null) => void")


def _cells(empty: str, pin_id: str, shake: bool = False, tail: str = "", has_filled: bool = True):
    """The six places and the field over them; `empty` is the archive's look of a place with nothing in it on this screen."""
    def rep(m):
        for w in (_SPAN, empty, *([] if empty == _RING_ERR or not has_filled else [_FILLED])):  # 07 and 09 draw no filled dot; theirs is 06's
            if w not in m[0]:
                raise SystemExit(f"enter: the PIN's dots no longer carry {w}")
        cells = "".join(
            f'<span style="{_SPAN}">⟪digits[{k}]⟫<span style="{_DIGIT}">⟦p.digits[{k}]⟧</span>⟪/⟫'
            f'⟪filled[{k}]⟫<i style="{_FILLED}"></i>⟪/⟫⟪empty[{k}]⟫<i style="{empty}"></i>⟪/⟫</span>' for k in range(6))
        field = ('<input type="⟦p.pinType⟧" inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" aria-label="⟦p.pinLabel⟧" value="⟦p.pin⟧" '
                 f'onChange="⟦p.onPin⟧" ref="⟦p.inputRef⟧" disabled="⟦p.fieldOff⟧" aria-invalid="⟦p.invalid⟧" data-testid="{pin_id}" '
                 'style="position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;opacity:0;cursor:text"/>')
        # shake: the archive's own kshake (07 carries it always) put on by the screen at each refusal (09, review panel 11.11)
        klass = "⟦p.shake ? 'kshake' : ''⟧" if shake else m[1]
        return f'<div class="{klass}" style="position:relative;display:flex;justify-content:center;gap:10px">{cells}{field}</div>{tail}'
    return (r'<div class="(kshake|)" style="display:flex;justify-content:center;gap:10px">(?:<span style="' + re.escape(_SPAN) + r'"><i style="[^"]*"></i></span>){6}</div>', rep)


_PAD_OFF = 'aria-disabled="⟦p.padOff⟧"'
_DIGIT_KEYS = (r'<span class="btn" style="([^"]*)">(\d)</span>',
               lambda m: (f'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.press(\'{m[2]}\')⟧" aria-label="{m[2]}" {_PAD_OFF} '
                          f'data-testid="pad-{m[2]}" class="btn" style="{m[1]}">{m[2]}</span>'))
_BACK_KEY = '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.press(\'back\')⟧" aria-label="⟦p.backKeyLabel⟧" ' + _PAD_OFF + ' data-testid="pad-back" class="btn" style="\\1">'
_BACK_KEY_SVG = (r'<span class="btn" style="(height:62px[^"]*)">(<svg)', _BACK_KEY + r'\2')
_BACK_KEY_TEXT = (r'<span class="btn" style="([^"]*)">⌫</span>', _BACK_KEY + '⌫</span>')
_EYE = (r'<span class="btn" aria-label="Show digits" aria-pressed="false"',
        '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onEye⟧" aria-label="⟦p.eyeLabel⟧" aria-pressed="⟦p.shown⟧" data-testid="pad-eye" class="btn"')
_KPAD = (r'<div class="kpad" style="[^"]*">(?:(?!</div>)[\s\S])*</div>', lambda m: f'⟪showPad⟫{m[0]}⟪/⟫⟦p.retry⟧')
_KEY_PROPS = "press: (k: string) => () => void; padOff: boolean; backKeyLabel: string"

_STEP_PROPS = "card: " + _CARD_T + "; stepLabel: string; title: string; sub: string"

# 03 `register-2`, 04 `register-2b`: the PIN, then the same PIN again
for _base, _name, _tile, _key in ((3, "pin", _TILE, "2"), (4, "pin-again", _TILE_2B, "2b")):
    FAMILIES[f"enter-register-{_key}"] = {
        "base": _base,
        "widths": _WIDTHS,
        "width_sub": {w: [*_CARD, _TAGLINE] for w in _WIDTHS},
        "props": "{ " + _STEP_PROPS + "; backLabel: string; onBack: () => void; " + _FIELD_PROPS + "; note: ReactNode; tile: string; quiet: string; "
                 + _KEY_PROPS + "; showPad: boolean; eyeLabel: string; shown: boolean; onEye: () => void; retry: ReactNode"
                 + ("; mismatch: string | null" if _base == 4 else "") + " }",
        "sub": [*_FRAME, _BACK_REG, _STEPS(2), _TITLE, _SUB,
                _cells(_RING, _name, tail="⟦p.note⟧"), _tile, _DIGIT_KEYS, _BACK_KEY_SVG, _EYE, _KPAD],
    }

# 05 `register-3`: the paper code, shown once. The archive numbers its four groups in the tiles; the code as one line of text
# (the scripts and the person's reader take it as «K7QM 2XWD PL4R 9FTE») stands beside them for a reader, the tiles are hidden from it.
FAMILIES["enter-register-3"] = {
    "base": 5,
    "widths": _WIDTHS,
    "width_sub": {w: [*_CARD, _TAGLINE] for w in _WIDTHS},
    "props": "{ " + _STEP_PROPS + "; groups: string[]; tile: string; quiet: string; wroteText: string; onWrote: () => void }",
    "sub": [*_FRAME,
            # the identity is made already on this step: no way back, the archive's gap keeps the dots in the middle
            (r'<span class="btn" style="width:46px[^"]*"><svg[\s\S]*?</svg></span>', '<span style="width:46px"></span>'),
            _STEPS(3), _TITLE, _SUB,
            (r'<div style="(display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:6px)">',
             r'<p class="sr-only" data-testid="paper-code">⟦p.groups.join(" ")⟧</p><div aria-hidden="true" style="\1">'),
            (r'(<span style="font:500 11px Golos Text;color:#6f685d">)(\d)</span>(<span style="font:600 26px[^"]*">)[A-Z0-9]{4}</span>',
             lambda m: f'{m[1]}{m[2]}</span>{m[3]}⟦p.groups[{int(m[2]) - 1}]⟧</span>'),
            _TILE,
            (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onWrote⟧" data-testid="wrote" class="cta rise btn"'),
            (r'</svg>I wrote it down</span>', '</svg>⟦p.wroteText⟧</span>')],
}

# 02 `register-1`: who you are. The sample name and age are real fields; «Continue» is the archive's shut look until the form is whole,
# then the look of the archive's primary (screen 05's `cta`).
_CTA = re.search(r'<span class="cta rise btn" style="([^"]*)"', screen(BASE_FILE, 5))[1]
_ON_ANCHOR = 'onClick="⟦{}⟧" data-testid="{}"'
FAMILIES["enter-register-1"] = {
    "base": 2,
    "widths": _WIDTHS,
    "width_sub": {w: [*_CARD, _TAGLINE] for w in _WIDTHS},
    "props": "{ " + _STEP_PROPS + "; backLabel: string; onBack: () => void; nameLabel: string; name: string; onName: (e: ChangeEvent<HTMLInputElement>) => void; nameCount: string; "
             "ageLabel: string; age: string; onAge: (e: ChangeEvent<HTMLInputElement>) => void; ageInvalid: boolean; ageLessLabel: string; ageLessOff: boolean; onAgeLess: () => void; "
             "ageMoreLabel: string; onAgeMore: () => void; young: ReactNode; consent: boolean; noConsent: boolean; onConsent: (e: ChangeEvent<HTMLInputElement>) => void; agree: ReactNode; "
             "reason: ReactNode; haveText: string; haveCode: string; haveMove: string; onRestore: (e: { preventDefault: () => void }) => void; "
             "onArrive: (e: { preventDefault: () => void }) => void; nextText: string; nextOff: boolean; nextOn: boolean; reasonId?: string; onNext: () => void }",
    "sub": [*_FRAME, _BACK_REG, _STEPS(1), _TITLE, _SUB,
            (r'>Name</span>', '>⟦p.nameLabel⟧</span>'),
            (r'>Age</span>', '>⟦p.ageLabel⟧</span>'),
            (r'<span style="(font:500 18px Golos Text);color:#2a2926">Eleni</span><span class="caret" style="[^"]*"></span>',
             r'<input type="text" autoComplete="nickname" maxLength="⟦64⟧" value="⟦p.name⟧" onChange="⟦p.onName⟧" data-testid="name" '
             r'style="flex:1;min-width:0;padding:0;border:0;outline:0;background:transparent;\1;color:#2a2926"/>'),
            (r'>5 / 20<', ' data-testid="register-left">⟦p.nameCount⟧<'),
            (r'<span class="btn" style="(width:58px[^"]*)">(<svg[\s\S]*?</svg>)</span><span style="(flex:1;height:58px[^"]*)">34</span>'
             r'<span class="btn" style="(width:58px[^"]*)">(<svg[\s\S]*?</svg>)</span>',
             r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onAgeLess⟧" aria-label="⟦p.ageLessLabel⟧" aria-disabled="⟦p.ageLessOff⟧" data-testid="age-less" class="btn" style="\1">\2</span>'
             r'<span style="\3"><input inputMode="numeric" pattern="[0-9]*" autoComplete="off" placeholder="—" aria-label="⟦p.ageLabel⟧" value="⟦p.age⟧" '
             r'aria-invalid="⟦p.ageInvalid⟧" onChange="⟦p.onAge⟧" data-testid="age" '
             r'style="width:100%;height:100%;padding:0;border:0;outline:0;background:transparent;text-align:center;font:inherit;color:inherit"/></span>'
             r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onAgeMore⟧" aria-label="⟦p.ageMoreLabel⟧" data-testid="age-more" class="btn" style="\4">\5</span>'),
            (r'(data-testid="age-more"[\s\S]*?</svg></span></div></div>)', r'\1⟦p.young⟧'),
            (r'<label style="(display:flex;align-items:flex-start;gap:12px;padding:4px)"><span style="(width:24px;height:24px;border-radius:7px;flex:none;box-shadow:inset 0 0 0 1\.5px #6f685d)"></span>'
             r'<span style="([^"]*)">I agree to the <a href="#" style="[^"]*">Terms</a> and <a href="#" style="[^"]*">Privacy</a></span></label>',
             r'<label style="position:relative;\1">'
             r'<input type="checkbox" checked="⟦p.consent⟧" onChange="⟦p.onConsent⟧" data-testid="consent" style="position:absolute;left:4px;top:4px;width:24px;height:24px;margin:0;opacity:0;cursor:pointer"/>'
             r'⟪consent⟫<span style="width:24px;height:24px;border-radius:7px;flex:none;display:grid;place-items:center;background:#c2613f;font:700 14px Golos Text;color:#fff">✓</span>⟪/⟫'
             r'⟪noConsent⟫<span style="\2"></span>⟪/⟫<span style="\3" data-testid="legal-links">⟦p.agree⟧</span></label>'),
            (r'(<div style="margin-top:auto;display:flex;flex-direction:column;gap:14px">)(<div style="text-align:center)', r'\1⟦p.reason⟧\2'),
            (r'(<div style="text-align:center;[^"]*")>Already have sosed\?<br><a href="#" style="([^"]*)">Paper code</a> · <a href="#" style="([^"]*)">Move from another device</a></div>',
             r'\1 data-testid="register-have">⟦p.haveText⟧<br><a href="#" onClick="⟦p.onRestore⟧" data-testid="restore" style="\2">⟦p.haveCode⟧</a> · '
             r'<a href="#" onClick="⟦p.onArrive⟧" data-testid="arrive" style="\3">⟦p.haveMove⟧</a></div>'),
            (r'<span aria-disabled="true" style="([^"]*)">Continue</span>',
             lambda m: ('⟪nextOff⟫<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onNext⟧" aria-disabled="true" aria-describedby="⟦p.reasonId⟧" data-testid="next" '
                        f'style="{m[1]}">⟦p.nextText⟧</span>⟪/⟫⟪nextOn⟫<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onNext⟧" data-testid="next" class="cta rise btn" '
                        f'style="{_CTA}">⟦p.nextText⟧</span>⟪/⟫')),
            ],
}

# 06 `unlock`, 07 `unlock-error`: the door for the PIN. On a phone the name card holds the line and the dots and the pad stands under it; from
# 768 the card stands aside and «Welcome back», the line, the dots, the pad and the keyboard hint are the form. 07 adds the refusal and the
# tries left under the dots. What the archive has no place for (the «⋯» that leads to forgetting, the wait, the paper-code hint after the
# third miss) is `more` and `under`, the app's own small pieces.
_UNLOCK_PROPS = ("{ card: " + _CARD_T + "; line: string; " + _FIELD_PROPS + "; under: ReactNode; more: ReactNode; title: string; keyboard: string; "
                 + _KEY_PROPS + "; paperLabel: string; onPaper: () => void")
_UNLOCK_HEAD = [
    *_FRAME, *_CARD,
    (r'^(<div class="scr" style="[^"]*">)', r'\1⟦p.more⟧'),
]
_UNLOCK_SUBS = [
    (r'(<span style="font:500 15px/1\.25 Golos Text,serif;color:#6f685d;?")>Enter your PIN</span>', r'\1 data-testid="unlock-line">⟦p.line⟧</span>'),
    _DIGIT_KEYS, _BACK_KEY_TEXT,
    (r'<span class="btn" style="([^"]*)"><span aria-label="Paper code" style="([^"]*)">',
     r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onPaper⟧" aria-label="⟦p.paperLabel⟧" data-testid="unlock-restore" class="btn" style="\1"><span style="\2">'),
]
_UNLOCK_WIDE = [_TAGLINE,
                (r'<p style="margin:0;font:600 (\d+)px([^"]*)">Welcome back</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>'),
                (r'>You can also type on the keyboard\.<', ' data-testid="unlock-keyboard">⟦p.keyboard⟧<')]
FAMILIES["enter-unlock"] = {
    "base": 6,
    "widths": _WIDTHS,
    "width_sub": {w: _UNLOCK_WIDE for w in _WIDTHS},
    "props": _UNLOCK_PROPS + " }",
    "sub": [*_UNLOCK_HEAD, _cells(_RING, "unlock-pin", tail="⟦p.under⟧"), *_UNLOCK_SUBS],
}
# 09 `locked`: screen 06 after the idle lock; the line «Enter your PIN» is the clock mark and «Locked after … away», the dots empty.
_LOCKED_LINE = (r'(<span style="display:inline-flex;align-items:center;gap:6px;font:500 14px Golos Text;color:#6f685d">)(<svg[\s\S]*?</svg>)Locked after 15 min away</span>',
                r"""\1⟪quiet⟫\2⟪/⟫<span role="⟦p.error ? 'alert' : undefined⟧" data-testid="⟦p.error ? 'error' : 'locked-line'⟧" style="color:⟦p.error ? '@c2613f' : '@6f685d'⟧">⟦p.line⟧</span></span>""")
FAMILIES["locked"] = {
    "base": 9,
    "widths": _WIDTHS,
    "width_sub": {w: _UNLOCK_WIDE for w in _WIDTHS},
    # the screen of a seated person: no paper-code way out here (it would step past the PIN), so the key keeps its place unseen
    "props": _UNLOCK_PROPS.replace("onPaper: () => void", "onPaper?: () => void") + "; error: boolean; quiet: boolean; shake?: boolean }",
    "sub": [*_UNLOCK_HEAD, _cells(_RING, "lock-pin", shake=True, tail="⟦p.under⟧", has_filled=False), _LOCKED_LINE, *_UNLOCK_SUBS[1:3],
            (r'<span class="btn" style="([^"]*)"><span aria-label="Paper code" style="([^"]*)">',
             r"""<span role="button" tabIndex="⟦p.onPaper ? 0 : -1⟧" onClick="⟦p.onPaper⟧" aria-label="⟦p.paperLabel⟧" aria-hidden="⟦p.onPaper ? undefined : true⟧" data-testid="lock-restore" class="btn" style="\1;visibility:⟦p.onPaper ? 'visible' : 'hidden'⟧"><span style="\2">""")],
}
_TRIES = lambda k: (f"<i style=\"width:⟦p.tries[{k}] ? '12px' : '6px'⟧;height:4px;border-radius:2px;background:⟦p.tries[{k}] ? '@c2613f' : '@6f685d'⟧;"
                    f"opacity:⟦p.tries[{k}] ? 1 : 0.3⟧\"></i>")
FAMILIES["enter-unlock-error"] = {
    "base": 7,
    "widths": _WIDTHS,
    "width_sub": {w: _UNLOCK_WIDE for w in _WIDTHS},
    "props": _UNLOCK_PROPS + "; error: string; showTries: boolean; tries: boolean[] }",
    "sub": [*_UNLOCK_HEAD, _cells(_RING_ERR, "unlock-pin"), *_UNLOCK_SUBS,
            (r'(<div class="ktoast" style="[^"]*">)<span style="(font:600 14px Golos Text;color:#c2613f)">Not quite · 2 tries left</span>'
             r'<span style="display:flex;gap:5px">(?:<i style="[^"]*"></i>){5}</span></div>',
             lambda m: (f'{m[1]}<span role="alert" data-testid="error" style="{m[2]}">⟦p.error⟧</span>⟪showTries⟫<span aria-hidden="true" style="display:flex;gap:5px">'
                        + "".join(_TRIES(k) for k in range(5)) + '</span>⟪/⟫⟦p.under⟧</div>'))],
}


# Screen 148 `cab-sign-in`: the cabinet's mark and word, «Sign in», the e-mail pill, two lines about the link, the note, «Send link».
# The app's e-mail is an input inside the archive's pill; the contact for a new venue (POST /adv/sign-up) has no place in the
# archive and stands as a second pill under it (brief 07.11). At 820/1440 the brand card stands beside the form, as on the
# registration steps (here, in the entry zone, for _CARD).
FAMILIES["cab-sign-in"] = {
    "base": 148,
    "widths": _WIDTHS,
    "width_sub": {w: [*_CARD, _TAGLINE] for w in _WIDTHS},
    "props": "{ card: " + _CARD_T + "; mark: ReactNode; word: string; sub: string; title: string; email: ReactNode; contact: ReactNode; how: string; howSub: string; who: string; "
             "error: ReactNode; note: string; sendText: string; shut: boolean; busy: boolean; onSend: () => void }",
    "sub": [*_FRAME,
        (r'(<span style="width:48px;height:48px;border-radius:50%;background:linear-gradient\(145deg,#d0714d[^"]*">)<svg[\s\S]*?</svg></span>', r'\1⟦p.mark⟧</span>'),
        (r'>sosed for venues<', '>⟦p.word⟧<'),
        (r'>offers for the people nearby<', '>⟦p.sub⟧<'),
        (r'<p style="([^"]*)">Sign in</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'(<div class="rise" style="--d:1;display:flex;align-items:center;gap:12px;height:60px;[^"]*">)<svg[\s\S]*?</svg><span [^>]*>kalinda\.cafe@gmail\.com</span><i class="caret"[^>]*></i></div>',
         r'\1⟦p.email⟧</div>⟦p.contact⟧'),
        # the two lines about the link only tell; the archive's `btn` on them is its hover, not a move
        (r'<div class="rise btn" (style="--d:[23];display:flex;align-items:center;gap:14px;min-height:56px;)', r'<div class="rise" \1'),
        (r'>We e-mail you a sign-in link<', '>⟦p.how⟧<'),
        (r'>no passwords<', '>⟦p.howSub⟧<'),
        (r'>For cafés, bars, shops and studios<', '>⟦p.who⟧<'),
        (r'(<div class="rise" style="--d:4;text-align:center;[^"]*">)The link works on any device for 15 minutes\.</div>', r'⟦p.error⟧\1⟦p.note⟧</div>'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onSend⟧" aria-disabled="⟦p.shut⟧" aria-busy="⟦p.busy⟧" data-testid="adv-send" class="cta rise btn"'),
        (r'</svg>Send link</span>', '</svg>⟦p.sendText⟧</span>'),
    ],
}

# Screen 149 `cab-sent`: the node took the request. The archive's e-mail is the one typed on 148; «Send again in 0:45» is
# a countdown the node does not have (it keeps only ceilings, relay/node/src/lib/adv.ts ADV_LINK_LIMITS), so the button
# is «Send again» with no clock and leads back to 148 (brief 07.11).
FAMILIES["cab-sent"] = {
    "base": 149,
    "widths": _WIDTHS,
    "width_sub": {w: [*_CARD, _TAGLINE] for w in _WIDTHS},
    "props": "{ card: " + _CARD_T + "; mark: ReactNode; word: string; sub: string; title: string; sentTo: string; works: string; "
             "againText: string; onAgain: () => void }",
    "sub": [*_FRAME,
        (r'(<span style="width:48px;height:48px;border-radius:50%;background:linear-gradient\(145deg,#d0714d[^"]*">)<svg[\s\S]*?</svg></span>', r'\1⟦p.mark⟧</span>'),
        (r'>sosed for venues<', '>⟦p.word⟧<'),
        (r'>offers for the people nearby<', '>⟦p.sub⟧<'),
        (r'<p style="([^"]*)">Check your inbox</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'>We sent a link to kalinda\.cafe@gmail\.com\.<br>It works for 15 minutes\.<', '><span data-testid="adv-sent">⟦p.sentTo⟧</span><br>⟦p.works⟧<'),
        (r'<span class="btn" (style="height:58px;)', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onAgain⟧" data-testid="adv-again" class="btn" \1'),
        (r'</svg>Send again in 0:45</span>', '</svg>⟦p.againText⟧</span>'),
    ],
}

# Screen 150 `cab-expired`: the link from the letter was old or used; the node answered 401 on /adv/session. The minutes
# are the node's LINK_TTL_MS; «Send a new link» leads back to 148, where the e-mail is typed again.
FAMILIES["cab-expired"] = {
    "base": 150,
    "widths": _WIDTHS,
    "width_sub": {w: [*_CARD, _TAGLINE] for w in _WIDTHS},
    "props": "{ card: " + _CARD_T + "; mark: ReactNode; word: string; sub: string; title: string; note: string; again: string; "
             "againText: string; onAgain: () => void }",
    "sub": [*_FRAME,
        (r'(<span style="width:48px;height:48px;border-radius:50%;background:linear-gradient\(145deg,#d0714d[^"]*">)<svg[\s\S]*?</svg></span>', r'\1⟦p.mark⟧</span>'),
        (r'>sosed for venues<', '>⟦p.word⟧<'),
        (r'>offers for the people nearby<', '>⟦p.sub⟧<'),
        (r'<p style="([^"]*)">This link has expired</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'>Each link works once, for 15 minutes\.<br>We’ll send a fresh one\.<', '><span data-testid="adv-expired">⟦p.note⟧</span><br>⟦p.again⟧<'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onAgain⟧" data-testid="adv-again" class="cta rise btn"'),
        (r'</svg>Send a new link</span>', '</svg>⟦p.againText⟧</span>'),
    ],
}


# Screen 151 `cab-venues`: the cabinet's venues as tiles (coral: proved, its live offers; light: waiting for the letter
# with the code), «Add a venue» last, the note about the letter under them. The tabs (phone) and the rail (tablet, laptop)
# lead to the offers; «Account» (159) has no screen yet and is left out until it has one (⟪account⟫).
def _venue_tile(m) -> str:
    return "<>⟪live⟫" + m[1] + "⟪/⟫⟪waiting⟫" + m[2] + "⟪/⟫⟪add⟫" + m[3] + "⟪/⟫</>"


_VT_OPEN = '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onOpen⟧" aria-pressed="⟦p.pressed⟧" data-testid="⟦p.testid⟧" data-status="⟦p.status⟧" class="rise btn" style="--d:⟦p.d⟧;'
FAMILIES["cab-venue-tile"] = {
    "base": 151,
    "props": "{ live: boolean; waiting: boolean; add: boolean; d: number; testid: string; status: string; pressed: boolean; onOpen: () => void; name: string; meta: string }",
    "sub": [
        (r'^[\s\S]*?(<span class="rise btn" style="--d:1;[\s\S]*?</span></span></span>)(<span class="rise btn" style="--d:2;[\s\S]*?</span></span></span>)(<span class="rise btn" style="--d:3;[\s\S]*?</span></span>)</div>[\s\S]*$',
         _venue_tile),
        (r'<span class="rise btn" style="--d:[123];', _VT_OPEN),
        (r'(color:#fff;">)Kalinda Café(</span>)', r'\1⟦p.name⟧\2'),
        (r'(color:rgba\(255,255,255,\.85\);">)2 offers live(</span>)', r'\1⟦p.meta⟧\2'),
        (r'(color:#2a2926;">)Lemoni bar(</span>)', r'\1⟦p.name⟧\2'),
        (r'(color:#c2613f;">)waiting for the letter(</span>)', r'\1⟦p.meta⟧\2'),
        (r'(color:#2a2926;">)Add a venue(</span>)', r'\1⟦p.name⟧\2'),
    ],
}

_CAB_RAIL = [
    (r'<span class="btn kcta"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onNew⟧" data-testid="cab-rail-new" class="btn kcta"'),
    (r'</svg>New offer</span>', '</svg>⟦p.newText⟧</span>'),
    (r'aria-label="New offer"', 'aria-label="⟦p.newText⟧"'),
    (r'<span class="btn"( aria-label="Venues")? style="([^"]*?)background:#f0d9cd"',
     r'<span role="link" tabIndex="⟦0⟧" onClick="⟦p.onVenues⟧" aria-current="page" data-testid="cab-rail-venues" class="btn" aria-label="⟦p.venuesText⟧" style="\2background:#f0d9cd"'),
    (r'</svg>Venues</span>', '</svg>⟦p.venuesText⟧</span>'),
    (r'<span class="btn"( aria-label="Offers")? style="([^"]*)">(<svg(?:(?!</svg>)[\s\S])*?M8 12H40[\s\S]*?</svg>)(Offers)?</span>',
     lambda m: '<span role="link" tabIndex="⟦0⟧" onClick="⟦p.onOffers⟧" data-testid="cab-rail-offers" class="btn" aria-label="⟦p.offersText⟧" style="' + m[2] + '">' + m[3] + ("⟦p.offersText⟧" if m[4] else "") + "</span>"),
    (r'<span class="btn"( aria-label="Account")? style="([^"]*)">(<svg(?:(?!</svg>)[\s\S])*?cx="24" cy="16"[\s\S]*?</svg>)(Account)?</span>',
     lambda m: '⟪account⟫<span role="link" tabIndex="⟦0⟧" onClick="⟦p.onAccount⟧" data-testid="cab-rail-account" class="btn" aria-label="⟦p.accountText⟧" style="' + m[2] + '">' + m[3] + ("⟦p.accountText⟧" if m[4] else "") + "</span>⟪/⟫"),
    (r'>sosed · venues<', '>⟦p.word⟧<'),
]

FAMILIES["cab-venues"] = {
    "base": 151,
    "widths": _WIDTHS,
    "whole": True,
    "width_skip": {"tablet": {4, 5}, "laptop": {4, 5}},
    "width_sub": {"tablet": [r for r in _CAB_RAIL if ">New offer<" not in r[0] and "Venues<" not in r[0] and "sosed · venues" not in r[0]], "laptop": [r for r in _CAB_RAIL if "aria-label=\"New offer\"" != r[0]]},
    "props": "{ list: ReactNode; listLabel: string; error: ReactNode; pane: ReactNode; note: string; venuesText: string; onVenues: () => void; offersText: string; onOffers: () => void; "
             "newText: string; onNew: () => void; account: boolean; accountText: string; onAccount: () => void; word: string }",
    "sub": [*_FRAME, _HELP,
        (r'<span style="(flex:1;height:38px;[^"]*?background:#fffdf9;[^"]*)">(<svg[\s\S]*?</svg>)Venues</span>',
         r'<span role="tab" aria-selected="⟦true⟧" data-testid="cab-tab-venues" style="\1">\2⟦p.venuesText⟧</span>'),
        (r'<span style="(flex:1;height:38px;[^"]*)">(<svg[\s\S]*?</svg>)Offers</span>',
         r'<span role="tab" aria-selected="⟦false⟧" tabIndex="⟦0⟧" onClick="⟦p.onOffers⟧" data-testid="cab-tab-offers" class="btn" style="\1">\2⟦p.offersText⟧</span>'),
        (r'(<div) (style="display:grid;grid-template-columns:repeat\(\d,1fr\);gap:10px">)<span class="rise btn" style="--d:1;[\s\S]*?Add a venue</span></span></div>',
         r'\1 role="list" aria-label="⟦p.listLabel⟧" data-testid="cab-grid" \2⟦p.list⟧</div>⟦p.error⟧⟦p.pane⟧'),
        (r'(color:#2a2926;">)Each venue is checked by a letter to its address(</span>)', r'\1⟦p.note⟧\2'),
        (r'<div class="rise btn" (style="--d:4;display:flex;align-items:center;gap:14px;min-height:56px;)', r'<div class="rise" \1'),
    ],
}

# Screen 152 `cab-add-venue`: a new venue's name and address, then the letter with the code. The archive's type chips
# (café, bar, …) and «Business licence» have no field on the node (relay: POST /adv/venues takes name, address, place), so
# the chips' row holds the circle's radius the node does take (RADII), and the licence tile stays in the markup behind
# ⟪licence⟫ until the node has it. The point the node needs to publish an offer is the archive's address field once more
# (brief 08.11, BACKEND_GAPS). «Continue» adds the venue; the letter is ordered on 151's card.
def _chips_row(m) -> str:
    return '<div role="radiogroup" aria-label="⟦p.radiusLabel⟧" ' + m[1] + '>⟦p.chips⟧</div>'


_FIELD_IN = ('<input type="text" autoComplete="{ac}" value="⟦p.{v}⟧" onChange="⟦p.on{V}⟧" aria-label="⟦p.{v}Label⟧" data-testid="{tid}" '
             'style="flex:1;min-width:0;padding:0;border:0;outline:0;background:transparent;\\2"/>')


def _fields(m) -> str:
    def one(v: str, tid: str, ac: str, d: int) -> str:
        return (f'<div class="rise" style="--d:{d}"><div style="margin:0 4px 6px"><span style="{m[1]}">⟦p.{v}Label⟧</span></div>'
                f'<div style="{m[2]}">' + _FIELD_IN.format(ac=ac, v=v, V=v[0].upper() + v[1:], tid=tid).replace("\\2", m[3]) + '</div></div>')
    return one("name", "venue-name-input", "organization", 1) + one("address", "venue-address", "street-address", 2) + one("point", "venue-point", "off", 2)


_CAB_BACK = (r'<span class="btn" style="width:48px', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" data-testid="cab-back" class="btn" style="width:48px')

FAMILIES["cab-add-venue"] = {
    "base": 152,
    "widths": _WIDTHS,
    "whole": True,
    # the back button first: the rail's Offers/Account rules would take it for a rail item (it is a bare btn with an svg)
    "width_sub": {"tablet": [_CAB_BACK, *[r for r in _CAB_RAIL if ">New offer<" not in r[0] and "Venues<" not in r[0] and "sosed · venues" not in r[0]]],
                  "laptop": [_CAB_BACK, *[r for r in _CAB_RAIL if "aria-label=\"New offer\"" != r[0]]]},
    "width_skip": {"tablet": {4}, "laptop": {4}},
    "props": "{ backLabel: string; onBack: () => void; title: string; nameLabel: string; name: string; onName: (e: ChangeEvent<HTMLInputElement>) => void; "
             "addressLabel: string; address: string; onAddress: (e: ChangeEvent<HTMLInputElement>) => void; pointLabel: string; point: string; "
             "onPoint: (e: ChangeEvent<HTMLInputElement>) => void; radiusLabel: string; chips: ReactNode; licence: boolean; error: ReactNode; note: string; "
             "goText: string; goOff: boolean; busy: boolean; onGo: () => void; venuesText: string; onVenues: () => void; offersText: string; onOffers: () => void; "
             "newText: string; onNew: () => void; account: boolean; accountText: string; onAccount: () => void; word: string }",
    "sub": [*_FRAME, _HELP,
        _CAB_BACK,
        (r'<p style="([^"]*)">Add a venue</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'<div class="rise" style="--d:1"><div style="margin:0 4px 6px"><span style="([^"]*)">Name</span></div><div style="([^"]*)"><span style="([^"]*)">Lemoni bar</span></div></div>'
         r'<div class="rise" style="--d:2"><div style="margin:0 4px 6px"><span style="[^"]*">Address</span></div><div style="[^"]*"><span style="[^"]*">Ermou 41, Limassol</span></div></div>',
         _fields),
        (r'<div class="rise" (style="--d:3;display:flex;flex-wrap:wrap;gap:6px")>[\s\S]*?other</span></div>', _chips_row),
        (r'<div class="rise btn" (style="--d:5;[\s\S]*?seen only by moderators</span></div><svg[\s\S]*?</svg></div>)', r'⟪licence⟫<div class="rise" \1⟪/⟫⟦p.error⟧'),
        (r'(<div class="rise" style="--d:4;[^"]*">)Then we post a letter with a code to this address\.(</div>)', r'\1⟦p.note⟧\2'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onGo⟧" aria-disabled="⟦p.goOff⟧" aria-busy="⟦p.busy⟧" data-testid="venue-add" class="cta rise btn"'),
        (r'</svg>Continue</span>', '</svg>⟦p.goText⟧</span>'),
    ],
}

# One radius chip of 152's row: the archive draws a light chip and a coral (chosen) one.
def _chip(m) -> str:
    return "<>⟪on⟫" + m[2] + "⟪/⟫⟪off⟫" + m[1] + "⟪/⟫</>"


FAMILIES["cab-chip"] = {
    "base": 152,
    "props": "{ on: boolean; off: boolean; testid: string; onPick: () => void; text: string }",
    "sub": [
        (r'^[\s\S]*?--d:3;display:flex;flex-wrap:wrap;gap:6px">(<span class="btn" style="[^"]*">café</span>)(<span class="btn" style="[^"]*">bar</span>)[\s\S]*$', _chip),
        (r'<span class="btn" style="', '<span role="radio" aria-checked="⟦p.on⟧" tabIndex="⟦0⟧" onClick="⟦p.onPick⟧" data-testid="⟦p.testid⟧" class="btn" style="'),
        (r'>(?:café|bar)</span>', '>⟦p.text⟧</span>'),
    ],
}

# Screen 154 `cab-verify`: the venue's letter. The steps done are coral with a tick (the address; the licence has no field on
# the node and stays behind ⟪licence⟫, BACKEND_GAPS 08.11); «Code from the envelope» is the node's 12 signs in the archive's
# three groups of four, one real input laid over them; «No letter came» orders the envelope again (POST …/envelope);
# «Confirm» sends the code (POST …/verify). With no envelope ordered yet the main button orders it.
def _code_group(m) -> str:
    return "<>⟪done⟫" + m[1] + "⟪/⟫⟪now⟫" + m[2] + "⟪/⟫⟪next⟫" + m[3] + "⟪/⟫</>"


FAMILIES["cab-code-group"] = {
    "base": 154,
    "props": "{ done: boolean; now: boolean; next: boolean; n: string; signs: string }",
    "sub": [
        (r'^[\s\S]*?repeat\(3,1fr\);gap:8px">(<span style="height:68px;[\s\S]*?</span></span>)(<span style="height:68px;[\s\S]*?</span></span>)(<span style="height:68px;[\s\S]*?</span></span>)</div>[\s\S]*$', _code_group),
        (r'(<span style="font:500 11px Golos Text;color:#6f685d">)[123](</span>)', r'\1⟦p.n⟧\2'),
        (r'(min-height:26px">)(?:4821)?(</span>)', r'\1⟦p.signs⟧\2'),
    ],
}

FAMILIES["cab-verify"] = {
    "base": 154,
    "widths": _WIDTHS,
    "whole": True,
    "width_sub": {"tablet": [_CAB_BACK, *[r for r in _CAB_RAIL if ">New offer<" not in r[0] and "Venues<" not in r[0] and "sosed · venues" not in r[0]]],
                  "laptop": [_CAB_BACK, *[r for r in _CAB_RAIL if "aria-label=\"New offer\"" != r[0]]]},
    "width_skip": {"tablet": {4}, "laptop": {4}},
    "props": "{ backLabel: string; onBack: () => void; title: string; venue: string; addressLabel: string; address: string; licence: boolean; "
             "codeLabel: string; groups: ReactNode; code: string; onCode: (e: ChangeEvent<HTMLInputElement>) => void; codeOff: boolean; invalid: boolean; "
             "error: ReactNode; days: string; againLabel: string; onAgain: () => void; goText: string; goOff: boolean; busy: boolean; onGo: () => void; "
             "venuesText: string; onVenues: () => void; offersText: string; onOffers: () => void; newText: string; onNew: () => void; "
             "account: boolean; accountText: string; onAccount: () => void; word: string }",
    "sub": [*_FRAME, _HELP,
        _CAB_BACK,
        (r'<p style="([^"]*)">Check by post</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'(color:#6f685d;">)Lemoni bar(</span>)', r'\1<span data-testid="verify-venue">⟦p.venue⟧</span>\2'),
        (r'(color:#fff;">)Address(</span>)', r'\1⟦p.addressLabel⟧\2'),
        (r'(color:rgba\(255,255,255,\.85\);">)Ermou 41, Limassol(</span>)', r'\1⟦p.address⟧\2'),
        (r'(<div class="rise" style="--d:2;display:flex;align-items:center;gap:12px;padding:12px 16px;[\s\S]*?checked 24 Oct</span></div><svg[\s\S]*?</svg></div>)', r'⟪licence⟫\1⟪/⟫'),
        (r'(margin:4px 4px 8px">)Code from the envelope(</span>)', r'\1⟦p.codeLabel⟧\2'),
        (r'<div class="rise" style="--d:2;display:grid;grid-template-columns:repeat\(3,1fr\);gap:8px">[\s\S]*?</span></span></div>',
         '<div class="rise" style="--d:2;position:relative;display:grid;grid-template-columns:repeat(3,1fr);gap:8px">⟦p.groups⟧'
         '<input type="text" inputMode="text" autoComplete="one-time-code" autoCapitalize="characters" spellCheck="⟦false⟧" maxLength="⟦14⟧" '
         'aria-label="⟦p.codeLabel⟧" value="⟦p.code⟧" onChange="⟦p.onCode⟧" disabled="⟦p.codeOff⟧" aria-invalid="⟦p.invalid⟧" data-testid="venue-code" '
         'style="position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;opacity:0;font-size:16px;cursor:text"/></div>⟦p.error⟧'),
        (r'<div class="rise btn" (style="--d:4;display:flex;align-items:center;gap:14px;min-height:56px;)', r'<div class="rise" \1'),
        (r'(color:#2a2926;">)The letter takes 3–5 days(</span>)', r'\1⟦p.days⟧\2'),
        (r'<span aria-label="No letter came" class="btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onAgain⟧" aria-label="⟦p.againLabel⟧" data-testid="venue-envelope" class="btn"'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onGo⟧" aria-disabled="⟦p.goOff⟧" aria-busy="⟦p.busy⟧" data-testid="venue-verify" class="cta rise btn"'),
        (r'</svg>Confirm</span>', '</svg>⟦p.goText⟧</span>'),
    ],
}

# Screen 155 `cab-new-offer`: the live preview over the form. The archive's kind/for/when chips are the cab-chip of 152 (the
# same style in the archive); kind fills the node's discount_value, for and when its conditions. The node also needs the
# venue (when there are several), the discount's last day, and takes a promo code and a link: none drawn, they come in
# ⟦p.extra⟧ under the chips (BACKEND_GAPS 08.11). «A person checks each offer» is the model's check here (p.note).
def _row(label: str, d: str, slot: str):
    return (r'(<span style="font:700 11\.5px Golos Text;[^"]*">)' + label + r'(</span>)<div class="rise" (style="--d:' + d + r';display:flex;flex-wrap:wrap;gap:6px")>[\s\S]*?</span></div>',
            r'\1⟦p.' + slot + r'Label⟧\2<div role="radiogroup" aria-label="⟦p.' + slot + r'Label⟧" class="rise" \3>⟦p.' + slot + r's⟧</div>')


_OFFER_LINK = [
    (r'<div class="rise btn" (style="--d:6;)', '<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onMore⟧" aria-expanded="⟦p.more⟧" data-testid="offer-more" class="rise btn" \\1'),
    (r'(color:#2a2926;">)kalinda\.cy(</span>)', r'\1⟦p.linkTitle⟧\2'),
    (r'(color:#6f685d;">)optional link(</span>)', r'\1⟦p.linkMeta⟧\2'),
]
FAMILIES["cab-new-offer"] = {
    "base": 155,
    "widths": _WIDTHS,
    "whole": True,
    "width_sub": {"tablet": [_CAB_BACK, *[r for r in _CAB_RAIL if ">New offer<" not in r[0] and "Venues<" not in r[0] and "sosed · venues" not in r[0]], *_OFFER_LINK],
                  "laptop": [_CAB_BACK, *[r for r in _CAB_RAIL if "aria-label=\"New offer\"" != r[0]], *_OFFER_LINK]},
    "width_skip": {"tablet": {4}, "laptop": {4}},
    "props": "{ backLabel: string; onBack: () => void; title: string; venue: string; previewLabel: string; cardVenue: string; cardFrom: string; "
             "cardText: string; cardWhen: string; cardEnds: string; textLabel: string; text: string; onText: (e: ChangeEvent<HTMLTextAreaElement>) => void; "
             "left: string; kindLabel: string; kinds: ReactNode; forLabel: string; fors: ReactNode; whenLabel: string; whens: ReactNode; extra: ReactNode; "
             "more: boolean; onMore: () => void; linkTitle: string; linkMeta: string; "
             "error: ReactNode; note: string; goText: string; goOff: boolean; busy: boolean; onGo: () => void; "
             "venuesText: string; onVenues: () => void; offersText: string; onOffers: () => void; newText: string; onNew: () => void; "
             "account: boolean; accountText: string; onAccount: () => void; word: string }",
    "sub": [*_FRAME, _HELP,
        _CAB_BACK,
        (r'<p style="([^"]*)">New offer</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'(color:#6f685d;">)Kalinda Café(</span>)', r'\1⟦p.venue⟧\2'),
        (r'(color:#6f685d;">)Live preview · how neighbours see it(</span>)', r'\1⟦p.previewLabel⟧\2'),
        (r'<section class="rise"', '<section data-testid="offer-preview-card" class="rise"'),
        (r'(color:#2a2926;">)Kalinda Café · 200 m(</span>)', r'\1⟦p.cardVenue⟧\2'),
        (r'(color:#6f685d;">)from the venue(</span>)', r'\1⟦p.cardFrom⟧\2'),
        (r'(margin:10px 0 0">)−15% for two on coffee and cake(</p>)', r'\1⟦p.cardText⟧\2'),
        (r'(margin-top:8px">)Weekdays 14:00–18:00(</span>)', r'\1⟦p.cardWhen⟧\2'),
        (r'(color:#6f685d;">)ends in 2 h(</span>)', r'\1⟦p.cardEnds⟧\2'),
        (r'(color:#6f685d;">)Offer(</span>)', r'\1⟦p.textLabel⟧\2'),
        (r'<p style="margin:0;(font:500 19px/1\.22 \'Source Serif 4\',serif;color:#2a2926;letter-spacing:-\.005em;)">−15% for two on coffee and cake</p><span class="caret"[^>]*></span>',
         '<textarea rows="⟦2⟧" maxLength="⟦128⟧" value="⟦p.text⟧" onChange="⟦p.onText⟧" aria-label="⟦p.textLabel⟧" data-testid="offer-text" '
         'style="display:block;width:100%;margin:0;padding:0;border:0;outline:0;resize:none;background:transparent;\\1"/>'),
        (r'(color:#6f685d;">)31 / 60(</span>)', r'\1<span data-testid="offer-left">⟦p.left⟧</span>\2'),
        _row("kind", "3", "kind"),
        _row("for", "4", "for"),
        _row("when", "5", "when"),
        (r'(<div style="margin-top:auto;display:flex;flex-direction:column;gap:10px">)', r'⟦p.extra⟧⟦p.error⟧\1'),
        (r'(color:#6f685d">)A person checks each offer, usually within an hour\.(</div>)', r'\1⟦p.note⟧\2'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onGo⟧" aria-disabled="⟦p.goOff⟧" aria-busy="⟦p.busy⟧" data-testid="offer-publish" class="cta rise btn"'),
        (r'</svg>Send for check</span>', '</svg>⟦p.goText⟧</span>'),
    ],
}

# Screen 156 `cab-offers`: the offers as tiles — live (coral, its visits), in check, stopped (the reason in coral), «New
# offer» last. The node knows active and expired only (no «in check»: the model checks at publishing; no «used in N phrases»:
# it counts the link's visits), so ⟪check⟫ waits and expired is the stopped tile (BACKEND_GAPS 08.11). The archive keeps
# «Venues» lit in the rail here too; the look is kept, the rail item is not marked as the current page.
def _offer_tile(m) -> str:
    return "<>⟪live⟫" + m[1] + "⟪/⟫⟪check⟫" + m[2] + "⟪/⟫⟪stopped⟫" + m[3] + "⟪/⟫⟪add⟫" + m[4] + "⟪/⟫</>"


FAMILIES["cab-offer-tile"] = {
    "base": 156,
    "props": "{ live: boolean; check: boolean; stopped: boolean; add: boolean; d: number; testid: string; status: string; pressed: boolean; onOpen: () => void; name: string; meta: string }",
    "sub": [
        (r'^[\s\S]*?(<span class="rise btn" style="--d:1;[\s\S]*?</span></span></span>)(<span class="rise btn" style="--d:2;[\s\S]*?</span></span></span>)'
         r'(<span class="rise btn" style="--d:3;[\s\S]*?</span></span></span>)(<span class="rise btn" style="--d:4;[\s\S]*?</span></span>)</div>[\s\S]*$', _offer_tile),
        (r'<span class="rise btn" style="--d:[1234];', _VT_OPEN),
        (r'(color:#fff;">)−15% for two(</span>)', r'\1⟦p.name⟧\2'),
        (r'(color:rgba\(255,255,255,\.85\);">)live · used in 34 phrases(</span>)', r'\1⟦p.meta⟧\2'),
        (r'(color:#2a2926;">)Second lemonade free(</span>)', r'\1⟦p.name⟧\2'),
        (r'(color:#6f685d;">)in check · usually 1 h(</span>)', r'\1⟦p.meta⟧\2'),
        (r'(color:#2a2926;">)Happy hour 2 for 1(</span>)', r'\1⟦p.name⟧\2'),
        (r'(color:#c2613f;">)stopped: alcohol offers aren’t allowed(</span>)', r'\1⟦p.meta⟧\2'),
        (r'(color:#2a2926;">)New offer(</span>)', r'\1⟦p.name⟧\2'),
    ],
}

_CAB_RAIL_OFFERS = [(a, b.replace(' aria-current="page"', '')) if isinstance(b, str) else (a, b) for a, b in _CAB_RAIL]

FAMILIES["cab-offers"] = {
    "base": 156,
    "widths": _WIDTHS,
    "whole": True,
    "width_skip": {"tablet": {4, 5}, "laptop": {4, 5}},
    "width_sub": {"tablet": [r for r in _CAB_RAIL_OFFERS if ">New offer<" not in r[0] and "Venues<" not in r[0] and "sosed · venues" not in r[0]],
                  "laptop": [r for r in _CAB_RAIL_OFFERS if "aria-label=\"New offer\"" != r[0]]},
    "props": "{ list: ReactNode; listLabel: string; error: ReactNode; pane: ReactNode; venuesText: string; onVenues: () => void; offersText: string; onOffers: () => void; "
             "newText: string; onNew: () => void; account: boolean; accountText: string; onAccount: () => void; word: string }",
    "sub": [*_FRAME, _HELP,
        (r'<span style="(flex:1;height:38px;[^"]*)">(<svg[\s\S]*?</svg>)Venues</span>',
         r'<span role="tab" aria-selected="⟦false⟧" tabIndex="⟦0⟧" onClick="⟦p.onVenues⟧" data-testid="cab-tab-venues" class="btn" style="\1">\2⟦p.venuesText⟧</span>'),
        (r'<span style="(flex:1;height:38px;[^"]*?background:#fffdf9;[^"]*)">(<svg[\s\S]*?</svg>)Offers</span>',
         r'<span role="tab" aria-selected="⟦true⟧" data-testid="cab-tab-offers" style="\1">\2⟦p.offersText⟧</span>'),
        (r'(<div) (style="[^"]*grid-template-columns:repeat\(\d,1fr\);[^"]*">)<span class="rise btn" style="--d:1;[\s\S]*?New offer</span></span></div>',
         r'\1 role="list" aria-label="⟦p.listLabel⟧" data-testid="cab-grid" \2⟦p.list⟧</div>⟦p.error⟧⟦p.pane⟧'),
    ],
}

# Screen 157 `cab-offer-stats`: one offer's numbers. The node counts the link's visits (redirect_hits, a bare counter:
# relay/node/src/routes/offer_links.ts) and the complaints; it has no phrase or talk counts per offer, no days, no stop and
# no edit (BACKEND_GAPS 08.11). So the three tiles are visits, complaints and the circle; the 7 days' bars, «Stop» and
# «Edit» stay behind their flags; the archive's «Visits aren't tracked» would be false here and is the node's own note.
FAMILIES["cab-offer-stats"] = {
    "base": 157,
    "widths": _WIDTHS,
    "whole": True,
    "width_sub": {"tablet": [_CAB_BACK, *[r for r in _CAB_RAIL_OFFERS if ">New offer<" not in r[0] and "Venues<" not in r[0] and "sosed · venues" not in r[0]]],
                  "laptop": [_CAB_BACK, *[r for r in _CAB_RAIL_OFFERS if "aria-label=\"New offer\"" != r[0]]]},
    "width_skip": {"tablet": {4}, "laptop": {4}},
    "props": "{ backLabel: string; onBack: () => void; title: string; venue: string; aNum: string; aText: string; bNum: string; bText: string; "
             "cNum: string; cText: string; days: boolean; note: string; extra: ReactNode; "
             "venuesText: string; onVenues: () => void; offersText: string; onOffers: () => void; newText: string; onNew: () => void; "
             "account: boolean; accountText: string; onAccount: () => void; word: string }",
    "sub": [*_FRAME, _HELP,
        _CAB_BACK,
        (r'<p style="([^"]*)">−15% for two</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'(color:#6f685d;">)Kalinda Café · offer(</span>)', r'\1⟦p.venue⟧\2'),
        (r'(letter-spacing:-\.005em;">)42(</p>)', r'\1<span data-testid="stat-a">⟦p.aNum⟧</span>\2'),
        (r'(color:#6f685d;">)phrases(</span>)', r'\1⟦p.aText⟧\2'),
        (r'(letter-spacing:-\.005em;">)31(</p>)', r'\1<span data-testid="stat-b">⟦p.bNum⟧</span>\2'),
        (r'(color:#6f685d;">)talks(</span>)', r'\1⟦p.bText⟧\2'),
        (r'(letter-spacing:-\.005em;">)1 km(</p>)', r'\1⟦p.cNum⟧\2'),
        (r'(color:#6f685d;">)radius(</span>)', r'\1⟦p.cText⟧\2'),
        (r'(<div class="rise" style="--d:4;[^"]*">\s*<span style="[^"]*">Phrases with this offer · last 7 days</span>[\s\S]*?</div></div></div>)', r'⟪days⟫\1⟪/⟫'),
        (r'(color:#6f685d">)We count phrases and talks, never who\. Visits aren’t tracked\.(</div>)', r'\1⟦p.note⟧\2⟦p.extra⟧'),
        (r'<span class="btn" style="flex:1;height:56px;[\s\S]*?Stop</span>', ''),
        (r'<span class="cta rise btn"[\s\S]*?Edit</span>', ''),
    ],
}

# Screen 159 `cab-account`: the advertiser's e-mail (GET /adv/me; shown, not a button), the venues (to 151), the language
# (the next of the app's languages, as the splash keeps it), «Sign out» (POST /adv/sign-out). The node has no terms for
# venues and no account deletion (BACKEND_GAPS 08.11): those two tiles are not drawn, rather than drawn dead.
def _tile_open(text: str, attrs: str):
    return (r'<div class="rise btn" (style="[^"]*">(?:(?!<div class="rise)[\s\S])*?>' + text + r'<)', '<div ' + attrs + r' class="rise btn" \1')


FAMILIES["cab-account"] = {
    "base": 159,
    "widths": _WIDTHS,
    "whole": True,
    "width_sub": {"tablet": [_CAB_BACK, *[r for r in _CAB_RAIL_OFFERS if ">New offer<" not in r[0] and "Venues<" not in r[0] and "sosed · venues" not in r[0]]],
                  "laptop": [_CAB_BACK, *[r for r in _CAB_RAIL_OFFERS if "aria-label=\"New offer\"" != r[0]]]},
    "width_skip": {"tablet": {4}, "laptop": {4}},
    "props": "{ backLabel: string; onBack: () => void; title: string; email: string; how: string; venuesLine: string; langLabel: string; lang: string; onLang: () => void; "
             "outText: string; onOut: () => void; busy: boolean; error: ReactNode; "
             "venuesText: string; onVenues: () => void; offersText: string; onOffers: () => void; newText: string; onNew: () => void; "
             "account: boolean; accountText: string; onAccount: () => void; word: string }",
    "sub": [*_FRAME, _HELP,
        _CAB_BACK,
        (r'<p style="([^"]*)">Account</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'<div class="rise btn" (style="[^"]*">(?:(?!<div class="rise)[\s\S])*?>kalinda\.cafe@gmail\.com<)', r'<div data-testid="account-email" class="rise" \1'),
        (r'>kalinda\.cafe@gmail\.com<', '>⟦p.email⟧<'),
        (r'>sign-in by link<', '>⟦p.how⟧<'),
        _tile_open("2 venues", 'role="link" tabIndex="⟦0⟧" onClick="⟦p.onVenues⟧" data-testid="account-venues"'),
        (r'>2 venues<', '>⟦p.venuesLine⟧<'),
        (r'<div class="rise btn" style="[^"]*">(?:(?!<div class="rise)[\s\S])*?>Terms for venues</span></div><svg[\s\S]*?</svg></div>', ''),
        _tile_open("Language", 'role="button" tabIndex="⟦0⟧" onClick="⟦p.onLang⟧" data-testid="account-lang"'),
        (r'>Language<', '>⟦p.langLabel⟧<'),
        (r'>English<', '>⟦p.lang⟧<'),
        _tile_open("Sign out", 'role="button" tabIndex="⟦0⟧" onClick="⟦p.onOut⟧" aria-busy="⟦p.busy⟧" data-testid="account-out"'),
        (r'>Sign out<', '>⟦p.outText⟧<'),
        (r'<div class="rise btn" style="[^"]*">(?:(?!<div class="rise)[\s\S])*?>offers stop, venues are removed</span></div></div>', '⟦p.error⟧'),
    ],
}

# Screen 158 `cab-offer-stopped`: on the node an offer stops when complaints from three people hide it (status
# «hidden», relay/node/src/routes/offer_complaints.ts AUTOHIDE_COMPLAINTS); the archive's moderator reason is the node's
# own line. «Change» opens a new offer (POST /adv/offers); «Delete» and «Rules for offers» have nothing on the node
# (BACKEND_GAPS 08.11) and are not drawn.
FAMILIES["cab-offer-stopped"] = {
    "base": 158,
    "widths": _WIDTHS,
    "whole": True,
    "width_sub": {"tablet": [_CAB_BACK, *[r for r in _CAB_RAIL_OFFERS if ">New offer<" not in r[0] and "Venues<" not in r[0] and "sosed · venues" not in r[0]]],
                  "laptop": [_CAB_BACK, *[r for r in _CAB_RAIL_OFFERS if "aria-label=\"New offer\"" != r[0]]]},
    "width_skip": {"tablet": {4}, "laptop": {4}},
    "props": "{ backLabel: string; onBack: () => void; title: string; venue: string; offer: string; terms: string; why: string; whyText: string; "
             "changeText: string; onChange: () => void; extra: ReactNode; "
             "venuesText: string; onVenues: () => void; offersText: string; onOffers: () => void; newText: string; onNew: () => void; "
             "account: boolean; accountText: string; onAccount: () => void; word: string }",
    "sub": [*_FRAME, _HELP,
        _CAB_BACK,
        (r'<p style="([^"]*)">Offer stopped</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'(color:#6f685d;">)Lemoni bar(</span>)', r'\1⟦p.venue⟧\2'),
        (r'(opacity:\.55">)Happy hour 2 for 1(</p>)', r'\1⟦p.offer⟧\2'),
        (r'(margin-top:6px">)Lemoni bar · daily 18–20(</span>)', r'\1⟦p.terms⟧\2'),
        (r'(color:#2a2926;">)Stopped by a moderator(</span>)', r'\1<span data-testid="stopped-why">⟦p.why⟧</span>\2'),
        (r'(line-height:1\.45">)Offers on alcohol aren’t allowed — people from 13 use sosed\. Change the offer and send it again\.(</span></div>)', r'\1⟦p.whyText⟧\2⟦p.extra⟧'),
        (r'<div class="rise btn" style="[^"]*">(?:(?!<div class="rise)[\s\S])*?>Rules for offers</span></div><svg[\s\S]*?</svg></div>', ''),
        (r'<span class="btn" style="flex:1;height:56px;[\s\S]*?Delete</span>', ''),
        (r'<span class="cta rise btn" (style="[^"]*">[\s\S]*?)Change</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onChange⟧" data-testid="offer-change" class="cta rise btn" \1⟦p.changeText⟧</span>'),
    ],
}

# Screen 153 `cab-place-qr`: a proved venue's place code. The QR is the place QR the app already makes (depth/core/
# place_qr.ts qrLink: the cell rides in the fragment, the node never sees it), at the venue's point and circle. The two
# tiles say where it opens and that nobody counts; «PNG» saves the code, «Poster PDF» has no maker yet and is the
# link's sharing instead (BACKEND_GAPS 08.11).
FAMILIES["cab-place-qr"] = {
    "base": 153,
    "widths": _WIDTHS,
    "whole": True,
    "width_sub": {"tablet": [_CAB_BACK, *[r for r in _CAB_RAIL if ">New offer<" not in r[0] and "Venues<" not in r[0] and "sosed · venues" not in r[0]]],
                  "laptop": [_CAB_BACK, *[r for r in _CAB_RAIL if "aria-label=\"New offer\"" != r[0]]]},
    "width_skip": {"tablet": {4}, "laptop": {4}},
    "props": "{ backLabel: string; onBack: () => void; title: string; venue: string; tagline: string; qr: ReactNode; camera: string; "
             "where: string; whereMeta: string; nobody: string; nobodyMeta: string; pngText: string; onPng: () => void; shareText: string; onShare: () => void; said: ReactNode; "
             "venuesText: string; onVenues: () => void; offersText: string; onOffers: () => void; newText: string; onNew: () => void; "
             "account: boolean; accountText: string; onAccount: () => void; word: string }",
    "sub": [*_FRAME, _HELP,
        _CAB_BACK,
        (r'<p style="([^"]*)">Place code</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'(color:#6f685d;">)Kalinda Café(</span>)', r'\1⟦p.venue⟧\2'),
        (r'(letter-spacing:-\.005em;">)Kalinda Café(</p>)', r'\1⟦p.venue⟧\2'),
        (r'(color:#6f685d;">)See who’s around — say hi, play tavli(</span>)', r'\1⟦p.tagline⟧\2'),
        (r'<svg width="200" height="200" viewBox="0 0 200 200"[\s\S]*?</svg>', '⟦p.qr⟧'),
        (r'(color:#6f685d;">)Point your camera\. Opens in the browser\.(</span>)', r'\1⟦p.camera⟧\2'),
        (r'<div class="rise btn" (style="--d:2;[^"]*">)', r'<div class="rise" \1'),
        (r'(color:#2a2926;">)Opens at Ermou 41(</span>)', r'\1⟦p.where⟧\2'),
        (r'(color:#6f685d;">)radius 300 m · only this venue’s spot(</span></div>)<svg[\s\S]*?</svg>', r'\1⟦p.whereMeta⟧\2'),
        (r'<div class="rise btn" (style="--d:3;[^"]*">)', r'<div class="rise" \1'),
        (r'(color:#2a2926;">)Nobody sees who scanned(</span>)', r'\1⟦p.nobody⟧\2'),
        (r'(color:#6f685d;">)we count scans, not people(</span></div></div></div>)', r'\1⟦p.nobodyMeta⟧\2⟦p.said⟧'),
        (r'<span class="btn" (style="flex:1;height:56px;[^"]*">[\s\S]*?)PNG</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onPng⟧" data-testid="qr-png" class="btn" \1⟦p.pngText⟧</span>'),
        (r'<span class="cta rise btn" (style="[^"]*">[\s\S]*?)Poster PDF</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onShare⟧" data-testid="qr-share" class="cta rise btn" \1⟦p.shareText⟧</span>'),
    ],
}

# Screen 11 `arrival-1`: the code the other device shows. The archive's three boxes of three are the node's nine characters
# (depth/core/transfer.ts: 32 signs, letters among them), so the archive's digit pad cannot type them: the pad is not
# drawn and one real field lies over the boxes, the device's own keyboard (BACKEND_GAPS 08.11). The archive's spacer by the
# steps stays; the archive's own back key leads out.
# «Or point this device's camera at its QR» — the app has no QR for a move: the quiet line is our own.
_BOX = r'<span style="(flex:1;height:68px;[^"]*)">((?:<span style="[^"]*">[^<]*</span>){3})</span>'


def _boxes(m):
    looks = re.findall(_BOX, m[0])
    if len(looks) != 3:
        raise SystemExit("enter: arrival-1 no longer draws three boxes of three")
    sign = re.search(r'<span style="([^"]*)">', looks[0][1])[1]
    out = []
    for g in range(3):
        chars = "".join(f'<span style="{sign}">⟦p.chars[{g * 3 + k}]⟧</span>' for k in range(3))
        out.append(f'⟪done[{g}]⟫<span style="{looks[0][0]}">{chars}</span>⟪/⟫'
                   f'⟪now[{g}]⟫<span style="{looks[1][0]}">{chars}</span>⟪/⟫'
                   f'⟪next[{g}]⟫<span style="{looks[2][0]}">{chars}</span>⟪/⟫')
    field = ('<input type="text" autoCapitalize="characters" autoComplete="off" spellCheck="⟦false⟧" aria-label="⟦p.codeLabel⟧" value="⟦p.code⟧" '
             'onChange="⟦p.onCode⟧" onPaste="⟦p.onPaste⟧" ref="⟦p.inputRef⟧" disabled="⟦p.codeOff⟧" aria-invalid="⟦p.invalid⟧" data-testid="arrive-code" '
             'style="position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;opacity:0;cursor:text"/>')
    return f'<div style="position:relative;display:flex;gap:10px;margin-top:10px">{"".join(out)}{field}</div>⟦p.error⟧'


FAMILIES["arrival-code"] = {
    "base": 11,
    "widths": _WIDTHS,
    "width_sub": {w: [*_CARD, _TAGLINE] for w in _WIDTHS},
    "props": "{ card: " + _CARD_T + "; backLabel: string; onBack: () => void; title: string; sub: string; chars: string[]; done: boolean[]; now: boolean[]; next: boolean[]; "
             "codeLabel: string; code: string; onCode: (e: ChangeEvent<HTMLInputElement>) => void; onPaste: (e: import(\"react\").ClipboardEvent<HTMLInputElement>) => void; "
             "inputRef?: (el: HTMLInputElement | null) => void; codeOff: boolean; invalid: boolean; error: ReactNode; tile: string; quiet: string; busy: ReactNode }",
    "sub": [*_FRAME,
        (r'<span class="btn" style="width:46px', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" data-testid="arrive-back" class="btn" style="width:46px'),
        (r'<p style="([^"]*)">Move sosed here</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        _SUB,
        (r'<div style="display:flex;gap:10px;margin-top:10px">(?:' + _BOX + r'){3}</div>', _boxes),
        _TILE,
        (r'<div class="kpad" style="[^"]*">(?:(?!</div>)[\s\S])*</div>', '⟦p.busy⟧'),
    ],
}

# Screen 12 `arrival-2`: the check both devices show. The archive draws four pictures; the node gives four check signs
# (depth/core/transfer.ts, into.arrival.check), so each of the archive's four tiles holds one sign in the archive's title
# face instead of a picture (BACKEND_GAPS 08.11). Waiting line, the bar, the hint tile, the «don't match» line and «cancel
# move» are the archive's own; cancel goes back, as the back key does.
_PIC = r'(<span class="rise" style="--d:(\d);aspect-ratio:1;[^"]*">)<svg[\s\S]*?</svg>(</span>)'


def _pics(m):
    tiles = re.findall(_PIC, m[0])
    if len(tiles) != 4:
        raise SystemExit("enter: arrival-2 no longer draws four pictures")
    sign = "font:600 34px/1 'Source Serif 4',serif;color:#2a2926"
    return m[1] + "".join(f'{a}<span data-testid="arrive-check-sign" style="{sign}">⟦p.check[{d}]⟧</span>{z}' for a, d, z in tiles) + "</div>"


FAMILIES["arrival-check"] = {
    "base": 12,
    "widths": _WIDTHS,
    "width_sub": {w: [*_CARD, _TAGLINE] for w in _WIDTHS},
    "props": "{ card: " + _CARD_T + "; backLabel: string; onBack: () => void; title: string; sub: string; check: string[]; "
             "waiting: string; tile: string; quiet: string; mismatch: string; cancelText: string; onCancel: () => void; error: ReactNode }",
    "sub": [*_FRAME,
        (r'<span class="btn" style="width:46px', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" data-testid="arrive-back" class="btn" style="width:46px'),
        (r'<p style="([^"]*)">Check both screens</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        _SUB,
        (r'(<div style="display:grid;grid-template-columns:repeat\(4,1fr\)[^"]*">)((?:' + _PIC.replace('(\\d)', '\\d') + r'){4})</div>', _pics),
        (r'(<span style="font:600 14px/1\.25 Golos Text,serif;color:[^"]*">)Waiting for your other device…(</span>)', r'<span role="status" data-testid="arrive-check">\1⟦p.waiting⟧\2</span>'),
        _TILE,
        (r'(<div style="text-align:center;font:500 13px/1\.5 Golos Text;[^"]*)(">)Pictures don’t match\?<br>[^<]*(</div>)', r'\1;white-space:pre-line\2⟦p.mismatch⟧\3⟦p.error⟧'),
        (r'<span class="btn" (style="height:58px;[^"]*">[\s\S]*?)Cancel move</span>', r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onCancel⟧" data-testid="arrive-cancel" class="btn" \1⟦p.cancelText⟧</span>'),
    ],
}

# Screen 13 `arrival-3`: the first PIN on the device the identity arrived at, then its repeat in the same row (register-2's
# parts: the six places over one field, the pad, the eye). After «it is me» there is no way back: the archive's back key is
# not drawn, its gap keeps the dots in the middle, as on 05. The steps are the move's three: code, check, PIN.
FAMILIES["arrival-pin"] = {
    "base": 13,
    "widths": _WIDTHS,
    "width_sub": {w: [*_CARD, _TAGLINE] for w in _WIDTHS},
    "props": "{ " + _STEP_PROPS + "; " + _FIELD_PROPS + "; note: ReactNode; tile: string; quiet: string; "
             + _KEY_PROPS + "; showPad: boolean; eyeLabel: string; shown: boolean; onEye: () => void; retry: ReactNode }",
    "sub": [*_FRAME,
            (r'<span class="btn" style="width:46px[^"]*"><svg[\s\S]*?</svg></span>', '<span style="width:46px"></span>'),
            _STEPS(3),
            (r'<p style="([^"]*)">PIN for this device</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
            _SUB, _cells(_RING, "arrive-pin", tail="⟦p.note⟧"), _TILE, _DIGIT_KEYS, _BACK_KEY_SVG, _EYE, _KPAD],
}

# Screen 21 `wizard-5`: the place as the intro's fifth card. The archive's search pill holds the real field; its two tiles are
# the two nearest cities before a letter is typed, then the first two found (the picked one in the archive's lit look, the
# other in its unlit one); «How far» is screen 22's four chips (place_step_css lights one). «Use where I am now» is off (owner
# 02.11: the device is never asked for its place): its row, in the archive's look, takes the app's «a point from a map»
# instead, and the point's field opens under it (BACKEND_GAPS 08.11). Back steps to card 4, «Done» keeps the place.
_W5_TILE = r'<div class="rise btn" style="(--d:[23];[^"]*)">(<svg[\s\S]*?</svg>)<div><span style="([^"]*)">[^<]*</span><br><span style="([^"]*)">[^<]*</span></div></div>'


def _w5_tiles(m):
    tiles = re.findall(_W5_TILE, m[0])
    if len(tiles) != 2:
        raise SystemExit("enter: wizard-5 no longer draws two place tiles")
    out = []
    for i in range(2):
        for flag, (style, svg, a, b) in (("lit", tiles[0]), ("dim", tiles[1])):
            style = re.sub(r"--d:\d", f"--d:{2 + i}", style)
            out.append(f'⟪{flag}[{i}]⟫<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onCity({i})⟧" aria-pressed="⟦p.lit[{i}]⟧" data-testid="place-city" class="rise btn" style="{style}">'
                       f'{svg}<div><span style="{a}">⟦p.cities[{i}]?.name⟧</span><br><span style="{b}">⟦p.cities[{i}]?.sub⟧</span></div></div>⟪/⟫')
    return f'<div data-testid="place-found" style="display:flex;gap:10px">{"".join(out)}</div>'


FAMILIES["wizard-5"] = {
    "base": 21,
    "widths": _WIDTHS,
    "props": "{ title: string; sub: string; q: string; onQ: (e: ChangeEvent<HTMLInputElement>) => void; searchText: string; "
             "cities: ({ name: string; sub: string } | undefined)[]; lit: boolean[]; dim: boolean[]; onCity: (i: number) => () => void; "
             "pointText: string; pointOpen: boolean; onPoint: () => void; point: ReactNode; "
             "farText: string; step: number; steps: string[]; onStep: (i: number) => () => void; note: ReactNode; "
             "backLabel: string; onBack: () => void; hereText: string; onHere: () => void }",
    "sub": [*_FRAME,
        (r'^(<div class="scr" )', r'\1data-testid="intro-place" '),
        (r'<p style="([^"]*)">Where is your street\?</p>', r'<p role="heading" aria-level="⟦1⟧" style="\1">⟦p.title⟧</p>'),
        (r'(<span style="font:500 15px/1\.25 Golos Text,serif;color:#6f685d;display:block;margin-top:8px;line-height:1\.45)">You see phrases from around this place\.<br>Change it anytime\.</span>',
         r'\1;white-space:pre-line">⟦p.sub⟧</span>'),
        (r'<span style="(font:500 15\.5px Golos Text);color:#2a2926">Mol</span><i class="caret" style="[^"]*"></i>',
         r'<input value="⟦p.q⟧" onChange="⟦p.onQ⟧" placeholder="⟦p.searchText⟧" aria-label="⟦p.searchText⟧" autoComplete="off" data-testid="place-search" '
         r'style="flex:1;min-width:0;height:100%;padding:0;border:0;background:transparent;\1;color:#2a2926"/>'),
        (r'<div style="display:flex;gap:10px">(?:' + _W5_TILE + r'){2}</div>', _w5_tiles),
        (r'<div class="rise btn" (style="--d:4;[^"]*">)([\s\S]*?)Use where I am now(</span>[\s\S]*?</svg></div>)',
         r'<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onPoint⟧" aria-expanded="⟦p.pointOpen⟧" data-testid="place-coords" class="rise btn" \1\2⟦p.pointText⟧\3⟦p.point⟧'),
        (r'>How far<', '>⟦p.farText⟧<'),
        # three chips, as on screen 22 (audit F05): 1, 3, 10 km are RADII[1..3]; the 300 m chip only gives its look
        (r'<span class="btn" style="(flex:1;height:44px;[^"]*)">(300 m|1 km|3 km|10 km)</span>',
         lambda m: (lambda i, st: "" if i == 0 else f'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onStep({i})⟧" aria-pressed="⟦p.step === {i}⟧" '
                              f'data-on="⟦p.step === {i} ? \'\' : undefined⟧" data-testid="place-step" class="btn" style="{st}">⟦p.steps[{i}]⟧</span>')(
             ["300 m", "1 km", "3 km", "10 km"].index(m[2]), _unlit(m[1]))),
        (r'(<div style="margin-top:auto;text-align:center">)<span style="([^"]*)">Only the area is used, never your exact spot\.</span>', r'\1<span data-testid="place-note" style="\2">⟦p.note⟧</span>'),
        (r'<span class="btn" (style="width:58px;height:58px;border-radius:50%;)', r'<span role="button" tabIndex="⟦0⟧" aria-label="⟦p.backLabel⟧" onClick="⟦p.onBack⟧" data-testid="intro-back" class="btn" \1'),
        (r'<span class="cta rise btn"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onHere⟧" data-testid="place-here" class="cta rise btn"'),
        (r'</svg>Done</span>', '</svg>⟦p.hereText⟧</span>'),
    ],
}

# Screen 134 `change-pin` (zone 6 · Me, here for the PIN's parts: the six places over one field, the digit keys, the back key, the
# eye): one PIN at a time, current, new, repeat; the line and its second line say which. «Forgot it? Use your paper code» is drawn
# only with p.onPaper: Me has no way yet to set a PIN from the paper code without leaving the identity (brief 10.11).
FAMILIES["me-change-pin"] = {
    "base": 134,
    "widths": _WIDTHS,
    "props": "{ backLabel: string; backId: string; onBack: () => void; title: string; stepTitle: string; stepSub: string; fieldLabel: string; pinId: string; "
             + _FIELD_PROPS + "; note: ReactNode; " + _KEY_PROPS + "; eyeLabel: string; shown: boolean; onEye: () => void; paper?: boolean; paperText?: string; onPaper?: () => void }",
    "sub": [*_FRAME, _BACK, _HELP,
            (r'<p style="margin:0;font:600 (\d+)px([^"]*)">Change PIN</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 \1px\2">⟦p.title⟧</p>'),
            (r'(<p style="[^"]*")>Your current PIN</p>(<span style="[^"]*")>Then you’ll make a new one\.</span>', r'\1 data-testid="pin-step">⟦p.stepTitle⟧</p>\2 data-testid="pin-step-sub">⟦p.stepSub⟧</span>'),
            (r'(<div class="rise btn" style="[^"]*">[\s\S]*?)>Forgot it\? Use your paper code</span></div>(<svg[\s\S]*?</svg></div>)',
             lambda m: '⟪paper⟫' + m[1].replace('<div class="rise btn"', '<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onPaper⟧" data-testid="pin-paper" class="rise btn"', 1) + '>⟦p.paperText⟧</span></div>' + m[2] + '⟪/⟫'),
            (r'(<span style="[^"]*")>Current PIN</span>', r'\1 data-testid="pin-label">⟦p.fieldLabel⟧</span>'),
            _cells(_RING, "⟦p.pinId⟧", tail="⟦p.note⟧"), _DIGIT_KEYS, _BACK_KEY_SVG, _EYE],
}

# Screens 135–137 `reissue-1..3`: a new paper code from Me (app/src/screens/me/Reissue.tsx, depth/core/recovery.ts). 135: the
# current code typed into the archive's four boxes — one real field lies over them (the archive draws no keyboard of its own),
# each box takes its look from where the typing is (done, now, next), as arrival-1 does; «Lost it?» leads to the move. 136:
# the new code in the four boxes, the «stops working» row and the line under it, «I wrote it down». 137: the two groups the
# page asks for, each box its own field. The header's title, the back key and the CTA are the archive's.
_RI_HEAD = [
    *_FRAME, _BACK, _HELP,
    (r'<p style="margin:0;font:600 24px([^"]*)">New paper code</p>', r'<p role="heading" aria-level="⟦1⟧" style="margin:0;font:600 24px\1">⟦p.title⟧</p>'),
    (r'(<p style="margin:0;font:600 30px[^"]*")>[^<]*</p>(<span style="font:500 14px/1\.25 Golos Text,serif;color:#6f685d;display:block;margin-top:6px;line-height:1\.4)">[^<]*</span>',
     r'\1 data-testid="reissue-title">⟦p.lead⟧</p>\2;white-space:pre-line" data-testid="reissue-sub">⟦p.sub⟧</span>'),
]
_RI_PROPS = "backLabel: string; backId: string; onBack: () => void; title: string; lead: string; sub: string"
_RI_BOX = r'<span style="(height:(?:68|76)px;[^"]*)"><span style="(font:500 11px Golos Text;color:#6f685d)">[^<]*</span><span style="([^"]*)">[^<]*</span></span>'
_RI_FIELD = ('<input type="text" autoCapitalize="characters" autoComplete="off" spellCheck="⟦false⟧" aria-label="⟦{label}⟧" value="⟦{value}⟧" '
             'onChange="⟦{on}⟧" onPaste="⟦{paste}⟧" onKeyDown="⟦{key}⟧" ref="⟦{ref}⟧" disabled="⟦p.busy⟧" aria-invalid="⟦p.invalid⟧" data-testid="{tid}" '
             'style="position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;opacity:0;cursor:text"/>')
_RI_CTA = lambda word, tid: (r'<span class="cta rise btn" (style="[^"]*">[\s\S]*?</svg>)' + word + '</span>',
                             r'<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onGo⟧" aria-disabled="⟦p.goOff⟧" aria-busy="⟦p.busy⟧" data-testid="' + tid + r'" class="cta rise btn" \1⟦p.goText⟧</span>')


def _ri_current(m):
    looks = re.findall(_RI_BOX, m[2])
    if len(looks) != 4:
        raise SystemExit("enter: reissue-1 no longer draws four boxes")
    done, now, nxt = looks[0][0], looks[2][0], looks[3][0]
    out = []
    for g in range(4):
        inner = f'<span style="{looks[0][1]}">{g + 1}</span><span style="{looks[0][2]}">⟦p.groups[{g}]⟧</span>'
        out.append(f'⟪done[{g}]⟫<span style="{done}">{inner}</span>⟪/⟫⟪now[{g}]⟫<span style="{now}">{inner}</span>⟪/⟫⟪next[{g}]⟫<span style="{nxt}">{inner}</span>⟪/⟫')
    field = _RI_FIELD.format(label="p.codeLabel", value="p.code", on="p.onCode", paste="p.onPaste", key="p.onKey", ref="p.codeRef", tid="reissue-current")
    return f'<div class="rise" style="{m[1]};position:relative">{"".join(out)}{field}</div>⟦p.note⟧'


def _ri_shown(m):
    looks = re.findall(_RI_BOX, m[2])
    if len(looks) != 4:
        raise SystemExit("enter: reissue-2 no longer draws four boxes")
    out = "".join(f'<span style="{looks[0][0]}"><span style="{looks[0][1]}">{g + 1}</span><span style="{looks[0][2]}">⟦p.groups[{g}]⟧</span></span>' for g in range(4))
    return f'<p class="sr-only" data-testid="reissue-code">⟦p.groups.join(" ")⟧</p><div class="rise" aria-hidden="true" style="{m[1]}">{out}</div>'


def _ri_check(m):
    looks = re.findall(_RI_BOX, m[2])
    if len(looks) != 2:
        raise SystemExit("enter: reissue-3 no longer draws two boxes")
    now, other = looks[0][0], looks[1][0]
    out = []
    for i in range(2):
        field = _RI_FIELD.format(label=f"p.groupLabel[{i}]", value=f"p.typed[{i}]", on=f"p.onType({i})", paste=f"p.onPasteAt({i})", key=f"p.onKeyAt({i})",
                                 ref=f"p.groupRef({i})", tid=f"reissue-group-{i + 1}")
        inner = f'<span style="{looks[0][1]}">⟦p.groupLabel[{i}]⟧</span><span style="{looks[0][2]}">⟦p.typed[{i}]⟧</span>{field}'
        out.append(f'⟪now[{i}]⟫<span style="{now};position:relative">{inner}</span>⟪/⟫⟪other[{i}]⟫<span style="{other};position:relative">{inner}</span>⟪/⟫')
    return f'<div class="rise" role="group" data-testid="reissue-groups" style="{m[1]}">{"".join(out)}</div>'


_RI_GRID = r'<div class="rise" style="(--d:2;display:grid;[^"]*)">((?:' + _RI_BOX + r')+)</div>'

FAMILIES["me-reissue-1"] = {
    "base": 135,
    "widths": _WIDTHS,
    "props": "{ " + _RI_PROPS + "; groups: string[]; done: boolean[]; now: boolean[]; next: boolean[]; codeLabel: string; code: string; "
             "onCode: (e: ChangeEvent<HTMLInputElement>) => void; onPaste: (e: import(\"react\").ClipboardEvent<HTMLInputElement>) => void; "
             "onKey: (e: import(\"react\").KeyboardEvent<HTMLInputElement>) => void; codeRef?: (el: HTMLInputElement | null) => void; busy: boolean; invalid: boolean; "
             "note: ReactNode; lostText: string; onLost: () => void; goText: string; goOff: boolean; onGo: () => void }",
    "sub": [*_RI_HEAD,
            (_RI_GRID, _ri_current),
            (r'<div class="rise btn" (style="[^"]*">[\s\S]*?)>Lost it\? Use another device where sosed is open</span>',
             r'<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onLost⟧" data-testid="reissue-lost" class="rise btn" \1>⟦p.lostText⟧</span>'),
            _RI_CTA("Next", "reissue-next")],
}

FAMILIES["me-reissue-2"] = {
    "base": 136,
    "widths": _WIDTHS,
    "props": "{ " + _RI_PROPS + "; groups: string[]; stops: string; later: string; busy: boolean; goText: string; goOff: boolean; onGo: () => void }",
    "sub": [*_RI_HEAD,
            (_RI_GRID, _ri_shown),
            (r'<div class="rise btn" (style="[^"]*">)', r'<div class="rise" \1'),
            (r'(<span style="font:600 15px/1\.25 Golos Text,serif;color:#2a2926;")>The old paper code stops working now</span>', r'\1 data-testid="reissue-stops">⟦p.stops⟧</span>'),
            (r'(<div class="rise" style="--d:4;text-align:center;[^"]*")>Next we’ll ask for 2 random groups to check\.</div>', r'\1>⟦p.later⟧</div>'),
            _RI_CTA("I wrote it down", "reissue-wrote")],
}

FAMILIES["me-reissue-3"] = {
    "base": 137,
    "widths": _WIDTHS,
    "props": "{ " + _RI_PROPS + "; groupLabel: string[]; typed: string[]; now: boolean[]; other: boolean[]; "
             "onType: (i: number) => (e: ChangeEvent<HTMLInputElement>) => void; onPasteAt: (i: number) => (e: import(\"react\").ClipboardEvent<HTMLInputElement>) => void; "
             "onKeyAt: (i: number) => (e: import(\"react\").KeyboardEvent<HTMLInputElement>) => void; groupRef: (i: number) => (el: HTMLInputElement | null) => void; "
             "busy: boolean; invalid: boolean; hint: string; note: ReactNode; goText: string; goOff: boolean; onGo: () => void }",
    "sub": [*_RI_HEAD,
            (r'<div class="rise" style="(--d:2;display:grid;[^"]*)">((?:' + _RI_BOX + r')+)</div>', _ri_check),
            (r'(<span style="font:500 13px/1\.25 Golos Text,serif;color:#6f685d;display:block;text-align:center)">Letters and digits\.[^<]*</span>',
             r'\1" data-testid="reissue-hint">⟦p.hint⟧</span>⟦p.note⟧'),
            _RI_CTA("Check", "reissue-confirm")],
}

# 10 `restore`: «Your paper code», four group boxes 2×2 (typed, the one being typed, the ones to come), the hint, «No paper code?»
# with the two other ways, «Continue» shut until sixteen. The archive draws the typed letters in the boxes; a real field lies over
# each box, unseen, so the letters drawn are the field's own.
_RS_BOX = (r'<span style="(height:76px;[^"]*)"><span style="(font:500 11px Golos Text;color:#6f685d)">\d</span>'
           r'<span style="(display:flex;align-items:center;gap:2px;min-height:30px)">(?:<span style="([^"]*)">[^<]*</span>)?(?:<span class="caret" style="([^"]*)"></span>)?</span></span>')


def _rs_groups(m):
    looks = re.findall(_RS_BOX, m[2])
    if len(looks) != 4:
        raise SystemExit("enter: restore no longer draws four boxes")
    done, now, nxt, label, line, letters, caret = looks[0][0], looks[2][0], looks[3][0], looks[0][1], looks[0][2], looks[0][3], looks[2][4]
    out = []
    for g in range(4):
        field = _RI_FIELD.format(label=f"p.groupLabel[{g}]", value=f"p.groups[{g}]", on=f"p.onType({g})", paste=f"p.onPasteAt({g})", key=f"p.onKeyAt({g})",
                                 ref=f"p.groupRef({g})", tid=f"restore-group-{g + 1}").replace('data-testid=', f'data-group="{g + 1}" data-testid=')
        inner = (f'<span style="{label}">{g + 1}</span><span style="{line}"><span style="{letters}">⟦p.groups[{g}]⟧</span>'
                 f'⟪now[{g}]⟫<span class="caret" style="{caret}"></span>⟪/⟫</span>{field}')
        out.append(f'⟪done[{g}]⟫<span style="{done};position:relative">{inner}</span>⟪/⟫⟪now[{g}]⟫<span style="{now};position:relative">{inner}</span>⟪/⟫'
                   f'⟪next[{g}]⟫<span style="{nxt};position:relative">{inner}</span>⟪/⟫')
    return f'<div role="group" data-testid="restore-code" data-shake="⟦p.invalid || undefined⟧" style="{m[1]}">{"".join(out)}</div>'


_RS_BACK = (r'<span class="btn" style="width:46px',
            '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onBack⟧" aria-label="⟦p.backLabel⟧" data-testid="restore-back" class="btn" style="width:46px')
FAMILIES["enter-restore"] = {
    "base": 10,
    "widths": _WIDTHS,
    "width_sub": {w: [*_CARD, _TAGLINE] for w in _WIDTHS},
    "props": "{ card: " + _CARD_T + "; backLabel: string; onBack: () => void; title: string; sub: string; groups: string[]; groupLabel: string[]; "
             "done: boolean[]; now: boolean[]; next: boolean[]; onType: (i: number) => (e: ChangeEvent<HTMLInputElement>) => void; "
             "onPasteAt: (i: number) => (e: import(\"react\").ClipboardEvent<HTMLInputElement>) => void; "
             "onKeyAt: (i: number) => (e: import(\"react\").KeyboardEvent<HTMLInputElement>) => void; groupRef: (i: number) => (el: HTMLInputElement | null) => void; "
             "busy: boolean; invalid: boolean; note: ReactNode; noneText: string; newText: string; arriveText: string; hasNew: boolean; hasArrive: boolean; hasBoth: boolean; onNew: (e: { preventDefault: () => void }) => void; onArrive: (e: { preventDefault: () => void }) => void; nextText: string; nextOff: boolean; nextOn: boolean; onNext: () => void }",
    "sub": [*_FRAME, _RS_BACK, _TITLE, _SUB,
            (r'<div style="(display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:6px)">((?:' + _RS_BOX + r')+)</div>', _rs_groups),
            (r'<span style="font:500 13px/1\.25 Golos Text,serif;color:#6f685d;display:block;text-align:center;line-height:1\.45">Letters and digits\.<br>[^<]*</span>', '⟦p.note⟧'),
            (r'(<div style="text-align:center;[^"]*")>No paper code\?<br><a href="#" style="([^"]*)">Start as new</a> · <a href="#" style="([^"]*)">Move from another device</a></div>',
             r'\1 data-testid="restore-other">⟦p.noneText⟧<br />⟪hasNew⟫<a href="#" onClick="⟦p.onNew⟧" data-testid="restore-new" style="\2">⟦p.newText⟧</a>⟪/⟫'
             r'⟪hasBoth⟫<span> · </span>⟪/⟫⟪hasArrive⟫<a href="#" onClick="⟦p.onArrive⟧" data-testid="restore-arrive" style="\3">⟦p.arriveText⟧</a>⟪/⟫</div>'),
            (r'<span aria-disabled="true" style="([^"]*)">Continue</span>',
             lambda m: ('⟪nextOff⟫<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onNext⟧" aria-disabled="true" data-testid="restore-go" '
                        f'style="{m[1]}">⟦p.nextText⟧</span>⟪/⟫⟪nextOn⟫<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onNext⟧" aria-busy="⟦p.busy⟧" data-testid="restore-go" class="cta rise btn" '
                        f'style="{_CTA}">⟦p.nextText⟧</span>⟪/⟫')),
            ],
}

