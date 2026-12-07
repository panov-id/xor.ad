// owner 29.11 (T-011.10): the way back from a game inside a talk reads «Back to talk» / «Назад к беседе», not «To chat»
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const dict = readFileSync(new URL("../i18n.ts", import.meta.url), "utf8");

test("app.game.to_chat: «Назад к беседе» in ru, «Back to talk» in en; no «To chat» / «К беседе» left", () => {
  assert.match(dict, /"app\.game\.to_chat": "Назад к беседе"/, "no ru «Назад к беседе»");
  assert.match(dict, /"app\.game\.to_chat": "Back to talk"/, "no en «Back to talk»");
  assert.doesNotMatch(dict, /"app\.game\.to_chat": "(To chat|К беседе)"/, "the old words are still there");
});
