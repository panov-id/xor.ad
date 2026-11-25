# Screen data inventory, raw (agent reports 20.11, NOT VERIFIED until check script runs)

## Lost pets
- GET /l/:id → state live|found|gone, text, expires_at (s), marks — relay/node/src/routes/lost.ts:240-242; on open of LostScan, again after an anonymous mark.
- GET /feed/:id/seen → mine, items[]{id, when now|15m|1h|earlier, where (author only), dim, created_at} — lost.ts:~197-203; on open of LostOpen, again after «seen».
- POST seen: where 1..140 graphemes — lost.ts:57; after submit; 409 limit, 422 refused with reason.
- Limits: 1 live lost per person (feed_limits.ts:41); 5 complaints a month (lost.ts:67); 3 take a notice down (feed_limits.ts:45).
- States: loading, gone (also 404), found, failed; LostOpen marks error is silent (list empty).

## Spots
- GET /spots/:id organiser: name, closed, ends_at, cap, paper_code, pinned, scans, inside — spots.ts:111-135; on open.
- member: name, ends_at, pinned — spots.ts:130-132.
- GET messages: items[]{id,text,created_at,mine}, newest first, page 200 — spots.ts:74,509; on open, no refresh.
- GET live code: code, expires_at — spots.ts:410; refetched when expired; clock ticks 1 s.
- Limits: name 60 graphemes, hours 1..24, cap 50|300|none, 3 live spots, pinned 20 lines / 4096 bytes, message 128 graphemes — spots.ts:61-76.
- States: loading/ready/failed, 404 gone, 429 too often; empty feed has no own text.

## Moderation
- POST /report → id shown as reference; reason max 4000; 429/422/503 — report.ts:41,121-153,365.
- GET /statements → restriction, until, facts, ground_text, automated_used, created_at; page 100 — statements.ts:92,123-140; on open of Statements and Me.
- Support routes: no app caller.

## Cabinet
- GET /adv/me, /adv/venues (name, address, verification_status unverified|verified|suspended, place radius 100..10000), /adv/offers (offer_text ≤128, discount_value, discount_until 1..90 days, status active|expired|hidden, redirect_hits, complaints, 3 = many) — adv.ts:206,246,482,518,533; depth/core/cabinet.ts:132,145,176; on open, no poll.
- Venue code 12 chars, attempts_left — cabinet.ts:126.
- /adv/complaints: no screen.

## Profile
- GET /identities/me → name ≤24 graphemes, name_state accepted|pending|rejected, age 13..150, filter_age_min/max, languages ≤3, phrases[], quota{used,of,next_at}, stepped_away_until — identity.ts:352-367, profile.ts:41-48,111.

## Device move
- invite expires_in 120 s — transfer.ts:46,161; state waiting|claimed|approved|rejected|cancelled|expired polled by both devices — transfer.ts:266-270; ask timeout 15 s, ack retry 5 s — depth/core/transfer_move.ts:57,95.

## Feed
- GET /feed → items[] phrase|table|offer, 30 a page, next cursor — relay/node/src/routes/feed.ts:280,664-665; on open, radius change, «more», retry on failure (Feed.tsx:175-199). No push, no poll.
- phrase: text ≤128 graphemes, mode, lang, area_radius, like_count, notice lost|found, soon (≤65 min left, never a number), liked, farther_than_asked — feed.ts:48-49,596-625.
- tables: at most 1 per 4 cards, offers 1 per 10, first page only — feed.ts:626-660.
- density step: one word, never a number — feed.ts:840; on open and radius change.
- publish: published | 202 checking | 422 refused — feed.ts:233,258-264; after the action, waits for the check.
- like: liked|matched|spent — likes.ts:45-49. Likes tab 30 a page — likes.ts:412.

## Talk
- GET /inbox → items, 100 a page — inbox.ts:41,256; on open, focus, and on the inbox push signal (WebSocket, chat/relay.ts:469,600).
- match: name, age, phrase, waiting_for_you, my_consent gone|waiting|none — inbox.ts:~184-215; chat: chat_expires_at, state open|ended, ending_soon, pending_messages — inbox.ts:217-235.
- MatchWaiting re-reads every 5 s — MatchWaiting.tsx:25.
- messages: pushed on the chat WebSocket, ciphertext ≤2048 chars, queue ≤200 — chats.ts:29-30; chat/relay.ts:164-168.
- chat game view: board null until 2 players — lib/chat_games.ts:57-64; on panel open and each board frame.

## Tables
- GET /tables → 30 a page, radius ceiling 25000 — tables.ts:751-752,813-815; on open; quiet refresh every 60 s while visible — tables-logic.ts:27, Tables.tsx:72.
- card: game, set, seats, free_seats, playing, watching, name or null, solo — lib/tables_feed.ts:25-39.
- table view and board (turn, score, over, winners, expires_at, paused, gone) — tables.ts:242-267, lib/tables.ts:519-565; on open, then pushed frames board|seat|name_verdict|nudge over the table WebSocket — depth/core/tables.ts:180-200.
- move window 300 s — table-logic.ts:13; nudge cooldown 60 s — tables.ts:688; word ≤64 — tables.ts:39.
