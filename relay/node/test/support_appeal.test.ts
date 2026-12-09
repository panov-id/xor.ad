// An appeal is a support request tied to a statement (T-051, owner decision 07.12, variant C).
// No database: the migration and the sources are read, the uuid check is a pure function.
// The rows (own statement 201, someone else's or none 404) are in feed_publish.test.ts (the database suite).

import { assert, assertEquals, assertMatch, assertStringIncludes } from "jsr:@std/assert@1";
import { statementOf } from "../src/lib/support_statement.ts";

const read = (path: string) => Deno.readTextFile(new URL(path, import.meta.url));

Deno.test("T-051.2: migration 101 adds support_requests.statement, null, set null when the statement goes", async () => {
  const sql = await read("../db/101_support_statement.sql");
  assertMatch(sql, /ALTER TABLE support_requests\s+ADD COLUMN IF NOT EXISTS statement uuid REFERENCES dsa_statements/i);
  assertMatch(sql, /ON DELETE SET NULL/i);
  assertEquals(/statement uuid[^;]*NOT NULL/i.test(sql), false, "a plain request has no statement");
});

Deno.test("T-051.2: 101 is not below any migration before it", () => {
  const names = [...Deno.readDirSync(new URL("../db/", import.meta.url))].map((e) => e.name).filter((n) => n.endsWith(".sql")).sort();
  assert(names.includes("101_support_statement.sql"), "no migration 101");
  assert(names.at(-1)! >= "101_support_statement.sql", "101 is not at the top");
});

Deno.test("T-051.3: statementOf — absent is none, a uuid is itself, anything else is refused", () => {
  assertEquals(statementOf(undefined), { ok: true, id: null });
  assertEquals(statementOf(null), { ok: true, id: null });
  const id = "0b9f2c1e-7a34-4d58-9e61-3c2a1b7d5f90";
  assertEquals(statementOf(id), { ok: true, id });
  assertEquals(statementOf(id.toUpperCase()), { ok: true, id });
  for (const bad of ["", "abc", 5, {}, [], `${id}x`, "0b9f2c1e7a344d589e613c2a1b7d5f90", "-".repeat(36), "'; DROP TABLE x;--"]) {
    assertEquals(statementOf(bad).ok, false, `accepted ${JSON.stringify(bad)}`);
  }
});

Deno.test("T-051.3: write refuses a bad statement with 400, looks the statement up as the caller's, 404 otherwise, and writes it", async () => {
  const src = await read("../src/routes/support.ts");
  assertStringIncludes(src, "statementOf(body?.statement)");
  assertMatch(src, /refuse\("invalid_body", "statement is not a statement id", 400\)/);
  assertMatch(src, /FROM dsa_statements WHERE id = \$1 AND recipient_identity = \$2/);
  assertMatch(src, /refuse\("not_found", "no such statement", 404\)/);
  assertMatch(src, /INSERT INTO support_requests \(public_no, identity, body, email, from_frozen, brand, statement\)/);
  // The lookup comes after the day's count, so an appeal is one of the three a day and a stranger's id does not outrun it.
  assert(src.indexOf("FROM dsa_statements WHERE id") > src.indexOf("overAll || overFrozen"), "the statement is looked up before the day's count");
});

Deno.test("T-051.3: the panel gives what is appealed (restriction, facts), and never the author's identity", async () => {
  const src = await read("../src/routes/support_admin.ts");
  assertMatch(src, /LEFT JOIN dsa_statements/);
  assertMatch(src, /s\.restriction/);
  assertMatch(src, /s\.facts/);
  assertStringIncludes(src, "statement: r.statement");
  assertEquals(/recipient_identity|\bidentity\b\s*[:,]\s*r\./.test(src.slice(src.indexOf('route("GET", "/admin/support"'), src.indexOf('route("POST"'))), false,
    "the list must not name the identity");
});

Deno.test("T-051.6.1: the list of my requests names the statement an appeal is for", async () => {
  const src = await read("../src/routes/support.ts");
  const list = src.slice(src.indexOf("ORDER BY created_at DESC") - 400, src.indexOf("ORDER BY created_at DESC") + 900);
  assertMatch(list, /SELECT public_no, created_at, body, answer, answered_at, answer_seen, statement FROM support_requests/);
  assertStringIncludes(list, "statement: r.statement ?? null");
});
