// docs/newdesign4 screen 57 `notice`: the card's report is the archive's generated body (nd4/screens/notice.gen.tsx, made by
// render_notice in scripts/design/nd4-extract.py): reasons as chips, the note optional, the good-faith tick, no archive text left.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("screen 57: the generated body keeps the send button and no archive text", () => {
  const g = read("../nd4/screens/notice.gen.tsx"), body = g.split("\n").slice(1).join("\n");
  assert.match(g, /<button type="submit"[^>]*data-testid="notice-send"/, "screen 57 lost its submit button");
  assert.match(g, /role="checkbox"[^>]*aria-checked=\{p\.on\}/, "a tick row is not a checkbox");
  assert.doesNotMatch(body, /Spam or ads|Rude or hateful|Feels unsafe|Something else|Tell us more|Also block|Moderators see|Send report|Dasoudi/, "archive text left in screen 57");
});

test("feed-card.tsx draws screen 57: a chip per reason, the good-faith tick, sent only with both", () => {
  const src = read("./feed-card.tsx");
  assert.match(src, /from "\.\.\/nd4\/screens\/notice\.gen"/, "the report is not the archive's screen 57");
  assert.match(src, /NOTICE_WHY\.map\(\(w\) => <NoticeChip/, "the reasons are not chips");
  assert.match(src, /testid="notice-bona"/, "the good-faith tick the node asks is gone");
  assert.match(src, /busy=\{busy \|\| !why \|\| !bona\}/, "send is open without a reason or the tick");
  assert.doesNotMatch(src, /reason\.trim\(\) === ""/, "the note is required again; the archive makes it optional");
});

// Owner 11.11.2026 «Блок отдельно»: the notice goes unsigned; a signed block on the same phrase in the same send would
// let the node pair the two by phrase id and time. Blocking stays the «…» menu's own action.
test("screen 57 sends the notice alone: no «also block» tick, no block call in notice()", () => {
  const src = read("./feed-card.tsx");
  const notice = src.slice(src.indexOf("const notice = "), src.indexOf("const failed = "));
  assert.ok(notice.length > 0 && notice.includes('"/report"'), "notice() not found in feed-card.tsx");
  assert.doesNotMatch(notice, /blockByPhrase|\/blocks/, "the notice sends a signed block with it");
  assert.doesNotMatch(src, /notice-block|alsoBlock/, "the «also block» tick is back on screen 57");
  assert.match(src, /onBlock=\{/, "the «…» menu lost its own block action");
});
