-- "Seen him?": a point put by hand on the map instead of a line of words (T-045; owner decision 07.12,
-- docs/newdesign4/OWNER_DECISIONS_RU.md:15). The node rounds the point to a 100 m grid before it writes it
-- (lib/feed_geo.ts quantise); only the lost's author reads it (routes/lost.ts). The mark still lives with
-- its lost (CASCADE, db/090).
-- lat and lon come as a pair or not at all; where_text is no longer required, but a mark has the words or the point.
-- NOT VALID as in db/099: a new row is checked, and every old row has words and no point.
ALTER TABLE lost_seen_marks ADD COLUMN IF NOT EXISTS lat double precision;
ALTER TABLE lost_seen_marks ADD COLUMN IF NOT EXISTS lon double precision;
ALTER TABLE lost_seen_marks ALTER COLUMN where_text DROP NOT NULL;
ALTER TABLE lost_seen_marks DROP CONSTRAINT IF EXISTS lost_seen_point_pair;
ALTER TABLE lost_seen_marks
  ADD CONSTRAINT lost_seen_point_pair CHECK ((lat IS NULL) = (lon IS NULL)) NOT VALID;
ALTER TABLE lost_seen_marks DROP CONSTRAINT IF EXISTS lost_seen_where_or_point;
ALTER TABLE lost_seen_marks
  ADD CONSTRAINT lost_seen_where_or_point CHECK (where_text IS NOT NULL OR lat IS NOT NULL) NOT VALID;
