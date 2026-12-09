-- An appeal is a support request tied to a statement of reasons (T-051; owner decision 07.12, variant C,
-- docs/newdesign4/OWNER_DECISIONS_RU.md:8): the answer comes to "Support", there is no term on the screen.
-- NULL: a plain request, and every row older than this file. The node writes only a statement addressed to
-- the caller (routes/support.ts); SET NULL when the statement is swept, so the request stays and its answer too.
ALTER TABLE support_requests ADD COLUMN IF NOT EXISTS statement uuid REFERENCES dsa_statements ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS support_by_statement ON support_requests (statement) WHERE statement IS NOT NULL;
