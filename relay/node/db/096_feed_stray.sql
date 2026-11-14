-- «I found someone's pet» (owner 12.11.2026, screen 65 «Сделать объявление «нашёл»»): a feed row of its own kind.
--   stray   a notice of a pet or a thing somebody found; it lives as a lost does (three days, extended three times
--           at most, taken down by complaints) and takes the same one slot — one live lost or stray per identity.
--           Its author closes it with POST /feed/:id/found ("back with its owner"): the row becomes a found, as a lost's.
-- NOT VALID as in db/089: every old row is already one of the three.
ALTER TABLE feed_messages DROP CONSTRAINT IF EXISTS feed_kind;
ALTER TABLE feed_messages
  ADD CONSTRAINT feed_kind CHECK (kind IN ('phrase', 'lost', 'found', 'stray')) NOT VALID;
