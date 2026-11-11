// Screen 109 comes from the archive: the generated file is what the list draws, and its button leads to the feed.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("the empty talks list is the archive's screen 109 and its button opens the feed", () => {
  const gen = read("../../nd4/screens/talks-empty.gen.tsx");
  assert.match(gen, /^\/\/ generated from .*kypros-phone\.html screen 109/, "the file is not generated from the archive");
  assert.match(gen, /data-testid="quiet"/, "the crowd finds the empty list by this mark");
  const inbox = read("./Inbox.tsx");
  assert.match(inbox, /<TalksEmpty [^>]*onGo=\{onFeed\}/, "the list does not draw the archive's screen");
  assert.match(inbox, /onFeed: \(\) => onTab\("feed"\)/, "the button does not lead to the feed");
  assert.doesNotMatch(inbox, /k-tk-empty/, "the hand-typed empty panel is back");
});
