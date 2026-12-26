// T-051.6: «Support» in Me — my requests and the person's answers. The pure part (support-logic.ts) and the screen's source:
// the list is client.supportList, opening an unread answer calls client.supportSeen, the entry is Me's own row (the hub's six tiles are
// the archive's, *.gen.tsx are not edited). scripts/run-app-unit-tests.sh, node:test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { appealed, needsSeen, supportState, type SupportRow } from "./support-logic.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const row = (o: Partial<SupportRow> = {}): SupportRow => ({ public_no: "ABCDEFGHJK", created_at: 1, body: "hi", answer: null, answered_at: null, answer_seen: false, ...o });

test("supportState: waiting until a person answers, then new (until read), then answered", () => {
  assert.equal(supportState(row()), "waiting");
  assert.equal(supportState(row({ answer: "ok", answered_at: 2 })), "new");
  assert.equal(supportState(row({ answer: "ok", answered_at: 2, answer_seen: true })), "answered");
});

test("needsSeen: only an answer not yet read calls supportSeen", () => {
  assert.equal(needsSeen(row()), false);
  assert.equal(needsSeen(row({ answer: "ok", answered_at: 2 })), true);
  assert.equal(needsSeen(row({ answer: "ok", answered_at: 2, answer_seen: true })), false);
});

test("appealed: marked only when the node gives the statement, never guessed from the text", () => {
  assert.equal(appealed(row()), false);
  assert.equal(appealed(row({ body: "Appeal: restriction" })), false, "the text is not read for a mark");
  assert.equal(appealed(row({ statement: null })), false);
  assert.equal(appealed(row({ statement: "11111111-2222-3333-4444-555555555555" })), true);
});

test("Support.tsx lists through client.supportList and marks an answer read through client.supportSeen", () => {
  const s = read("./Support.tsx");
  assert.match(s, /client\.supportList\(\)/);
  assert.match(s, /needsSeen\(/);
  assert.match(s, /client\.supportSeen\(/);
});

test("Me opens «Support»: a row of its own, /me/support, both languages", () => {
  const me = read("./Me.tsx");
  assert.match(me, /"statements", "notifications"[^\]]*"support"/, "Me.tsx: /me/support is not a place of Me");
  assert.match(me, /case "support": return <Support client=\{client\} onBack=\{home\} onStatements=\{\(\) => setSub\("statements"\)\} \/>;/);
  assert.match(me, /testid="me-support"/, "Me.tsx has no entry row");
  const dict = read("../../i18n.ts");
  for (const k of ["app.me.support", "app.support.title", "app.support.empty", "app.support.waiting", "app.support.new", "app.support.appeal", "app.support.answer", "app.support.you"]) {
    assert.equal(dict.split(`"${k}":`).length - 1, 2, `i18n.ts: ${k} is not in both languages`);
  }
});
