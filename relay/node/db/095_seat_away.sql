-- Screen 107 (owner 12.11.2026 «Как в архиве»): the player alone sees how far a guest is, rounded up to 100 m.
-- The guest's device measures to the table's published centre and sends only this number (privacy §6); the node
-- never gets the guest's place (routes/tables.ts sit).
ALTER TABLE table_seats ADD COLUMN IF NOT EXISTS away_m integer CHECK (away_m IS NULL OR away_m >= 100);
