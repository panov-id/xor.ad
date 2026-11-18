// newdesign4 screen 33 nearby-scroll-up: the feed opens it on a move up, on the phone only, with «All» lit.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("33: Feed.tsx opens the scroll-up screen on the phone after a move up, not over a search or an open card", () => {
  assert.match(read("./Feed.tsx"), /drawing === "phone" && up && query === null && !card && \(\s*<FeedScrollUpScreen /, "Feed.tsx does not open screen 33");
});

test("33: the generated screen is the archive's 33 and the kinds are in both languages", () => {
  assert.match(read("../nd4/screens/feed-scroll-up.gen.tsx"), /data-nd4-n="33"/);
  const i18n = read("../i18n.ts");
  for (const k of ["app.feed.kinds", "app.feed.kind.all", "app.feed.kind.neighbours", "app.feed.kind.activities", "app.feed.kind.things"]) assert.equal(i18n.split(`"${k}":`).length, 3, `${k} is not in both languages`);
});
