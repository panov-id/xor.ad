// The safety code (redesign, talks.html chat-safety), with the app's words and the node's groups.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("safety code: a page over the talk with the node's groups in tiles, the warning, and both ways back", () => {
  const chat = read("../../screens/Chat.tsx");
  const page = chat.slice(chat.indexOf("function SafetyScreen"), chat.indexOf("function Ended("));
  assert.match(page, /className="rw-talks-page" data-screen="chat-safety"/, "the code is no page of its own");
  assert.match(page, /<code className="rw-talks-code" data-testid="safety">/, "the code lost its mark");
  assert.match(page, /groups\.map\(\(g, i\) => <span /, "the groups are not in tiles");
  for (const key of ["app.chat.safety", "app.chat.safety_note", "app.chat.safety_warn", "app.chat.safety_match"]) assert.ok(page.includes(`"${key}"`), `the page lost ${key}`);
  for (const id of ["safety-back", "safety-match"]) assert.ok(page.includes(`"${id}"`), `the page lost ${id}`);
});

test("safety code: the screen's new words exist in both languages", () => {
  const i18n = read("../../i18n.ts");
  for (const key of ["app.chat.safety_warn", "app.chat.safety_match"]) {
    assert.equal(i18n.split(`"${key}"`).length - 1, 2, `${key} must be in RU and EN`);
  }
});
