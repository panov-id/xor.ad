// The talk's parts (redesign): the word of no network, what is asked about the keys, the menu's squares and spans.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const chat = read("../../screens/Chat.tsx"), menu = read("../../screens/chat-menu.tsx");

test("chat parts: the test ids the crowd clicks stay", () => {
  for (const id of ["rekey-asked", "rekey-agree", "rekey-waiting", "keys-failed", "rekey-ask", "chat-offline"]) assert.ok(chat.includes(`"${id}"`), `${id} is gone`);
  for (const id of ["span", "game-toggle", "show-safety", "rekey-ask", "end", "block"]) assert.match(menu, new RegExp(`<Pick [^\\n]*testid="${id}"`), `the menu lost ${id}`);
  assert.ok(menu.includes("testid: `span-${s}`"), "the spans lost their ids");
  assert.match(menu, /testid="rekey-ask" onOpen=\{actions\.onRekey\} disabled=\{busy \|\| waitingForPeer\}/, "new keys can be asked twice");
});

test("chat parts: a busy answer does not fire", () => {
  assert.equal(chat.split("onGo={view.busy ? undefined : actions.onRekey}").length - 1, 2, "a keys card fires while busy");
});
