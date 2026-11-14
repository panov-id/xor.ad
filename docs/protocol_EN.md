# The protocol: the contract between a client and a node

The chat spec (`chat_EN.md`) describes **what** happens and **how it moves**.
This is the second thing: **which wires it travels on**.

Written on 2026-08-28, and by a count rather than by taste: the spec names **six**
routes scattered across eight sections, while it describes three times as many
operations. By §13 the terminal client is written first, precisely so that the
protocol becomes checkable — but there is nothing to check while it is not
gathered in one place.

## How to read it: two kinds of row

Every route row carries its **origin**, and that is what to read first:

| Mark | What it means |
|---|---|
| **spec** | the route is named in `chat_EN.md` or in the flow diagrams; here it is only collected |
| **spec** (agreed 2026-09-17) | the operation is described in the spec but had no name; the name is given **here** and needs agreement |

The distinction is not a formality. A project rule forbids inventing API fields
and endpoint behaviour; separating what was collected from what is proposed is the
only honest way to write this document without breaking it.

## 1. General

- **Transport:** HTTPS for requests, WebSocket for delivery. The socket is needed
  only by chats and tables; the feed, likes and matches live on requests.
- **Format:** JSON bodies, UTF-8. There is no binary protocol and none is planned.
- **Time:** unix seconds, UTC. There are no time zones anywhere in the protocol. In the
  contract that is `{type: integer, format: unix-seconds}` — a format name of our own,
  which OpenAPI 3.1 allows. **Settled 2026-09-20 after the review panel:** before it, 21
  fields stood in `format: date-time` and exactly one in seconds, so a single screen handed
  the client two representations of time at once. The edit stops where the protocol does:
  the venue cabinet's six fields (`/adv/*`, cookie `__Host-adv`) stay in ISO on purpose —
  that is a browser surface for a person, and the protocol does not describe it. Held by
  `scripts/unix-time-in-contract.py` and a rule in `scripts/check-openapi.sh`.
- **Not one user identifier leaves the node** (§8.11): only things have uuids — a phrase,
  a chat, a match, a table, a proposal, a block and a hidden item — and none reduces to a
  person (refined 2026-09-16; this said "exactly two kinds of uuid" [retired]).

## 2. Request signing — from the spec, verbatim

```
signed      <method>\n<host>\n<path with normalised query>\n<sha256 of body>\n<unix time>
headers     x-identity-session   uuid of the live session
            x-identity-time      the same time as in the string
            x-identity-sign      the signature, base64url
window      ±5 minutes
algorithm   ECDSA, namedCurve P-256, hash SHA-256
```

- **The body enters as a hash, not whole** — otherwise the signature would be
  computed over a stream.
- **The storefront's key goes beside the signature — since 2026-09-22.** `x-api-key`
  on a signed request names the face (`caller.brand`), the signature the person
  (chat spec §8: "the brand comes from the API key and from nowhere else"). No key
  is not a refusal — a terminal has no face, the phrase lands `unattributed`; a key
  nobody issued is a 401. Before, a signed caller never had a face, and every phrase
  sent through a storefront sat in the platform's queue, not the storefront's.
- **The host enters the signature — since 2026-09-21.** [retired] It was not
  there at all before, and §2 said nothing about it: a signed request was
  accepted by **any** node of the pool where that session lives, and `api.sosed`
  was no different from `api.neighbro` for the whole five-minute window. RFC 9421
  keeps `@authority` in the covered components for exactly this reason.
  Normalised: the host lowercased and a default port dropped, so
  `API.Sosed.Place`, `api.sosed.place` and `api.sosed.place:443` are one host.
- **The path enters with its query string, normalised — since 2026-09-21.**
  [retired] This used to read "the path enters without its query string: anything
  can end up there, and a signature has to be reproducible". The argument was
  right and the conclusion was not: reproducibility comes from normalising, not
  from leaving out. The price of leaving out was named by the panel on
  2026-09-20 — the `?after` cursor of `GET /feed` and `GET /inbox` rode outside
  the signature, and anything able to rewrite a request in flight could move it
  inside the window. Normalised: parameters sorted by name then by value and
  re-encoded by one encoder; a repeated parameter keeps both values; an empty
  query signs as a bare path, so `/feed` and `/feed?` agree. **Made precise on
  2026-09-21 after the depth-core panel:** the decoded pairs are sorted by UTF-16
  code units, then each half is encoded with `encodeURIComponent` (RFC 3986 less
  `!'()*`); the node and the depth core do this independently, and
  `depth/core/sign.test.ts` checks them against each other on Cyrillic and on
  `!'()*`. The `x-protocol-version` and `content-type` headers stay outside the
  signature on purpose: the hash of the raw body is signed, and changing the
  type does not change it.
- **The major version stays 1.** The change breaks compatibility and there was
  nothing to break: measured on 2026-09-21, the signature is implemented by this
  node and its tests alone — there is no client in `sosed.place` or
  `neighbro.place`, and `depth` is not written (that evening the depth core
  appeared — a second implementation, already on the new signature). A version exists so as not to
  diverge from whoever holds the previous protocol; nobody holds it.
- **A window instead of a nonce** is a deliberate trade (§8.2): whoever intercepts
  a request can replay it within five minutes; a nonce would require shared memory
  across nodes.
  **Caveat of 2026-09-16 (panel, SEC-3):** for one-shot actions the price of a replay exceeds the
  trade — a second table and standing up from the first, a spent support quota, a repeated
  step-away after coming back. So `POST /tables`, `POST /away`, `POST /support`,
  `POST /recovery/reissue`, `POST /identities/close`, `POST /vault/pin`, `POST /blocks`, `POST /matches/:id/decline` and `DELETE /matches/:id/decline` (since 07.11.2026: a replayed «not now» or its undo changed the answer again) carry a `nonce` field in
  the body (16 bytes, random, base64url): it enters the signature through the body hash, the node keeps
  the pair (session, nonce) with the first answer for ten minutes in the `nonces` table of the database (DDL in chat spec §8.2) —
  shared by the pool and surviving a restart; the nonce is bound to its route, the same nonce on another route answers 409 `invalid_body` (SEC-25); the same nonce with another body on the same route is a repeat too: it gets the first answer and changes nothing — the body is signed, so it is the same device asking, and a new action wants a new nonce (decided by quorum on 2026-09-25); the replay is looked up after the signature and version checks and before the route's rate limit and the stepped-away refusal — a repeat is answered even when the hour's limit is spent or the person is away (2026-09-24, review panel of the loop); on `POST /identities/close` a repeat after a close that went through gets 401 — the close froze the session itself, and the request never reaches the replay lookup, and only 2xx and state-409 answers are kept (SEC-2, SEC-4 of pass 5); the "shared memory" argument is withdrawn for these seven
  routes (2026-09-16, OPS-1, SEC-17), the sweeping is `nonce.ttl` in the limits registry. Everything
  else lives by the window.

## 3. Face, version and compatibility

- **The brand key** is public and baked into the client: it answers "which face
  did this request come through", and nothing else. A person is identified by the
  signature of their own key pair.
- **`client_type: native`** is recorded in the terminal's key itself: a terminal
  has no `Origin` header by nature, so no list of allowed origins is kept for such
  a key (`depth-client_EN.md` §2.5).
- **A daily quota per key is forbidden** for the terminal: the key is shared by
  everyone, so a counter on it is one bucket for all. Limits live **per address
  and per identity**.
- **The support window is the current major version of the protocol only**
  (decided 2026-08-27). An older image gets a legible
  refusal with the command to update, and the sunset date is announced in advance.
- **A client states its version in the header `x-protocol-version`** — decided 2026-09-16; the spec said "the
  client sends its version, the node knows the minimum supported" without naming a
  field, and this said "how exactly a client states its version is open" [retired]. **In full:** the header `x-protocol-version` on every request and the
  subprotocol `xor.p1` on the socket (§6, §4.4). **The sunset date is announced by the response
  header `x-protocol-sunset: <unix time>`** on every answer of the node from the day it is set (the value is the environment variable `PROTOCOL_SUNSET_AT`, empty — no header; OPS-6) — so
  "in advance" reaches the terminal image `depth` too, which has no other channel (2026-09-16, OPS-15).
  **Where the contract names the header — settled 2026-09-20 after the review panel:** the node
  sends it on every answer, while `openapi.yaml` names it on the common refusal and on the three
  answers a client reads on the way in — `GET /legal/manifest`, `GET /identities/me`, `GET /feed`.
  Before this it stood on the refusal alone, so `depth` learned the sunset date only by being
  refused — exactly the case the header exists for. Carried out by `sunsetHeader()` in
  `relay/node/src/lib/identity_auth.ts`, from the variable `PROTOCOL_SUNSET_AT`.

## 4. Routes

**The eight areas entered the contract on 2026-09-16 — §4.6–4.12 below.** [retired] This said "tables, games for two, blocks, stepping away, support, editing the profile, reissuing the paper code and 'My notices' … have no rows here and no operations in `docs/api/openapi.yaml`" (final panel of 2026-09-15, CON-5). The canon named no path for any of them, so every row of those sections carries the origin **spec** (proposed 2026-09-16, agreed 2026-09-17): the names are mine, the behaviour comes from the chat spec and the storefront screens, and each row says where from. "My notices" got no routes of their own: the decision on your own notice is `POST /report/decision` (§4.5), new editions of the documents are `GET /legal/manifest` (§4.1), and the Article 17 statement to an author is `GET /statements` (§4.5; added 2026-09-16, LAW-1: this said "is not kept on the node" [retired], while `dsa/SPEC_EN.md` §6 keeps it for a year).

### 4.1. Identity and session (step 1 of §13)

| Route | What it does | Origin |
|---|---|---|
| `POST /identities` | creates an identity: the public half of the key, name, age, the PIN's `auth_hash` with the node's share and the paper code's `lookup_id` at once (`IdentityCreate`, 2026-09-19); under 13 — `too_young`; the node returns `identity_id`; at most 10 per hour and 30 per day per address (2026-09-15); an optional `appearance` — what was chosen on the storefront before registering — is kept for the key's face in the same transaction, a value outside the sets is the default, not a refusal (decided by quorum on 2026-09-24); an optional `unlock_pub` — the public half of the unlock key of a face with a disk (`db/063`, 2026-09-26): the node accepts its signature on `POST /vault/share` alone, and a face without a disk sends none (§8.2, "what signs the exchange on a cold start") | **built** (`routes/identity.ts`; checked against the code 2026-09-24), was: spec (agreed 2026-09-17) (§8.2) |
| `POST /vault/share` | exchanges proof of knowing the PIN for the node's share of the vault key; a wrong PIN answers `pin_mismatch` with `attempts_left` (2026-09-21), the tenth `pin_locked` (2026-09-19); ten wrong attempts lock access until the paper code, the share kept (2026-09-14; "burn the share" [retired]); the one route a session's unlock key may sign (`unlock_pub`, `db/063`, 2026-09-26) — on a cold start the sealed keys cannot sign until the exchange has happened; any other route under that signature is 401 | **built** (`routes/identity.ts`; checked against the code 2026-09-24), was: spec (agreed 2026-09-17) (§8.2) |
| `POST /sessions/invite` | a transfer code for another device: nine characters, two minutes, one use; **requires a PIN proof** (§8.2, 2026-09-11). Body `{lookup_id, auth}`, answers `{expires_in}`. A second invitation for the same identity **cancels the first** rather than standing beside it: two live codes are two devices racing for the one live session (2026-09-21, route built) | **built** (`routes/transfer.ts`; checked against the code 2026-09-24), was: spec |
| `POST /vault/pin` | changing the PIN `{nonce, current_auth, next_auth_hash, next_share}`: the proof of the old PIN is `auth` of §8.2 (the node compares its hash with `vault_shares.auth_hash`), the new hash and the reissued share — **spec** (proposed 2026-09-11, agreed 2026-09-17), body 2026-09-17 (SEC-1 of pass 5). The answer is 200 with no body; the old PIN is checked on the same counter of ten as `POST /vault/share`, and a wrong one spends an attempt; a repeat with its own nonce answers 200 and spends none — the nonce is looked at before the PIN, under the vault row's lock; the new hash, the new share and the counter at ten are one write; `next_auth_hash` is sha256 hex, otherwise 400: a hash no PIN will ever match would shut the vault for good; while away a repeat with its own nonce answers 200 and a new change 409 `stepped_away` | **built** 2026-09-24 (`routes/identity.ts`), was: spec (agreed 2026-09-17) (§8.2) |
| `POST /identities/close` | "start over": closing an identity `{nonce, auth}` — the PIN proof is the same `auth` of §8.2, not the stored hash — **spec** (proposed 2026-09-11, agreed 2026-09-17), body 2026-09-17. One transaction: `closed_at`, the paper code's two halves and the first-PIN grant nulled; what is live taken down as a time away takes it (`lib/take_down.ts`); conversations over for both with 4003 in their rooms; the undelivered queue cleared; every session frozen (`closed`) and every share burned; the appearance deleted and support requests untied. The PIN on the same counter of ten as `/vault/share`; the nonce looked at before the PIN; a time away lets the route through. The answer is 200 with no body. A repeat after a close that went through gets 401: the close froze the session itself | **built** 2026-09-24 (`routes/identity.ts`), was: spec (agreed 2026-09-17) (§8.2) |
| `PUT /identities/appearance` | the identity's appearance for the face named by the API key, one row per face: theme, contrast step, accent; replaces the whole choice, a field left out is the storefront's default; without a storefront key `409 no_face` (storefront screen 22). Not built: the initial value in `POST /identities` and checking the accent against that face's own set — today against the kit's six | **built** 2026-09-23 (`routes/appearance.ts`), was: spec (proposed 2026-09-15, agreed 2026-09-17) (§8.2) |
| `POST /sessions/claim` | using the code on the new device. Misses are limited per address and across the node, as recovery's; a second claim on the same invite cancels the transfer on both sides (2026-09-15). Body `{lookup_id, envelope}` — the new device's key pairs sealed to the code's other half, which the node never sees; answers `{state: "claimed"}`. **The old device does not go still here**: only `approve` quiets it (clarified 2026-09-21 with the route — "the old one goes still" read as though it happened at this step) | **built** (`routes/transfer.ts`; checked against the code 2026-09-24), was: spec |
| `POST /recovery/claim` | raising an identity from the paper code: `{lookup_id}`, plus `{sign_pub, wrap_pub, label}` from a clean device; answers `{identity_id, session_id, recovery_wrapped_key}`. **Two paths, told apart by the signature rather than by a field in the body (2026-09-20, route built):** an unsigned request is a clean device — a new session is born and the live one goes quiet with reason `transfer` (one live session per identity; the support exception of §8.2 stays with `pin_limit`); a request signed by the device's **own session, frozen or not**, is the same device — the freeze is lifted, `locked_at` is cleared, the counter goes back to ten, and the old PIN opens this device's history again. A frozen session is admitted here and nowhere else: §8.2 names recovery as the one exception, or the tenth PIN mistake would have no way out at all. Both paths leave the first-PIN grant: a clean device has no old PIN to prove, and on the old one the PIN may be exactly what was forgotten. **The old code does not die here** — §8.2 moved its death to the confirmation of the new one (2026-09-10), or the gap between unwrapping the key and copying sixteen characters would leave an identity with no insurance at all; rotation is `POST /recovery/reissue`. A miss is `404 not_found`, one wording for "no such code", "the identity is closed" and "that registration never finished"; the ceilings are per address plus the shared brake `recovery.miss.shared`/`recovery.miss.pause` | **built** (`routes/identity.ts`; checked against the code 2026-09-24), was: spec (agreed 2026-09-17) (§8.2, §13) |
| `POST /recovery/confirm` | the paper code is written down — finish the registration: `{recovery_wrapped_key}`; sets `identities.signup_completed_at` with `UPDATE … WHERE signup_completed_at IS NULL RETURNING`, a second call answers 409. **The fifty-seventh name, added 2026-09-20 by quorum of two review lenses:** the column was promised by the canon on 2026-09-10 with nothing to fill it, and `identities.recovery_wrapped_key` was written by no operation at all — so recovery did not work. Handing this cargo over is what confirming the code means; the node never sees the code itself (§8.2). The caveat on the `POST /recovery/reissue` row below — the confirmation stays on the device and the node knows nothing of it — still holds **for a reissue**: there the wrapped key arrives in the same request and the node has nothing left to wait for | **built** (`routes/identity.ts`; checked against the code 2026-09-24), was: spec (added 2026-09-20) (§8.2, §13) |
| `GET /legal/manifest` | the three documents' revisions: date, substance `sha256`, re-acceptance policy — `required` for all three since 2026-09-15 | **built** 2026-09-24 (`routes/legal.ts`; the revisions are copies of the storefronts' `deploy/legal-revisions.json` in `relay/node/legal/<brand>.json`, gate `scripts/sync-legal-revisions.sh --check`; only the current revision is accepted, otherwise 400), was: spec (agreed 2026-09-17) (2026-08-29)  |
| `POST /legal/accept` | records an acceptance: document, date, hash; one row each | **built** 2026-09-24 (`routes/legal.ts`; the revisions are copies of the storefronts' `deploy/legal-revisions.json` in `relay/node/legal/<brand>.json`, gate `scripts/sync-legal-revisions.sh --check`; only the current revision is accepted, otherwise 400; a repeat of the same revision (date and text) is 200 with no new row, `db/049`, `db/051`), was: spec (agreed 2026-09-17) (2026-08-29)  |
| `POST /vault/init` | set the first PIN on a new device after a transfer or a recovery: `{auth_hash, share}`; the old PIN is not needed, but only against a one-time first-PIN grant after an approved transfer or a recovery, otherwise 409 (screen 13; 2026-09-19). **The `nonce` field was dropped on 2026-09-20:** §2 above gives the mechanism to seven routes and this is not one of them, and a required field with no mechanism is decoration. What makes this call one-time is the grant itself: the node spends it with the same statement that reads it — `UPDATE identities SET first_pin_grant_at = NULL WHERE id = :me AND first_pin_grant_at > now() - interval '1 hour' RETURNING id` — and an empty result is a 409 `no_first_pin_grant` (2026-09-21; `unauthorized` [retired]). **The grant lives `vault.first_pin.ttl`, an hour** (owner's decision of 2026-09-21): until then the quote here had no deadline, and §4.1 contradicted its own table of limits two hundred lines further down. The grant's carrier is the column `identities.first_pin_grant_at`, added 2026-09-20 after the review panel: before it there was nothing to refuse by | **built** (`routes/identity.ts`; checked against the code 2026-09-24), was: spec |
| `POST /sessions/:lookup_id/approve` | the old device confirms the transfer, "it's me", once the four characters matched; only a session of the identity that issued the invite, once, within its 120 seconds (screen 13; 2026-09-19). Body `{reply, sign_pub, wrap_pub, label}` and an optional `unlock_pub` — the new device's unlock key (`db/063`, 2026-09-26): the reply envelope with the long key, plus the new device's keys — the node cannot read them out of an envelope it has no key for, so the device that opened it passes them on. One transaction: the old session is frozen as `transfer` and its share burned, the new session is written, and the identity keeps a first-PIN grant (2026-09-21, route built) | **built** (`routes/transfer.ts`; checked against the code 2026-09-24), was: spec |
| `POST /sessions/:lookup_id/reject` | the old device refuses, "doesn't match"; the code dies (screen 13; 2026-09-19). Answers 204; the identity does not move, nothing is frozen and nothing is burned | **built** (`routes/transfer.ts`; checked against the code 2026-09-24), was: spec |
| `GET /sessions/:lookup_id` | the state of an invitation, and the envelope meant for whichever side is asking: `waiting` / `claimed` (with `claim_envelope`, for the old device to show the four check characters) / `approved` (with `reply_envelope` and `session_id`, for the new one, on every poll until the new session acknowledges it with `POST /sessions/:lookup_id/ack`, but no longer than the row lives: an unacknowledged reply goes with the invitation sweep 1–2 hours after the code expired and is counted as `relay_transfer_total{result="reply_unacknowledged"}`; `approved` alone after the ack, 2026-09-26). A miss on an unknown code is a 404 and `{result="state_no_match"}`; it does not feed the code entry's shared brake (quorum B30, 2026-09-26) / `rejected` / `cancelled` / `expired`. **The fifty-eighth name, added 2026-09-21 by the owner's decision:** without it the transfer could not be finished at all — neither side had any way to learn the outcome, §8.1's sockets do not exist yet, and polling with a repeated `POST /sessions/claim` is impossible because a second claim cancels the transfer (review panel 2026-09-20, item G15). Unsigned: the new device has no session yet, and the `lookup_id` is what authorises here. The old device does not poll this route after `approve` when the answer to `approve` arrived: `approve` gave it the outcome; when that answer was lost, it asks for the outcome here (`depth/ink/move.ts`, F2, 2026-09-26). The poll has its own limit, apart from the code entry (the limits table below): two devices behind one address spent the shared one in a couple of minutes of polling (quorum B10) | **built** (`routes/transfer.ts`; checked against the code 2026-09-24), was: spec (added 2026-09-21) (§8.2, screen 13) |
| `POST /sessions/:lookup_id/ack` | the new device has opened the reply envelope — the node erases its copy (2026-09-26). Signed by the session the move created and by no other; any other signature gets 404 `not_found`, as on the rest of the pair. Until the ack, `GET /sessions/:lookup_id` repeats the reply: `approve` has already frozen the old device, and a reply lost on the way would leave the identity to the paper code alone (the artel coordinator's decision, B3). A repeat is 200 as well | **built** (`routes/transfer.ts`), was: — |

**Registration is the two steps of screen 2, both mandatory:** who you are — name and age; what
brings you back — the PIN with the share exchange and the paper code (two requests in the second step).
[retired] This said "three steps". Without the share the
local database stays unencrypted; without the code a lost device means a lost
identity.

### 4.2. The feed (step 2)

| Route | What it does | Origin |
|---|---|---|
| `POST /feed` | publishes a phrase; since 2026-09-26 the first tier of §8.3 — rules (a link, a contact, a phrase the author already has up) — reads it in the request: a clean phrase is published in the same transaction and answers **200** `published`, a flagged one waits for the model's verdict — **202** `checking`, `visible_at` empty until the verdict; `FEED_VERDICT=queue` turns the rules off and everything waits for the model's verdict | **built** (`routes/feed.ts`, `lib/feed_verdict.ts`; checked against the code 2026-09-26), was: spec |
| `GET /feed` | delivery by intersecting circles (a phrase in its last 65 minutes carries `soon` instead of its end, 2026-09-23), with the language, mode and age filters; a phrase the viewer liked stays in it with the flag `liked: true` (only when the like exists; the owner's decision of 2026-10-15, [retired] 2026-09-17: "what you liked is not in the feed"), and `GET /likes` is unchanged; a card the viewer has a live match out of carries `match_id` — the id `POST /feed/:id/like` answered with, for the match's two people only (screen 52 after a reload, owner 2026-11-02); hidden and blocked things are still not served | **built** (`routes/feed.ts`; checked against the code 2026-09-24), was: spec (named in the test map) |
| `DELETE /feed/:id` | withdraws your own phrase; the slot is freed, the hourly ceiling is not | **built** (`routes/feed.ts`; checked against the code 2026-09-24), was: spec (agreed 2026-09-17) (§8.3) |
| `GET /feed/density` | the density band under the radius handle: `nobody here yet` … `hundreds`, on release; since 2026-09-26 it counts people with a live phrase, not phrases — three people with four phrases each read "few" | **built** (`routes/feed.ts`; checked against the code 2026-09-26), was: spec (agreed 2026-09-17) (§8.3, screen 3) |

Each card in `items` of the feed answer (`{items, next}`, §6) carries `{kind, id, text, mode, lat, lon, area_radius, like_count}`; `kind` is `phrase`, `lost`, `stray` (a found pet or thing, kept as a lost is: three days, the one lost slot, closed as `found`; db/096, 2026-11-13), `found` or `table`, and a table carries `{game, playing, watching}` instead of `text`. **Tables travel outside the cursor:** the random quarter (§6.1) is given only on the first page, when `after` is empty — a table has no `visible_at`, and the cursor cannot position it (2026-09-16, DATA-23). A phrase carries `{id, text, mode, lang, lat, lon, area_radius, like_count}`
(**`created_at` was removed on 2026-09-24, the owner's decision:** a phrase's span is fixed, so its start to the second is its end to the second, and §8.11 of the chat spec never gives out another person's end) — **a circle, not a point**, and nothing about the author. `lat`/`lon` are **rounded to a grid node stepped by `area_radius`** (the formula is in `chat_EN.md` §8.3); the exact ones never leave and, since 2026-09-21, **take no part in computing the overlap either**: the node compares against the same rounded pair it hands out (`relay/node/db/027`). Before that the inequality was measured against the exact pair, and a viewer — who supplies their own centre and radius as query parameters — could bisect the boundary and recover the exact centre to within metres.

**The band's price is named, not closed (owner's decision of 2026-09-21).** The §8.3 age band is symmetric: an author aged `a ≤ 20` is visible to a viewer aged `v` exactly when `|a − v| ≤ 2`. So the set of viewers who see a phrase is the interval `[a−2, a+2]`, and it fixes the author's age uniquely even where the edge truncates it (13–14 and 19–20). Not one field about the author's age leaves the node, and that changes nothing: the delivery itself carries the signal. We accept this as the price of the band and **make the fan-out expensive**: reading the feed is limited by `feed.read.hour` — 300 requests an hour **per identity**, not per address — and density by `feed.density.burst`, 100 an hour per identity. Counting by address would be useless: a fan-out of identities is exactly what one address is used for, and a shared address is a household behind one router.

**A place QR is not an operation (screen 26, owner's decision of 2026-09-19; the `/location` path — 2026-10-12).** The link `<storefront>/location#p=<cell>&s=<step>` is parsed on the device from the fragment, which never goes to a server: `p` is the indices of a node of the same grid as `lat`/`lon` above, `s` is the `area_radius` step from 1 (100 m) to 5 (10 km); a poster link `?p=&w=&l=` is a separate path. The node knows nothing about the QR: making one is no request, opening one is no request, and a phrase at a QR point goes by an ordinary `POST /feed` with the same `lat`, `lon`, `area_radius`. There is no "by QR" field in the contract on purpose: it would link the phrases of one QR to one another; for the same reason the zone default of such a phrase is no narrower than 300 m.

### 4.3. Like, match, chat (steps 3–6)

| Route | What it does | Origin |
|---|---|---|
| `POST /feed/:id/like` | likes a phrase or an offer; an offer's match is one-sided and needs no live phrase of your own; answers `liked` or `matched`; with no live phrase of your own (not an offer) — 409 `refused` (2026-09-21) | **built** 2026-09-21, was: spec (agreed 2026-09-17) (§8.4) |
| `DELETE /feed/:id/like` | takes a like back until a live match has come of it: `{state: 'unliked'}`, also when there was nothing to take; otherwise, and on an offer, `{state: 'spent'}` (2026-09-21) | **built** 2026-09-21, was: spec (agreed 2026-09-17) (§8.4) |
| `GET /likes` | everything this identity liked that is still alive (a phrase in its last 65 minutes carries `soon`, 2026-09-23): cards of the same shape as `GET /feed` — phrases and private authors' offers with `state` (`liked` \| `matched`) and tables — by the `?after` cursor and `{items, next}` (§6); screen 25 "My likes". Newest like first, 30 a page, each card also carries `liked_at`; `matched` means a live match came out of the phrase; phrases of either side of a block and expired ones drop out | **built** 2026-09-23 for phrases (`routes/likes.ts`); tables and the one-sided match of an offer are not built. Was: spec (proposed and agreed 2026-09-17) (§8.4, mechanics §11) |
| `POST /matches/:id/consent` | consent to talk; the chat opens when both have consented; until chats exist (step 5) the answer is `waiting` or `agreed`, someone else's or an expired match — 404 (2026-09-21); since 2026-09-22 it carries `{ephemeral_public_key, ephemeral_signature}` — the mandatory ephemeral half of §8.13, signed by the long key over `"xor.ephemeral.v1\n<match_id>\n" ‖ SPKI`; the node checks it and binds it to the match, no half — 400, a different half again — 409 `half_published`; the peer gets the half, `match_id`, `peer` and `me` from `GET /inbox` | **built** 2026-09-21, the half 2026-09-22, was: spec (agreed 2026-09-17) (§8.5, §8.13) |
| `GET /inbox` | offers and conversations in one response; a count only on offers; a conversation carries one's own span `my_span` (2026-09-23), never the other side's; since 2026-09-26 (P3b, db/062) the match of a like on my offer reaches its author as `kind: offer_interest` with the block `offer {id, text, mode, discount_value?, conditions?}`, and the one who came as a plain `match` whose `phrase` is the offer; `?since=<unix seconds>` (2026-09-26, §8.12) — what happened since the last visit: `events {new_matches, waiting_for_you, new_chats, pending_messages, ending_soon}` over everything live and flags on the rows (`arrived_since`, `answered_since`, `opened_since`, `pending_messages`, `ending_soon`, `last_activity_at`); all derived from the tables at request time, no notifications table | **built** 2026-09-21, events 2026-09-26, was: spec |
| `PUT /chats/:id/keys` | store the conversation's keys wrapped under this session's key (§8.13, `chat_key_wraps`, db/061): both direction keys in one opaque byte field the node never reads and returns only to the session that wrote it; the wrap goes with the conversation's close, at its term and on a reissue | **built** 2026-09-26 (P2, `routes/chats.ts`, `lib/chat_keys.ts`); called by the web face (W3), was: spec |
| `GET /chats/:id/keys` | read one's own wrap of the conversation's keys; another session's — 404 | **built** 2026-09-26 (P2); called by the web face after a reload (W3), was: spec |
| `POST /chats/:id/rekey` | reissue the conversation's keys after a lost pair (§8.13): `{epoch, ephemeral_public_key, ephemeral_signature}`, signed by the long key over `"xor.rekey.v1\n<chat_id>\n<epoch>\n" ‖ SPKI`; the side without keys starts the next epoch, the other answers at the same one — `{state: waiting \| agreed, epoch}`; out of step — 409 `rekey_out_of_step`; the chat's open rooms get a `rekey` frame, a device that was away learns from `GET /inbox` (`rekey_requested`); on `agreed` the delivery queue under the old keys is cleared | **built** 2026-09-22 (§8.13) |
| `POST /chats/:id/ticket` | a one-time ticket for the socket, 30 seconds; someone else's chat, a finished one or one closed by a block — 404; built 2026-09-21 | **built** 2026-09-21, was: spec |
| `POST /chats/alive` | a reconciliation: which chats are still alive; the client wipes the rest | **built** 2026-09-21, was: spec |
| `DELETE /chats/:id` | closes a conversation by hand — for both at once | **built** 2026-09-21, was: spec (agreed 2026-09-17) (§5, screen 8) |
| `PATCH /chats/:id` | your own span handle: 10 / 30 / 60 minutes or "while we're talking" (260 minutes, 4:20) | **built** 2026-09-21, was: spec (agreed 2026-09-17) (§8.6) |
| `POST /chats/:id/messages` | send a ciphertext `{local_id, ciphertext}` — **202** `{local_id, accepted}`; the node stores it in `pending_deliveries`, moves `last_activity_at`, hands it to the other at once or on connection; could not — `{local_id, error}`; size — `max_ciphertext_bytes`; at most `chat.messages.minute` a minute per identity (SEC-18); order of refusals: 409 `stepped_away` (while away), then 404 in the same shape as for a chat that does not exist (not a member), then 429 (SEC-22, SEC-29) | **built** 2026-09-21, was: spec (proposed 2026-09-16, agreed 2026-09-17) (§8.8; panel, SEC-8) |
| `POST /chats/:id/received` | confirm receipt `{ids}` — **204**; the node deletes what was delivered from `pending_deliveries` — only rows with your own `recipient_session` in this chat, foreign `ids` are silently skipped (SEC-19) | **built** 2026-09-21, was: spec (proposed 2026-09-16, agreed 2026-09-17) (§8.8) |
| `POST /matches/:id/decline` | "not now": the match decline is written at once (screens 6, 7; 2026-09-19) | **built** 2026-09-21, was: spec |
| `DELETE /matches/:id/decline` | undo the decline — while the match lives: the undo row has no timer (screen 7, owner's decision 2026-09-18) | **built** 2026-09-21, was: spec |

### 4.4. The socket

```
1. POST /chats/:id/ticket   → a one-time, short-lived ticket
2. new WebSocket(...)       the ticket goes in Sec-WebSocket-Protocol,
                            NOT in the query string: that is not signed
                            and stays in logs
3. the node exchanges the ticket for a socket bound to the session, and burns it
```

The reason for that order was measured rather than reasoned: a browser's
`new WebSocket()` sets no arbitrary headers at all — not one of the `x-identity-*`
reaches the node (verified on Chromium 151, 2026-08-21) — and cookies are ruled
out in this scheme.

**Freezing a session cuts its sockets**: `NOTIFY session_frozen` in the same
transaction as `frozen_at`.

**How the node closes a socket — proposed 2026-09-02; until that day not one code
was named.** RFC 6455 §7.4 splits the range: 1000–2999 belong to the protocol
itself, 4000–4999 are the application's. Hence:

| Code | When | What the client does |
|---|---|---|
| `1000` | the person closed the conversation or left the page | nothing |
| `1001` | the node is going down for a restart | reconnects after a delay |
| `1011` | an error on the node | reconnects after a delay |
| `4001` | the ticket is expired, spent or wrong | takes a new ticket and retries |
| `4002` | the session was frozen by an identity transfer | does not reconnect, shows "the identity has moved" |
| `4003` | the conversation ended: your span ran out or it was closed | does not reconnect, shows the tombstone (§5) |
| `4004` | the protocol version is not supported | does not reconnect, asks to update (§3) |
| `4005` | the seat is lost: stood up, removed, left by a block or a step-away — `left_at` is set with `NOTIFY seat_left` in the same transaction; **built** 2026-09-27 (`chat/relay.ts`): the notice carries `<table>:<seat>:<identity>`, only that identity's room is closed, the others stay open; the identity never leaves the node | does not reconnect; `GET /tables/:id` and the ticket answer 404 in the same shape as for a table that does not exist (2026-09-16, SEC-4) |

`1006` is never sent by the node: under RFC 6455 §7.4.1 a client sees it when the line dropped with no Close frame. depth answers it as it answers `1001`: it reconnects after a pause (`depth/core/reconnect.ts`, 2026-09-24).

**Socket frames flow from the node to the client only; a person's actions travel as signed requests — decided 2026-09-16.** §7 of the chat spec said "game-board state, game requests go through the WebSocket" without naming a single frame; the choice fell on requests: a request has a signature, a rate limit and the 409 "accept again" refusal, a frame has only the ticket. The games are turn-based, and a request's latency does not hurt them. One socket per conversation, one per table and one per session's chats list (`POST /chats/:id/ticket`, `POST /tables/:id/ticket`, `POST /inbox/ticket`), and it delivers:

| Frame `type` | What it carries | From |
|---|---|---|
| `message` | an encrypted message of the conversation: `{id, ciphertext, created_at}` | chat spec §8.8 |
| `line` | a line at the table once it is visible: `{id, seat, kind, text, sticker, refuses_seat, created_at}` — a line clean by the first tier of rules and a sticker at once, a flagged one after the model publishes it, `move` lines at once; `sticker` is a reaction sticker from a small fixed set of standard stickers; `seat` is the author's seat, `refuses_seat` only on a refusal, the refused applicant's seat. **Built** 2026-09-27 (`chat/relay.ts`, `NOTIFY table_event`) | §6.1 |
| `board` | the board in the shape of `GET /tables/:id`: `{seq, state, turn, score, over, expires_at, pending}`; what is hidden is cut by the room's seat — one's own hand whole, of the others' and of the stock only `{count}`, the hangman word to its setter only, a `mask` to everybody else; so the frame is built for each room. [retired] "your own hand arrives encrypted to you" — nothing at a table is encrypted (§6.1), a hand simply does not go to others. **Built** 2026-09-27 | §6, §6.1 |
| `seat` | someone sat down, stood up, was removed or became a spectator: `{playing, watching}` — counts, neither identities nor seat numbers; a client that needs "who" reads `GET /tables/:id` again. **Built** 2026-09-27 | §6.1 |
| `proposal` | an open game proposal in a conversation: the game view's `pending` `{id, kind: game \| rematch, class, set, mine}`, `mine` — whether the reader made it; `null` — the proposal was taken back or declined (§4.7; built 2026-09-27, `chat/relay.ts`). **Not sent** to a table's room: there an open proposal shows in `board.pending` | §4.7, §6 |
| `confirm` | the countdown of confirming a new game: `{confirmed, of, until}`; for two, `confirmed`/`of` are not sent — **not sent**: the node has no confirmation (2026-09-27) | §6 |
| `peer_stepped_away` | [retired 2026-09-23: built not as a type of its own but as a `sys` line with `kind: peer_stepped_away`, see below] the other person stepped away: `{}` — no span; nobody's timestamps leave the node | §8.2 "stepped away" |
| `rekey` | the other side asked for new keys for the conversation, or agreed: `{epoch}` (§8.13, 2026-09-22) — the client rereads `GET /inbox` and asks the person |
| `name_verdict` | the queue's verdict on a name change: `{accepted, reason}` — only to the socket of your own session: since 2026-09-24 to every open conversation room of the author's session (a session has no socket of its own; with no room open the profile's `name_state` says the same), `reason` not sent yet — a name's verdict carries none; on a table name the same with `table: id` (2026-09-17); **built** 2026-09-27: `{accepted, table}` to every room of every session of the table's author once the model decides the name (`lib/tables_queue.ts`) | §8.2, §6.1 |
| `sys` | a system line of the conversation, not encrypted: `{kind, text}`, `kind` is `chat_opened`, `game_offer`, `age_changed`, `move`, `peer_stepped_away` (chat spec §6 and §8.6; `peer_stepped_away` since 2026-09-23, with no fields, never sent to the sessions of the one who stepped away); added 2026-09-16, CON-14. **`age_changed` is built (2026-09-22) without `text`:** `{kind: age_changed, age}` — the number, the client words the line in its own language (the owner's decision) | §6, §8.2 |
| `inbox` | «the chats list changed»: `{}` — not one field about what changed; the client reads `GET /inbox` again. Only to the chats list's room (`POST /inbox/ticket`, a ticket of the third kind `socket_tickets.inbox`); sent once as the room opens (whatever happened between the ticket and the socket) and then on `NOTIFY inbox_changed` with the identity — written by database triggers on `match_participants`, `chat_participants` and `pending_deliveries`, not by routes, so that no path (a like, a consent, a sweeper, a block) forgets to say it. Owner's decision 26.10.2026 «a node channel at once» instead of a poll every minute; **built** 26.10.2026 (`db/087_inbox_room.sql`, `chat/relay.ts`, `routes/inbox.ts`; test `test/inbox_room.test.ts`) | §8.12 |
| `closed` | the code and the reason before the close itself: `{code, reason}` — before every close the node makes (1000, 1001, 1011, 4001–4004). **Built 2026-09-26** (W3b, `relay.ts closeWith`): measured in a browser, the node's close frame with 4003 arrived as a bare 1006, straight and through the proxy alike, so the code travels as data and the close follows on the next turn; a client that got 1006 reads the code from this frame (`web/src/chat/room.ts`) | this section |

The frame envelope is `{type, seq, data}`; `seq` grows on the socket and lets the client notice a gap and re-read the state with a `GET`; `GET /tables/:id` and `GET /chats/:id/game` return the open proposal and the running countdown (`pending`) along with the board, so after code 1001 the state comes back whole (2026-09-16, OPS-12). The protocol version rides in `Sec-WebSocket-Protocol` next to the ticket: `xor.p1, ticket.<ticket>`; an unsupported one gets code 4004.

The difference between 4002 and 4003 is not politeness: in the first case
reconnecting is pointless forever, in the second it is pointless for this
conversation. A client that does not tell them apart either hammers a closed door
or takes a live identity for a dead one.

### 4.5. Notices (`dsa/SPEC_EN.md` §7; corrected from §6 on 2026-09-20)

| Route | What it does | Origin |
|---|---|---|
| `GET /statements` | your own Article 17 statements without the notifier's identity, fields as in `statement_of_reasons` of the DSA spec: `{id, restriction, until, facts, ground_kind, ground_text, automated_used, created_at, appeal}` (`until` absent — indefinite; `ground_kind` is `legal` or `contractual`); the first delivery sets `delivered_at` (LAW-1 of pass 3) — shown on the next entry with this identity, kept a year (`dsa/SPEC_EN.md` §7, the entity `statement_of_reasons` in §8, the retention in §9; corrected from §6 on 2026-09-20 — that section is the reply to the notifier under Art. 16(5), not the statement to the author); added 2026-09-16, LAW-1 | **built** (`routes/statements.ts`; checked against the code 2026-09-24), was: spec (proposed 2026-09-16, agreed 2026-09-17) (`dsa/SPEC_EN.md` §7) |
| `POST /report/decision` | the decision on a notice by the device's receipt code, the code in the body; not signed by an identity; "no such receipt" and "not decided yet" get the same answer — status 200, the body byte for byte, `Cache-Control: no-store`, one minimum response time for both branches; the per-address limit lives in memory and is not logged; the code is 32 hex characters (128 bits), `receipt_hash` on `POST /report` is the SHA-256 of that string; the answer is `{decided: false}` or `{decided: true, outcome: upheld or rejected, automated, decided_at}`, with no reason for the notifier — there is no column for it (the body decided by quorum on 2026-09-24) — **built** (`routes/report.ts`, `db/052`; checked against the code 2026-09-24), was: spec (agreed 2026-09-17) (final panel, SEC-9) | **spec** (agreed 2026-09-17) (`dsa/SPEC_EN.md` §6); the answer's body — decided by quorum on 2026-09-24 |

### 4.6. Tables (chat spec §6.1, screen 19)

The games in the alpha are more varied, and putting up a table must be beautiful — that is the goal; the rules of new games are not described here. Proposed 2026-09-16, approved 2026-09-17; **built 2026-09-27** (wave 3, tasks G1–G1h: `routes/tables.ts`, `lib/tables*.ts`, `chat/relay.ts`, `db/064`–`066`, `db/070`, `db/073`). Where what was built parted from what was proposed, the earlier text stands beside it marked [retired].

| Route | What it does | Origin |
|---|---|---|
| `POST /tables` | set a table `{class, set, seats, lat, lon, area_radius, name?, open_for?, nonce}` (`open_for`: 30, 60, 120 or 240 minutes, screen 85, db/097 — when it runs out the node stands everyone up and closes the table; absent, the table lives while someone sits; `GET /tables/:id` gives `open_until`, unix seconds or null) A player of a game of two who stands up mid-game is waited for two minutes (screen 96, owner 2026-11-12 «Таймер на узле»): the board's `state.gone` is `{seat, until}` (unix seconds, never who); sitting again in time puts them back on their seat and the game goes on, else the sweep ends the game and the one who stayed wins. A pause (screen 98): `POST /tables/:id/proposals {kind:"pause"}` while a game runs, answered as a rematch; when all accept the board's `state.paused` is `{by, until}` (unix seconds, up to 30 min), the turn's clock stands and moves are refused `paused`; `{kind:"resume"}` from any player ends it at once, the sweep when the time is out; an unanswered pause just lapses. `state.passes` counts lapsed turns by seat. (`game` is taken as a synonym of `class`); no more seats than the class has: grid, dots, dice and word 2, dominoes and physics 4, deck 6, else 400; `name` up to 24 graphemes passes the feed's first tier of rules — a clean one becomes `name` at once, a flagged one waits for the queue in `name_pending`, the verdict as a `name_verdict` frame with `table`; the game is created empty, `rematch` opens the first round; the author is seated at seat 1 and plays, the previous seat is left as the first step of the same transaction; **201** `{id}`, a repeat with one's own `nonce` gets the same answer; no more than `tables.create.hour` per identity | **built** 2026-09-27 (`routes/tables.ts`) |
| `GET /tables/:id` | `{id, class, set, name, like_count, playing, watching, seat_count, seat, is_playing, seats: [{seat, name, role}], board, lines}`: `seats` beside a player playing alone (`solo`) give a guest's (a watching seat's) `name` as "" to everyone but the guest, until the guest is let to play, with `away`: the guest's distance, which the guest's device measures to the view's `centre` (the published rounded point, as in the list) and sends as `{away}` (whole hundreds, 100 m to 100 km) on POST /tables/:id/seat again; the node never gets the guest's place (privacy §6; db/095; 2026-11-12, screen 107); `seat_count` — how many seats the table has (2026-11-12, screens 188/256: the free ones dimmed, «Waiting for N more players»); `board` is the running game, or if there is none the last one with `over: true` and its score; what is hidden is cut by the asker's seat (§4.4 `board`); `lines` — visible ones since one sat down, none one hid, a refusal with `refuses_seat`; no identity anywhere; **only to a live seat** — otherwise the 404 of a table that does not exist (SEC-4). [retired] "one's own `seat` and `playing`": `playing` is taken by the count, one's own is `is_playing` | **built** 2026-09-27 (`routes/tables.ts`) |
| `POST /tables/:id/like` | like a table without sitting: only for one who could sit there (open, someone seated, bands each with each, no block), otherwise 404; a repeat does not count; `{state: liked}` | **built** 2026-09-27 (`routes/tables.ts`) (`db/066 table_likes`) |
| `DELETE /tables/:id/like` | take the like back; **204**, for someone else's or a missing table too | **built** 2026-09-27 (`routes/tables.ts`) |
| `POST /tables/:id/seat` | sit down; **200** `{seat}`, at one's own table the same number; `already_seated` if seated at another; `unavailable`, one answer for a band and a block; the number is `max + 1` under the table's lock and never reused; no more than `seat.attempts.hour` | **built** 2026-09-27 (`routes/tables.ts`) |
| `DELETE /tables/:id/seat` | stand up: `left_at`, `NOTIFY seat_left`, the room is closed 4005; the leaver's open proposal goes; a player leaves the turn order, fewer than two players end the game; the last one out sets `closed_at`; **204**. The same leaving is done by `POST /tables`, `POST /away`, closing the identity and `POST /blocks {table, seat}` | **built** 2026-09-27 (`routes/tables.ts`) |
| `POST /tables/:id/ticket` | a one-time ticket `{ticket, expires_in}` for the table's socket — `GET /chat` with `xor.p1, ticket.<ticket>`; only to a live seat, otherwise 404; 30 seconds; no more than 60 a minute per identity (`db/073`: `socket_tickets.table_id`) | **built** 2026-09-27 (`routes/tables.ts`) |
| `POST /tables/:id/lines` | a line `{kind: line \| application \| refusal, text, seat?}` — **200** `{id}`, the moderator's verdict given inside the request (owner 2026-10-13: the model alone, no queue): refused — **422** `moderation_refused` with its reason; a sticker `{kind: sticker, sticker}` — a reaction from the fixed set, tappable in a conversation and at a table — **200**, at once, `sticker.minute`; an application — one per game and only from one not playing; a refusal — only from a player and **with the `seat` of an applicant of this round** (400 without it, 409 when it is no applicant): the refused one sits the round out (`db/070 refuses_seat`) | **built** 2026-09-27 (`routes/tables.ts`) |
| `POST /tables/:id/moves` | a move `{seq, move}` or a pass `{seq, pass: true}`; **200** `{board}`; `stale_seq` on another version, a repeat of the same body answers the same board; `not_your_turn`; `illegal_move` with the class engine's `reason` (below); three passes in a row make a spectator; a turn has 5 minutes, an overdue one is a pass: the `table_autopass` job every 30 seconds and any request to the table | **built** 2026-09-27 (`routes/tables.ts`) |
| `POST /tables/:id/confirm` | "I am here" for a new game | **spec** — not built |
| `POST /tables/:id/proposals` | `{kind: rematch}` — **200** `{id}`; with one player the round opens at once; applicants start playing in the order they applied while places last, refused ones do not; `draw` and `undo` — **400**, not built; `pending_exists`, a spectator gets `refused` | **built** 2026-09-27 (`routes/tables.ts`) for `rematch` |
| `POST /tables/:id/proposals/:pid` | `{answer: accept \| decline}` — **200** `{state: declined \| waiting \| started}`; every player accepted — the round began; `counter` — 400, not built | **built** 2026-09-27 (`routes/tables.ts`) for `accept`, `decline` |
| `POST /tables/:id/nudge` | «your turn»: a seated player nudges the one whose turn it is; that person gets a `nudge` frame `{table, seat}` in the chats list room (§4.4) and in this table's room; to oneself 409, not a player 409, a stranger 404; at most once in 60 seconds per table (`tables.nudged_at`, else 429 with `retry-after`); **204**; the node never names who was nudged | **built** 26.10.2026 (`routes/tables.ts`, `db/088_your_turn.sql`, test `test/your_turn.test.ts`) |
| `POST /tables/:id/resign` | resign: the player becomes a spectator, a line "seat N resigned", a game of two is over; no result; **204** | **built** 2026-09-27 (`routes/tables.ts`) |
| `POST /tables/:id/congratulate` | congratulate `{seat}` | **spec** — not built |
| `POST /tables/:id/kick` | a vote to remove `{seat}` | **spec** — not built |
| ~~`GET /admin/table-queue`, `POST /admin/table-queue/…`~~ | [retired 2026-10-13: the model judges a table's line and name inside the request, nothing waits; the routes are gone from the node] | **retired** 2026-10-13 |

**The classes' rules — what the engine checks (2026-09-27, `lib/tables_*.ts`; sets added 2026-10-13).** A `move` is per class; whatever is not named stays with the people (spec §6). A set may seat fewer than its class: `reversi`, `four`, `battleship` — 2 (`SET_SEATS`, else 400).

| Class | Move | The engine checks and scores |
|---|---|---|
| `dots` | `{edge: "h:r:c" \| "v:r:c"}`, the field from `set` `2x2`…`8x8` | the edge is on the field and free; a closed box scores and moves again; the last edge ends the game |
| `deck` (any set but `poker`: `36`, `durak36` — durak, 2026-10-13; `transfer` — perevodnoy, 2026-10-14) | the attacker — and, holding the window, any seat throwing in — `{play: card}` or `{done: true}`, the defender `{play: card}` or `{take: true}`; at a `transfer` table also `{transfer: card}` | the node shuffles 36 cards, deals 6 each, the stock's bottom card face up is the trump (with 6 seats the node draws a suit); the first seat attacks first; the defender beats the oldest unbeaten card — higher of its suit or a trump on a plain one; throw-ins only of a rank on the table, never more unbeaten than the defender holds, at most six; once all is beaten the window to throw in goes round from the main attacker seat by seat, the defender and seats with no cards skipped: the seat holding it throws in `{play: card}` (the turn goes to the defender, and once beaten the window starts again from the main attacker) or passes `{done: true}`; when every such seat has passed in a row — discard, the defender attacks next; `take` — the table to the defender, who is passed over; hands refill to 6, attacker first; with the stock empty an empty hand is out; the last holding cards is the `durak`, the game is over and each other seat scores 1. Every seat but the defender throws in (owner, 2026-10-14). A turn let run out: the defender takes, the seat holding the window with all beaten passes it, one to lead leads the lowest card. The board's `deck` adds `trump`, `table [{attack, beat}]`, `attacker`, `defender`, `discard {count}`, `out`, `durak`, `thrower` (the seat holding the window); set `transfer` (perevodnoy, 2026-10-14): while nothing on the table is beaten the defender may `{transfer: card}` of the rank led — the card joins the attacks, the next seat holding cards defends (it must hold at least as many cards as lie unbeaten), the passer becomes the attacker and the window starts from them, the first attacker throws in in turn; the attack is passed on only by laying the card — no showing a trump (owner, 2026-10-14); the board's `deck` carries `transfer: true` |
| `deck`, set `poker` (2026-10-13) | `{fold}`, `{check}`, `{call}`, `{raise: N}` (the seat's whole bet this street), `{allin}` — each `true` but raise | Texas hold'em on 52 cards, **chips only, no money, no buy-ins**: 2–6 seats, 1000 chips each, fixed blinds 10/20; the node shuffles, deals two each, keeps the betting (a raise at least the last full raise unless all-in), deals flop, turn, river, splits main and side pots at the showdown (best five of seven, the odd chip to the first winner after the button), moves the button; the node names who acts (the turn may skip seats). Cut: the stock never, two cards only to their seat; at a showdown the hands still in are shown in `last`, a folded hand never. One seat with every chip — the game is over, a point to it. A turn let run out checks if it can, else folds |
| `word` | the setter `{word}`, then the guesser `{letter}` | `set` is an interface language — `ru`, `en`, `uk`, `be`, `de`, `es`, `fr`, `pl`, `ro`, `az`, `uz`, `el`, `hy`, `ka`, `kk`, `ky`, `tg` (2026-10-13): the word (4–12, owner 2026-11-12) and each letter of its alphabet, lower-cased by the language's rules, the board carries `alphabet`; `hangman` and any other set take any letter. **The word gets the moderator model's verdict before the engine (kind `game_word`, 2026-10-13): anything but publish — 422 `moderation_refused` with the reason**, at a table and in a chat; a letter is not repeated; guessed — a point to the guesser; 6 misses — a round without a point; the guesser sets the next |
| `grid` | `{from, to}`; `set: chess` or `checkers` (chess adds `promo: Q/R/B/N`, the queen by default) | the node keeps the rules whole (2026-11-12, lib/tables_rules.ts): checkers are Russian draughts — men step forward, take both ways, a take is mandatory and a chain keeps the turn with the same piece, a man on the far row is a king that flies; chess — every piece's moves, castling, en passant, promotion, a move leaving one's king attacked is refused («check · move the king»); the side with no legal move: in checkers lost, in chess mate (the mover scores) or stalemate (a draw); no con. Any other set: `from` holds one's own piece, `to` does not, another's is taken |
| `grid`, set `reversi` (2026-10-13) | `{to: "d3"}` | 8×8, the first seat dark on d5, e4; the move turns at least one of the other's in a line; a seat with no move is skipped; neither can move — over, more pieces score 1; no con |
| `grid`, set `four` (2026-10-13) | `{column: "a"…"g"}` | 7×6, the piece falls; a full column refused; four in a line across, up or diagonal wins (1 point); a full board is a draw; no con |
| `grid`, set `battleship` (2026-10-13; state in `sea`) | once `{fleet: [["a1","a2","a3","a4"], …]}`, then `{shot: "e5"}` | 10×10 a1..j10, fleet 4-3-3-2-2-2-1-1-1-1, straight, no overlap, not touching even at a corner; each seat places in turn, the first seat shoots first; a hit or sink keeps the turn, a miss passes it; a sunk ship's cells show as `sunk`; the whole other fleet sunk — over, a point. Cut: one's own fleet whole, of the other's only `{placed}`; the moves carry `{fleet: "placed"}` and `{shot, result}`, never the cells |
| any class, the game over (2026-11-12) | — | the board carries `winners`: the seats that won, named by the node — dots the most boxes, chapayev whoever keeps pieces, durak everyone but the one left with cards, the rest whoever scored on the ending move; `[]` a draw, `null` while playing or after a resign |
| `dice` | `{roll: true}` once a turn, then `{move}`; backgammon: `{move: [{from, to}, …]}`, up to four steps, `from` a point 1–24 or `"bar"`, `to` a point or `"off"`, points from the first seat's side | two dice rolled by the node; backgammon (Portes, owner 12.11b): the node keeps the men, refuses a step the dice do not give, both numbers when they can be (else the larger), ends at the fifteenth man off — two points when the other bore off none; no con by agreement |
| `free` | `{play: "a:b", end: left \| right}` or `{draw: true}` | the node shuffles 28 bones, 7 each (5 at 3–4 seats); a bone to a matching end; an empty hand scores the pips left in the others' hands and ends the game |
| `physics` | `{flick: {piece: "x:y", dir: [dx, dy], power}}` | the piece slides cell by cell until it hits, pushes another's piece one cell on, off the board for a point; the last side with pieces ends the game |

**The end of a con by agreement — for `grid` and `dice` (decided by the executor 2026-09-27, G1g; the spec names the rule, not the gesture).** `{con: "won"}` claims the con; the opponent's next move `{con: "agree"}` — a point to the claimant and a fresh board; any other move of the opponent drops the claim. Nobody scores alone.

Blocking a seated person — `POST /blocks {table: id, seat}` (§4.8): the blocker stands up, the game goes on. A line is hidden for oneself with `POST /hidden {line}` and comes back in `GET /hidden` with `kind: line`.

**A table in the feed (2026-09-27, G1h; `lib/tables_feed.ts`).** The first page of `GET /feed` carries cards `{kind: table, id, game, set, seats, free_seats, playing, watching, name, like_count, lat, lon, area_radius}`: the zone crosses the viewing circle, measured from the published centre as a phrase's is; someone is seated; bands each with each and no block with anyone seated; not one's own table nor a liked one; a free place to play — a full one leaves. No more than a quarter of the cards (no more than a third of the phrases), but at least one: a table that never makes the feed never gathers its company (§6.1); chosen at random; a table goes after every third phrase, and after that phrase's offer if one follows it.

### 4.7. Games in a chat (chat spec §6, screen 18)

Proposed 2026-09-16, approved 2026-09-17; **built 2026-09-27** (GC1, GC1b: `routes/chat_games.ts`, `lib/chat_games.ts`, `lib/tables_engine.ts`, `db/082`). The engine is the table's (§4.6, the table of the classes' rules): the rules belong to the class, not the place. Only the chat's two live sides see and move the game; anyone else gets the 404 of one that does not exist. Outside, the sides are seat 1 (who proposed the game) and seat 2; the identities lie in `chat_games.state.players` and never leave the node. The answer of `GET` and of the moves is the game's view `{class, set, your_seat, board, pending}`: `board` in the shape of `Board`, what is hidden cut by the viewer's seat — a hand and the hangman word never reach the other side; `pending` is `{id, kind: game | rematch, class, set, mine}`. [retired] "The board of two is transient, in the node's memory": the position, the score and an open proposal lie in `chat_games` until the conversation ends — not one line of the conversation is there.

| Route | What it does | Origin |
|---|---|---|
| `POST /chats/:id/game` | propose or change a game `{class, set}` — **204**; the other side gets a `proposal` frame | **built** 2026-09-27 |
| `POST /chats/:id/game/answer` | `{answer: accept \| decline \| counter, class, set}` — **204**; `accept` opens the board for both, the proposer moves first; one's own proposal cannot be answered — 409 `refused` | **built** 2026-09-27 |
| `GET /chats/:id/game` | this side's view of the game | **built** 2026-09-27 |
| `POST /chats/:id/game/moves` | a move `{seq, move}` or a pass `{seq, pass: true}` — **200** the view; `move` per class (§4.6); `stale_seq`, a repeat of the same body gets the same answer, `not_your_turn`, `illegal_move` with `reason`; a move moves one's **own** term of the conversation (`last_own_message_at`), the game's term is the earlier of the two; every move is also a line `sys {kind: move, seat}` | **built** 2026-09-27 |
| `POST /chats/:id/game/word` | set the hangman word `{word}` — **202** the view; the feed's first tier of rules, a flagged one — 409 `illegal_move` "set another word". [retired] "the same queue as a phrase, and the pause counter" — there is no queue for the word, the rules decide at once | **built** 2026-09-27 |
| `POST /chats/:id/game/confirm` | "I am here" within `table.confirm.window` | **spec** — not built |
| `POST /chats/:id/game/proposals` | `{kind: rematch}` — **201** `{id}`; `draw` and `undo` — 400, not built; a second open one — 409 `pending_exists` | **built** 2026-09-27 for `rematch` |
| `POST /chats/:id/game/proposals/:pid` | `{answer: accept \| decline}` — **204**; `accept` — a new game of the same class, the same seats | **built** 2026-09-27 |
| `POST /chats/:id/game/resign` | resign — **204**; the game is over (`over`), no result | **built** 2026-09-27 |
| `DELETE /chats/:id/game` | end the game — **204** | **built** 2026-09-27 |

**Frames to the conversation's room (§4.4):** `board` and `proposal` through `NOTIFY chat_game`, each built for its room's side; `proposal: null` — the proposal was taken back or declined; `board: null` — the game is no more.

**The game goes with the conversation and with the take-down of what is live (GC1b):** by cascade from `chats`; by the minute's sweeper as soon as the conversation ended for either side or the game's term passed; and in the same transaction as a step away, closing the identity and the freeze of the tenth PIN miss (`takeDownLive`, chat spec §8.2 and :1301) — together with one's seat at a table and one's table lines still waiting for the queue.

### 4.8. Blocks and hiding (chat spec §8.9, screens 5 and 10)

| Route | What it does | Origin |
|---|---|---|
| `POST /blocks` | block by a phrase `{feed: id}`, a conversation `{chat: id}` or a seat `{table: id, seat}`, with a `nonce`; **204** always, a repeat too: the answer is not an oracle; the match dies, the shared chat closes, phrases are hidden from both; at most `blocks.hour` per identity — the price is acknowledged: a block by a phrase shows the blocker which other phrases of the same author vanished (SEC-1) | **built** 2026-09-21, was: spec (proposed 2026-09-16, agreed 2026-09-17) (§8.9, schema `blocks`) |
| `GET /blocks` | your own blocks: `{id, since}` — `id` is opaque (`blocks.id`) and does not reduce to an identity; screen 10 shows the list and lifting without identities (decided 2026-09-16) | **built** 2026-09-21, was: spec (proposed 2026-09-16, agreed 2026-09-17) (§8.9 "until lifted") |
| `DELETE /blocks/:id` | lift a block; **204** on a foreign or unknown `id` too (SEC-14); the set of visible tables is recomputed on the next entry into the feed | **built** 2026-09-21, was: spec (proposed 2026-09-16, agreed 2026-09-17) (§8.9, §6.1) |
| `POST /hidden` | hide (at most `hidden.hour` an hour per identity) a phrase `{feed: id}` for yourself only — from the "…" menu; a line `{line: id}` — as the outcome of a complaint without the "illegal" checkbox (screen 19), a line has no menu item; **200** `{id}` for bringing it back; the author does not learn | **built** 2026-09-21, was: spec (proposed 2026-09-16, agreed 2026-09-17) (§8.9, schema `hidden_messages`) |
| `GET /hidden` | the hidden list for screen 10: `{id, kind, text}` — short by construction: a phrase lives until it dies, a line until the table is swept (`DELETE FROM tables`, §6.1; DATA-8) | **built** 2026-09-21, was: spec (proposed 2026-09-16, agreed 2026-09-17) (screen 10) |
| `DELETE /hidden/:id` | bring the hidden back by `hidden_messages.id`; **204** on a foreign `id` too (SEC-14) | **built** 2026-09-21, was: spec (proposed 2026-09-16, agreed 2026-09-17) (screen 5) |

### 4.9. Stepping away (chat spec §8.2 "stepped away", screen 20)

| Route | What it does | Origin |
|---|---|---|
| `POST /away` | step away `{span: short \| hour \| long, nonce}` (`away.span.*`); in one transaction the phrases go with their likes and so do the likes given (`likes`, `table_likes`; 2026-09-18), matches die, games are deleted, the seat is freed, every conversation gets `peer_stepped_away`; answers `{until}`; the client counts the price before the tap | **built** 2026-09-23 (`routes/away.ts`) without what the node does not have: tables, `table_likes`, games and the seat; this session's sockets are not closed (the freezing channel would close them with 4002 "the identity moved"), and requests through them are refused with 409; since 2026-09-24 nothing is handed to the room of someone away — the lines wait for the return (chat spec §8.2). Was: spec (proposed 2026-09-16, agreed 2026-09-17) (§8.2) |
| `DELETE /away` | come back early: `stepped_away_until = now()`; the mark at the other person's end is lifted by your first line, not by this request. A time away that ends by itself wakes the held rooms through the `wake_returned` job within two minutes (chat spec §8.2, 2026-09-24) | **built** 2026-09-23 (`routes/away.ts`), was: spec (proposed 2026-09-16, agreed 2026-09-17) (§8.2) |

While stepped away, **every** signed request except `DELETE /away`, `GET /identities/me`, `POST /identities/close` and `POST /support` (since 2026-09-22, the owner's decision: the step-away may have been set by whoever took the identity, and the channel to a person is not cut), and a repeat with its own nonce on the §2 routes built so far — `POST /away` answers the stored `{until}`, `POST /blocks` and `POST /vault/pin` their first answer (§2, 2026-09-24), answers **409** `stepped_away`, socket tickets included: "until then the product does not exist for the person" (chat spec §8.2), screen 20 — "emptiness: no feed, no conversations". Refined 2026-09-16 (panel, SEC-9); this said "reading and conversations stay open" [retired]. Stepping away also takes the table lines waiting for a verdict (DATA-26). **The contract has carried this since 2026-09-20, after the review panel:** of the 69 signed operations 67 describe a 409 — the two without one are exactly `DELETE /away` and `GET /identities/me`. Forty-nine carry the shared `components/responses/Conflict`; eighteen keep a 409 of their own with their own codes (`already_seated`, `not_your_turn`, a reused nonce and the rest), and in all eighteen the body admits `ApiError`, so `stepped_away` can be expressed in it. The body is a `oneOf` of `ApiError` and `LegalReacceptance`: refusals are told apart by `error.code`, and re-acceptance arrives without one. Before the edit six operations out of sixty-nine described a 409, so a client written from the contract met an undescribed status on most screens while away. The `Reaccept` component, which admitted re-acceptance only, is gone: `stepped_away` could not be expressed in it. Held by a rule in `scripts/check-openapi.sh`.

### 4.10. Support (chat spec, schema `support_requests`; screen 14)

| Route | What it does | Origin |
|---|---|---|
| `POST /support` | a request `{body, email, nonce}`, written during a step-away too (the owner's decision of 2026-09-22) (`email` optional; `body` at most 2000 characters, `support.body.length`); **201** `{public_no}` — 10 Crockford base32 characters at once; the fourth in a day — **429** with the storefront's support address in `message`, `Retry-After` and `until` (`support.requests.day`, `support.frozen.day`) | **built** 2026-09-22, was: spec (agreed 2026-09-17) (schema `support_requests`) |
| `GET /support` | your own requests: `[{public_no, created_at, body, answer, answered_at, answer_seen}]`; by number without a signature the node answers nothing; a frozen session sees no list | **built** 2026-09-22, was: spec (agreed 2026-09-17) (screen 14) |
| `POST /support/:no/seen` | clear the "an answer is waiting" dot: `answer_seen = true`; **204** on a foreign, unknown or out-of-alphabet number too (SEC-23); a failed write — 503 | **built** 2026-09-22, was: spec (agreed 2026-09-17) (schema, `answer_seen`) |

Turning a request into an Article 16 notice is the client's act: the text is carried into the `POST /report` form and the request row is deleted in the same transaction (chat spec, the comment on `support_requests`).

#### 4.10a. Support — the team's side (described 2026-09-22, the owner's decision: after the DSA queue)

Until 2026-09-22 the team could not see requests at all: the digest came as numbers, and there was nothing to read with or answer with. Panel routes, a panel session, permissions `support.read` and `support.answer` (the service operator; a storefront's administrator — their own brand).

| Route | What it does | Origin |
|---|---|---|
| `GET /admin/support` | requests of one's own brand (the platform — all, those without a brand too): `[{id, public_no, brand, created_at, body, email, from_frozen, answer, answered_at}]`, waiting ones first, frozen sessions on top, at most 200, `x-total-count` — the whole queue; **the author's identity is not given out** | **built** 2026-09-22 (`routes/support_admin.ts`; the panel's Support page) |
| `POST /admin/support/:id/answer` | an answer `{answer}` (up to 4000 characters, `support.answer.length`, the owner's decision of 2026-09-22): `answer`, `answered_at = now()`, `answer_seen = false` — the person's dot lights again on a repeated answer too (§13); another brand's — 404; an audit record without the text | **built** 2026-09-22 |

**Turning a request into an Article 16 notice — the owner's decision of 2026-09-22: by an answer linking to the screen-5 form.** The good-faith statement is the person's own, in the form; the request row stays. The text of such an answer is the owner's; the page has no button until the text exists. This said before "open, and the reason is named": [retired] The protocol says "the client's act" (the line above), chat spec §13 says "support recognised a complaint". A team's single press cannot do it: `dsa_notices.bona_fide` is required (`CHECK (bona_fide)`, Art. 16(2)(d)) — the good-faith statement is the notifier's own, and the team cannot sign it for the person. The owner decides.

### 4.11. Profile (chat spec §8.2, §8.3, screen 10)

| Route | What it does | Origin |
|---|---|---|
| `GET /identities/me` | your own profile: `{name, name_pending, age, filter_age_min, filter_age_max, languages, stepped_away_until, phrases: [{id, expires_at}], quota: {used, of, next_at}, table: {id, seat}}` — your own live things with their timers for screens 9 and 10 (CON-17) | **built** without `table`; `quota` since 2026-09-26: `used` counts own live phrases by the predicate that refuses a fifth (`feed_limits.LIVE_PHRASE`), `of` is `feed.live.slots` (4), `next_at` only when every slot is taken — the earliest end among them; with a slot free the key is absent (quorum B5, 3:0); the hourly ceiling is not folded in — it has its own `next_slot` on the refusal; `phrases` since 2026-09-23, a phrase waiting for the queue without `expires_at`; was: spec (proposed 2026-09-16, agreed 2026-09-17) (screen 10) |
| `PATCH /identities/me` | edit `{name, age, filter_age_min, filter_age_max, languages, filter_modes}` (`filter_modes` — 2026-09-19) — any subset; a name goes to the moderation queue (**202**, the verdict as a `name_verdict` frame), refusal `name_frozen` with a live phrase or an open chat and `paused` during the pause after refusals; age across the 20/21 border only upwards, `age_step_down`; the filter — bounds anything inside the band (by the year, 2026-09-17), not wider than the band — `filter_out_of_band`; up to three languages (`identities.languages`); at most `profile.patch.day` edits a day per identity | **built** 2026-09-22 (`routes/profile.ts`; the `name_verdict` frame — since 2026-09-24 to the author's open rooms, §4.4; `filter_modes` — no, it answers 400), was: spec (agreed 2026-09-17) (§8.2, §8.3; `name.length`, `profile.patch.day`; `filter.age.step` and `filter.age.min_width` were retired 2026-09-17 and are not in the registry — panel 2026-09-22) |
| `GET /identities/appearance` | read the appearance `{theme, contrast, accent}` kept on the node; the device copy draws the first frame (screen 22; 2026-09-19); nothing chosen is every field `null` | **built** 2026-09-23 (`routes/appearance.ts`), was: spec |

Appearance is separate, `PUT /identities/appearance` (§4.1): it belongs to each face.

### 4.12. Reissuing the paper code (chat spec §8.2 "paper code", screen 12)

| Route | What it does | Origin |
|---|---|---|
| `POST /recovery/reissue` | change the code: `{current: {lookup_id}, next: {lookup_id, wrapped_key}, nonce}`; at most `reissue.day` a day per identity — proof of the current code and the derivatives of a new one born on the device; the new one works and the old one dies **in one transaction**; a miss on the current code counts where `POST /recovery/claim` misses count and towards the `recovery.miss.pause`; the shown-and-confirmed step stays on the device, the node knows nothing of it | **built** 2026-09-24 (`routes/identity.ts`; a wrong current code — 404 and a miss into the shared counter; a fourth in a day — 429), was: spec (proposed 2026-09-16, agreed 2026-09-17) (§8.2; `recovery.code.length`, `recovery.miss.shared`)  |

### 4.13. Offers (`offers/SPEC_EN.md`, screens 3, 17, 23, 25)

Described 2026-09-19 after auditing the screens against the contract (the storefront screens):
until then the contract had no offers at all. A venue offer is a feed card of its own, `kind: offer`
with an `offer` field; a private author's offer is a phrase with `offer` filled (`discount_value`,
`conditions`, `discount_until`), sent by `POST /feed`: a phrase with a discount, no link and no code. A venue offer carries a promo code (a «copy» button on the card). Both kinds of offer are in the alpha. The venue cabinet talks to the same relay by
the same e-mailed link as the panel, with the `advertiser` role (`offers/SPEC_EN.md` §2.1); the
session is a cookie `__Host-adv` on its own origin `adv.<storefront>` (2026-09-19), and every request checks ownership. **Built 2026-09-27** (wave 3, O1–O2): the answers' shapes are in `docs/api/openapi.yaml`, the behaviour is here. A cabinet offer goes out in its own storefront's feed as a `kind: offer` card with `offer_id` on the first page, one per ten phrases of the page, and a neighbour's discount spends that share — fewer than ten phrases, no offers.

| Route | What it does | Origin |
|---|---|---|
| `GET /o/:code` | the exit screen: the full domain and whether the link is disabled; counts nothing (§6.3) | **built** 2026-09-24 (`routes/offer_links.ts`, tables `db/050`; an offer with no link or a link that is not http(s) — 404), was: spec |
| `GET /o/:code/go` | 302 to the venue's site, `redirect_hits + 1` without a person; a disabled one — 410, an unknown code — 404; `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, link previews are not counted (§6.2; panel 2026-09-19) | **built** 2026-09-24 (`routes/offer_links.ts`; HEAD and self-announcing previewers by `User-Agent` get the 302 uncounted; limits — the page view's numbers in buckets of their own), was: spec |
| `POST /o/:code/report` | a link complaint without an e-mail; two counting ones from different people disable the link at once (§10.1) | **built** 2026-09-27 (wave 3, O1–O2; `routes/adv.ts`, `routes/offer_links.ts`, `routes/offer_complaints.ts`, `db/067`–`069`, `db/071`) |
| `POST /offers/:id/complaints` | "the discount was not given": the e-mail is required, private; 3 counting ones hide the offer; 202 with `{id, counts_towards_autohide}`, no e-mail — 422 (§10, §10.2) | **built** 2026-09-27 (wave 3, O1–O2; `routes/adv.ts`, `routes/offer_links.ts`, `routes/offer_complaints.ts`, `db/067`–`069`, `db/071`) |
| `POST /adv/sign-in`, `POST /adv/session`, `POST /adv/sign-out`, `GET /adv/me` | sign-in by an e-mailed link of two halves — the letter's token and the cookie `__Host-adv-link` of the browser that asked, kept as hashes, 15 minutes, one use; the session is a cookie `__Host-adv` for 30 days on its own origin `adv.<storefront>`, which also names the storefront; `sign-in` always 204; `me` — the e-mail, whether it is confirmed, the storefront | **built** 2026-09-27 (O1, `routes/adv.ts`, `db/067`) |
| `POST /adv/signup` | open an account: e-mail and contact; always 204, confirmed by a link (§2.1) | **built** 2026-09-27 (wave 3, O1–O2; `routes/adv.ts`, `routes/offer_links.ts`, `routes/offer_complaints.ts`, `db/067`–`069`, `db/071`) |
| `GET /adv/venues` | your venues with their verification status | **built** 2026-09-27 (wave 3, O1–O2; `routes/adv.ts`, `routes/offer_links.ts`, `routes/offer_complaints.ts`, `db/067`–`069`, `db/071`) |
| `POST /adv/venues` | add a venue: name and address, `unverified` until the code; 201 with `Location` (§11) | **built** 2026-09-27 (wave 3, O1–O2; `routes/adv.ts`, `routes/offer_links.ts`, `routes/offer_complaints.ts`, `db/067`–`069`, `db/071`) |
| `PATCH /adv/venues/:id` | change it; a new address is `unverified` again and a new envelope (§11) | **built** 2026-09-27 (wave 3, O1–O2; `routes/adv.ts`, `routes/offer_links.ts`, `routes/offer_complaints.ts`, `db/067`–`069`, `db/071`) |
| `POST /adv/venues/:id/envelope` | order the envelope with the code, 30 days (§11) | **built** 2026-09-27 (wave 3, O1–O2; `routes/adv.ts`, `routes/offer_links.ts`, `routes/offer_complaints.ts`, `db/067`–`069`, `db/071`) |
| `POST /adv/venues/:id/verify` | enter the code; attempts counted, the code burnt after several wrong ones; a wrong one — 422, a burnt one — 409 (§2.1) | **built** 2026-09-27 (wave 3, O1–O2; `routes/adv.ts`, `routes/offer_links.ts`, `routes/offer_complaints.ts`, `db/067`–`069`, `db/071`) |
| `POST /adv/venues/not-us` | "it's not us" without a session: the code from an unordered envelope puts `suspended` at once (owner's decision of 2026-09-19) | **built** 2026-09-27 (wave 3, O1–O2; `routes/adv.ts`, `routes/offer_links.ts`, `routes/offer_complaints.ts`, `db/067`–`069`, `db/071`) |
| `GET /adv/offers` | my offers: live and expired, `redirect_hits` and the complaint count — no other figures | **built** 2026-09-27 (wave 3, O1–O2; `routes/adv.ts`, `routes/offer_links.ts`, `routes/offer_complaints.ts`, `db/067`–`069`, `db/071`) |
| `POST /adv/offers` | publish from a `verified` venue; the automatic checks or 422 with a reason; "show again" is `repeated_from` (§6, §8) | **built** 2026-09-27 (wave 3, O1–O2; `routes/adv.ts`, `routes/offer_links.ts`, `routes/offer_complaints.ts`, `db/067`–`069`, `db/071`) |
| `GET /adv/complaints` | complaints on your offers: text and date, without the complainant and the time (§10) | **built** 2026-09-27 (wave 3, O1–O2; `routes/adv.ts`, `routes/offer_links.ts`, `routes/offer_complaints.ts`, `db/067`–`069`, `db/071`) |
| `POST /adv/complaints/:id/response` | answer the complaint privately (§10.3) | **built** 2026-09-27 (wave 3, O1–O2; `routes/adv.ts`, `routes/offer_links.ts`, `routes/offer_complaints.ts`, `db/067`–`069`, `db/071`) |
| `POST /admin/offer-complaints/:id/decision` | a decision `resolved` \| `rejected` with a reason, made by a person; to the complainant by e-mail; one instance (§10.2) | **spec** |
| `POST /admin/venues/:id/suspend` | suspend a venue by hand after 3 resolved complaints within 90 days (§10.2) | **spec** |

## 5. Limits

| What | Value | Who enforces it |
|---|---|---|
| phrase length | 128 graphemes | the node; the database holds a wide net, `octet_length(text) <= 2048` |
| table name | 24 graphemes | the node; the database holds a net, `octet_length(name) <= 256` |
| chat message length | `max_message_length`, 256 by default | the client's counter |
| ciphertext size | `max_ciphertext_bytes`, 2048 bytes by default | the node |
| `NOTIFY` payload | 8 KB | Postgres |
| live phrases | 4 | the node |
| publications | 4 per hour | the node |
| a phrase's area radius | five steps: 100, 300, 1000, 3000, 10000 metres | a `CHECK` in the database |
| coordinate rounding in a response | to a grid node stepped by the phrase's radius | the node |
| PIN attempts | 10, then access locked until the paper code, the share kept | the node |
| transfer-code claim misses | per address, and 50 an hour per node, then a 15-minute pause — as recovery | the node |
| identity creation | 10 per hour and 30 per day per address | the node |
| raising by paper code | 10 an hour and 30 a day per address, plus the shared brake of 50 misses an hour | the node |
| transfer window (`POST /sessions/invite`) | 10 an hour and 30 a day per address | the node |
| transfer code entry (`POST /sessions/claim`) | 10 an hour and 30 a day per address, as recovery has: one address cannot reach the shared brake of 50 misses | the node |
| transfer state poll (`GET /sessions/:lookup_id`) | 600 an hour and 1500 a day per address, apart from the code entry | the node |
| a like and taking it back | 300 an hour per identity | the node |
| the list in `POST /chats/alive` | 200 ids | the node |
| the first-PIN grant | 1 hour after a recovery or a transfer, then the paper code again | the node |
| tables set | 4 an hour per identity | the node |
| seating attempts | 30 an hour per identity | the node |
| blocks | 20 an hour per identity | the node |
| hidings | 60 an hour per identity | the node |
| stickers at a table | 6 a minute per identity | the node |
| marks of playing alone | 6 a minute per identity | the node |
| tickets for a table's socket | 60 a minute per identity | the node |
| seats at a table by class | grid, dots, dice, word — 2; dominoes, physics — 4; deck — 6 | the node (`POST /tables`), `CHECK (seats BETWEEN 2 AND 6)` in the database |
| a turn at a table | 5 minutes, then an automatic pass; 3 passes in a row make a spectator | the node (`table.move.window`, `table.pass.limit`) |
| a table's silence | 60 minutes, then the sweeper deletes the table with everything on it | the node (`table.idle.span`) |
| profile edits | 10 a day per identity | the node |
| paper-code reissues | 3 a day per identity | the node |
| socket ticket lifetime | 30 seconds | the node |
| messages in a chat | 60 a minute per identity | the node |
| nonce lifetime | 10 minutes | the node |
| density requests | 100 an hour per identity — more is a density profile being taken | the node |
| feed reads | 300 an hour per identity — a fan-out of identities computing an author's age gets expensive | the node |
| queue throughput | ~20 phrases per minute, **not yet measured** | the node |
| false-block budget | 7% — the moderation threshold is derived from it | the node's config |
| report threshold | 5% of a phrase's possible audience | the node's config |
| floor of the report threshold | 3 people | the node's config |

**Limits per address outlive a restart (2026-09-27, RL1; `db/079`, `lib/rate_limit.ts`).** The node's memory still decides, at once: no request waits for a write, and the limits hold when the database does not answer. What a node counts on an address bucket is written to the database in batches a quarter-second apart; a node that starts reads the last day back before its first request; an hourly job sweeps what is past every window. Thresholds and buckets are the same. The price, named: the nodes of a pool see each other's counts only when they start. Limits per identity and per mailbox still live in memory only — below.

A “per address” limit counts IPv6 by its /64: the addresses of one /64 share one bucket, and the address itself is logged unchanged (decided 2026-09-26 by a 3:0 quorum, B76; `relay/node/src/lib/rate_limit.ts` `bucketAddress`). The price is named: a host with a /48 still gets a bucket for each /64.

An IPv4 host counts by its dotted address however it arrives — padded, with leading zeros, bracketed, or inside IPv6 (mapped `::ffff:0:0/96`, translated `::ffff:0:0:0/96`, compatible `::/96`, NAT64 `64:ff9b::/96`, dotted or in hex): one host, one bucket (B99). The price is named: clients behind one NAT64 gateway writing one IPv4 share its bucket, as behind any NAT.

**The node states them itself: `GET /limits` (2026-09-22).** The public route answers `{phrase_length, chat_ciphertext_chars}` — the very numbers `POST /feed` and `POST /chats/:id/messages` refuse by. A face shows them before a person types rather than after the refusal: the terminal carried 146 in its own source while the node refused at 128, and the first to learn of it was the person who had finished the sentence (review panel, 2026-09-22). The route guarantees nothing on its own — the client is open, and the check stays where the work happens.

**The storefront key `ak_pub_…` is public (the owner's decision, 2026-09-22).** It names the brand, not the person: `db/001` does not hash it, it grants nothing, and the identity's signature is checked separately (§2, `identity_guard.ts`). So it may be baked into the terminal's image and the command handed out in one line. What it does cost: browser faces are covered by the allowlist of origins, and a terminal has no origin — so what protects against someone else's terminal carrying the same key is the per-identity limits and moderation, not the key. A revoked key is refused (`revoked_at`).

**The seven "per identity" rows and the ticket lifetime were added 2026-09-16 (panel, OPS-13):** each limit's key is in its row; `Retry-After` for a daily or hourly counter is the seconds until the oldest counted event leaves the sliding window; **per-identity counters live in the node's memory and are not journaled** — a restart resets them and every node of the pool keeps its own, and that is accepted: none of them guards a secret (OPS-2, LAW-5 of pass 3); moves have no rate limit of their own — the move window holds them. **The last three rows are deploy-time parameters, not constants of the code**
(decided 2026-08-27–2026-08-28). The environment variable names are
proposed here and need agreement: `MODERATION_FALSE_BLOCK_BUDGET`,
`REPORT_THRESHOLD_SHARE`, `REPORT_THRESHOLD_FLOOR`. They are not in the node's
config today and should not be: the moderation queue arrives at step 2, and
creating keys for a subsystem that does not exist leaves numbers in the code that
nobody reads.

**Two limits on message length are not a duplicate.** The client counts
characters, the node counts ciphertext bytes: what it sees is ciphertext, and
counting characters in it is impossible either exactly or approximately.

## 6. Errors

What the spec states: `POST /feed` answers **202**; an undelivered message yields
`error` — the same behaviour as being offline. [retired] This said "routes that do not
exist yet answer 404 (`/feed`) and 501 (`/chat`)": both were built on 2026-09-21, and
`GET /chat` without an upgrade answers **426**.

**The "accept again" refusal is the one shape already needed** (2026-08-29).
Any signed request that publishes or opens a chat answers **409** with the
documents whose revisions have parted from the accepted ones:

```
{ "error": "legal_reacceptance_required",
  "documents": [ { "document": "terms",
                   "revision_date": "2026-09-14",
                   "revision_sha256": "…" } ] }
```

Reading the feed is **not** closed by this refusal: someone who came to read a
reply gets the conversation, not a legal text (screen 11). The guidelines appear in
this list like the other two: since 2026-09-15 they need the checkbox too (§8.2).
[retired] This said "the node records their new revision itself".

**The error shape — decided 2026-09-16:** the one `/v1` already has (`relay/node/src/routes/v1.ts`):

```
{ "error": { "code": "not_your_turn",
             "message": "it is the other player's turn",
             "reason": "…" } }
```

`code` is a machine name from the closed list in `docs/api/openapi.yaml` (`ApiError`), `message` is text for a person in the request's language, `reason` appears only on moderation refusals and carries the refusal wording the owner approved. The 409 "accept again" refusal does not move into this shape: it has its own, named above; the client tells the two bodies under one 409 apart by the presence of `error.code` — the re-acceptance has none, and `POST /feed` and the like are described in `openapi.yaml` as `oneOf` (CON-6). The codes `stale_seq` and `nothing_to_undo` were added 2026-09-16 (DATA-24, OPS-12). **A rate limit is a 429 in the same shape with `code: rate_limited` and a `Retry-After` header in seconds**, as the built `POST /report` and `POST /waitlist` do (`report.ts`, `waitlist.ts`). **The protocol version is the header `x-protocol-version` carrying the integer major version** on every request; an unsupported one answers **400** `protocol_version_unsupported` with the update command in `message`; the header is not signed, and forging it only refuses that same request. **The body of any request is capped at 1048576 bytes (1 MiB, 2026-09-24) and 30 seconds:** not all there in time — **408** `invalid_body`; cut off mid-body — **400**; the refusal carries the CORS headers. The body is counted on the stream before any route or the signature check reads it, content-length or not; over it — **413** `invalid_body`. The node takes no files, and its largest honest body is the text of a notice's reason or a support answer (`relay/node/src/lib/body_limit.ts`). **Pagination is a cursor:** `GET /feed`, `GET /inbox` and `GET /likes` take `?after=<opaque string>` and answer `{items, next}`; an empty `next` is the end; the cursor encodes (`visible_at`, `id`) for the feed, (`created_at`, `id`) for the inbox (DATA-5) and (the time of the like, `id`) for the likes (2026-09-23). **For the feed and the likes the pair is sealed since 2026-09-24** (the owner's decision, chat spec §8.11): AES-256-GCM under a key shared by the pool (`relay/node/src/lib/cursor.ts`), the list's name bound in as additional data; the cursor reveals nothing, and one the pool did not issue for that list — edited, forged, of the old `<microseconds>_<id>` shape or from the other list — answers **400** `invalid_body`. Was: "reveals nothing beyond what was already given out" [retired] — untrue, the clear pair carried another person's phrase's `visible_at` to the microsecond, and with a fixed span that is its end. The inbox cursor stays in the clear: it holds the times of one's own matches and conversations. The intake routes from the storefronts (`/waitlist`, `/report`, `/pageview`) keep the flat string `{error: "…"}` — they are built and not signed by an identity.

[retired] This said "there is no single error shape in the spec, and I did not invent one here".

## 7. What the protocol does not have and will not

- **Push** — neither in the web nor in the terminal: an intermediary would get the
  rhythm of a conversation.
- **Exports and `--json`** — a feed and a conversation are not data for a pipeline.
- **People's identifiers in responses** — neither a phrase's author nor whoever
  liked it.
- **The area in a notice's snapshot** — it is the text that can be unlawful, not
  the place.

## 8. Open

**The stored proof and rollback (owner 05.11.2026, changed 07.11.2026).** The node always keeps `auth_hash` under an HMAC (`k1:`); the `PIN_PROOF_KEYED` flag is gone (owner 07.11: «нужна оч сильная»). Every plain row is rekeyed at start; rows of both forms are read. A rollback to a tag without `k1:` refuses the right PIN.

The list is deliberately short: this is what cannot be derived from the spec, and
it has to be settled before the first line of step 1.

1. ~~**The error shape**~~ — **decided 2026-09-16:** `{error: {code, message, reason?}}`, §6.
2. ~~**The names of the proposed routes**~~ — **all 56 agreed as they are on 2026-09-17**; the status in `openapi.yaml` is `spec`. The §8 list is empty: code may begin.
3. ~~**How a client states its protocol version**~~ — **decided 2026-09-16:** the header
   `x-protocol-version`, on the socket the subprotocol `xor.p1`; §6, §4.4.
4. ~~**Pagination of the feed and the inbox**~~ — **decided 2026-09-16:** a cursor `?after`,
   the answer `{items, next}`; §6.
5. ~~**The response shape when a rate limit is hit**~~ — **decided 2026-09-16:** a 429 in the
   common shape with `code: rate_limited` and `Retry-After`; §6. **A slot is not given
   back when the node itself answered 503 — the owner's decision of 2026-09-24.** The slot
   is spent before the write; if the write fails (`unavailable`), it stays spent. The price
   is named: the client loses a slot to a failure not its own. Giving it back would be
   fairer, but under a flood the 503 comes from `lock_timeout`, and giving it back would
   lift the brake exactly when it holds the database (the loop's quorum, 2026-09-24).
6. ~~**The wordings of moderation refusals**~~ — **they exist since 2026-09-08**; in an answer they travel in
   the `reason` field (§6). [retired] This said "they do not exist at all".
7. **The shared miss counter has its number: 50 an hour per node, a 15-minute
   pause. Decided 2026-09-08.** Fifty wrong paper codes in an hour across the
   node and recovery stops accepting codes for fifteen minutes, for everyone. The
   per-address count stays: it catches one persistent
   person, the shared one catches distributed guessing, for which changing address
   costs nothing. The numbers live in `docs/facts/limits.tsv`
   (`recovery.miss.shared`, `recovery.miss.pause`), not only here.

   Why not "an alert in the log" at a higher threshold: an alert needs a reader,
   and at night there is none — a defence that rests on someone being present is
   not a defence by morning. The price of the pause is stated plainly: during an
   hour when guessing is under way, an honest person holding their paper gets a
   refusal and waits fifteen minutes. That is worse than nothing and better than
   brute force over the whole base; the band was picked so ordinary typos do not
   reach it — the neighbouring number (10 PIN attempts) is an order of magnitude lower and
   counted per session, not per node (clarified 2026-09-15, final panel SEC-10:
   this said "5 transfer-code attempts… per address" [retired]).

   **Since 2026-09-14 the pause has a second price, and it is accepted too.** The
   paper code became the only way out for a session frozen by the PIN limit as well
   (`chat_EN.md` §8.2), so distributed guessing, even unsuccessful, keeps that way out
   closed for everyone — for roughly fifty misses an hour: while the sliding hour holds
   fifty or more, the pause renews right after the previous one ends and has no end
   (clarified 2026-09-14; this said "two hundred requests" [retired]). The review panel of
   2026-09-14 proposed replacing the pause with a growing cost; it was decided to keep
   the pause and name the price on storefront screen 12.
8. **"No network" and "the node is down" are told apart like this — decided 2026-09-15
   after the final panel (OPS-10).** A network error or a timeout means "no network"
   only if a probe of an outside address fails too; otherwise it, and any 5xx from the
   node including 503, means "it is on our side".
