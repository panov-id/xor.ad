// Screens 115, 116, 117, 122: the talk's parts come from the archive's markup; every part the generator writes is drawn by the app.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("chat parts: every generated part is used by the talk or its menu", () => {
  const parts = [...read("./chat-parts.gen.tsx").matchAll(/export function (\w+)/g)].map((m) => m[1]);
  assert.equal(parts.length, 5, parts.join(","));
  const app = read("../../screens/Chat.tsx") + read("../../screens/chat-menu.tsx");
  for (const part of parts) assert.ok(app.includes(`<${part} `), `${part} is not drawn`);
});

test("chat parts: the test ids the crowd clicks stay", () => {
  const app = read("../../screens/Chat.tsx");
  for (const id of ["rekey-asked", "rekey-agree", "keys-failed", "rekey-ask"]) assert.ok(app.includes(`"${id}"`), `${id} is gone`);
  assert.ok(read("./chat-parts.gen.tsx").includes('data-testid="chat-offline"'), "the banner lost its id");
});

test("chat parts: a busy answer does not fire", () => {
  const app = read("../../screens/Chat.tsx");
  assert.equal(app.split("onGo={view.busy ? undefined : actions.onRekey}").length - 1, 2, "a keys card fires while busy");
});
