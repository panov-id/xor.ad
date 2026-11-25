# Game shell (GOALS §7 session 2): what the archive draws around a board.
#
# Screens 94 `game-lost`, 95 `game-draw`, 174 `checkers-over`: the round's result card over the pale board — an icon, a bold
# line («Nikos won», «A draw», «You won»), a soft line («Checkers · 22 moves · well played»). The three are one card in three
# states; the app fills the words from what the node gives (the score by seat and `over`, no winner: table-logic overBanner).
FAMILIES["game-over"] = {
    "base": 94,
    "props": "{ testid: string; icon: ReactNode; title: string; line: string; score?: ReactNode }",
    # 95 «A draw», 96 «Nikos left the table», 99 «Reconnecting…» are 94 with other words, icon and foot: the state check
    # proves nothing else differs. 174 «You won» is another card
    # (the accent fill, a star): the node names no winner (table-logic overBanner), so the app has no way to pick it — brief
    "states": [95, 96, 99],
    "state_norm": [
        (r'(<div class="rise" style="--d:1;display:flex;align-items:center;gap:12px;padding:12px 16px;border-radius:20px;[^"]*">)<svg[\s\S]*?</svg>', r'\1ICON'),
        (r'(<div style="flex:1;line-height:1\.3"><span style="[^"]*">)[^<]*(</span><br><span style="[^"]*">)[^<]*<', r'\1T\2L<'),
        # the foot's buttons (Rematch; Leave, Wait 2 min; Leave) are the table's own foot, not the card's
        (r'<div class="btnrow"[\s\S]*$', 'FOOT'),
    ],
    "sub": [
        (r'^[\s\S]*?(<div class="rise" style="--d:1;display:flex;align-items:center;gap:12px;padding:12px 16px;border-radius:20px;[^"]*">'
         r'<svg[\s\S]*?</svg><div style="flex:1;line-height:1\.3">[\s\S]*?well played</span></div></div>)[\s\S]*$', r'\1'),
        (r'^<div class="rise" style="--d:1;', '<div role="status" data-testid="⟦p.testid⟧" class="rise" style="--d:1;'),
        (r'(data-testid="⟦p\.testid⟧"[^>]*>)<svg[\s\S]*?</svg>', r'\1⟦p.icon⟧'),
        (r'>Nikos won<', '>⟦p.title⟧<'),
        (r'>Checkers · 22 moves · well played</span></div>', '>⟦p.line⟧</span></div>⟦p.score⟧'),
    ],
}


# Screen 174 `checkers-over` «You won»: the accent card with a star, for the seat the node names among the winners
# (tables_engine.ts winnersOf, table-logic overTitle «app.table.won_you»). The line under it is the game and the round.
FAMILIES["game-won"] = {
    "base": 174,
    "props": "{ testid: string; title: string; line: string; score?: ReactNode }",
    "sub": [
        (r'^[\s\S]*?(<div class="rise" style="--d:1;display:flex;align-items:center;gap:12px;height:64px;padding:0 16px;border-radius:20px;[^"]*">'
         r'<svg[\s\S]*?</svg><div style="flex:1;line-height:1\.25">[\s\S]*?· 22 min</span></div></div>)[\s\S]*$', r'\1'),
        (r'^<div class="rise" style="--d:1;', '<div role="status" data-testid="⟦p.testid⟧" class="rise" style="--d:1;'),
        (r'>You won<', '>⟦p.title⟧<'),
        (r'>Checkers · 22 min</span></div>', '>⟦p.line⟧</span></div>⟦p.score⟧'),
    ],
}

# Screen 102 `game-watch`: a watcher sees the eye pill over the board («Watching · 3 watch · players don't see who»). The node
# does not count watchers to a watcher, so the app fills the pill with its own line (the watcher's state).
FAMILIES["game-watch"] = {
    "base": 102,
    "props": "{ line: string }",
    "sub": [
        (r'^[\s\S]*?(<div class="rise" style="--d:1;display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:16px;[^"]*">'
         r'<svg[\s\S]*?</svg><span style="[^"]*">Watching · 3 watch · players don’t see who</span></div>)[\s\S]*$', r'\1'),
        (r'^<div class="rise" style="--d:1;', '<div role="status" data-testid="watching" class="rise" style="--d:1;'),
        (r'>Watching · 3 watch · players don’t see who<', '>⟦p.line⟧<'),
    ],
}


# Screen 89 `chat-hidden` (the game frame of 86-100, 173): the players' strip — two seat chips, the one on the move filled
# with the accent («You · your move · 4 min»), the other light («Nikos · 44 · 120 m»). Cut as two families from the same
# strip: the app puts the right chip by whose move it is; `extra` carries the minutes ring and the nudge line.
_SEAT = (r'<div style="flex:1;min-width:0;display:flex;align-items:center;gap:10px;height:56px;padding:0 14px;border-radius:20px;'
         r'background:linear-gradient\({grad}[^"]*">[\s\S]*?</div></div>')
for _name, _grad, _who, _line in (("game-seat-on", r"145deg,#d0714d", "You", "your move · 4 min"), ("game-seat", r"155deg,#fbf8f3", "Nikos", "44 · 120 m")):
    FAMILIES[_name] = {
        "base": 89,
        "props": "{ testid: string; name: string; line: ReactNode; extra?: ReactNode }",
        "sub": [
            (r'^[\s\S]*?<div class="rise" style="--d:0;display:flex;gap:8px">[\s\S]*?(' + _SEAT.format(grad=_grad) + r')[\s\S]*$', r'\1'),
            (r'^<div style="flex:1;', '<div data-testid="⟦p.testid⟧" style="flex:1;'),
            (r'>' + _who + '<', '>⟦p.name⟧<'),
            (r'>' + _line + r'</span></div>', '>⟦p.line⟧</span></div>⟦p.extra⟧'),
        ],
    }


# Screen 100 `game-timer`: the move's last minute as a bar under the players («0:42 ▬ of 1 min»). The app shows it only in
# the move's last minute (table-logic lastMinute); the rest of the move is the chip's ring.
FAMILIES["game-timer"] = {
    "base": 100,
    "props": "{ time: string; left: string; total: string }",
    "sub": [
        (r'^[\s\S]*?(<div class="rise" style="--d:1;display:flex;align-items:center;gap:10px"><span style="[^"]*">0:42</span>[\s\S]*?of 1 min</span></div>)[\s\S]*$', r'\1'),
        (r'^<div class="rise"', '<div role="timer" data-testid="last-minute" class="rise"'),
        (r'>0:42<', '>⟦p.time⟧<'),
        (r'width:14%;', 'width:⟦p.left⟧;'),
        (r'>of 1 min<', '>⟦p.total⟧<'),
    ],
}


# Screen 101 `game-stickers`: the stickers sheet over the board — a grip, «Stickers · 6 a minute», a grid of four in a row,
# each an icon over its word. Two families from it: the sheet with the grid as a slot, and one sticker (the app maps its list).
FAMILIES["game-stickers"] = {
    "base": 101,
    "props": "{ title: string; items: ReactNode }",
    "sub": [
        (r'^[\s\S]*?(<div class="wpop" style="position:absolute;left:10px;right:10px;bottom:10px;[\s\S]*?Stickers · 6 a minute[\s\S]*?'
         r'<div style="display:grid;grid-template-columns:repeat\(4,1fr\);gap:8px">)[\s\S]*?</span></span></div>(</div>)[\s\S]*$', r'\1⟦p.items⟧</div>\2'),
        (r'^<div class="wpop"', '<div role="group" aria-label="⟦p.title⟧" data-testid="stickers" class="wpop"'),
        (r'>Stickers · 6 a minute<', '>⟦p.title⟧<'),
    ],
}
FAMILIES["game-sticker"] = {
    "base": 101,
    "props": "{ id: string; label: string; icon: ReactNode; onPick: () => void }",
    "sub": [
        (r'^[\s\S]*?(<span class="btn" aria-label="good"[\s\S]*?>good</span></span>)[\s\S]*$', r'\1'),
        (r'^<span class="btn" aria-label="good"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onPick⟧" data-testid="⟦`sticker-${p.id}`⟧" class="btn" aria-label="⟦p.label⟧"'),
        (r'(data-testid[^>]*>)<svg[\s\S]*?</svg>', r'\1⟦p.icon⟧'),
        (r'>good<', '>⟦p.label⟧<'),
    ],
}


# Screen 88 `game-chat`: the talk at the table as a sheet over the board — a grip, «Talk with Nikos · swipe down to play», the
# lines as bubbles (theirs light with the name in the accent, mine in the accent on the right), five reaction chips, then the
# reactions button and the message pill with its send circle. Cut as five families: the sheet with three slots (lines, chips,
# field), a line of theirs, a line of mine, one chip, and the board's round «Open talk» button that opens the sheet.
FAMILIES["game-talk"] = {
    "base": 88,
    "props": "{ title: string; hint: ReactNode; lines: ReactNode; chips: ReactNode; field: ReactNode; onSend: () => void; send: string; sendOff: boolean; onReactions: () => void; reactions: string }",
    "sub": [
        (r'^[\s\S]*?(<div class="wpop" style="position:absolute;left:10px;right:10px;bottom:10px;[\s\S]*?Message Nikos</span>'
         r'<span[^>]*><svg[\s\S]*?</svg></span></span></div></div>)[\s\S]*$', r'\1'),
        (r'^<div class="wpop"', '<div role="dialog" aria-label="⟦p.title⟧" data-testid="talk-sheet" class="wpop"'),
        (r'>Talk with Nikos<', '>⟦p.title⟧<'),
        (r'>swipe down to play<', '>⟦p.hint⟧<'),
        (r'(<div style="display:flex;flex-direction:column;gap:6px">)[\s\S]*?Coffee after the game\?</div>(</div>)', r'\1⟦p.lines⟧\2'),
        (r'(<div style="display:flex;gap:6px;margin:4px 0 10px">)[\s\S]*?(</div><div style="display:flex;gap:6px;align-items:center">)', r'\1⟦p.chips⟧\2'),
        (r'<span class="btn" aria-label="Reactions"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onReactions⟧" data-testid="talk-reactions" class="btn" aria-label="⟦p.reactions⟧"'),
        # the pill keeps the archive's send circle: the placeholder becomes the app's input, the circle its send button
        (r'<span style="flex:1;font:500 14px Golos Text;color:#6f685d;white-space:nowrap;overflow:hidden">Message Nikos</span>', '⟦p.field⟧'),
        (r'(⟦p\.field⟧)<span style="width:34px;', r'\1<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onSend⟧" aria-label="⟦p.send⟧" aria-disabled="⟦p.sendOff⟧" data-testid="talk-send" style="width:34px;'),
    ],
}
FAMILIES["game-talk-theirs"] = {
    "base": 88,
    "props": "{ name: string; text: string }",
    "sub": [
        (r'^[\s\S]*?(<div style="max-width:86%;[^"]*border-radius:16px 16px 16px 4px"><b[^>]*>Nikos</b> Good one, didn’t see that 👀</div>)[\s\S]*$', r'\1'),
        (r'^<div ', '<div data-testid="talk-theirs" '),
        (r'>Nikos</b> Good one, didn’t see that 👀<', '>⟦p.name⟧</b> ⟦p.text⟧<'),
    ],
}
FAMILIES["game-talk-mine"] = {
    "base": 88,
    "props": "{ text: string }",
    "sub": [
        (r'^[\s\S]*?(<div style="max-width:86%;[^"]*border-radius:16px 16px 4px 16px">Lucky 🙂 your move</div>)[\s\S]*$', r'\1'),
        (r'^<div ', '<div data-testid="talk-mine" '),
        (r'>Lucky 🙂 your move<', '>⟦p.text⟧<'),
    ],
}
FAMILIES["game-talk-chip"] = {
    "base": 88,
    "props": "{ id: string; label: string; icon: ReactNode; onPick: () => void }",
    "sub": [
        (r'^[\s\S]*?(<span class="btn" aria-label="Good move"[^>]*><svg[\s\S]*?</svg></span>)[\s\S]*$', r'\1'),
        (r'^<span class="btn" aria-label="Good move"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onPick⟧" data-testid="⟦`talk-chip-${p.id}`⟧" class="btn" aria-label="⟦p.label⟧"'),
        (r'(data-testid[^>]*>)<svg[\s\S]*?</svg>', r'\1⟦p.icon⟧'),
    ],
}
FAMILIES["game-talk-open"] = {
    "base": 88,
    "props": "{ label: string; icon: ReactNode; onOpen: () => void }",
    "sub": [
        (r'^[\s\S]*?(<span class="btn" aria-label="Open talk"[^>]*><svg[\s\S]*?</svg><i [^>]*></i></span>)[\s\S]*$', r'\1'),
        (r'^<span class="btn" aria-label="Open talk"', '<span role="button" tabIndex="⟦0⟧" onClick="⟦p.onOpen⟧" data-testid="talk-open" class="btn" aria-label="⟦p.label⟧"'),
        (r'(data-testid[^>]*>)<svg[\s\S]*?</svg><i [^>]*></i>', r'\1⟦p.icon⟧'),
    ],
}


# Screen 172 `checkers-wait` (and 180, 222, 265 the same in chess, chapayev, chess with an ad): my own table before a
# neighbour sits — my chip «You · ready», a light «free seat» chip, then the status row «Waiting for a neighbour · seen within
# 1 km · open 1 h 40 min» over the pale board. Two families: the status row (the app says what it knows) and the free seat.
FAMILIES["game-wait"] = {
    "base": 172,
    # 164 dots and 238 four in a row, «yours» before a neighbour comes, are 172 with another game in the title and
    # another board shape (12.11)
    "states": [164, 196, 205, 214, 230, 238, 246],
    "state_norm": [
        (r'>[^<]* · yours<', '>G · yours<'),
        (r'aspect-ratio:\d+/\d+', 'aspect-ratio:A'),
        # the board is the game's own picture (the app draws it): its svg as a whole
        (r'<svg viewBox="0 0 \d+ \d+" style="display:block;width:100%;height:100%;[\s\S]*?</svg>', 'BOARD'),
    ],
    "props": "{ icon: ReactNode; title: string; line: string }",
    "sub": [
        (r'^[\s\S]*?(<div class="rise" style="--d:1;display:flex;align-items:center;gap:12px;padding:12px 14px;[^"]*">'
         r'<svg[\s\S]*?</svg><div style="flex:1;line-height:1\.3"><span[^>]*>Waiting for a neighbour</span><br><span[^>]*>[^<]*</span></div></div>)[\s\S]*$', r'\1'),
        (r'^<div class="rise"', '<div role="status" data-testid="table-waiting" class="rise"'),
        (r'(data-testid="table-waiting"[^>]*>)<svg[\s\S]*?</svg>', r'\1⟦p.icon⟧'),
        (r'>Waiting for a neighbour<', '>⟦p.title⟧<'),
        (r'>seen within 1 km · open 1 h 40 min<', '>⟦p.line⟧<'),
    ],
}
FAMILIES["game-seat-free"] = {
    "base": 172,
    "props": "{ icon: ReactNode; label: string }",
    "sub": [
        (r'^[\s\S]*?(<div style="flex:1;min-width:0;display:flex;align-items:center;gap:8px;height:52px;[^"]*"><svg[\s\S]*?</svg><span[^>]*>free seat</span></div>)[\s\S]*$', r'\1'),
        (r'^<div ', '<div data-testid="seat-free" '),
        (r'(data-testid="seat-free"[^>]*>)<svg[\s\S]*?</svg>', r'\1⟦p.icon⟧'),
        (r'>free seat<', '>⟦p.label⟧<'),
    ],
}


# Screen 104 `table-solo` (105 solved, 279 solved with an ad): a puzzle while my table waits — the pill «Waiting for a
# neighbour · 1 km» with the seats chip «1 of 2», then the puzzle's head «Your move · win in 2 / puzzle 14 · easy». Two
# families: the pill (the app's words, the seats it knows) and the head (the puzzle's line and its kind).
FAMILIES["solo-pill"] = {
    "base": 104,
    "props": "{ icon: ReactNode; line: string; seats: string; seatsIcon: ReactNode }",
    "sub": [
        (r'^[\s\S]*?(<div class="rise" style="[^"]*"><svg[\s\S]*?</svg><span[^>]*>Waiting for a neighbour · 1 km</span><span[^>]*><svg[\s\S]*?</svg>1 of 2</span></div>)[\s\S]*$', r'\1'),
        (r'^<div class="rise"', '<div role="status" data-testid="solo-pill" class="rise"'),
        (r'(data-testid="solo-pill"[^>]*>)<svg[\s\S]*?</svg>', r'\1⟦p.icon⟧'),
        (r'>Waiting for a neighbour · 1 km<', '>⟦p.line⟧<'),
        (r'(<span style="height:34px;[^"]*">)<svg[\s\S]*?</svg>1 of 2<', r'\1⟦p.seatsIcon⟧⟦p.seats⟧<'),
    ],
}
FAMILIES["solo-head"] = {
    "base": 104,
    "props": "{ title: string; line: string }",
    "sub": [
        (r'^[\s\S]*?(<div class="rise" style="--d:1;text-align:center"><p[^>]*>Your move · win in 2</p><span[^>]*>puzzle 14 · easy</span></div>)[\s\S]*$', r'\1'),
        (r'^<div class="rise"', '<div data-testid="solo-head" class="rise"'),
        (r'>Your move · win in 2<', '>⟦p.title⟧<'),
        (r'>puzzle 14 · easy<', '>⟦p.line⟧<'),
    ],
}

# Screen 105 `table-solo-over`: the puzzle solved — in place of the head, the accent banner «★ Solved in 2 moves · puzzle 14»
# (13.11: the app showed the plain head with «Solved!», 15.60 against the archive at 390). One family: the banner, the app
# fills the words.
FAMILIES["solo-done"] = {
    "base": 105,
    "props": "{ icon: ReactNode; title: string; line: string }",
    "sub": [
        (r'^[\s\S]*?(<div class="rise" style="--d:1;display:flex;align-items:center;gap:12px;height:60px;[^"]*"><svg[\s\S]*?</svg><span[^>]*>Solved in 2 moves</span><span[^>]*>puzzle 14</span></div>)[\s\S]*$', r'\1'),
        (r'^<div class="rise"', '<div role="status" data-testid="solo-done" class="rise"'),
        (r'(data-testid="solo-done"[^>]*>)<svg[\s\S]*?</svg>', r'\1⟦p.icon⟧'),
        (r'>Solved in 2 moves<', '>⟦p.title⟧<'),
        (r'>puzzle 14<', '>⟦p.line⟧<'),
    ],
}
# Screen 199 `hangman-word`: the setter thinks of a word — the serif title, the word field with its letter count, the rule
# card (13.11: the app showed the gallows and the slots over a field in the foot, 15.08 at 820). The app gives the field.
FAMILIES["hangman-set"] = {
    "base": 199,
    "props": "{ title: string; field: ReactNode; count: string; icon: ReactNode; rule: string }",
    "sub": [
        (r'^[\s\S]*?(<p style="margin:0;font:600 24px/1.22[^"]*">Think of a word</p>[\s\S]*?One word, 4–12 letters, no names</span></div></div>)[\s\S]*$', r'<div data-testid="hangman-set" style="display:flex;flex-direction:column;justify-content:center;gap:8px;flex:1;min-height:0;width:100%;align-self:stretch;box-sizing:border-box">\1</div>'),
        (r'>Think of a word<', '>⟦p.title⟧<'),
        (r'<span style="font:500 18px Golos Text;color:#2a2926">SEASIDE</span><i class=caret[^>]*></i>', '⟦p.field⟧'),
        (r'>7 letters<', ' data-testid="word-count">⟦p.count⟧<'),
        (r'<div class="rise btn"(\s+style="--d:2;[^"]*")><svg[\s\S]*?</svg>', r'<div class="rise"\1>⟦p.icon⟧'),  # a rule, not a button
        (r'>One word, 4–12 letters, no names<', '>⟦p.rule⟧<'),
    ],
}

# Screen 167 `dots-summary` (and its 12 twins in the map): under the result card three rows — «Rematch / same table,
# same settings», «Keep talking / your talk stays», «Other tables nearby / …». One family: a row with its icon, words
# and the chevron; the app fills the words and the act.
FAMILIES["game-over-row"] = {
    "base": 167,
    # the other games' summaries (175 … 260) are 167 with other words, icons and board (12.11); 266 is another layout
    "states": [175, 183, 191, 200, 209, 217, 225, 233, 241, 251, 260],
    "state_norm": [
        (r'<svg[\s\S]*?</svg>', 'S'),
        (r'>[^<]+<', '>T<'),
    ],
    "props": "{ id: string; icon: ReactNode; title: string; line: string; chev: ReactNode; onPick: () => void }",
    "sub": [
        (r'^[\s\S]*?(<div class="rise btn" style="--d:3;display:flex;[^"]*"><svg[\s\S]*?</svg><div style="flex:1;min-width:0;line-height:1.3"><span[^>]*>Rematch</span><br><span[^>]*>same table, same settings</span></div><svg[\s\S]*?</svg></div>)[\s\S]*$', r'\1'),
        (r'^<div class="rise btn"', '<div role="button" tabIndex="⟦0⟧" onClick="⟦p.onPick⟧" data-testid="⟦`over-${p.id}`⟧" class="rise btn"'),
        (r'^(<div role="button"[^>]*>)<svg[\s\S]*?</svg>', r'\1⟦p.icon⟧'),
        (r'>Rematch<', '>⟦p.title⟧<'),
        (r'>same table, same settings<', '>⟦p.line⟧<'),
        (r'</div><svg[\s\S]*?</svg></div>$', '</div>⟦p.chev⟧</div>'),
    ],
}



# Screen 107 `table-solo-guest`: a neighbour asks to join my table — the card «A neighbour wants to play / 300 m away ·
# you'll see the name after you accept» with «Not now» and «Play». The app fills the lines and the two acts.
FAMILIES["solo-guest"] = {
    "base": 107,
    "props": "{ icon: ReactNode; title: string; line: string; no: ReactNode; yes: ReactNode }",
    "sub": [
        (r'^[\s\S]*?(<div class="wpop"[\s\S]*?>Play</span></div></div></div>)[\s\S]*$', r'\1'),
        (r'^<div class="wpop"', '<div role="dialog" data-testid="solo-guest" class="wpop"'),
        (r'(<div style="display:flex;align-items:center;gap:12px">)<svg[\s\S]*?</svg>', r'\1⟦p.icon⟧'),
        (r'>A neighbour wants to play<', '>⟦p.title⟧<'),
        (r'>300 m away · you’ll see the name after you accept<', '>⟦p.line⟧<'),
        (r'<div style="display:flex;gap:8px"><span class="btn"[\s\S]*>Play</span></div></div>', '<div style="display:flex;gap:8px">⟦p.no⟧⟦p.yes⟧</div>'),
    ],
}
