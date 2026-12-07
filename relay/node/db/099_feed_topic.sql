-- The topic of a phrase (T-043; owner decision 29.11, docs/newdesign4/OWNER_DECISIONS_RU.md:11): the node's
-- model sets it from the text when the phrase is published (lib/moderator.ts), from a closed list of three.
-- NULL: the model said none, something else, or nothing — and every row older than this file. Such a phrase
-- shows under "All" only; GET /feed?topic= returns the rows of that topic.
-- NOT VALID as in db/089 and 096: a new row is checked, and no old row has a topic to check.
ALTER TABLE feed_messages ADD COLUMN IF NOT EXISTS topic text;
ALTER TABLE feed_messages DROP CONSTRAINT IF EXISTS feed_topic;
ALTER TABLE feed_messages
  ADD CONSTRAINT feed_topic CHECK (topic IN ('neighbours', 'activities', 'things')) NOT VALID;
