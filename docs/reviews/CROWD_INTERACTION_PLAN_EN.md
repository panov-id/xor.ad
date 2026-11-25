# Crowd: all interaction of the whole crowd (sosed)

Pair: `CROWD_INTERACTION_PLAN_RU.md`. Description before the edit of `scripts/flow/crowd.mjs`.
Owner's goal, 25.10.2026: "describe ALL interaction of ALL the crowd. It must also reach the errors, for example some limits on messages. There must be some people under 21 by age."

## 1. Counting rule

A step counts only if the action happened and it is visible from the other side: a message reached the counterpart and they replied to it; the move is visible to the opponent; a complaint is in the panel; a limit answered with its refusal (code and text on screen). Today's defect: "talk ok" with 0 conversations for Anna and Elena (log flow-1025-102702) — this can no longer happen. Each step writes to the log: who, what, what the other side saw, a snapshot.

## 2. Crowd

Only sosed. 10 people, as now: 6 in Limassol, 2 in Nicosia, 2 in Tbilisi.

Age by the rules of `docs/chat_RU.md`: lower bound 13 (`:820`, `CHECK (age >= 13)`), sandbox `A ≤ 20 → [max(13, A−2), A+2]`, adult pool `A ≥ 21 → [min(21, A−2), ∞)` (`:1513–1514`).

| # | City | Age | Why |
|---|---|---|---|
| 1 | Limassol | 14 | sandbox; does not see anyone 21+ |
| 2 | Limassol | 16 | sandbox; pair with #1 (difference 2) |
| 3 | Limassol | 19 | edge: reaches 21 |
| 4 | Limassol | 20 | edge: sees `[18, 22]` |
| 5 | Limassol | 21 | edge of the adult pool: sees from 19 |
| 6 | Limassol | 34 | adult; does not see under 21 |
| 7 | Nicosia | 17 | sandbox in another city |
| 8 | Nicosia | 19 | pair for #7 (was 45: in run flow-1025-182252 #7 and #8 could not meet) |
| 9 | Tbilisi | 22 | adult, sees from 20 |
| 10 | Tbilisi | 28 | adult |

Under 21 — six (#1, 2, 3, 4, 7, 8). The owner did not name an 18 threshold; there is none in the rules.

## 3. Interaction

### 3.1. Phrases and feed
- Each publishes phrases; #1 and #6 push to the limits (§4).
- Lane check: #1 does not see phrases of #6 and #5, #6 does not see #1–4; #3 and #5 see each other. Credit: presence and absence of a card in the feed for a specific person.
- Likes: each likes 2–3 visible phrases; a like around the lane is an expected refusal.

### 3.2. Conversations
- Each mutual pair opens a conversation; each person has at least one conversation.
- Each conversation has at least 6 lines, both ways; the reply is checked: B sees A's text and replies to it, A sees the reply. A long message at the 256 boundary and above it (§4).
- Change of conversation term (10/30/60/260 min), closing by hand by one of the conversations.

### 3.3. Games: all 12 (`depth/core/new_table.ts:20`)
dots, checkers, chess, durak, hangman, backgammon, dominoes, chapayev, reversi, four, battleship, poker. Each is played at least once: two-seat games — in a conversation, multi-seat games (durak, dominoes, chapayev, poker) — at a table with 3+ players. In each game moves come from both sides; credit — the move is visible to the opponent; at least one game is finished or resigned, one is a rematch.

### 3.4. Tables
- Tables are set up in each city; in Limassol two tables and talk at the table (lines `line`), stickers, standing up, pass.
- Sitting down around the lane (#1 to table #6) — expected refusal.

### 3.5. Offers
Owner's decision 13.10.2026 (`docs/GOALS_RU.md:53–54`): private offer — a phrase with a discount, without link and code; a business has a promo code with a "copy" button.

**3.5.1. Private offer.** #6 and #9 publish a phrase with a discount; neighbours in the lane see it, like it, open a conversation. Credit: offer card in the feed of another person.

**3.5.2. Business, whole path.** Routes — `docs/protocol_RU.md:390–406`.
- a) the business registers in the `adv.` cabinet, adds a place, orders an envelope;
- b) the owner sees the order in the panel and sends the code — page `envelopes`;
- c) the business enters the code → `verified`;
- d) publishes an offer with a link and a promo code (`POST /adv/offers`);
- e) a person sees the offer, copies the promo code, presses the link → screen `/o/:code` → transition to the business site; credit: `redirect_hits` grew in the business cabinet;
- f) complaint "discount not given" (`POST /offers/:id/complaints`) → business reply → owner's decision in the panel (`POST /admin/offer-complaints/:id/decision`);
- g) two people's complaints about the link (`POST /o/:code/report`) switch it off → a repeated transition gives 410.

### 3.6. Complaints and moderation
- Complaint about a phrase, a table, an offer link (`POST /o/:code/report`); three complaints from different people about one phrase — threshold `report.threshold.floor` 3.
- Notice under art. 16 DSA; the moderator in the panel decides; credit — a row in the panel and the reasoning for the author (`GET /statements`).
- Model refusal on a phrase: #6 writes forbidden text up to 5 refusals → 15-minute pause (§4).

### 3.7. Hide and block
- Hide a phrase and a message, restore the hidden one (screen "Скрытое").
- Block by phrase and by conversation; after a conversation is blocked it is gone for both; remove the block.

### 3.8. Panel
Walk through 13 pages after the crowd, but credit is not "the page opened", it is "the page has rows the crowd made": complaints, DSA notices, envelopes, log.

## 4. Limits to reach (`docs/facts/limits.tsv`)

| Limit | Value | How we reach it | We expect |
|---|---|---|---|
| feed.live.slots | 4 | fifth live phrase | refusal |
| feed.publications.hour | 4 | fifth publication in an hour (after deletion) | refusal |
| phrase.length | 128 | phrase of 129 graphemes | refusal / field does not allow |
| chat.message.length | 256 | message of 257 characters | refusal / field does not allow |
| chat.messages.minute | 60 | 61 messages in a minute | refusal |
| moderation.refusals.pause | 5 → 15 min | five model refusals in a row | pause |
| name.length | 24 | name of 25 graphemes | refusal |
| identities.create.hour | 10 | 11th registration from one address | refusal |
| tables.create.hour | 4 | fifth table in an hour | refusal |
| sticker.minute | 6 | seventh sticker in a minute | refusal |
| blocks.hour / hidden.hour | 20 / 60 | 21st block, 61st hide | refusal |
| age | 13; 21→20 | age 12; #5 changes 21→20 | refusal |

Credit: code and text of the refusal on the person's screen; a silent "nothing happened" is a failure.

## 5. What the run delivers

Log by person and by step; summary "N of M" for each section of §3 and §4; screenshots of each step (including games — for review where it is ugly or unclear); a separate list "action did not happen".

## 6. Open questions to the owner (accumulated, not a questionnaire)

- 11 registrations from one address break the crowd itself (it lives on one address) — I count this limit as a separate run.
