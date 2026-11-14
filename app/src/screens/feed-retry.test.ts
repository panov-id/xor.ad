// Screen 42 (owner 12.11.2026 «Как в архиве»): the archive's words and the feed asked again by itself.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { retryDelay } from "./feed-scroll.ts";

test("retryDelay doubles from 5 s and stops at 60 s", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(retryDelay), [5000, 10000, 20000, 40000, 60000, 60000], "the retry pace is off");
});

test("Feed.tsx asks again on a timer and when back online, and says so in the archive's words", () => {
  const src = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  assert.match(src, /setTimeout\(again, retryDelay\(tries\.current\)\)/, "a failed feed is not asked again by itself");
  assert.match(src, /addEventListener\("online", again\)/, "coming back online does not ask at once");
  assert.match(src, /note=\{say\("app\.feed\.err_auto"\)\}/, "«We'll also try again by ourselves» is not on screen 42");
  const words = readFileSync(new URL("../i18n.ts", import.meta.url), "utf8");
  assert.match(words, /"app\.feed\.err_title": "No connection"/, "the title is not the archive's");
});
