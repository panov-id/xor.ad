-- Screen 85 (owner 12.11.2026 «Срок на узле»): a table may be opened for 30 min, 1 h, 2 h or 4 h.
-- NULL keeps the old rule: the table lives while someone sits at it. lib/table_sweeper.ts closes the ones run out.
ALTER TABLE tables ADD COLUMN IF NOT EXISTS open_until timestamptz;
CREATE INDEX IF NOT EXISTS tables_open_until ON tables (open_until) WHERE closed_at IS NULL AND open_until IS NOT NULL;
