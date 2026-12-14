# Brief for the designer: rework of the archive sosed-design-2026-10-29

Pair: `BRIEF_REWORK_RU.md`. Material: `sosed-design-2026-10-29_2.zip` (283 screens × 3 widths × 8 themes).
Goal: the app is built from the archive without the developer's guesses. Below: what the archive has, what is
missing and what exactly to send. Everything checked against the archive files. Send back HTML layout, the same way as the archive.

## In the pack
- `BRIEF_REWORK_EN.md` (this file) and `BRIEF_REWORK_RU.md`: the same text in two languages.
- `INDEX.md`: one row per screen: its archive layouts, our shots and the lines of this brief that name it.
- `layouts/ours/`: a small shot of our app per screen and width, to recognise the screen, not to copy (except screens 128–145: items, rows and texts there are as in the app, by the shot; the look and components are the archive's; see the item “Screens 128–145” in «Wishes»); taken in English.
- `STRINGS.md`: the strings our app's code shows (its dictionaries), Russian next to English, by key; text drawn in the archive sheets stays in the layouts.
- `SCREEN_DATA_EN.md`: what data each screen gets, in what form and limits, and when it arrives (on open, pushed, by a timer, after a tap).
- `layouts/`: the archive's HTML layout of every screen at 390, 820 and 1440. The archive layout is the reference: change it only where an item of this brief says so; a doubt goes back to us as a question.

## How to read
- The task is sections 1–8, «Our edits», «Wishes», «To draw» and «Disputed». Our work log and the score table stay with us; every open question from them is in «Open questions».
- An item that starts with **Owner DD.MM.** means the owner decided the core of that item on that date: draw it as written; details around it are ours. Every other item is our reading of the app and the archive (an item with «Our proposal» says so outright): you may choose otherwise and say why.
- A line starting with `↳` is our source for the claim above it (our code, our notes); the designer can skip it.
- «…» is the verbatim text of an archive sheet; “…” is our proposed text or the app's text, not on the sheets.
- The screen number in this brief is the first number of the sheet's caption: in «49 · 31 · Мои отметки» it is 49; the second number, where there is one, is not used in this brief.
- Done means: (a) the component kit with states and the width rules (items 1–3); (b) the map, navigation and motion rules (items 4, 5, 8); (c) the night PNGs of item 6, the wrapping and truncation rules and the 18 screens drawn in Russian of item 7; (d) the sheets of «To draw»; (e) the edited sheets of «Our edits» and «Wishes»; (f) an answer per «Disputed» item; (g) an answer per «Open questions» item. The archive layouts stay the reference everywhere else.

## What the archive does well
- 283 screens of ready HTML at 3 widths, 8 themes (4 stones × day/night), PNGs, a screen spec, icons.
- The app already takes the markup from the archive by script, not by hand.

## 1. No rules between widths (the main gap)
**Has:** three fixed frames: phone, tablet 820×1180, laptop 1440×900. Each screen is a fixed-size `.scr`,
everything inside placed in pixels. The only `@media` in the files is `prefers-reduced-motion`.
**Missing:** how a screen behaves on real windows: 1000–1439 (small laptop, tablet landscape), 1920, 2560,
phone 360 and 430, tablet 600–819.
**Send:**
- breakpoints: from which width the tablet layout, from which the laptop layout;
- what stretches and what is fixed (nav, map, right panel, gaps), in words or as a second frame at the far
  end of each range (e.g. 1000 and 1920 for the laptop);
- height: what happens with a window below 900 (laptop) and above 1180 (tablet).

## 2. Markup without components
**Has:** `kypros-phone.html` holds 14,298 inline styles and about 10 classes (`btn`, `rise`, `cta`, `scr`…).
The nav, the «Here» button, the slider, the card are drawn anew on every screen.
**Missing:** a set of components that is the same on every screen.
**Send:** a component kit (phone, tablet and laptop nav, buttons, field, slider, tile, phrase card, screen
header, bottom sheet) with shared values (colors, radii, shadows, spacing, fonts) and states. HTML plus CSS classes
is fine.

## 3. Element states
**Missing:** pressed, keyboard focus, hover (laptop), disabled, loading, error, empty.
They do not show in a picture; the slider's focus in the app is not from the archive.
**Send:** every state for each component of item 2.

## 4. The live place map (screens 23–29)
**Has:** the map is a still picture: a given coast, given towns.
**Missing rules for a live map** (coast and towns come from data):
- town labels: how many at most, what to do when they overlap, which to hide;
- the scale for each radius 300 m…10 km;
- 28 “no land” does not tell “no land data” from “you are on open sea”: two states are needed;
- the map's loading state;
- night colors of sea and land exist only in HTML, there are no pictures (item 6).

## 5. The nav at each width and nested screens
- Tablet: the archive has an 80 px rail at the left on every screen. Is it the same at 600–819 and in landscape?
- Laptop 1440: «Me» opens its sub-pages in the right panel. How the place map looks there: no frame;
  now the phone drawing is shown there.
- Sub-screens (a table, a talk, a match's wait): does the nav stay or hide, at each width. **Owner 13.12: the nav stays — from 820 a sub-screen is a panel beside the 80 px rail, as on the sheets (T-067).**

## 6. Pictures of one theme only
**Has:** HTML for 8 themes, PNG only for `kypros-day` (one PNG per screen and width).
**Send:** PNGs of the night themes for at least the first two screens of each archive section (001, 002, 017, 018, 031, 032, 079, 080, 108, 109, 125, 126, 148, 149, 160, 161, 261, 262; 18 screens) at 390, 820 and 1440, so night is checked by machine, not by eye.

## 7. Texts in English only
**Missing:** Russian texts (the app's main language). Russian runs longer: where it wraps, where it
truncates, where a button grows.
**Send:** (1, required) the wrapping and truncation rules for titles, buttons and captions at 390, 820 and 1440; (2) the 18 screens of item 6 drawn with Russian text, using the longest string of each place (the strings are in `STRINGS.md`).

## 8. Motion
**Has:** the `rise` class (appearance) and `:active` press.
**Missing:** transitions between screens, opening a sheet and a panel, the map's radius change: duration and curve.

## Priority
1 → 2 → 5 → 4 → 3 → 7 → 6 → 8. Without items 1 and 2 every width is built by guessing.

## Our edits (the app differs from the archive on purpose)
Each line says what to change on which sheet; its sources are under it (the designer needs only the first line; the `↳` lines are for us). A sheet is a screen of your archive `sosed-design-2026-10-29_2.zip`; its layouts are in `layouts/`.
- Promises on sheets that the product does not keep, reword: 38 «Nothing is counted against you»; 155 «A person checks each offer»: remove the line. 145: its example, a posting pause after a refused phrase, is decided automatically; draw that row “Decided automatically” and keep «Decided by a person» only for a removal after a notice of illegal content; 63 «Nobody on sosed sees that you opened it»: keep; 152 «Business licence · photo or PDF · seen only by moderators»: remove, a venue is proved only by the letter with a code; 156 «stopped: alcohol offers aren’t allowed» and «in check · usually 1 h»: remove the line; 158 «Stopped by a moderator»: remove the whole sheet cab-offer-stopped; 157 «Visits aren't tracked»: reword to “We count visits, never who”.
  ↳ code: relay/node/src/lib/feed_verdict.ts:348-361 · code: relay/node/src/lib/moderator.ts:265 · doc: app/src/nd4/raw/s038-phrase-rejected-phone.gen.tsx:6 · doc: app/src/nd4/raw/s145-statements-phone.gen.tsx:6 · doc: app/src/nd4/raw/s155-cab-new-offer-phone.gen.tsx:6 · doc: docs/GOALS_EN.md:46-48 · doc: docs/STATUS_2026-11-16_EN.md:262 · doc: docs/newdesign4/BACKEND_GAPS_EN.md:40 · doc: docs/GOALS_EN.md:44-48 · doc: docs/GOALS_EN.md:127 · code: relay/node/src/routes/offer_links.ts:116 · doc: app/src/nd4/raw/s157-cab-offer-stats-phone.gen.tsx:6 · code: relay/node/src/lib/feed_limits.ts:159 · code: relay/node/src/routes/dsa.ts:149 · code: relay/node/src/routes/offer_links.ts:116 · code: relay/node/src/routes/adv.ts:394 · doc: app/src/nd4/raw/s145-statements-phone.gen.tsx:6 · doc: app/src/nd4/raw/s063-offer-exit-phone.gen.tsx:6 · doc: app/src/nd4/raw/s152-cab-add-venue-phone.gen.tsx:6 · doc: app/src/nd4/raw/s156-cab-offers-phone.gen.tsx:6 · doc: app/src/nd4/raw/s158-cab-offer-stopped-phone.gen.tsx:6

- Privacy lines on sheets that are wrong, reword; the owner set no replacement words, the designer writes them, except the last item of the list where the replacement is given: 130 «Under 18 see only under 18» (the age band is ±2 years up to 20, so 17 and 19 meet; under 19 never meets 21+); 21 and 22 «never your exact spot» (neighbours see the area; the exact point is never shown); 143 «Back automatically tomorrow at 19:40. Nobody sees you until then.» (away is 20 min, 1 h or 4 h, and the other side of a live talk is told); 153 «we count scans» (nothing counts place-code scans, the code never reaches us); 130 blocked row «Nikos, 44 · after a talk» (a block shows no name or age: replace with “Neighbour · since <day>”).
  ↳ code: relay/node/src/lib/feed_geo.ts:72-73 · code: relay/node/src/routes/away.ts:42 · code: relay/node/src/routes/away.ts:17-18 · doc: app/src/nd4/raw/s021-wizard-5-phone.gen.tsx:6 · code: relay/node/src/routes/dsa.ts:390-393 · code: relay/node/src/routes/adv.ts:570-572 · code: depth/core/place_qr.ts:3-4 · code: relay/node/src/routes/blocks.ts:15-16 · doc: app/src/nd4/raw/s130-me-visibility-phone.gen.tsx:6 · doc: app/src/nd4/raw/s143-away-phone.gen.tsx:6 · doc: app/src/nd4/raw/s153-cab-place-qr-phone.gen.tsx:6 · doc: app/src/nd4/raw/s022-place-phone.gen.tsx:6 · doc: app/src/nd4/raw/s056-block-confirm-phone.gen.tsx:6 · code: relay/node/src/routes/feed.ts:197-198 · code: app/src/i18n.ts:1869
- **Owner 27.10.** Battleship, screen 250, all widths: the app deals the fleet and the person shuffles until it suits (owner 27.10 «Кнопка «случайно»»). Keep «Shuffle» and «Ready», remove «Drag ships · tap to turn» and «Turn».
  ↳ code: app/src/screens/tables/sea-place.ts:1-3 · code: app/src/screens/tables/sea-place.ts:1 · map: app/src/screens/tables/boards-sea.tsx -> app/src/screens/tables/sea-place.ts · doc: app/src/nd4/raw/s250-battleship-place-phone.gen.tsx:6
- Battleship, screen 249: the fleet is 10 ships, 20 cells (4, 3, 3, 2, 2, 2, 1, 1, 1, 1). Change «hit 2 of 11» to the count of this fleet (20 cells).
  ↳ code: app/src/screens/tables/sea-place.ts:6 · code: app/src/i18n.ts:984-985 · doc: app/src/nd4/raw/s249-battleship-fleet-phone.gen.tsx:6
- **Owner 13.10.** Stickers, screens 101 (table) and 114 (talk): in the archive 114 has 12 stickers and 101 has another 8 (both have star, smile, your move); replace both with the owner's set of 8 (hi, thanks, deal, wow, coffee, good move, rematch, give up). «6 a minute» on 101 matches the app.
  ↳ code: depth/core/sticker.ts:1-2 · doc: docs/GOALS_EN.md:49-50 · code: depth/core/sticker.ts:9 · map: app/src/screens/chat-logic.ts -> depth/core/sticker.ts · code: relay/node/src/lib/tables.ts:37 · doc: docs/newdesign4/kit/sosed-design-2026-10-29/SCREENS_spec.md:628
- **Owner 11.11.** Notice on a phrase, screen 57: remove the tick «Also block this neighbour». The notice goes without a name; a block sent with it would tell who wrote it. Blocking stays in the «…» menu (owner 11.11).
  ↳ code: app/src/screens/feed-card.tsx:314-316 · doc: app/src/nd4/raw/s057-notice-phone.gen.tsx:6
- **Owner 09.11.** Spots, screens 71, 73, 76, 77: the person who made the spot sets the term in hours, at most 24, and may extend it by up to 24 hours any number of times (owner 09.11). Replace «Tonight / Weekend / Week / Always» on 71 with a choice of 1 to 24 hours (the control is the designer's); add “Extend” on 73 and 77; on 76 the people tied to a closed spot are asked to set their place themselves.
  ↳ code: relay/node/src/routes/spots.ts:59-62 · doc: app/src/nd4/raw/s071-spot-new-phone.gen.tsx:6
- **Owner 12.11.** Radius, screen 48: the sheet is right (300 m, 1 km, 3 km, 10 km); 100 m is dropped (owner 12.11). Nothing to draw.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:6 · doc: docs/STATUS_2026-11-16_EN.md:266 · code: app/src/screens/feed-logic.ts:7
- **Owner 12.11.** Move to a new device, screens 12, 139, 140: the check shows 4 signs of letters and digits on both devices, not 4 digits or pictures; the answers are «Same / Different», as 140 already reads. The check is on screen 12 («Check both screens»).
  ↳ code: depth/core/transfer.ts:166-172 · code: depth/core/transfer.ts:169-172 · code: app/src/i18n.ts:1325-1326 · doc: app/src/nd4/raw/s140-departure-3-phone.gen.tsx:6 · doc: app/src/nd4/raw/s012-arrival-2-phone.gen.tsx:6
- Phrase size on the feed tile: three steps, up to 40 characters, up to 100, longer (owner 26.10). Sheets: the feed sheets that draw tiles, 031–036, 040, 043, 046, 047, 064, 075, 261.
  ↳ code: app/src/screens/feed-logic.ts:80-85 · map: app/src/screens/feed-card.tsx -> app/src/screens/feed-logic.ts
- Place, screen 22: the app does not read the device's location; the person types the place or picks a point. Our proposal: remove the «Where I am now» tile (the app no longer draws it); no permission prompts or refusal screens.
  ↳ code: app/src/screens/me/Place.tsx:255 · code: app/src/screens/me/Place.tsx:212 · code: app/src/nd4/screens/place.gen.tsx · map: app/src/screens/me/Place.tsx -> app/src/place.ts · doc: app/src/nd4/raw/s022-place-phone.gen.tsx:6
- **Owner 29.11.** Feed at 1440: the «Talks» pane on the right, as in the app. Search and menu are in the feed header, as in the app.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:7 · doc: docs/newdesign4/OWNER_DECISIONS_RU.md:14 · code: app/src/screens/Feed.tsx:7-8 · code: app/src/shell/App.tsx:87-88
- **Owner 02.11.** Ad screens 261, 262, 263, 267, 271, 272: behind a flag, people do not see them yet (owner 02.11). Keep them; no change.
  ↳ code: app/src/shell/ads.ts:1 · doc: docs/STATUS_2026-11-16_EN.md:259
- **Owner 17.11.** Moderation texts: a phrase is published only after the automatic check; with a link or a phone number it is refused and the person is offered to make a venue offer (owner 17.11). Complaints, notices of illegal content and appeals are reviewed by a person (owner 13.10); draw by this rule.
  ↳ code: relay/node/src/lib/moderator.ts:19-20 · doc: docs/GOALS_EN.md:46-48 · code: relay/node/src/routes/report.ts:2-3
- **Owner 12.11.** Appeal, screen 146: keep the sheet; appeal is in the alpha (owner 12.11). Owner 07.12: an appeal is a request to support (the app's Support section — T-051.6) tied to the decision's statement; the person's answer arrives there; the screen promises no deadline and no other moderator (T-051).
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:8 · code: relay/node/src/routes/statements.ts:45 · doc: app/src/nd4/raw/s146-appeal-phone.gen.tsx:6

## Wishes and confirmations (owner decisions, tagged, and our readings to take into the sheets; a line marked «as drawn» confirms the sheet, change nothing)
- **Owner 02.11.** Screen 37: remove «Keep 2 h longer»; a phrase is not extended (owner 02.11).
  ↳ doc: docs/STATUS_2026-11-16_EN.md:265 · code: app/src/screens/MyPhrase.tsx:2-3 · doc: app/src/nd4/raw/s037-my-phrase-phone.gen.tsx:6
- **Owner 30.10.** Screens 125, 128: the theme names are Limestone, Amber, Marble, Chalk and the accents carry gem names: Carnelian (default), Coral, Citrine, Peridot, Turquoise, Lapis, Amethyst, Tourmaline (owner 30.10); on the sheets replace the theme names with ours: Cyprus → Limestone, Golden hour → Amber, Ceramic → Marble, Paper notes → Chalk (owner 30.11).
  ↳ code: app/src/i18n.ts:860-863 · doc: app/src/nd4/raw/s128-theme-phone.gen.tsx:6 · code: scripts/design/nd4-extract.py:25 · doc: docs/newdesign4/OWNER_DECISIONS_RU.md:42
- **Owner 12.11.** Screen 65: the sheet has the «Found» kind; it lives like a lost one: 3 days; a person has at most one live notice of a loss or a find.
  ↳ code: relay/node/db/096_feed_stray.sql:1-4 · code: relay/node/db/096_feed_stray.sql:2 · code: app/src/screens/lost-compose.test.ts:29
- **Owner 12.11.** Screen 22: the last three places chosen, kept on the device only, newest first, as «Recent» rows above QR and map point.
  ↳ code: app/src/place.ts:17-20 · code: app/src/place.ts:20 · code: app/src/screens/me/Place.tsx:265
- **Owner 12.11.** Screen 79: a table where a neighbour plays alone is the archive's row with an accent outline.
  ↳ code: app/src/screens/tables/table-row-solo.test.ts:1
- Screens 85 and 80, as drawn: «Open for 30 min / 1 h / 2 h / 4 h»; 80 shows the time left.
  ↳ code: relay/node/src/routes/tables.ts:133 · code: app/src/screens/tables/NewTable.tsx:47 · code: relay/node/src/lib/tables_feed.ts:211
- Screens 94, 95, 174: the result card names the winner: «You won / Nikos won / A draw».
  ↳ code: relay/node/src/lib/tables_engine.ts:79 · code: app/src/screens/tables/table-logic.ts:146-152 · map: app/src/screens/tables/Table.tsx -> app/src/screens/tables/table-logic.ts · doc: app/src/nd4/raw/s174-checkers-over-phone.gen.tsx:6 · doc: app/src/nd4/raw/s094-game-lost-phone.gen.tsx:6 · doc: app/src/nd4/raw/s095-game-draw-phone.gen.tsx:6
- Screen 96, as drawn: a player who left gets 2 min to come back, then the one who stayed wins; the card names nobody.
  ↳ code: relay/node/src/lib/tables.ts:30 · code: relay/node/test/tables_gone.test.ts:158 · doc: app/src/nd4/raw/s096-game-left-phone.gen.tsx:6
- Screens 97, 98, as drawn: pause when every player agrees, the clock stands up to 30 min; «1 of 3 passes».
  ↳ code: relay/node/src/lib/tables.ts:29 · code: relay/node/src/lib/tables.ts:31 · code: relay/node/src/routes/tables.ts:543-547 · code: app/src/screens/tables/table.test.ts:656
- **Owner 12.11.** Screen 87, the table's «…» menu, as drawn: «Pause», «New game», «Confirm moves» (owner 12.11).
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:9 · code: app/src/screens/tables/Table.tsx:288-301 · doc: app/src/nd4/raw/s087-table-more-phone.gen.tsx:6
- **Owner 12.11.** Screen 90: a move waits for «Confirm move» (with «Undo») when «Confirm moves» is on (default on phones), as on 87; screen 91: the magnifier on boards of 64 cells and the battleship sea.
  ↳ code: app/src/screens/tables/table-logic.ts:101-106 · code: app/src/screens/tables/Table.tsx:64 · code: app/src/screens/tables/Table.tsx:536 · code: app/src/screens/tables/table-logic.ts:110
- Screens 173, 181: the hints «you must take» (checkers) and «check · move the king» (chess).
  ↳ code: relay/node/src/lib/tables_rules.ts:28 · code: app/src/screens/tables/table-logic.ts:426 · code: app/src/screens/tables/table-hint-look.test.ts:17
- **Owner 12.11.** Screen 102: the watchers' pill shows their count only, no names; keep «players don’t see who».
  ↳ code: app/src/screens/tables/table-logic.ts:494-495 · code: relay/node/src/routes/tables.ts:225-230 · code: app/src/screens/tables/table.test.ts:634
- Screen 107, as drawn: the player at a solo table sees how far the guest is, «300 m away · you'll see the name after you accept», rounded up to 100 m.
  ↳ code: relay/node/db/095_seat_away.sql:1 · code: app/src/screens/tables/Table.tsx:439 · doc: app/src/nd4/raw/s107-table-solo-guest-phone.gen.tsx:6
- Screen 167 and the other `*-summary` sheets, as drawn: «Other tables nearby · 6 open within 1 km» and the score.
  ↳ code: app/src/screens/tables/table-logic.ts:418-420 · doc: app/src/nd4/raw/s167-dots-summary-phone.gen.tsx:6
- Screens 188, 256: free seats drawn dimmed, with the count of players still awaited.
  ↳ code: relay/node/src/routes/tables.ts:252 · code: app/src/screens/tables/table-logic.ts:413
- **Owner 12.11.** Screen 199, hangman, as drawn: a word of 4 to 12 letters.
  ↳ code: app/src/screens/tables/table-hint-look.test.ts:128 · code: relay/node/src/lib/tables_word.ts:88-89
- **Owner 19.11.** Screen 223, chapayev: the power slider comes back (owner 19.11 «Вернуть ползунок силы»).
  ↳ doc: tasks/T-006-screens-820.yml:19 · doc: tasks/T-006-screens-820.yml
- **Owner 15.10.** Feed tile, screens 31 and 35: a phrase the person liked stays in the feed with a visible «liked» mark (owner 15.10).
  ↳ code: relay/node/src/routes/feed.ts:553-555 · code: app/src/screens/feed-card.tsx:121
- **Owner 04.11.** Games: the accessibility set is required: the board readable in words, a move in two steps, the other's move announced, colour never the only sign; chapayev carries a “needs sight” mark (owner 04.11). Sheets: the board sheets 091, 102, 104, 107, 120 and the 12 «turn» sheets 165, 173, 181, 189, 197, 206, 215, 223, 231, 239, 247, 257.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:10 · doc: docs/accessibility-and-i18n_EN.md:39 · doc: docs/accessibility-and-i18n_EN.md:120
- **Owner 29.11.** Screens 65 and 59: a lost notice starts from the kind row on 59.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:16
- **Owner 29.11.** Screen 15 (tablet, laptop): the “Update” window stands over everything, the nav is closed until “Later” or “Update”.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:17
- **Owner 29.11.** Screen 31: remove the «fades» bar on the tile; only the mark “fades soon” stays, the designer draws it.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:18
- **Owner 29.11.** Screen 31 at 1920: no radius buttons in the head; the radius is picked only in the sheet 48.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:19
- **Owner 29.11.** Screen 37: no tile with the count of talks; «liked it» takes the full row.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:20
- **Owner 29.11.** Screen 39: a faded phrase shows the phrase's text and “Say it again”, without «2 talks opened» and «unless you keep them».
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:21
- **Owner 29.11.** Screen 124: the designer picks the words for «talk ended».
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:22
- **Owner 29.11.** Screens 49, 50: draw the help screens for the «?» button; the title as in the archive, «Liked».
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:23
- **Owner 29.11.** Screen 51: keep the chip with the phrase's language; how the card says “Fades” / “Fades soon” without hours is the designer's to draw.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:24
- **Owner 29.11.** Screen 52: the neighbour's name with the age, as on the sheet; the button leads straight into the talk with that neighbour and reads «Open talk» (the archive's word).
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:25 · doc: docs/newdesign4/OWNER_DECISIONS_RU.md:32
- **Owner 29.11.** Screen 53: the “Write a phrase” button stands on the card at once, visible without pressing the hand.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:26
- **Owner 29.11.** Screen 54: “Report as illegal” and “Block the author” (legal wording); “No discount given” has its own text on the report page.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:27
- **Owner 29.11.** Screen 62: no «Say it with this offer» button. Decision 07.12: screen 61 `composer-offer` is removed with the button (T-053).
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:28
- **Owner 29.11.** Ads (261 and others), behind the flag: the designer draws sample texts for the ad slot and the sponsored tile; the real ones come later.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:29
- **Owner 29.11.** Screens 128–145 («Me»): items, rows and texts are as in the app (the shots in `layouts/ours`); the look and components are the archive's (its sheets and layout in `layouts/`). Any edit of this brief on these screens (for example 130, 131, 138, 143) outranks the shot.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:30
- **Owner 29.11.** Screens 01–16 (Entry), 05a: draw the check step of the paper code at 390, 820 and 1440 next to screens 02–05. Our reading of the app, not the owner's word: after «I wrote it down» on screen 05 the person types back two of the code's four groups, a new pair each time; a wrong group gives an error; there is a back arrow to 05 and the link “Didn’t write it? Show the code again”.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:31 · code: app/src/i18n.ts:1191-1196 · code: app/src/screens/Register.tsx:7 · code: app/src/screens/Register.tsx:148 · code: app/src/screens/Register.tsx:175
- **Owner 29.11.** Screen 131: both the screen «How sosed keeps you safe» and the date under «New paper code» are needed.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:33
- **Owner 29.11.** Screen 30: show “district · distance from your place” under the place on the QR sheet; the designer writes the text for “no place chosen”.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:34
- **Owner 29.11.** Screens 160–254: the game start as on the sheet: «ready» per seat, the draw («You start · chosen at random»), the auto-start after 10 s («Starts by itself in 10 s»).
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:35 · doc: app/src/nd4/raw/s160-dots-start-phone.gen.tsx:6
- **Owner 29.11.** Screen 120: a talk can start a game; «Back to talk» leads back to the talk.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:36
- **Owner 29.11.** Screens 172, 180, 222, 265: the footer of a table that waits for a neighbour has both «Invite» and the line «seen within 1 km».
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:37
- **Owner 29.11.** Screen 181: show the talk's lines over the board, with a switch, as on the sheet (“Show messages on the board”).
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:38 · doc: app/src/nd4/raw/s181-chess-turn-phone.gen.tsx:6
- **Owner 29.11.** Solo puzzle: the archive draws it only for checkers (104, 105, 107, 279 «Checkers · yours»; on 106 only Checkers is a solo row). A solo puzzle for all games, one sheet per game in the checkers pattern. Redraw these sheets for every game: `ad-puzzle-solved` 820 and 390, `table-solo` 820, `table-solo-over` 820 and 390, with the solved state and the list row. Our proposal, not the owner's word: start with the game Dots (sheet 160) and battleship, which the app has; not to be confused with “Spots”, screens 71–77 (places on the map).
  ↳ code: app/src/screens/tables/solo-logic.ts:10 · map: app/src/screens/tables/Table.tsx -> app/src/screens/tables/solo-logic.ts · doc: app/src/nd4/raw/s106-tables-row-solo-phone.gen.tsx:6 · doc: app/src/nd4/raw/s104-table-solo-phone.gen.tsx:6 · doc: docs/newdesign4/OWNER_DECISIONS_RU.md:12 · doc: tasks/T-006-screens-820.yml
- **Owner 29.11.** Screen 138: on top, tiles of what moves along in the transfer, below the rows “Keys — safety codes stay” and “This device — forgets you” (owner 29.11; the app's words); the archive draws the rows «Talks / Keys / This device» instead. What moves: the profile (name, age, languages, age filter), your phrases, likes and blocks, hidden phrases, tables and the seats at them, spots and their messages, marks that you saw a lost pet, the list of talks with their members and the games inside talks, safety codes, the paper code; the tiles on top are this list. What won't move: the message history (the new device does not get it); the talk keys (a talk opens again on the new device and is finished when the other person agrees); matches that have not become a talk yet (they are opened again); the PIN (set again); place and recent places, theme and accent, language, tours, solo tasks, the setting for confirming moves, notifications and accepted documents stay only on the device where they were set. The old device forgets you after the transfer: its access to your profile is closed, and your identity and talk keys are erased there; place, theme and tasks stay on it.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:13 · code: relay/node/src/routes/transfer.ts:1-9 · doc: app/src/nd4/raw/s138-departure-1-phone.gen.tsx:6 · code: relay/node/src/routes/transfer.ts:22-23 · code: depth/core/transfer.ts:18-19 · code: app/src/i18n.ts:718-721 · code: relay/node/db/022_identity_and_sessions.sql:38 · code: relay/node/db/025_feed_and_stats.sql:12 · code: relay/node/db/030_likes_matches_blocks.sql:13-61 · code: relay/node/db/034_hidden_messages.sql:10 · code: relay/node/db/064_tables.sql:9-35 · code: relay/node/db/094_spots.sql:32-80 · code: relay/node/db/090_lost_seen.sql:17 · code: relay/node/db/031_chats.sql:5-20 · code: relay/node/db/082_chat_games.sql:9 · code: depth/core/seal.ts:410 · code: relay/node/src/routes/transfer.ts:458-485 · code: depth/web-platform/chat/chat_state.ts:63 · code: relay/node/src/routes/chats.ts:29 · code: relay/node/src/routes/chats.ts:91-97 · code: relay/node/src/lib/chat_keys.ts:22-31 · code: relay/node/src/routes/chats.ts:285-296 · code: relay/node/src/routes/chats.ts:388-392 · code: relay/node/src/lib/sessions.ts:138-146 · code: relay/node/src/lib/sessions.ts:176 · code: app/src/place.ts:7 · code: app/src/place.ts:19 · code: app/src/brands/sosed/theme.ts:20-22 · code: app/src/i18n-core.ts:22-23 · code: app/src/shell/tour-logic.ts:11 · code: app/src/screens/tables/solo-logic.ts:129 · code: app/src/screens/tables/Table.tsx:64 · code: app/src/screens/notif-logic.ts:12 · code: depth/core/legal.ts:83 · code: relay/node/src/routes/transfer.ts:464-471 · code: depth/web-platform/vault_keep.ts:49-54 · code: app/src/shell/App.tsx:321-329 · doc: docs/newdesign4/OWNER_DECISIONS_RU.md:40
- **Owner 29.11.** Screen 67, «Seen him?»: the sheet asks to move a map pin to the spot; instead, a point picked on the map by hand, no device location.
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:15 · doc: docs/newdesign4/LOST_SPOTS_EN.md:42-43 · doc: app/src/nd4/raw/s067-lost-seen-phone.gen.tsx:6

## To draw (sheets and states the archive lacks; phone 390, tablet 820, laptop 1440 unless said)
- The round's end: the step from `<game>-over` (the result over the final board) to `<game>-summary` (score and what next); the app opens the summary by a tap on the result.
  ↳ doc: docs/newdesign4/kit/sosed-design-2026-10-29/SCREENS_spec.md:653 · doc: tasks/T-006-screens-820.yml
- **Owner 19.11.** Screen 223, chapayev, with the power slider and the flick button.
  ↳ doc: tasks/T-006-screens-820.yml · doc: tasks/T-006-screens-820.yml:19
- **Owner 27.10.** Screen 250 without drag and turn: the fleet row, «Shuffle», «Ready».
  ↳ code: app/src/screens/tables/sea-place.ts:1-3 · doc: tasks/T-006-screens-820.yml
- **Owner 12.11.** Screen 65 with the «Found» kind lit and its row “Found at”.
  ↳ code: relay/node/db/096_feed_stray.sql:1-4 · code: app/src/screens/Composer.tsx:55 · code: app/src/i18n.ts:1514 · doc: app/src/nd4/raw/s065-lost-compose-phone.gen.tsx:6
- Screen 22: icons for the found-city rows and “more ways” (QR, a point); the archive has only the clock of «Recent».
  ↳ doc: app/src/nd4/raw/s022-place-phone.gen.tsx:6
- **Owner 29.11.** Screen 59: the composer has no topic choice; the server sets the phrase's topic (Neighbours / Activities / Things) from its text; the filter of sheet 35 «All / Neighbours / Activities / Things» works by this topic (owner 29.11).
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:11 · doc: app/src/nd4/raw/s059-composer-phone.gen.tsx:6 · doc: app/src/nd4/raw/s035-help-feed-2-phone.gen.tsx:6
- Screen 59 and 37: the phrase limit is 128 characters (the counter on sheet 59 says «58 / 140»).
  ↳ code: relay/node/src/lib/feed_verdict.ts:43 · doc: app/src/nd4/raw/s037-my-phrase-phone.gen.tsx:6 · doc: app/src/nd4/raw/s059-composer-phone.gen.tsx:6
- **Owner 17.11.** A refusal for a link or a phone number, on every place people write (phrase, name, table name, a line at a table, game word; spot is our addition): the words and a button “Make an offer” (owner 17.11). No archive sheet draws this refusal yet: 060 is the hourly limit, not it; 059 (composer) is the first place. The button shows only when ads are on; without ads, the words alone. Our proposal, not the owner's word: take the card of 038 «Not published», add the button, and use the same card in the other places.
  ↳ doc: tasks/T-005-offer-button.yml:9-11 · code: relay/node/src/lib/moderator.ts:58 · doc: app/src/nd4/raw/s038-phrase-rejected-phone.gen.tsx:6
- **Owner 02.11.** Offer card, screen 62: the venue's promo code on the card; the head «…» menu with “No discount given” (owner 02.11).
  ↳ code: app/src/screens/feed-card.tsx:252 · code: app/src/i18n.ts:1300 · doc: app/src/nd4/raw/s062-offer-card-phone.gen.tsx:6
- Screen 43: the way into search from the feed's row.
  ↳ doc: app/src/nd4/raw/s043-feed-search-phone.gen.tsx:6
- Frames the archive does not draw (from our open questions): 37 with a phrase of 128 characters; 37 in the «checking» state; 49 and 50 at 1440, the pressed state of the hand in the feed's head; 51, what «?» opens; 31 at 390, where the note under the feed's head “Nothing near yet — showing within 3 km” stands (it appears when the chosen radius is empty and the feed itself showed further).
  ↳ doc: docs/newdesign4/BRIEF_REWORK_EN.md:328 · doc: docs/newdesign4/BRIEF_REWORK_EN.md:330 · doc: docs/newdesign4/BRIEF_REWORK_EN.md:344 · doc: docs/newdesign4/BRIEF_REWORK_EN.md:347 · doc: docs/newdesign4/BRIEF_REWORK_EN.md:360 · code: app/src/screens/Feed.tsx:358-359 · code: app/src/i18n.ts:593 · code: app/src/i18n.ts:1727
- **Owner 18.11.** Screen 127 and the age step of the wizard: after the age goes from 20 to 21 it cannot be raised again for 365 days, and it never goes back below 21 (owner 18.11). The sheet says only «Age — twice a year»: draw the refusal state with its words.
  ↳ code: relay/node/src/routes/profile.ts:146-148 · code: relay/node/src/routes/profile.ts:146 · code: relay/node/src/routes/profile.ts:154 · doc: app/src/nd4/raw/s127-me-profile-phone.gen.tsx:6
- Widths: behaviour at 1000–1439, 1920, 2560, phones 360 and 430, tablets 600–819 as in item 1 (the designer confirms 600 or names another edge); window heights below 900 and above 1180 (item 1).
  ↳ doc: docs/newdesign4/kit/sosed-design-2026-10-29/README_design.md · code: app/src/screens/me/Place.tsx:188-197 · code: app/tokens/wide.css:17
- Keyboard focus on every component (the markup has no `:focus`); loading, error and empty where not drawn (item 3).
  ↳ doc: docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html
- The place map: its loading state, the scale per radius, a frame in the 1440 right pane (items 4 and 5).
  ↳ code: app/src/screens/me/Place.tsx:47 · code: app/src/screens/me/Place.tsx:191 · code: app/src/screens/me/place-map.ts:74 · map: app/src/screens/me/Place.tsx -> app/src/screens/me/place-map.ts
- Russian texts, or at least the wrapping rules of titles, buttons and captions (item 7): “Пропустить” (the app's Russian text) is cut on screens 17–20.
  ↳ code: app/src/i18n.ts:15 · code: app/src/nd4/texts/wizard-1.ru.json
- Motion between screens and for a sheet, a panel and the radius change (item 8): the markup has two transitions only.
  ↳ doc: docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html · code: app/src/shell/layers.tsx:28
- Open questions that ask for a frame are drawing asks too: 14/15 (the neighbro brand picture), 44 (two frames), 46/64/261 (undo toast), 49/50 (help screens and their title at 1440). Already decided by the owner on 29.11, the decision is in «Wishes»: 37 (no tile with the count of talks, «liked it» takes the full row), 131 (both the screen «How sosed keeps you safe» and the date under «New paper code» are needed), 05a (draw the check step of the paper code).
  ↳ doc: docs/newdesign4/BRIEF_REWORK_EN.md
- **Owner 07.12.** Solo game for 10 games (in the app only Dots and battleship have it): there are no sheets, so this is a drawing ask (the owner's decision of 29.11 is in «Wishes», :201; the question is closed in «Found along the way», :444, sheets are needed before code). Games without sheets, ids as in the app: checkers (checkers), chess (chess), durak (durak), hangman (hangman), backgammon (backgammon), dominoes (dominoes), chapayev (chapayev), reversi (reversi), four in a row (four), poker (poker). For each game, in the pattern of the Dots and battleship sheets (`ed-solo-dots-*`, `ed-solo-sea-*` on the canvas): `ad` 390 and 820 (the «solved» ad), `table` 820 (the table with the puzzle: «Your move», the condition, the board, «Remove puzzle», «Again»), `over` 390 and 820 (the result: «Solved!», «Again», «Next»), a row in the tables list (the solo row, like «playing alone · …»). The positions and move counts below are our proposal to the designer, not the owner's word; we have no ready positions, the designer draws any correct one:
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:12 · doc: docs/newdesign4/BRIEF_REWORK_EN.md:201 · doc: docs/newdesign4/BRIEF_REWORK_EN.md:457 · code: depth/core/new_table.ts:21-32 · code: app/src/screens/tables/solo-logic.ts:9 · doc: app/src/nd4/raw/s104-table-solo-phone.gen.tsx:6 · doc: tasks/T-044-solo-all-games.yml
  - checkers (checkers): win in 2 moves (archive: «win in 2», «puzzle 14 · easy», sheet 104); the position is the designer's choice.
  - chess (chess): mate in 2 moves; the position is the designer's choice.
  - four in a row (four): make four in a row in 2 moves.
  - reversi (reversi): take a corner and flip at least 4 discs in 2 moves.
  - durak (durak): beat off all cards of one attack with the given hand in one round (podkidnoy, 36 cards).
  - hangman (hangman): guess a 5-letter word with at most 3 misses, two letters open.
  - backgammon (backgammon): bear off checkers in 2 given dice rolls (the dice are shown on the sheet).
  - dominoes (dominoes): play all tiles of the hand in 3 moves (double-six).
  - chapayev (chapayev): knock out 2 of the opponent's pieces in 3 flicks (the power slider and the flick button, as on sheet 223).
  - poker (poker): from your two cards and the board pick the winning action in 1 move (chips, no money).
  The designer is asked to confirm the goal, the move count and the condition caption for each game (as for Dots: «Close 3 cells in 4 lines»). Not to be confused with “Spots”, screens 71–77 (places on the map).

## Disputed (the archive against an owner decision or itself; the designer decides)
In these places our app and the archive sheet differ and the right answer is not obvious. The designer decides.
- Screen 16 «site» (390 and 820): the archive picture shows a splash with the mark and an «Open sosed» button, while the archive HTML under the same caption is the landing «The people on your street.» with tiles. The designer decides which of the two is screen 16; the other gets its own sheet. — decided by the owner 30.11: screen 16 is the website landing page, not the app; it is out of the app design brief (the owner: we are here for the app design, not the landing).
  ↳ doc: docs/newdesign4/kit/sosed-design-2026-10-29/png/phone-kypros-day/016-site.png · doc: docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html · doc: scripts/designer-pack/compare-layouts.py

## Open questions (12)
The designer decides; answer with a sheet or in words.

- tablet, all: Decide: in the archive the top is 62 px, for a status bar; the app has none, we take 16 px — keep 16 px or name another gap. — decided by the owner 30.11: 16 px. (owner 29.11) (see «Found along the way», item «01.11, tablet: top gap.»)
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:39
- 14, 15: Decide: is the brand name drawn as text or as a picture, and what is the picture for the second brand, neighbro. — decided by the owner 30.11: only the sosed brand (neighbro is out of the design), the name as text. (owner 29.11) (see «Found along the way», item «01.11, screens 14 and 15: «sosed» in the markup.»)
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:39
- 31: Decide: which tile family draws a phrase with a discount, since the archive's tile has no discount badge (the app keeps the old one). — decided by the owner 30.11: the archive tile with a «−15%» badge. (owner 29.11) (see «Found along the way», item «01.11, screen 31: what the archive's tile lacks.»)
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:39
- phone nav, 39 screens: Decide: should the active tab be blue on the phone and terracotta on tablet and laptop, or one colour everywhere. — decided by the owner 30.11: the theme accent at every width. (owner 29.11) (see «Found along the way», item «01.11, phone nav.»)
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:39
- 44 at 820 and 390: Decide: should the tablet frame show an empty talks pane when the list is empty. — decided by the owner 30.11: no, only the empty list; the pane from 1440. (owner 29.11) (see «Found along the way», item «02.11, screen 44 at 820 and 390: empty pane.»)
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:39
- 44: Decide: should a frame of the tables pane be drawn with its own words, since the pane says “Pick a talk on the left”. — decided by the owner 30.11: yes, a tables-pane frame of its own with the app's words. (owner 29.11) (see «Found along the way», item «02.11, screen 44: words.»)
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:39
- 46, 64, 261: Decide: should the undo toast on 64 and 261 be drawn with its running 5 s bar (the archive freezes it at 64%). — decided by the owner 30.11: yes, on 46, 64 and 261, the bar runs 5 s. (owner 29.11) (see «Found along the way», item «02.11, screen 46: toast.»)
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:39
- 51 (tablet): Decide: should the “more nearby” list under the phrase's card stay gone, as in the archive. — decided by the owner 30.11: no, only the card. (owner 29.11) (see «Found along the way», item «02.11, screen 51: “more nearby” on the tablet.»)
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:39
- 46, 79: Decide: which colour is right for the icon that has two colours in some themes of the archive. — decided 30.11 (Claude by the facts, the owner: you can decide it yourself): 46 — #1d1a17, 79 — #1f4e9c. (owner 29.11) (see «Found along the way», item «02.11, two icons one token cannot tell apart.»)
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:39
- 49, 50 at 1440: Decide: the rail covers the likes list title — is it a gap in the layout, and what should the title area look like. — decided 30.11 (Claude by the facts): a hole; the likes title sits in the column right of the menu. (owner 29.11) (see «Found along the way», item «02.11, screens 49, 50 at 1440: the rail.»)
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:39
- 215: Decide: which words go on a bone that fits one end and on “no bone fits · take from the pile”, or keep the hint only for both ends. — decided 30.11 (Claude by the facts): a hint in all three positions, the words are ours. (owner 29.11) (see «Found along the way», item «Screen 215 dominoes «place the 6·2 on»)
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:39
- 249: Decide: on the phone, does my own sea go behind a button («My fleet · 3 left») or stand beside the other's, as in the app now. — decided 30.11 (Claude by the facts): own sea behind the button, the rival's sea full width. (owner 29.11)
  ↳ doc: docs/newdesign4/OWNER_DECISIONS_RU.md:39

## Found along the way

### Our debts (internal, not in the pack)
- Offers: nothing checks them today; by the owner's rule the model will. A refusal counts toward a pause; offer link openings are counted, never who. [closed: line 83]
- Screen 48: the app still offers 100 m. [closed: line 98]
- Complaints: the app counts card complaints instead of a person reviewing them. [closed: line 110]
- Screen 146: the app has no appeal step. [closed: line 112]
- Screen 102: the node still sends watchers' names (relay/node/src/routes/tables.ts:225-230). [closed: line 140]
- Screen 158 and section «Entry» 01–16: wiring not done. [closed: 158 — line 83; «Entry» — question 28]
_History: items below were written as the work went; where one differs from the four sections above, the sections above hold (checked 20.11 against code and memory)._
- [QUESTION] **09.11, screen 65 «Lost a pet»: the way in.** The archive reaches 65 only from its own kind row (Phrase / Lost / Found); 59 «New phrase» has no such row. The app opens 65 at `/write/lost`, its «Phrase» goes back to 59. Needed: where a person starts a lost notice (59's row, the «+» button, the feed's menu). [question 1]
- [DECIDED 12.11, built] **09.11, screen 65: «Found».** The node takes a found mark on one's own lost notice only, not a notice of a thing someone found. The tab is not drawn. Needed: is «I found someone's pet» a notice of its own. Owner 12.11 «Сделать объявление «нашёл»»: the node's kind `stray` (db/096) lives as a lost (three days, the one slot, extended, taken down by complaints, closed as found); the tab «Found» on 65 lights by it, its row «Found at», the feed tile badge «Found» (tests feed_publish «a stray», lost-compose.test.ts, 13.11). [closed: line 120, 164]
- [QUESTION] **01.11, tablet: where it starts.** The tablet frame is 820, the app's old layout starts the tablet at 834.
  One number is needed: from which width the tablet layout applies (see item 1). [closed 11.12: the tablet layout starts at 820, the archive's tablet frame (line 28); T-006.8]
- [QUESTION] **01.11, tablet: top gap.** In the archive a screen starts at 62 px because a device status bar (9:41) is drawn
  on top. The app has none: it takes 16, as at the sides. Confirm. [question 2]
- [QUESTION] **01.11, tablet: the 80 px rail.** Shown only beside the screens already taken from the archive (the place map);
  the other tablet screens are still the old layout. Items 1 and 2 are needed to move them without guessing. [closed: line 60]

- [QUESTION] **01.11, screen 22 «Your place»: what the archive lacks.** The app has «Place by QR» (a café or square code) and
  «paste a point from a map»; the archive has no tiles for them, QR is only named in the caption at the bottom. Needed: where they go. [closed: line 122, 166]
- [DECIDED 12.11, built] **01.11, screen 22: what the app lacks.** Owner 12.11 «На устройстве, 3»: the last three places chosen are kept on the device only (app/src/place.ts `place.recent.v1`, newest first, the same point once) and stand as the «Recent» rows above the QR and map-point rows; test place-recent.test.ts. The radius chips were already on the screen. [closed: line 122]
- [RESOLVED] **01.11, screen 22 on the laptop — answered.** The narrow column is the intent: the archive gives it `max-width:560px`
  and the `data-form` mark. Done so. Left: is every form screen on the laptop a 560 column (see item 1)? [closed: line 33]
- [RESOLVED] **01.11, screen 22: «Where I am now».** The app does not take the place from the device: on a press it says it
  cannot yet. A decision is needed: ask the device for its location (and what to show when the person refuses) or drop the tile. [closed: line 104]
- [QUESTION] **01.11, screen 22: the row icon.** «Recent» in the archive has a clock. The app shows found cities and «more ways»
  (QR, a point) with the same row; a clock does not fit there. Icons for these rows are needed. [closed: line 166]
- [QUESTION] **01.11, screen 15 «Update» on the tablet and the laptop.** In the archive the window stands in the panel, with the nav
  visible at the left. In the app it is a window over everything: the nav is closed until the person picks «Later» or
  «Update». Confirm that is the intent, or should the nav stay usable. [question 3]
- [QUESTION] **01.11, screens 14 and 15: «sosed» in the markup.** The archive writes the brand name as text. The app puts it in
  itself; there are no pictures for the second brand (neighbro). [question 4]
- [QUESTION] **01.11, screens 17–20 «How it works»: «Skip» does not fit.** The archive gives «Skip» a 46 px width; the Russian
  «Пропустить» is cut to «Пропуст». The mockup's texts (phrases, «Eleni, 34», tables) are taken as is and translated
  by the developer. Needed: a link width by its text, or a shorter Russian word (see item 7). [closed: line 188]
- [QUESTION] **01.11, screen 31, the phrase tile: the «fades» bar.** In the archive each tile's bar has its own length (how
  long the phrase has left). The node does not send another person's remaining time, only a “fades soon” flag for
  the last 65 minutes (owner's decision of 23.09, §8.11). Now the bar is full, and short in the last hour. Needed:
  keep it so, drop the bar, or draw “fades soon” another way. [question 5]
- [QUESTION] **01.11, screen 31: the phrase's font size.** The archive has 25 px up to ~20 characters, 21 px up to ~40,
  18 px longer. The owner's decision of 26.10 says 25 up to 40, 21 up to 100, 18 longer; kept so. One rule is needed. [closed: line 102]
- [QUESTION] **01.11, screen 31: what the archive's tile lacks.** The app's tile had a one-tap «like», the mode word and the
  discount badge. The archive's tile is only distance, likes and text; liking is on the open phrase. Done so. The
  discount tile stays the old one: its family in the archive is not found yet. [question 6]
- [RESOLVED] **01.11, screen 31: the All / Neighbours / Activities / Things filters.** The composer (59) picks no topic and a
  phrase has none. Needed: where the topic comes from (picked when writing — then a composer frame with it; or the
  node decides) and what a person sees on an empty filter. [closed: line 168]

- [QUESTION] **01.11, screen 31: the head.** The archive's row has no search and no menu; search screen 43 is drawn, the way into it is not.
  The menu's «New table» and the line «about ten people nearby» are not drawn on this screen either. For now search and menu
  stand beside the archive's row, the line under it. Needed: where they go. [closed: line 106, 176]
- [RESOLVED] **01.11, screen 31 at 1440: the Talks pane.** The archive's feed takes the whole width, four columns, no pane; the app keeps the
  pane at the right (the owner's 25.10 three panels were about 1920). Needed: does it stay at 1440. [closed: line 106]
- [QUESTION] **01.11, radius buttons at 1920.** Removed with the old head: screen 31 has none. The radius is picked in the sheet. Needed: confirm. [question 7]
- [RESOLVED] **01.11, ad slot in the laptop nav.** The laptop file's screen 283 draws «ad slot, sidebar, 200×200» under the tabs.
  The app has none. Needed: is it shown, and what is in it when there is no ad. [closed: line 108]
- [QUESTION] **01.11, phone nav.** The current tab's mark is blue `#2f5a8f` on all 39 phone navs, terracotta on tablet and laptop.
  Taken as drawn. Needed: confirm the difference is meant. [question 8]

- [DECIDED 12.11, built] **02.11, screen 42.** Owner 12.11 «Как в архиве»: the archive's words «No connection», «Phrases will show up when you’re back online», «We’ll also try again by ourselves» (the generator keeps the line as `note`, nd4-extract.py); the failed feed is asked again by itself at 5, 10, 20, 40 s, then every 60 s, and at once when the device is back online (Feed.tsx, feed-scroll retryDelay; test feed-retry.test.ts). [closed: line 20]

- [DECIDED 12.11, built] **02.11, screen 79.** Owner 12.11 «Строка архива + метка»: a «plays alone» table is the archive row (TableNearby: «plays a puzzle, join?», «Join») marked by the accent outline of the old tile (kit.css `li[data-solo]`; test table-row-solo.test.ts). One's own tables and the wizard's preview keep the tile. The distance: «300 m · plays a puzzle, join?», measured on the device to the table's published centre the list already gives (privacy §6), none without a chosen place (table-row.tsx; test table-row-solo.test.ts, 13.11). [closed: line 124]

- [RESOLVED] **02.11, location: policy (owner).** We have no location detection: we do not ask the device for this data. A person types the place; we do not guess it. Do not draw «find my location» buttons or states, permission prompts or refusal screens. Screen 22's «Where I am now» tile does not fit this: replace or remove it (this decision closes the item above). The app still keeps the tile and says it has no location (Place.tsx:252-255); the designer's answer is pending. [closed: line 104]

- [QUESTION] **02.11, screen 37: «talks opened».** The node does not give how many talks a phrase of one's own opened, and an inbox row has no phrase id. The tile is off; half of the row beside «liked it» stays empty. Needed: the node gives the count, or the tile goes and «liked it» takes the row. [question 9]
- [RESOLVED] **02.11, screen 37: «Keep 2 h longer».** The node extends only a lost notice (by 3 days, up to 3 times), not a phrase. The button is off. Needed: a decision on extending a phrase; for now the row holds only «delete». [closed: line 116]
- [QUESTION] **02.11, screen 37: a long phrase.** The archive has 30 px on a short phrase; 128 characters are not drawn. Longer ones take the feed tile's sizes (21 and 18 px). Needed: a size rule. [closed: line 178]
- [RESOLVED] **02.11, screen 37 at 1440: the Talks panel.** The archive draws no panel beside this screen; the screen covers the app's. Needed: a decision together with the 1440 panel question above. [closed: line 106]
- [QUESTION] **02.11, screen 36: delete while checking.** The archive's tile has no cross; the tile opens screen 37, delete is there. Screen 37 with «checking» is not drawn in the archive: the label is the tile's, no fade line. Needed: a frame. [closed: line 178]
- [RESOLVED] **02.11, screen 262: the ad slot.** The empty feed with «Ad slot» is not shown: it is a reserve (the archive's brief says what to show is decided separately), and a dashed box is not for people. Screen 41's block in 262 is the same, checked by a test. [closed: line 108]

- [QUESTION] **02.11, screen 38: refused phrase.** «Nothing is counted against you» is left out: `refusePhrase` remembers the refusal. Only the generic reason is shown; the rules row is off, the composer has no route to the rules. [closed: line 83]
- [QUESTION] **02.11, screen 39: faded phrase.** «2 talks opened» and «unless you keep them» are not node data; “Say it again” is off: the composer takes no starting text. [question 10]
- [QUESTION] **02.11, screen 63: offer exit.** «Nobody on sosed sees that you opened it» is not shown: NOT VERIFIED that it holds. [closed: line 83]
- [RESOLVED] **02.11, screens 267, 272: ad slot.** Not drawn, same as screen 262. [closed: line 108]
- [QUESTION] **02.11, screen 158: stopped offer.** Not wired: `cabinet/Offers.tsx` has no such state. [closed: line 83]
- [QUESTION] **02.11, screen 124: talk ended.** The app's words are kept, not the archive's. [question 11]

- [QUESTION] **02.11, screen 44 at 820 and 390: empty pane.** The app has the pane on wide only: at 820 talks open the first one, a phone has no pane. Needed: whether to show the tablet frame when the talks list is empty. [question 12]
- [QUESTION] **02.11, screen 44: words.** “Pick a talk on the left” replaces «Pick a phrase or a talk»: a phrase does not open in the app's pane. Tables keep the app's words; the archive's icon (a bubble) serves both zones. Needed: a frame for the tables pane. [question 13]
- [QUESTION] **02.11, screen 46: toast.** The archive's bar is frozen at 64%; here it runs 5 s (`UNDO_HIDE_MS`). Screens 64 (feed with «Lost») and 261 (ad reserve) draw no toast and are not closed by this batch. [question 14]
- [QUESTION] **02.11, screens 49, 50: «?» and words.** The «?» button is drawn but does nothing: no help screens yet. The title stays the app's «Я в деле» / “You're in on”, not the archive's «Liked». «4 still here» shows only once the whole list is loaded. An offer's tile has no badge: the discount stands beside the distance. [question 15]
- [QUESTION] **02.11, screens 49, 50 at 1440: the feed's head.** The list stands under the feed's head with the talks pane (decision of 28.10), not under 49's head with its back button. The hand in the head is pressed only by aria-pressed: the archive draws no state for it. At 820 and 390 the head is 49's. [closed: line 178]
- [QUESTION] **02.11, screen 49: skeleton.** The grey loading tiles stay old (`k-tile k-ghost`): the archive has no loading of this screen. [closed: line 184]

- [QUESTION] **02.11, screen 51: what is not drawn.** «?» is drawn but does nothing: no help screens yet. «fades in 3 h» became “Fades”/“Fades soon”: the node gives only `soon`. At 1440 the feed beside it is not dimmed (55 % in the archive). «Like sent…» is the app's word (`web.card.liked`), not the archive's. A third chip was added: the phrase's language when it differs (not in the archive). Needed: a decision on the chip. [question 16]
- [QUESTION] **02.11, screen 51: “more nearby” on the tablet.** The list under a phrase's card is gone: the archive has none. [question 17]
- [QUESTION] **02.11, screen 52: the name.** «Eleni, 34»: the node's talks give a name and no age; only the name is shown. The button says the app's «Talk», not «Open talk». Reopening an already matched phrase shows screen 51, not 52: the card does not know of the match. [question 18]
- [QUESTION] **02.11, screen 53: when the sheet shows.** Pressing the hand opens it, as the archive draws; before, «Write a phrase» stood on the card at once. `crowd.mjs` line 333 counts `need-say` on the open card (`p.need`), now 0; nothing reads that value, and the crowd's `card-need` shot shows the card without the sheet. `scripts/flow` was not edited in this batch. [question 19]
- [QUESTION] **02.11, screen 54: words and panels.** «Report» stays “report as illegal” and «Block» stays “Block the author”: the app's words (an Art. 16 DSA notice). «Report» and «Block» still open the old panels (`k-stack`, `k-field`) until map rows 57 and 8 (screen 56), so `.k-sheet-title`, `.k-two`, `.k-check` were not removed. [question 20]
- [RESOLVED] **02.11, an offer's card.** Taken from family 62 on 02.11. [closed: line 174]
- [QUESTION] **02.11, two icons one token cannot tell apart.** Screens 46 and 79: the same icon tag with the same parent style has two colors in some themes of the archive; the app shows the more frequent. List: `python3 -I scripts/design/nd4-extract.py --colors`. In the same list, places a theme's file does not draw (a mark's dot, a card's section): the app draws them with the color that value has elsewhere in that theme. [question 21]

- [RESOLVED] **02.11, owner's decisions.** Filters of screen 31: the author picks the topic in the composer; a composer frame with the choice is needed from the designer. «Talks» panel at 1440: as in the archive, no panel, panel from 1920. «Keep 2 h longer» of screen 37: not given, no button. Search and menu of screen 31: stay next to the row. Ad screens 261, 262, 263, 267, 271, 272: behind a flag, not visible to people. Screen 44: wide only. Screen 52 after a reload: the node gives the match. [closed: line 168, 106, 116, 108]

- [QUESTION] **02.11, screen 62: the offer's hand.** The archive's «Say it with this offer» opens composing, as drawn; the old «I'm in» on an offer is gone. How a phrase is tied to the offer is not drawn and the node has no such link: the composer opens empty. Needed: what the button means. The card has no “more nearby” any more. The offer's tile in the feed stays old: no family of it in the archive. [question 22] [DECIDED 07.12: no button (29.11), screen 61 removed — T-053]
- [QUESTION] **02.11, screen 52: reopening.** Reopening a matched phrase now shows 52: the node gives `match_id` on the card (replaces that part of the line above). «Talk» opens the talks list, not that talk. Needed: confirm or open the talk itself. [question 23]
- [QUESTION] **02.11, ads behind the flag.** `VITE_ADS` off: no slots. On: the slot carries the archive's annotation words as drawn, and the sponsored tile (261) a sample text. Needed: real words before the flag is ever on. [question 24]
- [QUESTION] **02.11, screen 31 at 390: the quiet label.** The «quiet» line stands under the head: not drawn so in the archive. Needed: its place. [closed: line 178]
- [QUESTION] **02.11, screens 49, 50 at 1440: the rail.** The rail covers the title of the likes list. Developer's defect or layout gap: to be measured when this family is next opened. [question 25]

_(grows)_
- [RESOLVED 02.11] Screen 62: the venue's promo code is shown in the card's terms line. The archive has no promo code; a drawing is needed if the terms line does not suit. [closed: line 174]
- [RESOLVED 02.11] Screen 62: “No discount given” is the third row of the «…» menu on a venue's offer (screen 54) and opens the report page `report.html` with the kind and id; the e-mail there is optional, without it the person gets a code. The archive has no such row; the icon stays from block. [closed: line 174]
- [QUESTION] `report.html` is written for illegal content and in English: does «no discount given» need its own text? Today the page itself says a refused discount is filed from the offer and goes to a different place, and promises that a person reads every report. [question 26]
- [RESOLVED 02.11] Screen 63: the exit opens in the same tab; direct `/o/…` links stay without the report button, no PIN and no anonymous report. [closed: line 83]
- [DECIDED 12.11b, answer in «Our edits» / «Wishes» above; was QUESTION 06.11] Screens 11–13 (moving here): the archive draws a 5-digit code on a digit keypad and «the same 4 pictures» to compare; the move protocol gives a 9-character code of letters and digits (depth/core/move_flow.ts:16 MOVE_CODE_LENGTH) and 4 check characters. Either the drawing takes 9 cells and a letter keyboard with characters to compare, or the protocol changes (shorter code, pictures) — a protocol change touches the web, depth and the node. The screens stay on the app's own drawing (Arrival.tsx) until then. Decided: the 4-sign check with «Same / Different», as on screen 140 (see «Our edits»). [closed: line 100]
- [QUESTION 06.11] Section «Me» (128–145), mismatches with the archive from the previous session, not yet checked against shots: the «Away» durations differ from the archive; the language tile's line differs; «back» on screen 141; hubs, PIN and paper code drawn differently; «350 m» untranslated; the statements list is cut; the «Community rules» row is missing. Screen 143 (`Away.tsx`) waits for the owner's word: the archive's ready markup does not fit it. [question 27]
- [QUESTION 06.11] Section «Entry» (01–16), same source: screen 05a is the app's paper-code check step with no archive sheet (see line 236); the register tile lost its testid; screens 01, 09–13 and 16 are not wired (11–13: see the moving item above). [question 28]
- [SHOT 07.11, fixed] Screen 125/126 «Me» is now the archive markup at 390/820/1440 (family me-hub, flow-wide-085213 against the archive shots): one column, 6 tiles 3×2, value lines, footnote, rail; no right «Profile» pane at 1440. Not done: the «You now» block (live phrase, own table) is left out — GET /identities/me gives a phrase only its id and life, no text, and no table; the dots on «Security» and «Documents» are never lit — the node has no «something waits» mark. The pane code in Departure.tsx is no longer reached from Me: removal waits for the owner. [closed: line 20]
- [SHOT 07.11, fixed] Screen 113 «Talk», 1440: three panes as the archive — the rail, the talks list 400px, the talk takes the rest (the talk pane is the archive markup, chat-laptop.gen.tsx); a talk opened as its own screen at a wide width stands in the inbox beside the list. The reactions are five in a row as the archive: Wave, Good (the deal sticker), Thanks, Coffee?, Play; the «wow» sticker is out of the row. Not done: the «you both liked» chips over the list (the node has no such list), the «350 m» distance (a talk has nothing to measure from), the list's «?» stands over the panel, not in it. [closed: line 20]
- [SHOT 07.11, fixed] The rail at 1440 now reaches the window's foot on every screen (the .tabbar.nd-nav-laptop rule in the generator nd4-extract.py); on 113 it stood short. [closed: line 20]
- [SHOT 07.11, fixed] Screen 82 «No open tables»: the middle is the archive markup (tables-empty.gen.tsx), the same at three widths; the radius in the line is the app's tables radius, not the archive's «1 km». [closed: line 20]
- [SHOT 07.11, fixed] Screens 83–84 «New table», steps 1–2: the archive markup at 390/820/1440 (families new-table-game, new-table-how, new-table-set-on/off). At 820 and 1440 the wizard is a screen of its own beside the rail, as the archive draws it, not a pane beside the tables list (the 1440 decision from the old sheets is overruled by the archive). Not done: the help «?» in the head (the wizard has no tour), «about 20 min» in the caption (the node knows no duration), «Tavli is for two» is replaced by the seat count; the archive has no letters-left count on the name, so it is removed. Step 3 (85): the item below. [closed: line 20]
- [DECIDED 12.11, built 13.11: owner «Срок на узле»; POST /tables open_for 30/60/120/240 (db/097), the row drawn from the archive with 2 h lit, the node stands everyone up and closes the table when it runs out (tests tables_open.test.ts, tables.test.ts «Open for»); the time left on screen 80 is not drawn yet] Screen 85 «New table», step 3: the row «Open for 30 min / 1 h / 2 h / 4 h» is not drawn — the node takes no time to live for a table (POST /tables: game, variant, seats, place, radius, name), a table lives while someone sits at it. Is a time wanted: then it is a node field and a migration. The rest is the archive's: the «how neighbours see it» card with the seat dots, «How far» is a working choice of the node's four radii (300 m, 1 km, 3 km, 10 km; before, a table was always set at 1 km), the line about the name, «Open table»; at 820/1440 the screen stands beside the rail. [closed: line 126]
- [BUILT 13.11: «1 h 40 min left» is drawn from the node — GET /tables `mine` carries open_until; «move · 4 min» still is not] [SHOT 07.11] Screen 80 «Mine»: the person's tables are now the archive's rows — a table where the game is on as the lit row, one waiting for neighbours as the plain row with seat dots; no more tile grid. Not drawn: «1 h 40 min left» and «move · 4 min» — the node knows neither a table's time to live nor a move's time (the same question as «Open for» on 85); the «Waiting for neighbours» label above the waiting rows is not there yet. [closed: line 126]
- [SHOT 07.11] Tables at 1440 (79–81): the archive has one centred list column and no right pane; ours has the list and an empty «Nothing open» pane on the right where a table opens. Reworking the whole section's layout is a step of its own; left as is for now. [closed: line 20]
- [SHOT 07.11] Screen 81: the note on top of the list is now the archive's form — a bold line, a soft second one and a cross that hides it until the next visit. Our occasion differs: not «that table just filled up» (the node does not tell a seeker that) but «no more new tables this hour» after the node's 429. The crowd has no shot: it never reaches the hourly cap. [closed: line 20]
- [SHOT 07.11] Screens 103 and 106: a table nearby is always the archive's row now. The button says «Sit» while a seat is free; «Watch» when none is (103); «Join» with the line «plays a puzzle, join?» when the neighbour plays alone (106). Before, a solo table was the old tile with a mark. [closed: line 20]
- [SHOT 07.11, fixed] Screen 149 «Check your inbox»: the archive markup at 390/820/1440 (family cab-sent). The line names the e-mail typed on 148 and the link's 15 minutes from the node . Not done: the countdown «Send again in 0:45» — the node has no resend timer; the button is «Send again» with no clock and goes back to 148, where a request over a ceiling is refused with its wait. After a reload of /adv/sent the e-mail is not known (the tab keeps it in memory only), the line says «your e-mail». [closed: line 20]
- [DECIDED 12.11b, answer in «Our edits» / «Wishes» above; was QUESTION 10.11] Screen 114 «Talk · stickers»: the archive draws a panel of 12 stickers (hi, good, thanks, coffee?, thinking, rematch, star, smile, sunny, let’s play, your move, wow) and «6 a minute»; the owner's set of 13.10 is 8 (hi, thanks, deal, wow, coffee, good move, rematch, give up; depth/core/sticker.ts STICKER_IDS), the node keeps no sticker ceiling (not verified on the node). Which set: the archive's 12, then the SDK set and its words change; or the 8, then the panel is drawn with 8. Until the word the talk keeps its strip of five (screen 113). Decided: the owner's set of 8 (see «Our edits»). [closed: line 92]
- [QUESTION 10.11] Screen 131 «Security»: the row «How sosed keeps you safe» leads to no screen in the archive; ours opens «Documents» (144). Under «New paper code» the archive writes «made in May» with a dot; the device does not keep when its code was made, so the line is blank and there is no dot. Is a screen of its own «how we keep you safe» wanted, and the code date (then kept on the device when the code is issued). [question 29]
- [DECIDED 12.11b, built 13.11: the row is drawn on the current-PIN step and opens the paper-code restore (screen 10) over Me; the device rises as a clean one, the new PIN seals the vault; from the code on there is no «back» (the node has already frozen this device's session) and a code of another identity is refused; a tab closed between the code and the PIN leaves the device waiting for the code again] Screen 134 «Change PIN»: the row «Forgot it? Use your paper code» is not drawn. Me has no way to set a PIN from the paper code without leaving the identity: restoring by code (screen 10) starts at the entry door. Is such a way from inside Me wanted (then the node checks the code without resetting the identity), or the row is dropped from the design. [closed: line 20]
- [DECIDED 12.11b, answer in «Our edits» / «Wishes» above; was QUESTION 11.11] Screen 48 «Around you» (radius sheet): the archive draws 4 circles (300 m, 1 km, 3 km, 10 km); the app has 5 (also 100 m). Decided: the sheet's 4 circles stay, 100 m is dropped (see «Our edits»). [closed: line 98]
- [DECIDED 12.11b, answer in «Our edits» / «Wishes» above; was QUESTION 11.11] Screen 87 «…» at a table: the archive draws a «Confirm moves» switch (on by default on phones), «Pass the move», «Give up», «Pause», «New game», «Leave». The app has no move confirmation switch, no pause and no new game on the node; it has «Nudge» (the clock) and «Like» the archive does not draw. The sheet takes the archive's look with the app's items. Decided: the menu as in the archive (owner 12.11b): pause and new game on the node, «confirm moves» in the app (see «Wishes»); «Nudge» and «Like», which the archive does not draw, leave the menu. [closed: line 134]
- [QUESTION 11.11] Screen 30 «Place QR» (the sheet over the feed): the archive writes under the place «Old Town · 2.1 km from Molos» — its district and how far it is from the person's current place. The sheet has no such line yet: the QR carries only a cell, the name comes from the nearest city, and the sheet does not read the current place. Needed: whether to show the distance from the current place (the device knows both points, the node learns nothing), and what to write when there is no current place yet (a QR opened before choosing one). [question 30]
- [QUESTION 11.11] Screens 160 and 161…254 (before the first move, game rules): the archive's start screen shows «ready» per seat, «You start · chosen at random» and «Starts by itself in 10 s»; the node has none of them (BACKEND_GAPS 160), so the app hides those lines and «Ready» proposes the round. The rules' variant chips are the archive's (Dots 5×5 / 7×7 / 9×9, Checkers Russian / English / Pool, …) while the app's games differ (Dots 3x3 / 2x2 / 4x4 boxes, one checkers): the chips are shown, not pressable. Which variants should the rules show? [question 31]

- [DECIDED 12.11b «Победитель от узла», built: the node names `winners`, the card says «You won / Nikos won / A draw» (table-logic.ts overTitle)] Screens 94/95 and 174, the round's result: the archive draws three cards — «Nikos won» and «A draw» (light, a flag) and «You won» (accent, a star). The node names no winner: it gives the score by seat and «over». The app takes the light card of 94/95: the bold line «round over», the soft line the players, the score beside. Decided: the node names the winner, the card says «You won / Nikos won / A draw»; was QUESTION 11.11. [closed: line 128]
- [DECIDED 12.11, built] Screen 102, a watcher: the archive's pill «Watching · 3 watch · players don’t see who». The node gives a watcher no count of watchers; the pill says «watching». Needed: whether to show the count. Owner 12.11 «Показывать число»: the pill takes the `watching` count from the node's table view — «Watching · N watch · players don’t see who», no names (table.test.ts «screen 102», 13.11). [closed: line 140]

- [DECIDED 12.11, built] Screen 96 «Nikos left the table · if he’s not back in 2 min, you win», buttons «Leave» and «Wait 2 min»: the node does not say a player stepped away and awards no win by a timer. The card exists (one family with 94/95/99); the node is missing. Needed: whether to build the leave countdown (the node needs an event and a win rule). Owner 12.11 «Таймер на узле»: the node waits 2 min for a player of two who stood up (`state.gone`); back in time — their seat, else the one who stayed wins; the card «Your opponent left the table» with «Leave» and «Wait 2 min» (tests tables_gone «screen 96», table.test.ts, 13.11). The card has no name: the node does not name who left. [closed: line 130]

- [DECIDED 12.11b, answer in «Our edits» / «Wishes» above; was QUESTION 11.11] Screen 90, a move in two steps: the archive puts «Your move: 22 → 18, takes one» with «Undo» and «Confirm move» under the board. In the app a tap on the board sends the move at once (every board's onMove, Table.tsx). [closed: line 136]

- [DECIDED 12.11b, built 13.11: the magnifier on boards of 64 cells and the battleship sea, double tap or +, map with a frame] Screen 91, the board zoomed in («Zoomed in · drag to move around», «Fit board» −) and the «Zoom in» + button that 86–90 draw on the board: the app has no zoom; the boards fit the pane. Needed: whether the zoom is for every board or only the large ones (battleship, chess), and the gesture (pinch, the button, both). [closed: line 136]

- [DECIDED 12.11b «Правила на узле», built: checkers forced take and chain, chess check, castling, en passant, mate and stalemate kept by the node (tables_rules.ts)] Screen 173, checkers «you must take»: in checkers and chess the legality of a move stays with the people, the node checks only the turn and the cell (relay/node/src/lib/tables_grid.ts:23), so nobody computes a forced capture. Decided: the node keeps the checkers rules (forced take, chain), so the hint stays and an illegal move is refused; was QUESTION 11.11. [closed: line 138]

- [DECIDED 07.12 (owner: Invite — talks + link); was QUESTION 11.11] Screens 172/180/222/265, my table waiting: the archive's row says «Waiting for a neighbour · seen within 1 km · open 1 h 40 min» and the foot «Close table · Invite». The table's view carries neither the radius (area_radius is only in the create body, depth/core/tables.ts:69) nor how long the table stays open (expires_at is the move's), and there is no invite. The app's row says «Waiting for a neighbour» and the game; the foot stays «Stand · Start». Decided: the table's lifetime (open_until) is on the node; the table's view carries the radius (area_radius, T-049); «Invite» — owner decision 07.12 (A+B): a sheet of two parts — my talks (picking one opens that talk with an invitation and the table's link in the input; the receiver sees the link as a table card «Sit down») and «Share link» (the system menu, without it — copy the link); the node does not change for Invite. [question 34]

- [QUESTION 11.11] Screen 120 «Chess with Eleni … Back to talk»: a game started from a talk. In the app a game is only a table found in the list; a talk cannot open one (no table call in app/src/screens/talks). Needed: whether a talk starts a game, and where «Back to talk» leads. [question 32]
- [PARTLY DECIDED 12.11b (node: open_until, check), the rest open; was QUESTION 11.11] Screen 181 «check · move the king» and a line «Nikos Coffee after the game?» over the board (“Show messages on the board”). The node leaves chess rules to people (relay/node/src/lib/tables_grid.ts:1-7), so nobody knows a check; the board shows no lines. Decided: the node knows check (chess rules on the node, see the screen 173 item); open: whether lines show on the board. [question 35]

- [DECIDED 12.11, built] Screens 188 durak and 256 poker «Waiting for 2 more players»: owner 12.11 «Места в виде стола». The node gives `seat_count` in GET /tables/:id (routes/tables.ts, test tables.test.ts); the app counts the free seats (table-logic freeSeats), draws them dimmed in the grid and says «Waiting for N more players» (test table.test.ts). [closed: line 146]
- [DECIDED 12.11b, built 13.11: confirm on all boards; magnifier on big boards] Screens 90 «Your move: 22 → 18, takes one · Undo · Confirm move» and 91 «Zoomed in · drag to move around · − / +»: the app sends a move on the tap, with no confirm step and no undo, and the board has no zoom. Needed: whether a move waits for «Confirm» (one more tap per move, a pending move that the timer may burn), and whether zoom is for every board or only the big ones (battleship, checkers). [closed: line 136]
- [DECIDED 12.11, built] Screen 173 «you must take»: owner 12.11 «Правила на узле». The node keeps checkers and chess whole (relay/node/src/lib/tables_rules.ts) and marks the side to move: `grid.must` (a take is due) and `grid.check` (in check); the app puts «you must take» / «check · move the king» on the other's chip (table-logic moveHint, test table-hint-look). [closed: line 138]
- [QUESTION 12.11] Screen 138 departure-1 «Talks · 3 active»: the app takes the archive's rows but says «come along», because the move screen has no count of talks (the node sends none to it). Also the archive's rows replace the owner's tiles of 28.10 (phrases, talks, tables). Needed: whether the row counts talks (then the app reads the count first) and whether the owner keeps the rows over the tiles. [closed: line 199]
- [DECIDED 12.11b, answer in «Our edits» / «Wishes» above; was QUESTION 12.11] Screen 140 departure-3 «Same digits there? · The new device shows 4 digits too.»: the check is 4 signs of a 32-sign alphabet, letters and digits (depth/core/transfer.ts checkCharacters), not digits only. The app says «Same signs there? · The new device shows 4 signs too.» on the archive's markup, and «Same · Different» in place of «Yes, it's me · No». [closed: line 100]
- [DECIDED 12.11b, answer in «Our edits» / «Wishes» above; was QUESTION 12.11] Screen 146 «Appeal · Why should it be looked at again? · 64 / 500 · A different moderator answers within 2 days. You can appeal once. · Send appeal»: the node has no appeal call; it says so itself (relay/node/src/routes/statements.ts: «The internal appeal system of Article 20 does not exist yet»), and the app's statement opens the ways to appeal (support, the coordinator, a court) instead. «A different moderator» is a person; the owner decided on 13.10 that complaints and appeals go to a person. [closed: line 112]
- [DECIDED 13.10 «everything in the alpha»: keep 132/133 as drawn, the node has no push sender yet (our debt); was QUESTION 12.11] Screens 132 «Notifications · ask» and 133 «Notifications · settings»: the app sends no push notifications and the node has no push sender (no subscription, no keys); the screens would ask for a permission nothing uses. [closed: line 20]
- [DECIDED 12.11, built] Screen 107 table-solo-guest «300 m away · you'll see the name after you accept»: owner 12.11 «Как в архиве». Built: the card shows no name, its second line «you'll see the name after you accept» (app/src/screens/tables/Table.tsx, test table-solo-look). The distance: the device measures to the table's published centre and sends only the number rounded up to 100 m (privacy §6; the node keeps it in db/095 `away_m`), gives it as `away` beside a player alone, the card reads «300 m away · …» (tests tables_solo.test.ts, table-solo-look, 13.11). The name: the node gives a guest's name as "" beside a player alone until the guest is let to play (routes/tables.ts; test tables_solo.test.ts, 13.11). [closed: line 142]
- [DECIDED 27.10 (owner-decisions-2026-10-14.md:36), see «Our edits»; was QUESTION 12.11] Screen 250 battleship «Drag ships · tap to turn · Turn · Shuffle · Ready»: the owner decided on 27.10.2026 that the app deals the fleet and the person only shuffles (app/src/screens/tables/sea-place.ts); the app has «Shuffle» and «Fleet ready», no drag and no turn. [closed: line 88]
- [PARTLY DECIDED: the count is 20 cells (see «Our edits»); whether my sea goes behind a button on the phone is open; was QUESTION 12.11] Screen 249 battleship «Your fleet · Nikos hit 2 of 11» and «My fleet · 3 left» behind a button: the app shows my sea beside the other's on the panel at all times, and the fleet is 20 cells (4, 3, 3, 2, 2, 2, 1, 1, 1, 1), not 11. Needed: whether my sea goes behind a button on the phone, and what «of N» counts (cells or ships). [line 90 (the count); the sea — question 36]
- [DECIDED 12.11] Screen 199 hangman «One word, 4–12 letters, no names»: owner 12.11 — the node takes 4 to 12 letters (relay/node/src/lib/tables_word.ts playWord), the line goes in as drawn; «no names» stays a request to people, the node cannot tell a name. [closed: line 148]
- [QUESTION 12.11] Screen 215 dominoes «place the 6·2 on either end»: the archive draws only a bone that fits both ends. The app shows the hint in that case only; a bone for one end and a draw from the pile get no line. Needed: the words for «place the 6·1 on the left end» and “no bone fits · take from the pile”, or the hint stays for both ends only. [question 33]
- [DECIDED 12.11b, answer in «Our edits» / «Wishes» above; was QUESTION 13.11] Screen 114 `chat-stickers`, stickers in a talk «Stickers · 6 a minute»: the archive draws a sheet of 12 (hi, good, thanks, coffee?, thinking, rematch, star, smile, sunny, let’s play, your move, wow; SCREENS_spec.md:628), while the owner's set of 13.10 is 8 stickers (depth/core/sticker.ts STICKER_IDS: hi, thanks, deal, wow, coffee, move, again, giveup), and the node and the app know only those. On both screen 113 and 114 the talk's foot is the same five chips (Wave, Good, Thanks, Coffee?, Play): the archive draws no button that opens the sheet. [closed: line 92]
- [DECIDED 12.11, built] Screen 167 (and 12 twins) «Other tables nearby · 6 open within 1 km» and «You won 14 : 11»: owner 12.11 «И столы, и счёт». The node names the winners (`board.winners`, tables_engine winnersOf); the open tables are counted by the app from the first page of GET /tables within 1 km, this table left out, «6+» when there is more (table-logic nearbyCount, test table.test.ts). [closed: line 144]

- [DECIDED 12.11, built] Screens 97 «Nikos ran out of time · the move passed to you · 1 of 3 passes» and 98 «Paused · Nikos agreed · up to 30 min · the table waits», button «Resume»: the node has no table pause (grep `pause` over relay/node/src/lib/tables_*.ts is empty; routes hold only the send pause of profile.ts, no table pause) and no count of timed-out passes (a lapsed turn passes on only in durak, tables_deck.ts:28). Needed: whether to build a pause by agreement and the «3 passes» limit; the node would need both rules. Owner 12.11 «Как в архиве»: a pause by every player's consent (`kind: "pause"`), the move's clock stands up to 30 min, «Resume» for any player, past that the node resumes; silence on a pause makes no spectator; the board counts lapsed turns by seat (`state.passes`; the limit of 3 was on the node already) (tests tables_pause «screen 97/98», table.test.ts, 13.11). The 97 line «{name} skipped the move · n of 3 passes in a row» from the node's count (table.test.ts «screen 97»). [closed: line 132]

- **The round's end: how `<game>-over` leads to `<game>-summary`** (19.11). The archive has two screens (SCREENS_spec.md:653) but no drawn step between them. The app opens the summary with a tap on the «You won» banner. A transition sheet is needed. [closed: line 158]

- [QUESTION 19.11] **A solo puzzle in every game** (owner 19.11 «должно быть для всех игр может?»). The archive draws solo only for checkers: screens 104 table-solo, 105 table-solo-over, 107 table-solo-guest and 279 ad-puzzle-solved all read «Checkers · yours»; 106 tables-row-solo lists Checkers, Chess, Durak; chat spec §6.2 names all twelve. The app has solo for dots and battleship only (app/src/screens/tables/solo-logic.ts:10). Needed before any code: for each of the 12 games, the puzzle screen, its solved screen and its row in the tables list at 390, 820 and 1440 — what the puzzle is (a position to finish, a fixed number of moves, a target), what «solved» looks like, «again» and «next». Nothing is built until the sheets exist, so the app does not invent puzzles of its own. [closed: line 197]

## Reconciliation over 283 screens
Filled in session 6 of the plan «Design up to the brief» (docs/GOALS_EN.md §7): for each screen whose app shot differs from the mockup — the screen number, width, shot path and what is off; node gaps from BACKEND_GAPS that change a screen; owner decisions against the archive (stickers: owner 13.10 «Стикеры ОСТАВЛЯЕМ… В альфе», 8 of them; 101 built, 114 is a question above).

Measured 20.11 07:45 (scripts/design/nd4-compare.py over the shots of scripts/design/back-walk.mjs and the crowd scripts/flow/crowd.mjs, theme Limestone, day; report.csv of that run): 839 of 849 screen × width pairs compared, median 9.36, 19 pairs above 15. The table below is that run. The table is for reference: how far each built screen is from your sheet; nothing to draw from it. On 25.11, after the run, the screens of the game result, chapayev, four in a row, sea battle (250), the game tour and the Me hubs changed; their rows below and the numbers in the lists are from before that change, not re-measured. The number is the mean difference of a shot from the archive mockup, 0..100, 0 = same. «—» is a width where the app does not draw the screen by design: `ad-panel` and `empty-panel` are the right pane of the desktop only, `ad-sidebar` sits under the laptop rail only, `nearby-scroll` and `nearby-scroll-up` are the phone feed only.
  ↳ code: git ba9236b1, f19b31cc

Above 15, 19 pairs. Ours to fix, no drawing needed, 13:
- Game result at 820, `chess-over`, `chapayev-over`, `durak-over`, `checkers-over`, `tavli-over` (17.28, 17.07, 16.33, 15.96, 15.76) and `chess-summary`, `chapayev-summary` (15.62, 15.27): numbers from before the 25.11 change; the app now, like the archive, puts the result banner («You won» or the result) over the board, and «what next» opens by a tap on the banner (code: app/src/screens/tables/Table.tsx:487-488, 517-521); not re-measured. One question to the designer: what stands at the bottom of a game screen at 820.
- `chapayev-turn` 820 16.71: the aim arrow already follows sheet 223 (code: app/src/screens/tables/boards-physics.tsx:54-56, app/tokens/kit.css), the board colour is not checked; the power slider and the flick button stay by the owner's word (19.11), so this pair stays above 15.
- `feed-blocked` 820 16.30 and 1440 15.75: since 25.11 the walk's test feed holds the 16 phrases of sheet 47 (code: scripts/design/back-walk.mjs:105-106); the number is from before that change, not re-measured.
- `tavli-whole` 390 15.28: our layout of the whole backgammon board at 390.
- `four-over` 820 15.27: since 25.11 the walk draws the position of sheet 240 (10 pieces; code: scripts/design/back-walk.mjs:933); the number is from before that change, not re-measured.
- `help-feed-2` 390 15.18: our tour has 3 steps and no topic chips; it follows once the node sets the topic from the text: there will be no topic choice on screen 59 (owner 29.11, docs/newdesign4/OWNER_DECISIONS_RU.md:11; the node has no topic field, docs/newdesign4/BACKEND_GAPS_RU.md:50).

Out of the count, changed by our edit on screen 250: `battleship-place` 820 17.70. Decided by the owner on 29.11, out of the count, 5 (see the item “Solo puzzle” in «Wishes»): `ad-puzzle-solved` 820 17.50 and 390 16.31, `table-solo-over` 820 17.32 and 390 15.56, `table-solo` 820 15.62.

| № | screen | 390 | 820 | 1440 |
|---|---|---|---|---|
| 1 | `splash-lang` | 3.74 | 8.23 | 7.29 |
| 2 | `register-1` | 4.66 | 7.43 | 7.02 |
| 3 | `register-2` | 4.71 | 7.71 | 7.20 |
| 4 | `register-2b` | 5.23 | 7.58 | 7.12 |
| 5 | `register-3` | 6.34 | 8.95 | 7.60 |
| 6 | `unlock` | 4.09 | 8.00 | 9.13 |
| 7 | `unlock-error` | 4.92 | 7.42 | 7.00 |
| 8 | `forget-confirm` | 3.44 | 10.92 | 9.85 |
| 9 | `locked` | 4.19 | 7.38 | 6.98 |
| 10 | `restore` | 4.74 | 7.43 | 7.05 |
| 11 | `arrival-1` | 6.00 | 7.57 | 7.05 |
| 12 | `arrival-2` | 5.90 | 7.43 | 7.09 |
| 13 | `arrival-3` | 5.67 | 7.74 | 7.19 |
| 14 | `loading` | 7.28 | 11.05 | 8.83 |
| 15 | `update` | 3.19 | 8.08 | 7.57 |
| 16 | `site` | 10.61 | 8.55 | 7.58 |
| 17 | `wizard-1` | 7.34 | 8.22 | 7.06 |
| 18 | `wizard-2` | 7.28 | 8.77 | 7.24 |
| 19 | `wizard-3` | 8.80 | 8.53 | 7.83 |
| 20 | `wizard-4` | 7.16 | 8.22 | 7.36 |
| 21 | `wizard-5` | 9.53 | 8.64 | 7.80 |
| 22 | `place` | 7.53 | 13.09 | 8.59 |
| 23 | `place-map` | 7.50 | 9.21 | 9.22 |
| 24 | `place-map-3` | 6.64 | 9.66 | 7.87 |
| 25 | `place-map-10` | 6.36 | 9.19 | 7.50 |
| 26 | `place-map-sea` | 7.15 | 9.99 | 8.33 |
| 27 | `place-map-nocity` | 11.21 | 14.78 | 12.07 |
| 28 | `place-map-noland` | 5.90 | 8.83 | 7.20 |
| 29 | `place-map-wider` | 5.11 | 8.58 | 7.11 |
| 30 | `place-qr` | 5.85 | 9.16 | 8.66 |
| 31 | `nearby` | 10.65 | 12.13 | 10.39 |
| 32 | `nearby-scroll` | 9.55 | — | — |
| 33 | `nearby-scroll-up` | 10.21 | — | — |
| 34 | `help-feed-1` | 13.22 | 9.83 | 11.75 |
| 35 | `help-feed-2` | 15.18 | 10.00 | 9.11 |
| 36 | `feed-own` | 8.89 | 10.82 | 9.37 |
| 37 | `my-phrase` | 7.32 | 9.06 | 7.52 |
| 38 | `phrase-rejected` | 5.31 | 8.49 | 7.21 |
| 39 | `phrase-faded` | 5.52 | 8.34 | 8.13 |
| 40 | `feed-loading` | 5.75 | 10.48 | 9.54 |
| 41 | `feed-empty` | 6.94 | 13.50 | 10.95 |
| 42 | `feed-error` | 7.05 | 13.26 | 11.00 |
| 43 | `feed-search` | 6.94 | 8.50 | 8.84 |
| 44 | `empty-panel` | — | — | 9.05 |
| 45 | `link-gone` | 6.24 | 9.45 | 7.73 |
| 46 | `feed-hidden` | 12.61 | 13.95 | 14.06 |
| 47 | `feed-blocked` | 12.01 | 16.30 | 15.75 |
| 48 | `radius` | 7.35 | 11.42 | 9.14 |
| 49 | `my-marks` | 5.80 | 8.30 | 8.85 |
| 50 | `my-marks-empty` | 3.83 | 12.22 | 11.31 |
| 51 | `card-in` | 5.76 | 7.83 | 8.08 |
| 52 | `card-both` | 6.64 | 9.30 | 8.22 |
| 53 | `card-need` | 5.45 | 8.32 | 8.91 |
| 54 | `card-more` | 4.86 | 7.86 | 8.29 |
| 55 | `help-phrase` | 11.05 | 5.57 | 10.55 |
| 56 | `block-confirm` | 5.60 | 9.19 | 8.97 |
| 57 | `notice` | 6.89 | 9.36 | 8.46 |
| 58 | `notice-sent` | 3.58 | 9.05 | 8.23 |
| 59 | `composer` | 9.17 | 10.02 | 8.25 |
| 60 | `composer-refused` | 5.16 | 7.62 | 6.83 |
| 61 | `composer-offer` (removed 07.12, T-053) | 8.21 | 8.66 | 8.84 |
| 62 | `offer-card` | 6.29 | 9.12 | 10.19 |
| 63 | `offer-exit` | 4.96 | 8.31 | 7.27 |
| 64 | `lost-feed` | 8.53 | 10.54 | 9.29 |
| 65 | `lost-compose` | 7.19 | 10.00 | 7.97 |
| 66 | `lost-open` | 9.03 | 11.07 | 9.82 |
| 67 | `lost-seen` | 8.51 | 13.25 | 9.62 |
| 68 | `lost-print` | 6.49 | 10.16 | 8.45 |
| 69 | `lost-scan` | 7.52 | 10.57 | 9.51 |
| 70 | `lost-found` | 5.74 | 9.18 | 10.44 |
| 71 | `spot-new` | 9.21 | 10.71 | 8.77 |
| 72 | `spot-poster` | 9.57 | 11.58 | 8.74 |
| 73 | `spot-live` | 10.35 | 14.93 | 11.71 |
| 74 | `spot-scan` | 6.35 | 10.46 | 8.38 |
| 75 | `spot-feed` | 8.27 | 9.65 | 7.78 |
| 76 | `spot-gone` | 3.74 | 8.51 | 7.48 |
| 77 | `spot-mine` | 5.79 | 8.05 | 7.23 |
| 78 | `spot-pin` | 8.31 | 9.24 | 8.78 |
| 79 | `tables` | 8.94 | 11.86 | 10.22 |
| 80 | `tables-mine` | 9.69 | 14.44 | 10.72 |
| 81 | `tables-full` | 9.73 | 12.21 | 10.25 |
| 82 | `tables-empty` | 5.84 | 12.12 | 11.12 |
| 83 | `new-table-1` | 8.80 | 9.05 | 7.73 |
| 84 | `new-table-2` | 7.49 | 10.80 | 7.62 |
| 85 | `new-table-3` | 5.85 | 9.79 | 7.64 |
| 86 | `help-game` | 8.78 | 8.49 | 14.25 |
| 87 | `table-more` | 5.29 | 9.37 | 9.42 |
| 88 | `game-chat` | 9.89 | 12.48 | 11.05 |
| 89 | `chat-hidden` | 10.12 | 13.03 | 11.34 |
| 90 | `move-confirm` | 12.87 | 14.31 | 11.78 |
| 91 | `board-zoom` | 9.35 | 11.40 | 8.97 |
| 92 | `table-pass-confirm` | 4.78 | 10.95 | 9.27 |
| 93 | `table-giveup-confirm` | 4.33 | 10.58 | 9.40 |
| 94 | `game-lost` | 9.55 | 12.53 | 10.75 |
| 95 | `game-draw` | 9.95 | 12.68 | 10.82 |
| 96 | `game-left` | 10.96 | 13.27 | 11.31 |
| 97 | `game-timeout` | 9.92 | 12.42 | 11.48 |
| 98 | `game-paused` | 12.30 | 14.09 | 12.09 |
| 99 | `game-reconnect` | 10.09 | 12.50 | 11.11 |
| 100 | `game-timer` | 11.90 | 13.98 | 12.05 |
| 101 | `game-stickers` | 8.09 | 11.71 | 10.31 |
| 102 | `game-watch` | 8.21 | 11.33 | 9.58 |
| 103 | `tables-watch` | 8.79 | 11.87 | 10.23 |
| 104 | `table-solo` | 11.38 | 15.62 | 13.12 |
| 105 | `table-solo-over` | 15.56 | 17.32 | 13.59 |
| 106 | `tables-row-solo` | 9.27 | 12.10 | 10.62 |
| 107 | `table-solo-guest` | 9.57 | 13.70 | 11.15 |
| 108 | `inbox` | 5.46 | 12.39 | 7.97 |
| 109 | `inbox-empty` | 4.89 | 11.88 | 11.00 |
| 110 | `offer` | 4.94 | 8.92 | 8.91 |
| 111 | `offer-waiting` | 5.57 | 8.01 | 9.63 |
| 112 | `offer-gone` | 6.77 | 9.56 | 10.60 |
| 113 | `chat` | 8.38 | 8.51 | 9.17 |
| 114 | `chat-stickers` | 5.02 | 8.00 | 8.67 |
| 115 | `chat-offline` | 9.11 | 8.14 | 8.17 |
| 116 | `chat-more` | 6.39 | 8.03 | 8.22 |
| 117 | `chat-fade` | 7.36 | 10.24 | 8.78 |
| 118 | `chat-game` | 11.56 | 9.56 | 10.73 |
| 119 | `chat-game-offer` | 7.34 | 8.40 | 8.13 |
| 120 | `chat-game-board` | 13.52 | 13.96 | 11.03 |
| 121 | `chat-safety` | 7.21 | 11.24 | 9.36 |
| 122 | `chat-keys` | 8.65 | 8.33 | 9.74 |
| 123 | `chat-end-confirm` | 3.80 | 11.15 | 9.21 |
| 124 | `chat-ended` | 3.41 | 7.89 | 8.20 |
| 125 | `me` | 6.26 | 7.70 | 6.99 |
| 126 | `me-restrict` | 6.66 | 8.67 | 7.09 |
| 127 | `me-profile` | 7.36 | 8.94 | 7.79 |
| 128 | `theme` | 9.35 | 8.34 | 7.08 |
| 129 | `lang` | 7.39 | 9.88 | 7.61 |
| 130 | `me-visibility` | 4.79 | 7.78 | 6.91 |
| 131 | `me-security` | 4.63 | 7.63 | 6.61 |
| 132 | `notif-ask` | 6.02 | 8.71 | 7.52 |
| 133 | `notif-settings` | 5.41 | 8.10 | 7.11 |
| 134 | `change-pin` | 5.51 | 7.79 | 6.77 |
| 135 | `reissue-1` | 5.93 | 8.68 | 7.31 |
| 136 | `reissue-2` | 6.00 | 8.73 | 7.33 |
| 137 | `reissue-3` | 5.16 | 8.42 | 7.15 |
| 138 | `departure-1` | 8.66 | 8.92 | 8.34 |
| 139 | `departure-2` | 11.62 | 9.24 | 9.14 |
| 140 | `departure-3` | 8.71 | 8.25 | 8.41 |
| 141 | `departure-done` | 3.66 | 8.94 | 7.46 |
| 142 | `step-away` | 7.49 | 9.34 | 7.97 |
| 143 | `away` | 10.57 | 9.29 | 8.15 |
| 144 | `legal` | 6.68 | 8.81 | 7.69 |
| 145 | `statements` | 6.30 | 8.62 | 7.40 |
| 146 | `appeal` | 6.89 | 9.20 | 7.83 |
| 147 | `reset` | 7.56 | 8.11 | 7.56 |
| 148 | `cab-sign-in` | 7.32 | 8.99 | 7.56 |
| 149 | `cab-sent` | 3.72 | 7.39 | 7.53 |
| 150 | `cab-expired` | 4.57 | 8.65 | 7.67 |
| 151 | `cab-venues` | 5.93 | 7.66 | 7.19 |
| 152 | `cab-add-venue` | 7.60 | 8.70 | 8.03 |
| 153 | `cab-place-qr` | 11.20 | 8.52 | 8.03 |
| 154 | `cab-verify` | 9.17 | 10.71 | 9.31 |
| 155 | `cab-new-offer` | 11.77 | 9.11 | 8.94 |
| 156 | `cab-offers` | 7.37 | 7.79 | 7.06 |
| 157 | `cab-offer-stats` | 12.86 | 12.27 | 9.78 |
| 158 | `cab-offer-stopped` | 7.31 | 8.32 | 8.00 |
| 159 | `cab-account` | 5.30 | 7.31 | 6.67 |
| 160 | `dots-start` | 9.41 | 12.39 | 11.96 |
| 161 | `dots-rules` | 7.15 | 10.68 | 9.59 |
| 162 | `dots-full-rules` | 8.96 | 11.82 | 9.83 |
| 163 | `dots-settings` | 7.02 | 12.36 | 10.47 |
| 164 | `dots-wait` | 10.50 | 11.68 | 10.34 |
| 165 | `dots-turn` | 8.54 | 11.89 | 9.88 |
| 166 | `dots-over` | 10.41 | 14.62 | 10.00 |
| 167 | `dots-summary` | 10.89 | 10.92 | 8.56 |
| 168 | `checkers-start` | 9.33 | 12.41 | 11.99 |
| 169 | `checkers-rules` | 5.93 | 10.72 | 9.55 |
| 170 | `checkers-full-rules` | 8.37 | 13.57 | 11.56 |
| 171 | `checkers-settings` | 7.09 | 12.38 | 10.49 |
| 172 | `checkers-wait` | 10.81 | 12.81 | 12.60 |
| 173 | `checkers-turn` | 13.57 | 13.68 | 12.43 |
| 174 | `checkers-over` | 12.48 | 15.96 | 12.64 |
| 175 | `checkers-summary` | 13.26 | 13.67 | 10.44 |
| 176 | `chess-start` | 9.36 | 12.43 | 12.31 |
| 177 | `chess-rules` | 6.06 | 11.10 | 9.83 |
| 178 | `chess-full-rules` | 6.95 | 11.79 | 10.06 |
| 179 | `chess-settings` | 7.29 | 12.52 | 10.47 |
| 180 | `chess-wait` | 8.23 | 11.89 | 11.81 |
| 181 | `chess-turn` | 11.63 | 14.91 | 12.07 |
| 182 | `chess-over` | 12.46 | 17.28 | 12.34 |
| 183 | `chess-summary` | 12.27 | 15.62 | 11.14 |
| 184 | `durak-start` | 9.06 | 12.39 | 11.93 |
| 185 | `durak-rules` | 6.44 | 11.09 | 9.85 |
| 186 | `durak-full-rules` | 7.84 | 12.68 | 10.26 |
| 187 | `durak-settings` | 8.02 | 12.34 | 10.36 |
| 188 | `durak-wait` | 9.85 | 13.63 | 12.44 |
| 189 | `durak-turn` | 9.97 | 13.83 | 11.76 |
| 190 | `durak-over` | 11.42 | 16.33 | 11.80 |
| 191 | `durak-summary` | 12.01 | 13.26 | 10.16 |
| 192 | `hangman-start` | 8.80 | 12.44 | 12.00 |
| 193 | `hangman-rules` | 6.17 | 10.65 | 9.50 |
| 194 | `hangman-full-rules` | 7.78 | 11.27 | 9.86 |
| 195 | `hangman-settings` | 7.16 | 12.33 | 10.48 |
| 196 | `hangman-wait` | 10.02 | 12.97 | 12.45 |
| 197 | `hangman-turn` | 8.96 | 11.38 | 10.52 |
| 198 | `hangman-over` | 9.69 | 13.91 | 10.34 |
| 199 | `hangman-word` | 12.86 | 13.05 | 10.94 |
| 200 | `hangman-summary` | 11.02 | 10.99 | 9.62 |
| 201 | `tavli-start` | 8.61 | 12.43 | 12.35 |
| 202 | `tavli-rules` | 6.53 | 10.51 | 9.47 |
| 203 | `tavli-full-rules` | 7.81 | 12.50 | 10.47 |
| 204 | `tavli-settings` | 8.18 | 12.21 | 10.44 |
| 205 | `tavli-wait` | 10.40 | 13.07 | 12.33 |
| 206 | `tavli-turn` | 14.55 | 14.01 | 11.41 |
| 207 | `tavli-over` | 14.19 | 15.76 | 11.27 |
| 208 | `tavli-whole` | 15.28 | 14.15 | 11.50 |
| 209 | `tavli-summary` | 12.64 | 12.86 | 9.24 |
| 210 | `domino-start` | 9.60 | 12.40 | 12.01 |
| 211 | `domino-rules` | 5.84 | 10.66 | 9.53 |
| 212 | `domino-full-rules` | 6.97 | 11.24 | 9.83 |
| 213 | `domino-settings` | 8.38 | 12.34 | 10.49 |
| 214 | `domino-wait` | 8.52 | 12.38 | 12.13 |
| 215 | `domino-turn` | 9.25 | 11.34 | 10.03 |
| 216 | `domino-over` | 9.36 | 13.61 | 9.45 |
| 217 | `domino-summary` | 10.96 | 10.91 | 8.96 |
| 218 | `chapayev-start` | 8.75 | 12.41 | 12.00 |
| 219 | `chapayev-rules` | 6.52 | 11.14 | 9.80 |
| 220 | `chapayev-full-rules` | 9.08 | 11.99 | 10.54 |
| 221 | `chapayev-settings` | 7.34 | 12.54 | 10.47 |
| 222 | `chapayev-wait` | 9.99 | 13.26 | 12.72 |
| 223 | `chapayev-turn` | 13.23 | 16.71 | 13.28 |
| 224 | `chapayev-over` | 11.78 | 17.07 | 13.04 |
| 225 | `chapayev-summary` | 11.65 | 15.27 | 11.16 |
| 226 | `reversi-start` | 8.41 | 12.43 | 12.32 |
| 227 | `reversi-rules` | 5.97 | 11.06 | 9.81 |
| 228 | `reversi-full-rules` | 5.88 | 11.20 | 9.97 |
| 229 | `reversi-settings` | 8.74 | 12.52 | 10.47 |
| 230 | `reversi-wait` | 7.93 | 11.65 | 11.51 |
| 231 | `reversi-turn` | 8.57 | 11.91 | 10.09 |
| 232 | `reversi-over` | 10.22 | 14.58 | 10.11 |
| 233 | `reversi-summary` | 10.58 | 11.12 | 8.75 |
| 234 | `four-start` | 8.60 | 12.40 | 12.01 |
| 235 | `four-rules` | 6.43 | 11.09 | 9.80 |
| 236 | `four-full-rules` | 7.12 | 11.60 | 10.37 |
| 237 | `four-settings` | 7.34 | 12.51 | 10.46 |
| 238 | `four-wait` | 9.21 | 13.41 | 12.97 |
| 239 | `four-turn` | 10.28 | 14.60 | 11.97 |
| 240 | `four-over` | 13.19 | 15.27 | 12.08 |
| 241 | `four-summary` | 11.49 | 14.56 | 10.84 |
| 242 | `battleship-start` | 9.11 | 12.43 | 12.01 |
| 243 | `battleship-rules` | 6.72 | 11.13 | 9.80 |
| 244 | `battleship-full-rules` | 7.23 | 11.86 | 10.37 |
| 245 | `battleship-settings` | 8.62 | 12.53 | 10.46 |
| 246 | `battleship-wait` | 9.05 | 10.23 | 9.10 |
| 247 | `battleship-turn` | 7.23 | 10.17 | 8.59 |
| 248 | `battleship-over` | 9.01 | 13.03 | 8.67 |
| 249 | `battleship-fleet` | 8.59 | 11.59 | 10.59 |
| 250 | `battleship-place` | 13.07 | 17.70 | 13.14 |
| 251 | `battleship-summary` | 10.93 | 10.98 | 8.90 |
| 252 | `poker-start` | 9.08 | 12.37 | 11.94 |
| 253 | `poker-rules` | 6.13 | 11.04 | 9.78 |
| 254 | `poker-full-rules` | 7.17 | 11.48 | 10.01 |
| 255 | `poker-settings` | 8.24 | 12.32 | 10.35 |
| 256 | `poker-wait` | 8.33 | 11.98 | 11.66 |
| 257 | `poker-turn` | 8.25 | 11.71 | 9.95 |
| 258 | `poker-over` | 9.62 | 14.26 | 9.99 |
| 259 | `poker-bet` | 10.67 | 13.69 | 10.47 |
| 260 | `poker-summary` | 11.29 | 12.33 | 9.21 |
| 261 | `ad-feed` | 9.94 | 12.47 | 10.21 |
| 262 | `ad-empty` | 9.27 | 13.04 | 11.00 |
| 263 | `ad-liked` | 6.27 | 8.45 | 8.89 |
| 264 | `ad-tables` | 9.04 | 11.83 | 10.15 |
| 265 | `ad-wait` | 11.15 | 12.35 | 10.23 |
| 266 | `ad-summary` | 9.90 | 9.11 | 7.93 |
| 267 | `ad-chat-ended` | 4.29 | 8.05 | 7.78 |
| 268 | `ad-panel` | — | — | 9.08 |
| 269 | `ad-tables-empty` | 7.25 | 11.54 | 9.54 |
| 270 | `ad-inbox-empty` | 5.56 | 11.72 | 11.02 |
| 271 | `ad-liked-empty` | 4.09 | 12.29 | 11.37 |
| 272 | `ad-phrase-faded` | 5.06 | 8.06 | 6.95 |
| 273 | `ad-offer-gone` | 8.29 | 9.38 | 11.63 |
| 274 | `ad-link-gone` | 8.21 | 9.55 | 8.77 |
| 275 | `ad-composer-limit` | 5.81 | 7.88 | 7.01 |
| 276 | `ad-offer-waiting` | 6.00 | 8.22 | 10.10 |
| 277 | `ad-search` | 7.52 | 8.60 | 9.00 |
| 278 | `ad-me` | 6.75 | 8.01 | 6.90 |
| 279 | `ad-puzzle-solved` | 16.31 | 17.50 | 13.65 |
| 280 | `ad-game-lost` | 10.10 | 12.87 | 10.82 |
| 281 | `ad-watch` | 9.35 | 11.56 | 9.67 |
| 282 | `ad-full-rules` | 8.93 | 11.62 | 10.23 |
| 283 | `ad-sidebar` | — | — | 9.57 |

- [QUESTION] **11.12, screen 224 `chapayev-over` at 820: the aim arrow.** The sheet draws the dashed aim arrow of a throw on a board whose game is over (one piece of mine lifted, the arrow up from it); the app draws no aim once the game is over, there is no throw to aim. Needed: the designer says whether the arrow stays on the over sheet or is a leftover of sheet 223. T-006.5
- [QUESTION] **11.12, screen 207 `tavli-over` at 820: the tablet board.** The sheet draws its own tablet board (the bar a strip in the middle of the board, twelve points a row, one frame); the app draws the phone's board of sheet 206 at 820 (the bar man on the right strip, a taller frame), measured 15.63 with the sheet's position and dice. Missing: the tablet drawing of the backgammon board (the designer's sheet 207 is the source, no layout rule for it in the kit yet). T-006.5
- [QUESTION] **12.12, screen 47 `feed-blocked` at 820 and 1440: what stays different after the rail.** At 820 the app now draws the sheet's 80 px rail and three columns (16.28 before, 15.92 after the rail); the sheet still draws what the app does not: the topic chips under the head (owner: the topic is set by the node from the text, no chips, docs/newdesign4/OWNER_DECISIONS_RU.md:11) and the distance line on each phrase (the node does not send it: relay/node/src/routes/feed.ts). At 1440 the sheet has no Talks pane and the app keeps it (owner 30.11: the pane from 1440, line 275 above), 15.80. Missing: the node's distance in the feed answer; the owner's call on chips and pane stands. T-006.9 **Owner 13.12: no distance line on the phrases; the pair stays above 15 by the owner's call.**
- [QUESTION] **12.12, screen 73 `spot-live` at 820: the rail on a sub-screen.** The sheet draws the 80 px rail and the screen as a panel beside it; the app opens the door code as a sub-screen of its own, over the whole width, with no rail (15.22 with the sheet's spot, code and counts, shot settled). Whether the nav stays on a sub-screen at each width is the open question of line 64. Needed: the owner's answer there; the rail at 820 then follows it. T-006.11 **Owner 13.12: the nav stays (line 64); the rail at 820 is drawn by T-067.**
- [QUESTION] **13.12, screen 120 `chat-game-board` at 820: a game from a talk, as a page of its own.** The sheet draws the game as a page beside the 80 px rail: the title "Chess with Eleni" with the help and «…» buttons, the two players as cards (mine lit "your move · 4 min", hers "34 · 350 m"), a chess board with the talk and eye buttons in its corner, and «…» with «Back to talk» below; the app draws the game inside the talk's own pane (the talk's head with the peer's name and fade ring, the players row, the board, «…» and «Back to talk»), over the whole width with no rail, and the stand's board is Nino's four-in-a-row (the position of the archive's w3_chat-game), not the sheet's chess; measured 15.03 (390: 10.20, 1440: 12.46). Needed: the owner says whether at 820 a game opened from a talk is a page of its own beside the rail (title "<game> with <peer>") or stays the talk's pane (the same open question as line 435 and line 64 for sub-screens); the rail and the head follow that answer. T-066.6.2 **Owner 13.12: a page of its own beside the rail, title "<game> with <peer>", «Back to talk» returns to the talk (T-068).**
