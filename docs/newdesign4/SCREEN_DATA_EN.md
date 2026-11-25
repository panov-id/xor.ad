# Screen data: what a screen gets, in what form, and when

For the designer and the layout developer. «On open»: the screen asks once when it opens. «Push»: the server sends it with no request. «Every N s»: a timer. «After the action»: the answer to a tap. Limits are from the code.

## Feed
- Cards come 30 a page; «more» loads the next page. On open, on a radius change, and on a retry after a failure. No push, no timer.
- A phrase: text up to 128 characters, a like count, a mark «lost» / «found», «soon» (65 min or less left; the time left never comes as a number), «liked» (only your own like), «farther than asked».
- Tables: at most 1 card in 4; venue offers: 1 in 10. Both only on the first page.
- Density: one word, never a number. On open and on a radius change.
- Publishing a phrase: «published», «checking» or «refused» with a reason. After the tap; the person waits for the check.

## Talks
- The list: up to 100 rows. On open, on returning to the window, and on a pushed «something changed» signal.
- A match: name, age, the phrase, whose turn to answer. A talk: when it ends, open / ended, «ending soon», unread count.
- Waiting for a match answer: the screen looks again every 5 s.
- Messages: pushed live; up to 200 wait in the queue.
- A game inside a talk: no board until there are 2 players.

## Tables and games
- The list: 30 a page, up to 25 km. On open; quietly refreshed every 60 s while the screen is visible.
- A card: game, set, seats and free seats, playing, watching, name (may be empty), solo.
- A table: on open, then pushed live: the board, seat changes, a name verdict, a nudge.
- The board: whose turn, score, over, winners, turn deadline, pause, a player away.
- A move: 5 min. A nudge: once a minute. A word: up to 64 characters.

## Venue cabinet
- Account, venues and offers: on open. No push, no timer.
- A venue: name, address, state «unverified» / «verified» / «suspended», area circle 100 m to 10 km.
- A venue code: 12 characters; tries left come with a wrong code.
- An offer: text up to 128 characters, discount, valid 1 to 90 days, state «active» / «expired» / «hidden», visits, complaints.
- Complaints about an offer: no screen lists them yet.

## Profile
- On open: name up to 24 characters with its state «accepted» / «pending» / «rejected», age 13 to 150 (sign-up accepts 13 to 200; who meets whom by age: BRIEF_REWORK_EN.md, the items on the age band and the 365-day lock), the age filter, up to 3 languages, live phrases, the phrase quota, «stepped away until».

## Moving to a new device
- The code lives 120 s. Both devices look at the state again and again: waiting, claimed, approved, rejected, cancelled, expired.
- One ask waits up to 15 s; the final confirmation repeats every 5 s until it gets through.

## Lost pets and spots
- A lost notice: on open; «live» / «found» / «gone». «Seen» marks: on open and after you add one; «when» is now / 15 min / 1 h / earlier; «where» up to 140 characters, shown only to the author.
- One live notice per person; complaints can take a notice down.
- A spot: on open. Name up to 60 characters, 1 to 24 hours, cap 50 / 300 / none, up to 3 live spots per person, the pinned note up to 20 lines, a message up to 128 characters. The live code refreshes itself when it expires; the clock ticks every second.

## Moderation
- A notice of illegal content: after sending, you get a reference number.
- Statements of restriction: on open; restriction, until when, facts, grounds, whether it was automatic.
- Support messages: no screen lists them yet.

## States every screen draws
- Loading, empty, failed (with a retry), gone (the thing no longer exists), too often (wait N minutes).

Not covered: landing and onboarding screens.
