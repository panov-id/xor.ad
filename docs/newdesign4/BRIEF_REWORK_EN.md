# Brief for the designer: rework of the archive sosed-design-2026-10-29

Pair: `BRIEF_REWORK_RU.md`. Material: `sosed-design-2026-10-29_2.zip` (283 screens × 3 widths × 8 themes).
Goal: the app is built from the archive without the developer's guesses. Below: what the archive has, what is
missing and what exactly to send. Everything checked against the archive files on 01.11.2026. The brief grows as
the work goes on.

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
_The developer picked the 1000 threshold alone and got it wrong (caught by review on 01.11)._

## 2. Markup without components
**Has:** `kypros-phone.html` holds 14,298 inline styles and about 10 classes (`btn`, `rise`, `cta`, `scr`…).
The nav, the «Here» button, the slider, the card are drawn anew on every screen.
**Missing:** a set of components that is the same on every screen.
**Send:** a component kit (phone, tablet and laptop nav, buttons, field, slider, tile, phrase card, screen
header, bottom sheet) with tokens (colors, radii, shadows, spacing, fonts) and states. HTML plus CSS classes
is fine.

## 3. Element states
**Missing:** pressed, keyboard focus, hover (laptop), disabled, loading, error, empty.
They do not show in a picture; the slider's focus was invented by the developer.
**Send:** every state for each component of item 2.

## 4. The live place map (screens 23–29)
**Has:** the map is a still picture: a given coast, given towns.
**Missing rules for a live map** (coast and towns come from data):
- town labels: how many at most, what to do when they overlap, which to hide;
- the scale for each radius 100 m…10 km;
- 028 «no land» does not tell «no land data» from «you are on open sea»: two states are needed;
- the map's loading state;
- night colors of sea and land exist only in HTML, there are no pictures (item 6).

## 5. The nav at each width and nested screens
- Tablet: the archive has an 80 px rail at the left on every screen. Is it the same at 600–819 and in landscape?
- Laptop 1440: «Me» opens its sub-pages in the right panel. How the place map looks there: no frame
  (now the phone drawing is shown there).
- Sub-screens (a table, a talk, a match's wait): does the nav stay or hide, at each width.

## 6. Pictures of one theme only
**Has:** HTML for 8 themes, PNG only for `kypros-day` (284 per width).
**Send:** PNGs of the night themes for at least 20 key screens, so night is checked by machine, not by eye.

## 7. Texts in English only
**Missing:** Russian texts (the app's main language). Russian runs longer: where it wraps, where it
truncates, where a button grows.
**Send:** Russian strings for all screens, or at least the wrapping rules for titles, buttons, captions.

## 8. Motion
**Has:** the `rise` class (appearance) and `:active` press.
**Missing:** transitions between screens, opening a sheet and a panel, the map's radius change: duration and curve.

## Priority
1 → 2 → 5 → 4 → 3 → 7 → 6 → 8. Without items 1 and 2 every width is built by guessing.

## Found along the way
- [QUESTION] **09.11, screen 65 «Lost a pet»: the way in.** The archive reaches 65 only from its own kind row (Phrase / Lost / Found); 59 «New phrase» has no such row. The app opens 65 at `/write/lost`, its «Phrase» goes back to 59. Needed: where a person starts a lost notice (59's row, the «+» button, the feed's menu).
- [DECIDED 12.11, built] **09.11, screen 65: «Found».** The node takes a found mark on one's own lost notice only, not a notice of a thing someone found. The tab is not drawn. Needed: is «I found someone's pet» a notice of its own. Owner 12.11 «Сделать объявление «нашёл»»: the node's kind `stray` (db/096) lives as a lost (three days, the one slot, extended, taken down by complaints, closed as found); the tab «Found» on 65 lights by it, its row «Found at», the feed tile badge «Found» (tests feed_publish «a stray», lost-compose.test.ts, 13.11).
- [QUESTION] **01.11, tablet: where it starts.** The tablet frame is 820, the app's old layout starts the tablet at 834.
  One number is needed: from which width the tablet layout applies (see item 1).
- [QUESTION] **01.11, tablet: top gap.** In the archive a screen starts at 62 px because a device status bar (9:41) is drawn
  on top. The app has none: it takes 16, as at the sides. Confirm.
- [QUESTION] **01.11, tablet: the 80 px rail.** Shown only beside the screens already taken from the archive (the place map);
  the other tablet screens are still the old layout. Items 1 and 2 are needed to move them without guessing.

- [QUESTION] **01.11, screen 22 «Your place»: what the archive lacks.** The app has «Place by QR» (a café or square code) and
  «paste a point from a map»; the archive has no tiles for them, QR is only named in the caption at the bottom. Needed: where they go.
- [DECIDED 12.11, built] **01.11, screen 22: what the app lacks.** Owner 12.11 «На устройстве, 3»: the last three places chosen are kept on the device only (app/src/place.ts `place.recent.v1`, newest first, the same point once) and stand as the «Recent» rows above the QR and map-point rows; test place-recent.test.ts. The radius chips were already on the screen.
- [RESOLVED] **01.11, screen 22 on the laptop — answered.** The narrow column is the intent: the archive gives it `max-width:560px`
  and the `data-form` mark. Done so. Left: is every form screen on the laptop a 560 column (see item 1)?
- [RESOLVED] **01.11, screen 22: «Where I am now».** The app does not take the place from the device: on a press it says it
  cannot yet. A decision is needed: ask the device for its location (and what to show when the person refuses) or drop the tile.
- [QUESTION] **01.11, screen 22: the row icon.** «Recent» in the archive has a clock. The app shows found cities and «more ways»
  (QR, a point) with the same row; a clock does not fit there. Icons for these rows are needed.
- [QUESTION] **01.11, screen 15 «Update» on the tablet and the laptop.** In the archive the window stands in the panel, with the nav
  visible at the left. In the app it is a window over everything: the nav is closed until the person picks «Later» or
  «Update». Confirm that is the intent, or should the nav stay usable.
- [QUESTION] **01.11, screens 14 and 15: «sosed» in the markup.** The archive writes the brand name as text. The app puts it in
  itself; there are no pictures for the second brand (neighbro).
- [QUESTION] **01.11, screens 17–20 «How it works»: «Skip» does not fit.** The archive gives «Skip» a 46 px width; the Russian
  «Пропустить» is cut to «Пропуст». The mockup's texts (phrases, «Eleni, 34», tables) are taken as is and translated
  by the developer. Needed: a link width by its text, or a shorter Russian word (see item 7).
- [QUESTION] **01.11, screen 283, the phrase tile: the «fades» bar.** In the archive each tile's bar has its own length (how
  long the phrase has left). The node does not send another person's remaining time, only a «fades soon» flag for
  the last 65 minutes (owner's decision of 23.09, §8.11). Now the bar is full, and short in the last hour. Needed:
  keep it so, drop the bar, or draw «fades soon» another way.
- [QUESTION] **01.11, screen 283: the phrase's font size.** The archive has 25 px up to ~20 characters, 21 px up to ~40,
  18 px longer. The owner's decision of 26.10 says 25 up to 40, 21 up to 100, 18 longer; kept so. One rule is needed.
- [QUESTION] **01.11, screen 283: what the archive's tile lacks.** The app's tile had a one-tap «like», the mode word and the
  discount badge. The archive's tile is only distance, likes and text; liking is on the open phrase. Done so. The
  discount tile stays the old one: its family in the archive is not found yet.
- [RESOLVED] **01.11, screen 283: the All / Neighbours / Activities / Things filters.** The composer (59) picks no topic and a
  phrase has none. Needed: where the topic comes from (picked when writing — then a composer frame with it; or the
  node decides) and what a person sees on an empty filter.

- [QUESTION] **01.11, screen 283: the head.** The archive's row has no search and no menu; search screen 43 is drawn, the way into it is not.
  The menu's «New table» and the line «about ten people nearby» are not drawn on this screen either. For now search and menu
  stand beside the archive's row, the line under it. Needed: where they go.
- [RESOLVED] **01.11, screen 283 at 1440: the Talks pane.** The archive's feed takes the whole width, four columns, no pane; the app keeps the
  pane at the right (the owner's 25.10 three panels were about 1920). Needed: does it stay at 1440.
- [QUESTION] **01.11, radius buttons at 1920.** Removed with the old head: screen 283 has none. The radius is picked in the sheet. Needed: confirm.
- [RESOLVED] **01.11, ad slot in the laptop nav.** The laptop file's screen 283 draws «ad slot, sidebar, 200×200» under the tabs.
  The app has none. Needed: is it shown, and what is in it when there is no ad.
- [QUESTION] **01.11, phone nav.** The current tab's mark is blue `#2f5a8f` on all 39 phone navs, terracotta on tablet and laptop.
  Taken as drawn. Needed: confirm the difference is meant.

- [DECIDED 12.11, built] **02.11, screen 42.** Owner 12.11 «Как в архиве»: the archive's words «No connection», «Phrases will show up when you’re back online», «We’ll also try again by ourselves» (the generator keeps the line as `note`, nd4-extract.py); the failed feed is asked again by itself at 5, 10, 20, 40 s, then every 60 s, and at once when the device is back online (Feed.tsx, feed-scroll retryDelay; test feed-retry.test.ts).

- [DECIDED 12.11, built] **02.11, screen 79.** Owner 12.11 «Строка архива + метка»: a «plays alone» table is the archive row (TableNearby: «plays a puzzle, join?», «Join») marked by the accent outline of the old tile (kit.css `li[data-solo]`; test table-row-solo.test.ts). One's own tables and the wizard's preview keep the tile. The distance: «300 m · plays a puzzle, join?», measured on the device to the table's published centre the list already gives (privacy §6), none without a chosen place (table-row.tsx; test table-row-solo.test.ts, 13.11).

- [RESOLVED] **02.11, location: policy (owner).** We have no location detection: we do not ask the device for this data. A person types the place; we can only suggest by IP, and the person confirms or changes it. Do not draw «find my location» buttons or states, permission prompts or refusal screens. Screen 22's «Where I am now» tile does not fit this: replace or remove it (this decision closes the item above). The app dropped the tile on 02.11: «On the map» fills the row alone; the designer's answer is pending.

- [QUESTION] **02.11, screen 37: «talks opened».** The node does not give how many talks a phrase of one's own opened, and an inbox row has no phrase id. The tile is off; half of the row beside «liked it» stays empty. Needed: the node gives the count, or the tile goes and «liked it» takes the row.
- [RESOLVED] **02.11, screen 37: «Keep 2 h longer».** The node extends only a lost notice (by 3 days, up to 3 times), not a phrase. The button is off. Needed: a decision on extending a phrase; for now the row holds only «delete».
- [QUESTION] **02.11, screen 37: a long phrase.** The archive has 30 px on a short phrase; 128 characters are not drawn. Longer ones take the feed tile's sizes (21 and 18 px). Needed: a size rule.
- [RESOLVED] **02.11, screen 37 at 1440: the Talks panel.** The archive draws no panel beside this screen; the screen covers the app's. Needed: a decision together with the 1440 panel question above.
- [QUESTION] **02.11, screen 36: delete while checking.** The archive's tile has no cross; the tile opens screen 37, delete is there. Screen 37 with «checking» is not drawn in the archive: the label is the tile's, no fade line. Needed: a frame.
- [RESOLVED] **02.11, screen 262: the ad slot.** The empty feed with «Ad slot» is not shown: it is a reserve (the archive's brief says what to show is decided separately), and a dashed box is not for people. Screen 41's block in 262 is the same, checked by a test.

- [QUESTION] **02.11, screen 38: refused phrase.** «Nothing is counted against you» is left out: `refusePhrase` remembers the refusal. Only the generic reason is shown; the rules row is off, the composer has no route to the rules.
- [QUESTION] **02.11, screen 39: faded phrase.** «2 talks opened» and «unless you keep them» are not node data; «Say it again» is off: the composer takes no starting text.
- [QUESTION] **02.11, screen 63: offer exit.** «Nobody on sosed sees that you opened it» is not shown: NOT VERIFIED that it holds.
- [RESOLVED] **02.11, screens 267, 272: ad slot.** Not drawn, same as screen 262.
- [QUESTION] **02.11, screen 158: stopped offer.** Not wired: `cabinet/Offers.tsx` has no such state.
- [QUESTION] **02.11, screen 124: talk ended.** The app's words are kept, not the archive's.

- [QUESTION] **02.11, screen 44 at 820 and 390: empty pane.** The app has the pane on wide only: at 820 talks open the first one, a phone has no pane. Needed: whether to show the tablet frame when the talks list is empty.
- [QUESTION] **02.11, screen 44: words.** «Pick a talk on the left» replaces «Pick a phrase or a talk»: a phrase does not open in the app's pane. Tables keep the app's words; the archive's icon (a bubble) serves both zones. Needed: a frame for the tables pane.
- [QUESTION] **02.11, screen 46: toast.** The archive's bar is frozen at 64%; here it runs 5 s (`UNDO_HIDE_MS`). Screens 64 (feed with «Lost») and 261 (ad reserve) draw no toast and are not closed by this batch.
- [QUESTION] **02.11, screens 49, 50: «?» and words.** The «?» button is drawn but does nothing: no help screens yet. The title stays the app's «Я в деле» / «You're in on», not the archive's «Liked». «4 still here» shows only once the whole list is loaded. An offer's tile has no badge: the discount stands beside the distance.
- [QUESTION] **02.11, screens 49, 50 at 1440: the feed's head.** The list stands under the feed's head with the talks pane (decision of 28.10), not under 49's head with its back button. The hand in the head is pressed only by aria-pressed: the archive draws no state for it. At 820 and 390 the head is 49's.
- [QUESTION] **02.11, screen 49: skeleton.** The grey loading tiles stay old (`k-tile k-ghost`): the archive has no loading of this screen.

- [QUESTION] **02.11, screen 51: what is not drawn.** «?» is drawn but does nothing: no help screens yet. «fades in 3 h» became «Fades»/«Fades soon»: the node gives only `soon`. At 1440 the feed beside it is not dimmed (55 % in the archive). «Like sent…» is the app's word (`web.card.liked`), not the archive's. A third chip was added: the phrase's language when it differs (not in the archive). Needed: a decision on the chip.
- [QUESTION] **02.11, screen 51: «more nearby» on the tablet.** The list under a phrase's card is gone: the archive has none.
- [QUESTION] **02.11, screen 52: the name.** «Eleni, 34»: the node's talks give a name and no age; only the name is shown. The button says the app's «Talk», not «Open talk». Reopening an already matched phrase shows screen 51, not 52: the card does not know of the match.
- [QUESTION] **02.11, screen 53: when the sheet shows.** Pressing the hand opens it, as the archive draws; before, «Write a phrase» stood on the card at once. `crowd.mjs` line 333 counts `need-say` on the open card (`p.need`), now 0; nothing reads that value, and the crowd's `card-need` shot shows the card without the sheet. `scripts/flow` was not edited in this batch.
- [QUESTION] **02.11, screen 54: words and panels.** «Report» stays «report as illegal» and «Block» stays «Block the author»: the app's words (an Art. 16 DSA notice). «Report» and «Block» still open the old panels (`k-stack`, `k-field`) until map rows 57 and 8 (screen 56), so `.k-sheet-title`, `.k-two`, `.k-check` were not removed.
- [RESOLVED] **02.11, an offer's card.** Taken from family 62 on 02.11.
- [QUESTION] **02.11, two icons one token cannot tell apart.** Screens 46 and 79: the same icon tag with the same parent style has two colors in some themes of the archive; the app shows the more frequent. List: `python3 -I scripts/design/nd4-extract.py --colors`. In the same list, places a theme's file does not draw (a mark's dot, a card's section): the app draws them with the color that value has elsewhere in that theme.

- [RESOLVED] **02.11, owner's decisions.** Filters of screen 283: the author picks the topic in the composer; a composer frame with the choice is needed from the designer. «Talks» panel at 1440: as in the archive, no panel, panel from 1920. «Keep 2 h longer» of screen 37: not given, no button. Search and menu of screen 283: stay next to the row. Ad screens 261, 262, 263, 267, 271, 272: behind a flag, not visible to people. Screen 44: wide only. Screen 52 after a reload: the node gives the match.

- [QUESTION] **02.11, screen 62: the offer's hand.** The archive's «Say it with this offer» opens composing, as drawn; the old «I'm in» on an offer is gone. How a phrase is tied to the offer is not drawn and the node has no such link: the composer opens empty. Needed: what the button means. The card has no «more nearby» any more. The offer's tile in the feed stays old: no family of it in the archive.
- [QUESTION] **02.11, screen 52: reopening.** Reopening a matched phrase now shows 52: the node gives `match_id` on the card (replaces that part of the line above). «Talk» opens the talks list, not that talk. Needed: confirm or open the talk itself.
- [QUESTION] **02.11, ads behind the flag.** `VITE_ADS` off: no slots. On: the slot carries the archive's annotation words as drawn, and the sponsored tile (261) a sample text. Needed: real words before the flag is ever on.
- [QUESTION] **02.11, screen 283 at 390: the quiet label.** The «quiet» line stands under the head: not drawn so in the archive. Needed: its place.
- [QUESTION] **02.11, screens 49, 50 at 1440: the rail.** The rail covers the title of the likes list. Developer's defect or layout gap: to be measured when this family is next opened.

_(grows)_
- [RESOLVED 02.11] Screen 62: the venue's promo code is shown in the card's terms line. The archive has no promo code; a drawing is needed if the terms line does not suit.
- [RESOLVED 02.11] Screen 62: «No discount given» is the third row of the «…» menu on a venue's offer (screen 54) and opens the report page `report.html` with the kind and id; the e-mail there is optional, without it the person gets a code. The archive has no such row; the icon stays from block.
- [QUESTION] `report.html` is written for illegal content and in English: does «no discount given» need its own text? Today the page itself says a refused discount is filed from the offer and goes to a different place, and promises that a person reads every report.
- [RESOLVED 02.11] Screen 63: the exit opens in the same tab; direct `/o/…` links stay without the report button, no PIN and no anonymous report.
- [QUESTION 06.11] Screens 11–13 (moving here): the archive draws a 5-digit code on a digit keypad and «the same 4 pictures» to compare; the move protocol gives a 9-character code of letters and digits (depth/core/move_flow.ts:16 MOVE_CODE_LENGTH) and 4 check characters. Either the drawing takes 9 cells and a letter keyboard with characters to compare, or the protocol changes (shorter code, pictures) — a protocol change touches the web, depth and the node. The screens stay on the app's own drawing (Arrival.tsx) until then.
- [QUESTION 06.11] Section «Me» (128–145), mismatches with the archive from the previous session, not yet checked against shots: the «Away» durations differ from the archive; the language tile's line differs; «back» on screen 141; hubs, PIN and paper code drawn differently; «350 m» untranslated; the statements list is cut; the «Community rules» row is missing. Screen 143 (`Away.tsx`) waits for the owner's word: the archive's ready markup does not fit it.
- [QUESTION 06.11] Section «Entry» (01–16), same source: screen 05a is absent in the app; the register tile lost its testid; screens 01, 09–13 and 16 are not wired (11–13: see the moving item above).
- [SHOT 07.11, fixed] Screen 125/126 «Me» is now the archive markup at 390/820/1440 (family me-hub, flow-wide-085213 against the archive shots): one column, 6 tiles 3×2, value lines, footnote, rail; no right «Profile» pane at 1440. Not done: the «You now» block (live phrase, own table) is left out — GET /identities/me gives a phrase only its id and life, no text, and no table; the dots on «Security» and «Documents» are never lit — the node has no «something waits» mark. The pane code in Departure.tsx is no longer reached from Me: removal waits for the owner.
- [SHOT 07.11, fixed] Screen 113 «Talk», 1440: three panes as the archive — the rail, the talks list 400px, the talk takes the rest (the talk pane is the archive markup, chat-laptop.gen.tsx); a talk opened as its own screen at a wide width stands in the inbox beside the list. The reactions are five in a row as the archive: Wave, Good (the deal sticker), Thanks, Coffee?, Play; the «wow» sticker is out of the row. Not done: the «you both liked» chips over the list (the node has no such list), the «350 m» distance (a talk has nothing to measure from), the list's «?» stands over the panel, not in it.
- [SHOT 07.11, fixed] The rail at 1440 now reaches the window's foot on every screen (the .tabbar.nd-nav-laptop rule in the generator nd4-extract.py); on 113 it stood short.
- [SHOT 07.11, fixed] Screen 82 «No open tables»: the middle is the archive markup (tables-empty.gen.tsx), the same at three widths; the radius in the line is the app's tables radius, not the archive's «1 km».
- [SHOT 07.11, fixed] Screens 83–84 «New table», steps 1–2: the archive markup at 390/820/1440 (families new-table-game, new-table-how, new-table-set-on/off). At 820 and 1440 the wizard is a screen of its own beside the rail, as the archive draws it, not a pane beside the tables list (the 1440 decision from the old sheets is overruled by the archive). Not done: the help «?» in the head (the wizard has no tour), «about 20 min» in the caption (the node knows no duration), «Tavli is for two» is replaced by the seat count; the archive has no letters-left count on the name, so it is removed. Step 3 (85): the item below.
- [DECIDED 12.11, built 13.11: owner «Срок на узле»; POST /tables open_for 30/60/120/240 (db/097), the row drawn from the archive with 2 h lit, the node stands everyone up and closes the table when it runs out (tests tables_open.test.ts, tables.test.ts «Open for»); the time left on screen 80 is not drawn yet] Screen 85 «New table», step 3: the row «Open for 30 min / 1 h / 2 h / 4 h» is not drawn — the node takes no time to live for a table (POST /tables: game, variant, seats, place, radius, name), a table lives while someone sits at it. Is a time wanted: then it is a node field and a migration. The rest is the archive's: the «how neighbours see it» card with the seat dots, «How far» is a working choice of the node's four radii (300 m, 1 km, 3 km, 10 km; before, a table was always set at 1 km), the line about the name, «Open table»; at 820/1440 the screen stands beside the rail.
- [BUILT 13.11: «1 h 40 min left» is drawn from the node — GET /tables `mine` carries open_until; «move · 4 min» still is not] [SHOT 07.11] Screen 80 «Mine»: the person's tables are now the archive's rows — a table where the game is on as the lit row, one waiting for neighbours as the plain row with seat dots; no more tile grid. Not drawn: «1 h 40 min left» and «move · 4 min» — the node knows neither a table's time to live nor a move's time (the same question as «Open for» on 85); the «Waiting for neighbours» label above the waiting rows is not there yet.
- [SHOT 07.11] Tables at 1440 (79–81): the archive has one centred list column and no right pane; ours has the list and an empty «Nothing open» pane on the right where a table opens. Reworking the whole section's layout is a step of its own; left as is for now.
- [SHOT 07.11] Screen 81: the note on top of the list is now the archive's form — a bold line, a soft second one and a cross that hides it until the next visit. Our occasion differs: not «that table just filled up» (the node does not tell a seeker that) but «no more new tables this hour» after the node's 429. The crowd has no shot: it never reaches the hourly cap.
- [SHOT 07.11] Screens 103 and 106: a table nearby is always the archive's row now. The button says «Sit» while a seat is free; «Watch» when none is (103); «Join» with the line «plays a puzzle, join?» when the neighbour plays alone (106). Before, a solo table was the old tile with a mark.
- [SHOT 07.11, fixed] Screen 149 «Check your inbox»: the archive markup at 390/820/1440 (family cab-sent). The line names the e-mail typed on 148 and the link's 15 minutes from the node (LINK_TTL_MS). Not done: the countdown «Send again in 0:45» — the node has no resend timer, only ceilings (20 an hour and 60 a day per asker, 6 an hour per mailbox, relay/node/src/lib/adv.ts); the button is «Send again» with no clock and goes back to 148, where a request over a ceiling is refused with its wait. After a reload of /adv/sent the e-mail is not known (the tab keeps it in memory only), the line says «your e-mail».
- [QUESTION 10.11] Screen 114 «Talk · stickers»: the archive draws a panel of 12 stickers (hi, good, thanks, coffee?, thinking, rematch, star, smile, sunny, let’s play, your move, wow) and «6 a minute»; the owner's set of 13.10 is 8 (hi, thanks, deal, wow, coffee, good move, rematch, give up; depth/core/sticker.ts STICKER_IDS), the node keeps no sticker ceiling (not verified on the node). Which set: the archive's 12, then the SDK set and its words change; or the 8, then the panel is drawn with 8. Until the word the talk keeps its strip of five (screen 113).
- [QUESTION 10.11] Screen 131 «Security»: the row «How sosed keeps you safe» leads to no screen in the archive; ours opens «Documents» (144). Under «New paper code» the archive writes «made in May» with a dot; the device does not keep when its code was made, so the line is blank and there is no dot. Is a screen of its own «how we keep you safe» wanted, and the code date (then kept on the device when the code is issued).
- [DECIDED 12.11b, built 13.11: the row is drawn on the current-PIN step and opens the paper-code restore (screen 10) over Me; the device rises as a clean one, the new PIN seals the vault; from the code on there is no «back» (the node has already frozen this device's session) and a code of another identity is refused; a tab closed between the code and the PIN leaves the device waiting for the code again] Screen 134 «Change PIN»: the row «Forgot it? Use your paper code» is not drawn. Me has no way to set a PIN from the paper code without leaving the identity: restoring by code (screen 10) starts at the entry door. Is such a way from inside Me wanted (then the node checks the code without resetting the identity), or the row is dropped from the design.
- [QUESTION 11.11] Screen 48 «Around you» (radius sheet): the archive draws 4 circles (300 m, 1 km, 3 km, 10 km); the app has 5 (also 100 m). The sheet now draws one circle per app radius in the archive's style. Needed: drop 100 m, or draw the fifth circle. The count line «N phrases within 1 km» is off: the node gives no count per radius. The second line of the place card (district · city) is off: a place has only a name.
- [QUESTION 11.11] Screen 87 «…» at a table: the archive draws a «Confirm moves» switch (on by default on phones), «Pass the move», «Give up», «Pause», «New game», «Leave». The app has no move confirmation switch, no pause and no new game on the node; it has «Nudge» (the clock) and «Like» the archive does not draw. The sheet takes the archive's look with the app's items; needed: which of the archive's three come (each needs the node) and whether «Nudge» and «Like» stay.
- [QUESTION 11.11] Screen 30 «Place QR» (the sheet over the feed): the archive writes under the place «Old Town · 2.1 km from Molos» — its district and how far it is from the person's current place. The sheet has no such line yet: the QR carries only a cell, the name comes from the nearest city, and the sheet does not read the current place. Needed: whether to show the distance from the current place (the device knows both points, the node learns nothing), and what to write when there is no current place yet (a QR opened before choosing one).
- [QUESTION 11.11] Screens 160 and 161…254 (before the first move, game rules): the archive's start screen shows «ready» per seat, «You start · chosen at random» and «Starts by itself in 10 s»; the node has none of them (BACKEND_GAPS 160), so the app hides those lines and «Ready» proposes the round. The rules' variant chips are the archive's (Dots 5×5 / 7×7 / 9×9, Checkers Russian / English / Pool, …) while the app's games differ (Dots 3x3 / 2x2 / 4x4 boxes, one checkers): the chips are shown, not pressable. Which variants should the rules show?

- [DECIDED 12.11b «Победитель от узла», built: the node names `winners`, the card says «You won / Nikos won / A draw» (table-logic.ts overTitle)] [QUESTION 11.11] Screens 94/95 and 174, the round's result: the archive draws three cards — «Nikos won» and «A draw» (light, a flag) and «You won» (accent, a star). The node names no winner: it gives the score by seat and «over». The app takes the light card of 94/95: the bold line «round over», the soft line the players, the score beside. Needed: whether a win shows as the accent card 174 (the node would then need a winner) and what a draw says.
- [DECIDED 12.11, built] Screen 102, a watcher: the archive's pill «Watching · 3 watch · players don’t see who». The node gives a watcher no count of watchers; the pill says «watching». Needed: whether to show the count. Owner 12.11 «Показывать число»: the pill takes the `watching` count from the node's table view — «Watching · N watch · players don’t see who», no names (table.test.ts «screen 102», 13.11).

- [DECIDED 12.11, built] Screen 96 «Nikos left the table · if he’s not back in 2 min, you win», buttons «Leave» and «Wait 2 min»: the node does not say a player stepped away and awards no win by a timer. The card exists (one family with 94/95/99); the node is missing. Needed: whether to build the leave countdown (the node needs an event and a win rule). Owner 12.11 «Таймер на узле»: the node waits 2 min for a player of two who stood up (`state.gone`); back in time — their seat, else the one who stayed wins; the card «Your opponent left the table» with «Leave» and «Wait 2 min» (tests tables_gone «screen 96», table.test.ts, 13.11). The card has no name: the node does not name who left.

- [QUESTION 11.11] Screen 90, a move in two steps: the archive puts «Your move: 22 → 18, takes one» with «Undo» and «Confirm move» under the board. In the app a tap on the board sends the move at once (every board's onMove, Table.tsx). Needed: whether every game gets the confirm step (it changes the input of all boards) or only some, and which.

- [DECIDED 12.11b, built 13.11: the magnifier on boards of 64 cells and the battleship sea, double tap or +, map with a frame] Screen 91, the board zoomed in («Zoomed in · drag to move around», «Fit board» −) and the «Zoom in» + button that 86–90 draw on the board: the app has no zoom; the boards fit the pane. Needed: whether the zoom is for every board or only the large ones (battleship, chess), and the gesture (pinch, the button, both).

- [DECIDED 12.11b «Правила на узле», built: checkers forced take and chain, chess check, castling, en passant, mate and stalemate kept by the node (tables_rules.ts)] [QUESTION 11.11] Screen 173, checkers «you must take»: in checkers and chess the legality of a move stays with the people, the node checks only the turn and the cell (relay/node/src/lib/tables_grid.ts:23), so nobody computes a forced capture. Needed: whether the node gets the checkers rules (then the hint and an illegal move refused) or the hint goes.

- [QUESTION 11.11] Screens 172/180/222/265, my table waiting: the archive's row says «Waiting for a neighbour · seen within 1 km · open 1 h 40 min» and the foot «Close table · Invite». The table's view carries neither the radius (area_radius is only in the create body, depth/core/tables.ts:62) nor how long the table stays open (expires_at is the move's), and there is no invite. The app's row says «Waiting for a neighbour» and the game; the foot stays «Stand · Start». Needed: whether the node gives the radius and the table's lifetime to the view, and what «Invite» does.

- [QUESTION 11.11] Screen 120 «Chess with Eleni … Back to talk»: a game started from a talk. In the app a game is only a table found in the list; a talk cannot open one (no table call in app/src/screens/talks). Needed: whether a talk starts a game, and where «Back to talk» leads.
- [QUESTION 11.11] Screen 181 «check · move the king» and a line «Nikos: Coffee after the game?» over the board («Show messages on the board»). The node leaves chess rules to people (relay/node/src/lib/tables_grid.ts:1-7), so nobody knows a check; the board shows no lines. Needed: whether the node learns check, and whether lines show on the board.

- [DECIDED 12.11, built] Screens 188 durak and 256 poker «Waiting for 2 more players»: owner 12.11 «Места в виде стола». The node gives `seat_count` in GET /tables/:id (routes/tables.ts, test tables.test.ts); the app counts the free seats (table-logic freeSeats), draws them dimmed in the grid and says «Waiting for N more players» (test table.test.ts).
- [DECIDED 12.11b, built 13.11: confirm on all boards; magnifier on big boards] Screens 90 «Your move: 22 → 18, takes one · Undo · Confirm move» and 91 «Zoomed in · drag to move around · − / +»: the app sends a move on the tap, with no confirm step and no undo, and the board has no zoom. Needed: whether a move waits for «Confirm» (one more tap per move, a pending move that the timer may burn), and whether zoom is for every board or only the big ones (battleship, checkers).
- [DECIDED 12.11, built] Screen 173 «you must take»: owner 12.11 «Правила на узле». The node keeps checkers and chess whole (relay/node/src/lib/tables_rules.ts) and marks the side to move: `grid.must` (a take is due) and `grid.check` (in check); the app puts «you must take» / «check · move the king» on the other's chip (table-logic moveHint, test table-hint-look).
- [QUESTION 12.11] Screen 138 departure-1 «Talks · 3 active»: the app takes the archive's rows but says «come along», because the move screen has no count of talks (the node sends none to it). Also the archive's rows replace the owner's tiles of 28.10 (phrases, talks, tables). Needed: whether the row counts talks (then the app reads the count first) and whether the owner keeps the rows over the tiles.
- [QUESTION 12.11] Screen 140 departure-3 «Same digits there? · The new device shows 4 digits too.»: the check is 4 signs of a 32-sign alphabet, letters and digits (depth/core/transfer.ts checkCharacters), not digits only. The app says «Same signs there? · The new device shows 4 signs too.» on the archive's markup, and «Same · Different» in place of «Yes, it's me · No». Needed: the sheet's word for the signs, or digits only on the node (a change of the check and both clients).
- [QUESTION 12.11] Screen 146 «Appeal · Why should it be looked at again? · 64 / 500 · A different moderator answers within 2 days. You can appeal once. · Send appeal»: the node has no appeal call; it says so itself (relay/node/src/routes/statements.ts: «The internal appeal system of Article 20 does not exist yet»), and the app's statement opens the ways to appeal (support, the coordinator, a court) instead. «A different moderator» is a person; the owner decided on 13.10 that complaints and appeals go to a person. Needed: whether the Article 20 appeal (one per decision, 500 characters, an answer in 2 days) comes into the alpha as a node piece, or the sheet waits and the statement keeps the ways.
- [QUESTION 12.11] Screens 132 «Notifications · ask» and 133 «Notifications · settings»: the app sends no push notifications and the node has no push sender (no subscription, no keys); the screens would ask for a permission nothing uses. Needed: whether push notifications are in the alpha (then a node piece and its keys first) or the two sheets wait.
- [DECIDED 12.11, built] Screen 107 table-solo-guest «300 m away · you'll see the name after you accept»: owner 12.11 «Как в архиве». Built: the card shows no name, its second line «you'll see the name after you accept» (app/src/screens/tables/Table.tsx, test table-solo-look). The distance: the device measures to the table's published centre and sends only the number rounded up to 100 m (privacy §6; the node keeps it in db/095 `away_m`), gives it as `away` beside a player alone, the card reads «300 m away · …» (tests tables_solo.test.ts, table-solo-look, 13.11). The name: the node gives a guest's name as "" beside a player alone until the guest is let to play (routes/tables.ts; test tables_solo.test.ts, 13.11).
- [QUESTION 12.11] Screen 250 battleship «Drag ships · tap to turn · Turn · Shuffle · Ready»: the owner decided on 27.10.2026 that the app deals the fleet and the person only shuffles (app/src/screens/tables/sea-place.ts); the app has «Shuffle» and «Fleet ready», no drag and no turn. Needed: whether placing by hand comes back (drag, turn, the node's no-touching rule checked as one drags) or the sheet drops the drag line and «Turn».
- [QUESTION 12.11] Screen 249 battleship «Your fleet · Nikos hit 2 of 11 · My fleet · 9 left» behind a button: the app shows my sea beside the other's on the panel at all times, and the fleet is 20 cells (4, 3, 3, 2, 2, 2, 1, 1, 1, 1), not 11. Needed: whether my sea goes behind a button on the phone, and what «of N» counts (cells or ships).
- [DECIDED 12.11] Screen 199 hangman «One word, 4–12 letters, no names»: owner 12.11 — the node takes 4 to 12 letters (relay/node/src/lib/tables_word.ts playWord), the line goes in as drawn; «no names» stays a request to people, the node cannot tell a name.
- [QUESTION 12.11] Screen 215 dominoes «place the 6·2 on either end»: the archive draws only a bone that fits both ends. The app shows the hint in that case only; a bone for one end and a draw from the pile get no line. Needed: the words for «place the 6·1 on the left end» and «no bone fits · take from the pile», or the hint stays for both ends only.
- [QUESTION 13.11] Screen 114 `chat-stickers`, stickers in a talk «Stickers · 6 a minute»: the archive draws a sheet of 12 (hi, good, thanks, coffee?, thinking, rematch, star, smile, sunny, let’s play, your move, wow; SCREENS_spec.md:628), while the owner's set of 13.10 is 8 stickers (depth/core/sticker.ts STICKER_IDS: hi, thanks, deal, wow, coffee, move, again, giveup), and the node and the app know only those. On both screen 113 and 114 the talk's foot is the same five chips (Wave, Good, Thanks, Coffee?, Play): the archive draws no button that opens the sheet. Needed: which set in a talk (the owner's 8 or the archive's 12) and what opens the sheet. For now the talk has five chips and no sheet; at the table sheet 101 exists (8 stickers).
- [DECIDED 12.11, built] Screen 167 (and 12 twins) «Other tables nearby · 6 open within 1 km» and «You won 14 : 11»: owner 12.11 «И столы, и счёт». The node names the winners (`board.winners`, tables_engine winnersOf); the open tables are counted by the app from the first page of GET /tables within 1 km, this table left out, «6+» when there is more (table-logic nearbyCount, test table.test.ts).

- [DECIDED 12.11, built] Screens 97 «Nikos ran out of time · the move passed to you · 1 of 3 passes» and 98 «Paused · Nikos agreed · up to 30 min · the table waits», button «Resume»: the node has no table pause (grep `pause` over relay/node/src/lib/tables_*.ts is empty; routes hold only the send pause of profile.ts, no table pause) and no count of timed-out passes (a lapsed turn passes on only in durak, tables_deck.ts:29). Needed: whether to build a pause by agreement and the «3 passes» limit; the node would need both rules. Owner 12.11 «Как в архиве»: a pause by every player's consent (`kind: "pause"`), the move's clock stands up to 30 min, «Resume» for any player, past that the node resumes; silence on a pause makes no spectator; the board counts lapsed turns by seat (`state.passes`; the limit of 3 was on the node already) (tests tables_pause «screen 97/98», table.test.ts, 13.11). The 97 line «{name} skipped the move · n of 3 passes in a row» from the node's count (table.test.ts «screen 97»).

## Reconciliation over 283 screens
Filled in session 6 of the plan «Design up to the brief» (docs/GOALS_EN.md §7): for each screen whose app shot differs from the mockup — the screen number, width, shot path and what is off; node gaps from BACKEND_GAPS that change a screen; owner decisions against the archive (stickers: owner 13.10 «Стикеры ОСТАВЛЯЕМ… В альфе», 8 of them; 101 built, 114 is a question above).

Measured 17.11 (scripts/design/nd4-compare.py over the shots of scripts/design/back-walk.mjs and the crowd scripts/flow/crowd.mjs, theme Limestone, day): 839 of 849 screen × width pairs compared, median 9.53, 21 pairs above 15. The number is the mean difference of a shot from the archive mockup, 0..100, 0 = same. «—» is a width where the app does not draw the screen by design: `ad-panel` and `empty-panel` are the right pane of the desktop only, `ad-sidebar` sits under the laptop rail only, `nearby-scroll` and `nearby-scroll-up` are the phone feed only.

Read by eye 17.11, three of the 21 pairs above 15 (shots side by side in the session scratchpad, cmp-out/):
- `chess-turn` 820: the archive shows a middle game in a card with «check · move the king»; the app shot is the opening position, the board fills the width and the table chat (reactions and the message field) sits under it. The position is the walk's, the chat under the board at 820 is the app's.
- `ad-puzzle-solved` 820: the archive solves a checkers puzzle with one «Next puzzle»; the app shot is the battleship puzzle with three buttons in the foot (table, again, next). The walk opens another puzzle; the foot is the app's.
- `help-feed-2` 390: the archive tour has 4 steps («2 of 4»), the app's has 3 («2 of 3»); the archive's category chips (All, Neighbours, Activities, Things) are not in the app shot. Both are known: the node has no phrase kinds yet, so the chips and the tour step about them wait (BACKEND_GAPS 33, app/src/screens/Feed.tsx:123).
- `checkers-turn` 820: the archive shows a mid game with «you must take»; the app shot is the opening position with no such line, and the table chat sits under the board (as in `chess-turn`).
- `table-solo` 820: the archive is a checkers puzzle «Your move · win in 2»; the app shot is the battleship puzzle already solved. The walk's state, not the look.
- `battleship-place` 820: the archive draws grey ships on the grid with «Turn» and «Shuffle» and a «Ready» pill; the app paints the ships as filled cells, shows a row of fleet chips and «place», with no «Turn» and «Shuffle».
- `four-over` 820: the archive is «You won» on a full board of discs with «Rematch»; the app shot is «A draw» as a thin line over an empty board of grey dots. The empty board is the walk's: its stand table is seeded over with no discs (scripts/design/back-walk.mjs:173, `cells: {}`); the thin result line in place of the archive's banner is the app's.
- `chapayev-turn` 820: the archive draws a cream-and-rose board with the aim arrow and «flick a checker»; the app's board is grey-blue squares, no aim. The colour is the app's.
- `move-confirm` 820: the archive confirms a checkers move with «Undo» and «Confirm move» side by side; the app shot is four in a row with the two stacked and a row of column arrows under them.
- `durak-over` 820 (and the other `*-over` at 820): the archive shows the «You won» banner over the final table; the app draws a list card «the game is over» (Rematch, Keep talking, Other tables nearby) in its place.
- `help-game` 390: the archive's tour card has two lines («…and fade. Hide them with the eye, open the talk here»), the app's one; the app also keeps the table chat under the board on the phone.
- `feed-blocked` 1440: the archive feed is full; the stand has two phrases. The data, not the look.

| № | screen | 390 | 820 | 1440 |
|---|---|---|---|---|
| 1 | `splash-lang` | 3.74 | 8.24 | 7.29 |
| 2 | `register-1` | 4.57 | 7.43 | 7.02 |
| 3 | `register-2` | 4.85 | 7.70 | 7.19 |
| 4 | `register-2b` | 4.89 | 7.58 | 7.12 |
| 5 | `register-3` | 7.87 | 9.51 | 8.54 |
| 6 | `unlock` | 6.61 | 7.43 | 9.13 |
| 7 | `unlock-error` | 4.92 | 7.42 | 7.00 |
| 8 | `forget-confirm` | 3.44 | 10.88 | 9.85 |
| 9 | `locked` | 4.16 | 7.38 | 6.98 |
| 10 | `restore` | 4.74 | 7.43 | 7.04 |
| 11 | `arrival-1` | 6.00 | 7.65 | 7.12 |
| 12 | `arrival-2` | 5.88 | 7.43 | 7.07 |
| 13 | `arrival-3` | 5.67 | 7.74 | 7.19 |
| 14 | `loading` | 7.79 | 10.18 | 9.44 |
| 15 | `update` | 3.19 | 8.08 | 7.57 |
| 16 | `site` | 10.57 | 8.55 | 7.58 |
| 17 | `wizard-1` | 6.88 | 8.65 | 6.91 |
| 18 | `wizard-2` | 6.13 | 8.49 | 7.46 |
| 19 | `wizard-3` | 8.80 | 8.53 | 7.83 |
| 20 | `wizard-4` | 9.09 | 11.53 | 7.36 |
| 21 | `wizard-5` | 7.67 | 8.63 | 7.82 |
| 22 | `place` | 13.13 | 13.05 | 9.21 |
| 23 | `place-map` | 8.84 | 11.22 | 8.35 |
| 24 | `place-map-3` | 6.64 | 9.65 | 7.89 |
| 25 | `place-map-10` | 6.36 | 9.18 | 7.50 |
| 26 | `place-map-sea` | 7.15 | 9.99 | 8.33 |
| 27 | `place-map-nocity` | 11.21 | 14.79 | 11.91 |
| 28 | `place-map-noland` | 5.90 | 8.83 | 7.20 |
| 29 | `place-map-wider` | 5.11 | 8.58 | 7.11 |
| 30 | `place-qr` | 5.85 | 9.16 | 8.66 |
| 31 | `nearby` | 10.28 | 13.68 | 10.91 |
| 32 | `nearby-scroll` | 9.55 | — | — |
| 33 | `nearby-scroll-up` | 9.81 | — | — |
| 34 | `help-feed-1` | 13.22 | 9.71 | 11.67 |
| 35 | `help-feed-2` | 16.89 | 9.93 | 9.07 |
| 36 | `feed-own` | 10.41 | 14.20 | 10.99 |
| 37 | `my-phrase` | 7.27 | 9.06 | 7.52 |
| 38 | `phrase-rejected` | 5.32 | 8.49 | 7.21 |
| 39 | `phrase-faded` | 5.54 | 8.20 | 7.26 |
| 40 | `feed-loading` | 6.01 | 8.60 | 9.04 |
| 41 | `feed-empty` | 7.49 | 13.50 | 10.98 |
| 42 | `feed-error` | 7.38 | 13.26 | 10.97 |
| 43 | `feed-search` | 6.94 | 8.50 | 8.84 |
| 44 | `empty-panel` | — | — | 9.05 |
| 45 | `link-gone` | 6.14 | 8.83 | 7.04 |
| 46 | `feed-hidden` | 10.72 | 13.70 | 13.41 |
| 47 | `feed-blocked` | 10.70 | 14.98 | 15.10 |
| 48 | `radius` | 7.35 | 11.42 | 9.14 |
| 49 | `my-marks` | 5.80 | 8.30 | 8.85 |
| 50 | `my-marks-empty` | 3.83 | 12.22 | 11.31 |
| 51 | `card-in` | 8.21 | 9.01 | 9.77 |
| 52 | `card-both` | 6.64 | 9.30 | 8.22 |
| 53 | `card-need` | 6.63 | 9.87 | 10.24 |
| 54 | `card-more` | 4.86 | 7.86 | 8.29 |
| 55 | `help-phrase` | 11.00 | 5.56 | 10.53 |
| 56 | `block-confirm` | 5.60 | 9.18 | 8.72 |
| 57 | `notice` | 7.59 | 9.36 | 8.46 |
| 58 | `notice-sent` | 6.99 | 10.28 | 11.42 |
| 59 | `composer` | 9.15 | 10.02 | 8.25 |
| 60 | `composer-refused` | 5.40 | 7.66 | 6.83 |
| 61 | `composer-offer` | 8.21 | 8.66 | 8.84 |
| 62 | `offer-card` | 6.29 | 9.12 | 10.19 |
| 63 | `offer-exit` | 4.96 | 8.31 | 7.27 |
| 64 | `lost-feed` | 8.53 | 10.54 | 9.29 |
| 65 | `lost-compose` | 7.19 | 10.00 | 7.97 |
| 66 | `lost-open` | 9.04 | 11.07 | 9.82 |
| 67 | `lost-seen` | 8.51 | 11.23 | 9.62 |
| 68 | `lost-print` | 6.75 | 10.27 | 7.73 |
| 69 | `lost-scan` | 7.52 | 10.57 | 9.51 |
| 70 | `lost-found` | 5.74 | 13.45 | 10.44 |
| 71 | `spot-new` | 8.76 | 11.45 | 8.71 |
| 72 | `spot-poster` | 6.79 | 11.59 | 8.76 |
| 73 | `spot-live` | 10.25 | 14.56 | 11.71 |
| 74 | `spot-scan` | 6.35 | 10.46 | 8.38 |
| 75 | `spot-feed` | 8.26 | 9.65 | 7.78 |
| 76 | `spot-gone` | 3.74 | 8.51 | 7.48 |
| 77 | `spot-mine` | 5.77 | 8.04 | 7.23 |
| 78 | `spot-pin` | 8.28 | 9.39 | 8.12 |
| 79 | `tables` | 8.92 | 11.86 | 10.19 |
| 80 | `tables-mine` | 9.69 | 14.44 | 10.72 |
| 81 | `tables-full` | 9.73 | 12.21 | 10.25 |
| 82 | `tables-empty` | 5.84 | 12.12 | 11.12 |
| 83 | `new-table-1` | 7.89 | 9.57 | 7.29 |
| 84 | `new-table-2` | 7.49 | 10.80 | 7.62 |
| 85 | `new-table-3` | 5.85 | 9.79 | 7.64 |
| 86 | `help-game` | 25.83 | 12.18 | 14.42 |
| 87 | `table-more` | 5.20 | 9.37 | 9.44 |
| 88 | `game-chat` | 10.21 | 12.77 | 10.62 |
| 89 | `chat-hidden` | 10.12 | 13.03 | 11.34 |
| 90 | `move-confirm` | 14.96 | 15.55 | 12.24 |
| 91 | `board-zoom` | 9.37 | 11.40 | 8.97 |
| 92 | `table-pass-confirm` | 4.78 | 10.95 | 9.27 |
| 93 | `table-giveup-confirm` | 4.45 | 10.35 | 9.34 |
| 94 | `game-lost` | 9.55 | 12.53 | 10.75 |
| 95 | `game-draw` | 9.95 | 12.68 | 10.82 |
| 96 | `game-left` | 10.96 | 13.27 | 11.31 |
| 97 | `game-timeout` | 9.92 | 12.42 | 11.48 |
| 98 | `game-paused` | 12.30 | 14.09 | 12.09 |
| 99 | `game-reconnect` | 10.13 | 12.49 | 11.09 |
| 100 | `game-timer` | 11.90 | 13.98 | 12.05 |
| 101 | `game-stickers` | 8.09 | 11.71 | 10.31 |
| 102 | `game-watch` | 8.53 | 11.33 | 9.58 |
| 103 | `tables-watch` | 8.79 | 11.87 | 10.23 |
| 104 | `table-solo` | 10.45 | 15.62 | 13.12 |
| 105 | `table-solo-over` | 15.56 | 17.32 | 13.59 |
| 106 | `tables-row-solo` | 9.27 | 12.10 | 10.62 |
| 107 | `table-solo-guest` | 10.76 | 13.70 | 11.15 |
| 108 | `inbox` | 5.46 | 12.39 | 10.31 |
| 109 | `inbox-empty` | 4.89 | 11.88 | 11.00 |
| 110 | `offer` | 5.86 | 9.17 | 10.14 |
| 111 | `offer-waiting` | 5.62 | 8.02 | 9.62 |
| 112 | `offer-gone` | 6.24 | 9.53 | 11.26 |
| 113 | `chat` | 7.94 | 10.22 | 9.23 |
| 114 | `chat-stickers` | 5.51 | 8.13 | 8.10 |
| 115 | `chat-offline` | 9.12 | 8.13 | 8.17 |
| 116 | `chat-more` | 8.80 | 8.03 | 8.22 |
| 117 | `chat-fade` | 7.35 | 10.13 | 8.72 |
| 118 | `chat-game` | 11.63 | 9.49 | 10.73 |
| 119 | `chat-game-offer` | 7.37 | 8.40 | 8.13 |
| 120 | `chat-game-board` | 13.39 | 13.99 | 11.05 |
| 121 | `chat-safety` | 7.22 | 11.34 | 9.46 |
| 122 | `chat-keys` | 8.67 | 8.32 | 9.68 |
| 123 | `chat-end-confirm` | 3.80 | 11.15 | 9.21 |
| 124 | `chat-ended` | 3.41 | 7.89 | 8.20 |
| 125 | `me` | 6.15 | 7.70 | 6.99 |
| 126 | `me-restrict` | 6.66 | 8.67 | 7.09 |
| 127 | `me-profile` | 10.12 | 9.56 | 8.23 |
| 128 | `theme` | 6.27 | 8.23 | 7.09 |
| 129 | `lang` | 7.46 | 9.95 | 7.60 |
| 130 | `me-visibility` | 4.81 | 8.09 | 10.16 |
| 131 | `me-security` | 4.61 | 7.63 | 6.61 |
| 132 | `notif-ask` | 11.17 | 8.72 | 8.74 |
| 133 | `notif-settings` | 5.42 | 8.10 | 7.11 |
| 134 | `change-pin` | 5.51 | 7.79 | 6.77 |
| 135 | `reissue-1` | 5.93 | 8.68 | 7.31 |
| 136 | `reissue-2` | 5.97 | 8.73 | 7.34 |
| 137 | `reissue-3` | 5.16 | 8.42 | 7.15 |
| 138 | `departure-1` | 8.66 | 8.92 | 8.34 |
| 139 | `departure-2` | 11.63 | 9.25 | 9.14 |
| 140 | `departure-3` | 8.73 | 8.24 | 8.40 |
| 141 | `departure-done` | 3.63 | 8.92 | 7.46 |
| 142 | `step-away` | 6.91 | 9.11 | 7.84 |
| 143 | `away` | 10.64 | 9.29 | 8.21 |
| 144 | `legal` | 6.60 | 8.85 | 7.57 |
| 145 | `statements` | 6.30 | 8.64 | 7.65 |
| 146 | `appeal` | 6.97 | 8.94 | 7.68 |
| 147 | `reset` | 7.56 | 8.11 | 7.56 |
| 148 | `cab-sign-in` | 7.36 | 9.01 | 7.56 |
| 149 | `cab-sent` | 3.72 | 7.39 | 7.53 |
| 150 | `cab-expired` | 4.67 | 8.63 | 7.67 |
| 151 | `cab-venues` | 5.91 | 7.64 | 7.19 |
| 152 | `cab-add-venue` | 7.86 | 8.68 | 8.06 |
| 153 | `cab-place-qr` | 11.20 | 8.50 | 8.01 |
| 154 | `cab-verify` | 9.11 | 10.66 | 9.22 |
| 155 | `cab-new-offer` | 11.75 | 9.11 | 8.93 |
| 156 | `cab-offers` | 7.34 | 7.79 | 7.07 |
| 157 | `cab-offer-stats` | 12.84 | 12.26 | 9.78 |
| 158 | `cab-offer-stopped` | 7.24 | 8.27 | 7.94 |
| 159 | `cab-account` | 5.28 | 7.29 | 6.66 |
| 160 | `dots-start` | 9.41 | 12.39 | 11.96 |
| 161 | `dots-rules` | 7.15 | 10.68 | 9.59 |
| 162 | `dots-full-rules` | 8.96 | 11.82 | 9.83 |
| 163 | `dots-settings` | 8.20 | 12.36 | 10.47 |
| 164 | `dots-wait` | 10.66 | 11.74 | 11.01 |
| 165 | `dots-turn` | 8.86 | 12.05 | 9.90 |
| 166 | `dots-over` | 10.49 | 13.10 | 10.38 |
| 167 | `dots-summary` | 9.45 | 9.10 | 7.87 |
| 168 | `checkers-start` | 9.63 | 12.39 | 11.97 |
| 169 | `checkers-rules` | 6.43 | 10.72 | 9.55 |
| 170 | `checkers-full-rules` | 9.12 | 13.57 | 11.56 |
| 171 | `checkers-settings` | 7.37 | 12.38 | 10.49 |
| 172 | `checkers-wait` | 10.81 | 12.81 | 12.60 |
| 173 | `checkers-turn` | 11.90 | 15.73 | 12.46 |
| 174 | `checkers-over` | 14.10 | 15.92 | 12.28 |
| 175 | `checkers-summary` | 12.23 | 11.98 | 9.60 |
| 176 | `chess-start` | 8.57 | 12.41 | 12.29 |
| 177 | `chess-rules` | 6.71 | 11.10 | 9.83 |
| 178 | `chess-full-rules` | 7.01 | 11.79 | 10.06 |
| 179 | `chess-settings` | 8.16 | 12.52 | 10.47 |
| 180 | `chess-wait` | 9.35 | 11.87 | 11.80 |
| 181 | `chess-turn` | 10.70 | 16.60 | 12.10 |
| 182 | `chess-over` | 12.73 | 16.21 | 11.57 |
| 183 | `chess-summary` | 11.17 | 13.88 | 9.90 |
| 184 | `durak-start` | 9.79 | 12.28 | 11.87 |
| 185 | `durak-rules` | 6.61 | 11.09 | 9.85 |
| 186 | `durak-full-rules` | 7.84 | 12.68 | 10.26 |
| 187 | `durak-settings` | 7.95 | 12.34 | 10.36 |
| 188 | `durak-wait` | 10.52 | 13.61 | 12.43 |
| 189 | `durak-turn` | 10.14 | 13.97 | 11.75 |
| 190 | `durak-over` | 12.89 | 15.95 | 12.15 |
| 191 | `durak-summary` | 10.95 | 11.59 | 9.34 |
| 192 | `hangman-start` | 8.83 | 12.42 | 11.98 |
| 193 | `hangman-rules` | 5.75 | 10.65 | 9.50 |
| 194 | `hangman-full-rules` | 7.78 | 11.27 | 9.86 |
| 195 | `hangman-settings` | 8.22 | 12.33 | 10.48 |
| 196 | `hangman-wait` | 9.77 | 12.83 | 12.43 |
| 197 | `hangman-turn` | 9.25 | 11.47 | 10.93 |
| 198 | `hangman-over` | 10.29 | 12.77 | 10.70 |
| 199 | `hangman-word` | 12.86 | 13.05 | 10.94 |
| 200 | `hangman-summary` | 9.88 | 9.20 | 8.97 |
| 201 | `tavli-start` | 8.63 | 12.41 | 12.33 |
| 202 | `tavli-rules` | 6.48 | 10.51 | 9.47 |
| 203 | `tavli-full-rules` | 7.46 | 12.70 | 10.47 |
| 204 | `tavli-settings` | 7.39 | 12.21 | 10.44 |
| 205 | `tavli-wait` | 10.97 | 13.05 | 12.32 |
| 206 | `tavli-turn` | 14.58 | 14.65 | 11.40 |
| 207 | `tavli-over` | 15.64 | 15.81 | 11.68 |
| 208 | `tavli-whole` | 12.36 | 14.72 | 11.49 |
| 209 | `tavli-summary` | 11.49 | 11.22 | 8.41 |
| 210 | `domino-start` | 9.63 | 12.38 | 11.99 |
| 211 | `domino-rules` | 6.31 | 10.66 | 9.53 |
| 212 | `domino-full-rules` | 7.06 | 11.24 | 9.83 |
| 213 | `domino-settings` | 8.38 | 12.34 | 10.49 |
| 214 | `domino-wait` | 9.77 | 12.24 | 12.12 |
| 215 | `domino-turn` | 9.25 | 11.34 | 10.03 |
| 216 | `domino-over` | 9.57 | 12.45 | 9.80 |
| 217 | `domino-summary` | 10.00 | 9.11 | 8.42 |
| 218 | `chapayev-start` | 9.70 | 12.39 | 11.99 |
| 219 | `chapayev-rules` | 6.56 | 11.14 | 9.80 |
| 220 | `chapayev-full-rules` | 7.44 | 11.99 | 10.54 |
| 221 | `chapayev-settings` | 8.63 | 12.54 | 10.47 |
| 222 | `chapayev-wait` | 10.60 | 13.25 | 12.71 |
| 223 | `chapayev-turn` | 11.13 | 17.09 | 12.35 |
| 224 | `chapayev-over` | 13.08 | 16.10 | 12.68 |
| 225 | `chapayev-summary` | 9.68 | 11.94 | 9.47 |
| 226 | `reversi-start` | 9.35 | 12.41 | 12.31 |
| 227 | `reversi-rules` | 6.09 | 11.06 | 9.81 |
| 228 | `reversi-full-rules` | 5.88 | 11.20 | 9.97 |
| 229 | `reversi-settings` | 8.57 | 12.52 | 10.47 |
| 230 | `reversi-wait` | 8.43 | 11.63 | 11.49 |
| 231 | `reversi-turn` | 9.55 | 12.16 | 10.12 |
| 232 | `reversi-over` | 11.05 | 13.34 | 10.56 |
| 233 | `reversi-summary` | 8.33 | 9.44 | 8.16 |
| 234 | `four-start` | 8.84 | 12.39 | 11.99 |
| 235 | `four-rules` | 6.25 | 11.09 | 9.80 |
| 236 | `four-full-rules` | 7.99 | 11.70 | 10.39 |
| 237 | `four-settings` | 8.59 | 12.51 | 10.46 |
| 238 | `four-wait` | 9.79 | 13.27 | 12.96 |
| 239 | `four-turn` | 11.42 | 14.71 | 11.10 |
| 240 | `four-over` | 12.80 | 15.75 | 11.53 |
| 241 | `four-summary` | 10.52 | 10.07 | 10.50 |
| 242 | `battleship-start` | 8.56 | 12.41 | 11.99 |
| 243 | `battleship-rules` | 6.71 | 11.13 | 9.80 |
| 244 | `battleship-full-rules` | 7.66 | 11.86 | 10.37 |
| 245 | `battleship-settings` | 8.40 | 12.53 | 10.46 |
| 246 | `battleship-wait` | 9.10 | 10.22 | 9.08 |
| 247 | `battleship-turn` | 12.68 | 15.59 | 11.22 |
| 248 | `battleship-over` | 8.83 | 11.59 | 8.83 |
| 249 | `battleship-fleet` | 8.97 | 11.67 | 10.63 |
| 250 | `battleship-place` | 14.77 | 16.00 | 13.48 |
| 251 | `battleship-summary` | 9.27 | 9.05 | 8.13 |
| 252 | `poker-start` | 9.14 | 12.35 | 11.92 |
| 253 | `poker-rules` | 6.76 | 11.04 | 9.78 |
| 254 | `poker-full-rules` | 7.36 | 11.48 | 10.01 |
| 255 | `poker-settings` | 6.88 | 12.32 | 10.35 |
| 256 | `poker-wait` | 8.22 | 11.84 | 11.64 |
| 257 | `poker-turn` | 8.58 | 13.47 | 9.76 |
| 258 | `poker-over` | 10.04 | 13.21 | 10.09 |
| 259 | `poker-bet` | 10.67 | 13.69 | 10.47 |
| 260 | `poker-summary` | 10.22 | 10.62 | 8.37 |
| 261 | `ad-feed` | 9.98 | 12.47 | 10.17 |
| 262 | `ad-empty` | 9.27 | 13.04 | 10.97 |
| 263 | `ad-liked` | 6.27 | 8.45 | 8.86 |
| 264 | `ad-tables` | 9.04 | 11.83 | 10.15 |
| 265 | `ad-wait` | 11.15 | 12.35 | 10.23 |
| 266 | `ad-summary` | 9.90 | 9.11 | 7.93 |
| 267 | `ad-chat-ended` | 4.29 | 8.05 | 7.75 |
| 268 | `ad-panel` | — | — | 9.08 |
| 269 | `ad-tables-empty` | 7.25 | 11.54 | 9.75 |
| 270 | `ad-inbox-empty` | 5.56 | 11.72 | 11.02 |
| 271 | `ad-liked-empty` | 4.09 | 12.29 | 11.34 |
| 272 | `ad-phrase-faded` | 5.07 | 8.06 | 6.92 |
| 273 | `ad-offer-gone` | 8.29 | 9.38 | 11.63 |
| 274 | `ad-link-gone` | 8.21 | 9.55 | 8.77 |
| 275 | `ad-composer-limit` | 5.81 | 7.88 | 7.01 |
| 276 | `ad-offer-waiting` | 6.00 | 8.22 | 10.10 |
| 277 | `ad-search` | 7.52 | 8.60 | 8.97 |
| 278 | `ad-me` | 6.74 | 8.01 | 6.90 |
| 279 | `ad-puzzle-solved` | 16.31 | 17.50 | 13.65 |
| 280 | `ad-game-lost` | 10.10 | 12.87 | 10.82 |
| 281 | `ad-watch` | 9.35 | 11.56 | 9.67 |
| 282 | `ad-full-rules` | 8.93 | 11.62 | 10.23 |
| 283 | `ad-sidebar` | — | — | 9.57 |
