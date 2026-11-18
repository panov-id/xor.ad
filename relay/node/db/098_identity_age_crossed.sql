-- Owner 18.11.2026: after 20 -> 21 the age is not raised again for 365 days, so
-- 20 -> 21 -> 30 in three edits no longer lands a teenager among adults.
ALTER TABLE identities ADD COLUMN IF NOT EXISTS age_crossed_at timestamptz;
