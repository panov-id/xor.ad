// Screen 121: the safety code comes from the archive's markup, with the app's words and the node's groups.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("safety code: Chat.tsx draws the generated screen, with every slot filled", () => {
  const chat = read("../../screens/Chat.tsx");
  const slots = [...read("./safety.gen.tsx").matchAll(/\{p\.(\w+)\}/g)].map((m) => m[1]);
  assert.ok(slots.length >= 6, `too few slots: ${slots.join(",")}`);
  const use = chat.slice(chat.indexOf("<SafetyBody"));
  assert.ok(chat.includes("<SafetyBody"), "Chat.tsx does not draw SafetyBody");
  for (const s of slots.filter((s) => s !== "text")) assert.ok(use.includes(`${s}=`), `slot ${s} is not given`);
  assert.ok(!chat.includes("k-sf-tile"), "the hand-made tiles are back");
});

test("safety code: the screen's new words exist in both languages", () => {
  const i18n = read("../../i18n.ts");
  for (const key of ["app.chat.safety_warn", "app.chat.safety_match"]) {
    assert.equal(i18n.split(`"${key}"`).length - 1, 2, `${key} must be in RU and EN`);
  }
});
