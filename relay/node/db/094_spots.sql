-- Spots (owner, 30.10.2026; docs/newdesign4/LOST_SPOTS §2, §4; SCREENS_spec
-- "Точки"): a place with a code of its own — a party, a door, a club. No
-- geolocation anywhere in here: the node never learns where a spot is, and a
-- device never proves it is there. Entry is by code, and only by code.
--
--   spots          one row per spot: who made it, its name, whether it is
--                  closed (not in anybody's street feed), when it ends,
--                  how many may be inside, the paper code a poster prints
--                  (rotatable), the pinned message, a scans counter.
--   spot_members   (spot, identity): "I am inside". A row, not a list — no
--                  route lists it, the organiser sees only count(*)
--                  (routes/spots.ts). CASCADE both ways: a spot gone takes
--                  its members, an identity erased leaves no trace.
--   spot_messages  the phrases of a spot, apart from the street feed.
--   spot_complaints "close this spot", counted as a lost's complaints are
--                  (db/090): three counting ones from different people close
--                  the spot at once.
--
-- Why spot phrases are a table of their own and not feed_messages.spot_id
-- (decided here, 09.11.2026): feed_messages demands lat, lon, brand and
-- area_radius (db/025) — a spot phrase has none of them — and LIVE_PHRASE
-- (lib/feed_limits.ts) is read by the street feed, the density, likes,
-- matches, hidden, offers settle and the quota. A spot_id column would have
-- made every one of those readers responsible for excluding spot rows, and
-- one forgotten WHERE would put a closed spot's phrase in the street. A
-- separate table excludes them by construction. The price: no likes and no
-- matches on a spot phrase, which the screens do not ask for.
--
-- The live code is not stored (owner's brief): it is an HMAC over the spot id
-- and a time window on a key derived from the node's VAULT_SHARE_KEY
-- (lib/spot_code.ts), so a code a minute leaves no row a minute.
CREATE TABLE IF NOT EXISTS spots (
  id                  uuid PRIMARY KEY,
  organiser_identity  uuid NOT NULL REFERENCES identities(id) ON DELETE CASCADE,
  brand               text,
  -- 60 graphemes on the node; the byte ceiling is the wide net SQL can state.
  name                text NOT NULL CHECK (char_length(name) >= 1 AND octet_length(name) <= 512),
  -- "Закрытая точка": not shown in anybody's street feed. There is no street
  -- listing of spots on the node today (no location to list by), so this is
  -- kept for the screens and for the day a listing exists.
  closed              boolean NOT NULL DEFAULT true,
  -- Owner 09.11.2026: the organiser sets it, 24 hours at most from the moment it
  -- is set; extended by up to 24 hours at a time, any number of times. Past this
  -- moment the spot counts as closed everywhere.
  ends_at             timestamptz NOT NULL,
  -- NULL means no limit.
  cap                 integer CHECK (cap IN (50, 300)),
  -- The code on the poster. Rotating it writes a new one here; the old one
  -- then matches nothing, and the members already inside stay (they are
  -- rows in spot_members, not holders of a code).
  paper_code          text NOT NULL UNIQUE CHECK (char_length(paper_code) BETWEEN 8 AND 32),
  -- The organiser's pinned message: the first line is 140 graphemes at most,
  -- the lines after it are "useful" (sets, Wi-Fi, water, taxi, rules). Checked
  -- on the node line by line; here only the wide net.
  pinned              text CHECK (pinned IS NULL OR (char_length(pinned) >= 1 AND octet_length(pinned) <= 4096)),
  -- How many times the public preview GET /s/:code answered "live". A number
  -- for the organiser, never a who.
  scans               integer NOT NULL DEFAULT 0,
  created_at          timestamptz NOT NULL DEFAULT now(),
  -- Closed by the organiser, or by three complaints. NULL while open.
  closed_at           timestamptz
);
CREATE INDEX IF NOT EXISTS spots_organiser ON spots (organiser_identity, created_at);

CREATE TABLE IF NOT EXISTS spot_members (
  spot_id    uuid NOT NULL REFERENCES spots(id) ON DELETE CASCADE,
  identity   uuid NOT NULL REFERENCES identities(id) ON DELETE CASCADE,
  joined_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (spot_id, identity)
);

CREATE TABLE IF NOT EXISTS spot_messages (
  id               uuid PRIMARY KEY,
  spot_id          uuid NOT NULL REFERENCES spots(id) ON DELETE CASCADE,
  author_identity  uuid REFERENCES identities(id) ON DELETE SET NULL,
  -- 128 graphemes on the node, as a feed phrase (routes/feed.ts); 2048 bytes
  -- beneath, as db/025.
  text             text NOT NULL CHECK (char_length(text) >= 1 AND octet_length(text) <= 2048),
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS spot_messages_spot ON spot_messages (spot_id, created_at);

-- One person counts once per spot (the primary key); whether it counts is
-- frozen at the moment it is made, as db/090 and db/071 do it.
CREATE TABLE IF NOT EXISTS spot_complaints (
  spot_id     uuid NOT NULL REFERENCES spots(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES identities(id) ON DELETE CASCADE,
  counts      boolean NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (spot_id, user_id)
);
