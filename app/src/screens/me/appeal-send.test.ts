// T-051.5, newdesign4 146 `appeal`: «Send appeal» sends a request to support tied to the statement (owner 07.12, C): the outcome of the
// node's answer in words (201 sent, 429 the day's limit, 404 and the rest a short refusal), the screen's source, both dictionaries.
// The words promise no deadline and no «other moderator». scripts/run-app-unit-tests.sh, node:test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { appealOutcome, appealReady } from "./appeal-logic.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const dict = read("../../i18n.ts");
const words = (lang: "ru" | "en", key: string): string => {
  const at = lang === "ru" ? dict.indexOf(`"${key}":`) : dict.lastIndexOf(`"${key}":`);
  assert.ok(at >= 0, `i18n.ts: ${key} missing`);
  return dict.slice(at, dict.indexOf("\n", at));
};

test("appealOutcome: 201 sent, 429 limit, 404 gone, anything else failed", () => {
  assert.equal(appealOutcome({ status: 201, body: { public_no: "ABCDEFGHJK" } }), "sent");
  assert.equal(appealOutcome({ status: 429, body: { error: { code: "rate_limited", until: 1 } } }), "limit");
  assert.equal(appealOutcome({ status: 404, body: { error: { code: "not_found" } } }), "gone");
  assert.equal(appealOutcome({ status: 400, body: { error: { code: "invalid_body" } } }), "failed");
  assert.equal(appealOutcome({ status: 500, body: {} }), "failed");
  assert.equal(appealOutcome({ status: 200, body: {} }), "failed", "only 201 is a sent request");
});

test("appealReady: an empty or blank reason is not sent", () => {
  assert.equal(appealReady(""), false);
  assert.equal(appealReady("  \n "), false);
  assert.equal(appealReady("it was a mistake"), true);
});

test("Appeal.tsx sends through client.supportSend with the statement's id; the «no form» stub is gone (A3)", () => {
  const ap = read("./Appeal.tsx");
  assert.match(ap, /client\.supportSend\(\{ body: [^}]*statement/, "Appeal.tsx does not send body and statement");
  assert.match(ap, /appealOutcome\(/, "Appeal.tsx does not read the answer through appealOutcome");
  assert.doesNotMatch(ap, /app\.appeal\.unsent/, "the «nothing was sent» note is still used");
  const st = read("./Statements.tsx");
  assert.match(st, /<Appeal client=\{client\} statement=\{s\.id\}/, "Statements.tsx does not hand the statement's id to Appeal");
});

test("the appeal's words: both languages, sent says where the answer comes, none promise a deadline or another moderator", () => {
  const keys = ["note", "sent", "limit", "gone", "failed", "empty"];
  for (const k of keys) {
    for (const lang of ["ru", "en"] as const) assert.ok(words(lang, `app.appeal.${k}`).length > 20, `${lang} app.appeal.${k}`);
  }
  assert.doesNotMatch(dict, /"app\.appeal\.unsent"/, "app.appeal.unsent is still in the dictionary");
  assert.match(words("ru", "app.appeal.sent"), /Отправлено\. Ответ придёт в «Поддержку»/);
  assert.match(words("en", "app.appeal.sent"), /Sent\. The answer will come to «Support»/);
  assert.match(words("ru", "app.appeal.limit"), /3/);
  assert.match(words("en", "app.appeal.limit"), /3/);
  for (const k of keys) {
    for (const lang of ["ru", "en"] as const) {
      assert.doesNotMatch(words(lang, `app.appeal.${k}`), /модератор|дн[яей]|moderator|within/i, `${lang} app.appeal.${k} promises a term or a moderator`);
    }
  }
});
